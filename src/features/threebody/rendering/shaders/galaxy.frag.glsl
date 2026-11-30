// REACH, how far it draws in multiples of its size, is defined by createPatch in deepSky.ts.
uniform vec3 at;
uniform vec4 shape;
uniform float spiral;

vec3 galaxy(vec3 d) {
  vec3 side = normalize(cross(at, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(side, at);
  vec2 sky = vec2(dot(d, side), dot(d, up));
  float c = cos(shape.z);
  float s = sin(shape.z);
  vec2 disc = mat2(c, -s, s, c) * sky;
  disc.y /= shape.y;
  float r = length(disc) / shape.x;
  if (r > REACH) return vec3(0.0);

  // Two arms winding logarithmically out from the core.
  float winding = atan(disc.y, disc.x) * 2.0 - log(r + 0.04) * 7.0;
  float arms = mix(0.45, pow(0.5 + 0.5 * cos(winding), 2.0), spiral);
  float clumps = fbm(d * 260.0);
  float outer = exp(-r * 3.2) * (0.2 + 1.1 * arms * (0.35 + clumps)) *
    (1.0 - smoothstep(1.0, REACH, r));
  float core = exp(-r * r * 38.0);
  vec3 light = vec3(0.5, 0.65, 1.0) * outer * 0.17 + vec3(1.0, 0.86, 0.64) * core * 0.42;
  return light * shape.w;
}

void main() {
  gl_FragColor = vec4(galaxy(normalize(vDirection)), 1.0);
}
