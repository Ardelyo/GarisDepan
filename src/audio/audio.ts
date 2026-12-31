/** Suara permainan: rekaman CC0 yang dirakit tools/aset/suara.py (sumbernya di docs/ASET.md), dan gesekan pensil yang disintesis. */
const BERKAS = import.meta.glob('./berkas/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
const LEDAK = ['ledak1', 'ledak2', 'ledak3', 'ledak4'], MERIAM = ['meriam1', 'meriam2', 'meriam3'], JAUH = ['jauh1', 'jauh2', 'jauh3'], SENAPAN = ['senapan1', 'senapan2', 'senapan3'];
/** detik salinan di kedua ujung berkas putaran (TEPI di suara.py): yang diputar tengahnya, jadi jeda dari penyandi MP3 tidak terdengar */
const TEPI = .3, PERIODE = { garis: 20, sengit: 16 };
const STING = { capture: ['rebut', .5], moment: ['genting', .6], curtain: ['tutup', .5], start: ['buka', .5], click: ['klik', .3], order: ['perintah', .5] } as const;
const PENUH = .8, SUARA_MAKS = 14;
/** pan -1 kiri .. 1 kanan; jauh 0 di tengah layar .. 1 di luar pandangan */
export interface Letak { pan?: number; jauh?: number }

type Jalur = 'efek' | 'suasana' | 'antarmuka';
export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  /** volume per kelompok bunyi, 0..1 */
  private vol = { efek: 1, suasana: 1, antarmuka: 1 }; private jalur: Record<Jalur, GainNode> | null = null;
  private buf = new Map<string, AudioBuffer>();
  private scribble: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private loop: { garis: GainNode; sengit: GainNode } | null = null;
  muted = false;
  private noiseBuf: AudioBuffer | null = null;
  /** asleep = paused or in a menu: the ambience fades out and the context is suspended, UI clicks may still wake it briefly */
  private asleep = false;
  private sleepTimer = 0;
  private level = -1;
  private hidup = 0; private terakhir = new Map<string, number>(); private varian = new Map<string[], number>();

  private ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    const c = this.ctx = new AC();
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : PENUH;
    // banyak ledakan bertumpuk: tanpa penahan, keluarannya pecah di speaker HP
    const tahan = c.createDynamicsCompressor(); tahan.threshold.value = -14; tahan.ratio.value = 6; tahan.attack.value = .004; tahan.release.value = .22;
    this.master.connect(tahan).connect(c.destination);
    const buat = (k: Jalur) => { const g = c.createGain(); g.gain.value = this.vol[k]; g.connect(this.master!); return g; }; this.jalur = { efek: buat('efek'), suasana: buat('suasana'), antarmuka: buat('antarmuka') };
    const len = c.sampleRate * 1.5;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    for (const [jalur, url] of Object.entries(BERKAS)) void this.muat(c, jalur.slice(jalur.lastIndexOf('/') + 1, -4), url);
    // nothing on the native side stops a WebView from playing in the background, so do it here for both modes
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.suspend(); else if (!this.asleep) this.resume(); });
    return c;
  }
  /** berkas yang gagal dibuka hanya membuat satu bunyi hilang, tidak pernah menghentikan permainan */
  private async muat(c: AudioContext, nama: string, url: string) { try { this.buf.set(nama, await c.decodeAudioData(await (await fetch(url)).arrayBuffer())); } catch (e) { console.warn('suara tidak terbuka:', nama, e); } }

  private resume() {
    clearTimeout(this.sleepTimer);
    if (this.ctx && !this.muted && !document.hidden && this.ctx.state !== 'running') void this.ctx.resume().catch(() => undefined);
  }
  private suspend() {
    clearTimeout(this.sleepTimer);
    this.stopScribble();
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => undefined);
  }
  private suspendIn(ms: number) { clearTimeout(this.sleepTimer); this.sleepTimer = window.setTimeout(() => this.suspend(), ms); }
  /** Context ready to play a sound of `dur` seconds. A suspended context freezes its clock: sounds queued on it would all burst out at once later. */
  private ready(dur: number) {
    if (this.muted || document.hidden) return null;
    const c = this.ensure();
    if (!c) return null;
    this.resume();
    if (this.asleep) this.suspendIn(dur * 1000 + 250);
    return c;
  }

  unlock() {
    if (!this.ensure()) return;
    this.resume();
    if (this.asleep) this.suspendIn(600);
  }
  /** Fade the ambience to true silence, then stop the audio clock (no hum, no battery drain). */
  tidur() {
    if (this.asleep) return;
    this.asleep = true;
    this.redam(.1);
    this.suspendIn(550);
  }
  bangun() {
    if (!this.asleep) return;
    this.asleep = false;
    this.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : PENUH;
    if (m) this.suspend(); else if (!this.asleep) this.resume();
  }

  setVolume(v: Record<Jalur, number>) { this.vol = { ...v }; if (this.jalur && this.ctx) for (const k of ['efek', 'suasana', 'antarmuka'] as Jalur[]) this.jalur[k].gain.setTargetAtTime(v[k], this.ctx.currentTime, .03); }

  /** @returns apakah bunyinya benar-benar dimainkan */
  private main(nama: string, g: number, o: { pan?: number; laju?: number; lp?: number; jalur?: Jalur } = {}): boolean {
    const b = this.buf.get(nama), c = this.ready(b?.duration ?? .3);
    if (!c || !b || !this.jalur || !this.vol[o.jalur ?? 'efek'] || this.hidup >= SUARA_MAKS) return false;
    const t = c.currentTime, src = c.createBufferSource(), gain = c.createGain();
    src.buffer = b; src.playbackRate.value = o.laju ?? 1; gain.gain.value = g;
    let ujung: AudioNode = src;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; ujung = ujung.connect(f); }
    ujung = ujung.connect(gain);
    if (o.pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); ujung = ujung.connect(p); }
    ujung.connect(this.jalur[o.jalur ?? 'efek']);
    this.hidup++; src.onended = () => { this.hidup--; };
    src.start(t); return true;
  }
  /** satu dari beberapa rekaman, tidak pernah yang sama dua kali berturut-turut, dengan nada sedikit berbeda */
  private acak(kelompok: string[], g: number, l: Letak, selang: number) {
    const kini = performance.now(), k = kelompok[0]; if (kini - (this.terakhir.get(k) ?? -1e9) < selang) return;
    const n = kelompok.length, i = ((this.varian.get(kelompok) ?? 0) + 1 + Math.floor(Math.random() * (n - 1))) % n, jauh = l.jauh ?? 0;
    if (this.main(kelompok[i], g * (1 - .6 * jauh), { pan: (l.pan ?? 0) * .7, laju: .88 + Math.random() * .24, lp: jauh > .15 ? 9000 * (1 - jauh) ** 2 + 700 : 0 })) { this.varian.set(kelompok, i); this.terakhir.set(k, kini); }
  }

  boom(intensity = .5, l: Letak = {}) { if ((l.jauh ?? 0) > .6) this.acak(JAUH, .25 + .4 * intensity, { pan: l.pan }, 260); else this.acak(LEDAK, .22 + .6 * intensity, l, 110); }
  meriam(l: Letak = {}) { this.acak(MERIAM, .3, l, 170); }
  senapan(l: Letak = {}) { this.acak(SENAPAN, .16, l, 120); }
  sting(kind: keyof typeof STING) { const [n, g] = STING[kind]; this.main(n, g, { jalur: 'antarmuka', ...(kind === 'click' ? { laju: .96 + Math.random() * .08 } : {}) }); }
  plane() { this.main('pesawat', .5, { laju: .94 + Math.random() * .12 }); }

  startScribble() {
    if (this.scribble) return;
    const c = this.ready(60);
    if (!c || !this.jalur || !this.noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 0.8;
    const gain = c.createGain();
    gain.gain.value = 0;
    src.connect(bp).connect(gain).connect(this.jalur.antarmuka);
    src.start();
    this.scribble = { src, gain };
  }
  scribbleSpeed(v: number) {
    if (this.scribble && this.ctx) this.scribble.gain.gain.setTargetAtTime(Math.min(0.09, v * 0.003), this.ctx.currentTime, 0.03);
  }
  stopScribble() {
    if (!this.scribble) return;
    this.scribble.src.stop();
    this.scribble = null;
    if (this.asleep) this.suspendIn(400);
  }

  private redam(tau: number) { this.level = -1; if (this.ctx && this.loop) for (const g of [this.loop.garis, this.loop.sengit]) g.gain.setTargetAtTime(0, this.ctx.currentTime, tau); }
  private putar(nama: 'garis' | 'sengit'): GainNode | null {
    const c = this.ctx!, b = this.buf.get(nama); if (!b) return null;
    const src = c.createBufferSource(), gain = c.createGain(); gain.gain.value = 0;
    src.buffer = b; src.loop = true; src.loopStart = TEPI / 2; src.loopEnd = src.loopStart + PERIODE[nama];
    src.connect(gain).connect(this.jalur!.suasana); src.start(c.currentTime, src.loopStart); return gain;
  }
  /** potongan pendek suasana, untuk mendengar volumenya dari layar setelan */
  contohSuasana() { const c = this.ready(1.8), b = this.buf.get('sengit'); if (!c || !b || !this.jalur) return; const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .15); g.gain.setValueAtTime(.34, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 1.7); s.connect(g).connect(this.jalur.suasana); s.start(t, TEPI); s.stop(t + 1.75); }
  /** Suasana garis depan: 0 sunyi, 1 pertempuran besar di depan mata. Gemuruh jauh berganti menjadi tembakan sengit. */
  setIntensity(level: number) {
    const l = this.muted || this.asleep ? 0 : Math.max(0, Math.min(1, level));
    // called every frame: touch the automation timeline only when it really changes, and never create the context here (no user gesture yet)
    if (!this.ctx || !this.master || Math.abs(l - this.level) < .02 && (l > 0 || this.level === 0)) return;
    if (!this.loop) { if (!l) return; if (!this.buf.has('garis') || !this.buf.has('sengit')) return; this.loop = { garis: this.putar('garis')!, sengit: this.putar('sengit')! }; }
    this.level = l; const t = this.ctx.currentTime;
    this.loop.garis.gain.setTargetAtTime(l ? .1 + .22 * Math.sqrt(l) : 0, t, .9);
    this.loop.sengit.gain.setTargetAtTime(.34 * Math.max(0, l - .3) / .7, t, .9);
  }
}
