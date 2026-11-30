// The milky way and the near black behind it.
uniform vec3 normalOfPlane;
uniform vec3 centre;

vec3 milkyWay(vec3 d) {
  float core = exp(-pow(distance(d, centre) / 0.55, 2.0));
  // The band wanders and swells toward the centre.
  float height = dot(d, normalOfPlane) + 0.12 * (fbm(d * 2.6) - 0.5);
  float band = exp(-pow(height / (0.15 + 0.1 * core), 2.0));
  float clouds = smoothstep(0.32, 0.78, fbm(d * 6.0));
  float rift = exp(-pow(height / (0.06 + 0.03 * core), 2.0));
  float dust = smoothstep(0.42, 0.68, fbm(d * 8.0 + 11.0)) * rift +
    0.7 * smoothstep(0.78, 0.97, lanes(d * 13.0 + 5.0)) * band;
  // Countless stars too faint to draw one by one.
  float grain = pow(noise(d * 460.0), 7.0) + 0.5 * pow(noise(d * 230.0 + 9.0), 6.0);
  vec3 tone = mix(vec3(0.62, 0.72, 1.0), vec3(1.0, 0.74, 0.48), smoothstep(0.05, 0.8, core));
  float light = 0.0007 + 0.0042 * clouds + 0.03 * grain * (0.3 + clouds);
  return tone * band * light * (1.0 + 1.9 * core) * (1.0 - 0.9 * min(dust, 1.0));
}

void main() {
  vec3 d = normalize(vDirection);
  gl_FragColor = vec4(vec3(0.0002, 0.00025, 0.0004) + milkyWay(d), 1.0);
}
