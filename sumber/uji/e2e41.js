// Uji: tombol Pasang aplikasi (layar Masuk, Beranda peserta, Profil) di Android, iPhone, dan WhatsApp in-app. Restart server2.js dulu.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
const UA = { android: 'Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  wa: 'Mozilla/5.0 (Linux; Android 13; SM-A145F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 WhatsApp/2.23',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1' };
(async () => {
  await fetch('http://localhost:8800/jam?t=2026-12-01&j=10:00');
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' }, TA);
  const rd = await api('daftar', { nama: 'Peserta Pasang', jk: 'L', wa: '081200000031', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'p@y.id' }); if (!rd.ok) console.log('daftar', rd.error);
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  for (const [k, ua] of Object.entries(UA)) {
    const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, userAgent: ua, isMobile: true, hasTouch: true })).newPage(); pg.on('pageerror', e => err.push(k + ': ' + e.message));
    await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.waitForTimeout(600);
    ok(!!(await pg.$('.tombol-pasang')), k + ': tombol di layar Masuk');
    await pg.click('.tombol-pasang'); await pg.waitForTimeout(500); await pg.screenshot({ path: '/tmp/p_' + k + '.png' });
    const t = await pg.textContent('.lembar');
    ok(k === 'ios' ? /Tambahkan ke Layar Utama/.test(t) : k === 'wa' ? /Buka di Chrome/.test(t) : /Instal aplikasi/.test(t), k + ': langkah sesuai');
    if (k === 'android') {
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
      await pg.fill('[name=wa]', '081200000031'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]'); await pg.waitForTimeout(4000);
      ok(!!(await pg.$('[data-menu=pasang]')), 'ikon Pasang aplikasi di Menu kelas'); await pg.screenshot({ path: '/tmp/p_beranda.png' });
      await pg.click('[data-menu=pasang]'); await pg.waitForTimeout(400); ok(/Instal aplikasi/.test(await pg.textContent('.lembar')), 'ikon membuka langkah pasang'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
      await pg.click('[data-v=saya] >> visible=true'); await pg.waitForTimeout(800); ok(!!(await pg.$('.tombol-pasang')), 'baris di Profil'); await pg.screenshot({ path: '/tmp/p_profil.png' });
    }
  }
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
