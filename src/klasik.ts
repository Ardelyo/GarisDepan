/** Mode lama: giliran simultan hot-seat. */
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './ui/styles.css';
import { Game } from './game';
declare global { interface Window { game?: Game } }
export function mulai() {
  document.getElementById('app')!.innerHTML = '<canvas id="map"></canvas><svg width="0" height="0" style="position:absolute"><filter id="mblur"><feGaussianBlur id="mblurStd" stdDeviation="0 0" /></filter></svg><div id="ui"></div>';
  for (const f of ['500 16px "Barlow Condensed"', '700 16px "Barlow Condensed"', '800 16px "Barlow Condensed"', '400 16px Inter', '600 16px Inter', '700 16px Inter']) void document.fonts?.load(f).catch(() => undefined);
  const g = window.game = new Game();
  // MainActivity menanyakan window.perang.kembali() saat tombol kembali Android ditekan; di mode ini pun harus ada yang menjawab
  (window as unknown as { perang: { kembali(): boolean } }).perang = { kembali: () => g.kembali() };
}
