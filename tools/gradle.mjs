/** Jalankan gradlew dari folder android/ di Windows maupun Linux: node tools/gradle.mjs bundleRelease */
import { spawnSync } from 'node:child_process';
const win = process.platform === 'win32', tugas = process.argv.slice(2);
if (tugas.includes('bundleRelease') && !process.env.GD_KEYSTORE) console.warn('\nGD_KEYSTORE belum diisi: AAB ditandatangani kunci debug dan akan DITOLAK Play Store. Lihat docs/PLAYSTORE.md.\n');
const r = spawnSync(win ? '.\\gradlew.bat' : './gradlew', tugas, { cwd: new URL('../android/', import.meta.url), stdio: 'inherit', shell: win });
process.exit(r.status ?? 1);
