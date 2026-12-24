import { defineConfig } from 'vitest/config';
import { hanyaWoff2, pwa } from './tools/pwa.mjs';
export default defineConfig({
  base: './',
  plugins: [hanyaWoff2(), pwa()],
  // chrome87 = android.minWebViewVersion di capacitor.config.json: ubah keduanya bersama. API dan CSS yang tidak bisa diturunkan esbuild dijaga tools/kompat.mjs.
  build: { target: ['chrome87', 'firefox113', 'safari16.4'], outDir: 'dist' },
  // tools/ holds the slow AI-vs-AI balance batch: run it with `npm run balance`
  // batas bawaan 5 detik terlampaui oleh uji simulasi panjang di mesin yang sibuk
  test: { testTimeout: 60000, setupFiles: ['tests/napas.ts'], include: process.env.GD_BALANCE ? ['tools/balance.test.ts'] : ['tests/**/*.test.ts'] },
});
