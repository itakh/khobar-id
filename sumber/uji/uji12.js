const buat = require('./gas'); const assert = require('assert');
const W = (s, j = '08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-12-01', '10:00') }); g.ctx.siapkanSheet();
const ok = (r) => { assert(r.ok, r.error); return r.data; };
const TA = ok(g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA));
['081234567890', '0851172652652', '08119126616'].forEach((w, i) => ok(g.api('daftar', { nama: 'P' + i, jk: 'L', wa: w, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' })));
const s = g.sheets.Akun, k = s.rows[0], iw = k.indexOf('no_wa');
const tipe = () => s.rows.slice(1).map(r => Object.prototype.toString.call(r[iw]).slice(8, -1) + ':' + (r[iw] instanceof Date ? r[iw].getTime() : r[iw]));
console.log('setelah daftar (versi baru):', tipe().join('  '));
assert(s.rows.slice(1).every(r => typeof r[iw] === 'string'), 'nomor baru tersimpan sebagai teks');
// tiru kondisi lama: nomor 13 digit jadi tanggal, 12 digit jadi angka
s.fmt = {}; s.rows[2][iw] = new Date(6281234567890); s.rows[3][iw] = new Date(6285172652652); s.rows[4][iw] = 628119126616; delete g.ctx.MEMO;
g.ctx.KOLOM_DICEK = {}; console.log('kondisi rusak       :', tipe().join('  '));
// di Sheet asli: permintaan pertama setelah versi baru dipasang memperbaikinya (di sini properti sudah terisi saat setup, jadi dipaksa)
g.ctx.MEMO = {}; console.log('hasil:', JSON.stringify(g.ctx.perbaikiNoWa_(true)));
console.log('setelah perbaikan   :', tipe().join('  '));
assert(s.rows.slice(1).every(r => typeof r[iw] === 'string' && /^62\d+$/.test(r[iw])), 'semua kembali teks');
assert.strictEqual(s.rows[3][iw], '6285172652652');
// login (mengubah baris akun) tidak merusak lagi
s.rows[3][s.rows[0].indexOf('sandi_hash')] = s.rows[2][s.rows[0].indexOf('sandi_hash')]; /* (sandi sama) */
ok(g.api('login', { wa: '085172652652', password: 'abcdef' }));
assert.strictEqual(typeof s.rows[3][iw], 'string', 'tetap teks setelah login'); console.log('login & tulis ulang baris: tetap teks');
// admin ubah nomor
const id = s.rows[3][0];
let r = g.api('adminAkunUbah', { id, nama: 'P1 Baru', jk: 'P', wa: '081234567890', kota: 'Solo' }, TA); assert(!r.ok && /sudah dipakai/.test(r.error)); console.log('nomor kembar ditolak:', r.error);
ok(g.api('adminAkunUbah', { id, nama: 'P1 Baru', namaSertifikat: 'P1 Baru S.Pd', jk: 'P', wa: '0857 1111 2222', kota: 'Solo', email: 'p1@x.id' }, TA));
assert.strictEqual(s.rows[3][iw], '6285711112222'); ok(g.api('login', { wa: '085711112222', password: 'abcdef' })); console.log('ubah data akun & login nomor baru: OK');
console.log('OK');
