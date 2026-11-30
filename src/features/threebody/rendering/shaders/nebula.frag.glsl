// REACH, how far it draws in multiples of its size, is defined by createPatch in deepSky.ts.
// Faint gas: ragged clouds drawn out into filaments and cut by dark dust.
uniform vec3 at;
uniform vec3 tint;
uniform float radius;
uniform float seed;

vec3 nebula(vec3 d) {
  float reach = distance(d, at) / radius;
  if (reach > REACH) return vec3(0.0);
  vec3 p = d + seed;
  float ragged = reach + 1.4 * (fbm(p * 4.0) - 0.5);
  float body = exp(-ragged * ragged * 1.8) * (1.0 - smoothstep(1.3, REACH, reach));
  vec3 warp = vec3(fbm(p * 6.0), fbm(p * 6.0 + 5.2), fbm(p * 6.0 + 9.7)) - 0.5;
  float cloud = smoothstep(0.34, 0.82, fbm(p * 8.0 + warp * 3.0));
  float wisp = pow(lanes(p * 7.0 + warp * 2.5), 7.0);
  float dust = smoothstep(0.48, 0.72, fbm(p * 13.0 + 3.0));
  vec3 hue = mix(tint, vec3(0.8, 0.84, 0.95), 0.5 * wisp * cloud);
  float light = 0.017 * cloud + 0.03 * wisp * (0.3 + cloud);
  return hue * body * light * (1.0 - 0.75 * dust);
}

void main() {
  gl_FragColor = vec4(nebula(normalize(vDirection)), 1.0);
}
