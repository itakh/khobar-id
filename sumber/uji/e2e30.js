// Uji: tombol "Memproses…" dan pesan tunggu saat server lambat
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
const jeda = ms => fetch('http://localhost:8800/jeda?ms=' + ms);
(async () => {
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  const pg = await (await br.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2 })).newPage(); pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk');
  await pg.fill('[name=wa]', '0811111111'); await pg.fill('[name=password]', 'rahasia');
  await jeda(9000);
  await pg.click('#f-masuk button[type=submit]'); await pg.waitForTimeout(500);
  const btn = '#f-masuk button[type=submit]';
  ok(/Memproses/.test(await pg.textContent(btn)), 'tombol menampilkan "Memproses…"');
  ok(await pg.$eval(btn, b => b.disabled), 'tombol terkunci');
  ok(!(await pg.isVisible('#lambat')), 'pesan tunggu belum muncul di awal');
  await pg.click(btn, { force: true }).catch(() => {});
  await pg.waitForTimeout(6500);
  ok(await pg.isVisible('#lambat'), 'pesan tunggu muncul setelah ±6 detik: ' + (await pg.textContent('#lambat')).trim());
  await pg.screenshot({ path: 'ss_lambat_login.png' });
  await jeda(100);
  await pg.waitForFunction(() => !document.querySelector('#f-masuk'), null, { timeout: 30000 });
  await pg.waitForTimeout(1500);
  ok(!(await pg.isVisible('#lambat')), 'pesan tunggu hilang setelah selesai');
  await pg.evaluate(() => { try { store.del(kunciSalinan()); } catch (e) {} }); await jeda(9000); await pg.reload(); await pg.waitForTimeout(7500);
  ok(await pg.$('.memuat-ket'), 'layar Memuat… diberi keterangan');
  await pg.screenshot({ path: 'ss_lambat_memuat.png' });
  await jeda(100);
  console.log('galat:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
