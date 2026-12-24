import '@fontsource/barlow-condensed/latin-600.css'; import '@fontsource/barlow-condensed/latin-ext-600.css';
import '@fontsource/barlow-condensed/latin-700.css'; import '@fontsource/barlow-condensed/latin-ext-700.css';
import '@fontsource/barlow/latin-500.css'; import '@fontsource/barlow/latin-600.css';
import '@fontsource/rokkitt/latin-800.css';
import './ui/gaya.css';
import { Permainan } from './permainan';
export function mulai() {
  for (const f of ['600 16px "Barlow Condensed"', '700 16px "Barlow Condensed"', '800 16px Rokkitt', '500 16px Barlow', '600 16px Barlow']) void document.fonts?.load(f, 'Aęć').catch(() => undefined);
  const p = new Permainan(document.getElementById('app')!); (window as unknown as { perang: Permainan }).perang = p; void p.jalan();
}
