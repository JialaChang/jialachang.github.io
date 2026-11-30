varying vec3 vTint;
void main() {
  float distance = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vTint, 1.0 - smoothstep(0.2, 1.0, distance));
}
