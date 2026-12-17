// Uji salinan sementara tabel (Kode.gs ≥ 1.51.0): jawaban dari cache harus selalu sama dengan jawaban yang dibaca langsung dari Sheet.
const buat = require('./gas'), W = (s, j = '08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-11-29', '10:00') }), c = g.ctx; c.siapkanSheet();
let nOk = 0; const cek = (b, m) => { if (b) nOk++; else { console.log('SALAH ' + m); process.exitCode = 1; } };
const ok = r => { if (!r.ok) throw Error(r.error + ' ' + (r.detail || '')); return r.data; };
const TA = ok(g.api('setup', { nama: 'Iqbal', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' })).token;
ok(g.api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA));
const U = g.sheetObj('Unit'), S = g.sheets.Soal.rows;
g.sheets.Unit.rows.slice(1).forEach(r => { r[9] = 'شَرْح "kutip" \\ garis '.repeat(400); });
U.filter(u => u.tipe !== 'materi').forEach(u => { for (let i = 0; i < 3; i++) S.push([u.id, 'PG', 1, 'مَا هٰذَا؟ ' + i, 'a', 'b', 'c', '', '', '', 'A', '', 1]); });
c.bersihkanCache();
const T = [], P = [];
for (let i = 0; i < 4; i++) { const r = ok(g.api('daftar', { nama: 'Peserta ' + i, jk: i % 2 ? 'P' : 'L', wa: '08120000000' + i, kota: 'Bandung', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS' })); T.push(r.token); P.push(ok(g.api('bootstrap', { beranda: true }, r.token)).beranda.id); }
g.setJam(W('2026-12-12', '09:00')); c.bersihkanCache();
/* cache vs Sheet */
const sama = m => T.forEach((t, i) => {
  ['bootstrap', 'riwayat'].forEach(a => { const d = a === 'bootstrap' ? { beranda: true } : {}; const x = JSON.stringify(ok(g.api(a, d, t))); const x2 = JSON.stringify(ok(g.api(a, d, t)));
    const simpan = c.baca_; const y = (() => { const asli = c.ambilTabel_; c.ambilTabel_ = () => null; try { return JSON.stringify(ok(g.api(a, d, t))); } finally { c.ambilTabel_ = asli; } })();
    cek(x === y && x2 === y, m + ' · ' + a + ' peserta ' + i); });
});
sama('awal');
const m = n => 'PIS-' + n, unit = (tipe, bab) => U.find(u => u.tipe === tipe && +u.bab === bab).id;
for (let bab = 1; bab <= 3; bab++) for (let i = 0; i < 4; i++) {
  const k = { pid: P[i], unitId: unit('materi', bab) }, q = { pid: P[i], unitId: unit('tes_harian', bab) };
  ok(g.api('materiBuka', k, T[i]));
  if (i % 2) { ok(g.api('posisiSimpan', { ...k, posisi: 30 }, T[i])); ok(g.api('posisiSimpan', { ...k, posisi: 90 }, T[i])); }
  const b = ok(g.api('materiSelesai', k, T[i])); cek(b.units.find(x => x.id === k.unitId).selesai && b.units.find(x => x.id === q.unitId).terbuka, 'materi selesai langsung membuka tes');
  ok(g.api('materiSelesai', k, T[i]));
  cek(!ok(g.api('tesInfo', q, T[i])).berjalan, 'belum berjalan'); ok(g.api('tesMulai', q, T[i])); cek(ok(g.api('tesInfo', q, T[i])).berjalan, 'berjalan'); ok(g.api('tesMulai', q, T[i]));
  const r = ok(g.api('tesKirim', { ...q, jawaban: { [q.unitId + '#1']: 'A', [q.unitId + '#2']: i ? 'A' : 'B', [q.unitId + '#3']: 'A' } }, T[i]));
  cek(r.ke === 1 && r.benar === (i ? 3 : 2) && r.beranda.units.find(x => x.id === q.unitId).nilai === r.nilai, 'nilai langsung tampil');
  cek(g.api('tesKirim', { ...q, jawaban: {} }, T[i]).kode === 'TIDAK_ADA', 'kirim ganda ditolak');
  if (i) { const pb = ok(g.api('tesPembahasan', q, T[i])); cek(pb.soal[0].jawaban.indexOf('A') === 0, 'jawaban peserta terbaca (tidak dari salinan ringkas)'); }
  sama('bab ' + bab);
}
cek(ok(g.api('adminJawabanPeserta', { pid: P[0], unitId: unit('tes_harian', 1) }, TA)).percobaan[0].soal[1].jawaban.indexOf('B') === 0, 'admin melihat jawaban');
/* satu baris per materi per peserta; jawaban lama tidak hilang */
const pr = g.sheetObj('Progres'); cek(pr.length === 12 && new Set(pr.map(x => x.pendaftaran_id + x.unit_id)).size === 12, 'Progres tidak ganda');
cek(g.sheetObj('Percobaan').every(x => /#1/.test(x.jawaban_json)), 'jawaban tetap tersimpan');
/* waktu tes habis */
const q4 = { pid: P[0], unitId: unit('tes_harian', 1) }; ok(g.api('tesMulai', q4, T[0])); g.setJam(W('2026-12-12', '10:00'));
cek(g.api('tesInfo', q4, T[0]).kode === 'HABIS', 'lewat waktu ditutup saat info dibuka'); sama('lewat waktu');
/* tindakan admin */
ok(g.api('adminResetTes', { pid: P[0], unitId: q4.unitId }, TA)); sama('reset tes'); cek(ok(g.api('tesInfo', q4, T[0])).ke === 2, 'kesempatan kembali');
ok(g.api('profilSimpan', { nama: 'Nama Baru', namaSertifikat: 'Nama Baru', kota: 'Cimahi', email: 'a@b.id' }, T[1])); cek(ok(g.api('bootstrap', {}, T[1])).saya.nama === 'Nama Baru', 'profil langsung berubah');
ok(g.api('gantiPassword', { lama: 'abcdef', baru: 'abcdefg', ulang: 'abcdefg' }, T[1])); cek(g.api('login', { wa: '081200000001', password: 'abcdefg' }).ok && !g.api('login', { wa: '081200000001', password: 'abcdef' }).ok, 'password baru berlaku');
ok(g.api('adminBatal', { pid: P[3] }, TA)); cek(ok(g.api('bootstrap', {}, T[3])).pendaftaran[0].status === 'batal', 'batal langsung berlaku'); sama('batal');
/* galat di tengah penulisan tetap memperbarui versi */
try { c.MEMO = {}; c.kunciTulis_(() => { const b = c.baca_('Akun').find(a => a.kota === 'Cimahi'); c.ubah_('Akun', b, { kota: 'Garut' }); throw Error('x'); }); } catch (e) {}
cek(ok(g.api('bootstrap', {}, T[1])).saya.kota === 'Garut', 'galat di tengah tulis tidak meninggalkan salinan lama');
/* hapus baris manual di Sheet lalu menulis: nomor baris dibaca ulang dari Sheet */
ok(g.api('bootstrap', { beranda: true }, T[2])); g.sheets.Progres.rows.splice(1, 1);
ok(g.api('posisiSimpan', { pid: P[2], unitId: unit('materi', 3), posisi: 5 }, T[2]));
const p2 = g.sheetObj('Progres'); cek(p2.length === 11 && p2.filter(x => x.pendaftaran_id === P[2] && x.unit_id === unit('materi', 3)).length === 1, 'tulis sesudah baris dihapus manual tidak salah baris');
console.log('OK ' + nOk + ' pemeriksaan salinan tabel');
