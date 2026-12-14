// Uji masa pendaftaran otomatis (kolom daftar_buka / daftar_tutup, Kode.gs 1.47.0). Jalankan: node uji/uji16.js
const buat = require('./gas');
const W = (s, j) => Date.parse(s + 'T' + (j || '08:00') + ':00+07:00');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
const g = buat({ kini: W('2026-12-01', '10:00') });
g.ctx.siapkanSheet();
g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' });
const TA = g.api('login', { wa: '0811111111', password: 'rahasia' }).data.token;
const A = (aksi, data) => g.api(aksi, data, TA);
const segar = () => { g.ctx.MEMO = {}; g.ctx.bersihkanCache(); };
const pis = A('adminKelas', {}).data.filter(k => k.id === 'PIS')[0];
pis.aturan.saat_penuh = 'tutup';
A('adminKelasSimpan', { id: 'PIS', kode: pis.kode, nama: pis.nama, deskripsi: pis.deskripsi, aktif: true, biaya: 0, aturan: pis.aturan });
A('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', kuota: 250 });
let n = 0;
const daftar = jk => g.api('daftar', { nama: 'Peserta ' + (++n), jk: jk || 'L', wa: '0812' + String(7000000 + n), password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'p' + n + '@x.id', kota: 'Bandung' });

// validasi form
g.setJam(W('2026-12-14', '10:00'));
let r = A('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-01-04', status: 'buka', kuotaJk: true, kuotaL: 250, kuotaP: 250, daftarBuka: '2026-12-15', daftarTutup: '2027-01-04' });
ok(!r.ok && /sebelum tanggal mulai/.test(r.error), 'tutup pendaftaran = tanggal mulai ditolak');
r = A('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-01-04', status: 'buka', kuotaJk: true, kuotaL: 250, kuotaP: 250, daftarBuka: '2026-12-31', daftarTutup: '2026-12-15' });
ok(!r.ok && /tidak boleh sebelum/.test(r.error), 'tutup sebelum buka ditolak');
r = A('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-01-04', status: 'buka', kuotaJk: true, kuotaL: 250, kuotaP: 250, daftarBuka: '2026-12-15', daftarTutup: '2026-12-31' });
ok(r.ok, 'Angkatan 2 tersimpan (buka 15 Des, tutup 31 Des) ' + (r.error || ''));
segar();
const ak = A('adminRingkas', {}).data;
const a2 = ((ak && ak.angkatan) || []).filter(x => x.nama === 'Angkatan 2')[0];
ok(a2 && a2.daftarBuka === '2026-12-15' && a2.daftarTutup === '2026-12-31' && a2.masaDaftar === 'belum', 'admin: tanggal tersimpan, status masa "belum" (' + JSON.stringify(a2 && [a2.daftarBuka, a2.daftarTutup, a2.masaDaftar]) + ')');

// 14 Des: belum dibuka
r = daftar('L'); ok(!r.ok && /dibuka Selasa, 15 Desember 2026/.test(r.error), '14 Des: daftar ditolak (' + (r.error || 'diterima') + ')');
let L = g.api('landing', { kode: 'PIS' }).data;
ok(!L.angkatan && L.akanBuka && /15 Desember 2026/.test(L.akanBuka.bukaLabel), 'landing 14 Des: akanBuka ' + JSON.stringify(L.akanBuka));

// 15 Des 00.01: dibuka
g.setJam(W('2026-12-15', '00:01')); segar();
r = daftar('L'); ok(r.ok && r.data.pendaftaran.angkatan === 'Angkatan 2', '15 Des 00.01: daftar masuk Angkatan 2 ' + (r.error || ''));
r = daftar('P'); ok(r.ok && r.data.pendaftaran.angkatan === 'Angkatan 2', '15 Des: akhawat masuk Angkatan 2');
L = g.api('landing', { kode: 'PIS' }).data;
ok(L.angkatan && /31 Desember 2026/.test(L.angkatan.tutupDaftar) && !L.akanBuka, 'landing: buka, "pendaftaran sampai" ' + (L.angkatan && L.angkatan.tutupDaftar));
ok(L.angkatan && L.angkatan.mulaiLabel === 'Senin, 4 Januari 2027', 'landing: mulai ' + (L.angkatan && L.angkatan.mulaiLabel));

// 31 Des 23.58: masih buka; 1 Jan 00.01: tutup
g.setJam(W('2026-12-31', '23:58')); segar();
r = daftar('L'); ok(r.ok && r.data.pendaftaran.angkatan === 'Angkatan 2', '31 Des 23.58: masih bisa daftar');
g.setJam(W('2027-01-01', '00:01')); segar();
r = daftar('L'); ok(!r.ok && /ditutup/.test(r.error), '1 Jan 00.01: daftar ditolak (' + (r.error || 'diterima') + ')');
L = g.api('landing', { kode: 'PIS' }).data;
ok(!L.angkatan && !L.akanBuka, 'landing 1 Jan: tutup, tanpa tombol daftar');

// tanpa tanggal: perilaku lama (sampai tanggal mulai)
r = A('adminAngkatanSimpan', { id: a2.id, kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-01-04', status: 'buka', kuotaJk: true, kuotaL: 250, kuotaP: 250, daftarBuka: '', daftarTutup: '' });
segar(); r = daftar('P'); ok(r.ok && r.data.pendaftaran.angkatan === 'Angkatan 2', 'tanggal dikosongkan: kembali buka sampai kelas mulai');
