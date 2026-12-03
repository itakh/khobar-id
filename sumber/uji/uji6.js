const buat = require('./gas'); const assert = require('assert');
const W = (s, j='08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-11-29', '10:00') });
g.ctx.siapkanSheet();
const ok = (r) => { assert(r.ok, r.error); return r.data; };
const TA = ok(g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', kuota: 3 }, TA));
const daftar = (i) => ok(g.api('daftar', { nama: 'P' + i, jk: 'L', wa: '0812000011' + (10 + i), password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
const hasil = [1, 2, 3, 4, 5].map(daftar);
console.log(hasil.map(r => r.pendaftaran.angkatan || ('antre, penuh=' + r.pendaftaran.penuh)).join(' | '));
assert.equal(hasil[2].pendaftaran.angkatan, 'Angkatan 1'); assert(hasil[3].pendaftaran.antre && hasil[3].pendaftaran.penuh === 'Angkatan 1');
let st = ok(g.api('status', {})); console.log('status:', JSON.stringify(st.kelas[0].angkatan), 'penuh', st.kelas[0].penuh);
let ld = ok(g.api('landing', { kode: 'PIS' })); console.log('landing angkatan', ld.angkatan, 'penuh', ld.penuh);
let rk = ok(g.api('adminRingkas', {}, TA)); console.log('admin', rk.angkatan.map(a => a.nama + ' ' + a.terisi + '/' + a.kuota).join(','), 'antre', rk.antre);
// admin membatalkan P2 → P4 (pendaftar antre pertama) otomatis masuk
const P2 = hasil[1].pendaftaran.id;
ok(g.api('adminBatal', { pid: P2 }, TA));
rk = ok(g.api('adminRingkas', {}, TA)); console.log('setelah batal:', rk.angkatan.map(a => a.terisi + '/' + a.kuota).join(','), 'antre', rk.antre);
const pend = () => g.sheets.Pendaftaran.rows.slice(1).map(r => r[2] || '-').join(',');
console.log('angkatan_id tiap pendaftaran:', pend());
// angkatan 2 dibuat → P5 masuk otomatis
ok(g.api('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-01-11', status: 'buka', kuota: 50 }, TA));
console.log('setelah angkatan 2:', pend());
const r6 = daftar(6); console.log('P6 →', r6.pendaftaran.angkatan);
assert.equal(r6.pendaftaran.angkatan, 'Angkatan 2');
console.log('OK');
