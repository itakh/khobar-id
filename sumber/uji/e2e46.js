// Uji: audio diunduh begitu materi dibuka, sekali saja; gagal di belakang → ketukan Putar mencoba lagi. Restart server2.js dulu.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const api = async (aksi, data, token) => { const r = await (await fetch('http://localhost:8800/exec', { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json(); if (!r.ok) throw Error(aksi + ': ' + r.error); return r.data; };
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  await api('adminUnitSimpan', { id: 'PIS-M01', tipe: 'materi', hariKe: 1, pekan: 1, bab: 1, judul: 'Pengertian', konten: '# Hai', audio: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view', urutan: 1 }, TA);
  for (const wa of ['081200000031', '081200000032']) await api('daftar', { nama: 'Peserta', jk: 'L', wa, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@y.id' });
  await fetch('http://localhost:8800/jam?t=2026-12-07&j=09:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] }), err = [];
  for (const gagal of [false, true]) {
    const wa = gagal ? '081200000032' : '081200000031';
    const p = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', e => err.push(e.message));
    let n = 0; await p.route('**/exec', r => { const a = JSON.parse(r.request().postData() || '{}').aksi; if (a === 'audioAmbil' && ++n === 1 && gagal) return r.abort(); return r.continue(); });
    await p.goto('http://localhost:8800/'); await p.waitForSelector('#f-masuk'); await p.fill('[name=wa]', wa); await p.fill('[name=password]', 'abcdef'); await p.click('#f-masuk button[type=submit]'); await p.waitForTimeout(2500);
    await p.evaluate(() => bukaUnit('PIS-M01')); await p.waitForSelector('#b-muat-audio'); await p.waitForTimeout(1500); const sebelum = n;
    await p.click('#b-muat-audio'); await p.waitForSelector('.lembar audio', { timeout: 8000 }).catch(() => {});
    const ada = !!(await p.$('.lembar audio'));
    ok(sebelum === 1 && ada && n === (gagal ? 2 : 1), (gagal ? 'unduhan latar gagal → ketukan mencoba lagi' : 'audio sudah terunduh sebelum diketuk, tidak dua kali') + ' (minta ' + n + ')');
    if (!gagal) ok(await p.$eval('.lembar audio', a => a.src.startsWith('blob:')), 'diputar dari HP');
  }
  ok(!err.length, 'tanpa galat JS ' + err); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
