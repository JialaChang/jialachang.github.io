export const PLANET_VERTEX = /* glsl */ `
  varying vec3 vSurface;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vSurface = normalize(position);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// A rocky world lit by all three suns at once. Colours are written straight to the screen.
export const PLANET_FRAGMENT = /* glsl */ `
  uniform vec3 sunPositions[3];
  uniform vec3 sunColors[3];
  uniform float sunStrengths[3];
  // 0 for a living world, 1 for one reduced to embers.
  uniform float ember;
  varying vec3 vSurface;
  varying vec3 vNormal;
  varying vec3 vWorld;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
          mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
          mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }

  void main() {
    float land = noise(vSurface * 3.0) * 0.65 + noise(vSurface * 9.0) * 0.35;
    float detail = noise(vSurface * 24.0);
    vec3 ground = mix(vec3(0.14, 0.3, 0.5), vec3(0.5, 0.46, 0.34), smoothstep(0.45, 0.6, land));
    ground *= 0.8 + 0.4 * detail;

    vec3 normal = normalize(vNormal);
    vec3 light = vec3(0.1);
    for (int i = 0; i < 3; i++) {
      float facing = dot(normal, normalize(sunPositions[i] - vWorld));
      light += sunColors[i] * sunStrengths[i] * smoothstep(-0.15, 0.9, facing);
    }
    vec3 color = ground * light * 1.15;

    // A thin blue atmosphere catches the light at the limb.
    float rim = pow(1.0 - abs(dot(normal, normalize(cameraPosition - vWorld))), 2.5);
    color += vec3(0.35, 0.55, 1.0) * rim * (0.2 + 0.5 * min(1.0, dot(light, vec3(0.33))));

    float cracks = pow(1.0 - abs(2.0 * noise(vSurface * 7.0) - 1.0), 6.0);
    vec3 molten = vec3(0.22, 0.04, 0.02) + vec3(1.0, 0.45, 0.1) * cracks;
    gl_FragColor = vec4(mix(color, molten, ember), 1.0);
  }
`;
