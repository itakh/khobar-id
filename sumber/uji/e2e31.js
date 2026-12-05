// Uji: tombol kirim tes "Memproses…" dan pesan tunggu saat server lambat (server2 dengan /jeda)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  console.log(JSON.stringify(await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA)).slice(0,200));
  console.log(JSON.stringify(await api('daftar', { nama: 'Ahmad Fauzi', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@x.id' })).slice(0,200));
  console.log(JSON.stringify(await api('adminSoalImpor', { paket: 'PIS-TH01', mode: 'ganti', baris: [{ tipe: 'PG', soal: 'x', A: 'a', B: 'b', kunci: 'A' }, { tipe: 'BS', soal: 'y', kunci: 'S' }] }, TA)).slice(0,100));
  await fetch('http://localhost:8800/jam?t=2026-12-07&j=10:00');
  const T = (await api('login', { wa: '081200000001', password: 'abcdef' })).data.token;
  const pid = (await api('bootstrap', { beranda: true }, T)).data.beranda.id; console.log('ms', JSON.stringify(await api('materiSelesai', { pid, unitId: 'PIS-M01', posisi: 0 }, T)).slice(0,120));
  const b = await api('bootstrap', { beranda: true }, T);
  const units = (b.data && b.data.beranda && b.data.beranda.units) || [];
  console.log(units.slice(0,6).map(u => u.id + ':' + u.tipe + ':' + u.status).join(' | '));
})();
(async () => {
  await new Promise(r => setTimeout(r, 3000));
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 360, height: 760 } })).newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000001'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForTimeout(3000);
  await pg.evaluate(() => { var u = S.beranda.units.filter(x => x.id === 'PIS-TH01')[0]; mulaiTes(u); });
  await pg.waitForTimeout(2000);
  await pg.screenshot({ path: '/tmp/t1.png' });
  const mulai = await pg.$('#ujian button.btn-utama'); if (mulai) { await mulai.click(); await pg.waitForTimeout(2000); }
  for (let i = 0; i < 30 && !(await pg.$('#uj-selesai')); i++) { const m = await pg.$('#uj-maju'); if (!m) break; await m.click(); await pg.waitForTimeout(100); }
  ok(await pg.$('#uj-selesai'), 'sampai tombol selesai');
  await pg.click('#uj-selesai'); await pg.waitForTimeout(500);
  await fetch('http://localhost:8800/jeda?ms=9000');
  await pg.click('[data-kirim]'); await pg.waitForTimeout(500);
  ok(/Memproses/.test(await pg.textContent('[data-kirim]')), 'tombol kirim: Memproses…');
  await pg.waitForTimeout(6500); ok(await pg.isVisible('#lambat'), 'pesan tunggu tampil di atas layar tes');
  await pg.screenshot({ path: 'ss_lambat_tes.png' });
  await fetch('http://localhost:8800/jeda?ms=100');
  await pg.waitForSelector('#uj-kembali', { timeout: 30000 }); ok(true, 'jawaban terkirim');
  await pg.waitForTimeout(1500); ok(!(await pg.isVisible('#lambat')), 'pesan tunggu hilang');
  console.log('galat:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
