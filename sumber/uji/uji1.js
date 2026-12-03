const buat = require('./gas'); const assert = require('assert');
const W = (s, j='08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-11-28', '18:00') });
g.ctx.siapkanSheet();
console.log('tabs', Object.keys(g.sheets).join(','), 'unit', g.sheets.Unit.rows.length - 1);
let r = g.api('status', {}); console.log('status', JSON.stringify(r.data));
r = g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' }); assert(r.ok, r.error);
// angkatan
const ak = g.sheets.Angkatan; ak.rows[1][3] = new Date(W('2026-12-07','00:00')); ak.rows[1][8] = 'buka'; ak.rows[1][6]='https://chat.whatsapp.com/IKH'; ak.rows[1][7]='https://chat.whatsapp.com/AKH';
g.ctx.bersihkanCache();
// soal TH01 + materi konten + audio
const S = g.sheets.Soal;
S.rows.push(['PIS-TH01','PG','1','Ilmu sharaf membahas …','Perubahan kata','I\'rab','Makna','','','','A','','1']);
S.rows.push(['PIS-TH01','BS','1','فَعَلَ adalah fi\'il madhi','','','','','','','B','','1']);
S.rows.push(['PIS-TH01','ISIAN','1','Wazan dari ضَرَبَ adalah …','','','','','','','فَعَلَ|fa\'ala','','1']);
S.rows.push(['PIS-TH01','JODOH','1','Pasangkan','فَعَلَ = madhi','يَفْعَلُ = mudhari\'','','','','','','','2']);
g.sheets.Unit.rows[1][8] = 'drive:1AbCdEfGhIjKlMnOpQrStUvWxYz12345'; g.sheets.Unit.rows[1][9] = '# Pengertian\nIlmu sharaf adalah …';
g.ctx.bersihkanCache();
r = g.api('daftar', { nama: 'Ahmad', namaSertifikat: 'Ahmad bin Fulan', jk: 'L', wa: '0812-3456-7890', kota: 'Bandung', pengalaman: 'Belum pernah', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' });
assert(r.ok, r.error); const T = r.data.token; console.log('daftar', JSON.stringify(r.data.pendaftaran));
r = g.api('daftar', { nama: 'Ahmad', jk: 'L', wa: '6281234567890', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }); console.log('duplikat:', r.error);
r = g.api('login', { wa: '081234567890', password: 'salah' }); console.log('login salah:', r.error);
r = g.api('login', { wa: '+62 812 3456 7890', password: 'abcdef' }); assert(r.ok);
r = g.api('bootstrap', { beranda: true }, T); assert(r.ok, r.error);
let b = r.data.beranda; const pid = b.id;
console.log('fase', b.fase, b.status, b.periode.mulaiLabel, b.periode.normalLabel, b.periode.tolLabel, 'grup', b.angkatan.grup);
console.log(b.units.slice(0,3).map(u=>u.nama+': '+u.pesan).join('\n'));
// hari 1 08:00
g.setJam(W('2026-12-07','08:00'));
b = g.api('beranda', { pid }, T).data;
const u = id => b.units.find(x => x.id === id);
console.log('H1', b.fase, u('PIS-M01').terbuka, u('PIS-TH01').pesan, '|', u('PIS-M02').pesan);
r = g.api('tesMulai', { pid, unitId: 'PIS-TH01' }, T); console.log('tes sebelum materi:', r.error);
r = g.api('materiBuka', { pid, unitId: 'PIS-M01' }, T); assert(r.ok, r.error); console.log('materi', r.data.adaAudio, r.data.berikut);
r = g.api('audioAmbil', { pid, unitId: 'PIS-M01' }, T); console.log('audio', r.ok, r.data && r.data.mime);
r = g.api('posisiSimpan', { pid, unitId: 'PIS-M01', posisi: 120 }, T); assert(r.ok);
r = g.api('materiSelesai', { pid, unitId: 'PIS-M01' }, T); assert(r.ok, r.error);
r = g.api('tesMulai', { pid, unitId: 'PIS-TH01' }, T); assert(r.ok, r.error);
const soal = r.data.soal; console.log('soal', soal.length, 'ada kunci?', JSON.stringify(soal).includes('kunci'));
const jodoh = soal[3]; const jw = {}; jw[soal[0].id]='A'; jw[soal[1].id]='B'; jw[soal[2].id]='فعل'; jw[jodoh.id]={L0:'R0', L1:'R0'};
r = g.api('tesKirim', { pid, unitId: 'PIS-TH01', jawaban: jw }, T); assert(r.ok, r.error); console.log('nilai', r.data.nilai, 'sisa', r.data.sisa, r.data.status);
jw[jodoh.id]={L0:'R0', L1:'R1'};
console.log('info ke-2', JSON.stringify(g.api('tesInfo', { pid, unitId: 'PIS-TH01' }, T).data));
g.api('tesMulai', { pid, unitId: 'PIS-TH01' }, T);
r = g.api('tesKirim', { pid, unitId: 'PIS-TH01', jawaban: jw }, T); console.log('nilai2', r.data.nilai, 'terbaik', r.data.terbaik, 'sisa', r.data.sisa);
console.log('mulai ke-3:', g.api('tesMulai', { pid, unitId: 'PIS-TH01' }, T).error); r = g.api('tesKirim', { pid, unitId: 'PIS-TH01', jawaban: jw }, T); console.log('kirim ke-3:', r.error);
b = g.api('beranda', { pid }, T).data;
console.log('M02 (hari1):', b.units.find(x=>x.id==='PIS-M02').pesan);
// simulasikan semua selesai cepat: majukan ke hari ke-25, isi Progres & Percobaan langsung
g.setJam(W('2027-01-04','09:00'));
const P = g.sheets.Progres, C = g.sheets.Percobaan;
b = g.api('beranda', { pid }, T).data;
console.log('ujian pesan', b.units.find(x=>x.id==='PIS-UA').pesan, b.fase);
b.units.forEach(x => { if (x.tipe==='materi' && !x.selesai) P.rows.push([pid, x.id, new Date(), 0]); if (x.tipe!=='materi' && x.tipe!=='ujian' && !x.dikerjakan) C.rows.push(['C'+x.id, pid, x.id, 1, 70, '{}', new Date()]); });
b = g.api('beranda', { pid }, T).data;
console.log('ujian', b.units.find(x=>x.id==='PIS-UA').terbuka, 'status', b.status, 'nilai', b.nilaiAkhir, JSON.stringify(b.rinci));
C.rows.push(['CUA', pid, 'PIS-UA', 1, 40, '{}', new Date()]);
b = g.api('beranda', { pid }, T).data; console.log('setelah ujian 40:', b.status, b.nilaiAkhir);
C.rows.push(['CUA2', pid, 'PIS-UA', 2, 30, '{}', new Date()]);
b = g.api('beranda', { pid }, T).data; console.log('ujian habis:', b.status, b.nilaiAkhir);
console.log('pendaftaran sheet', JSON.stringify(g.sheetObj('Pendaftaran')[0]));
// peserta 2: terlambat (daftar setelah mulai) -> antre
r = g.api('daftar', { nama: 'Aisyah', jk: 'P', wa: '0857000000', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' }); console.log('telat', JSON.stringify(r.data && r.data.pendaftaran), r.error);
const T2 = r.data.token; b = g.api('bootstrap', { beranda: true }, T2).data.beranda; console.log('antre', b.fase, b.status, b.units[0].pesan);
// angkatan 2 dibuat
ak.rows.push(['PIS-A02','PIS','Angkatan 2', new Date(W('2027-02-01','00:00')), '', '', '', 'https://chat.whatsapp.com/AKH2', 'buka']); g.ctx.bersihkanCache();
b = g.api('bootstrap', { beranda: true }, T2).data.beranda; console.log('ditempatkan', b.angkatan.nama, b.fase, b.angkatan.grup);
// lewat toleransi peserta 1 -> status tetap tidak_lulus; buat peserta 3 yg tidak selesai
g.setJam(W('2027-03-10','09:00'));
r = g.api('riwayat', {}, T); console.log('riwayat', JSON.stringify(r.data));
r = g.api('materiBuka', { pid, unitId: 'PIS-M01' }, T); console.log('setelah tutup:', r.error);
r = g.api('adminRingkas', {}, g.api('login',{wa:'0811111111',password:'rahasia'}).data.token); console.log('admin', JSON.stringify(r.data));
