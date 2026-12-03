const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json()).data;
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  await api('daftar', { nama: 'Ahmad Fauzi', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@x.id' });
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2 })).newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000001'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForSelector('a[href$="panduan-peserta.pdf"]'); ok(true, 'Beranda: tautan panduan (' + await pg.getAttribute('a[href$="panduan-peserta.pdf"]', 'href') + ')');
  await (await pg.$('a[href$="panduan-peserta.pdf"]')).scrollIntoViewIfNeeded(); await pg.waitForTimeout(300); await pg.screenshot({ path: 'ss_g1_beranda.png' });
  await pg.click('button[data-v=saya]:visible, [data-nav=saya]:visible').catch(() => pg.evaluate(() => buka('saya'))); await pg.waitForTimeout(800);
  ok(await pg.$('#app a[href$="panduan-peserta.pdf"]'), 'Profil: tautan panduan');
  await api('adminPengaturanSimpan', { linkPanduan: 'https://drive.google.com/file/d/CONTOH/view' }, TA);
  await pg.reload(); await pg.waitForTimeout(2500); ok(await pg.$('a[href="https://drive.google.com/file/d/CONTOH/view"]'), 'tautan dari Pengaturan dipakai');
  console.log('galat:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
