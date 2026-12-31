/**
 * Peta WebGL2. Satu lintasan layar penuh: medan, warna wilayah, sungai/rel/jalan, dan garis depan.
 * Isi wilayah dan garis depan berasal dari kontur B-spline yang sama di piksel yang sama, jadi mustahil ada celah di antaranya.
 */
import { warnaPeta } from './pion';
import type { Dunia } from '../sim/dunia';
import type { Cuaca } from '../sim/cuaca';
import type { Medan } from '../sim/medan';
import { NEGARA, T, type LL } from '../sim/negara';
import { dalamPoligon } from '../sim/cuaca';
import type { Kamera } from './kamera';
import { buka, gambar, program, tekstur, Uni } from './gl';

export type Tema = 0 | 1 | 2;
export interface Suasana { tema: Tema; dingin: number; rencana: number; pilih: number; tebal: number; t: number; dalam: number; /** 0..1 garis dan redup komando saat perang, 2 di layar pilih; `saya` negaranya */ komando?: number; saya?: number; /** 0..1 malam di peta kota */ malam?: number }

/** Riak garis depan dalam km. Bersama kisi 18 dan 36 km, determinan pembengkokannya tetap positif di seluruh peta: tanpa itu akan muncul pulau dan lubang palsu. */
const A_SEDANG = 3, A_LEBAR = 6, glsl = (n: number) => n.toFixed(2), RIAK = glsl(A_SEDANG + A_LEBAR), LENGKUNG = glsl(8);
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float A1=${RIAK}, A2=1.1, AS=.35, LK=${LENGKUNG}; // km: riak lebar (dua ukuran, dijumlah di tekstur), riak halus, tarikan sungai
out vec4 o;
uniform vec2 uRes, uCam, uKm; uniform float uZ, uDpr, uTebal, uT, uDingin, uRencana, uCA, uPx; uniform int uTema, uPilih; uniform float uTgl, uCuaca; uniform vec2 uKilau; // uPx: km per piksel tekstur; uCuaca 1 = musim per wilayah dari tCuaca
uniform sampler2D tPantai, tRelief, tJalur, tLahan, tMedan, tWarna, tPerang, tRiak, tCuaca;
uniform ivec2 G;
#ifdef PULAU
uniform sampler2D tLaut, tTanah; // laut: r dangkal (log dalamnya, 1 = permukaan), g karang. tanah: r rawa, g sawah, b kebun
#endif
#ifdef KOMANDO
uniform sampler2D tKomando; uniform float uKomando; uniform int uSaya; // 1 di dalam komando pemain; uKomando 0..1 garis dan redupnya, lebih dari 1 = layar pilih
#endif
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec4 bs(float t){ float a=1.-t; return vec4(a*a*a, 3.*t*t*t-6.*t*t+4., 3.*a*a*a-6.*a*a+4., t*t*t)/6.; }
vec4 dbs(float t){ float a=1.-t; return vec4(-a*a, 3.*t*t-4.*t, -(3.*a*a-4.*a), t*t)*.5; }
#ifdef KOTA
uniform sampler2D tKota; uniform float uMalam; // r bangunan, g air tambak, b sawah
const float JK=10.2; // jangkauan jarak di jalur.webp kota, satuan
float jSungai(vec2 p){ vec2 q=textureLod(tJalur,p/uKm,0.).xy; return min(9.6,(1.-max(q.x,q.y*.985))*JK*1.15); } // garis depan kota menempel ke kali dan jalan besar
#else
float jSungai(vec2 p){ return (1.-textureLod(tJalur,p/uKm,0.).x)*10.625*uPx; } // km ke sungai, jenuh di 10,6 piksel tekstur
#endif
// Raster yang tertanam di peta: periodenya pangkat dua km, baris/titik ganjil memudar menjelang oktaf berikutnya. Mencubit layar tidak menggesernya terhadap medan.
float pita(float v,float a,float b){ return smoothstep(a-.5,a+.5,v)-smoothstep(b-.5,b+.5,v); }
/** Pinggir lembar peta: garis bingkai rapat, pita skala hitam putih tiap 50 km, garis tebal, lalu kertas polos. d = piksel CSS di luar tepi. */
vec3 pinggir(vec2 km,vec2 d,vec2 fr){
  float v=max(d.x,d.y),s=(d.y>=d.x?km.x:km.y)/50.; vec3 kertas=uTema==0?vec3(.150,.176,.174):uTema==1?vec3(.957,.940,.890):vec3(.072,.077,.088), tinta=uTema==0?vec3(.585,.630,.610):uTema==1?vec3(.235,.215,.180):vec3(.600,.625,.665);
  kertas*=.985+.03*ns(fr*.45/uDpr)+.02*ns(fr.yx*vec2(.03,.2)/uDpr); float w=fwidth(s)*.7+1e-5,p=abs(fract(s*.5+.25)-.5)*2.; float isi=smoothstep(.5-w,.5+w,p);
  float t=max(max(1.-smoothstep(.5,1.5,v),pita(v,4.,5.)),max(pita(v,8.5,9.5),pita(v,12.,14.))); return mix(kertas,tinta,max(t,pita(v,4.,9.)*isi)*.9);
}
float genap(float i,float f){ return mix(1.,1.-smoothstep(.25,.85,f),mod(i,2.)); }
float arsir(float u,float s,float jarak,float tb){ float l=log2(jarak/s),n=floor(l),P=exp2(n),q=u/P,i=floor(q+.5),w=genap(i,l-n); return w*smoothstep(tb+.75,tb-.75,abs(q-i)*P*s+(1.-w)*tb); }
float titik(vec2 u,float s,float jarak){ float l=log2(jarak/s),n=floor(l),P=exp2(n); vec2 q=u/P,i=floor(q+.5); float w=min(genap(i.x,l-n),genap(i.y,l-n)); return w*smoothstep(jarak*.36,jarak*.16,length(q-i)*P*s); }
bool perang(int a,int b){ return texelFetch(tPerang, ivec2(a,b),0).r>.5; }
void main(){
  vec2 fr=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); vec2 c=(fr-uRes*.5); vec2 km=uCam+c/uZ; float pk=1./uZ; // km per piksel
  vec2 uv=km/uKm; vec2 nrm=c/uRes.y; float vg=smoothstep(.45,1.15,length(c/uRes)*1.28), bayang=1.-vg*(uTema==1?.10:.42);
  // di luar lembar tidak ada medan, garis depan, arsir, atau sungai yang diteruskan: yang ada pinggir kertasnya
  vec2 lr=max(-km,km-uKm)*uZ/uDpr; float luar=max(lr.x,lr.y); if(luar>.5){ o=vec4(pinggir(km,lr,fr)*bayang,1.); return; }
  float sd=(texture(tPantai,uv).r*255.-128.)/8.*uPx; // km, + di darat
  float darat=smoothstep(-.6,.6,sd/pk);
  // ---- bentuk garis mengikuti medan: koordinat dibengkokkan oleh riak yang terpaku ke peta, lalu ditarik ke sungai.
  // Yang dibengkokkan adalah petanya, bukan nilainya. Pembengkokan tanpa lipatan tidak bisa memutus, melubangi, atau membuat pulau; isi, halo dan garis ikut bersama.
  // Riaknya sama kuat di sektor tenang dan ramai: di sektor tenang justru garis lurus warisan kisi 10 km paling kentara.
  vec2 lk=((texture(tRiak,mat2(.91,.41,-.41,.91)*km/(18.*128.)).rg-.5)*2.*A1+(texture(tRiak,mat2(.55,.84,-.84,.55)*km/(8.*128.)+.37).gr-.5)*2.*A2);
  float js=uZ/uDpr>.3?jSungai(km):99.; if(js<9.5){ const vec2 e0=vec2(0.,3.),e1=vec2(2.598,-1.5),e2=vec2(-2.598,-1.5); float q0=jSungai(km+e0),q1=jSungai(km+e1),q2=jSungai(km+e2); lk+=(e0*q0*q0+e1*q1*q1+e2*q2*q2)/27.*AS*exp(-js*js/18.)*smoothstep(.3,.6,uZ/uDpr); }
  lk*=LK/max(LK,length(lk)); vec2 lx=dFdx(lk)*uZ,ly=-dFdy(lk)*uZ; // turunannya per km, untuk tebal garis yang rata
  // ---- medan kendali: B-spline 4x4
  vec2 g=(km+lk)/10.-.5; ivec2 b=ivec2(floor(g)); vec2 f=g-floor(g); vec4 wx=bs(f.x),wy=bs(f.y),dx=dbs(f.x),dy=dbs(f.y);
  int id[5]; float s[5]; vec2 d[5]; for(int k=0;k<5;k++){id[k]=-1;s[k]=0.;d[k]=vec2(0);} float baru=0.,panas=0.,wt=0.,basah=0.,wb=0.;
  if(sd>-9.) for(int j=0;j<4;j++) for(int i=0;i<4;i++){ // laut lepas tidak perlu tahu siapa pemilik pantainya
    ivec2 q=clamp(b+ivec2(i-1,j-1),ivec2(0),G-1); vec4 t=texelFetch(tMedan,q,0); int n=int(t.r*255.+.5)&31; float w=wx[i]*wy[j]; panas+=t.a*w; if(t.g<=0.) continue;
    float wg=w*t.g; wt+=wg; if(t.b>.998) basah+=wg; else { wb+=wg; if(t.b>0.) baru+=max(0.,1.-mod(uTgl-floor(t.b*255.+.5)+1.,254.)/60.)*wg; }
    for(int k=0;k<5;k++){ if(id[k]==n||id[k]<0){ id[k]=n; s[k]+=w*t.g; d[k]+=vec2(dx[i]*wy[j],wx[i]*dy[j])*t.g; break; } }
  }
  baru/=max(wb,1e-3); basah/=max(wt,1e-3); // bagian yang hanya warna pinggir pantai, bukan darat
  int A=0; for(int k=1;k<5;k++) if(id[k]>=0&&s[k]>s[A]) A=k;
  float F=0.,H=0.; vec2 dF=vec2(0),dH=vec2(0); int hb=-1;
  for(int k=0;k<5;k++){ if(id[k]<0) break; if(k!=A&&perang(id[A],id[k])){H+=s[k];dH+=d[k]; if(hb<0||s[k]>s[hb]) hb=k;} else {F+=s[k];dF+=d[k];} }
  if(H>F){ A=hb; float z=F;F=H;H=z; vec2 zz=dF;dF=dH;dH=zz; }
  int B=-1; for(int k=0;k<5;k++) if(id[k]>=0&&k!=A&&(B<0||s[k]>s[B])) B=k;
  int me=id[A]<0?0:id[A]; vec4 W=texelFetch(tWarna,ivec2(me,uTema),0); vec4 X=texelFetch(tWarna,ivec2(me,3),0); // X: r=sisi(0 kawan .5 netral 1 musuh) g=kilat b=inti
  float px=1e4; vec2 gr=vec2(0); if(H>0.){ gr=(dF-dH)/10.; gr+=vec2(dot(gr,lx),dot(gr,ly)); px=(F-H)/max(length(gr),.004)*uZ; }
  float pb=1e4; if(B>=0&&(H<=0.||id[B]!=(hb>=0?id[hb]:-9))){ vec2 q=(d[A]-d[B])/10.; q+=vec2(dot(q,lx),dot(q,ly)); pb=(s[A]-s[B])/max(length(q),.004)*uZ; }
  // ---- medan
  vec3 lh=texture(tLahan,uv).rgb; float rl=texture(tRelief,uv).r*2.; float hutan=lh.g, tinggi=lh.r, kering=lh.b; vec3 jl=texture(tJalur,uv).rgb;
#ifndef KOTA
  vec3 jd=(1.-jl)*10.625*uPx*uZ; // jarak piksel ke sungai, jalan, rel
  // Raster itu rusak sedikit oleh pemampatan: di atas alurnya sendiri nilainya .3 sampai 1,6 km, bukan nol, jadi alur tipis putus-putus saat didekati.
  // Selisih dua sisi menghapus dasar yang naik turun itu: (d(p+h) - d(p-h)) / 2 = jarak ke alur, ke arah mana pun alurnya membujur.
  float tajam=darat>0.?smoothstep(.65,1.05,uZ/uDpr):0.; if(tajam>0.){ float kt=uPx/1.40625; vec3 dk=jd/uZ, ada=1.-smoothstep(1.7*kt,2.4*kt,dk);
    if(ada.x+ada.y+ada.z>0.){ float h=2.2*kt; vec3 gx=textureLod(tJalur,(km+vec2(h,0.))/uKm,0.).rgb-textureLod(tJalur,(km-vec2(h,0.))/uKm,0.).rgb, gy=textureLod(tJalur,(km+vec2(0.,h))/uKm,0.).rgb-textureLod(tJalur,(km-vec2(0.,h))/uKm,0.).rgb;
      jd=mix(jd,max(abs(gx),abs(gy))*.5*10.625*uPx*uZ+(1.-ada)*9.*uDpr,tajam); } else jd+=9.*uDpr*tajam; }
#endif
  float dt1=darat>0.?ns(km*.09)*.6+ns(km*.31)*.4:.5; float dekat=smoothstep(.5,1.8,uZ/uDpr); float det=dekat>0.&&darat>0.?ns(km*.8)*.5+ns(km*2.1)*.5:0.;
  float tutup=smoothstep(.40,.47,hutan*(.62+.62*dt1)); float puncak=smoothstep(.42,.72,tinggi+(dt1-.5)*.12);
  float dingin, hujan=0., genang=0.;
  if(uCuaca>.5){ vec4 cu=texture(tCuaca,uv+(dt1-.5)*70./uKm); dingin=clamp(max(cu.g*(.75+.5*dt1),cu.a*smoothstep(.62,.95,tinggi+(dt1-.5)*.16)),0.,1.); if(cu.r>.01&&darat>0.) hujan=cu.r*(.62+.38*smoothstep(.40,.70,ns(km*.0052+vec2(uT*.016,uT*.006)))); genang=cu.b; } // awan bergeser pelan di atas daerah yang sedang basah
  else dingin=uDingin*smoothstep(2900.,1700.,km.y+km.x*-.12+dt1*260.);
  vec3 col, laut; float L=clamp(rl,0.,2.); float zu=uZ/uDpr;
#ifdef PULAU
  // paparan Sunda yang dangkal dan palung di luarnya terbaca dari warnanya; tidak ada garis batas laut
  vec2 lt=texture(tLaut,uv).rg; float dgk=lt.r+.02*(ns(km*.011+uT*.003)-.5), papar=smoothstep(.42,.66,dgk), tepian=smoothstep(.74,1.,dgk), krg=lt.g*smoothstep(-.5,-3.,sd)*(.55+.75*ns(km*.23)), alun=ns(mat2(.80,.60,-.60,.80)*km*.021+uT*.006)-.5;
  vec3 th=texture(tTanah,uv+(vec2(dt1,ns(km*.13+9.))-.5)*7./uKm).rgb; float rw=smoothstep(.22,.55,th.r+(dt1-.5)*.35), sh=smoothstep(.20,.50,th.g+(dt1-.5)*.30)*(1.-rw), kb=smoothstep(.25,.60,th.b+(dt1-.5)*.35)*(1.-rw)*(1.-sh); tutup=smoothstep(.34,.52,hutan*(.66+.60*dt1))*(1.-sh)*(1.-kb*.8)*(1.-rw*.45);
  // tajuk rimba: gumpalan yang disinari dari barat laut; petak sawah: pematang yang mengikuti lereng; kebun: baris pohon; rawa: garis air mendatar
  float tj=0.,pt0=0.,br=0.,rm=0.; if(dekat>0.&&darat>0.){
    if(tutup>.02){ vec2 q=mat2(.86,.51,-.51,.86)*km*.52; tj=(ns(q)-ns(q+vec2(.34,.42)))*1.1+(ns(q*2.3+5.)-ns(q*2.3+vec2(5.30,5.36)))*.7; }
    if(sh>.02){ vec2 q=mat2(.93,.37,-.37,.93)*km*.135+2.6*vec2(ns(km*.045),ns(km*.045+31.)); q.x+=.5*mod(floor(q.y),2.)+.35*h21(vec2(floor(q.y),3.)); vec2 e=abs(fract(q)-.5), w=.5-vec2(.030,.022); pt0=max(smoothstep(w.x-.07,w.x+.03,e.x)*.7,smoothstep(w.y-.06,w.y+.03,e.y))*smoothstep(.75,1.4,zu); br=h21(floor(q))-.5; }
    if(kb>.02){ vec2 q=mat2(.97,.26,-.26,.97)*km*.30; vec2 e=fract(q)-.5; rm=smoothstep(.34,.16,length(e)); }
    if(rw>.02){ vec2 q=vec2(km.x*.13,km.y*.30); q.x+=.5*mod(floor(q.y),2.)+h21(vec2(floor(q.y),7.))*.3; vec2 e=abs(fract(q)-.5); rm=max(rm*kb,smoothstep(.10,.05,e.y)*smoothstep(.36,.28,e.x)*step(h21(floor(q)),.72)*rw); }
  }
#endif
  if(uTema==0){ // hijau hutan ditahan untuk negara berona biru: dorongannya ke teal membuat daratan menyaru jadi laut
    laut=mix(vec3(.236,.392,.420),vec3(.060,.094,.115),smoothstep(0.,1.,pow(clamp(-sd/(24.+90.),0.,1.),.55))); if(darat<1.) laut*=.93+.14*ns(km*.012+uT*.004);
#ifdef PULAU
    laut=mix(vec3(.047,.077,.102),vec3(.098,.176,.200),papar); laut=mix(laut,vec3(.150,.270,.290),tepian*.85); laut*=1.+.10*alun; laut=mix(laut,vec3(.300,.520,.500),clamp(krg,0.,1.)*.62);
#endif
    vec3 w=W.rgb; float k=X.r>.75?.45:1.;
    vec3 hj=mix(w,w*1.12+vec3(.0,.075,.012)*(1.-.8*clamp((w.b-w.r)*7.,0.,1.)),.9); col=mix(w,hj,tutup*.62*k*(1.-kering)); col=mix(col,w*1.3+vec3(.05,.05,.035),puncak*.55*k); col=mix(col,w*1.12+vec3(.045,.04,.015),kering*.4*k);
    
#ifdef PULAU
    { float ls=dot(w,vec3(.3,.55,.15)); vec3 rimba=mix(w,vec3(ls)*vec3(.62,1.02,.70),.34)*.74, basah2=mix(w,vec3(ls)*vec3(.50,1.02,1.00),.56)*.62;
      col=mix(w*1.02,col,.4); col=mix(col,rimba*(1.+tj*.70*dekat),tutup*k); col=mix(col,w*1.22+vec3(.035,.035,.03),puncak*.42*k); col=mix(col,basah2*(1.-.10*dekat)+rm*rw*vec3(.05,.085,.09),rw*.85*k);
      vec3 padi=mix(w,vec3(ls)*vec3(1.05,1.22,.72),.30)*1.10; col=mix(col,padi*(1.+br*.11*dekat)*(1.-pt0*.15),sh*.85*k); col=mix(col,mix(w,vec3(ls)*vec3(.80,1.08,.74),.28)*(.98-.30*rm*dekat),kb*.7*k); col*=mix(1.,L,.20); }
#endif
    col*=mix(1.,L,.34); col*=.965+.07*det*dekat; col=mix(col,vec3(dot(col,vec3(.33)))*1.25+vec3(.055,.065,.075),dingin*.42);
  } else if(uTema==1){
    laut=vec3(.859,.894,.941); vec3 dasar=mix(vec3(.93,.915,.86),vec3(.80,.835,.75),tutup*.7); dasar=mix(dasar,vec3(.86,.85,.83),puncak*.7); dasar=mix(dasar,vec3(.965,.94,.865),kering*.8);
    vec3 w=W.rgb; col=mix(dasar,w,.76); col*=mix(1.,L,.22); col*=.985+.03*dt1;
#ifdef PULAU
    laut=mix(vec3(.700,.775,.860),vec3(.815,.868,.922),papar); laut=mix(laut,vec3(.878,.914,.944),tepian); laut*=1.+.012*alun; laut=mix(laut,vec3(.640,.800,.815),clamp(krg,0.,1.)*.75);
    { vec3 rimba=mix(w,w*vec3(.80,.90,.78),.85)*(1.+tj*.30*dekat); col=mix(mix(vec3(.95,.935,.885),w,.70)*mix(1.,L,.30),rimba*mix(1.,L,.34),tutup*.72); col=mix(col,vec3(.90,.885,.86)*mix(1.,L,.3),puncak*.34); col=mix(col,mix(w,vec3(.72,.82,.86),.46)-rm*rw*vec3(.17,.13,.09),rw*.72);
      col=mix(col,mix(w,vec3(.885,.93,.80),.52)*(1.+br*.035*dekat)*(1.-pt0*.07),sh*.8); col=mix(col,mix(w,vec3(.84,.90,.80),.42)*(1.-.17*rm*dekat),kb*.75); col=mix(col,vec3(.955,.92,.82),kering*.30); }
#endif
 col=mix(col,mix(col,vec3(.93,.93,.945),.30)+vec3(.035,.0,.02)*(1.-w.g),dingin*.8);
  } else {
    float cl=darat<1.?ns(km*.0021+uT*.01):0.; laut=mix(vec3(.008,.009,.012),vec3(.16,.18,.215),smoothstep(.62,1.,cl)*.5); float gl=exp(-dot(km-uKilau,km-uKilau)/160000.); laut+=vec3(.80,.86,.95)*gl*.55;
#ifdef PULAU
    laut=mix(vec3(.010,.012,.017),vec3(.036,.043,.050),papar); laut=mix(laut,vec3(.072,.086,.094),tepian*.9); laut+=vec3(.15,.17,.20)*smoothstep(.62,1.,cl)*.30+alun*.006; laut=mix(laut,vec3(.30,.35,.35),clamp(krg,0.,1.)*.5); gl*=.35; laut+=vec3(.80,.86,.95)*gl*.4;
#endif
    float l=mix(.40,.29,tutup); l=mix(l,.56,kering*.9); l=mix(l,.62,puncak*.6); l=mix(l,.80,dingin*.7); 
#ifdef PULAU
    l=mix(l,.255+tj*.13*dekat,tutup*.9); l=mix(l,.205+rm*.16,rw*.85); l=mix(l,.46+br*.055*dekat-pt0*.10,sh*.8); l=mix(l,.37-rm*.10*dekat,kb*.8);
#endif
    l*=mix(1.,L,.8); l*=.95+.1*det*dekat; l+=gl*.12;
    float on=X.r>.4&&X.r<.6?.0:1.; vec3 netral=vec3(l*.96,l*.985,l*1.04); vec3 t=W.rgb; vec3 tin=l*mix(vec3(.62),t*1.55,.72)+t*.20-.02; col=mix(netral,tin,.35+.65*on);
  }
#ifdef KOTA
  float wj=0.; vec3 kt=texture(tKota,uv).rgb; { // blok atap, jalan, tambak, dan sawah menggantikan warna medan umum
    float bg=smoothstep(.10,.55,kt.r), rapat=smoothstep(.42,.86,kt.r), kp=smoothstep(.05,.2,hutan)*(1.-bg), air=smoothstep(.30,.70,kt.g), sw=smoothstep(.25,.75,kt.b)*(1.-air); vec3 w=W.rgb; float ls=dot(w,vec3(.3,.55,.15));
    float at=smoothstep(1.02,.60,rl)*max(bg,kp*.9), jln=smoothstep(1.27,1.52,rl)*darat, raya=smoothstep(1.62,1.80,rl)*darat; wj=raya; float ra=clamp(rl,.3,1.3); float jauh=1.-smoothstep(.55,1.3,zu), rek=smoothstep(.93,.55,rl)*(1.-max(bg,kp))*(1.-air);
    if(uTema==0){
      vec3 tn=mix(w,vec3(ls),mix(.36,.10,max(bg,kp)))*(.93+.10*dt1); col=tn*mix(1.,ra,.30+.42*rek); col=mix(col,tn*1.05+vec3(.012,.016,.012),kp*.7); vec3 bl=mix(w,vec3(ls)*vec3(1.16,1.04,.92),.46)*1.08+vec3(.046,.042,.034); bl=mix(bl,bl*1.18+vec3(.018,.016,.012),rapat);
      col=mix(col,tn*.80,max(bg,kp*.35)*.85*(1.-jauh*.5)); col=mix(col,bl*(1.22-.40*ra),mix(at,max(bg,kp*.45)*.75,jauh*.55)); col=mix(col,mix(w*.55,vec3(.165,.315,.345),.82)*(.84+.24*ra),air*.94); col=mix(col,mix(w,vec3(ls)*vec3(.86,1.10,1.06),.42)*(.30+.72*ra),sw*.85);
      col=mix(col,tn*1.22+vec3(.05,.047,.04),jln*(1.-air)*.62); col=mix(col,vec3(.60,.565,.49)*(.72+ls*.9),raya*.74);
    } else if(uTema==1){
      vec3 kr=vec3(.955,.94,.90), tn=mix(kr,w,.62); col=tn*mix(1.,ra,.16+.40*rek)*(.985+.03*dt1); col=mix(col,mix(kr*.96,w,.66)*vec3(.985,1.,.965),kp*.8); vec3 bl=mix(w*vec3(.86,.80,.78),vec3(.56,.44,.38),.16+.16*rapat);
      col=mix(col,mix(tn,bl,.35),max(bg,kp*.3)*.8); col=mix(col,bl*(1.16-.30*ra),mix(at,max(bg,kp*.35)*.62,jauh*.5)); col=mix(col,mix(vec3(.735,.825,.885),w,.09)*(.82+.18*ra),air*.92); col=mix(col,mix(kr,w,.50)*vec3(.965,1.,.985)*(.50+.50*ra)*1.05,sw*.8);
      col=mix(col,mix(vec3(.985,.975,.945),w,.16),jln*(1.-air)*.88); col=mix(col,vec3(1.,.99,.965),raya*.9);
    } else {
      vec3 tanah=vec3(.40,.39,.345)*(.80+.40*dt1), genteng=mix(vec3(.62,.58,.54),vec3(.63,.46,.37),smoothstep(.42,.72,ra)); vec3 q=tanah*mix(1.,ra,.55); q=mix(q,mix(vec3(.265,.270,.215),vec3(.345,.272,.225),jauh*.8)*(.70+.40*ra),kp*.85); q=mix(q,vec3(.285,.275,.262),bg*.85); q=mix(q,genteng*(1.22-.50*ra),at*mix(.92,.72,kp)); q=mix(q,mix(vec3(.105,.205,.225),vec3(.24,.36,.38),smoothstep(.45,.9,ns(km*.045+7.)))*(.7+.4*ra),air*.95); q=mix(q,mix(vec3(.36,.40,.33),vec3(.50,.50,.42),ns(km*.07))*(.35+.65*ra),sw*.85); q=mix(q,vec3(.60,.585,.55),jln*(1.-air)*.7); q=mix(q,vec3(.74,.72,.68),raya*.8);
      float l=dot(q,vec3(.33)); col=mix(q,l*mix(vec3(.66),w*1.5,.70)+w*.06,.46)*1.02;
    }
  }
#endif
  if(hujan>0.) col=uTema==1?mix(col,col*vec3(.80,.885,.93),hujan*.62):uTema==0?mix(col,col*vec3(.70,.86,.93)+vec3(0.,.008,.014),hujan*.60):mix(col,col*vec3(.66,.76,.86),hujan*.55);
  // sawah tergenang: petak-petak air kecil, tanda sawah di peta topografi
  float sw=genang*dekat*(1.-tutup); if(sw>.05&&darat>.5){ vec2 q=vec2(km.x*.25,km.y*.42), i=floor(q); q.x+=.5*mod(i.y,2.); i=floor(q); vec2 z=abs(fract(q)-.5); float w=max(.12,1.1*uDpr/uZ*.42); float a=smoothstep(w+.06,w-.02,z.y)*smoothstep(.36,.30,z.x)*step(h21(i),.80); col=mix(col,uTema==1?vec3(.55,.66,.74):col*1.25+vec3(.02,.045,.055),a*min(1.,sw*1.5)*.55); }
  // ---- sungai, jalan, rel
#ifndef KOTA
  float ws=mix(max(.55,uTebal*.30),(.75+.3*zu)*uDpr,tajam); float sung=smoothstep(ws+.8,ws-.4,jd.x)*smoothstep(.12,.4,zu)*step(jd.x,8.4*uPx*uZ);
  vec3 cs=uTema==0?mix(vec3(.243,.384,.318),vec3(.23,.42,.43),.5):uTema==1?vec3(.87,.905,.94):vec3(.03,.035,.045); col=mix(col,cs,sung*(uTema==1?.5:.85)*(X.r>.75&&uTema==0?.55:1.));
  float ra=smoothstep(.42,1.1,zu); float wr=mix(max(.5,uTebal*.16),(.35+.22*zu)*uDpr,tajam); float rel=smoothstep(wr+.8,wr-.3,jd.z)*ra, jal=smoothstep(wr+1.,wr-.2,jd.y)*ra*.8; float red=X.r>.75?.45:1.;
  if(uTema==0){ col=mix(col,vec3(.46,.44,.36),max(rel*.42,jal*.5)*red); } else if(uTema==1) col=mix(col,col*.62,max(rel,jal)*.55); else col=mix(col,col*.55,max(rel,jal)*.5);
#endif
  // ---- arsir tanah yang baru direbut
#ifdef KOTA
  float ar=arsir((km.x+km.y)*.7071,zu,8.,.85)*.62*(1.-wj*.6); // arsir kota tipis: bloknya harus tetap terbaca
#else
  float ar=arsir((km.x+km.y)*.7071,zu,9.,1.75);
#endif
  col=mix(col,uTema==1?col*.86+vec3(.05):col*.62+vec3(.006),ar*smoothstep(.02,.35,baru)*(uTema==2?.45:.62)*darat);
  if(uTema==2&&H>0.){ float tt=titik(km,zu,5.8); float bd=smoothstep(uTebal*3.4+3.,uTebal*.8,px); col=mix(col,mix(vec3(.95,.86,.90),W.rgb*1.7+.12,.55),tt*bd*.85); }
  col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.82,.98,.98),uRencana*(uTema==0?.72:.35));
  // ---- batas damai: garis rambut
  float bw=.55*uDpr; float bt=smoothstep(bw+.9,bw-.4,pb); col=mix(col,uTema==1?vec3(.72,.55,.50):uTema==0?col*.45+vec3(.10,.12,.12):col*.4+vec3(.25),bt*(uTema==1?.75:.62)*darat);
  if(uPilih>0){ float p=me==uPilih?1.:0.; col=uTema==1?mix(mix(col,vec3(dot(col,vec3(.33))),.35)*.80,col*1.03,p):mix(col*.62,col*1.22+W.rgb*.10+.035,p); }
#ifdef KOMANDO
  float kd=uKomando>0.?smoothstep(.3,.7,texture(tKomando,uv).r):1.; if(uKomando>0.&&me==uSaya){ // tanah yang dipegang jenderal sedikit pudar
    float r=(1.-kd)*min(1.,uKomando); vec3 ab=vec3(dot(col,vec3(.3,.5,.2))); col=mix(col,uTema==1?mix(col,ab*.5+vec3(.43,.43,.40),.42):mix(col,ab,.34)*.74,r*(uKomando>1.?1.:.72)); }
#endif
  col=mix(col,vec3(.88,.89,.88),X.g*.7);
  // garis pantai
  float pt=smoothstep(1.7*uDpr,0.,abs(sd)*uZ); vec3 hsl=mix(laut,col,darat);
  if(uTema==1) hsl=mix(hsl,vec3(.40,.43,.39),pt*.65); else if(uTema==2) hsl=mix(hsl,vec3(.78,.80,.83),pt*.42); else { hsl=mix(hsl,hsl*.72,pt*.5); hsl+=(1.-darat)*vec3(.05,.085,.09)*smoothstep(-16.,0.,sd)*.7; }
#ifdef PULAU
  if(uTema==1) hsl=mix(hsl,vec3(.60,.70,.78),(1.-darat)*(1.-smoothstep(.7,1.6,abs(-sd*uZ/uDpr-3.6)))*.38*smoothstep(.14,.3,zu)); // garis air kedua sejajar pantai, seperti peta laut lama
#endif
#ifdef KOMANDO
  if(uKomando>0.&&sd<0.){ // garis komando: sejajar pantai, sedikit di lepas pantainya; di darat batasnya sudah terbaca dari pudarnya
    float sg=(textureLod(tPantai,uv,3.7).r*255.-128.)/8.*uPx, dl=min(8.*uDpr,17.*uZ), gk=smoothstep(1.2*uDpr,.3*uDpr,abs(-sg*uZ-dl))*smoothstep(-30.,-25.,sg)*kd*min(1.,uKomando); hsl=mix(hsl,uTema==1?vec3(.17,.22,.22):vec3(.86,.90,.86),gk*(uKomando>1.?.6:.42)); }
#endif
#ifdef KOTA
  if(uTema==2) hsl=mix(hsl,vec3(.082,.180,.205)*(.9+.2*ns(km*.03+uT*.02)),(1.-darat)*.8);
  if(uMalam>0.) hsl=mix(hsl,uTema==1?hsl*vec3(.700,.765,.880)+vec3(.0,.006,.02):uTema==0?hsl*vec3(.68,.68,.82)+vec3(0.,.004,.018):hsl*vec3(.74,.66,.76)+vec3(0.,.003,.012),uMalam); // garis depan dan pasukan digambar sesudahnya, tetap terang
#endif
  // ---- garis depan
  if(H>0.){
    float hot=clamp(panas*1.6,0.,1.); float lb=uTebal*(uTema==1?.62:1.)*(1.+hot*(uTema==1?.75:.22)); float tepi=max(smoothstep(-1.2,.6,sd*uZ),.7*smoothstep(-6.5,-.5,sd)*smoothstep(.8,.45,basah))*smoothstep(1.,.88,basah); // menyambung samar di atas danau dan selat sempit, tetapi tidak menyeberangi laut atau memotong pulau di tengahnya
    if(uTema==0){ float sisi=step(.75,X.r); float ha=smoothstep(uTebal*3.2+4.,0.,px); hsl=mix(hsl,vec3(.208,.275,.341),ha*ha*.62*sisi*tepi); hsl=mix(hsl,hsl*.6,smoothstep(lb+3.*uDpr,lb*.5,px)*.4*tepi*(1.-sisi)); }
    vec2 n=gr/max(length(gr),1e-5); vec2 tl=c/max(uRes.x,uRes.y); float ca=dot(n,tl)*length(tl)*uCA; /* sisi panjang: di layar mendatar geserannya tetap tipis */ vec3 pc=vec3(px-ca,px,px+ca); vec3 ln=1.-smoothstep(vec3(lb*.5-.7),vec3(lb*.5+.7),abs(pc)); 
    vec3 cl=uTema==0?mix(vec3(.70,.735,.755),vec3(.95,.965,.97),hot):uTema==1?mix(vec3(.90,.83,.755),vec3(1.,.95,.88),hot):mix(vec3(.86,.62,.68),vec3(1.,.86,.88),hot);
#ifdef KOTA
    if(uTema==1){ ln=1.-smoothstep(vec3(lb*.68-.7),vec3(lb*.68+.7),abs(pc)); float pg=1.-smoothstep(lb*.68+.7*uDpr,lb*.68+2.1*uDpr,abs(px)); hsl=mix(hsl,vec3(.36,.15,.13),pg*.82*tepi); } // jalan di Atlas juga putih: garisnya diberi pinggiran gelap
#endif
    float bl=exp(-px/(uTebal*1.5+2.*uDpr)); hsl+=cl*bl*hot*(uTema==1?.20:.24)*tepi; hsl=mix(hsl,cl,ln*tepi*(uTema==1?.92:1.));
  }
  hsl=mix(hsl,uTema==0?vec3(.585,.630,.610):uTema==1?vec3(.235,.215,.180):vec3(.600,.625,.665),smoothstep(-.7,.3,luar)*.9); hsl*=bayang; hsl+=(h21(fr+fract(uT)*61.)-.5)*(uTema==1?.008:.014);
  o=vec4(hsl,1.);
}`;

const TILE = 128;
/** pantulan matahari di laut pada tema satelit, km: Atlantik, dan Laut Filipina */
const KILAU: Record<string, [number, number]> = { eropa: [620, 2050], asia: [6250, 4150] };
/**
 * Kisi vektor acak, disaring bilinear oleh GPU: patahan-patahan lurus seperti garis yang ditarik tangan, bukan gelombang mulus.
 * Riak lebar (kisi 36 km) dijumlahkan di sini, bukan di shader, supaya tidak menambah satu pun pembacaan tekstur.
 */
function petaRiak(): Uint8Array {
  let h = 0x2f6e2b1; const r = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }, acak = (n: number) => { const v = new Float32Array(n * n * 2); for (let i = 0; i < n * n; i++) { const a = r() * 6.2831853, l = .55 + .45 * r(); v[i * 2] = l * Math.cos(a); v[i * 2 + 1] = l * Math.sin(a); } return v; };
  const b = new Uint8Array(TILE * TILE * 2), a = acak(TILE), M = TILE / 2, w = acak(M); for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) for (let k = 0; k < 2; k++) { const q = (i: number, j: number) => w[(((y + j) >> 1) % M * M + ((x + i) >> 1) % M) * 2 + k]; b[(y * TILE + x) * 2 + k] = Math.round(127.5 + 127 * (A_SEDANG * a[(y * TILE + x) * 2 + k] + A_LEBAR * (q(0, 0) + q(1, 0) + q(0, 1) + q(1, 1)) / 4) / (A_SEDANG + A_LEBAR)); }
  return b;
}
const SAMPEL = ['tPantai', 'tRelief', 'tJalur', 'tLahan', 'tMedan', 'tWarna', 'tPerang', 'tRiak', 'tCuaca', 'tKota'];
/** peta kepulauan memakai dua lembar rupa: dasar laut dan tanah */ const SAMPEL_PULAU = [...SAMPEL.slice(0, 9), 'tLaut', 'tTanah', 'tKomando'], SAMPEL_KOMANDO = [...SAMPEL.slice(0, 9), 'tKomando'];
/** sel per petak cuaca, sama dengan zona di sim/cuaca.ts */
const PETAK_CUACA = 4;

export class PetaGL {
  gl: WebGL2RenderingContext; private p: WebGLProgram; private u: Uni; private tMedan: WebGLTexture; private tWarna: WebGLTexture; private tPerang: WebGLTexture; private tRiak: WebGLTexture; private tCuaca: WebGLTexture; private tx: WebGLTexture[] = [];
  private buf: Uint8Array; private b32: Uint32Array; private warna = new Uint8Array(64 * 4 * 4); private perang = new Uint8Array(64 * 64); siap = false; ke = 0;
  /** konteks WebGL sedang hilang atau belum selesai dipulihkan */
  hilang = false; private giliran = 0; private penuh = true; private hari = 0;
  /** 1 = sel punya pemilik sendiri (darat atau pulau statis) */
  private isian: Uint8Array;
  /** daftar berantai sel air yang menyalin satu sel daratan: bAwal[sumber] -> sel -> bLanjut[sel] -> ... -> -1 */
  private bAwal: Int32Array; private bLanjut: Int32Array;
  /** rentang kolom yang berubah tiap baris; xa > xb berarti tidak ada */
  private xa: Int16Array; private xb: Int16Array; private keS = 0; private gilir = 0;
  /** musim per petak 40 km: r hujan, g dingin, b sawah tergenang, a dingin di pegunungan */ private cuaca: { w: number; h: number; b: Uint8Array; /** nilai sebelum diratakan, dan baris yang sedang diratakan (-1 = selesai) */ p: Uint8Array; baris: number; /** sel yang diperiksa tiap petak, -1 = laut lepas */ sel: Int32Array; sawah: Int32Array; porsi: Float32Array; hari: number; C: Cuaca | null } | null = null;
  /** tahun jalur yang diminta dan yang terpasang di tekstur */ private tahun = 0; private tahunPasang = 0;
  /** lembar warna kota: hanya peta pertempuran satu kota yang membawanya */ private tRupa: WebGLTexture[] = []; private pJenis = ''; /** topeng wilayah komando, satu byte per sel */ private tKomando: WebGLTexture | null = null; private bKomando: Uint8Array | null = null;
  constructor(public cv: HTMLCanvasElement, private D: Dunia, private base: string, private folder = '') {
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('WebGL2 tidak tersedia'); this.gl = gl;
    this.buf = this.b32 = this.isian = null!; this.xa = this.xb = null!; this.bAwal = this.bLanjut = null!; this.siapkan();
    this.p = null!; this.u = null!; this.tMedan = this.tWarna = this.tPerang = this.tRiak = this.tCuaca = null!; this.bangun();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.hilang = true; const g = ++this.giliran; this.padaHilang(); this.tunggu(g); }); cv.addEventListener('webglcontextrestored', () => void this.pulihkan());
  }
  /** penyangga sebesar kisi teater yang dipakai */
  private siapkan() {
    const D = this.D; this.buf = new Uint8Array(D.n * 4); this.b32 = new Uint32Array(this.buf.buffer); this.xa = new Int16Array(D.gh).fill(D.gw); this.xb = new Int16Array(D.gh).fill(-1);
    this.isian = new Uint8Array(D.n); this.bAwal = new Int32Array(D.n).fill(-1); this.bLanjut = new Int32Array(D.n).fill(-1); this.penuh = true; this.ke = this.keS = this.gilir = 0; this.susunBayang(); this.susunCuaca();
  }
  /** Ganti lembar peta. Tekstur lama dibuang dulu, karena dua lembar sekaligus terlalu besar untuk HP kelas menengah; bila gagal, lembar lama dimuat ulang. Pemanggil menutup layar selama ini. */
  async ganti(D: Dunia, folder: string, maju: (n: number) => void = () => undefined) {
    const gl = this.gl, dulu = this.folder, D0 = this.D; this.siap = false; for (const t of this.tx) gl.deleteTexture(t); this.tx = []; this.folder = folder; this.D = D;
    try { await this.muat(maju); } catch (e) { this.folder = dulu; this.D = D0; await this.muat(); throw e; }
    this.siapkan(); if (this.hilang) return; gl.deleteTexture(this.tMedan); this.tMedan = tekstur(gl, null, gl.RGBA8, gl.RGBA, false, D.gw, D.gh)!; this.bangunCuaca();
  }
  /** Tiap petak memakai sel daratan yang paling dekat ke tengahnya; petak laut di tepi pantai menyalin tetangganya supaya warna musim tidak memudar di pantai. */
  private susunCuaca() {
    const D = this.D; if (!D.muson) { this.cuaca = null; return; } const { gw, gh } = D, P = PETAK_CUACA, w = Math.ceil(gw / P), h = Math.ceil(gh / P), n = w * h, sel = new Int32Array(n).fill(-1), sawah = new Int32Array(n).fill(-1), porsi = new Float32Array(n);
    for (let z = 0; z < n; z++) { let bd = 99, bs = 0, jml = 0, m = 0; const x0 = z % w * P, y0 = ((z / w) | 0) * P; for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const X = x0 + x, Y = y0 + y; if (X >= gw || Y >= gh) continue; const i = Y * gw + X; if (!D.walk[i]) continue; m++; const d = Math.abs(x - 1.5) + Math.abs(y - 1.5), s = D.sawah?.[i] ?? 0; if (d < bd) { bd = d; sel[z] = i; } jml += s; if (s > bs) { bs = s; sawah[z] = i; } } porsi[z] = bs ? jml / m / bs : 0; }
    for (let k = 0; k < 2; k++) { const a = sel.slice(); for (let z = 0; z < n; z++) if (a[z] < 0) for (const j of [z - 1, z + 1, z - w, z + w, z - w - 1, z - w + 1, z + w - 1, z + w + 1]) if (j >= 0 && j < n && Math.abs(j % w - z % w) < 2 && a[j] >= 0) { sel[z] = a[j]; break; } }
    this.cuaca = { w, h, b: new Uint8Array(n * 4), p: new Uint8Array(n * 4), baris: -1, sel, sawah, porsi, hari: -1, C: null };
  }
  /** Perbarui warna musim bila harinya berganti. Teater tanpa cuaca per wilayah memakai satu musim untuk seluruh peta. */
  segarCuaca(C: Cuaca | null, hari: number) {
    const q = this.cuaca; if (!q || !C || this.hilang) return; hari = Math.floor(hari); const { w, h, b, sel, sawah, porsi, p } = q, n = w * h, awal = q.C !== C; if (awal || (q.baris < 0 && q.hari !== hari)) {
    q.C = C; q.hari = hari; q.baris = 0; let ada = false; for (let z = 0; z < n; z++) { const i = sel[z]; if (i < 0) continue; const d = C.dingin(i); p[z * 4] = C.basah(i) * 255; p[z * 4 + 1] = d * 255; if (sawah[z] >= 0) p[z * 4 + 2] = Math.min(255, C.sawah(sawah[z]) * porsi[z] * 255); p[z * 4 + 3] = C.gunungDingin(i) * 255; ada = true; } if (!ada) { q.baris = -1; return; } }
    if (q.baris < 0) return;
    // batas daerah hujan diratakan: di alam tidak ada garis lurus antara daerah basah dan kering
    // dicicil dua belas bingkai supaya pergantian hari tidak tersendat di HP; saat perang baru dibuka langsung penuh
    const y1 = awal ? h : Math.min(h, q.baris + Math.ceil(h / 12)); for (let y = q.baris; y < y1; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) { let v = 0, m = 0; const z = (y * w + x) * 4 + k; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || sel[Y * w + X] < 0) continue; const g = dx || dy ? 1 : 2; v += p[(Y * w + X) * 4 + k] * g; m += g; } b[z] = m ? v / m : 0; }
    q.baris = y1 < h ? y1 : -1; if (q.baris < 0) this.kirimCuaca();
  }
  private kirimCuaca() { const q = this.cuaca; if (!q) return; const gl = this.gl; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, this.tCuaca); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, q.w, q.h, gl.RGBA, gl.UNSIGNED_BYTE, q.b); }
  private bangunCuaca() { const gl = this.gl, q = this.cuaca; if (this.tCuaca) gl.deleteTexture(this.tCuaca); this.tCuaca = tekstur(gl, null, gl.RGBA8, gl.RGBA, false, q?.w ?? 1, q?.h ?? 1)!; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (q) this.kirimCuaca(); }
  /** Rel dan sungai menurut tahun mulai skenario: petak jalur.webp yang berbeda ditimpa, sisanya tetap. */
  async setTahun(tahun: number) {
    this.tahun = tahun; const J = this.D.jalurTahun; if (!J || !J.tahun.includes(tahun) || tahun === this.tahunPasang || !this.siap || this.hilang) return;
    try { const im = await this.petakTahun(tahun, J); if (this.tahun === tahun && this.D.jalurTahun === J && this.siap && !this.hilang) this.timpa(this.tx[2], im, J, tahun); im.forEach(b => b.close()); } catch (e) { console.warn('Jalur tahun itu tidak termuat', e); }
  }
  private lebarJalur = 0;
  private async petakTahun(tahun: number, J: NonNullable<Dunia['jalurTahun']>) {
    const P = J.petak, b = await gambar(`${this.base}peta/${this.folder}jalur-${tahun}.webp`), q = Math.max(1, Math.round(P * this.lebarJalur / 4096));
    const im = await Promise.all(J.s.map((_, k) => createImageBitmap(b, k % 8 * P, (k >> 3) * P, P, P, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(q !== P && { resizeWidth: q, resizeHeight: q }) }))); b.close(); return im;
  }
  private timpa(t: WebGLTexture, im: ImageBitmap[], J: NonNullable<Dunia['jalurTahun']>, tahun: number) {
    const gl = this.gl, kol = Math.round(4096 / J.petak); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); im.forEach((b, k) => { const i = J.s[k]; gl.texSubImage2D(gl.TEXTURE_2D, 0, i % kol * b.width, ((i / kol) | 0) * b.height, gl.RGB, gl.UNSIGNED_BYTE, b); }); gl.generateMipmap(gl.TEXTURE_2D); this.tahunPasang = tahun;
  }
  /** konteks hilang: peta tidak bisa digambar sampai padaPulih */
  padaHilang: () => void = () => undefined;
  /** peta sudah utuh lagi */
  padaPulih: () => void = () => undefined;
  /** percobaan pemulihan habis */
  padaGagal: () => void = () => undefined;
  /** Peramban tidak wajib mengembalikan konteks. Hitung hanya waktu terlihat: di latar belakang ia memang sengaja menahan. */
  private tunggu(g: number, sisa = 10) { setTimeout(() => { if (g !== this.giliran || !this.hilang) return; if (!document.hidden) sisa--; if (sisa <= 0) this.padaGagal(); else this.tunggu(g, sisa); }, 1000); }
  private async pulihkan() {
    const g = ++this.giliran;
    for (let k = 0; k < 5; k++) {
      try { this.bangun(); await this.muat(); if (g !== this.giliran) return; if (this.gl.isContextLost()) throw new Error('konteks hilang lagi'); this.penuh = true; this.kirimWarna(); this.hilang = false; this.padaPulih(); return; }
      catch (e) { if (g !== this.giliran) return; console.warn('Peta belum pulih', e); await new Promise(r => setTimeout(r, 300 * 2 ** k)); if (g !== this.giliran) return; }
    }
    this.padaGagal();
  }
  /** Wilayah komando yang ditonjolkan (poligon bujur-lintang), atau null. Tepinya diratakan supaya batasnya tidak bergerigi sel. */
  setKomando(wilayah: LL[][] | null) {
    const { gw, gh, n } = this.D; if (!this.berkomando || !wilayah) { this.bKomando = null; return; } let b = new Uint8Array(n); const pr = T.khusus?.proyeksi ?? ((x: number, y: number): [number, number] => [x, y]);
    for (const w of wilayah) { const p = w.map(q => pr(q[0], q[1])), x = p.map(q => q[0] / 10), y = p.map(q => q[1] / 10); for (let j = Math.max(0, Math.floor(Math.min(...y))); j <= Math.min(gh - 1, Math.max(...y)); j++) for (let i = Math.max(0, Math.floor(Math.min(...x))); i <= Math.min(gw - 1, Math.max(...x)); i++) if (dalamPoligon((i + .5) * 10, (j + .5) * 10, p)) b[j * gw + i] = 255; }
    for (const l of [1, gw]) { const a = new Uint8Array(n); for (let i = l * 2; i < n - l * 2; i++) a[i] = (b[i] * 2 + b[i - l] * 2 + b[i + l] * 2 + b[i - l * 2] + b[i + l * 2]) >> 3; b = a; } this.bKomando = b; this.kirimKomando();
  }
  get adaKomando() { return !!this.bKomando; }
  private kirimKomando() { const gl = this.gl; if (!this.tKomando || this.hilang) return; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, this.tKomando); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.D.gw, this.D.gh, gl.RED, gl.UNSIGNED_BYTE, this.bKomando ?? new Uint8Array(this.D.n)); }
  /** cabang shader yang dipakai peta ini: KOTA, PULAU, atau kosong */ private get jenis(): 'KOTA' | 'PULAU' | '' { const L = this.D.lapis; return L?.bangunan ? 'KOTA' : L?.kebun ? 'PULAU' : ''; }
  /** teater yang membagi negaranya menurut komando mendapat cabang garis komando; peta kota tidak pernah */ private get berkomando() { return !!T.komando && this.jenis !== 'KOTA'; }
  /** Peta kota dan peta kepulauan memakai cabangnya sendiri dari shader yang sama; peta lain dirakit tanpa cabang itu, jadi hasilnya tidak berubah. */
  private pasangProgram(paksa = false) { const gl = this.gl, k = [this.jenis, this.berkomando && 'KOMANDO'].filter(Boolean).join(' '); if (!paksa && k === this.pJenis) return; const lama = this.p; this.p = program(gl, k ? FS.replace('\n', `\n${k.split(' ').map(q => `#define ${q}\n`).join('')}`) : FS); this.u = new Uni(gl, this.p); this.pJenis = k; if (!paksa && lama) gl.deleteProgram(lama); }
  private bangun() {
    const gl = this.gl; this.tRupa = []; this.tKomando = null; this.pasangProgram(true); gl.bindVertexArray(gl.createVertexArray());
    this.tMedan = tekstur(gl, null, gl.RGBA8, gl.RGBA, false, this.D.gw, this.D.gh)!; this.tWarna = tekstur(gl, null, gl.RGBA8, gl.RGBA, false, 64, 4)!; this.tPerang = tekstur(gl, null, gl.R8, gl.RED, false, 64, 64)!;
    this.tRiak = tekstur(gl, null, gl.RG8, gl.RG, false, TILE, TILE)!; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TILE, TILE, gl.RG, gl.UNSIGNED_BYTE, petaRiak());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.tCuaca = null!; this.bangunCuaca();
  }
  private muatKe = 0; private muatan: Promise<void> | null = null;
  /** Muat semua lembar. Panggilan yang lebih baru (konteks pulih di tengah pergantian peta) menggantikan yang lama, dan yang lama ikut menunggu hasilnya. */
  muat(maju: (n: number) => void = () => undefined): Promise<void> { return this.muatan = this.ambil(++this.muatKe, maju); }
  private async ambil(ke: number, maju: (n: number) => void): Promise<void> {
    const gl = this.gl, maks = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number || 4096, tx: WebGLTexture[] = [], usang = () => { if (ke === this.muatKe) return false; for (const t of tx) gl.deleteTexture(t); return true; }; let k = 0;
    const daftar = ['pantai', 'relief', 'jalur', 'lahan', ...({ KOTA: ['kota'], PULAU: ['laut', 'tanah'], '': [] }[this.jenis])]; this.pasangProgram(); for (const t of this.tRupa) gl.deleteTexture(t); this.tRupa = []; if (this.tKomando) { gl.deleteTexture(this.tKomando); this.tKomando = null; }
    const isi = daftar.map(n => fetch(`${this.base}peta/${this.folder}${n}.webp`).then(r => { if (!r.ok) throw new Error(n); return r.blob(); })); isi.forEach(q => q.catch(() => undefined));
    // dibuka satu per satu: tiga lembar 4096 piksel yang terbuka bersamaan memakan 170 MB, cukup untuk membuat WebView HP kelas menengah ditutup sistem
    for (let i = 0; i < daftar.length; i++) {
      let b = await buka(await isi[i]); if (usang()) { b.close(); return this.muatan!; } if (b.width > maks) { const c = await createImageBitmap(b, { resizeWidth: maks, resizeHeight: Math.round(b.height * maks / b.width) }); b.close(); b = c; } if (usang()) { b.close(); return this.muatan!; }
      if (i === 2) this.lebarJalur = b.width; const dua = daftar[i].startsWith('laut'); /* dasar laut hanya dua saluran */ tx.push(tekstur(gl, b, i < 2 ? gl.R8 : dua ? gl.RG8 : gl.RGB8, i < 2 ? gl.RED : dua ? gl.RG : gl.RGB, true)!); b.close(); maju(++k / daftar.length);
    }
    const J = this.D.jalurTahun, th = this.tahun; this.tahunPasang = 0; if (J?.tahun.includes(th)) { const im = await this.petakTahun(th, J); if (usang()) { im.forEach(b => b.close()); return this.muatan!; } this.timpa(tx[2], im, J, th); im.forEach(b => b.close()); }
    this.tRupa = tx.splice(4); if (this.berkomando) { if (this.bKomando?.length !== this.D.n) this.bKomando = null; this.tKomando = tekstur(gl, null, gl.R8, gl.RED, false, this.D.gw, this.D.gh)!; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); this.kirimKomando(); } this.tx = tx; this.siap = true; if (this.tahun !== th) void this.setTahun(this.tahun);
  }
  /**
   * Sel air di pinggir pantai menyalin daratan terdekat supaya warna selalu penuh sampai garis pantai.
   * Berbeda dari D.bayang, pulau dan semenanjung kecil (jenis 3) ikut menjadi sumber: tanpa itu ujung Saaremaa diwarnai Kurland dari seberang selat.
   */
  private susunBayang() {
    const { gw, gh, n, walk, jenis } = this.D, ax = this.D.awal[T.tahunAsli].milik, dari = new Int32Array(n).fill(-1), I = this.isian; for (let i = 0; i < n; i++) I[i] = walk[i] || jenis[i] ? 1 : 0;
    const urut: [number, number, number][] = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x || y) urut.push([x, y, x * x + y * y]); urut.sort((a, b) => a[2] - b[2]);
    const cari = (i: number, sah: (j: number) => boolean) => { const x = i % gw, y = (i / gw) | 0; for (const [a, b] of urut) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue; const j = Y * gw + X; if (sah(j)) return j; } return -1; };
    // ujung semenanjung yang terlalu kecil untuk diinjak ikut nasib daratan senegaranya; pulau lepas tetap statis
    for (let i = 0; i < n; i++) if (jenis[i] === 3) { const j = cari(i, q => walk[q] === 1 && ax[q] === ax[i]); if (j >= 0 && Math.max(Math.abs(j % gw - i % gw), Math.abs(((j / gw) | 0) - ((i / gw) | 0))) <= 2) { dari[i] = j; I[i] = 0; } }
    for (let i = 0; i < n; i++) if (!walk[i] && !jenis[i]) { const j = cari(i, q => walk[q] === 1 || jenis[q] === 3); if (j >= 0) dari[i] = dari[j] >= 0 && jenis[j] === 3 ? dari[j] : j; }
    for (let i = 0; i < n; i++) if (dari[i] >= 0) { this.bLanjut[i] = this.bAwal[dari[i]]; this.bAwal[dari[i]] = i; }
  }
  /**
   * Kirim hanya potongan yang nilainya benar-benar berubah.
   * Sel front diperiksa tiap bingkai (tetangganya bergilir tiga) supaya geraknya sub-piksel; sisa baris kotor (tanah di belakang yang memulihkan diri) dicicil.
   */
  /** @param deras tanah sedang berpindah seluas negeri: semua baris yang berubah dikirim pada bingkai yang sama, supaya baris yang bertetangga tidak menampilkan hari yang berbeda */
  unggah(M: Medan, hari: number, semua = false, deras = false) {
    this.hari = hari; if (this.hilang) return; const { gw, gh } = this.D, K = M.kotor; if (this.penuh) semua = true;
    if (semua) { this.penuh = false; this.sel(M, hari, 0, this.D.n, true); this.xa.fill(gw); this.xb.fill(-1); K.fill(0); this.kirim(0, 0, gw, gh); return; }
    const g = this.gilir = (this.gilir + 1) % 3; for (let k = 0; k < M.nFront; k++) { const i = M.front[k]; if (k % 3 === g) { this.sel(M, hari, i - 1, i + 2, false); this.sel(M, hari, i - gw, i - gw + 1, false); this.sel(M, hari, i + gw, i + gw + 1, false); } else this.sel(M, hari, i, i + 1, false); }
    // Umur arsiran dihitung shader dari cap tanggal, jadi baris diam tidak perlu dikirim ulang. Sapuan kecil ini hanya menghapus cap yang kedaluwarsa.
    for (let k = 0; k < 3; k++) { K[this.ke] = 1; this.ke = (this.ke + 1) % gh; }
    for (let k = 0, n = 0, batas = deras ? gh : 48; k < gh && n < batas; k++) { const y = this.keS; this.keS = (y + 1) % gh; if (K[y]) { K[y] = 0; n++; this.sel(M, hari, y * gw, (y + 1) * gw, false); } }
    // gabungkan baris berdekatan menjadi kotak selama kotaknya tetap padat: satu panggilan kira-kira semahal 1500 sel
    const { xa, xb } = this; let y0 = -1, y1 = 0, a = 0, b = 0;
    for (let y = 0; y < gh; y++) {
      if (xa[y] > xb[y]) continue; const p = xa[y], q = xb[y] + 1; xa[y] = gw; xb[y] = -1;
      if (y0 >= 0) { const na = Math.min(a, p), nb = Math.max(b, q); if ((nb - na) * (y + 1 - y0) <= (b - a) * (y1 - y0) + (q - p) + 1500) { a = na; b = nb; y1 = y + 1; continue; } this.kirim(a, y0, b, y1); }
      y0 = y; y1 = y + 1; a = p; b = q;
    }
    if (y0 >= 0) this.kirim(a, y0, b, y1);
  }
  private tandai(y: number, x: number) { if (x < this.xa[y]) this.xa[y] = x; if (x > this.xb[y]) this.xb[y] = x; }
  /** Segarkan sel [a, b). Satu teksel: r = pemilik (5 bit), g = keutuhan, b = cap tanggal direbut (seperempat hari, 0 = lama, 255 = bayang pantai), a = panas. */
  private sel(M: Medan, hari: number, a: number, e: number, penuh: boolean) {
    const gw = this.D.gw, I = this.isian, b = this.b32, { milik, utuh, direbut, panas } = M, { bAwal, bLanjut } = this;
    for (let i = a; i < e; i++) {
      if (!I[i]) continue; const lama = b[i], d = direbut[i]; let pn = (panas[i] * 255) | 0; if (!penuh && pn > (lama >>> 24) + 16) { pn = (lama >>> 24) + 16; M.kotor[(i / gw) | 0] = 1; } // cahaya garis menyala bertahap, tidak berkedip
      const v = (milik[i] | Math.max(1, (utuh[i] * 255) | 0) << 8 | (hari - d < 15 ? 1 + Math.floor(d * 4) % 254 : 0) << 16 | pn << 24) >>> 0;
      if (v === lama) continue; b[i] = v; this.tandai((i / gw) | 0, i % gw); const vb = (v | 0xff0000) >>> 0; for (let j = bAwal[i]; j >= 0; j = bLanjut[j]) { b[j] = vb; this.tandai((j / gw) | 0, j % gw); }
    }
  }
  private kirim(x0: number, y0: number, x1: number, y1: number) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tMedan); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, this.D.gw); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, this.buf, (y0 * this.D.gw + x0) * 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); }
  /** sisi: 0 kawan, 1 netral, 2 musuh; kilat 0..1 */
  setWarna(sisi: (n: number) => number, kilat: Float32Array, perang: Uint8Array) {
    const w = this.warna; NEGARA.forEach((_, i) => { for (let t = 0; t < 3; t++) { const c = parseInt(warnaPeta(i, t).slice(1), 16), q = (t * 64 + i) * 4; w[q] = c >> 16; w[q + 1] = (c >> 8) & 255; w[q + 2] = c & 255; w[q + 3] = 255; } const q = (3 * 64 + i) * 4; w[q] = [0, 128, 255][sisi(i)]; w[q + 1] = kilat[i] * 255; w[q + 3] = 255; });
    for (let i = 0; i < 4096; i++) this.perang[i] = perang[i] ? 255 : 0; if (!this.hilang) this.kirimWarna();
  }
  private kirimWarna() { const gl = this.gl; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, this.tWarna); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 4, gl.RGBA, gl.UNSIGNED_BYTE, this.warna); gl.bindTexture(gl.TEXTURE_2D, this.tPerang); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RED, gl.UNSIGNED_BYTE, this.perang); }
  gambar(K: Kamera, s: Suasana, skala: number) {
    if (!this.siap || this.hilang) return; const gl = this.gl, u = this.u, w = Math.max(1, Math.round(K.W * skala)), h = Math.max(1, Math.round(K.H * skala)); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    gl.viewport(0, 0, w, h); gl.useProgram(this.p); [...this.tx, this.tMedan, this.tWarna, this.tPerang, this.tRiak, this.tCuaca, ...this.tRupa, ...(this.tKomando ? [this.tKomando] : [])].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); u.i((this.tRupa.length > 1 ? SAMPEL_PULAU : this.tKomando ? SAMPEL_KOMANDO : SAMPEL)[i], i); });
    u.f('uRes', w, h); u.f('uCam', K.x, K.y); u.f('uKm', this.D.km[0], this.D.km[1]); gl.uniform2i(this.u.l('G'), this.D.gw, this.D.gh); u.f('uZ', K.z * w / K.W); u.f('uDpr', skala); u.f('uTebal', s.tebal * skala); u.f('uT', s.t % 1000); u.f('uTgl', this.hari * 4 % 254); u.f('uDingin', s.dingin); u.f('uMalam', s.malam ?? 0); u.f('uPx', this.D.km[0] / (this.D.tex ?? 4096)); u.f('uCuaca', this.cuaca?.C ? 1 : 0); u.f('uKilau', ...(KILAU[T.iklim] ?? [this.D.km[0] * .82, this.D.km[1] * .06])); u.f('uRencana', s.rencana); u.f('uCA', s.tema === 1 ? 0 : 3.4 * skala); u.i('uTema', s.tema); u.i('uPilih', s.pilih); if (this.tKomando) { u.f('uKomando', this.bKomando ? s.komando ?? 0 : 0); u.i('uSaya', s.saya ?? 0); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
