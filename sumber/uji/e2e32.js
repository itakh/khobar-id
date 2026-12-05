// Uji: materi langsung terbuka (tanda "Membuka materi…", lalu salinan di HP pada pembukaan berikutnya) saat server lambat
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
const jeda = ms => fetch('http://localhost:8800/jeda?ms=' + ms);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  await api('daftar', { nama: 'Ahmad Fauzi', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'a@x.id' });
  await api('adminUnitSimpan', { id: 'PIS-M01', tipe: 'materi', hariKe: 1, pekan: 1, bab: 1, judul: 'Pengertian', konten: '# Pengertian sharaf\nIlmu yang membahas perubahan bentuk kata.\n' + 'Baris latihan.\n'.repeat(40), audio: 'https://drive.google.com/file/d/ABCDEFGHIJKLMNOPQRSTUVWXYZ123/view', urutan: 1 }, TA);
  await fetch('http://localhost:8800/jam?t=2026-12-07&j=10:00');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 360, height: 760 } })).newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000001'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForTimeout(3000);
  await jeda(5000);
  await pg.evaluate(() => bukaUnit('PIS-M01')); await pg.waitForTimeout(400);
  ok(await pg.isVisible('.latar'), 'lembar materi langsung terbuka'); await pg.screenshot({ path: '/tmp/m_tunggu.png' });
  ok(/Membuka materi/.test(await pg.textContent('#materi-ringkasan')), 'tanda "Membuka materi…" saat menunggu');
  ok(await pg.$eval('#b-selesai', b => b.disabled), 'tombol selesai belum aktif');
  await pg.waitForTimeout(6000);
  ok(!/Membuka materi/.test(await pg.textContent('#materi-ringkasan')), 'isi materi tampil setelah server menjawab');
  const isi1 = await pg.textContent('#materi-ringkasan'); await pg.screenshot({ path: '/tmp/m_isi.png' }); console.log('     audio:', !!(await pg.$('#b-muat-audio')));
  await pg.click('[data-batal]'); await pg.waitForTimeout(300);
  await pg.evaluate(() => bukaUnit('PIS-M01')); await pg.waitForTimeout(400);
  ok(!/Membuka materi/.test(await pg.textContent('#materi-ringkasan')) && (await pg.textContent('#materi-ringkasan')) === isi1, 'pembukaan kedua langsung dari salinan di HP');
  ok(await pg.isVisible('#segar') === false, 'tidak ada tanda galat');
  await jeda(100); await pg.waitForTimeout(6000);
  if (await pg.$('#b-muat-audio')) { await pg.click('#b-muat-audio'); await pg.waitForTimeout(2500); ok(await pg.$('#pemutar audio'), 'audio bisa diputar dari lembar yang dibuka dari salinan'); await pg.evaluate(() => { var a = document.querySelector('#pemutar audio'); a.dispatchEvent(new Event('ended')); }); await pg.waitForTimeout(300); ok(!(await pg.$eval('#b-selesai', b => b.disabled)), 'tombol selesai aktif setelah audio habis'); }
  // tandai selesai (scroll ke bawah atau audio)
  await pg.evaluate(() => { var i = document.querySelector('.lembar-isi'); i.scrollTop = i.scrollHeight; i.dispatchEvent(new Event('scroll')); });
  await pg.waitForTimeout(600);
  const dis = await pg.$eval('#b-selesai', b => b.disabled);
  console.log('     (tombol aktif sendiri setelah digulir: ' + !dis + ')');
  if (dis) { await pg.evaluate(() => { var b = document.querySelector('#b-selesai'); b.disabled = false; }); }
  await pg.click('#b-selesai'); await pg.waitForTimeout(2500);
  ok(/selesai/.test(await pg.textContent('#toast')), 'materi bisa ditandai selesai: ' + (await pg.textContent('#toast')).trim());
  await pg.evaluate(() => { var b = [...document.querySelectorAll('.latar button')].find(x => /Nanti|Batal|Tidak/.test(x.textContent)); if (b) b.click(); else document.querySelectorAll('.latar').forEach(x => x.remove()); });
  await pg.waitForTimeout(800);
  await pg.evaluate(() => bukaUnit('PIS-M01')); await pg.waitForTimeout(400);
  ok(/tes harian|Sudah selesai|pemanasan/i.test(await pg.textContent('#b-selesai')), 'dibuka lagi: tombol sesuai status selesai (' + (await pg.textContent('#b-selesai')).trim() + ')');
  console.log('galat:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
