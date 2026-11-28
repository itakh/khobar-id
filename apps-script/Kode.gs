/**
 * KHOBAR Kelas Online · server (Google Apps Script + Google Sheet)
 *
 * Tampilan ada di GitHub Pages dan memanggil web app ini lewat fetch (POST teks biasa).
 * Semua aturan waktu memakai jam server, zona Asia/Jakarta (WIB). Kunci jawaban tidak pernah dikirim ke browser.
 *
 * Fase 1: akun, pendaftaran, beranda, materi dengan dua kunci, tes harian/pekanan/ujian akhir, status otomatis.
 */

var VERSI = '1.0.0';
var NAMA_APP = 'KHOBAR Kelas Online';
var ZONA = 'Asia/Jakarta';
var JAM_WIB = 7 * 3600e3;
var UMUR_SESI = 60 * 864e5; /* 60 hari */
var FITUR_KUIS = false;      /* kuis latihan: Fase 2 */

var TABEL = {
  Akun: ['id', 'nama', 'nama_sertifikat', 'jenis_kelamin', 'no_wa', 'kota', 'email', 'pengalaman_belajar', 'peran', 'sandi_hash', 'dibuat_pada', 'terakhir_masuk'],
  Kelas: ['id', 'kode', 'nama', 'deskripsi', 'aturan_json', 'aktif'],
  Unit: ['id', 'kelas_id', 'urutan', 'tipe', 'hari_ke', 'pekan', 'bab', 'judul', 'audio_url', 'konten', 'paket_soal_id', 'wajib'],
  Soal: ['paket_soal_id', 'Tipe', 'Bab', 'Soal', 'A', 'B', 'C', 'D', 'E', 'F', 'Kunci', 'Pembahasan', 'Poin'],
  Angkatan: ['id', 'kelas_id', 'nama', 'tanggal_mulai', 'batas_normal', 'batas_toleransi', 'link_grup_ikhwan', 'link_grup_akhawat', 'status'],
  Pendaftaran: ['id', 'akun_id', 'angkatan_id', 'kelas_id', 'percobaan_ke', 'status', 'nilai_akhir', 'tanggal_daftar', 'tanggal_lulus', 'no_sertifikat', 'batas_khusus'],
  Progres: ['pendaftaran_id', 'unit_id', 'selesai_pada', 'posisi_audio'],
  Percobaan: ['id', 'pendaftaran_id', 'unit_id', 'ke', 'nilai', 'jawaban_json', 'dikirim_pada'],
  Sesi: ['token', 'akun_id', 'dibuat_pada', 'terakhir_pakai']
};
/* Tabel yang jarang berubah: disimpan sementara di cache (dibersihkan otomatis saat Sheet diedit). */
var TABEL_TETAP = ['Kelas', 'Unit', 'Soal', 'Angkatan'];

var ATURAN_BAWAAN = {
  hari_aktif: [1, 2, 3, 4, 5, 6],   /* 0 = Ahad … 6 = Sabtu. hari_ke dihitung hanya pada hari-hari ini. */
  jam_rilis: '08:00',
  masa_normal_bulan: 1,
  masa_toleransi_bulan: 1,
  batas_lulus: 60,
  bobot: { tes_harian: 20, tes_pekanan: 30, ujian: 50 },
  kesempatan: { tes_harian: 2, tes_pekanan: 2, ujian: 2, kuis_latihan: 0 } /* 0 = tanpa batas */
};
var TIPE_TES = ['tes_harian', 'tes_pekanan', 'ujian', 'kuis_latihan'];
var STATUS_TUTUP = ['dipindah', 'batal'];
var STATUS_IKUT = ['menunggu', 'aktif', 'toleransi'];

/* ================= pintu masuk ================= */
function doGet() {
  return json_({ ok: true, data: { aplikasi: NAMA_APP, versi: VERSI }, kini: Date.now() });
}
function doPost(e) {
  var r;
  try {
    var m = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    r = { ok: true, data: jalankan_(String(m.aksi || ''), m.data || {}, m.token || '') };
  } catch (err) {
    r = err && err.galat ? { ok: false, error: err.message, kode: err.kode || '' } : { ok: false, error: 'Terjadi kesalahan di server. Coba lagi sebentar lagi.', kode: 'SERVER', detail: String(err && err.message || err) };
    if (!(err && err.galat)) console.error(err && err.stack || err);
  }
  r.kini = Date.now();
  return json_(r);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function Galat(pesan, kode) { var e = new Error(pesan); e.galat = true; e.kode = kode || ''; return e; }

var PUBLIK = { status: 1, setup: 1, daftar: 1, login: 1 };
var AKSI = {};
function jalankan_(aksi, d, token) {
  var f = AKSI[aksi];
  if (!f) throw Galat('Perintah tidak dikenal: ' + aksi);
  if (PUBLIK[aksi]) return f(d, null);
  var saya = akunDariToken_(token);
  if (!saya) throw Galat('Sesi berakhir. Silakan masuk lagi.', 'SESI');
  return f(d, saya, token);
}

/* ================= waktu (selalu WIB) ================= */
function pad_(n) { return ('0' + n).slice(-2); }
/** Nilai sel tanggal → 'yyyy-MM-dd' (WIB). */
function tgl_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v) ? '' : Utilities.formatDate(v, ZONA, 'yyyy-MM-dd');
  if (typeof v === 'number') return v > 1e11 ? tglDariMs_(v) : '';
  var s = String(v).trim(), m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + pad_(m[2]) + '-' + pad_(m[3]);
  if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/))) return m[3] + '-' + pad_(m[2]) + '-' + pad_(m[1]);
  return '';
}
function msTgl_(s, jam) { /* 'yyyy-MM-dd' + 'HH:mm' WIB → milidetik */
  var p = s.split('-'), j = String(jam || '00:00').split(':');
  return Date.UTC(+p[0], +p[1] - 1, +p[2], +j[0] || 0, +j[1] || 0) - JAM_WIB;
}
function akhirHari_(s) { return msTgl_(s, '23:59') + 59999; }
function tglDariMs_(ms) { var d = new Date(ms + JAM_WIB); return d.getUTCFullYear() + '-' + pad_(d.getUTCMonth() + 1) + '-' + pad_(d.getUTCDate()); }
function hariDari_(s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); }
function geser_(s, n) { var p = s.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.getUTCFullYear() + '-' + pad_(d.getUTCMonth() + 1) + '-' + pad_(d.getUTCDate()); }
function tambahBulan_(s, n) {
  var p = s.split('-'), y = +p[0], m = +p[1] - 1 + n, d = +p[2];
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  var maks = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return y + '-' + pad_(m + 1) + '-' + pad_(Math.min(d, maks));
}
/** Tanggal hari aktif ke-n (n ≥ 1) sejak tanggal mulai. */
function tglHariKe_(mulai, n, hariAktif) {
  var s = mulai, hitung = 0, aman = 0;
  if (!hariAktif.length) return geser_(mulai, n - 1);
  while (aman++ < 4000) {
    if (hariAktif.indexOf(hariDari_(s)) >= 0) { hitung++; if (hitung >= n) return s; }
    s = geser_(s, 1);
  }
  return s;
}
var HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function labelTgl_(s, hari) { var p = s.split('-'); return (hari ? HARI[hariDari_(s)] + ', ' : '') + (+p[2]) + ' ' + BULAN[+p[1] - 1] + ' ' + p[0]; }
function labelJam_(ms) { var d = new Date(ms + JAM_WIB); return pad_(d.getUTCHours()) + '.' + pad_(d.getUTCMinutes()) + ' WIB'; }

/* ================= Sheet ================= */
var MEMO = {};
function ss_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
function lembar_(nama) {
  var s = ss_().getSheetByName(nama);
  if (!s) throw Galat('Tab "' + nama + '" belum ada. Jalankan menu KHOBAR → Siapkan Sheet.', 'SETUP');
  return s;
}
function sel_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v) ? '' : v.getTime();
  return v;
}
/** Baca satu tab menjadi daftar objek. _r = nomor baris di Sheet. */
function baca_(nama) {
  if (MEMO[nama]) return MEMO[nama];
  var tetap = TABEL_TETAP.indexOf(nama) >= 0, kunci = 'tb_' + nama + '_' + versiCache_();
  if (tetap) { var c = cacheAmbil_(kunci); if (c) return (MEMO[nama] = c); }
  var v = lembar_(nama).getDataRange().getValues(), kepala = v[0].map(function (x) { return String(x).trim(); }), out = [];
  for (var i = 1; i < v.length; i++) {
    var o = { _r: i + 1 }, isi = false;
    for (var k = 0; k < kepala.length; k++) if (kepala[k]) { o[kepala[k]] = sel_(v[i][k]); if (v[i][k] !== '' && v[i][k] !== null) isi = true; }
    if (isi) out.push(o);
  }
  if (tetap) cacheTaruh_(kunci, out);
  return (MEMO[nama] = out);
}
function kepala_(nama) { var s = lembar_(nama); return s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim(); }); }
function tulisNilai_(v) { return typeof v === 'number' && v > 1e12 && v < 1e13 ? new Date(v) : v; }
function tambah_(nama, o) {
  var k = kepala_(nama);
  lembar_(nama).appendRow(k.map(function (x) { var v = o[x]; return v === undefined || v === null ? '' : tulisNilai_(v); }));
  delete MEMO[nama];
}
function ubah_(nama, baris, patch) {
  var k = kepala_(nama), s = lembar_(nama);
  Object.keys(patch).forEach(function (x) { baris[x] = patch[x]; });
  s.getRange(baris._r, 1, 1, k.length).setValues([k.map(function (x) { var v = baris[x]; return v === undefined || v === null ? '' : tulisNilai_(v); })]);
}
function idBaru_(awal) { return awal + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase(); }
var KEDALAMAN_KUNCI = 0;
/** Tulis dengan kunci (satu penulis dalam satu waktu). Boleh dipanggil bertingkat. */
function kunciTulis_(fn) {
  if (KEDALAMAN_KUNCI > 0) { KEDALAMAN_KUNCI++; try { return fn(); } finally { KEDALAMAN_KUNCI--; } }
  var l = LockService.getScriptLock();
  if (!l.tryLock(25000)) throw Galat('Server sedang sibuk. Coba lagi beberapa detik lagi.');
  KEDALAMAN_KUNCI = 1;
  try { MEMO = {}; return fn(); } finally { KEDALAMAN_KUNCI = 0; SpreadsheetApp.flush(); l.releaseLock(); }
}

/* ---------- cache (dipecah per 90 KB karena batas CacheService 100 KB per kunci) ---------- */
function versiCache_() { var c = CacheService.getScriptCache(), v = c.get('versi'); if (!v) { v = String(Date.now()); c.put('versi', v, 21600); } return v; }
function bersihkanCache() { CacheService.getScriptCache().put('versi', Utilities.getUuid().slice(0, 8), 21600); MEMO = {}; }
function cacheTaruh_(k, o) {
  try {
    var t = JSON.stringify(o), c = CacheService.getScriptCache(), n = Math.ceil(t.length / 90000), m = {};
    if (n > 20) return;
    for (var i = 0; i < n; i++) m[k + '_' + i] = t.slice(i * 90000, (i + 1) * 90000);
    m[k] = String(n); c.putAll(m, 600);
  } catch (e) {}
}
function cacheAmbil_(k) {
  try {
    var c = CacheService.getScriptCache(), n = +c.get(k); if (!n) return null;
    var ks = []; for (var i = 0; i < n; i++) ks.push(k + '_' + i);
    var m = c.getAll(ks), t = ''; for (i = 0; i < n; i++) { if (m[ks[i]] === undefined) return null; t += m[ks[i]]; }
    return JSON.parse(t);
  } catch (e) { return null; }
}
/** Pemicu sederhana: perubahan langsung di Sheet (Unit, Soal, Angkatan, Kelas) segera berlaku. */
function onEdit(e) {
  try { if (e && e.range && TABEL_TETAP.indexOf(e.range.getSheet().getName()) >= 0) bersihkanCache(); } catch (x) {}
}

/* ================= akun & sesi ================= */
function normalWa_(s) {
  var n = String(s || '').replace(/\D/g, '');
  if (n.indexOf('0') === 0) n = '62' + n.slice(1);
  else if (n.indexOf('8') === 0) n = '62' + n;
  return n;
}
function hash_(pw, garam) {
  var t = garam + '|' + pw;
  for (var i = 0; i < 150; i++) t = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t + garam, Utilities.Charset.UTF_8));
  return t;
}
function buatHash_(pw) { var g = Utilities.getUuid().replace(/-/g, '').slice(0, 16); return g + '$' + hash_(pw, g); }
function cocokPw_(pw, simpan) { var p = String(simpan || '').split('$'); return p.length === 2 && hash_(pw, p[0]) === p[1]; }
function buatSesi_(akunId) {
  var t = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  tambah_('Sesi', { token: t, akun_id: akunId, dibuat_pada: Date.now(), terakhir_pakai: Date.now() });
  CacheService.getScriptCache().put('sesi_' + t, akunId, 21600);
  return t;
}
function akunDariToken_(token) {
  if (!token || String(token).length < 40) return null;
  var c = CacheService.getScriptCache(), id = c.get('sesi_' + token);
  if (!id) {
    var s = baca_('Sesi').filter(function (x) { return x.token === token; })[0];
    if (!s || Date.now() - (+s.dibuat_pada || 0) > UMUR_SESI) return null;
    id = s.akun_id; c.put('sesi_' + token, id, 21600);
  }
  return baca_('Akun').filter(function (a) { return a.id === id; })[0] || null;
}
function adaAdmin_() { return baca_('Akun').some(function (a) { return String(a.peran).indexOf('admin') >= 0; }); }
function isAdmin_(a) { return String(a.peran || '').indexOf('admin') >= 0; }
function cekPw_(pw) { if (String(pw || '').length < 6) throw Galat('Password minimal 6 karakter.'); }
function akunPublik_(a) {
  return { id: a.id, nama: a.nama, namaSertifikat: a.nama_sertifikat, jk: a.jenis_kelamin, wa: String(a.no_wa), kota: a.kota, email: a.email, pengalaman: a.pengalaman_belajar, admin: isAdmin_(a) };
}

AKSI.status = function () {
  var kini = Date.now();
  return {
    aplikasi: NAMA_APP, versi: VERSI, siap: adaAdmin_(),
    kelas: kelasAktif_().map(function (k) {
      var ak = angkatanTujuan_(k.id, kini);
      return { id: k.id, kode: k.kode, nama: k.nama, deskripsi: k.deskripsi, angkatan: ak ? { nama: ak.nama, mulai: tgl_(ak.tanggal_mulai), label: labelTgl_(tgl_(ak.tanggal_mulai), true) } : null, buka: adaAngkatanBuka_(k.id) };
    })
  };
};
AKSI.setup = function (d) {
  return kunciTulis_(function () {
    if (adaAdmin_()) throw Galat('Aplikasi sudah disiapkan.');
    var wa = normalWa_(d.wa);
    if (!d.nama || wa.length < 10) throw Galat('Isi nama dan nomor WA.');
    cekPw_(d.password); if (d.password !== d.ulang) throw Galat('Ulangan password tidak sama.');
    var id = idBaru_('A');
    tambah_('Akun', { id: id, nama: d.nama, nama_sertifikat: d.nama, jenis_kelamin: 'L', no_wa: wa, peran: 'admin', sandi_hash: buatHash_(d.password), dibuat_pada: Date.now() });
    return { token: buatSesi_(id) };
  });
};
AKSI.login = function (d) {
  var wa = normalWa_(d.wa), c = CacheService.getScriptCache(), kg = 'gagal_' + wa, gagal = +c.get(kg) || 0;
  if (gagal >= 6) throw Galat('Terlalu banyak percobaan. Tunggu 10 menit lalu coba lagi.');
  var a = baca_('Akun').filter(function (x) { return normalWa_(x.no_wa) === wa; })[0];
  if (!a || !cocokPw_(String(d.password || ''), a.sandi_hash)) { c.put(kg, String(gagal + 1), 600); throw Galat('Nomor WA atau password salah.'); }
  c.remove(kg);
  return kunciTulis_(function () {
    var b = baca_('Akun').filter(function (x) { return x.id === a.id; })[0];
    ubah_('Akun', b, { terakhir_masuk: Date.now() });
    return { token: buatSesi_(a.id) };
  });
};
AKSI.logout = function (d, saya, token) {
  CacheService.getScriptCache().remove('sesi_' + token);
  return kunciTulis_(function () { var s = baca_('Sesi').filter(function (x) { return x.token === token; })[0]; if (s) ubah_('Sesi', s, { dibuat_pada: 1 }); return true; });
};
AKSI.daftar = function (d) {
  var wa = normalWa_(d.wa);
  if (!String(d.nama || '').trim()) throw Galat('Isi nama lengkap.');
  if (wa.length < 10 || wa.length > 15) throw Galat('Nomor WA belum benar. Contoh: 0812 3456 7890.');
  if (['L', 'P'].indexOf(d.jk) < 0) throw Galat('Pilih ikhwan atau akhawat.');
  cekPw_(d.password); if (d.password !== d.ulang) throw Galat('Ulangan password tidak sama.');
  var k = kelasAktif_().filter(function (x) { return x.id === d.kelasId; })[0];
  if (!k) throw Galat('Pilih kelas yang ingin diikuti.');
  if (!adaAngkatanBuka_(k.id)) throw Galat('Pendaftaran ' + k.nama + ' belum dibuka. Pantau info dari KHOBAR.');
  return kunciTulis_(function () {
    if (baca_('Akun').some(function (x) { return normalWa_(x.no_wa) === wa; })) throw Galat('Nomor WA ini sudah terdaftar. Silakan masuk dengan password Anda.', 'ADA');
    var id = idBaru_('A');
    tambah_('Akun', { id: id, nama: String(d.nama).trim(), nama_sertifikat: String(d.namaSertifikat || d.nama).trim(), jenis_kelamin: d.jk, no_wa: wa, kota: d.kota || '',
      email: d.email || '', pengalaman_belajar: d.pengalaman || '', peran: 'peserta', sandi_hash: buatHash_(d.password), dibuat_pada: Date.now(), terakhir_masuk: Date.now() });
    var p = daftarkan_(id, k);
    return { token: buatSesi_(id), pendaftaran: p };
  });
};
AKSI.gantiPassword = function (d, saya) {
  if (!cocokPw_(String(d.lama || ''), saya.sandi_hash)) throw Galat('Password lama salah.');
  cekPw_(d.baru); if (d.baru !== d.ulang) throw Galat('Ulangan password tidak sama.');
  return kunciTulis_(function () { var a = baca_('Akun').filter(function (x) { return x.id === saya.id; })[0]; ubah_('Akun', a, { sandi_hash: buatHash_(d.baru) }); return true; });
};
AKSI.profilSimpan = function (d, saya) {
  if (!String(d.nama || '').trim() || !String(d.namaSertifikat || '').trim()) throw Galat('Nama dan nama untuk sertifikat wajib diisi.');
  return kunciTulis_(function () {
    var a = baca_('Akun').filter(function (x) { return x.id === saya.id; })[0];
    ubah_('Akun', a, { nama: String(d.nama).trim(), nama_sertifikat: String(d.namaSertifikat).trim(), kota: d.kota || '', email: d.email || '' });
    return akunPublik_(a);
  });
};

/* ================= kelas, angkatan, pendaftaran ================= */
function kelasAktif_() { return baca_('Kelas').filter(function (k) { return String(k.aktif).toUpperCase() !== 'N' && String(k.aktif).toLowerCase() !== 'false'; }); }
function aturan_(k) {
  var a = {}, x = {};
  try { x = k && k.aturan_json ? JSON.parse(k.aturan_json) : {}; } catch (e) { x = {}; }
  Object.keys(ATURAN_BAWAAN).forEach(function (n) { a[n] = x[n] !== undefined ? x[n] : ATURAN_BAWAAN[n]; });
  a.bobot = Object.assign({}, ATURAN_BAWAAN.bobot, x.bobot || {});
  a.kesempatan = Object.assign({}, ATURAN_BAWAAN.kesempatan, x.kesempatan || {});
  return a;
}
function angkatanKelas_(kelasId) { return baca_('Angkatan').filter(function (a) { return a.kelas_id === kelasId && tgl_(a.tanggal_mulai); }).sort(function (a, b) { return tgl_(a.tanggal_mulai) < tgl_(b.tanggal_mulai) ? -1 : 1; }); }
function adaAngkatanBuka_(kelasId) { return angkatanKelas_(kelasId).some(function (a) { return String(a.status).toLowerCase() === 'buka'; }); }
/** Angkatan yang menerima pendaftar baru: yang berstatus "buka" dan belum dimulai. */
function angkatanTujuan_(kelasId, kini) {
  var k = baca_('Kelas').filter(function (x) { return x.id === kelasId; })[0], at = aturan_(k);
  return angkatanKelas_(kelasId).filter(function (a) { return String(a.status).toLowerCase() === 'buka' && kini < msTgl_(tgl_(a.tanggal_mulai), at.jam_rilis); })[0] || null;
}
function daftarkan_(akunId, k) {
  var kini = Date.now(), semua = baca_('Pendaftaran').filter(function (p) { return p.akun_id === akunId && p.kelas_id === k.id; });
  var masih = semua.filter(function (p) { return STATUS_IKUT.indexOf(p.status) >= 0; })[0];
  if (masih) throw Galat('Anda sudah terdaftar di kelas ini.');
  if (!adaAngkatanBuka_(k.id)) throw Galat('Pendaftaran ' + k.nama + ' belum dibuka. Pantau info dari KHOBAR.');
  var ak = angkatanTujuan_(k.id, kini);
  var p = { id: idBaru_('P'), akun_id: akunId, angkatan_id: ak ? ak.id : '', kelas_id: k.id, percobaan_ke: semua.length + 1, status: 'menunggu', nilai_akhir: '', tanggal_daftar: kini };
  tambah_('Pendaftaran', p);
  return { id: p.id, angkatan: ak ? ak.nama : '', antre: !ak };
}
AKSI.daftarKelas = function (d, saya) {
  var k = kelasAktif_().filter(function (x) { return x.id === d.kelasId; })[0];
  if (!k) throw Galat('Kelas tidak ditemukan.');
  return kunciTulis_(function () { return daftarkan_(saya.id, k); });
};

/* ================= inti: hitung keadaan satu pendaftaran ================= */
function unitKelas_(kelasId) {
  return baca_('Unit').filter(function (u) { return u.kelas_id === kelasId && (FITUR_KUIS || u.tipe !== 'kuis_latihan'); })
    .sort(function (a, b) { return (+a.urutan || 0) - (+b.urutan || 0); });
}
function wajib_(u) { return String(u.wajib).toUpperCase() !== 'N' && u.tipe !== 'kuis_latihan'; }
function namaUnit_(u) {
  if (u.tipe === 'materi') return 'Bab ' + u.bab;
  if (u.tipe === 'tes_harian') return 'Tes harian Bab ' + u.bab;
  if (u.tipe === 'tes_pekanan') return 'Tes pekanan ' + u.pekan;
  if (u.tipe === 'kuis_latihan') return 'Kuis latihan ' + u.pekan;
  if (u.tipe === 'ujian') return 'Ujian akhir';
  return u.judul || u.id;
}
function gabungKata_(a) { return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1]; }

/** Pastikan pendaftaran daftar tunggu masuk angkatan berikutnya begitu angkatan itu dibuat. */
function tempatkanAntrean_(p) {
  if (p.angkatan_id || STATUS_TUTUP.indexOf(p.status) >= 0) return;
  var ak = angkatanTujuan_(p.kelas_id, Date.now());
  if (ak) kunciTulis_(function () { var b = baca_('Pendaftaran').filter(function (x) { return x.id === p.id; })[0]; if (b && !b.angkatan_id) ubah_('Pendaftaran', b, { angkatan_id: ak.id }); p.angkatan_id = ak.id; });
}

function periode_(p, ak, at) {
  if (!ak) return null;
  var mulai = tgl_(ak.tanggal_mulai);
  var normal = tgl_(ak.batas_normal) || geser_(tambahBulan_(mulai, at.masa_normal_bulan), -1);
  var tol = tgl_(ak.batas_toleransi) || geser_(tambahBulan_(geser_(normal, 1), at.masa_toleransi_bulan), -1);
  var khusus = tgl_(p.batas_khusus); if (khusus && khusus > tol) tol = khusus;
  return { mulai: mulai, mulaiMs: msTgl_(mulai, at.jam_rilis), normal: normal, normalMs: akhirHari_(normal), tol: tol, tolMs: akhirHari_(tol) };
}

function hitung_(p, opsi) {
  opsi = opsi || {};
  tempatkanAntrean_(p);
  var kini = Date.now();
  var k = baca_('Kelas').filter(function (x) { return x.id === p.kelas_id; })[0];
  if (!k) throw Galat('Data kelas tidak ditemukan.');
  var at = aturan_(k), ak = baca_('Angkatan').filter(function (a) { return a.id === p.angkatan_id; })[0] || null;
  var per = periode_(p, ak, at);
  var fase = !per ? 'antre' : kini < per.mulaiMs ? 'menunggu' : kini <= per.normalMs ? 'aktif' : kini <= per.tolMs ? 'toleransi' : 'tutup';
  var tutupStatus = STATUS_TUTUP.indexOf(p.status) >= 0;

  var prog = {}, coba = {};
  baca_('Progres').forEach(function (r) { if (r.pendaftaran_id === p.id) prog[r.unit_id] = r; });
  baca_('Percobaan').forEach(function (r) { if (r.pendaftaran_id === p.id) (coba[r.unit_id] = coba[r.unit_id] || []).push(r); });

  var units = unitKelas_(k.id), idx = {};
  units.forEach(function (u) { idx[u.tipe + '|' + (u.tipe === 'tes_pekanan' || u.tipe === 'kuis_latihan' ? u.pekan : u.bab)] = u; });
  var selesai = function (u) { return !u ? true : u.tipe === 'materi' ? !!(prog[u.id] && prog[u.id].selesai_pada) : !!(coba[u.id] && coba[u.id].length); };

  var hasil = units.map(function (u) {
    var rilisTgl = per ? tglHariKe_(per.mulai, Math.max(1, +u.hari_ke || 1), at.hari_aktif) : '';
    var rilisMs = per ? msTgl_(rilisTgl, at.jam_rilis) : 0;
    var kurang = [];
    if (u.tipe === 'materi' && +u.bab > 1) {
      var m0 = idx['materi|' + (+u.bab - 1)], t0 = idx['tes_harian|' + (+u.bab - 1)];
      if (m0 && !selesai(m0)) kurang.push('materi Bab ' + (+u.bab - 1));
      else if (t0 && !selesai(t0)) kurang.push('tes harian Bab ' + (+u.bab - 1));
    } else if (u.tipe === 'tes_harian') {
      var m1 = idx['materi|' + u.bab]; if (m1 && !selesai(m1)) kurang.push('materi Bab ' + u.bab);
    } else if (u.tipe === 'tes_pekanan') {
      var bl = units.filter(function (x) { return x.tipe === 'tes_harian' && +x.pekan === +u.pekan && !selesai(x); }).map(function (x) { return x.bab; });
      if (bl.length) kurang.push('tes harian Bab ' + gabungKata_(bl));
    } else if (u.tipe === 'ujian') {
      var pk = units.filter(function (x) { return x.tipe === 'tes_pekanan' && !selesai(x); }).map(function (x) { return x.pekan; });
      if (pk.length) kurang.push('tes pekanan ' + gabungKata_(pk));
    }
    var kunciWaktu = !per || kini < rilisMs, tes = TIPE_TES.indexOf(u.tipe) >= 0;
    var list = coba[u.id] || [], maks = tes ? (+at.kesempatan[u.tipe] || 0) : 0;
    var terbaik = list.length ? Math.max.apply(null, list.map(function (c) { return +c.nilai || 0; })) : null;
    var pesan = '', pesanProgres = kurang.length ? (u.tipe === 'tes_harian' ? 'Simak dulu ' : u.tipe === 'materi' && kurang[0].indexOf('materi') === 0 ? 'Selesaikan dulu ' : 'Kerjakan dulu ') + kurang.join('') + '.' : '';
    if (tutupStatus) pesan = 'Pendaftaran ini sudah ditutup.';
    else if (fase === 'antre') pesan = 'Menunggu angkatan berikutnya dibuka.';
    else if (fase === 'tutup') pesan = 'Masa angkatan sudah berakhir.';
    else {
      if (kunciWaktu) pesan = namaUnit_(u) + ' terbuka ' + labelTgl_(rilisTgl, true).replace(/ \d{4}$/, '') + ', ' + labelJam_(rilisMs) + '.';
      if (pesanProgres) pesan += (pesan ? ' ' : '') + pesanProgres;
    }
    var terbuka = !tutupStatus && (fase === 'aktif' || fase === 'toleransi') && !kunciWaktu && !kurang.length;
    return {
      u: u, id: u.id, tipe: u.tipe, nama: namaUnit_(u), judul: u.judul || '', bab: u.bab, pekan: u.pekan, wajib: wajib_(u),
      rilis: rilisMs, rilisTgl: rilisTgl, kunciWaktu: kunciWaktu, kunciProgres: kurang.length > 0, terbuka: terbuka, pesan: pesan, pesanProgres: pesanProgres,
      selesai: selesai(u), nilai: terbaik, dikerjakan: list.length, maks: maks, sisa: tes ? (maks ? Math.max(0, maks - list.length) : null) : null,
      posisi: prog[u.id] ? +prog[u.id].posisi_audio || 0 : 0, adaAudio: !!String(u.audio_url || '').trim()
    };
  });

  /* nilai akhir & status */
  var total = 0, bobotTotal = 0, rinci = {};
  Object.keys(at.bobot).forEach(function (tp) {
    var w = +at.bobot[tp] || 0, us = hasil.filter(function (x) { return x.tipe === tp && x.wajib; });
    if (!w || !us.length) return;
    var rata = us.reduce(function (s, x) { return s + (x.nilai || 0); }, 0) / us.length;
    rinci[tp] = Math.round(rata * 10) / 10; total += w * rata; bobotTotal += w;
  });
  var nilaiAkhir = bobotTotal ? Math.round(total / bobotTotal * 10) / 10 : 0;
  var tesWajib = hasil.filter(function (x) { return x.wajib && TIPE_TES.indexOf(x.tipe) >= 0; });
  var semua = tesWajib.length > 0 && tesWajib.every(function (x) { return x.dikerjakan > 0; });
  var habis = semua && tesWajib.every(function (x) { return x.maks && x.dikerjakan >= x.maks; });
  var status;
  if (tutupStatus) status = p.status;
  else if (semua && nilaiAkhir >= at.batas_lulus) status = 'lulus';
  else if (habis) status = 'tidak_lulus';
  else if (fase === 'tutup') status = semua ? 'tidak_lulus' : 'tidak_selesai';
  else status = fase === 'antre' ? 'menunggu' : fase;
  if (p.status === 'lulus' && !tutupStatus) status = 'lulus'; /* kelulusan tidak dicabut */

  var patch = {};
  if (status !== p.status) patch.status = status;
  if (String(nilaiAkhir) !== String(p.nilai_akhir)) patch.nilai_akhir = nilaiAkhir;
  if (status === 'lulus' && !p.tanggal_lulus) patch.tanggal_lulus = kini;
  if (Object.keys(patch).length && !opsi.tanpaSimpan) kunciTulis_(function () { var b = baca_('Pendaftaran').filter(function (x) { return x.id === p.id; })[0]; if (b) ubah_('Pendaftaran', b, patch); });
  Object.keys(patch).forEach(function (x) { p[x] = patch[x]; });

  return { p: p, kelas: k, aturan: at, angkatan: ak, periode: per, fase: fase, units: hasil, nilaiAkhir: nilaiAkhir, rinci: rinci, status: status, semuaTes: semua };
}

function pendaftaranSaya_(saya, pid) {
  var p = baca_('Pendaftaran').filter(function (x) { return x.id === pid; })[0];
  if (!p || p.akun_id !== saya.id) throw Galat('Data pendaftaran tidak ditemukan.');
  return p;
}
function unitDari_(st, unitId) {
  var x = st.units.filter(function (y) { return y.id === unitId; })[0];
  if (!x) throw Galat('Unit tidak ditemukan.');
  return x;
}
function wajibTerbuka_(x) { if (!x.terbuka) throw Galat(x.pesan || 'Unit ini belum terbuka.', 'KUNCI'); }

/** Ringkasan untuk tampilan (tanpa isi materi, tanpa soal). */
function ringkas_(st, saya) {
  var ak = st.angkatan, per = st.periode;
  var units = st.units.map(function (x) {
    return { id: x.id, tipe: x.tipe, nama: x.nama, judul: x.judul, bab: x.bab, pekan: x.pekan, wajib: x.wajib, rilis: x.rilis, terbuka: x.terbuka, kunciWaktu: x.kunciWaktu,
      kunciProgres: x.kunciProgres, pesan: x.pesan, pesanProgres: x.pesanProgres, fase: st.fase, selesai: x.selesai, nilai: x.nilai, dikerjakan: x.dikerjakan, maks: x.maks, sisa: x.sisa, adaAudio: x.adaAudio };
  });
  var materi = units.filter(function (x) { return x.tipe === 'materi'; });
  var berikut = units.filter(function (x) { return x.wajib && !x.selesai; })[0] || null;
  return {
    id: st.p.id, status: st.status, fase: st.fase, percobaanKe: +st.p.percobaan_ke || 1, nilaiAkhir: st.nilaiAkhir, rinci: st.rinci, semuaTes: st.semuaTes,
    kelas: { id: st.kelas.id, kode: st.kelas.kode, nama: st.kelas.nama },
    aturan: { batasLulus: st.aturan.batas_lulus, bobot: st.aturan.bobot, kesempatan: st.aturan.kesempatan, jamRilis: st.aturan.jam_rilis },
    angkatan: ak ? { id: ak.id, nama: ak.nama, grup: saya.jenis_kelamin === 'P' ? ak.link_grup_akhawat : ak.link_grup_ikhwan } : null,
    periode: per ? { mulai: per.mulai, mulaiMs: per.mulaiMs, mulaiLabel: labelTgl_(per.mulai, true), normal: per.normal, normalMs: per.normalMs, normalLabel: labelTgl_(per.normal, true),
      tol: per.tol, tolMs: per.tolMs, tolLabel: labelTgl_(per.tol, true) } : null,
    progres: { materi: materi.filter(function (x) { return x.selesai; }).length, totalMateri: materi.length },
    berikut: berikut ? berikut.id : null,
    units: units
  };
}

/* ================= aksi peserta ================= */
AKSI.bootstrap = function (d, saya) {
  var kini = Date.now(), ps = baca_('Pendaftaran').filter(function (p) { return p.akun_id === saya.id; });
  var daftar = ps.map(function (p) {
    var st = hitung_(p), ak = st.angkatan;
    return { id: p.id, kelasId: p.kelas_id, kelas: st.kelas.nama, angkatan: ak ? ak.nama : '', status: st.status, nilaiAkhir: st.nilaiAkhir, percobaanKe: +p.percobaan_ke || 1, tanggalDaftar: +p.tanggal_daftar || 0 };
  }).sort(function (a, b) { return b.tanggalDaftar - a.tanggalDaftar; });
  var ikut = daftar.filter(function (x) { return STATUS_IKUT.indexOf(x.status) >= 0; });
  var out = {
    aplikasi: NAMA_APP, versi: VERSI, saya: akunPublik_(saya), pendaftaran: daftar, sedangIkut: ikut.length > 0,
    kelas: kelasAktif_().map(function (k) { var ak = angkatanTujuan_(k.id, kini); return { id: k.id, nama: k.nama, deskripsi: k.deskripsi, buka: adaAngkatanBuka_(k.id), angkatan: ak ? { nama: ak.nama, label: labelTgl_(tgl_(ak.tanggal_mulai), true) } : null }; })
  };
  if (d.beranda) {
    var pilih = ikut[0] || daftar[0];
    out.beranda = pilih ? AKSI.beranda({ pid: pilih.id }, saya) : null;
  }
  return out;
};
AKSI.beranda = function (d, saya) { return ringkas_(hitung_(pendaftaranSaya_(saya, d.pid)), saya); };

AKSI.materiBuka = function (d, saya) {
  var st = hitung_(pendaftaranSaya_(saya, d.pid)), x = unitDari_(st, d.unitId);
  if (x.tipe !== 'materi') throw Galat('Unit ini bukan materi.');
  wajibTerbuka_(x);
  return { id: x.id, nama: x.nama, judul: x.judul, konten: String(x.u.konten || ''), adaAudio: x.adaAudio, posisi: x.posisi, selesai: x.selesai,
    berikut: (st.units.filter(function (y) { return y.tipe === 'tes_harian' && String(y.bab) === String(x.bab); })[0] || {}).id || null };
};
/** Audio diambil dari Google Drive lewat server, hanya untuk peserta yang kuncinya sudah terbuka. */
function idDrive_(s) {
  s = String(s || '').trim();
  var m = s.match(/\/d\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/) || s.match(/^drive:([\w-]{20,})$/) || s.match(/^([\w-]{25,})$/);
  return m ? m[1] : '';
}
AKSI.audioAmbil = function (d, saya) {
  var st = hitung_(pendaftaranSaya_(saya, d.pid), { tanpaSimpan: true }), x = unitDari_(st, d.unitId);
  wajibTerbuka_(x);
  var src = String(x.u.audio_url || '').trim(), id = idDrive_(src);
  if (!id) { if (/^https?:\/\//.test(src)) return { url: src }; throw Galat('Audio belum tersedia.'); }
  var c = cacheAmbil_('au_' + id);
  if (c) return c;
  var f = DriveApp.getFileById(id), b = f.getBlob();
  var out = { b64: Utilities.base64Encode(b.getBytes()), mime: b.getContentType() || 'audio/mpeg' };
  cacheTaruh_('au_' + id, out);
  return out;
};
AKSI.posisiSimpan = function (d, saya) {
  var p = pendaftaranSaya_(saya, d.pid), pos = Math.max(0, Math.round(+d.posisi || 0));
  return kunciTulis_(function () {
    var r = baca_('Progres').filter(function (x) { return x.pendaftaran_id === p.id && x.unit_id === d.unitId; })[0];
    if (r) { if (+r.posisi_audio !== pos) ubah_('Progres', r, { posisi_audio: pos }); }
    else tambah_('Progres', { pendaftaran_id: p.id, unit_id: d.unitId, selesai_pada: '', posisi_audio: pos });
    return true;
  });
};
AKSI.materiSelesai = function (d, saya) {
  var p = pendaftaranSaya_(saya, d.pid), st = hitung_(p), x = unitDari_(st, d.unitId);
  if (x.tipe !== 'materi') throw Galat('Unit ini bukan materi.');
  wajibTerbuka_(x);
  if (!x.selesai) kunciTulis_(function () {
    var r = baca_('Progres').filter(function (y) { return y.pendaftaran_id === p.id && y.unit_id === x.id; })[0];
    if (r) ubah_('Progres', r, { selesai_pada: Date.now() });
    else tambah_('Progres', { pendaftaran_id: p.id, unit_id: x.id, selesai_pada: Date.now(), posisi_audio: +d.posisi || 0 });
  });
  MEMO = {};
  return ringkas_(hitung_(baca_('Pendaftaran').filter(function (y) { return y.id === p.id; })[0]), saya);
};

/* ---------- soal ---------- */
var HURUF = 'ABCDEF';
function acak_(arr, benih) { /* urutan acak yang tetap untuk benih yang sama */
  var a = arr.slice(), s = 0; for (var i = 0; i < benih.length; i++) s = (s * 31 + benih.charCodeAt(i)) >>> 0;
  for (i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; var j = s % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function paket_(pid) {
  var no = 0;
  return baca_('Soal').filter(function (r) { return String(r.paket_soal_id).trim() === String(pid).trim() && String(r.Soal || '').trim(); }).map(function (r) {
    no++;
    var tipe = String(r.Tipe || 'PG').trim().toLowerCase(), id = pid + '#' + no, kunci = String(r.Kunci === undefined ? '' : r.Kunci).trim();
    var opsi = HURUF.split('').map(function (h) { return { id: h, teks: String(r[h] === undefined ? '' : r[h]).trim() }; }).filter(function (o) { return o.teks; });
    var s = { id: id, tipe: tipe, teks: String(r.Soal), poin: +r.Poin || 1, pembahasan: String(r.Pembahasan || '') };
    if (tipe === 'pg') { s.opsi = opsi; s.kunci = kunci.toUpperCase().slice(0, 1); }
    else if (tipe === 'pgb') { s.opsi = opsi; s.kunci = kunci.toUpperCase().split(/[,;\s]+/).filter(Boolean); }
    else if (tipe === 'bs') s.kunci = /^(b|benar|true)$/i.test(kunci) ? 'B' : 'S';
    else if (tipe === 'isian') s.kunci = kunci.split('|').map(function (x) { return x.trim(); }).filter(Boolean);
    else if (tipe === 'jodoh') {
      var kiri = [], kanan = [], kc = {};
      opsi.forEach(function (o, i) { var b = o.teks.split('='); if (b.length < 2) return; kiri.push({ id: 'L' + i, teks: b[0].trim() }); kanan.push({ id: 'R' + i, teks: b.slice(1).join('=').trim() }); kc['L' + i] = 'R' + i; });
      s.opsi = { kiri: kiri, kanan: acak_(kanan, id) }; s.kunci = kc;
    } else s.tipe = 'uraian';
    return s;
  });
}
function untukPeserta_(s) { return { id: s.id, tipe: s.tipe, teks: s.teks, poin: s.poin, opsi: s.opsi || null }; }
function normalIsian_(s) {
  return String(s === null || s === undefined ? '' : s).trim().toLowerCase()
    .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
    .replace(/[\s‌‍‎‏.,;:!?'"`’‘“”()\[\]{}\-_،؛؟]/g, '');
}
function nilaiSoal_(s, j) {
  if (s.tipe === 'uraian') return null;
  if (j === undefined || j === null || j === '' || (Array.isArray(j) && !j.length)) return 0;
  if (s.tipe === 'pg' || s.tipe === 'bs') return j === s.kunci ? 1 : 0;
  if (s.tipe === 'pgb') {
    var benar = s.kunci || [], pilih = Array.isArray(j) ? j : [];
    var tepat = pilih.filter(function (x) { return benar.indexOf(x) >= 0; }).length;
    return benar.length ? Math.max(0, (tepat - (pilih.length - tepat)) / benar.length) : 0;
  }
  if (s.tipe === 'isian') { var n = normalIsian_(j); return n && s.kunci.some(function (k) { return normalIsian_(k) === n; }) ? 1 : 0; }
  if (s.tipe === 'jodoh') {
    var ks = Object.keys(s.kunci || {}); if (!ks.length || typeof j !== 'object') return 0;
    return ks.filter(function (k) { return j[k] === s.kunci[k]; }).length / ks.length;
  }
  return 0;
}
function tesUnit_(d, saya) {
  var p = pendaftaranSaya_(saya, d.pid), st = hitung_(p), x = unitDari_(st, d.unitId);
  if (TIPE_TES.indexOf(x.tipe) < 0) throw Galat('Unit ini bukan tes.');
  wajibTerbuka_(x);
  if (x.maks && x.dikerjakan >= x.maks) throw Galat('Kesempatan mengerjakan ' + x.nama + ' sudah habis.', 'HABIS');
  var soal = paket_(x.u.paket_soal_id || x.id);
  if (!soal.length) throw Galat('Soal ' + x.nama + ' belum disiapkan. Mohon tunggu, insyaallah segera.');
  return { p: p, st: st, x: x, soal: soal };
}
AKSI.tesMulai = function (d, saya) {
  var t = tesUnit_(d, saya), x = t.x;
  return { id: x.id, nama: x.nama, judul: x.judul, ke: x.dikerjakan + 1, maks: x.maks, terbaik: x.nilai, soal: t.soal.map(untukPeserta_) };
};
AKSI.tesKirim = function (d, saya) {
  var jw = d.jawaban && typeof d.jawaban === 'object' ? d.jawaban : {};
  if (JSON.stringify(jw).length > 60000) throw Galat('Jawaban terlalu panjang.');
  return kunciTulis_(function () {
    var t = tesUnit_(d, saya), x = t.x, skor = 0, maks = 0, benar = 0, dinilai = 0;
    t.soal.forEach(function (s) {
      var f = nilaiSoal_(s, jw[s.id]);
      if (f === null) return;
      dinilai++; maks += s.poin; skor += f * s.poin; if (f >= 1) benar++;
    });
    var nilai = maks ? Math.round(skor / maks * 1000) / 10 : 0;
    var simpan = {}; t.soal.forEach(function (s) { if (jw[s.id] !== undefined) simpan[s.id] = jw[s.id]; });
    tambah_('Percobaan', { id: idBaru_('C'), pendaftaran_id: t.p.id, unit_id: x.id, ke: x.dikerjakan + 1, nilai: nilai, jawaban_json: JSON.stringify(simpan), dikirim_pada: Date.now() });
    MEMO = {};
    var st = hitung_(baca_('Pendaftaran').filter(function (y) { return y.id === t.p.id; })[0]), x2 = unitDari_(st, x.id);
    return { nilai: nilai, benar: benar, jumlah: dinilai, terbaik: x2.nilai, ke: x2.dikerjakan, sisa: x2.sisa, maks: x2.maks, status: st.status, nilaiAkhir: st.nilaiAkhir, beranda: ringkas_(st, saya) };
  });
};

AKSI.riwayat = function (d, saya) {
  return baca_('Pendaftaran').filter(function (p) { return p.akun_id === saya.id; }).map(function (p) {
    var st = hitung_(p), per = st.periode;
    return { id: p.id, kelas: st.kelas.nama, kode: st.kelas.kode, angkatan: st.angkatan ? st.angkatan.nama : 'Daftar tunggu', percobaanKe: +p.percobaan_ke || 1, status: st.status,
      nilaiAkhir: st.nilaiAkhir, rinci: st.rinci, mulai: per ? per.mulai : '', tanggalDaftar: +p.tanggal_daftar || 0, tanggalLulus: +p.tanggal_lulus || 0, noSertifikat: p.no_sertifikat || '' };
  }).sort(function (a, b) { return b.tanggalDaftar - a.tanggalDaftar; });
};

/* ================= admin (ringkas; dashboard lengkap di Fase 2) ================= */
AKSI.adminRingkas = function (d, saya) {
  if (!isAdmin_(saya)) throw Galat('Khusus admin.');
  var akun = {}; baca_('Akun').forEach(function (a) { akun[a.id] = a; });
  var ps = baca_('Pendaftaran');
  return {
    urlSheet: ss_().getUrl(),
    angkatan: baca_('Angkatan').map(function (ak) {
      var k = baca_('Kelas').filter(function (x) { return x.id === ak.kelas_id; })[0] || {}, at = aturan_(k), n = {};
      var anggota = ps.filter(function (p) { return p.angkatan_id === ak.id; });
      anggota.forEach(function (p) { n[p.status || 'menunggu'] = (n[p.status || 'menunggu'] || 0) + 1; });
      return { id: ak.id, nama: ak.nama, kelas: k.nama || ak.kelas_id, mulai: tgl_(ak.tanggal_mulai), mulaiLabel: tgl_(ak.tanggal_mulai) ? labelTgl_(tgl_(ak.tanggal_mulai), true) : 'belum diisi',
        status: ak.status, jumlah: anggota.length, perStatus: n, jamRilis: at.jam_rilis };
    }),
    antre: ps.filter(function (p) { return !p.angkatan_id && STATUS_TUTUP.indexOf(p.status) < 0; }).length,
    akun: Object.keys(akun).length
  };
};

/* ================= menu Sheet ================= */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('KHOBAR')
    .addItem('Siapkan Sheet (sekali)', 'siapkanSheet')
    .addItem('Terapkan perubahan sekarang', 'bersihkanCacheMenu')
    .addItem('Atur ulang password peserta…', 'resetPasswordMenu')
    .addToUi();
}
function bersihkanCacheMenu() { bersihkanCache(); SpreadsheetApp.getActive().toast('Perubahan di Sheet sudah berlaku di aplikasi.', 'KHOBAR'); }
function resetPasswordMenu() {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt('Atur ulang password', 'Nomor WA peserta:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var wa = normalWa_(r.getResponseText()), a = baca_('Akun').filter(function (x) { return normalWa_(x.no_wa) === wa; })[0];
  if (!a) return ui.alert('Nomor ' + wa + ' tidak ditemukan.');
  var pw = String(Math.floor(100000 + Math.random() * 900000));
  ubah_('Akun', a, { sandi_hash: buatHash_(pw) });
  ui.alert('Password baru untuk ' + a.nama + ': ' + pw + '\n\nKirimkan ke peserta lewat WA. Peserta bisa menggantinya di menu Profil.');
}

/** Buat tab yang belum ada, lalu isi kelas Pengantar Ilmu Sharaf bila tab Kelas masih kosong. */
function siapkanSheet() {
  var ss = ss_();
  ss.setSpreadsheetTimeZone(ZONA);
  Object.keys(TABEL).forEach(function (nama) {
    var s = ss.getSheetByName(nama);
    if (!s) s = ss.insertSheet(nama);
    if (s.getLastRow() === 0) {
      s.getRange(1, 1, 1, TABEL[nama].length).setValues([TABEL[nama]]).setFontWeight('bold');
      s.setFrozenRows(1);
    }
  });
  var akun = ss.getSheetByName('Akun'); akun.getRange('E:E').setNumberFormat('@');
  ss.getSheetByName('Soal').getRange('A:M').setNumberFormat('@');
  ['Unit', 'Kelas'].forEach(function (n) { ss.getSheetByName(n).getRange('A:L').setNumberFormat('@'); });
  var ak = ss.getSheetByName('Angkatan'); ak.getRange('D:F').setNumberFormat('yyyy-mm-dd');
  ['Sesi', 'Pendaftaran', 'Progres', 'Percobaan'].forEach(function (n) { ss.getSheetByName(n).hideSheet(); });
  var awal = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
  if (awal && awal.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(awal);
  MEMO = {};
  if (!baca_('Kelas').length) isiPengantarSharaf_();
  bersihkanCache();
  try { SpreadsheetApp.getActive().toast('Sheet siap. Isi tanggal_mulai di tab Angkatan, lalu ubah status menjadi "buka".', 'KHOBAR', 10); } catch (e) {}
}
function isiPengantarSharaf_() {
  var aturan = JSON.parse(JSON.stringify(ATURAN_BAWAAN));
  tambah_('Kelas', { id: 'PIS', kode: 'PIS', nama: 'Pengantar Ilmu Sharaf', deskripsi: '20 bab, satu bab per hari (Senin–Jumat), tes pekanan setiap Sabtu. Gratis.', aturan_json: JSON.stringify(aturan), aktif: 'Y' });
  var baris = [], urut = 0, n2 = function (n) { return ('0' + n).slice(-2); };
  for (var pk = 1; pk <= 4; pk++) {
    for (var h = 1; h <= 5; h++) {
      var bab = (pk - 1) * 5 + h, hk = (pk - 1) * 6 + h;
      baris.push(['PIS-M' + n2(bab), 'PIS', ++urut, 'materi', hk, pk, bab, 'Bab ' + bab, '', '', '', 'Y']);
      baris.push(['PIS-TH' + n2(bab), 'PIS', ++urut, 'tes_harian', hk, pk, bab, 'Tes harian Bab ' + bab, '', '', 'PIS-TH' + n2(bab), 'Y']);
    }
    baris.push(['PIS-KL' + pk, 'PIS', ++urut, 'kuis_latihan', pk * 6, pk, '', 'Kuis latihan ' + pk, '', '', 'PIS-KL' + pk, 'N']);
    baris.push(['PIS-TP' + pk, 'PIS', ++urut, 'tes_pekanan', pk * 6, pk, '', "Tes pekanan " + pk + " (muraja'ah Bab " + ((pk - 1) * 5 + 1) + '–' + pk * 5 + ')', '', '', 'PIS-TP' + pk, 'Y']);
  }
  baris.push(['PIS-UA', 'PIS', ++urut, 'ujian', 25, 5, '', 'Ujian akhir', '', '', 'PIS-UA', 'Y']);
  var s = lembar_('Unit'); s.getRange(2, 1, baris.length, baris[0].length).setValues(baris);
  tambah_('Angkatan', { id: 'PIS-A01', kelas_id: 'PIS', nama: 'Angkatan 1', tanggal_mulai: '', batas_normal: '', batas_toleransi: '', link_grup_ikhwan: '', link_grup_akhawat: '', status: 'draf' });
  MEMO = {};
}
