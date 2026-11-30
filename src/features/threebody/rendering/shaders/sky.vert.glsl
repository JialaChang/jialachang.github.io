varying vec3 vDirection;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vDirection = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
