import { TURN_GLSL, type TurnTable } from '../render/turning';

/** The angles the device's own sine is tried at (radians): a step that comes round to somewhere new each time. */
const ROUND_STEP = 0.0123;

/**
 * Dev and tests: does the shader turn a point as `TurnTable.carry` says? The very GLSL of the buildings' material, on
 * a graphics context of its own, given every row of the city's table and the clocks as they stand; what comes back is
 * read from its own numbers, not from pixels. The furthest any point and any normal is off (m, and out of 1).
 *
 * `fair` is how far off a point may be for the device's own sine alone (m): next to nothing on a graphics chip, but the
 * software renderer's is out by 0.0002, which is several millimetres at the end of a long sail.
 */
export function probeTurns(table: TurnTable): { rows: number; off: number; way: number; fair: number } {
  const { data, width, height } = table.uniforms.uTurns.value.image as {
    data: Float32Array;
    width: number;
    height: number;
  };
  const rows: number[] = [];
  for (let i = 1; i < (width / 3) * height && rows.length < 4000; i++)
    if (table.row(i).axis.some((v) => v !== 0)) rows.push(i);
  const gl = document.createElement('canvas').getContext('webgl2')!;
  const program = gl.createProgram();
  const vertex = `#version 300 es
precision highp float;
in float row;
in vec3 at;
in vec3 way;
out vec3 toAt;
out vec3 toWay;
out vec2 round;
${TURN_GLSL}
void main() {
  toAt = at;
  toWay = way;
  float a = float(gl_VertexID) * ${ROUND_STEP};
  round = vec2(cos(a), sin(a));
  turnVertex(int(row + 0.5), toAt, toWay);
  gl_Position = vec4(0.0);
}`;
  const fragment = '#version 300 es\nprecision highp float;\nout vec4 c;\nvoid main() { c = vec4(1.0); }';
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'no shader');
    gl.attachShader(program, s);
  }
  gl.transformFeedbackVaryings(program, ['toAt', 'toWay', 'round'], gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) ?? 'no');
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.uniform1i(gl.getUniformLocation(program, 'uTurns'), 0);
  const c = table.uniforms.uTurnClock.value;
  gl.uniform4f(gl.getUniformLocation(program, 'uTurnClock'), c.x, c.y, c.z, c.w);
  // Three points about each axle, a few metres off.
  const points = rows.flatMap((r) =>
    [0, 1, 2].map((k) => {
      const { at } = table.row(r);
      const p = [at[0] + 3 * (k - 1), at[1] + 2 * k, at[2] - 4 * (k % 2)];
      const n = [k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0];
      return { r, p, n };
    }),
  );
  const put = (name: string, size: number, of: (q: (typeof points)[number]) => number[]) => {
    const l = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points.flatMap(of)), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
  };
  put('row', 1, (q) => [q.r]);
  put('at', 3, (q) => q.p);
  put('way', 3, (q) => q.n);
  const back = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, back);
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, points.length * 32, gl.STREAM_READ);
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.beginTransformFeedback(gl.POINTS);
  gl.drawArrays(gl.POINTS, 0, points.length);
  gl.endTransformFeedback();
  const got = new Float32Array(points.length * 8);
  gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, got);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  let [off, way, sine, arm] = [0, 0, 0, 0];
  points.forEach((q, i) => {
    const want = table.carry(q.r, q.p, q.n);
    const a = Math.fround(i * Math.fround(ROUND_STEP));
    sine = Math.max(sine, Math.abs(Math.cos(a) - got[i * 8 + 6]!), Math.abs(Math.sin(a) - got[i * 8 + 7]!));
    // (What stands on something that turns goes round that as well.)
    let reach = 0;
    for (let k = 0, r = q.r; k < 3 && r > 0; k++) {
      const { at, on } = table.row(r);
      reach += Math.hypot(...at.map((v, j) => v - q.p[j]!));
      r = on;
    }
    arm = Math.max(arm, reach);
    for (let k = 0; k < 3; k++) {
      off = Math.max(off, Math.abs(want.p[k]! - got[i * 8 + k]!));
      way = Math.max(way, Math.abs(want.n[k]! - got[i * 8 + 3 + k]!));
    }
  });
  return { rows: rows.length, off, way, fair: 2 * sine * arm };
}
