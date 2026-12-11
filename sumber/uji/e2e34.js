// Uji: alur pendaftaran (konfirmasi WA+email, arahan masuk grup) dan kelas berbayar (halaman bayar mengunci, grup disembunyikan, ?ke=grup)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  const s1 = await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-14', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/IKHWAN', grupAkhawat: 'https://chat.whatsapp.com/AKHAWAT' }, TA);
  ok(s1.ok, 'angkatan ' + (s1.error || ''));
  await fetch('http://localhost:8800/jam?t=2026-12-07&j=10:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const ctx = await br.newContext({ viewport: { width: 360, height: 760 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/?daftar=PIS'); await pg.waitForSelector('#f-daftar');
  await pg.fill('[name=nama]', 'Ahmad Fauzi'); await pg.click('[data-pilih=jk][data-v=L], [name=jk] + *, button[data-v=L]').catch(() => {});
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#f-daftar button, #f-daftar label')].find(x => x.textContent.trim() === 'Ikhwan'); b && b.click(); });
  await pg.fill('[name=wa]', '081200000001'); await pg.fill('[name=email]', 'ahmad@contoh.id');
  await pg.fill('[name=password]', 'abcdef'); await pg.fill('[name=ulang]', 'abcdef');
  await pg.click('#f-daftar button[type=submit]'); await pg.waitForTimeout(600);
  const isi = await pg.textContent('.lembar');
  ok(/Periksa kontak/.test(isi) && /ahmad@contoh\.id/.test(isi) && /812-0000-0001/.test(isi), 'konfirmasi menampilkan WA dan email');
  await pg.screenshot({ path: '/tmp/d1_konfirmasi.png' });
  await pg.check('.lembar [data-setuju]'); await pg.click('.lembar [data-ok]'); await pg.waitForTimeout(4000);
  const isi2 = await pg.textContent('.lembar').catch(() => '');
  ok(/Satu langkah lagi/.test(isi2) && /deskripsi grup/.test(isi2), 'arahan masuk grup muncul setelah daftar');
  ok(await pg.$eval('.lembar [data-grup]', a => a.href).catch(() => '') === 'https://chat.whatsapp.com/IKHWAN', 'tombol grup ikhwan');
  await pg.screenshot({ path: '/tmp/d2_grup.png' });

  // kelas berbayar
  const st = await api('status', {}); const pis = st.data.kelas.find(k => k.id === 'PIS');
  const kd = (await api('adminKelas', {}, TA)).data; const kl = (Array.isArray(kd) ? kd : kd.kelas).find(x => x.id === 'PIS');
  const sk = await api('adminKelasSimpan', { id: 'PIS', kode: 'PIS', nama: kl.nama, deskripsi: kl.deskripsi, aktif: true, biaya: 150000, aturan: kl.aturan }, TA); ok(sk.ok, 'kelas berbayar ' + (sk.error || ''));
  const dB = await api('daftar', { nama: 'Siti Aminah', jk: 'P', wa: '081200000002', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 's@x.id' });
  const TB = dB.data.token;
  const bt = await api('bootstrap', { beranda: true }, TB);
  ok(bt.data.beranda.fase === 'bayar' && !bt.data.beranda.angkatan.grup, 'kelas berbayar: tautan grup disembunyikan sebelum bayar');
  const kh = (await api('adminHadirInfo', { id: 'PIS-A01' }, TA));
  const pg2 = await (await br.newContext({ viewport: { width: 360, height: 760 } })).newPage(); pg2.on('pageerror', e => err.push(e.message));
  await pg2.goto('http://localhost:8800/'); await pg2.waitForSelector('#f-masuk'); await pg2.fill('[name=wa]', '081200000002'); await pg2.fill('[name=password]', 'abcdef'); await pg2.click('#f-masuk button[type=submit]');
  await pg2.waitForTimeout(3500);
  const kon = await pg2.textContent('#konten');
  ok(/#kartu-bayar|Selesaikan pembayaran/.test(kon) && !/Progres materi/.test(kon) && !/Grup WhatsApp/.test(kon), 'Beranda terkunci di halaman pembayaran');
  await pg2.screenshot({ path: '/tmp/d3_bayar.png', fullPage: true });
  // verifikasi admin lalu ?ke=grup
  const pid = bt.data.beranda.id;
  await api('bayarKirim', { pid, data: 'data:image/png;base64,iVBORw0KGgo=' }, TB).catch(() => {});
  const v = await api('adminBayar', { pid, terima: true }, TA); ok(v.ok, 'verifikasi ' + (v.error || ''));
  await pg2.goto('http://localhost:8800/?ke=grup'); await pg2.waitForTimeout(4000);
  const isi3 = await pg2.textContent('.lembar').catch(() => '');
  ok(/terverifikasi/.test(isi3) && (await pg2.$eval('.lembar [data-grup]', a => a.href).catch(() => '')) === 'https://chat.whatsapp.com/AKHAWAT', '?ke=grup membuka arahan grup akhawat setelah verifikasi');
  await pg2.screenshot({ path: '/tmp/d4_kegrup.png' });
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
