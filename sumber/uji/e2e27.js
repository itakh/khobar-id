const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await api('adminPengaturanSimpan', { kontakWa: '081211112222' }, TA);
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  let r = await api('daftar', { nama: 'Tanpa Email', jk: 'L', wa: '081200000009', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: '' }); ok(!r.ok && /email/i.test(r.error), 'server: email wajib (' + r.error + ')');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const ctx = async () => { const p = await (await br.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => err.push(e.message)); return p; };
  let pg = await ctx(); await pg.goto('http://localhost:8800/?daftar=PIS'); await pg.waitForSelector('#f-daftar');
  await pg.fill('[name=nama]', 'Salah Ketik'); await pg.click('[data-pilih=jk] [data-v=L]'); await pg.fill('[name=wa]', '0812 3456 789'); await pg.fill('[name=kota]', 'Garut');
  await pg.fill('[name=password]', 'abcdef'); await pg.fill('[name=ulang]', 'abcdef');
  await pg.click('#f-daftar button[type=submit]'); await pg.waitForTimeout(400); ok((await pg.textContent('.toast, #toast, body')).includes('email'), 'klien: email wajib');
  await pg.fill('[name=email]', 'salah@contoh.id'); await pg.click('#f-daftar button[type=submit]'); await pg.waitForSelector('.nomor-cek'); await pg.waitForTimeout(400);
  ok((await pg.textContent('.nomor-cek')).trim() === '+62 812-3456-789', 'konfirmasi nomor: ' + (await pg.textContent('.nomor-cek')).trim()); await pg.screenshot({ path: 'ss_w1_cek.png' });
  await pg.click('.lembar [data-ok]'); await pg.waitForTimeout(2500); ok(!(await pg.$('#f-daftar')), 'terdaftar setelah "Benar, daftar"');
  // admin tandai
  const ak = (await api('adminAkun', {}, TA)).data.akun.find(a => a.nama === 'Salah Ketik'); ok(ak && ak.email === 'salah@contoh.id', 'email tersimpan');
  let pa = await ctx(); await pa.goto('http://localhost:8800/'); await pa.waitForSelector('#f-masuk'); await pa.fill('[name=wa]', '0811111111'); await pa.fill('[name=password]', 'rahasia'); await pa.click('#f-masuk button[type=submit]');
  await pa.waitForSelector('[data-dash]'); await pa.click('button[data-v=peserta]:visible'); await pa.waitForSelector('[data-akun]'); await pa.click('[data-akun] >> text=Salah Ketik'); await pa.waitForSelector('[data-wa-tandai]');
  ok((await pa.getAttribute('a[href^="mailto:"]', 'href')).includes('salah%40contoh.id'), 'tombol Kirim email (mailto)');
  await pa.click('[data-wa-tandai]'); await pa.click('.lembar >> nth=-1 >> [data-ya]'); await pa.waitForTimeout(1500);
  await pa.click('[data-akun] >> text=Salah Ketik'); await pa.waitForSelector('[data-wa-tandai]'); await pa.waitForTimeout(400); await pa.screenshot({ path: 'ss_w2_admin.png' });
  ok((await pa.textContent('.lembar')).includes('WA tidak aktif'), 'badge & tombol lepas tanda');
  // peserta melihat peringatan (masih login di pg)
  await pg.reload(); await pg.waitForSelector('.kartu-wa-salah'); await pg.waitForTimeout(500); await pg.screenshot({ path: 'ss_w3_peserta.png' });
  ok((await pg.getAttribute('.kartu-wa-salah a', 'href')).startsWith('https://wa.me/6281211112222'), 'tombol hubungi admin');
  r = await api('adminAkunUbah', { id: ak.id, nama: 'Salah Ketik', jk: 'L', wa: '081234567891', kota: 'Garut', email: 'salah@contoh.id' }, TA);
  const ak2 = (await api('adminAkun', {}, TA)).data.akun.find(a => a.id === ak.id); ok(!ak2.waTidakAktif, 'ganti nomor: tanda lepas otomatis');
  console.log('galat:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
