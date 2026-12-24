export function program(gl: WebGL2RenderingContext, fs: string): WebGLProgram {
  const vs = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}';
  const mk = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Shader: ' + gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram()!; gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Link: ' + gl.getProgramInfoLog(p)); return p;
}
export const buka = (b: Blob) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
export const gambar = (url: string): Promise<ImageBitmap> => fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); }).then(buka);
export function tekstur(gl: WebGL2RenderingContext, src: ImageBitmap | null, internal: number, format: number, mip: boolean, w = 0, h = 0, wrapS?: number) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.UNSIGNED_BYTE, null);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, src ? (mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR) : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, src ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS ?? gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
}
/** Uniform bernama, dengan cache lokasi. */
export class Uni {
  private m = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: WebGL2RenderingContext, private p: WebGLProgram) {}
  l(n: string) { let v = this.m.get(n); if (v === undefined) this.m.set(n, v = this.gl.getUniformLocation(this.p, n)); return v; }
  f(n: string, ...v: number[]) { const g = this.gl, l = this.l(n); if (v.length === 1) g.uniform1f(l, v[0]); else if (v.length === 2) g.uniform2f(l, v[0], v[1]); else if (v.length === 3) g.uniform3f(l, v[0], v[1], v[2]); else g.uniform4f(l, v[0], v[1], v[2], v[3]); }
  i(n: string, v: number) { this.gl.uniform1i(this.l(n), v); }
}
