const buat = require('./gas'); const assert = require('assert');
const W = (s, j = '08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const salinanSheets = {};
const g = buat({ kini: W('2026-12-01', '10:00') }); g.ctx.siapkanSheet();
const ok = (r) => { assert(r.ok, r.error); return r.data; };
const TA = ok(g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA));
['081234567890', '085172652652', '08119126616'].forEach((w, i) => ok(g.api('daftar', { nama: 'P' + i, jk: 'L', wa: w, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' })));
const s = g.sheets.Akun, iw = s.rows[0].indexOf('no_wa');
const lihat = () => s.rows.slice(1).map(r => (r[iw] instanceof Date ? 'Date:' + r[iw].getTime() : typeof r[iw] + ':' + r[iw])).join('  ');
// 1) kondisi lama: 13 digit = tanggal
const rusak = () => { s.fmt = {}; s.rows[2][iw] = new Date(6281234567890); s.rows[3][iw] = new Date(6285172652652); s.rows[4][iw] = 628119126616; g.ctx.MEMO = {}; };
rusak(); console.log('kondisi lama      :', lihat());
// salinan versi lama (sebelum v1.20.0 dijalankan)
const salinan = { getSheetByName: n => n === 'Akun' ? { getDataRange: () => ({ getValues: () => s.rows.map(r => r.slice()) }) } : null };
const copy = s.rows.map(r => r.slice());
// 2) tiru kesalahan v1.20.0: format diubah dulu, lalu dibaca
s.fmt[iw + 1] = '@'; const salah = s.rows.slice(1).map((r, j) => s.getRange(2 + j, iw + 1, 1, 1).getValues()[0][0]);
console.log('dibaca v1.20.0    :', salah.map(x => typeof x === 'number' ? String(Math.round(x)) : x).join('  '), ' ← nomor seri hari, bukan nomor WA');
s.rows.slice(1).forEach((r, j) => { if (r[iw] instanceof Date) r[iw] = String(Math.round(salah[j])); });
console.log('hasil rusak 1.20.0:', lihat());
// 3) v1.20.1: periksa menandai yang tidak wajar
g.ctx.MEMO = {}; const h = g.ctx.perbaikiNoWa_(true); console.log('periksa           :', JSON.stringify(h));
assert(h.cek.length === 2);
// 4) pulihkan dari salinan
const g2s = { getSheetByName: n => n === 'Akun' ? { getDataRange: () => ({ getValues: () => copy }) } : null };
g.ctx.SpreadsheetApp.openById = id => (id === 'SALINAN_UJI_1234567890123456789' ? g2s : null);
g.ctx.MEMO = {}; const p = g.ctx.pulihkanNoWaDari_('https://docs.google.com/spreadsheets/d/SALINAN_UJI_1234567890123456789/edit');
console.log('pulihkan          :', JSON.stringify(p)); console.log('setelah pulihkan  :', lihat());
assert.strictEqual(s.rows[2][iw], '6281234567890'); assert.strictEqual(s.rows[3][iw], '6285172652652'); assert.strictEqual(p.dipulihkan, 2);
ok(g.api('login', { wa: '081234567890', password: 'abcdef' })); console.log('login nomor pulih : OK');
// 5) v1.20.1 dari kondisi lama langsung (tanpa melewati 1.20.0): tidak rusak
rusak(); const h2 = g.ctx.perbaikiNoWa_(true); console.log('1.20.1 langsung   :', lihat(), JSON.stringify(h2));
assert.strictEqual(s.rows[2][iw], '6281234567890'); assert.strictEqual(s.rows[4][iw], '628119126616');
console.log('OK');
