// Uji ebook & paket di layar: halaman pemesanan, admin, halaman unduh. Restart server2.js dulu. Jalankan: node uji/e2e48.js [induk.pdf lewat env INDUK di server2]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs');
const U = 'http://localhost:8800', api = async (aksi, data, token) => (await (await fetch(U + '/exec', { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
const jam = (t, j) => fetch(U + '/jam?t=' + t + '&j=' + j);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await api('adminPengaturanSimpan', { bankNama: 'BSI', rekeningNo: '7123456789', rekeningNama: 'KHOBAR', danaNo: '081320984388', danaNama: 'Iqbal T' }, TA);
  await jam('2026-12-23', '09:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), err = [];
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }); await ctx.route('https://wa.me/**', r => r.fulfill({ body: 'wa' }));
  const p = await ctx.newPage(); p.on('pageerror', e => err.push(e.message));
  const buka = async () => { await p.goto(U + '/buku/sharaf/index.html'); await p.waitForTimeout(1200); };
  await buka(); ok(!(await p.isVisible('#grupProduk')) && await p.isVisible('#alamat'), 'ebook belum aktif: formulir seperti biasa');
  await p.screenshot({ path: '/tmp/k0.png' });
  // admin mengaktifkan
  const a = await ctx.newPage(); a.on('pageerror', e => err.push(e.message));
  await a.goto(U + '/'); await a.waitForSelector('#f-masuk'); await a.fill('[name=wa]', '0811111111'); await a.fill('[name=password]', 'rahasia'); await a.click('#f-masuk button[type=submit]'); await a.waitForTimeout(3000);
  const keBuku = async () => { await a.click('[data-v=lainnya] >> visible=true'); await a.waitForTimeout(600); await a.click('[data-ln-buku]'); await a.waitForTimeout(1500); };
  await keBuku(); await a.click('[data-atur]'); await a.waitForTimeout(500);
  await a.selectOption('.lembar [name=ebookAktif]', '1'); await a.fill('.lembar [name=ebookFile]', 'https://drive.google.com/file/d/INDUKUJI_1234567890123456789012/view'); await a.screenshot({ path: '/tmp/k1_atur.png' });
  await a.click('.lembar [data-ok]'); await a.waitForTimeout(2500); ok((await a.textContent('#isi-buku')).includes('dijual'), 'admin: ebook aktif'); 
  // pembeli
  await buka(); ok(await p.isVisible('#grupProduk'), 'pilihan produk tampil'); await p.locator('#pesan').screenshot({ path: '/tmp/k2_cetak.png' }); await p.screenshot({ path: '/tmp/k2_hero.png' });
  await p.check('input[value=paket]'); await p.waitForTimeout(200); ok((await p.textContent('#total')) === 'Rp94.000', 'paket 94.000'); ok(await p.isVisible('#setuju') && await p.isVisible('#alamat'), 'paket: alamat + persetujuan');
  await p.check('input[value=ebook]'); await p.waitForTimeout(200); ok((await p.textContent('#total')) === 'Rp39.000' && !(await p.isVisible('#alamat')) && !(await p.isVisible('#janganTf')), 'ebook 39.000, tanpa alamat, tanpa kotak jangan transfer');
  await p.fill('#nama', 'Ahmad Fulan'); await p.fill('#hp', '081200000001'); await p.click('#kirim'); await p.waitForTimeout(700); ok(await p.isVisible('#form'), 'tanpa centang ditahan');
  await p.check('#setuju'); await p.locator('#pesan').screenshot({ path: '/tmp/k3_ebook.png' }); await p.click('#kirim'); await p.waitForTimeout(1500);
  const t = await p.textContent('#sukses'); ok(t.includes('SHF-0001') && t.includes('7123456789') && t.includes('Rp39.000'), 'sukses: nomor, rekening, total'); await p.locator('#pesan').screenshot({ path: '/tmp/k4_sukses.png' });
  await buka(); await p.check('input[value=paket]'); await p.fill('#nama', 'Siti Aminah'); await p.fill('#hp', '081200000002'); await p.fill('#alamat', 'Jl. Sinarjaya RT 01 RW 16, Batujajar, Kab. Bandung Barat 40561'); await p.check('#setuju'); await p.click('#kirim'); await p.waitForTimeout(1500);
  const t2 = await p.textContent('#sukses'); ok(t2.includes('SHF-0002') && !t2.includes('7123456789') && t2.includes('jangan transfer dulu'), 'paket: tetap menunggu invoice');
  // unduh sebelum lunas
  await p.goto(U + '/buku/sharaf/unduh.html?no=SHF-0001'); await p.fill('#hp', '081200000001'); await p.click('#mulai'); await p.waitForTimeout(1000); ok((await p.textContent('#pesan')).includes('belum dikonfirmasi'), 'belum lunas: belum bisa diunduh');
  // admin menandai lunas
  await a.reload(); await a.waitForTimeout(3000); if (!(await a.$('[data-pesanan]'))) await keBuku(); await a.screenshot({ path: '/tmp/k5_daftar.png' });
  await a.click('[data-pesanan]:has-text("Ahmad")'); await a.waitForTimeout(600); await a.screenshot({ path: '/tmp/k6_ebook.png' });
  await a.click('.lembar [data-status=lunas]'); await a.waitForTimeout(400); await a.click('.lembar [data-ya]'); await a.waitForTimeout(2000); await a.screenshot({ path: '/tmp/k7_lunas.png' });
  const w = decodeURIComponent(await a.getAttribute('.lembar [data-wa=lunas]', 'href')); ok(w.includes('unduh.html?no=SHF-0001') && !w.includes('masa cetak'), 'WA lunas ebook: tautan unduh, tanpa masa cetak');
  const [i1] = await Promise.all([a.waitForEvent('download'), a.click('.lembar [data-inv]')]); await i1.saveAs('/tmp/k_inv_ebook.png');
  const [s1] = await Promise.all([a.waitForEvent('download'), a.click('.lembar [data-eb-salinan]')]); await s1.saveAs('/tmp/k_salinan.pdf'); ok(fs.readFileSync('/tmp/k_salinan.pdf').toString('latin1').includes('SHF-0001'), 'admin: salinan pembeli terunduh');
  const [pp] = await Promise.all([ctx.waitForEvent('page'), a.click('.lembar [data-wa=lunas]')]); await pp.close(); await a.waitForTimeout(2000); ok((await a.textContent('.lembar h3')).includes('Terkirim'), 'setelah WA: status Terkirim'); await a.keyboard.press('Escape'); await a.waitForTimeout(500);
  // pembeli mengunduh
  await p.goto(U + '/buku/sharaf/unduh.html?no=SHF-0001'); await p.fill('#hp', '0812-0000-0001'); await p.screenshot({ path: '/tmp/k8_unduh.png' });
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#mulai')]); await d.saveAs('/tmp/k_ebook.pdf'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/k9_jadi.png' });
  const f = fs.readFileSync('/tmp/k_ebook.pdf').toString('latin1'); ok(f.startsWith('%PDF') && f.includes('Ahmad Fulan') && !f.includes('KHOBARSLOT'), 'PDF pembeli ber-watermark (' + f.length + ' byte)');
  // paket: ongkir, total, invoice
  await a.click('[data-tab-b=semua]'); await a.waitForTimeout(1200); await a.click('[data-pesanan]:has-text("Siti")'); await a.waitForTimeout(600); await a.fill('.lembar [name=ongkir]', '18000'); await a.waitForTimeout(100); ok((await a.textContent('#total-psn')) === 'Rp115.000', 'paket: total 79+15+18+3 = 115.000'); await a.click('.lembar [data-simpan-ongkir]'); await a.waitForTimeout(1500);
  const w2 = decodeURIComponent(await a.getAttribute('.lembar [data-wa=invoice]', 'href')); ok(w2.includes('Ebook: Rp15.000') && w2.includes('Total: Rp115.000'), 'WA invoice paket'); const [i2] = await Promise.all([a.waitForEvent('download'), a.click('.lembar [data-inv]')]); await i2.saveAs('/tmp/k_inv_paket.png');
  await a.click('.lembar [data-ubah-psn]'); await a.waitForTimeout(500); ok(!!(await a.$('.lembar [name=produk]')), 'admin bisa mengganti cetak/paket');
  await jam('2027-01-02', '09:00'); await buka(); ok(!(await p.isVisible('#grupProduk')) && await p.isVisible('#form') && (await p.textContent('#total')) === 'Rp49.000' && !(await p.isVisible('#alamat')), '2027: hanya ebook, 49.000'); await p.screenshot({ path: '/tmp/k10_2027.png' }); await p.locator('#pesan').screenshot({ path: '/tmp/k11_2027.png' });
  ok(!err.length, 'tanpa galat JS ' + err.join(' | ')); await br.close();
})();
