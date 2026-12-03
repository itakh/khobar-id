const buat = require('./gas'); const assert = require('assert');
const W = (s, j='08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-11-30', '10:00') });
g.ctx.siapkanSheet();
const ok = (r) => { assert(r.ok, r.error); return r.data; };
const TA = ok(g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', kuota: 2 }, TA));
ok(g.api('adminSoalImpor', { paket: 'PIS-TH05', mode: 'ganti', baris: [{ tipe: 'BS', soal: 'x', kunci: 'B' }] }, TA));
// pratinjau
const pr = ok(g.api('adminModePeserta', { kelasId: 'PIS', jenis: 'pratinjau' }, TA)).pid;
let b = ok(g.api('bootstrap', { beranda: true, mode: pr }, TA));
const terbuka = b.beranda.units.filter(u => u.terbuka).length;
console.log('pratinjau: fase', b.beranda.fase, 'unit terbuka', terbuka, '/', b.beranda.units.length, 'pendaftaran di boot', b.pendaftaran.length);
assert.equal(terbuka, b.beranda.units.length);
for (let i = 0; i < 3; i++) { ok(g.api('tesMulai', { pid: pr, unitId: 'PIS-TH05' }, TA)); ok(g.api('tesKirim', { pid: pr, unitId: 'PIS-TH05', jawaban: { 'PIS-TH05#1': 'B' } }, TA)); }
console.log('pratinjau tes 3x ok (tanpa batas kesempatan)');
// ikut
const ik = ok(g.api('adminModePeserta', { kelasId: 'PIS', jenis: 'ikut', angkatanId: 'PIS-A01' }, TA)).pid;
b = ok(g.api('bootstrap', { beranda: true, mode: ik }, TA));
console.log('ikut: fase', b.beranda.fase, 'angkatan', b.beranda.angkatan && b.beranda.angkatan.nama);
// peserta nyata: kuota 2 tidak terpengaruh admin
const d1 = ok(g.api('daftar', { nama: 'P1', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
const d2 = ok(g.api('daftar', { nama: 'P2', jk: 'L', wa: '081200000002', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
console.log('P1', d1.pendaftaran.angkatan, 'P2', d2.pendaftaran.angkatan);
assert.equal(d2.pendaftaran.angkatan, 'Angkatan 1');
const rk = ok(g.api('adminRingkas', {}, TA)); console.log('admin ringkas terisi:', rk.angkatan[0].terisi + '/' + rk.angkatan[0].kuota);
const da = ok(g.api('adminAngkatan', { id: 'PIS-A01' }, TA)); console.log('dashboard peserta:', da.peserta.map(p => p.nama).join(','));
assert(!da.peserta.some(p => p.nama === 'Admin'));
g.setJam(W('2026-12-08', '09:00')); g.ctx.bersihkanCache();
const pk = ok(g.api('peringkat', { pid: d1.pendaftaran.id }, d1.token)); console.log('peringkat:', pk.daftar.map(x => x.nama).join(','));
assert(!pk.daftar.some(x => x.nama === 'Admin'));
const pk2 = ok(g.api('peringkat', { pid: pr }, TA)); console.log('peringkat dari pratinjau:', pk2.angkatan, pk2.daftar.length);
// admin biasa: bootstrap tanpa mode tidak menampilkan pendaftaran uji
b = ok(g.api('bootstrap', { beranda: true }, TA)); console.log('boot admin biasa pendaftaran:', b.pendaftaran.length);
ok(g.api('adminModePesertaReset', { pid: pr }, TA));
console.log('reset: percobaan pratinjau tersisa', g.sheets.Percobaan.rows.slice(1).filter(r => r[1] === pr).length);
console.log('OK');
