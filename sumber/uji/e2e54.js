// Uji nomor resi + kabar WA (Pesanan buku). Nyalakan ulang server2.js dulu. Jalankan: node uji/e2e54.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const U = 'http://localhost:8800', api = async (aksi, data, token) => (await (await fetch(U + '/exec', { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token; await fetch(U + '/jam?t=2026-12-23&j=09:00');
  for (let i = 0; i < 4; i++) await api('bukuPesan', { nama: ['Siti Aminah', 'Abu Fulan', 'Ahmad', 'Ummu Contoh'][i], wa: '0812000045' + (10 + i), alamat: 'Jl. Contoh No. 12 RT 01 RW 16, Batujajar, Bandung Barat', jumlah: 1, ambil: i === 3 });
  const ps = (await api('adminPesananBuku', {}, TA)).data.pesanan.reverse();
  for (const x of ps) await api('adminPesananUbah', { id: x.id, ongkir: x.ambil ? undefined : 15000, status: 'lunas' }, TA);
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-proxy-server'] }), err = [];
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); await ctx.route(/fonts\.(googleapis|gstatic)|wa\.me|whatsapp/, r => r.fulfill({ contentType: 'text/html', body: 'ok' }));
  const a = await ctx.newPage(); a.on('pageerror', e => err.push(e.message));
  await a.goto(U + '/'); await a.waitForSelector('#f-masuk'); await a.fill('[name=wa]', '0811111111'); await a.fill('[name=password]', 'rahasia'); await a.click('#f-masuk button[type=submit]'); await a.waitForTimeout(3000);
  await a.click('[data-v=lainnya] >> visible=true'); await a.waitForTimeout(600); await a.click('[data-ln-buku]'); await a.waitForTimeout(1500);
  await a.click('[data-resi]'); await a.waitForTimeout(500);
  ok((await a.$$('[data-rs]')).length === 3 && await a.isDisabled('[data-rs-simpan]'), '3 pesanan kirim; simpan mati');
  await a.fill('[data-rs-teks]', 'SHF-0001 JX1234567801\nshf 2: jx1234567802\nSHF-0099 JX1234567803\n\nSHF-0003'); await a.click('[data-rs-isi]'); await a.waitForTimeout(300);
  ok(/2 baris tidak dikenali/.test(await a.innerText('[data-rs-gagal]')) && /Simpan 2 resi/.test(await a.innerText('[data-rs-simpan]')), 'daftar terbaca, yang salah dilaporkan'); await a.screenshot({ path: '/tmp/rs1.png' });
  await a.click('[data-rs-simpan]'); await a.waitForTimeout(1500); const k = await a.$$('[data-rs-wa] a'); ok(k.length === 2, 'tombol kabari muncul untuk 2 pesanan');
  const t = decodeURIComponent(await k[0].getAttribute('href')); console.log(t); ok(/JX1234567801/.test(t) && /https:\/\/jet\.co\.id\/track/.test(t) && /\*4510\*/.test(t) && /6281200004510/.test(t), 'pesan WA lengkap');
  await k[0].click(); await a.bringToFront(); await a.waitForTimeout(1200); ok(/Sudah dikabari/.test(await a.innerText('.lembar')), 'tanda dikabari'); await a.evaluate(() => { const e = document.querySelector('.lembar [data-rs]'); e.scrollIntoView(); }); await a.screenshot({ path: '/tmp/rs2.png' });
  await a.click('.lembar [data-batal]'); await a.waitForTimeout(600); await a.click('[data-pesanan="' + ps[0].id + '"]'); await a.waitForTimeout(600); const d = await a.innerText('.lembar'); ok(/JX1234567801/.test(d) && /Kirim ulang nomor resi/.test(d) && /Dikirim/.test(d), 'rincian pesanan menampilkan resi'); await a.screenshot({ path: '/tmp/rs3.png' });
  ok(!err.length, 'tanpa galat ' + err.join(' | ')); await br.close();
})();
