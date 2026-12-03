const buat = require('./gas'); const assert = require('assert');
const W = (s, j='08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-11-29', '10:00') });
g.ctx.siapkanSheet();
const ok = (r) => { assert(r.ok, r.error); return r.data; };
const TA = ok(g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA));
ok(g.api('adminSoalImpor', { paket: 'PIS-TH01', mode: 'ganti', baris: [{ tipe: 'PG', soal: 'x', A: 'a', B: 'b', kunci: 'A' }, { tipe: 'BS', soal: 'y', kunci: 'S' }] }, TA));
const peserta = ['Ahmad', 'Budi', 'Citra', 'Dodi'].map((n, i) => { const r = ok(g.api('daftar', { nama: n, jk: 'L', wa: '08120000111' + i, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' })); return { n, T: r.token, pid: r.pendaftaran.id }; });
const T = peserta[0].T;
console.log('sebelum mulai:', JSON.stringify(ok(g.api('peringkat', { pid: peserta[0].pid }, T))).slice(0, 160));
let jam = W('2026-12-07', '09:00'); const maju = (m) => { jam += m * 60e3; g.setJam(jam); };
g.setJam(jam); g.ctx.bersihkanCache();
const benar = { 'PIS-TH01#1': 'A', 'PIS-TH01#2': 'S' }, salah = { 'PIS-TH01#1': 'B', 'PIS-TH01#2': 'S' };
const kerjakan = (p, jw, menit) => { ok(g.api('tesMulai', { pid: p.pid, unitId: 'PIS-TH01' }, p.T)); maju(menit); return ok(g.api('tesKirim', { pid: p.pid, unitId: 'PIS-TH01', jawaban: jw }, p.T)); };
peserta.forEach(p => ok(g.api('materiSelesai', { pid: p.pid, unitId: 'PIS-M01' }, p.T)));
kerjakan(peserta[0], benar, 5);                       // Ahmad: 100, 1x, 5 mnt
kerjakan(peserta[1], salah, 2); kerjakan(peserta[1], benar, 2);  // Budi: 100, 2x, 4 mnt
kerjakan(peserta[2], salah, 1); kerjakan(peserta[2], benar, 6);  // Citra: 100, 2x, 7 mnt
// Dodi: mulai lalu tinggalkan > 20 menit
ok(g.api('tesMulai', { pid: peserta[3].pid, unitId: 'PIS-TH01' }, peserta[3].T)); maju(14);
console.log('Dodi info (berjalan):', JSON.stringify(ok(g.api('tesInfo', { pid: peserta[3].pid, unitId: 'PIS-TH01' }, peserta[3].T)).berjalan));
maju(3); const dk = g.api('tesKirim', { pid: peserta[3].pid, unitId: 'PIS-TH01', jawaban: benar }, peserta[3].T); console.log('Dodi kirim terlambat 2 mnt (tenggang):', dk.ok, dk.data && dk.data.durasi);
const pr = ok(g.api('peringkat', { pid: peserta[0].pid }, T));
console.log('final?', pr.final, pr.daftar.map(x => x.peringkat + '. ' + x.nama + ' nilai ' + x.nilai + ' coba ' + x.percobaan + ' dur ' + x.durasi + (x.saya ? ' (saya)' : '')).join(' | '));
// Eko kedaluwarsa
const e = ok(g.api('daftar', { nama: 'Eko', jk: 'L', wa: '081200009999', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }));
console.log('Eko', JSON.stringify(e.pendaftaran));
// kedaluwarsa: Eko dipindah ke A01 manual oleh admin? cukup pakai peserta baru di angkatan sama: pakai Citra tes pekanan? gunakan Ahmad TH02 tidak ada soal; buat soal TH02
ok(g.api('adminSoalImpor', { paket: 'PIS-TH02', mode: 'ganti', baris: [{ tipe: 'BS', soal: 'z', kunci: 'B' }] }, TA));
g.setJam(W('2026-12-08', '09:00')); g.ctx.bersihkanCache(); jam = W('2026-12-08', '09:00');
const A = peserta[0]; ok(g.api('materiSelesai', { pid: A.pid, unitId: 'PIS-M02' }, A.T));
ok(g.api('tesMulai', { pid: A.pid, unitId: 'PIS-TH02' }, A.T)); maju(21);
const inf = ok(g.api('tesInfo', { pid: A.pid, unitId: 'PIS-TH02' }, A.T)); console.log('setelah 21 mnt ditinggal → ke', inf.ke, 'berjalan', inf.berjalan);
const b = ok(g.api('beranda', { pid: A.pid }, A.T)).units.find(u => u.id === 'PIS-TH02'); console.log('TH02 nilai', b.nilai, 'dikerjakan', b.dikerjakan, 'durasi aturan', b.durasi);
