// Ikon aplikasi dari bahasa visual game: dua wilayah, garis depan putih, dua pion. node tools/ikon.cjs
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), res = path.join(R, 'android/app/src/main/res');
const seni = (s, mode) => `<canvas id=c width=${s} height=${s}></canvas><script>(()=>{
const c=document.getElementById('c').getContext('2d'),S=${s},m='${mode}';c.scale(S/108,S/108);
// lapisan ikon adaptif: peluncur hanya memperlihatkan 72 dari 108 dp di tengah, jadi gambarnya dikecilkan supaya pion tidak terpotong lingkaran
if(m!=='semua'){c.translate(54,54);c.scale(.76,.76);c.translate(-54,-54);}
const jalur=()=>{c.moveTo(66,-40);c.lineTo(70,-6);c.bezierCurveTo(74,14,44,20,46,40);c.bezierCurveTo(48,58,72,54,68,74);c.bezierCurveTo(66,92,48,92,50,114);c.lineTo(54,150);};
const latar=()=>{c.fillStyle='#17473f';c.fillRect(-40,-40,188,188);c.fillStyle='#5a2a31';c.beginPath();jalur();c.lineTo(150,150);c.lineTo(150,-40);c.fill();
 c.save();c.beginPath();jalur();c.lineTo(-40,150);c.lineTo(-40,-40);c.clip();c.strokeStyle='#0d2b2799';c.lineWidth=2;for(let i=-55;i<270;i+=7){c.beginPath();c.moveTo(i+40,-40);c.lineTo(i-150,150);c.stroke();}c.restore();
 c.lineCap='round';c.beginPath();jalur();c.lineWidth=11;c.strokeStyle='#0b171566';c.stroke();c.beginPath();jalur();c.lineWidth=5.4;c.strokeStyle='#eef2ee';c.stroke();};
const pion=(x,y,r,b,isi,mo)=>{c.save();c.translate(x,y);c.fillStyle='#b3bdba';c.beginPath();for(let i=0;i<8;i++){const a=i/8*6.2832+(b?0:.3927),q=b?(i%2?.86:1.14):1;for(const [d,k] of [[-.23,.95],[-.17,1.28],[.17,1.28],[.23,.95]]){const X=Math.cos(a+d)*r*q*k,Y=Math.sin(a+d)*r*q*k;d===-.23?c.moveTo(X,Y):c.lineTo(X,Y);}c.closePath();}c.fill();
 const f=(k)=>{c.beginPath();if(b){const s=r*1.12*k;c.moveTo(0,-s);c.lineTo(s,0);c.lineTo(0,s);c.lineTo(-s,0);c.closePath();}else c.arc(0,0,r*k,0,7);};f(1.06);c.fill();f(1);c.fillStyle=isi;c.fill();c.lineWidth=r*.12;c.strokeStyle='#e6ebe7';c.stroke();c.strokeStyle=mo;c.lineWidth=r*.15;c.beginPath();c.ellipse(0,0,r*.56,r*.34,0,0,7);c.stroke();c.restore();};
if(m!=='depan')latar();if(m!=='latar'){pion(39,54,15,true,'#152a2e','#4fa39d');}
})()</script>`;
(async () => { const b = await chromium.launch(), p = await b.newPage(); const buat = async (s, mode, out, bulat) => { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<style>body{margin:0;background:transparent}canvas{display:block;${bulat ? 'border-radius:50%' : ''}}</style>` + seni(s, mode)); fs.mkdirSync(path.dirname(out), { recursive: true }); await p.screenshot({ path: out, omitBackground: true }); };
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) { await buat(48 * k, 'semua', `${res}/mipmap-${d}/ic_launcher.png`); await buat(48 * k, 'semua', `${res}/mipmap-${d}/ic_launcher_round.png`, true); await buat(108 * k, 'depan', `${res}/mipmap-${d}/ic_launcher_foreground.png`); await buat(108 * k, 'latar', `${res}/mipmap-${d}/ic_launcher_background.png`); }
  await buat(192, 'semua', `${R}/public/icons/icon-192.png`); await buat(512, 'semua', `${R}/public/icons/icon-512.png`); await buat(512, 'semua', `${R}/public/icons/icon-maskable-512.png`); await buat(180, 'semua', `${R}/public/icons/apple-touch-icon.png`); await b.close(); })();
