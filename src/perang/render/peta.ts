/**
 * Peta WebGL2. Satu lintasan layar penuh: medan, warna wilayah, sungai/rel/jalan, dan garis depan.
 * Isi wilayah dan garis depan berasal dari kontur B-spline yang sama di piksel yang sama, jadi mustahil ada celah di antaranya.
 */
import type { Dunia } from '../sim/dunia';
import type { Medan } from '../sim/medan';
import { NEGARA } from '../sim/negara';
import type { Kamera } from './kamera';
import { gambar, program, tekstur, Uni } from './gl';

export type Tema = 0 | 1 | 2;
export interface Suasana { tema: Tema; dingin: number; rencana: number; pilih: number; tebal: number; t: number; dalam: number }

const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
out vec4 o;
uniform vec2 uRes, uCam, uKm; uniform float uZ, uDpr, uTebal, uT, uDingin, uRencana, uCA; uniform int uTema, uPilih;
uniform sampler2D tPantai, tRelief, tJalur, tLahan, tMedan, tWarna, tPerang;
const ivec2 G = ivec2(576,432);
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec4 bs(float t){ float a=1.-t; return vec4(a*a*a, 3.*t*t*t-6.*t*t+4., 3.*a*a*a-6.*a*a+4., t*t*t)/6.; }
vec4 dbs(float t){ float a=1.-t; return vec4(-a*a, 3.*t*t-4.*t, -(3.*a*a-4.*a), t*t)*.5; }
bool perang(int a,int b){ return texelFetch(tPerang, ivec2(a,b),0).r>.5; }
void main(){
  vec2 fr=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); vec2 c=(fr-uRes*.5); vec2 km=uCam+c/uZ; float pk=1./uZ; // km per piksel
  vec2 uv=km/uKm; vec2 nrm=c/uRes.y;
  float sd=(texture(tPantai,uv).r*255.-128.)/8.*1.40625; // km, + di darat
  float darat=smoothstep(-.6,.6,sd/pk);
  // ---- medan kendali: B-spline 4x4
  vec2 g=km/10.-.5; ivec2 b=ivec2(floor(g)); vec2 f=g-floor(g); vec4 wx=bs(f.x),wy=bs(f.y),dx=dbs(f.x),dy=dbs(f.y);
  int id[5]; float s[5]; vec2 d[5]; for(int k=0;k<5;k++){id[k]=-1;s[k]=0.;d[k]=vec2(0);} float baru=0.,panas=0.,wt=0.;
  for(int j=0;j<4;j++) for(int i=0;i<4;i++){
    ivec2 q=clamp(b+ivec2(i-1,j-1),ivec2(0),G-1); vec4 t=texelFetch(tMedan,q,0); int n=int(t.r*255.+.5); float w=wx[i]*wy[j]; panas+=t.a*w; if(t.g<=0.) continue;
    baru+=t.b*w*t.g; wt+=w*t.g;
    for(int k=0;k<5;k++){ if(id[k]==n||id[k]<0){ id[k]=n; s[k]+=w*t.g; d[k]+=vec2(dx[i]*wy[j],wx[i]*dy[j])*t.g; break; } }
  }
  baru/=max(wt,1e-3);
  int A=0; for(int k=1;k<5;k++) if(id[k]>=0&&s[k]>s[A]) A=k;
  float F=0.,H=0.; vec2 dF=vec2(0),dH=vec2(0); int hb=-1;
  for(int k=0;k<5;k++){ if(id[k]<0) break; if(k!=A&&perang(id[A],id[k])){H+=s[k];dH+=d[k]; if(hb<0||s[k]>s[hb]) hb=k;} else {F+=s[k];dF+=d[k];} }
  if(H>F){ A=hb; float z=F;F=H;H=z; vec2 zz=dF;dF=dH;dH=zz; }
  int B=-1; for(int k=0;k<5;k++) if(id[k]>=0&&k!=A&&(B<0||s[k]>s[B])) B=k;
  int me=id[A]<0?0:id[A]; vec4 W=texelFetch(tWarna,ivec2(me,uTema),0); vec4 X=texelFetch(tWarna,ivec2(me,3),0); // X: r=sisi(0 kawan .5 netral 1 musuh) g=kilat b=inti
  float px=1e4; vec2 gr=vec2(0); if(H>0.){ gr=(dF-dH)/10.; px=(F-H)/max(length(gr),.004)*uZ; }
  float pb=1e4; if(B>=0&&(H<=0.||id[B]!=(hb>=0?id[hb]:-9))){ vec2 q=(d[A]-d[B])/10.; pb=(s[A]-s[B])/max(length(q),.004)*uZ; }
  // ---- medan
  vec3 lh=texture(tLahan,uv).rgb; float rl=texture(tRelief,uv).r*2.; float hutan=lh.g, tinggi=lh.r, kering=lh.b; vec3 jl=texture(tJalur,uv).rgb;
  vec3 jd=(1.-jl)*255./24.*1.40625*uZ; // jarak piksel ke sungai, jalan, rel
  float dt1=ns(km*.09)*.6+ns(km*.31)*.4; float det=ns(km*.8)*.5+ns(km*2.1)*.5; float dekat=smoothstep(.5,1.8,uZ/uDpr);
  float tutup=smoothstep(.40,.47,hutan*(.62+.62*dt1)); float puncak=smoothstep(.42,.72,tinggi+(dt1-.5)*.12);
  float dingin=uDingin*smoothstep(2900.,1700.,km.y+km.x*-.12+dt1*260.);
  vec3 col, laut; float L=clamp(rl,0.,2.); float zu=uZ/uDpr;
  if(uTema==0){
    laut=mix(vec3(.236,.392,.420),vec3(.060,.094,.115),smoothstep(0.,1.,pow(clamp(-sd/(24.+90.),0.,1.),.55))); laut*=.93+.14*ns(km*.012+uT*.004);
    vec3 w=W.rgb; float k=X.r>.75?.45:1.;
    vec3 hj=mix(w,w*1.12+vec3(.0,.075,.012),.9); col=mix(w,hj,tutup*.62*k*(1.-kering)); col=mix(col,w*1.3+vec3(.05,.05,.035),puncak*.55*k); col=mix(col,w*1.12+vec3(.045,.04,.015),kering*.4*k);
    col*=mix(1.,L,.34); col*=.965+.07*det*dekat; col=mix(col,vec3(dot(col,vec3(.33)))*1.25+vec3(.055,.065,.075),dingin*.42);
  } else if(uTema==1){
    laut=vec3(.859,.894,.941); vec3 dasar=mix(vec3(.93,.915,.86),vec3(.80,.835,.75),tutup*.7); dasar=mix(dasar,vec3(.86,.85,.83),puncak*.7); dasar=mix(dasar,vec3(.965,.94,.865),kering*.8);
    vec3 w=W.rgb; col=mix(dasar,w,.76); col*=mix(1.,L,.22); col*=.985+.03*dt1; col=mix(col,mix(col,vec3(.93,.93,.945),.30)+vec3(.035,.0,.02)*(1.-w.g),dingin*.8);
  } else {
    float cl=ns(km*.0021+uT*.01); laut=mix(vec3(.008,.009,.012),vec3(.16,.18,.215),smoothstep(.62,1.,cl)*.5); float gl=exp(-dot(km-vec2(620.,2050.),km-vec2(620.,2050.))/160000.); laut+=vec3(.80,.86,.95)*gl*.55;
    float l=mix(.40,.29,tutup); l=mix(l,.56,kering*.9); l=mix(l,.62,puncak*.6); l=mix(l,.80,dingin*.7); l*=mix(1.,L,.8); l*=.95+.1*det*dekat; l+=gl*.12;
    float on=X.r>.4&&X.r<.6?.0:1.; vec3 netral=vec3(l*.96,l*.985,l*1.04); vec3 t=W.rgb; vec3 tin=l*mix(vec3(.62),t*1.55,.72)+t*.20-.02; col=mix(netral,tin,.35+.65*on);
  }
  // ---- sungai, jalan, rel
  float ws=max(.55,uTebal*.30); float sung=smoothstep(ws+.8,ws-.4,jd.x)*smoothstep(.12,.4,zu)*step(jd.x,8.4*1.4*uZ);
  vec3 cs=uTema==0?mix(vec3(.243,.384,.318),vec3(.23,.42,.43),.5):uTema==1?vec3(.87,.905,.94):vec3(.03,.035,.045); col=mix(col,cs,sung*(uTema==1?.5:.85)*(X.r>.75&&uTema==0?.55:1.));
  float ra=smoothstep(.42,1.1,zu); float wr=max(.5,uTebal*.16); float rel=smoothstep(wr+.8,wr-.3,jd.z)*ra, jal=smoothstep(wr+1.,wr-.2,jd.y)*ra*.8; float red=X.r>.75?.45:1.;
  if(uTema==0){ col=mix(col,vec3(.46,.44,.36),max(rel*.42,jal*.5)*red); } else if(uTema==1) col=mix(col,col*.62,max(rel,jal)*.55); else col=mix(col,col*.55,max(rel,jal)*.5);
  // ---- arsir tanah yang baru direbut
  float pr=mod(km.x+km.y,1e5)*uZ/uDpr; float sp=clamp(9.*zu+3.,4.5,12.); float ar=smoothstep(.10,.30,abs(fract(pr/sp)-.5)-.12); 
  col=mix(col,uTema==1?col*.86+vec3(.05):col*.62+vec3(.006),(1.-ar)*smoothstep(.02,.35,baru)*(uTema==2?.45:.62)*darat);
  if(uTema==2&&H>0.){ vec2 q=fract(km*uZ/uDpr/5.2)-.5; float tt=smoothstep(.36,.16,length(q)); float bd=smoothstep(uTebal*3.4+3.,uTebal*.8,px); col=mix(col,mix(vec3(.95,.86,.90),W.rgb*1.7+.12,.55),tt*bd*.85); }
  col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.82,.98,.98),uRencana*(uTema==0?.72:.35));
  // ---- batas damai: garis rambut
  float bw=.55*uDpr; float bt=smoothstep(bw+.9,bw-.4,pb); col=mix(col,uTema==1?vec3(.72,.55,.50):uTema==0?col*.45+vec3(.10,.12,.12):col*.4+vec3(.25),bt*(uTema==1?.75:.62)*darat);
  if(uPilih>0){ float p=me==uPilih?1.:0.; col=mix(col*mix(1.,.62,1.-p),col*1.22+W.rgb*.10+.035,p); }
  col=mix(col,vec3(.88,.89,.88),X.g*.7);
  // garis pantai
  float pt=smoothstep(1.7*uDpr,0.,abs(sd)*uZ); vec3 hsl=mix(laut,col,darat);
  if(uTema==1) hsl=mix(hsl,vec3(.40,.43,.39),pt*.65); else if(uTema==2) hsl=mix(hsl,vec3(.78,.80,.83),pt*.42); else { hsl=mix(hsl,hsl*.72,pt*.5); hsl+=(1.-darat)*vec3(.05,.085,.09)*smoothstep(-16.,0.,sd)*.7; }
  // ---- garis depan
  if(H>0.){
    float hot=clamp(panas*1.6,0.,1.); float lb=uTebal*(uTema==1?.62:1.)*(1.+hot*(uTema==1?.75:.22)); float tepi=smoothstep(-1.2,.6,sd*uZ);
    if(uTema==0){ float sisi=step(.75,X.r); float ha=smoothstep(uTebal*3.2+4.,0.,px); hsl=mix(hsl,vec3(.208,.275,.341),ha*ha*.62*sisi*tepi); hsl=mix(hsl,hsl*.6,smoothstep(lb+3.*uDpr,lb*.5,px)*.4*tepi*(1.-sisi)); }
    vec2 n=gr/max(length(gr),1e-5); float ca=dot(n,nrm)*length(nrm)*uCA; vec3 pc=vec3(px-ca,px,px+ca); vec3 ln=1.-smoothstep(vec3(lb*.5-.7),vec3(lb*.5+.7),abs(pc)); 
    vec3 cl=uTema==0?mix(vec3(.70,.735,.755),vec3(.95,.965,.97),hot):uTema==1?mix(vec3(.90,.83,.755),vec3(1.,.95,.88),hot):mix(vec3(.86,.62,.68),vec3(1.,.86,.88),hot);
    float bl=exp(-px/(uTebal*1.5+2.*uDpr)); hsl+=cl*bl*hot*(uTema==1?.20:.24)*tepi; hsl=mix(hsl,cl,ln*tepi*(uTema==1?.92:1.));
  }
  float vg=smoothstep(.45,1.15,length(c/uRes)*1.28); hsl*=1.-vg*(uTema==1?.10:.42); hsl+=(h21(fr+fract(uT)*61.)-.5)*(uTema==1?.008:.014);
  o=vec4(hsl,1.);
}`;

export class PetaGL {
  gl: WebGL2RenderingContext; private p: WebGLProgram; private u: Uni; private tMedan: WebGLTexture; private tWarna: WebGLTexture; private tPerang: WebGLTexture; private tx: WebGLTexture[] = [];
  private buf: Uint8Array; private warna = new Uint8Array(64 * 4 * 4); private perang = new Uint8Array(64 * 64); siap = false; ke = 0;
  hilang = false;
  constructor(public cv: HTMLCanvasElement, private D: Dunia, private base: string) {
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('WebGL2 tidak tersedia'); this.gl = gl;
    this.buf = new Uint8Array(D.n * 4); this.p = null!; this.u = null!; this.tMedan = this.tWarna = this.tPerang = null!; this.bangun();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.hilang = true; }); cv.addEventListener('webglcontextrestored', () => { this.bangun(); void this.muat().then(() => { this.hilang = false; this.padaPulih(); }); });
  }
  padaPulih: () => void = () => undefined;
  private bangun() {
    const gl = this.gl; this.p = program(gl, FS); this.u = new Uni(gl, this.p); gl.bindVertexArray(gl.createVertexArray());
    this.tMedan = tekstur(gl, null, gl.RGBA8, gl.RGBA, false, this.D.gw, this.D.gh)!; this.tWarna = tekstur(gl, null, gl.RGBA8, gl.RGBA, false, 64, 4)!; this.tPerang = tekstur(gl, null, gl.R8, gl.RED, false, 64, 64)!;
  }
  async muat(maju: (n: number) => void = () => undefined) {
    const gl = this.gl, f = ['pantai', 'relief', 'jalur', 'lahan'], maks = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number; this.tx = []; let k = 0;
    const im = await Promise.all(f.map(async n => { let b = await gambar(`${this.base}peta/${n}.webp`); if (b.width > maks) b = await createImageBitmap(b, { resizeWidth: maks, resizeHeight: Math.round(b.height * maks / b.width) }); maju(++k / 4); return b; }));
    im.forEach((b, i) => { this.tx.push(tekstur(gl, b, i < 2 ? gl.R8 : gl.RGB8, i < 2 ? gl.RED : gl.RGB, true)!); b.close(); }); this.siap = true;
  }
  /** Unggah hanya baris yang berubah. */
  unggah(M: Medan, hari: number, semua = false) {
    const D = this.D, gw = D.gw, b = this.buf; let y0 = semua ? 0 : Math.max(0, M.yMin - 4), y1 = semua ? D.gh - 1 : Math.min(D.gh - 1, M.yMax + 4);
    // tanah baru direbut perlu memudar walau tidak bergerak: sapu bergilir 24 baris per bingkai
    if (!semua) { const a = this.ke, z = Math.min(D.gh - 1, a + 23); this.isi(M, hari, a, z); this.kirim(a, z); this.ke = z >= D.gh - 1 ? 0 : z + 1; }
    if (y1 < y0) return; this.isi(M, hari, y0, y1); for (let i = 0; i < D.bayang.length; i++) { const t = D.bayang[i], y = (t / gw) | 0; if (y < y0 || y > y1) continue; const s = D.bayangSumber[i] * 4, q = t * 4; b[q] = b[s]; b[q + 1] = b[s + 1]; b[q + 2] = b[s + 2]; b[q + 3] = 0; }
    this.kirim(y0, y1); M.yMin = D.gh; M.yMax = -1;
  }
  private isi(M: Medan, hari: number, y0: number, y1: number) {
    const D = this.D, gw = D.gw, b = this.buf;
    for (let i = y0 * gw, e = (y1 + 1) * gw; i < e; i++) { if (!D.walk[i] && D.jenis[i] !== 3) { if (D.jenis[i] === 0 && b[i * 4 + 1] === 0) continue; if (D.jenis[i] === 0) continue; } const q = i * 4; b[q] = M.milik[i]; b[q + 1] = Math.max(1, M.utuh[i] * 255); const r = 1 - (hari - M.direbut[i]) / 15; b[q + 2] = r > 0 ? r * 255 : 0; b[q + 3] = M.panas[i] * 255; }
  }
  private kirim(y0: number, y1: number) { const gl = this.gl, gw = this.D.gw; gl.bindTexture(gl.TEXTURE_2D, this.tMedan); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, gw, y1 - y0 + 1, gl.RGBA, gl.UNSIGNED_BYTE, this.buf.subarray(y0 * gw * 4, (y1 + 1) * gw * 4)); }
  /** sisi: 0 kawan, 1 netral, 2 musuh; kilat 0..1 */
  setWarna(sisi: (n: number) => number, kilat: Float32Array, perang: Uint8Array) {
    const w = this.warna; NEGARA.forEach((n, i) => { for (let t = 0; t < 3; t++) { const c = parseInt(n.w[t].slice(1), 16), q = (t * 64 + i) * 4; w[q] = c >> 16; w[q + 1] = (c >> 8) & 255; w[q + 2] = c & 255; w[q + 3] = 255; } const q = (3 * 64 + i) * 4; w[q] = [0, 128, 255][sisi(i)]; w[q + 1] = kilat[i] * 255; w[q + 3] = 255; });
    for (let i = 0; i < 4096; i++) this.perang[i] = perang[i] ? 255 : 0; const gl = this.gl; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, this.tWarna); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 4, gl.RGBA, gl.UNSIGNED_BYTE, w); gl.bindTexture(gl.TEXTURE_2D, this.tPerang); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RED, gl.UNSIGNED_BYTE, this.perang);
  }
  gambar(K: Kamera, s: Suasana, skala: number) {
    if (!this.siap || this.hilang) return; const gl = this.gl, u = this.u, w = Math.max(1, Math.round(K.W * skala)), h = Math.max(1, Math.round(K.H * skala)); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    gl.viewport(0, 0, w, h); gl.useProgram(this.p); [...this.tx, this.tMedan, this.tWarna, this.tPerang].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    ['tPantai', 'tRelief', 'tJalur', 'tLahan', 'tMedan', 'tWarna', 'tPerang'].forEach((n, i) => u.i(n, i));
    u.f('uRes', w, h); u.f('uCam', K.x, K.y); u.f('uKm', this.D.km[0], this.D.km[1]); u.f('uZ', K.z * w / K.W); u.f('uDpr', skala); u.f('uTebal', s.tebal * skala); u.f('uT', s.t % 1000); u.f('uDingin', s.dingin); u.f('uRencana', s.rencana); u.f('uCA', s.tema === 1 ? 0 : 3.4 * skala); u.i('uTema', s.tema); u.i('uPilih', s.pilih);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
