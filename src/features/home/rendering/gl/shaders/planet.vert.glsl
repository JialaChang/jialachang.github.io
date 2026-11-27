#version 300 es
uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uReach;
out vec2 vLocal;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1) * 2.0 - 1.0;
  // Planet radii from the centre, with y pointing down as on the 2D canvases.
  vLocal = corner * uReach;
  vec2 pixel = uCenter + vLocal * uRadius;
  vec2 clip = pixel / uResolution * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
