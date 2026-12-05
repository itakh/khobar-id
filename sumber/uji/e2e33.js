// Uji: kecepatan audio 1×/1,5×/2× dan larangan melompat ke bagian yang belum didengar
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  await api('daftar', { nama: 'Ahmad Fauzi', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@x.id' });
  await api('adminUnitSimpan', { id: 'PIS-M01', tipe: 'materi', hariKe: 1, pekan: 1, bab: 1, judul: 'Pengertian', konten: '# Hai', audio: 'https://drive.google.com/file/d/ABCDEFGHIJKLMNOPQRSTUVWXYZ123/view', urutan: 1 }, TA);
  await fetch('http://localhost:8800/jam?t=2026-12-07&j=10:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 360, height: 760 } })).newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000001'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForTimeout(3000);
  // audio uji: 30 detik sunyi (WAV)
  await pg.evaluate(() => {
    const sr = 8000, n = sr * 30, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true);
    AUDIO_URL['PIS-M01'] = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  });
  await pg.evaluate(() => bukaUnit('PIS-M01')); await pg.waitForTimeout(2500);
  await pg.click('#b-muat-audio'); await pg.waitForTimeout(1500);
  ok(await pg.$('#pemutar audio'), 'pemutar tampil');
  ok((await pg.$$('[data-laju]')).length === 3, 'tombol kecepatan 1× 1,5× 2× tampil');
  await pg.screenshot({ path: '/tmp/a_laju.png' });
  await pg.click('[data-laju="2"]'); await pg.waitForTimeout(300);
  ok(await pg.$eval('#pemutar audio', a => a.playbackRate) === 2, 'kecepatan 2× terpasang');
  await pg.click('[data-laju="1.5"]'); await pg.waitForTimeout(1500);
  ok(await pg.$eval('#pemutar audio', a => a.playbackRate) === 1.5, 'kecepatan 1,5× terpasang');
  const t0 = await pg.$eval('#pemutar audio', a => a.currentTime);
  await pg.evaluate(() => { document.querySelector('#pemutar audio').currentTime = 25; }); await pg.waitForTimeout(500);
  const t1 = await pg.$eval('#pemutar audio', a => a.currentTime);
  ok(t1 < 6, 'melompat ke detik 25 ditolak (kembali ke ' + t1.toFixed(1) + ' dtk; sebelumnya ' + t0.toFixed(1) + ')');
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { document.querySelector('#pemutar audio').currentTime = 0; }); await pg.waitForTimeout(500);
  ok(await pg.$eval('#pemutar audio', a => a.currentTime) < 1, 'mundur ke awal boleh');
  ok(await pg.$eval('#b-selesai', b => b.disabled), 'tombol selesai belum aktif');
  await pg.click('[data-batal]'); await pg.waitForTimeout(500);
  await pg.evaluate(() => bukaUnit('PIS-M01')); await pg.waitForTimeout(1500); await pg.click('#b-muat-audio'); await pg.waitForTimeout(1500);
  ok(await pg.$eval('#pemutar audio', a => a.playbackRate) === 1.5 && await pg.$eval('[data-laju="1.5"]', b => b.classList.contains('on')), 'pilihan kecepatan diingat saat dibuka lagi');
  console.log('galat:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
