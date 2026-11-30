uniform vec2 resolution;
uniform float pixelRatio;
uniform float width;
uniform float count;
attribute vec3 previous;
attribute vec3 next;
varying float vAcross;
varying float vAge;

vec2 onScreen(vec4 clip) {
  return clip.xy / max(clip.w, 0.001) * resolution * 0.5;
}

void main() {
  mat4 transform = projectionMatrix * modelViewMatrix;
  vec4 clip = transform * vec4(position, 1.0);
  vec2 along = onScreen(transform * vec4(next, 1.0)) - onScreen(transform * vec4(previous, 1.0));
  vec2 direction = length(along) > 0.0001 ? normalize(along) : vec2(1.0, 0.0);

  vAcross = (gl_VertexID % 2 == 0) ? -1.0 : 1.0;
  // 0 at the oldest point, 1 at the star.
  vAge = float(gl_VertexID / 2) / max(count - 1.0, 1.0);
  // The ribbon narrows toward its tail.
  float halfWidth = 0.5 * width * pixelRatio * (0.45 + 0.55 * vAge);
  vec2 offset = vec2(-direction.y, direction.x) * vAcross * halfWidth;
  clip.xy += offset / (resolution * 0.5) * clip.w;
  gl_Position = clip;
}
