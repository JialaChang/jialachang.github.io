// A fine soft line that thins out of sight, like a long exposure of a moving light. Blended
// normally, so crossing trails never flare.
uniform vec3 color;
uniform float opacity;
varying float vAcross;
varying float vAge;

void main() {
  float edge = 1.0 - smoothstep(0.15, 1.0, abs(vAcross));
  gl_FragColor = vec4(color, edge * opacity * pow(vAge, 1.5));
}
