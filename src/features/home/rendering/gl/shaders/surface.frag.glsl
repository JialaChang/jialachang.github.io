#version 300 es
// Paints one equirectangular surface map. It runs once per layer, when the page opens.
precision highp float;
precision highp int;

in vec2 vUv;
uniform int uLayer; // 0 ocean ground, 1 clouds, 2 desert, 3 rust
// Always zero. Adding it to loop bounds stops the compiler unrolling them, which would
// otherwise multiply the build time of this shader many times over.
uniform int uZero;
out vec4 outColor;

const float PI = 3.14159265359;

uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}

vec3 hash(vec3 cell) {
  return vec3(pcg(uvec3(ivec3(cell) + 32768))) / 4294967295.0;
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(hash(i).x, hash(i + vec3(1, 0, 0)).x, f.x);
  float b = mix(hash(i + vec3(0, 1, 0)).x, hash(i + vec3(1, 1, 0)).x, f.x);
  float c = mix(hash(i + vec3(0, 0, 1)).x, hash(i + vec3(1, 0, 1)).x, f.x);
  float d = mix(hash(i + vec3(0, 1, 1)).x, hash(i + vec3(1, 1, 1)).x, f.x);
  return mix(mix(a, b, f.y), mix(c, d, f.y), f.z);
}

float fbm(vec3 p, int octaves) {
  float sum = 0.0;
  float total = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < octaves + uZero; i++) {
    sum += amplitude * noise(p);
    total += amplitude;
    amplitude *= 0.5;
    p *= 2.03;
  }
  return sum / total;
}

// Impact craters scattered through space and cut by the sphere.
// x is the change in height, y the change in brightness.
vec2 craters(vec3 p, float scale, float density) {
  vec3 q = p * scale;
  vec3 cell = floor(q);
  vec2 result = vec2(0.0);
  for (int i = 0; i < 27 + uZero; i++) {
    vec3 c = cell + vec3(i % 3, (i / 3) % 3, i / 9) - 1.0;
    vec3 chance = hash(c + 101.0);
    if (chance.x > density) continue;
    // Squared so that small craters far outnumber large ones.
    float radius = 0.18 + 0.44 * chance.y * chance.y;
    // A ragged outline keeps them from looking stamped on.
    float ragged = 1.0 + (noise(q * 3.7) - 0.5) * 0.35;
    float d = length(q - (c + hash(c))) / radius * ragged;
    if (d > 1.7) continue;
    float bowl = d < 1.0 ? d * d - 1.0 : 0.0;
    float rim = exp(-pow((d - 1.0) / 0.2, 2.0));
    float floorShade = d < 0.8 ? -0.05 : 0.0;
    result += vec2(bowl * 0.7 + rim * 0.32, rim * (0.12 + 0.16 * chance.z) + floorShade) * radius * 1.7;
  }
  return result;
}

vec4 oceanGround(vec3 p) {
  vec3 warp = vec3(fbm(p * 2.3, 4), fbm(p * 2.3 + 7.0, 4), fbm(p * 2.3 + 13.0, 4)) - 0.5;
  float height = fbm(p * 1.7 + warp * 1.4 + 5.0, 8);
  float grain = fbm(p * 11.0, 5);
  float land = smoothstep(0.525, 0.535, height);
  vec3 sea = mix(vec3(0.015, 0.07, 0.17), vec3(0.06, 0.25, 0.37), smoothstep(0.42, 0.53, height));
  float dry = smoothstep(0.42, 0.62, fbm(p * 3.4 + 21.0, 5));
  vec3 soil = mix(vec3(0.13, 0.24, 0.12), vec3(0.52, 0.42, 0.27), dry);
  soil = mix(soil, vec3(0.42, 0.38, 0.34), smoothstep(0.59, 0.68, height + (grain - 0.5) * 0.25));
  soil *= 0.78 + grain * 0.44;
  vec3 color = mix(sea, soil, land);
  float ice = smoothstep(0.82, 0.9, abs(p.y) + (grain - 0.5) * 0.22);
  color = mix(color, vec3(0.88, 0.92, 0.96), ice);
  float coast = land * (1.0 - smoothstep(0.54, 0.575, height));
  float cities = coast * smoothstep(0.55, 0.72, fbm(p * 22.0, 4)) * (1.0 - ice);
  // Alpha is 0 over open water, and 0.5 to 1 over land according to its city lights.
  return vec4(color, max(land, ice) * (0.5 + 0.5 * cities));
}

vec4 cloudCover(vec3 p) {
  vec3 warp = vec3(fbm(p * 2.0, 4), fbm(p * 2.0 + 5.0, 4), fbm(p * 2.0 + 9.0, 4)) - 0.5;
  vec3 q = p + warp * 0.85;
  float body = fbm(q * vec3(2.4, 5.2, 2.4), 7);
  float wisps = fbm(q * 13.0, 4);
  float cover = smoothstep(0.49, 0.72, body + (wisps - 0.5) * 0.28);
  return vec4(vec3(0.94, 0.96, 0.98), cover * 0.93);
}

vec4 desertGround(vec3 p) {
  float n = fbm(p * 2.0, 6);
  float grain = fbm(p * 14.0, 5);
  float band = 0.5 + 0.5 * sin(p.y * 11.0 + n * 8.0);
  float tone = band * 0.42 + smoothstep(0.32, 0.7, n) * 0.58;
  vec3 color = mix(vec3(0.43, 0.29, 0.19), vec3(0.84, 0.69, 0.47), tone);
  vec2 large = craters(p, 3.0, 0.3);
  vec2 medium = craters(p + 3.1, 8.0, 0.42);
  vec2 small = craters(p + 7.7, 21.0, 0.5);
  float height = 0.5 + (n - 0.5) * 0.2 + (grain - 0.5) * 0.03
    + large.x * 0.24 + medium.x * 0.13 + small.x * 0.06;
  color *= (0.84 + grain * 0.32) * (1.0 + large.y * 0.7 + medium.y * 0.6 + small.y * 0.5);
  return vec4(color, clamp(height, 0.0, 1.0));
}

vec4 rustGround(vec3 p) {
  float n = fbm(p * 1.8, 7);
  float grain = fbm(p * 12.0, 5);
  vec3 color = mix(vec3(0.38, 0.18, 0.11), vec3(0.74, 0.43, 0.25),
    smoothstep(0.34, 0.66, n + (grain - 0.5) * 0.28));
  // Dark basalt plains.
  color = mix(color, vec3(0.23, 0.16, 0.15), smoothstep(0.48, 0.34, n) * 0.85);
  // A rift system running near the equator.
  float rift = 1.0 - abs(fbm(p * vec3(2.2, 7.0, 2.2) + 31.0, 5) * 2.0 - 1.0);
  float canyon = smoothstep(0.9, 0.99, rift) * (1.0 - smoothstep(0.15, 0.45, abs(p.y)));
  color *= 1.0 - canyon * 0.45;
  vec2 large = craters(p + 1.3, 3.5, 0.36);
  vec2 medium = craters(p + 4.9, 9.0, 0.46);
  vec2 small = craters(p + 8.2, 24.0, 0.52);
  float height = 0.5 + (n - 0.5) * 0.22 + (grain - 0.5) * 0.035 - canyon * 0.07
    + large.x * 0.23 + medium.x * 0.13 + small.x * 0.055;
  color *= (0.85 + grain * 0.3) * (1.0 + large.y * 0.75 + medium.y * 0.65 + small.y * 0.55);
  float cap = smoothstep(0.89, 0.94, abs(p.y) + (grain - 0.5) * 0.12);
  color = mix(color, vec3(0.86, 0.82, 0.8), cap);
  return vec4(color, clamp(height, 0.0, 1.0));
}

void main() {
  float longitude = vUv.x * 2.0 * PI;
  float latitude = (vUv.y - 0.5) * PI;
  vec3 p = vec3(cos(latitude) * sin(longitude), sin(latitude), cos(latitude) * cos(longitude));
  if (uLayer == 0) outColor = oceanGround(p);
  else if (uLayer == 1) outColor = cloudCover(p);
  else if (uLayer == 2) outColor = desertGround(p);
  else outColor = rustGround(p);
}
