// Uji: masa percobaan pekan 1 (peringatan peserta, keluarkan + tahan, ceklis grup), konfirmasi nomor, nomor di grup
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
const jam = (t, j) => fetch('http://localhost:8800/jam?t=' + t + '&j=' + j);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await jam('2026-12-01', '10:00');
  ok((await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' }, TA)).ok, 'angkatan');
  const T = [], P = [];
  for (let i = 0; i < 4; i++) { const r = await api('daftar', { nama: 'Peserta ' + i, jk: i % 2 ? 'P' : 'L', wa: '08120000001' + i, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: i + '@x.id' }); T.push(r.data.token); P.push(r.data.pendaftaran.id); }
  await jam('2026-12-09', '10:00');
  let b = (await api('bootstrap', { beranda: true }, T[0])).data.beranda; ok(!b.percobaan, 'Rabu: belum ada peringatan');
  await jam('2026-12-10', '10:00');
  b = (await api('bootstrap', { beranda: true }, T[0])).data.beranda; ok(b.percobaan && /Sabtu, 12 Desember 2026/.test(b.percobaan.batasLabel), 'Kamis: peringatan ' + (b.percobaan && b.percobaan.batasLabel));
  await fetch('http://localhost:8800/isi?pid=' + P[1] + '&n=80');
  b = (await api('bootstrap', { beranda: true }, T[1])).data.beranda; ok(!b.percobaan, 'yang sudah tes: tanpa peringatan');
  // nomor di grup
  const w = await api('waGrupSimpan', { pid: P[2], wa: '0857 1234 5678' }, T[2]); ok(w.ok && w.data.waGrup === '6285712345678', 'nomor di grup tersimpan ' + JSON.stringify(w.data || w.error));
  let d = (await api('adminAngkatan', { id: 'PIS-A01' }, TA)).data;
  ok(d.peserta.find(p => p.pid === P[2]).waGrup === '6285712345678', 'admin melihat nomor di grup');
  ok(d.angkatan.percobaan && !d.angkatan.percobaan.lewat, 'percobaan belum lewat');
  const dini = await api('adminKeluarkanPercobaan', { id: 'PIS-A01', n: 2, pids: [P[0]] }, TA); ok(!dini.ok, 'tidak bisa keluarkan sebelum batas: ' + dini.error);
  // UI peserta Kamis
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000010'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]'); await pg.waitForTimeout(3500);
  ok(/Masa percobaan berakhir/.test(await pg.textContent('#konten')), 'kartu peringatan tampil di Beranda'); await pg.screenshot({ path: '/tmp/p1_peringatan.png' });
  await pg.evaluate(() => document.querySelector('#b-wa-grup').scrollIntoView()); await pg.screenshot({ path: '/tmp/p1b_wagrup.png' });
  // Ahad: lewat
  await jam('2026-12-13', '09:00');
  d = (await api('adminAngkatan', { id: 'PIS-A01' }, TA)).data; ok(d.angkatan.percobaan.lewat, 'percobaan lewat Ahad');
  const k = await api('adminKeluarkanPercobaan', { id: 'PIS-A01', n: 2, pids: [P[0], P[1], P[2]] }, TA);
  ok(k.ok && k.data.keluar === 2 && k.data.dilewati === 1, 'keluarkan 2, lewati 1 yang sudah tes ' + JSON.stringify(k.data || k.error));
  d = (await api('adminAngkatan', { id: 'PIS-A01' }, TA)).data;
  ok(d.dikeluarkan.length === 2 && d.dikeluarkan.every(x => x.tahan === 2), 'daftar dikeluarkan + tahan 2');
  ok(!d.peserta.some(p => p.pid === P[0]), 'yang dikeluarkan hilang dari daftar peserta');
  const c = await api('adminKeluarGrup', { pid: P[0], sudah: true }, TA); ok(c.ok && c.data.keluarGrup > 0, 'ceklis grup');
  // UI admin
  const pa = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pa.on('pageerror', e => err.push(e.message));
  await pa.goto('http://localhost:8800/'); await pa.waitForSelector('#f-masuk'); await pa.fill('[name=wa]', '0811111111'); await pa.fill('[name=password]', 'rahasia'); await pa.click('#f-masuk button[type=submit]'); await pa.waitForTimeout(4000);
  const tx = await pa.textContent('#konten'); ok(/belum mengerjakan tes harian/.test(tx) && /dikeluarkan/.test(tx), 'Beranda admin: baris percobaan & ceklis');
  await pa.screenshot({ path: '/tmp/p2_beranda.png', fullPage: true });
  await pa.click('[data-tindak=percobaan]'); await pa.waitForTimeout(800); await pa.screenshot({ path: '/tmp/p3_percobaan.png' });
  ok(/Keluarkan 1 peserta/.test(await pa.textContent('.lembar')), 'lembar percobaan: tombol keluarkan sisa calon');
  await pa.click('.lembar [data-tutup]'); await pa.waitForTimeout(400);
  await pa.click('[data-tindak=ceklis]'); await pa.waitForTimeout(800); await pa.screenshot({ path: '/tmp/p4_ceklis.png' });
  ok(/1\/2/.test(await pa.textContent('.lembar')), 'ceklis menampilkan 1/2 ikhwan');
  await pa.click('.lembar [data-tutup]'); await pa.waitForTimeout(400);
  // konfirmasi daftar
  const pd = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pd.on('pageerror', e => err.push(e.message));
  await pd.goto('http://localhost:8800/?daftar=PIS'); await pd.waitForSelector('#f-daftar');
  await pd.fill('[name=nama]', 'Ahmad Baru'); await pd.evaluate(() => { const b = [...document.querySelectorAll('#f-daftar button, #f-daftar label')].find(x => x.textContent.trim() === 'Ikhwan'); b && b.click(); });
  await pd.fill('[name=wa]', '081299990001'); await pd.fill('[name=email]', 'baru@x.id'); await pd.fill('[name=password]', 'abcdef'); await pd.fill('[name=ulang]', 'abcdef');
  await pd.click('#f-daftar button[type=submit]'); await pd.waitForTimeout(700);
  ok(await pd.$eval('.lembar [data-ok]', b => b.disabled), 'tombol daftar terkunci sebelum dicentang');
  await pd.screenshot({ path: '/tmp/p5_konfirmasi.png' });
  await pd.check('.lembar [data-setuju]'); ok(!(await pd.$eval('.lembar [data-ok]', b => b.disabled)), 'tombol terbuka setelah dicentang');
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
