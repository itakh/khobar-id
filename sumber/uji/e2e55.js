// Uji tampilan KHOBAR Plus. Nyalakan ulang server2.js dulu. Jalankan: node uji/e2e55.js [folder potret]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs');
const U = 'http://localhost:8800', POT = process.argv[2], api = async (aksi, data, token) => (await (await fetch(U + '/exec', { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
const FONT = process.env.FONT; /* folder node_modules/@fontsource untuk potret berhuruf asli */
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token, A = (a, d) => api(a, d, TA);
  if (!(await A('adminKelas', {})).data.length) await A('adminKelasSiapkan', {}).catch(() => {});
  await A('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-01-04', status: 'buka', kuota: 250 });
  const judul = ['Pengertian Ilmu Sharaf', 'Kalimah & Pembagiannya', 'Wazan & Mauzun', 'Wazan Fi’il Madhi', 'Wazan Fi’il Mudhari’'];
  for (const u of (await A('adminKelas', {})).data[0].units.filter(x => x.tipe === 'materi' && x.bab <= 5)) await A('adminUnitSimpan', { id: u.id, kelasId: 'PIS', tipe: 'materi', hariKe: u.hariKe, pekan: u.pekan, bab: u.bab, urutan: u.urutan, judul: judul[u.bab - 1], konten: '# Contoh' });
  await A('adminPengaturanSimpan', { bankNama: 'BSI', rekeningNo: '1234567890', rekeningNama: 'Contoh', danaNo: '081234567890', danaNama: 'Contoh' });
  const T = (await api('daftar', { nama: 'Siti Aminah', jk: 'P', wa: '081270000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@x.id', __ui: 1 })).data.token;
  await fetch(U + '/jam?t=2027-01-04&j=09:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-proxy-server'] }), err = [];
  const masuk = async (wa, pw) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: POT ? 2 : 1, acceptDownloads: true });
    await ctx.route(/fonts\.(googleapis|gstatic)|wa\.me/, r => {
      const m = r.request().url().match(/lokal\/(.+)$/); if (FONT && m) return r.fulfill({ body: fs.readFileSync(FONT + '/' + m[1]), contentType: 'font/woff2' });
      const f = (k, w, fl) => `@font-face{font-family:'${k}';font-weight:${w};src:url(https://fonts.gstatic.com/lokal/${fl}) format('woff2')}`;
      return r.fulfill({ contentType: 'text/css', body: FONT ? [400, 500, 600, 700].map(w => f('Poppins', w, `poppins/files/poppins-latin-${w}-normal.woff2`)).join('') + [400, 700].map(w => f('Scheherazade New', w, `scheherazade-new/files/scheherazade-new-arabic-${w}-normal.woff2`)).join('') : '' });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => err.push(e.message)); await p.goto(U + '/'); await p.waitForSelector('#f-masuk'); await p.fill('[name=wa]', wa); await p.fill('[name=password]', pw); await p.click('#f-masuk button[type=submit]'); await p.waitForTimeout(3000); return p;
  };
  const pot = async (p, n, penuh) => { if (POT) await p.screenshot({ path: POT + '/' + n + '.png', fullPage: !!penuh }); };
  const lembarPenuh = async (p, n) => { if (!POT) return; const t = await p.evaluate(() => { const i = [...document.querySelectorAll('.lembar-isi')].pop(); return i.scrollHeight + 90; }); await p.setViewportSize({ width: 390, height: Math.min(3400, Math.ceil(t / .9)) }); await p.waitForTimeout(300); await pot(p, n); await p.setViewportSize({ width: 390, height: 844 }); };
  let s = await masuk('081270000001', 'abcdef');
  ok(!(await s.$('[data-plus]')), 'sebelum dibuka: tidak ada jejak Plus di Beranda');
  const a = await masuk('0811111111', 'rahasia');
  await a.click('[data-v=lainnya] >> visible=true'); await a.waitForTimeout(600); await a.click('[data-ln-plus]'); await a.waitForTimeout(1500);
  ok(/Belum dibuka/.test(await a.innerText('#isi-plus')), 'admin: halaman Plus terbuka, keadaan belum dibuka');
  await a.click('[data-atur-plus]'); await a.waitForTimeout(400); await a.selectOption('[name=aktif]', '1'); await a.fill('[name=folder]', 'https://drive.google.com/drive/folders/FOLDERPLUS1234567'); await a.fill('[name=meetJadwal]', 'Ahad, 17 Januari 2027, 20.00 WIB'); await a.fill('[name=meetLink]', 'https://meet.google.com/abc-defg-hij');
  await pot(a, '5-admin-atur'); await a.click('[data-ok]'); await a.waitForTimeout(2000);
  ok(/Dibuka/.test(await a.innerText('#isi-plus')) && /Bab 1–20 lengkap/.test(await a.innerText('#isi-plus')), 'admin: Plus dibuka, PDF 20 bab terbaca');
  await s.evaluate(() => localStorage.removeItem('x')); await s.reload(); await s.waitForTimeout(3500);
  ok(await s.$('.plus-kartu') && await s.$('.ma-item[data-plus]'), 'peserta: kartu dan ikon Plus tampil'); await pot(s, '1-beranda', true);
  await s.click('.plus-kartu .pb-tombol'); await s.waitForTimeout(1200);
  ok((await s.$$('.plus-sampel [data-pdf]')).length === 3 && (await s.$$('[data-pdf]')).length === 3, 'hanya 3 PDF contoh Bab 1 yang bisa diunduh'); await lembarPenuh(s, '2-tawaran');
  const [dl] = await Promise.all([s.waitForEvent('download'), s.click('[data-pdf="1|worksheet"]')]); ok(dl.suggestedFilename() === 'KHOBAR PIS Bab 01 Worksheet.pdf', 'contoh worksheet terunduh'); if (POT) await dl.saveAs(POT + '/unduhan-contoh.pdf');
  await s.click('#b-plus-kirim'); ok(/Pilih foto/.test(await s.innerText('#toast')), 'tanpa bukti ditolak');
  ok(/tidak termasuk/.test(await s.innerText('.plus-tahu')) && !/menyusul|bertahap/.test(await s.innerText('.lembar-isi')), 'pemberitahuan sebelum bayar tampil, tidak ada tulisan PDF menyusul');
  await s.setInputFiles('#in-plus', '../ikon-512.png'); await s.click('#b-plus-kirim'); ok(/Centang/.test(await s.innerText('#toast')), 'tanpa centang persetujuan ditolak'); await s.check('#in-plus-setuju'); await s.click('#b-plus-kirim'); await s.waitForTimeout(3000);
  ok(/sedang diperiksa/.test(await s.innerText('.plus-status')), 'setelah kirim: status sedang diperiksa');
  await a.click('[data-v=beranda] >> visible=true'); await a.waitForTimeout(500); await a.reload(); await a.waitForTimeout(4000);
  ok(await a.$('[data-tindak-plus]'), 'admin: muncul di Perlu tindakan'); await pot(a, '6-admin-beranda');
  await a.click('[data-tindak-plus]'); await a.waitForTimeout(1500); await pot(a, '7-admin-plus'); await a.click('[data-plus-pid]'); await a.waitForTimeout(900); ok(await a.$('#plus-bukti img'), 'admin: bukti tampil');
  await a.click('[data-terima]'); await a.waitForTimeout(400); await a.click('[data-ya]'); await a.waitForTimeout(1800); ok(await a.$('.lembar a.btn-wa'), 'setelah verifikasi: tombol kabari WA');
  await s.reload(); await s.waitForTimeout(3500); ok(!(await s.$('.plus-kartu, .plus-status')), 'Plus aktif: kartu penawaran hilang');
  await s.click('.ma-item[data-plus]'); await s.waitForTimeout(1200); ok((await s.$$('[data-pdf]')).length === 60 && await s.$('a[href*="meet.google.com"]'), '60 PDF dan tautan Meet terbuka'); await lembarPenuh(s, '3-aktif');
  await s.click('.latar:last-child [data-tutup]'); await s.click('[data-v=unit] >> visible=true'); await s.waitForTimeout(1500);
  ok((await s.$$('.mb-sel.mb-buka')).length === 5 && /Plus aktif/.test(await s.innerText('.mb-catatan')), 'Materi & Tes: 5 bab pekan 1 terbuka, tes terkunci'); await pot(s, '4-materi');
  ok(!err.length, 'tidak ada galat halaman ' + err.join(' | ')); await br.close();
})().catch(e => { console.log('SALAH', e.message); process.exit(1); });
