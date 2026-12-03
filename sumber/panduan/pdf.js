const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage();
  await p.goto('file:///home/claude/uji/panduan/panduan.html'); await p.waitForTimeout(800);
  const over = await p.$$eval('.hal', hs => hs.map((h, i) => { const f = h.querySelector('footer'); const kids = [...h.children].filter(c => c.tagName !== 'FOOTER' && c.tagName !== 'HEADER'); const bawah = Math.max(...kids.map(c => c.getBoundingClientRect().bottom)); return f && bawah > f.getBoundingClientRect().top - 2 ? (i + 1) + ':' + Math.round(bawah - f.getBoundingClientRect().top) : null; }).filter(Boolean));
  console.log('meluap:', over);
  await p.pdf({ path: '/home/claude/uji/panduan/Panduan Peserta Kelas Online KHOBAR.pdf', preferCSSPageSize: true, printBackground: true }); await b.close(); })();
