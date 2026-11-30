// Grey hulls, lit from one side by the nearest sun.
uniform vec3 sun;
varying vec3 vNormal;
void main() {
  float lit = max(dot(normalize(vNormal), sun), 0.0);
  vec3 hull = vec3(0.1, 0.12, 0.16) + vec3(0.78, 0.74, 0.68) * lit;
  gl_FragColor = vec4(hull, 1.0);
}
