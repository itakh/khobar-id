const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token, harapGagal) => { const r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json(); if (!r.ok && !harapGagal) console.log('GAGAL', aksi, r.error); return harapGagal ? r : r.data; };
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/IKHWAN', grupAkhawat: 'https://chat.whatsapp.com/AKHAWAT' }, TA);
  const org = [['Ahmad Fauzi', '081200000001', 'L'], ['Muhammad Rizki', '081200000003', 'L'], ['Siti Aisyah', '081200000002', 'P'], ['Nurul Hidayah', '081200000004', 'P']];
  const akun = []; for (const o of org) akun.push(await api('daftar', { nama: o[0], jk: o[2], wa: o[1], password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', kota: 'Bandung' }));
  const d = await api('adminAngkatan', { id: 'PIS-A01' }, TA); const kode = d.kodeHadir;
  ok(/^k[0-9a-f]{7}$/.test(kode), 'kode hadir dibuat: ' + kode);
  ok(d.peserta.every(p => p.saran === 'hadir'), 'saran pengingat = hadir untuk yang belum hadir');
  let r = await api('hadirGrup', { kode: kode + 'P' }, akun[0].token, true); ok(!r.ok && /akhawat/.test(r.error), 'ikhwan pakai tautan akhawat ditolak: ' + r.error);
  r = await api('hadirGrup', { kode: 'kxxxxxxxL' }, akun[0].token, true); ok(!r.ok, 'kode salah ditolak');
  r = await api('hadirGrup', { kode: kode + 'L' }, akun[0].token); ok(r && !r.sudah, 'ikhwan hadir tercatat');
  r = await api('hadirGrup', { kode: kode + 'L' }, akun[0].token); ok(r && r.sudah, 'hadir kedua: sudah');
  const b = await api('beranda', { pid: akun[0].pendaftaran.id }, akun[0].token); ok(b.angkatan.diGrup === true, 'beranda diGrup true');
  const rk = await api('adminRingkas', {}, TA); ok(rk.angkatan[0].diGrup === 1, 'adminRingkas diGrup = 1');

  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = async () => (await br.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 3 })).newPage();
  const err = [];
  // 1) akhawat belum login membuka tautan hadir
  let pg = await ctx(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/?hadir=' + kode + 'P'); await pg.waitForSelector('#f-masuk'); await pg.waitForTimeout(500); await pg.screenshot({ path: 'ss_h1_masuk.png' });
  ok(!(await pg.url()).includes('hadir'), 'URL dibersihkan');
  await pg.fill('[name=wa]', '081200000002'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForSelector('.lembar >> text=kehadiran Anda di grup tercatat'); await pg.waitForTimeout(600); await pg.screenshot({ path: 'ss_h2_berhasil.png' });
  await pg.click('.lembar [data-batal]'); await pg.waitForTimeout(400); ok(!(await pg.$('.kartu-hadir')), 'kartu pengingat hilang setelah hadir');
  // 2) ikhwan yang belum hadir melihat kartu pengingat
  pg = await ctx(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000003'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForSelector('.kartu-hadir'); await pg.waitForTimeout(600); await pg.screenshot({ path: 'ss_h3_pengingat.png' });
  // sudah login lalu ketuk tautan
  await pg.goto('http://localhost:8800/?hadir=' + kode + 'L'); await pg.waitForSelector('.lembar >> text=tercatat'); await pg.click('.lembar [data-batal]'); await pg.waitForTimeout(500); ok(!(await pg.$('.kartu-hadir')), 'login lalu ketuk tautan: tercatat, kartu hilang');
  // 3) admin
  pg = await ctx(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '0811111111'); await pg.fill('[name=password]', 'rahasia'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForSelector('[data-dash]'); await pg.waitForTimeout(500); await pg.screenshot({ path: 'ss_h4_admin_kartu.png' });
  await pg.click('[data-dash]'); await pg.waitForSelector('#b-hadir'); ok((await pg.textContent('#b-hadir')).includes('3/4'), 'tombol Hadir grup 3/4');
  await pg.click('#b-hadir'); await pg.waitForSelector('#isi-hadir .baris-soal'); await pg.waitForTimeout(500); await pg.screenshot({ path: 'ss_h5_lembar.png' });
  await pg.click('[data-wa-hadir]'); await pg.waitForSelector('.lembar [name=teks]'); const teks = await pg.inputValue('.lembar [name=teks]'); ok(teks.includes('AKHAWAT'), 'template WA hadir berisi tautan grup akhawat (Nurul)'); await pg.waitForTimeout(400); await pg.screenshot({ path: 'ss_h6_wa.png' });
  await pg.click('.lembar >> nth=-1 >> [data-batal]'); await pg.waitForTimeout(300);
  await pg.click('[data-tandai]'); await pg.waitForTimeout(800); ok((await pg.textContent('#isi-hadir')).includes('Sudah tercatat (4)'), 'tandai manual');
  await pg.click('[data-tab=sudah]'); await pg.waitForTimeout(400); await pg.screenshot({ path: 'ss_h7_sudah.png' });
  await pg.click('.lembar [data-batal]'); await pg.waitForTimeout(1200); ok((await pg.textContent('#b-hadir')).includes('4/4'), 'dashboard diperbarui 4/4');
  console.log('galat:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
