// Thin branching lanes, from the creases of the noise.
float lanes(vec3 p) {
  return 1.0 - abs(2.0 * fbm(p) - 1.0);
}
