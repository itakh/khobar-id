// Uji cadangan harian + atur ulang password memutus sesi lama (Kode.gs 1.57.0). Jalankan: node uji/uji23.js
const buat = require('./gas');
const W = (s, j) => Date.parse(s + 'T' + (j || '08:00') + ':00+07:00');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
const g = buat({ kini: W('2026-12-01') }), X = g.ctx;
X.siapkanSheet(); const TA0 = g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' }).data.token;
const TA = g.api('login', { wa: '0811111111', password: 'rahasia' }).data.token, A = (a, d, t) => g.api(a, d, t || TA);
A('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', kuota: 0 });
const daftar = (n, wa) => g.api('daftar', { nama: n, jk: 'L', wa, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', kota: 'Bandung' }).data.token;
const T1 = daftar('Ahmad', '081200000001'), T2 = daftar('Budi', '081200000002');
const T1b = g.api('login', { wa: '081200000001', password: 'abcdef' }).data.token;
const hidup = t => g.api('bootstrap', {}, t).ok;
ok(hidup(T1) && hidup(T1b) && hidup(T2), 'sebelum: tiga HP peserta masuk');
const id = g.sheetObj('Akun').find(a => a.nama === 'Ahmad').id;
let r = A('adminResetPassword', { akunId: id });
ok(r.ok && /^\d{6}$/.test(r.data.password), 'password baru 6 angka');
ok(!hidup(T1) && !hidup(T1b), 'kedua HP Ahmad harus masuk ulang');
ok(hidup(T2) && hidup(TA), 'HP Budi dan admin tidak terganggu');
ok(!g.api('login', { wa: '081200000001', password: 'abcdef' }).ok && hidup(g.api('login', { wa: '081200000001', password: r.data.password }).data.token), 'password lama ditolak, password baru bisa');
ok(!g.api('adminResetPassword', { akunId: id }, T2).ok, 'peserta tidak bisa mengatur ulang password orang lain');
const idA = g.sheetObj('Akun').find(a => a.nama === 'Admin').id; r = A('adminResetPassword', { akunId: idA });
ok(hidup(TA) && !hidup(TA0), 'admin mengatur ulang akunnya sendiri: HP ini tetap masuk, HP lain keluar');

/* ---- cadangan ---- */
const file = {}; let nomor = 0, tong = {}, gagalTab = null;
const kloning = (s, tujuan) => { const n = tujuan.insertSheet('Salinan ' + s.getName()); n.rows = s.rows.map(x => x.slice()); if (gagalTab === s.getName()) n.rows.pop(); n.fmt = Object.assign({}, s.fmt);
  n.setName = b => { const lama = Object.keys(tujuan._t).find(k => tujuan._t[k] === n); delete tujuan._t[lama]; tujuan._t[b] = n; n.name = b; n.getName = () => b; return n; }; return n; };
const buatFile = nama => { const Sh = g.sheets.Akun.constructor, t = {}, f = { _t: t, nama, _id: 'F' + (++nomor), getId() { return this._id; }, setSpreadsheetTimeZone() {}, getSheets: () => Object.values(t),
  insertSheet: n => { if (t[n]) throw new Error('nama dobel ' + n); return (t[n] = new Sh(n)); }, deleteSheet: s => { if (Object.keys(t).length < 2) throw new Error('tab terakhir'); const k = Object.keys(t).find(k => t[k] === s); delete t[k]; } }; f.insertSheet('Sheet1'); file[f._id] = f; return f; };
X.SpreadsheetApp.create = buatFile; const bukaAsli = X.SpreadsheetApp.openById; X.SpreadsheetApp.openById = i => file[i] || bukaAsli(i);
X.DriveApp.getFileById = i => { if (!file[i]) throw new Error('tidak ada'); return { isTrashed: () => !!tong[i] }; };
Object.values(g.sheets).forEach(s => { s.copyTo = f => kloning(s, f); });
const sidik = () => JSON.stringify(Object.keys(g.sheets).map(n => [n, g.sheets[n].rows]));
const awal = sidik(); g.setJam(W('2026-12-06', '02:10')); let h = X.cadanganHarian();
let f = file.F1; ok(f.nama === 'Cadangan KHOBAR · Ahad' && Object.keys(file).length === 1, 'file hari Ahad dibuat');
ok(sidik() === awal, 'data utama sama sekali tidak berubah');
ok(['Akun', 'Pendaftaran', 'Progres', 'Percobaan', 'Soal', 'PesananBuku', 'Pengaturan', 'Keterangan'].every(n => f._t[n] || !g.sheets[n]) && !f._t.Sesi && !f._t.Log && !f._t.Notif && !f._t.Sheet1, 'tabel penting ada; Sesi, Log, Notif tidak ikut');
ok(JSON.stringify(f._t.Akun.rows) === JSON.stringify(g.sheets.Akun.rows) && f._t.Akun.fmt[5] === g.sheets.Akun.fmt[5], 'isi & format nomor WA sama persis');
ok(h.tabel === Object.keys(f._t).length - 1 && h.baris > 40, 'ringkasan: ' + h.tabel + ' tabel, ' + h.baris + ' baris');
for (let i = 7; i <= 13; i++) { g.setJam(W('2026-12-' + ('0' + i).slice(-2), '02:10')); X.cadanganHarian(); }
ok(Object.keys(file).length === 7, 'delapan hari → tetap 7 file (bergiliran)');
const T3 = daftar('Citra', '081200000003'); Object.values(g.sheets).forEach(s => { s.copyTo = f => kloning(s, f); });
const lama = JSON.stringify(f._t.Akun.rows); gagalTab = 'Percobaan'; g.sheets.Percobaan.rows.push(['x']); g.setJam(W('2026-12-20', '02:10'));
let galat = ''; try { X.cadanganHarian(); } catch (e) { galat = e.message; }
ok(/tidak lengkap/.test(galat) && JSON.stringify(f._t.Akun.rows) === lama && f._t.Keterangan, 'salinan terputus → cadangan sebelumnya tetap utuh');
gagalTab = null; X.cadanganHarian(); ok(f._t.Akun.rows.some(x => x.includes('Citra')) && !Object.keys(f._t).some(n => /^baru_/.test(n)), 'dijalankan lagi → lengkap, tanpa sisa');
tong.F1 = true; X.cadanganHarian(); ok(Object.keys(file).length === 8, 'file cadangan yang dibuang ke sampah → dibuatkan file baru');
