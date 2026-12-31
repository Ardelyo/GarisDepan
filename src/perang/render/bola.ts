/** Bola dunia menu (bahasa video A): relief monokrom, laut hitam, dua kilau, cincin denyut di teater yang dipilih. */
/** pusat teater di bola: lintang dan bujur (rad), dan jari-jarinya */
export interface Fokus { lat: number; lon: number; r: number; /** lintang kamera saat menyelam ke petanya */ kam: number }
const rapat = (d: number) => d - Math.round(d / 6.2831853) * 6.2831853;
import { gambar, program, tekstur, Uni } from './gl';
const FS = `#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uC; uniform float uR,uT,uMuncul; uniform vec2 uRot; uniform vec4 uFokus; uniform sampler2D tR,tD;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){ vec2 p=(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)-uC)/uR; float r2=dot(p,p); vec3 c=vec3(0);
 if(r2<1.02){ float z=sqrt(max(0.,1.-r2)); vec3 n=vec3(p.x,-p.y,z); float ca=cos(uRot.y),sa=sin(uRot.y); vec3 q=vec3(n.x,n.y*ca+n.z*sa,-n.y*sa+n.z*ca); float lat=asin(clamp(q.y,-1.,1.)),lon=atan(q.x,q.z)+uRot.x;
  vec2 uv=vec2(fract(lon/6.2831853+.5),.5-lat/3.1415927); vec2 dx=dFdx(uv),dy=dFdy(uv); if(abs(dx.x)>.5)dx.x-=sign(dx.x); if(abs(dy.x)>.5)dy.x-=sign(dy.x);
  float R=textureGrad(tR,uv,dx,dy).r, D=smoothstep(.42,.58,textureGrad(tD,uv,dx,dy).r); vec2 e=vec2(1./2048.,0.); float gx=textureLod(tR,uv+e,0.).r-textureLod(tR,uv-e,0.).r;
  float l=pow(clamp((R-.35)*1.5,0.,1.),1.35)*.82+.17+gx*.9; float g1=exp(-dot(p-vec2(-.62,.02),p-vec2(-.62,.02))*7.),g2=exp(-dot(p-vec2(.72,.30),p-vec2(.72,.30))*16.);
  vec3 land=vec3(l*.955,l*.985,l*1.04)*(.86+.5*g1+.3*g2); vec3 sea=vec3(.010,.014,.018)+vec3(.80,.86,.95)*(g1*.72+g2*.38); c=mix(sea,land,D); float tp=abs(D-.5); c+=vec3(.16)*smoothstep(.5,.1,tp)*(1.-g1);
  // teater menyala, cincin denyut; uFokus = lintang, bujur, jari-jari, nyala
  float la=uFokus.x,lo=uFokus.y; vec3 E=vec3(cos(la)*sin(lo-uRot.x),sin(la),cos(la)*cos(lo-uRot.x)); float dst=acos(clamp(dot(q,E),-1.,1.)); float eu=smoothstep(uFokus.z,uFokus.z*.25,dst)*D*uFokus.w; c=mix(c,c*vec3(1.05,.50,.52)+vec3(.13,.012,.03),eu*.78);
  for(int i=0;i<3;i++){ float k=fract(uT*.17+float(i)/3.); float w=fwidth(dst)*1.2; c+=vec3(.95)*smoothstep(w,0.,abs(dst-(.03+uFokus.z*1.55*k*k)))*(1.-k)*.55*uFokus.w; }
  float a=smoothstep(1.0,1.-3./uR,sqrt(r2)); c*=a*mix(.55,1.,smoothstep(0.,.5,z)); }
 c+=(h(gl_FragCoord.xy+fract(uT))-.5)*.014; o=vec4(c*uMuncul,1.); }`;
export class Bola {
  private gl: WebGL2RenderingContext; private p: WebGLProgram; private u: Uni; private t: WebGLTexture[] = []; lon = 0; lat = 0; private v = 0; r = 1; private tarik = false; private muncul = 0; siap = false; masuk = 0; private giliran = 0; private dibuang = false;
  /** teater yang menyala; saat berganti, yang lama padam dulu selagi bola berputar */ private F: Fokus; private nyala = 1;
  /** 1 = bola mengecil dan bergeser memberi tempat bagi daftar perang */ ringkas = false; /** gerakan dikurangi: tidak berputar sendiri */ diam = false; private rk = 0; /** terus diputar menghadap teaternya */ private hadap = false;
  constructor(private cv: HTMLCanvasElement, base: string, private fokus: Fokus) {
    this.F = fokus; this.lon = fokus.lon - .61; this.lat = Math.max(.24, fokus.kam - .24);
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false }); if (!gl) throw new Error('WebGL2 tidak tersedia'); this.gl = gl; this.p = null!; this.u = null!; this.bangun();
    void this.muat(base).catch(e => console.warn('Bola tidak termuat', e));
    // tanpa preventDefault peramban menolak mengembalikan konteks, dan menu menampilkan sisa gambar lama selamanya
    cv.addEventListener('webglcontextlost', e => { if (this.dibuang) return; e.preventDefault(); this.siap = false; this.giliran++; });
    cv.addEventListener('webglcontextrestored', async () => { for (let k = 0, g = this.giliran; k < 4 && !this.dibuang && g === this.giliran && !this.siap; k++) { try { this.bangun(); await this.muat(base); } catch (e) { console.warn('Bola belum pulih', e); await new Promise(r => setTimeout(r, 300 * 2 ** k)); } } });
    let lx = 0, ly = 0; cv.addEventListener('pointerdown', e => { this.tarik = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!this.tarik) return; const k = 1 / (cv.clientWidth * .55); this.v = -(e.clientX - lx) * k * 60; this.lon -= (e.clientX - lx) * k; this.lat = Math.max(-.5, Math.min(1.1, this.lat + (e.clientY - ly) * k)); lx = e.clientX; ly = e.clientY; }); const up = () => { this.tarik = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  private bangun() { const gl = this.gl; this.p = program(gl, FS); this.u = new Uni(gl, this.p); gl.bindVertexArray(gl.createVertexArray()); }
  private async muat(base: string) { const g = this.giliran, b = await Promise.all([gambar(base + 'peta/bola.webp'), gambar(base + 'peta/bola-darat.webp')]); if (this.dibuang || g !== this.giliran) return; const gl = this.gl; this.t = b.map(x => tekstur(gl, x, gl.R8, gl.RED, true, 0, 0, gl.REPEAT)!); b.forEach(x => x.close()); this.siap = true; }
  /** arahkan bola ke teater lain */
  ke(f: Fokus) { this.fokus = f; this.hadap = true; this.v = 0; }
  gambar(dt: number, t: number) {
    const cv = this.cv, d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } if (!this.siap) return; const gl = this.gl;
    this.muncul = Math.min(1, this.muncul + dt / .9); if (!this.tarik) { this.v *= Math.exp(-dt * 2.2); this.lon += (this.v + (this.masuk || this.hadap || this.diam ? 0 : .018)) * dt; } else this.hadap = false;
    const F = this.fokus; this.nyala = Math.max(0, Math.min(1, this.nyala + (this.F === F ? dt : -dt) * 3)); if (this.nyala <= 0) this.F = F; this.rk += ((this.ringkas ? 1 : 0) - this.rk) * (1 - Math.exp(-dt * 5));
    if (this.hadap && !this.masuk) { const a = 1 - Math.exp(-dt * 3.2); this.lon += rapat(F.lon - this.lon) * a; this.lat += (F.kam - .1 - this.lat) * a; }
    let k = 1; if (this.masuk) { this.masuk = Math.min(1, this.masuk + dt / 1.1); const e = this.masuk; k = 1 + e * e * e * 3.2; this.lon += rapat(F.lon + .04 - this.lon) * Math.min(1, dt * 5); this.lat += (F.kam - this.lat) * Math.min(1, dt * 5); }
    const luas = W > H, q = this.rk, L = (a: number, b: number) => a + (b - a) * q, Rk = Math.min(W * .47, H * .235); const R = (luas ? H * L(.62, .47) : L(W * .62, Rk)) * k, cx = luas ? W * L(.68, .765) : W * .5, cy = luas ? H * .52 : L(H * .45, Math.max(56 + Rk, H / 2 - 124));
    gl.viewport(0, 0, w, h); gl.useProgram(this.p); this.t.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); this.u.i('tR', 0); this.u.i('tD', 1); this.u.f('uRes', w, h); this.u.f('uC', (cx + (W / 2 - cx) * (k - 1) / 3.2) * d, (cy + (H / 2 - cy) * (k - 1) / 3.2) * d); this.u.f('uR', R * d); this.u.f('uT', t); this.u.f('uRot', this.lon, this.lat); this.u.f('uFokus', this.F.lat, this.F.lon, this.F.r, this.nyala); this.u.f('uMuncul', this.muncul * (this.masuk ? 1 - Math.max(0, this.masuk - .6) / .4 : 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  buang() { this.dibuang = true; this.siap = false; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.cv.remove(); }
}
