// Uji: tampilan admin v2 (halaman angkatan bertab, Tindak lanjut, detail penuh, Kelas bertab, Lainnya) di 390 & 1366 px
// Jalankan setelah data contoh (20 peserta, angkatan PIS-A01 mulai 7 Des, jam 11 Des 14.00).
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const err = [];
  for (const [w, hh, tag] of [[390, 844, 'hp'], [1366, 800, 'lp']]) {
    const pg = await (await br.newContext({ viewport: { width: w, height: hh } })).newPage(); pg.on('pageerror', e => err.push(tag + ': ' + e.message));
    await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk');
    await pg.fill('[name=wa]', '0811111111'); await pg.fill('[name=password]', 'rahasia'); await pg.click('#f-masuk button[type=submit]'); await pg.waitForTimeout(3500);
    await pg.screenshot({ path: `/tmp/v_${tag}_1beranda.png`, fullPage: true });
    ok(/Perlu tindakan/.test(await pg.textContent('#konten')), tag + ' Beranda: Perlu tindakan');
    await pg.evaluate(() => { S.akId = 'PIS-A01'; S.tabAk = 'peserta'; buka('angkatan'); }); await pg.waitForTimeout(2500);
    ok(await pg.$$eval('[data-tab-ak]', x => x.length) === 4, tag + ' 4 tab angkatan');
    await pg.screenshot({ path: `/tmp/v_${tag}_2peserta.png`, fullPage: true });
    for (const t of ['progres', 'peringkat', 'tindak']) {
      await pg.click(`[data-tab-ak="${t}"]`); await pg.waitForTimeout(2500);
      await pg.screenshot({ path: `/tmp/v_${tag}_3${t}.png`, fullPage: true });
    }
    ok(/Ingatkan/.test(await pg.textContent('#tab-ak-isi')) && /Masa percobaan/.test(await pg.textContent('#tab-ak-isi')), tag + ' Tindak lanjut berisi alat');
    await pg.click('[data-alat="nomor"]').catch(() => {}); await pg.waitForTimeout(500); await pg.click('.lembar [data-tutup]').catch(() => {});
    await pg.click('#b-menu-ak'); await pg.waitForTimeout(500); await pg.screenshot({ path: `/tmp/v_${tag}_4menu.png` }); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    await pg.click('[data-tab-ak="peserta"]'); await pg.waitForTimeout(2000);
    await pg.click('[data-p]:visible'); await pg.waitForTimeout(2500); ok(!!(await pg.$('.detail-penuh')), tag + ' detail peserta halaman penuh');
    await pg.screenshot({ path: `/tmp/v_${tag}_5detail.png` }); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    for (const t of ['unit', 'aturan', 'promosi']) {
      await pg.evaluate(t => { S.tabKelas = t; buka('kelas'); }, t); await pg.waitForTimeout(2200);
      await pg.screenshot({ path: `/tmp/v_${tag}_6kelas_${t}.png`, fullPage: true });
    }
    await pg.evaluate(() => buka('lainnya')); await pg.waitForTimeout(1500); await pg.screenshot({ path: `/tmp/v_${tag}_7lainnya.png`, fullPage: true });
  }
  ok(!err.length, 'tanpa galat JS ' + err.join(' | '));
  await br.close();
})();
