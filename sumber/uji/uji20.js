// Uji: login tidak memakai kunci, log tidak mengantre & hanya galat, arsip Log ke file terpisah (Kode.gs ≥ 1.53.0)
const buat = require('./gas'); const ok = (c, m) => { console.log((c ? 'OK    ' : 'SALAH ') + m); if (!c) process.exitCode = 1; };
const g = buat({ kini: Date.parse('2026-12-17T10:00:00+07:00') }), c = g.ctx; c.siapkanSheet();
g.api('setup', { nama: 'A', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' });
const kunciAsli = c.LockService.getScriptLock; c.LockService.getScriptLock = () => ({ tryLock: () => false, releaseLock() {} });
const r = g.api('login', { wa: '0811111111', password: 'rahasia' }); ok(r.ok && r.data.token, 'login berhasil walau antrean tulis macet');
ok(g.api('bootstrap', {}, r.data.token).ok, 'sesudah login aplikasi terbuka');
ok(g.api('logKirim', { daftar: [{ langkah: 'x', status: 'gagal', waktu: c.Date.now() }] }).ok && g.sheetObj('Log').length === 0, 'log dilewati, tidak mengantre');
c.LockService.getScriptLock = kunciAsli;
g.api('logKirim', { daftar: [{ langkah: 'a', status: 'ok' }, { langkah: 'b', status: 'gagal' }] }); ok(g.sheetObj('Log').length === 1, 'hanya galat yang dicatat');
/* arsip */
const L = g.sheets.Log, kini = Date.parse('2026-12-17T10:00:00+07:00'), k = L.rows[0].length; L.rows.length = 1;
for (let i = 0; i < 25000; i++) L.rows.push([new Date(kini - (i % 5 === 0 ? 3600e3 : 3 * 864e5)), 'U' + i, ...Array(k - 2).fill('')]);
const arsip = { rows: [] }, A = { getRange: (b, kl) => ({ setValues: m => m.forEach((x, i) => { arsip.rows[b - 1 + i] = x; }) }), getLastRow: () => arsip.rows.length - (arsip.kurang || 0) };
c.SpreadsheetApp.create = () => ({ getSheets: () => [A] }); L.getMaxRows = () => L.rows.length; L.deleteRows = (a, n) => L.rows.splice(a - 1, n);
arsip.kurang = 1; let gagal = false; try { c.kunciTulis_(() => c.arsipkanLog_()); } catch (e) { gagal = true; } ok(gagal && L.rows.length === 25001, 'arsip tidak lengkap → Log utama tidak diubah');
arsip.rows = []; arsip.kurang = 0; const n = c.kunciTulis_(() => c.arsipkanLog_());
ok(n === 20000 && arsip.rows.length === 20001 && L.rows.length === 5001 && new Set([...arsip.rows.slice(1), ...L.rows.slice(1)].map(x => x[1])).size === 25000, 'semua baris selamat: ' + n + ' di arsip, ' + (L.rows.length - 1) + ' tersisa');
