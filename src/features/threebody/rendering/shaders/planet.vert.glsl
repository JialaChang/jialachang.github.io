varying vec3 vSurface;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vSurface = normalize(position);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
