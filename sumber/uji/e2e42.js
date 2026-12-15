// Uji: notifikasi HP (kartu Beranda, sakelar Profil, lembar admin). Restart server2.js dulu. Firebase ditiru di halaman.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
const tiru = `VAPID_KEY = 'UJI'; notifDidukung = function () { return true; }; ambilToken = function () { return Promise.resolve('tokenUji_1234567890abcdefghij'); };
  muatFirebase = function () { return Promise.resolve({ deleteToken: function () { return Promise.resolve(true); } }); };
  window.Notification = { permission: 'default', requestPermission: function () { Notification.permission = 'granted'; return Promise.resolve('granted'); } };`;
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await fetch('http://localhost:8800/jam?t=2026-12-01&j=10:00');
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' }, TA);
  const rd = await api('daftar', { nama: 'Peserta Notif', jk: 'L', wa: '081200000041', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'n@y.id' }); await fetch('http://localhost:8800/jam?t=2026-12-08&j=10:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.evaluate(tiru);
  await pg.fill('[name=wa]', '081200000041'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]'); await pg.waitForTimeout(4000);
  ok(!!(await pg.$('.kartu-notif')), 'kartu Aktifkan pengingat di Beranda'); await pg.screenshot({ path: '/tmp/n1.png', fullPage: true });
  await pg.click('[data-notif-on]'); await pg.waitForTimeout(2000);
  ok(!(await pg.$('.kartu-notif')), 'kartu hilang setelah aktif');
  const n = await api('adminNotifInfo', { id: 'PIS-A01' }, TA); ok(n.ok && n.data.aktif === 1, 'server mencatat 1 peserta aktif');
  await pg.click('[data-v=saya] >> visible=true'); await pg.waitForTimeout(800); await pg.screenshot({ path: '/tmp/n2.png' });
  ok(/Aktif di HP ini/.test(await pg.textContent('.baris-notif')), 'Profil: Pengingat aktif');
  await pg.click('.baris-notif'); await pg.waitForTimeout(400); await pg.click('.lembar [data-ya]'); await pg.waitForTimeout(1500);
  ok(/Bab baru tiap pagi/.test(await pg.textContent('.baris-notif')), 'dimatikan');
  ok((await api('adminNotifInfo', { id: 'PIS-A01' }, TA)).data.aktif === 0, 'server: 0 aktif');
  // admin
  const pa = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pa.on('pageerror', e => err.push(e.message));
  await pa.goto('http://localhost:8800/'); await pa.waitForSelector('#f-masuk'); await pa.evaluate(tiru);
  await pa.fill('[name=wa]', '0811111111'); await pa.fill('[name=password]', 'rahasia'); await pa.click('#f-masuk button[type=submit]'); await pa.waitForTimeout(4000);
  await pa.evaluate(() => { S.akId = 'PIS-A01'; S.tabAk = 'peserta'; buka('angkatan'); }); await pa.waitForTimeout(2500);
  await pa.click('[data-tab-ak="tindak"]'); await pa.waitForTimeout(2500);
  const b = await pa.$('[data-alat=notif]'); ok(!!b, 'admin: baris Notifikasi ke HP peserta');
  if (b) { await b.click(); await pa.waitForTimeout(1500); await pa.screenshot({ path: '/tmp/n3.png' }); ok(/mengaktifkan pengingat/.test(await pa.textContent('.lembar')), 'lembar admin memuat info'); }
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
