// Uji: muat ulang tetap di halaman yang sama (peserta & admin). Restart server2.js dulu.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
const harus = async (...a) => { const r = await api(...a); if (!r.ok) throw Error(a[0] + ': ' + r.error); return r.data; };
const jam = (t, j) => fetch('http://localhost:8800/jam?t=' + t + '&j=' + j);
(async () => {
  const TA = (await harus('login', { wa: '0811111111', password: 'rahasia' })).token;
  await jam('2026-12-01', '10:00');
  await harus('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' }, TA);
  const isi = '# Hai\n' + Array.from({ length: 60 }, (_, i) => 'Paragraf ' + i).join('\n\n');
  await harus('adminUnitSimpan', { id: 'PIS-M01', tipe: 'materi', hariKe: 1, pekan: 1, bab: 1, judul: 'Pengertian', konten: isi, urutan: 1 }, TA);
  await harus('adminSoalImpor', { paket: 'PIS-TH01', mode: 'ganti', baris: [{ tipe: 'PG', soal: 'Soal satu', A: 'a', B: 'b', kunci: 'B' }, { tipe: 'BS', soal: 'Soal dua', kunci: 'S' }] }, TA);
  let T; for (let i = 1; i <= 14; i++) { const r = await harus('daftar', { nama: 'Peserta ' + String(i).padStart(2, '0'), jk: 'L', wa: '0812000000' + (20 + i), password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@y.id' }); if (i === 1) T = r.token; }
  const pid = (await harus('bootstrap', { beranda: true }, T)).beranda.id;
  await jam('2026-12-15', '09:00');
  await harus('bukuPesan', { nama: 'Abdullah', wa: '081234567890', alamat: 'Jl. Sinarjaya RT 01 RW 16, Batujajar, Kab. Bandung Barat 40561', jumlah: 1, caraBayar: 'Transfer BSI' });
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), err = [];
  const masuk = async (wa, pw) => { const p = await (await br.newContext({ viewport: { width: 390, height: 700 } })).newPage(); p.on('pageerror', e => err.push(e.message));
    await p.goto('http://localhost:8800/'); await p.waitForSelector('#f-masuk'); await p.fill('[name=wa]', wa); await p.fill('[name=password]', pw); await p.click('#f-masuk button[type=submit]'); await p.waitForTimeout(3000); await p.evaluate(() => tumpukan.slice().forEach(t => t(true))); return p; };
  const segar = async p => { await p.reload(); await p.waitForTimeout(3000); };
  const st = p => p.evaluate(() => ({ view: S.view, y: Math.round(scrollY), lembar: [...document.querySelectorAll('.lembar-kepala h3')].map(x => x.textContent).join('|'), n: tumpukan.length }));
  const ke = async (p, v) => { await p.click(`[data-v=${v}] >> visible=true`); await p.waitForTimeout(1200); };
  let s, p = await masuk('081200000021', 'abcdef');
  for (const v of ['unit', 'peringkat', 'riwayat', 'saya', 'beranda']) { await ke(p, v); await segar(p); s = await st(p); ok(s.view === v && !s.n, 'peserta: ' + v); }
  await ke(p, 'unit'); await p.evaluate(() => scrollTo(0, 150)); await segar(p); s = await st(p); ok(s.view === 'unit' && s.y === 150, 'peserta: posisi gulir 150 → ' + s.y);
  await p.mouse.move(200, 300); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(900); await p.evaluate(() => tumpukan.slice().forEach(t => t(true)));
  await p.goBack(); await p.waitForTimeout(1200); ok((await st(p)).view === 'beranda', 'tombol kembali sesudah muat ulang → Beranda');
  await ke(p, 'unit'); await p.click('[data-unit=PIS-M01]'); await p.waitForTimeout(1500); await p.evaluate(() => { document.querySelector('.lembar-isi').scrollTop = 500; }); await segar(p);
  s = await st(p); const gl = await p.evaluate(() => (document.querySelector('.lembar-isi') || {}).scrollTop); ok(s.view === 'unit' && s.n === 1 && /Bab 1/.test(s.lembar) && gl === 500, 'peserta: materi terbuka lagi, gulir ' + gl);
  await p.evaluate(() => { const i = document.querySelector('.lembar-isi'); i.scrollTop = i.scrollHeight; }); await p.waitForTimeout(600); await p.click('#b-selesai'); await p.waitForTimeout(2000); await p.evaluate(() => tumpukan.slice().forEach(t => t())); await p.waitForTimeout(1500); await segar(p); s = await st(p); ok(!s.n, 'lembar yang sudah ditutup tidak terbuka lagi');
  await p.click('[data-unit=PIS-TH01]'); await p.waitForTimeout(1200); await p.click('#uj-mulai'); await p.waitForTimeout(1200); await p.click('[data-o=A]'); await segar(p);
  ok(/Lanjutkan/.test(await p.textContent('#uj-mulai').catch(() => '')), 'peserta: tes berjalan → tombol Lanjutkan'); await p.click('#uj-mulai'); await p.waitForTimeout(1200); ok(/1 dari 2 terjawab/.test(await p.textContent('#ujian')), 'jawaban tes tetap ada');
  await p.evaluate(() => { tutupTes(); keluarLokal(); }); await p.waitForTimeout(800); ok(await p.evaluate(() => !sessionStorage.getItem('kho_tempat')), 'keluar: catatan tempat dihapus');
  // admin
  p = await masuk('0811111111', 'rahasia');
  for (const v of ['daftarAk', 'kelas', 'peserta', 'lainnya']) { await ke(p, v); await segar(p); s = await st(p); ok(s.view === v && !s.n, 'admin: ' + v); }
  await p.click('[data-ln-buku]'); await p.waitForTimeout(1500); await p.click('[data-pesanan]'); await p.waitForTimeout(600); await segar(p); s = await st(p); ok(s.view === 'pesananBuku' && s.n === 1, 'admin: pesanan buku + lembar pesanan');
  await p.evaluate(() => tumpukan.slice().forEach(t => t(true))); await p.evaluate(() => { S.tabAtur = 'wa'; buka('sertifikat'); }); await p.waitForTimeout(1200); await segar(p); ok(await p.evaluate(() => S.view === 'sertifikat' && S.tabAtur === 'wa'), 'admin: Pengaturan tab Template WA');
  await ke(p, 'kelas'); await p.click('[data-tab-k=promosi]'); await segar(p); ok(await p.$('#b-landing'), 'admin: Kelas tab Promosi');
  await ke(p, 'daftarAk'); await p.click('[data-dash]'); await p.waitForTimeout(1500); await p.fill('#cari-peserta', 'Peserta 1'); await p.waitForTimeout(900); await p.evaluate(() => { document.querySelectorAll('#konten [data-p]')[3].click(); }); await p.waitForTimeout(1500);
  const a = await st(p); await segar(p); s = await st(p); ok(s.view === 'angkatan' && s.n === 1 && a.lembar && s.lembar === a.lembar && await p.inputValue('#cari-peserta') === 'Peserta 1', 'admin: angkatan + pencarian + detail ' + s.lembar);
  await p.screenshot({ path: '/tmp/t1.png' }); await p.evaluate(() => tumpukan.slice().forEach(t => t(true)));
  for (const t of ['progres', 'peringkat', 'tindak']) { await p.click(`[data-tab-ak=${t}]`); await p.waitForTimeout(800); await segar(p); ok(await p.evaluate(x => S.view === 'angkatan' && S.tabAk === x, t), 'admin: angkatan tab ' + t); }
  await p.evaluate(() => hapusLokal()); await segar(p); ok(await p.evaluate(() => S.view === 'angkatan' && !!S.adminRingkas), 'admin: data ringkas tetap tersedia');
  const p2 = await p.context().newPage(); await p2.goto('http://localhost:8800/'); await p2.waitForTimeout(3000); ok((await st(p2)).view === 'beranda', 'dibuka di tab baru → Beranda');
  await p.evaluate(() => { const t = JSON.parse(sessionStorage.kho_tempat); const tua = () => { t.waktu = Date.now() - 7 * 3600e3; sessionStorage.kho_tempat = JSON.stringify(t); }; window.addEventListener('pagehide', tua); document.addEventListener('visibilitychange', tua); }); await segar(p); ok((await st(p)).view === 'beranda', 'ditinggal > 6 jam → Beranda');
  ok(!err.length, 'tanpa galat JS ' + err.join('; '));
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });
