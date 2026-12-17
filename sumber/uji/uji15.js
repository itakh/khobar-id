// Uji rampingkan data: sesi kedaluwarsa dihapus, log lama & data uji dipindah ke arsip, data peserta asli utuh
const buat = require('./gas'); const assert = require('assert');
const W = (s, j = '08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-12-01', '10:00') }); g.ctx.siapkanSheet();
const ok = r => { assert(r.ok, r.error); return r.data; };
const TA = ok(g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA));
for (let i = 0; i < 3; i++) ok(g.api('daftar', { nama: 'P' + i, jk: 'L', wa: '08120000000' + i, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
const T1 = ok(g.api('login', { wa: '081200000001', password: 'abcdef' })).token;
ok(g.api('logout', {}, T1));
// data uji admin
const r = g.api('adminModePeserta', { jenis: 'pratinjau', kelasId: 'PIS' }, TA); console.log('     mode peserta:', r.ok ? 'ok' : r.error);
// log lama & baru
const L = g.sheets.Log; const kl = L.rows[0];
const baris = (w) => kl.map(k => k === 'waktu' ? w : k === 'langkah' ? 'uji' : '');
L.rows.push(baris(W('2026-11-01')), baris(W('2026-11-02')), baris(W('2026-12-05')));
g.setJam(W('2026-12-05', '10:00'));
const nPeserta = g.sheetObj('Pendaftaran').filter(x => !x.uji).length, nAkun = g.sheets.Akun.rows.length;
const rc = g.ctx.rencanaRamping_();
console.log('     rencana: sesi', rc.sesi.length, '| log', rc.log.length, '| uji pendaftaran', rc.uji.Pendaftaran.length);
assert(rc.sesi.length >= 1); assert.strictEqual(rc.log.length, 2);
/* sejak 1.53.0 Log lama pindah ke file Sheet terpisah */
const nLogAwal = g.sheetObj('Log').length; const arsipLog = []; g.ctx.SpreadsheetApp.create = () => ({ getSheets: () => [{ getRange: b => ({ setValues: m => m.forEach((x, i) => { arsipLog[b - 1 + i] = x; }) }), getLastRow: () => arsipLog.length }] });
L.getMaxRows = () => L.rows.length; L.deleteRows = (b, n) => L.rows.splice(b - 1, n);
const h = g.ctx.rampingkan_(true); console.log('     hasil:', JSON.stringify(h));
assert.strictEqual(g.sheetObj('Pendaftaran').filter(x => !x.uji).length, nPeserta); console.log('OK    pendaftaran peserta asli utuh');
assert.strictEqual(g.sheets.Akun.rows.length, nAkun); console.log('OK    akun utuh');
assert.strictEqual(g.sheetObj('Pendaftaran').filter(x => x.uji).length, 0); if (rc.uji.Pendaftaran.length) assert(g.sheets['Arsip Pendaftaran'].rows.length === 1 + rc.uji.Pendaftaran.length); console.log('OK    data uji pindah ke arsip');
const nLog = g.sheetObj('Log').length; console.log('     log tersisa', nLog, '| arsip', arsipLog.length - 1); assert.strictEqual(nLog + arsipLog.length - 1, nLogAwal); assert.strictEqual(arsipLog.length, 3); console.log('OK    log lama pindah ke arsip tersembunyi, log baru tetap');
assert(!g.sheetObj('Sesi').some(x => +x.dibuat_pada <= 1)); console.log('OK    sesi yang sudah keluar dihapus');
const T2 = ok(g.api('login', { wa: '081200000002', password: 'abcdef' })).token; ok(g.api('bootstrap', {}, T2)); g.ctx.CacheService.getScriptCache().remove('sesi_' + TA);
ok(g.api('bootstrap', {}, TA)); console.log('OK    sesi aktif tetap berlaku (login & bootstrap)');
