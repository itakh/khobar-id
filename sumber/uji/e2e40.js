// Uji: Pesanan buku (admin) + kartu promosi PO di Beranda peserta. Restart server2.js dulu.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
const jam = (t, j) => fetch('http://localhost:8800/jam?t=' + t + '&j=' + j);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await jam('2026-12-01', '10:00');
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' }, TA);
  await api('adminPengaturanSimpan', { bankNama: 'BSI', rekeningNo: '7123456789', rekeningNama: 'KHOBAR', danaNo: '081320984388', danaNama: 'Iqbal T' }, TA);
  const rp = await api('daftar', { nama: 'Peserta Satu', jk: 'L', wa: '081200000021', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@y.id' });
  await api('adminBukuAtur', { poBuka: '2026-12-15', poTutup: '2026-12-21' }, TA);
  await jam('2026-12-15', '09:00');
  for (const [n, w, j] of [['Abdullah Hakim', '081234567890', 2], ['Fatimah Az-Zahra', '081300000001', 1], ['Umar', '081300000002', 3]])
    await api('bukuPesan', { nama: n, wa: w, alamat: 'Jl. Sinarjaya RT 01 RW 16, Batujajar, Kab. Bandung Barat 40561', jumlah: j, caraBayar: 'Transfer BSI' });
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const pa = await ctx.newPage(); pa.on('pageerror', e => err.push(e.message));
  await pa.goto('http://localhost:8800/'); await pa.waitForSelector('#f-masuk'); await pa.fill('[name=wa]', '0811111111'); await pa.fill('[name=password]', 'rahasia'); await pa.click('#f-masuk button[type=submit]'); await pa.waitForTimeout(3500);
  await pa.click('[data-v=lainnya] >> visible=true'); await pa.waitForTimeout(800); await pa.screenshot({ path: '/tmp/b1_lainnya.png' });
  await pa.click('[data-ln-buku]'); await pa.waitForTimeout(1500); await pa.screenshot({ path: '/tmp/b2_daftar.png' });
  ok((await pa.$$('[data-pesanan]')).length === 3, 'tiga pesanan baru');
  await pa.click('[data-pesanan]'); await pa.waitForTimeout(600); await pa.screenshot({ path: '/tmp/b3_lembar.png' });
  await pa.fill('.lembar [name=ongkir]', '18000'); await pa.click('.lembar [data-simpan-ongkir]'); await pa.waitForTimeout(1500); await pa.screenshot({ path: '/tmp/b4_ongkir.png', fullPage: true });
  const [dl] = await Promise.all([pa.waitForEvent('download'), pa.click('.lembar [data-inv]')]); await dl.saveAs('/tmp/inv1.png'); ok(/Invoice SHF-0003/.test(dl.suggestedFilename()), 'unduh invoice ' + dl.suggestedFilename());
  const href = await pa.getAttribute('.lembar [data-wa=invoice]', 'href'); ok(/wa.me\/6281300000002/.test(href) && decodeURIComponent(href).includes('Total: Rp258.000*') && decodeURIComponent(href).includes('DANA 081320984388'), 'tautan WA invoice benar (3×79.000+18.000+3.000=258.000, DANA berawalan 0)');
  await pa.route('https://wa.me/**', r => r.fulfill({ body: 'wa' }));
  const [pop] = await Promise.all([ctx.waitForEvent('page'), pa.click('.lembar [data-wa=invoice]')]); await pop.close();
  await pa.waitForTimeout(2000); await pa.screenshot({ path: '/tmp/b5_invoice.png' });
  ok((await pa.textContent('.lembar h3')).includes('Menunggu bayar'), 'status jadi Menunggu bayar');
  await pa.click('.lembar [data-status=lunas]'); await pa.waitForTimeout(500); await pa.click('.lembar [data-ya]'); await pa.waitForTimeout(2000); await pa.screenshot({ path: '/tmp/b6_lunas.png', fullPage: true });
  ok((await pa.textContent('.lembar h3')).includes('Lunas'), 'status Lunas');
  const [dl2] = await Promise.all([pa.waitForEvent('download'), pa.click('.lembar [data-inv]')]); await dl2.saveAs('/tmp/inv2.png'); ok(/LUNAS/.test(dl2.suggestedFilename()), 'invoice lunas');
  const h2 = decodeURIComponent(await pa.getAttribute('.lembar [data-wa=lunas]', 'href')); ok(h2.includes('masa cetak'), 'pesan mohon tunggu masa cetak');
  const [pop2] = await Promise.all([ctx.waitForEvent('page'), pa.click('.lembar [data-wa=dikirim]')]); await pop2.close(); await pa.waitForTimeout(2000);
  ok((await pa.textContent('.lembar h3')).includes('Siap dikirim'), 'status Siap dikirim');
  await pa.keyboard.press('Escape'); await pa.waitForTimeout(800); await pa.screenshot({ path: '/tmp/b7_daftar2.png' });
  await pa.click('[data-atur]'); await pa.waitForTimeout(500); await pa.screenshot({ path: '/tmp/b8_atur.png' }); await pa.keyboard.press('Escape');
  // peserta
  const pb = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pb.on('pageerror', e => err.push(e.message));
  await pb.goto('http://localhost:8800/'); await pb.waitForSelector('#f-masuk'); await pb.fill('[name=wa]', '081200000021'); await pb.fill('[name=password]', 'abcdef'); await pb.click('#f-masuk button[type=submit]'); await pb.waitForTimeout(4500);
  await pb.screenshot({ path: '/tmp/b9_beranda.png' }); ok(!!(await pb.$('.promo-buku')), 'kartu promosi PO tampil di Beranda peserta');
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
