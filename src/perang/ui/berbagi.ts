/** Menyerahkan sebuah berkas ke pemain: lembar bagikan di Android, unduhan biasa di web dan Windows. */
type Jembatan = { isNativePlatform?: () => boolean };
export async function serahkan(nama: string, isi: string) {
  if ((window as unknown as { Capacitor?: Jembatan }).Capacitor?.isNativePlatform?.()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: nama, data: isi, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try { await Share.share({ files: [uri] }); } catch (e) { if (!/cancel/i.test(String((e as Error)?.message))) throw e; } return;
  }
  const u = URL.createObjectURL(new Blob([isi], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10_000);
}
/** @returns isi berkas yang dipilih, atau null bila dibatalkan */
export const mintaBerkas = (batas: number) => new Promise<string | null>((ok, no) => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.addEventListener('cancel', () => ok(null));
  i.onchange = () => { const f = i.files?.[0]; if (!f) ok(null); else if (f.size > batas) no(new Error('terlalu besar')); else f.text().then(ok, no); }; i.click();
});
