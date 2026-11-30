// Everything is sampled by direction, so no seam shows. Colours are linear light, where very
// small values are still plainly visible.
varying vec3 vDirection;

float fbm(vec3 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 6; i++) {
    sum += amplitude * noise(p);
    p *= 2.07;
    amplitude *= 0.5;
  }
  return sum;
}
