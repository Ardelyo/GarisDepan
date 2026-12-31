import '@fontsource/barlow-condensed/latin-600.css'; import '@fontsource/barlow-condensed/latin-ext-600.css';
import '@fontsource/barlow-condensed/latin-700.css'; import '@fontsource/barlow-condensed/latin-ext-700.css';
import '@fontsource/barlow/latin-500.css'; import '@fontsource/barlow/latin-600.css';
import '@fontsource/rokkitt/latin-800.css';
import './ui/gaya.css';
import { bahasaHp, pilihBahasa } from './bahasa/bahasa';
import { Permainan } from './permainan';
import { simp } from './setelan';
export async function mulai() {
  const b = simp.get('gd-bahasa', ''); await pilihBahasa(b === 'id' || b === 'en' ? b : bahasaHp()).catch(e => { console.error(e); });
  for (const f of ['600 16px "Barlow Condensed"', '700 16px "Barlow Condensed"', '800 16px Rokkitt', '500 16px Barlow', '600 16px Barlow']) void document.fonts?.load(f, 'Aęć').catch(() => undefined);
  const p = new Permainan(document.getElementById('app')!); (window as unknown as { perang: Permainan }).perang = p; void p.jalan();
}
