const buat = require('./gas'); const assert = require('assert');
const W = (s, j='08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-12-01', '10:00') });
g.ctx.siapkanSheet();
const ok = (r) => { assert(r.ok, r.error); return r.data; }, gagal = (r) => { assert(!r.ok, 'harusnya gagal'); return r.error; };
const TA = ok(g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', kuota: 2 }, TA));
const x = ok(g.api('daftar', { nama: 'X', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
const y = ok(g.api('daftar', { nama: 'Y', jk: 'L', wa: '081200000002', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
const z = ok(g.api('daftar', { nama: 'Z', jk: 'L', wa: '081200000003', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
console.log('Z antre:', z.pendaftaran.antre);
const akunX = g.sheets.Akun.rows.slice(1).find(r => r[1] === 'X')[0];
// tahan X 1 angkatan, batalkan pendaftaran berjalan → Z naik
console.log('tahan:', JSON.stringify(ok(g.api('adminTahan', { akunId: akunX, kelasId: 'PIS', n: 2, alasan: 'tidak aktif', batalkan: true }, TA))));
console.log('antrean setelah:', JSON.stringify(ok(g.api('adminAntrean', {}, TA)).grup.map(gr => gr.peserta.map(p => p.nama))));
g.setJam(W('2026-12-02', '10:00'));
ok(g.api('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-02-15', status: 'buka' }, TA));
console.log('X daftar (Angkatan 2 tertahan):', gagal(g.api('daftarKelas', { kelasId: 'PIS' }, x.token)));
ok(g.api('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 3', mulai: '2027-04-12', status: 'buka' }, TA));
g.setJam(W('2027-02-20', '10:00')); g.ctx.bersihkanCache();
console.log('X daftar saat Angkatan 3 buka:', JSON.stringify(ok(g.api('daftarKelas', { kelasId: 'PIS' }, x.token))));
const ak = ok(g.api('adminAkun', {}, TA)).akun.find(a => a.nama === 'X'); console.log('info tahan:', JSON.stringify(ak.tahan));
// tahan tanpa batas lalu cabut
ok(g.api('adminTahan', { akunId: akunX, kelasId: 'PIS', n: 0 }, TA));
ok(g.api('adminTahan', { akunId: akunX, kelasId: 'PIS', cabut: true }, TA));
// hapus Y
const akunY = g.sheets.Akun.rows.slice(1).find(r => r[1] === 'Y')[0];
ok(g.api('adminAkunHapus', { akunId: akunY }, TA));
console.log('Y masih ada?', g.sheets.Akun.rows.some(r => r[1] === 'Y'), '| pendaftaran Y:', g.sheets.Pendaftaran.rows.filter(r => r[1] === akunY).length, '| login Y:', gagal(g.api('bootstrap', {}, y.token)).slice(0, 40));
console.log('OK');
