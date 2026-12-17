// Uji: pesan tunggu tanpa kata "ramai" kecuali ≥ 50 online; membuka aplikasi tidak meminta Beranda dua kali; log tidak menumpang permintaan peserta.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json()).data;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  await api('daftar', { nama: 'Ahmad Fauzi', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', kota: 'Bandung' });
  await fetch('http://localhost:8800/jam?t=2026-12-07&j=09:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 800 } })).newPage(); const err = []; pg.on('pageerror', e => err.push(e.message));
  let minta = []; pg.on('request', r => { if (r.url().endsWith('/exec')) minta.push(JSON.parse(r.postData() || '{}')); });
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000001'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForSelector('#online-bar .on-bar'); await pg.waitForTimeout(800);
  minta = []; await pg.reload(); await pg.waitForSelector('#online-bar .on-bar'); await pg.waitForTimeout(1500);
  const n = a => minta.filter(m => m.aksi === a).length;
  ok(n('bootstrap') === 1 && n('beranda') === 0, 'buka aplikasi: ' + minta.map(m => m.aksi).join(', '));
  ok(minta.filter(m => m._log).every(m => m.aksi === 'online' || m.aksi === 'posisiSimpan'), 'log hanya menumpang permintaan latar');
  const toastT = () => pg.evaluate(() => document.body.innerText);
  await pg.evaluate(() => kabarRamai(0)); let t = await toastT(); ok(/Permintaan sedang diproses, mohon bersabar/.test(t) && !/server sedang ramai/i.test(t), 'coba ulang, sedikit online: "sedang diproses"');
  await pg.evaluate(() => { tandaiTunggu(new Promise(() => {})); LAMBAT.tunggu[0].t -= 7000; cekLambat(); }); t = await pg.innerText('#lambat'); ok(/Permintaan sedang diproses/.test(t) && !/ramai/i.test(t), 'pesan tunggu: ' + t.replace(/\n/g, ' · '));
  await pg.screenshot({ path: '/tmp/tunggu.png' });
  await pg.evaluate(() => { S.online = { t: Date.now(), o: { n: 63, tingkat: 'sedang' } }; cekLambat(); }); t = await pg.innerText('#lambat'); ok(/Server sedang ramai/.test(t), '63 online: ' + t.replace(/\n/g, ' · '));
  /* tindakan yang mengubah data membuang hasil bootstrap */
  minta = []; await pg.evaluate(() => { S.pid && call('bootstrap', { beranda: true }).then(() => call('posisiSimpan', { pid: S.pid, unitId: S.beranda.units[0].id, posisi: 5 })).then(() => call('beranda', { pid: S.pid })); }); await pg.waitForTimeout(1500);
  ok(n('beranda') === 1, 'sesudah ada perubahan, Beranda diminta ulang ke server');
  ok(!err.length, 'tanpa galat JS ' + err); await br.close();
})();
