const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json()).data;
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  await api('daftar', { nama: 'Ahmad Fauzi', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', kota: 'Bandung' });
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await br.newContext({ viewport: { width: 360, height: 760 } })).newPage(); const err = []; pg.on('pageerror', e => err.push(e.message));
  await pg.goto('http://localhost:8800/'); await pg.waitForSelector('#f-masuk'); await pg.fill('[name=wa]', '081200000001'); await pg.fill('[name=password]', 'abcdef'); await pg.click('#f-masuk button[type=submit]');
  await pg.waitForSelector('.kartu'); await pg.waitForTimeout(800);
  const uji = async (nama, aksi, mode, jml) => {
    let n = 0;
    await pg.route('**/exec', async (route) => {
      const b = JSON.parse(route.request().postData() || '{}');
      if (b.aksi === aksi && n < jml) { n++;
        if (mode === 'html') return route.fulfill({ status: 200, contentType: 'text/html', body: '<html>Service invoked too many times</html>' });
        if (mode === 'sibuk') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'Server sedang sibuk.', kode: 'SIBUK' }) });
        if (mode === 'putus') return route.abort('connectionreset');
      }
      return route.continue();
    });
    const t0 = Date.now();
    const r = await pg.evaluate(async ([a]) => { BR_SEGAR = null; try { await call(a, a === 'beranda' ? { pid: S.pid } : { pid: S.pid, unitId: 'xx' }); return 'berhasil'; } catch (e) { return 'galat: ' + e.message; } }, [aksi]);
    await pg.unroute('**/exec');
    console.log('  ' + nama + ' → ' + r + ' (' + n + ' kali ditolak, ' + Math.round((Date.now() - t0) / 100) / 10 + ' dtk)');
    return { r, n };
  };
  let x = await uji('baca, 2× halaman galat Google', 'beranda', 'html', 2); ok(x.r === 'berhasil', 'baca diulang sampai berhasil');
  x = await uji('baca, 5× ditolak terus', 'beranda', 'html', 9); ok(x.r.startsWith('galat') && x.n === 4, 'menyerah setelah 3× ulang');
  x = await uji('tulis, 2× SIBUK', 'materiSelesai', 'sibuk', 2); ok(x.n === 2 && !x.r.includes('sibuk'), 'tulis SIBUK diulang (' + x.r + ')');
  x = await uji('tulis, sinyal putus', 'materiSelesai', 'putus', 1); ok(x.n === 1 && x.r.includes('Tidak bisa terhubung'), 'tulis putus sinyal tidak diulang');
  console.log('galat halaman:', err.length ? err : 'tidak ada'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
