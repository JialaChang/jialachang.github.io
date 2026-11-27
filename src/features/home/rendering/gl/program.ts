export type Program = ReturnType<typeof createProgram>;

// Starts compiling without waiting for the result.
export function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  const shaders = (
    [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const
  ).map(([type, source]) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);

  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  let isLinked = false;

  // Asking for the link status blocks until compilation ends, so where the browser can
  // report progress, wait for it to say it has finished.
  function isReady(): boolean {
    if (isLinked) return true;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const logs = shaders.map((shader) => gl.getShaderInfoLog(shader)).join('\n');
      throw new Error(`Shader failed to build: ${gl.getProgramInfoLog(program)}\n${logs}`);
    }
    for (const shader of shaders) gl.deleteShader(shader);
    isLinked = true;
    return true;
  }

  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };
  return { program, uniform, isReady };
}
