// Uji: ketukan pada kuis latihan / tes / materi langsung menampilkan tanda memuat dan tidak membuka berkali-kali
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (a, d, t) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi: a, data: d, token: t }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await fetch('http://localhost:8800/jam?t=2026-12-01&j=10:00');
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' }, TA);
  const r = await api('daftar', { nama: 'Peserta Uji', jk: 'L', wa: '081200000061', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'u@x.id' });
  await fetch('http://localhost:8800/jam?t=2026-12-12&j=09:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pg.on('pageerror', e => err.push(e.message));
  // perlambat jawaban server 1,5 detik supaya terlihat seperti di HP
  await pg.route('**/exec', async rt => { await new Promise(x => setTimeout(x, 1500)); rt.continue(); });
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000061'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]'); await pg.waitForTimeout(6000);
  await pg.evaluate(() => buka('materi')); await pg.waitForTimeout(4000);
  const kl = await pg.evaluate(() => { const u = S.beranda.units.find(x => x.tipe === 'kuis_latihan' && x.terbuka); return u && u.id; });
  ok(!!kl, 'ada kuis latihan terbuka: ' + kl);
  await pg.evaluate(id => { for (let i = 0; i < 4; i++) bukaUnit(id); }, kl);
  await pg.waitForTimeout(100);
  ok(/Membuka kuis latihan/.test(await pg.textContent('#lembar-akar')), 'kuis: tanda memuat langsung tampil'); await pg.screenshot({ path: '/tmp/k1_memuat.png' });
  await pg.waitForTimeout(3000);
  ok(await pg.$$eval('#lembar-akar .latar', x => x.length) === 1, 'kuis: hanya satu lembar terbuka (' + await pg.$$eval('#lembar-akar .latar', x => x.length) + ')');
  await pg.screenshot({ path: '/tmp/k2_kuis.png' });
  await pg.click('.lembar [data-tutup]').catch(() => {}); await pg.waitForTimeout(500);
  const th = await pg.evaluate(() => { const u = S.beranda.units.find(x => x.tipe === 'tes_harian'); return u && u.id; });
  const mt = await pg.evaluate(() => { const u = S.beranda.units.find(x => x.tipe === 'materi' && x.terbuka); return u && u.id; });
  await pg.evaluate(id => { bukaUnit(id); bukaUnit(id); }, mt); await pg.waitForTimeout(100);
  ok(/Membuka materi/.test(await pg.textContent('body')), 'materi: tanda memuat langsung tampil');
  await pg.waitForTimeout(3500); ok(await pg.$$eval('#lembar-akar .latar', x => x.length) === 1, 'materi: hanya satu lembar');
  await pg.click('.lembar [data-tutup]').catch(() => {}); await pg.waitForTimeout(500);
  if (th) {
    await pg.evaluate(id => { delete KETUK_UNIT[id]; const u = S.beranda.units.find(x => x.id === id); mulaiTes(u); mulaiTes(u); }, th); await pg.waitForTimeout(100);
    ok(await pg.$$eval('#ujian', x => x.length) === 1 && /Membuka/.test(await pg.textContent('#ujian')), 'tes: satu layar + tulisan Membuka');
    await pg.screenshot({ path: '/tmp/k3_tes.png' });
  }
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
