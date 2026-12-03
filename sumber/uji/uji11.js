const API = 'http://localhost:8800/exec', api = async (aksi, data, token) => (await (await fetch(API, { method: 'POST', body: JSON.stringify({ aksi, data, token }) })).json());
const jam = (t, j) => fetch('http://localhost:8800/jam?t=' + t + '&j=' + j);
const ok = (c, m) => console.log((c ? 'OK   ' : 'SALAH') + ' ' + m);
(async () => {
  await jam('2026-12-01', '10:00');
  const TA = (await api('login', { wa: '0811111111', password: 'rahasia' })).data.token;
  await api('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka' }, TA);
  await api('adminSoalImpor', { paket: 'PIS-TH01', mode: 'ganti', baris: [{ tipe: 'BS', soal: 'x', kunci: 'B' }] }, TA); await api('adminSoalImpor', { paket: 'PIS-TH02', mode: 'ganti', baris: [{ tipe: 'BS', soal: 'x', kunci: 'B' }] }, TA);
  const r = (await api('daftar', { nama: 'Ahmad Fauzi', jk: 'L', wa: '081200000001', password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', kota: 'Bandung' })).data;
  const T = r.token, pid = (r.pendaftaran || {}).id || r.pid; await fetch('http://localhost:8800/isi?pid=' + pid + '&n=70');
  const b = (await api('beranda', { pid }, T)).data; const uj = b.units.find(u => u.tipe === 'ujian');
  await jam('2027-02-06', '23:50');
  let m, uji; for (const u of b.units.filter(u => ['tes_harian', 'tes_pekanan', 'ujian'].includes(u.tipe))) { m = await api('tesMulai', { pid, unitId: u.id }, T); if (!m.ok && u.tipe !== 'ujian') console.log('   ', u.id, m.error); if (m.ok) { uji = u; break; } }
  ok(m.ok, 'mulai ' + (uji && uji.id) + ' pukul 23.50 hari terakhir ' + (m.error || ''));
  await jam('2027-02-07', '00:03');
  let k = await api('tesKirim', { pid, unitId: uji.id, jawaban: {} }, T); ok(k.ok, 'kirim 00.03 (lewat tengah malam) diterima ' + (k.error || ''));
  let m2 = await api('tesMulai', { pid, unitId: b.units.filter(u => u.tipe === 'tes_harian' && u.id !== uji.id)[0].id }, T); ok(!m2.ok, 'mulai tes baru setelah tengah malam ditolak: ' + m2.error);
})();
