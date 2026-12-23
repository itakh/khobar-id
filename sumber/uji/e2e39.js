// Uji: pulihkan peserta yang dikeluarkan di masa percobaan (adminPulihkan + tombol di lembar Ceklis keluar grup)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
const jam = (t, j) => fetch('http://localhost:8800/jam?t=' + t + '&j=' + j);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await jam('2026-12-01', '10:00');
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' }, TA);
  const T = [], P = [];
  for (let i = 0; i < 3; i++) { const r = await api('daftar', { nama: 'Peserta ' + i, jk: 'L', wa: '08120000002' + i, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: i + '@y.id' }); T.push(r.data.token); P.push(r.data.pendaftaranId || (r.data.beranda && r.data.beranda.pid)); }
  if (!P[0]) { const d0 = (await api('adminAngkatan', { id: 'PIS-A01' }, TA)).data; d0.peserta.forEach((p, i) => P[i] = p.pid); }
  await jam('2026-12-13', '09:00');
  const k = await api('adminKeluarkanPercobaan', { id: 'PIS-A01', n: 2, pids: P }, TA); ok(k.ok && k.data.keluar === 3, 'keluarkan 3 ' + JSON.stringify(k.data || k.error));
  const bl = await api('daftarKelas', { kelasId: 'PIS' }, T[0]); ok(!bl.ok, 'yang dikeluarkan tertahan saat daftar: ' + bl.error);
  // API
  const r = await api('adminPulihkan', { pid: P[0] }, TA); ok(r.ok && r.data.tahanDicabut, 'pulihkan via API ' + JSON.stringify(r.data || r.error));
  let d = (await api('adminAngkatan', { id: 'PIS-A01' }, TA)).data;
  ok(d.peserta.some(p => p.pid === P[0]) && !d.dikeluarkan.some(p => p.pid === P[0]), 'kembali ke daftar peserta, hilang dari daftar dikeluarkan');
  const b = await api('bootstrap', { beranda: true }, T[0]); ok(b.ok && !(b.data.beranda && b.data.beranda.tahan), 'peserta bisa membuka berandanya');
  const r2 = await api('adminPulihkan', { pid: P[0] }, TA); ok(!r2.ok, 'tidak bisa dipulihkan dua kali: ' + r2.error);
  // UI
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pa = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pa.on('pageerror', e => err.push(e.message));
  await pa.goto('http://localhost:8800/'); await pa.waitForSelector('#f-masuk'); await pa.fill('[name=wa]', '0811111111'); await pa.fill('[name=password]', 'rahasia'); await pa.click('#f-masuk button[type=submit]'); await pa.waitForTimeout(4000);
  await pa.click('#tindak .adm-baris:has-text("masih di grup WA")'); await pa.waitForTimeout(900); await pa.screenshot({ path: '/tmp/q1_ceklis.png' });
  ok((await pa.$$('.lembar [data-pulih]')).length === 2, 'dua tombol Pulihkan');
  await pa.click('.lembar [data-pulih]'); await pa.waitForTimeout(500); await pa.screenshot({ path: '/tmp/q2_konfirmasi.png' });
  const tombol = await pa.$$('button'); for (const t of tombol.reverse()) { if ((await t.textContent()).trim() === 'Pulihkan' && !(await t.getAttribute('data-pulih'))) { await t.click(); break; } }
  await pa.waitForTimeout(1500); await pa.screenshot({ path: '/tmp/q3_sesudah.png' });
  ok((await pa.$$('.lembar [data-pulih]')).length === 1, 'baris hilang sesudah dipulihkan');
  d = (await api('adminAngkatan', { id: 'PIS-A01' }, TA)).data; ok(d.dikeluarkan.length === 1 && d.peserta.length === 2, 'server: 2 aktif, 1 dikeluarkan');
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
