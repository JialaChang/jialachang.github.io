#version 300 es
precision highp float;

in vec2 vLocal;
uniform sampler2D uGround;
uniform sampler2D uClouds;
uniform bool uHasClouds;
uniform bool uRocky;
uniform float uRadius;      // device pixels
uniform float uAlpha;
uniform float uTurn;        // surface rotation, in turns
uniform vec3 uLight;
uniform vec3 uAtmosphere;
uniform float uAir;         // atmosphere density
uniform vec4 uRing;         // radius, width, squash, tilt; radius 0 for none
uniform vec3 uSegments;     // count, solid share, rotation
uniform int uLampCount;     // artificial suns lighting the night side
uniform vec3 uLamps[3];     // their positions, in planet radii with z towards the viewer
out vec4 outColor;

const float PI = 3.14159265359;
const float AXIAL_TILT = -0.2;
const vec3 LAMP_COLOR = vec3(1.0, 0.74, 0.46);
const float LAMP_POWER = 0.62;

// The share of sunlight that the planet's ring lets through to a surface point.
float ringShade(vec3 point) {
  if (uRing.x <= 0.0) return 1.0;
  float c = cos(uRing.w);
  float s = sin(uRing.w);
  float squash = uRing.z;
  float lean = sqrt(1.0 - squash * squash);
  vec3 normal = vec3(lean * s, -lean * c, squash);
  float facing = dot(uLight, normal);
  if (abs(facing) < 0.001) return 1.0;
  float along = -dot(point, normal) / facing;
  if (along <= 0.0) return 1.0;
  vec3 hit = point + along * uLight;
  float distance = length(hit);
  float soft = 0.025;
  float band = smoothstep(uRing.x - uRing.y - soft, uRing.x - uRing.y + soft, distance)
    * (1.0 - smoothstep(uRing.x - soft, uRing.x + soft, distance));
  if (uSegments.x > 0.0) {
    float x = hit.x * c + hit.y * s;
    float y = -hit.x * s + hit.y * c;
    float angle = atan(y * squash + hit.z * lean, x);
    float place = fract((angle - uSegments.z) / (2.0 * PI) * uSegments.x);
    band *= step(place, uSegments.y);
  }
  return 1.0 - band * 0.75;
}

void main() {
  float distance = length(vLocal);
  float cover = clamp((1.0 - distance) * uRadius + 0.5, 0.0, 1.0);

  // The halo of air beyond the limb, dying away toward the night side.
  vec2 outward = vLocal / max(distance, 0.0001);
  float litLimb = smoothstep(-0.45, 0.6, dot(vec3(outward, 0.0), uLight) - uLight.z * 0.15);
  float halo = exp(-max(distance - 1.0, 0.0) / 0.042) * litLimb * uAir * 0.8
    * (1.0 - smoothstep(1.14, 1.24, distance));

  vec2 disc = distance > 1.0 ? outward : vLocal;
  vec3 normal = vec3(disc, sqrt(max(0.0, 1.0 - dot(disc, disc))));
  float c = cos(AXIAL_TILT);
  float s = sin(AXIAL_TILT);
  float tx = disc.x * c + disc.y * s;
  float ty = clamp(disc.y * c - disc.x * s, -1.0, 1.0);
  vec2 uv = vec2(atan(tx, normal.z) / (2.0 * PI) + uTurn, asin(ty) / PI + 0.5);

  // The mip level is chosen by hand: automatic derivatives break where longitude wraps.
  float texels = float(textureSize(uGround, 0).x) / (2.0 * PI * uRadius);
  float level = log2(max(1.0, texels / max(0.35, normal.z)));
  vec4 ground = textureLod(uGround, uv, level);

  // The slope of the height map gives craters their relief. Sampling a couple of texels
  // apart hides the steps of the 8-bit heights.
  vec3 shaded = normal;
  if (uRocky) {
    float step_ = 1.5 * exp2(level) / float(textureSize(uGround, 0).x);
    vec2 du = vec2(step_, 0.0);
    vec2 dv = vec2(0.0, step_ * 2.0);
    float longitude = (uv.x - uTurn) * 2.0 * PI;
    float latitude = (uv.y - 0.5) * PI;
    // Rise per planet radius toward the east and toward the south pole.
    float east = (textureLod(uGround, uv + du, level).a - textureLod(uGround, uv - du, level).a)
      / (4.0 * PI * step_ * max(0.2, cos(latitude)));
    float south = (textureLod(uGround, uv + dv, level).a - textureLod(uGround, uv - dv, level).a)
      / (4.0 * PI * step_);
    vec3 eastward = vec3(cos(longitude), 0.0, -sin(longitude));
    vec3 southward = vec3(-sin(latitude) * sin(longitude), cos(latitude),
      -sin(latitude) * cos(longitude));
    vec3 tilted = eastward * east + southward * south;
    // Undo the axial tilt to bring the slope into screen space.
    vec3 lean = vec3(tilted.x * c - tilted.y * s, tilted.x * s + tilted.y * c, tilted.z);
    shaded = normalize(normal - clamp(lean * 0.55, -1.1, 1.1));
  }

  float flatFacing = dot(normal, uLight);
  float facing = dot(shaded, uLight);
  float day = smoothstep(-0.12, 0.2, flatFacing);
  float shadow = ringShade(normal);
  float sunlight = day * (0.12 + 1.12 * max(facing, 0.0)) * (0.68 + 0.32 * normal.z) * shadow;

  vec3 albedo = ground.rgb;
  float cloud = 0.0;
  float water = 0.0;
  float city = 0.0;
  if (uHasClouds) {
    vec2 drift = vec2(uTurn * 0.35 + 0.3, 0.0);
    cloud = textureLod(uClouds, uv + drift, level).a;
    // The same clouds, sampled toward the star, darken the ground beneath.
    float cast_ = textureLod(uClouds, uv + drift + uLight.xy * 0.006, level + 1.0).a;
    albedo *= 1.0 - cast_ * 0.4;
    albedo = mix(albedo, vec3(0.94, 0.96, 0.99), cloud);
    water = 1.0 - smoothstep(0.08, 0.4, ground.a);
    city = clamp((ground.a - 0.5) * 2.0, 0.0, 1.0);
  }

  // Light from the artificial suns falls off with distance, and brings out the same relief
  // on the night side as the star does by day.
  float lamplight = 0.0;
  for (int i = 0; i < 3; i++) {
    if (i >= uLampCount) break;
    vec3 toLamp = uLamps[i] - normal;
    float squared = dot(toLamp, toLamp);
    vec3 direction = toLamp * inversesqrt(squared);
    // Light wraps a little past the horizon, as it would through the planet's dusty air.
    float horizon = smoothstep(-0.25, 0.2, dot(normal, direction));
    // Softer than the inverse square, so the light reaches well across the night side.
    lamplight += (0.15 + max(dot(shaded, direction), 0.0)) * horizon / (0.35 + squared);
  }
  // The star outshines them by day.
  vec3 lamps = LAMP_COLOR * lamplight * LAMP_POWER * (1.0 - 0.85 * day);

  vec3 color = albedo * (sunlight + 0.012 + lamps);
  // Sunlight reddens as it grazes the day-night line.
  float dusk = exp(-pow((flatFacing - 0.04) / 0.15, 2.0)) * uAir;
  color *= mix(vec3(1.0), vec3(1.2, 0.78, 0.55), dusk * 0.7);
  float glint = pow(max(reflect(-uLight, normal).z, 0.0), 48.0);
  color += vec3(1.0, 0.9, 0.74) * glint * water * (1.0 - cloud) * day * 0.75 * shadow;
  color += vec3(1.0, 0.72, 0.4) * city * (1.0 - day) * (1.0 - cloud) * 1.25;
  float scatter = pow(1.0 - normal.z, 2.4) * smoothstep(-0.25, 0.45, flatFacing) * uAir;
  color += uAtmosphere * scatter * 1.05;

  float alpha = cover + halo * (1.0 - cover);
  vec3 premultiplied = color * cover + uAtmosphere * halo * (1.0 - cover);
  outColor = vec4(premultiplied, alpha) * uAlpha;
}
