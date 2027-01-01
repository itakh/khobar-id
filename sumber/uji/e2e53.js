// Uji cetak label alamat (Pesanan buku). Nyalakan ulang server2.js dulu. Jalankan: node uji/e2e53.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const U = 'http://localhost:8800', api = async (aksi, data, token) => (await (await fetch(U + '/exec', { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await api('adminPengaturanSimpan', { kontakWa: '081320984388' }, TA); await fetch(U + '/jam?t=2026-12-23&j=09:00');
  const A = ['Jl. Sinarjaya No. 12 RT 01 RW 16, Kp. Sinarjaya, Batujajar Timur, Kec. Batujajar, Kab. Bandung Barat 40561', 'Perumahan Contoh Indah Blok C5 No. 7\nRT 03 RW 09\n\nKel. Sukamaju\nKec. Cilodong\nKota Depok\nJawa Barat 16415 (pagar hijau, sebelah masjid Al-Contoh, titip satpam bila tidak ada orang)', 'Desa Contoh, Lombok', 'Jl. <b>Uji</b> & "Kutip" No. 1, Kec. Contoh, Kota Contoh, Sulawesi Tengah 94111'];
  for (let i = 0; i < 11; i++) { const r = await api('bukuPesan', { nama: ['Siti Aminah', 'Abu Abdillah Muhammad Fulan bin Fulan', 'Ahmad', 'Ummu Contoh'][i % 4] + ' ' + (i + 1), wa: '0812000000' + (10 + i), alamat: A[i % 4], jumlah: i === 1 ? 3 : 1, ambil: i === 10 }); if (!r.ok) console.log(r.error); }
  const ps = (await api('adminPesananBuku', {}, TA)).data.pesanan.reverse(); ok(ps.length === 11, '11 pesanan');
  for (const x of ps.slice(0, 9).concat(ps[10])) { const r = await api('adminPesananUbah', { id: x.id, ongkir: x.ambil ? undefined : 15000, status: 'lunas' }, TA); if (!r.ok) console.log(r.error); }
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-proxy-server'] }), err = [];
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ contentType: 'text/css', body: '' }));
  const a = await ctx.newPage(); a.on('pageerror', e => err.push(e.message));
  await a.goto(U + '/'); await a.waitForSelector('#f-masuk'); await a.fill('[name=wa]', '0811111111'); await a.fill('[name=password]', 'rahasia'); await a.click('#f-masuk button[type=submit]'); await a.waitForTimeout(3000);
  await a.click('[data-v=lainnya] >> visible=true'); await a.waitForTimeout(600); await a.click('[data-ln-buku]'); await a.waitForTimeout(1500); await a.screenshot({ path: '/tmp/lb0.png' });
  await a.click('[data-label]'); await a.waitForTimeout(500); await a.screenshot({ path: '/tmp/lb1.png' });
  const t = await a.innerText('.lembar'); ok(/9 label dipilih/.test(t) && /\(2 lembar\)/.test(t), '9 yang dikirim tercentang, 2 lembar'); ok((t.match(/Alamat pendek/g) || []).length === 2, 'alamat pendek ditandai'); ok((await a.$$('[data-lb]')).length === 10, 'yang belum lunas tidak ada, yang ambil sendiri ada');
  const [w] = await Promise.all([ctx.waitForEvent('page'), a.click('.lembar [data-cetak]')]); w.on('pageerror', e => err.push(e.message)); await w.waitForTimeout(1200); await w.setViewportSize({ width: 900, height: 1200 }); await w.waitForTimeout(400);
  ok((await w.$$('.hal')).length === 2 && (await w.$$('.lb')).length === 9, '2 halaman, 9 label');
  ok(await w.$$eval('.isi', e => e.every(x => x.scrollHeight <= x.clientHeight + 1)), 'semua alamat muat'); ok(!(await w.$('.isi p b')), 'isi alamat tidak dibaca sebagai HTML');
  ok(/0812 0000 0010/.test(await w.innerText('.lb')) && /KHOBAR · 0813 2098 4388/.test((await w.innerText('.dari')).replace(/\s+/g, ' ')), 'penerima dan pengirim');
  await w.pdf({ path: '/tmp/label.pdf', preferCSSPageSize: true, printBackground: true }); await w.close();
  for (const u of ['4', '10']) { await a.bringToFront(); await a.selectOption('.lembar [name=ukuran]', u); const [v] = await Promise.all([ctx.waitForEvent('page'), a.click('.lembar [data-cetak]')]); await v.waitForTimeout(800); ok(await v.$$eval('.isi', e => e.every(x => x.scrollHeight <= x.clientHeight + 1)), 'ukuran ' + u + ': muat'); await v.pdf({ path: '/tmp/label' + u + '.pdf', preferCSSPageSize: true }); await v.close(); }
  await a.click('[data-lb-semua]'); ok(await a.isDisabled('.lembar [data-cetak]'), 'tanpa centang: tombol mati'); ok(!err.length, 'tanpa galat ' + err.join(' | ')); await br.close();
})();
