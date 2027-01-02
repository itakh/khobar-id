/**
 * KHOBAR Kelas Online · server (Google Apps Script + Google Sheet)
 *
 * Tampilan ada di GitHub Pages dan memanggil web app ini lewat fetch (POST teks biasa).
 * Semua aturan waktu memakai jam server, zona Asia/Jakarta (WIB). Kunci jawaban tidak pernah dikirim ke browser.
 *
 * Fase 1: akun, pendaftaran, beranda, materi dengan dua kunci, tes harian/pekanan/ujian akhir, status otomatis.
 */

var VERSI = '1.63.0';
var NAMA_APP = 'KHOBAR Kelas Online';
var ZONA = 'Asia/Jakarta';
var JAM_WIB = 7 * 3600e3;
var UMUR_SESI = 60 * 864e5; /* 60 hari */
var FITUR_KUIS = true;       /* kuis latihan: opsional, tidak dinilai, boleh diulang */

var TABEL = {
  Akun: ['id', 'nama', 'nama_sertifikat', 'jenis_kelamin', 'no_wa', 'kota', 'email', 'pengalaman_belajar', 'peran', 'sandi_hash', 'dibuat_pada', 'terakhir_masuk', 'nama_arab', 'tahan_json', 'wa_tidak_aktif'],
  Kelas: ['id', 'kode', 'nama', 'deskripsi', 'aturan_json', 'aktif', 'biaya', 'landing_json'],
  Unit: ['id', 'kelas_id', 'urutan', 'tipe', 'hari_ke', 'pekan', 'bab', 'judul', 'audio_url', 'konten', 'paket_soal_id', 'wajib'],
  Soal: ['paket_soal_id', 'Tipe', 'Bab', 'Soal', 'A', 'B', 'C', 'D', 'E', 'F', 'Kunci', 'Pembahasan', 'Poin'],
  Angkatan: ['id', 'kelas_id', 'nama', 'tanggal_mulai', 'batas_normal', 'batas_toleransi', 'link_grup_ikhwan', 'link_grup_akhawat', 'status', 'kuota', 'kode_hadir', 'kuota_jk', 'kuota_l', 'kuota_p', 'daftar_buka', 'daftar_tutup'],
  Pendaftaran: ['id', 'akun_id', 'angkatan_id', 'kelas_id', 'percobaan_ke', 'status', 'nilai_akhir', 'tanggal_daftar', 'tanggal_lulus', 'no_sertifikat', 'batas_khusus', 'bayar_status', 'bayar_catatan', 'uji', 'grup_pada', 'keluar_pada', 'keluar_grup', 'keluar_alasan', 'wa_grup', 'plus_status', 'plus_pada', 'plus_harga', 'plus_catatan'],
  Progres: ['pendaftaran_id', 'unit_id', 'selesai_pada', 'posisi_audio'],
  Percobaan: ['id', 'pendaftaran_id', 'unit_id', 'ke', 'nilai', 'jawaban_json', 'dikirim_pada', 'mulai_pada', 'durasi'],
  KuisSkor: ['id', 'pendaftaran_id', 'unit_id', 'skor', 'benar', 'jumlah', 'dimainkan_pada'],
  Sesi: ['token', 'akun_id', 'dibuat_pada', 'terakhir_pakai'],
  Pengaturan: ['kunci', 'nilai'],
  Ulasan: ['id', 'pendaftaran_id', 'akun_id', 'kelas_id', 'rating', 'testimoni', 'saran', 'izin_tampil', 'tampil', 'dibuat_pada', 'nama_tampil', 'diubah_pada', 'ditinjau_pada'],
  Donasi: ['id', 'akun_id', 'pendaftaran_id', 'nominal', 'catatan', 'dibuat_pada'],
  Berkas: ['kunci', 'urut', 'data'],
  PesanGrup: ['kelas_id', 'kunci', 'teks'],
  PesanKirim: ['angkatan_id', 'kunci', 'jk', 'waktu'],
  Log: ['waktu', 'id_akun', 'angkatan', 'unit', 'langkah', 'status', 'pesan', 'perangkat', 'versi_tampilan'],
  Kendala: ['waktu', 'id_akun', 'angkatan', 'pilihan', 'isian', 'perangkat'],
  PesananBuku: ['id', 'no', 'waktu', 'nama', 'no_wa', 'alamat', 'jumlah', 'harga', 'ongkir', 'packing', 'total', 'cara_bayar', 'catatan', 'status', 'invoice_pada', 'lunas_pada', 'dikirim_pada', 'selesai_pada', 'catatan_admin', 'kirim', 'dibayar', 'produk', 'harga_ebook', 'setuju_pada', 'ebook_mulai', 'ebook_unduh', 'ebook_unduh_pada', 'gelombang', 'resi', 'resi_pada', 'resi_kabar'],
  Notif: ['token', 'akun_id', 'perangkat', 'dibuat_pada', 'terakhir', 'aktif']
};
/* Tabel yang jarang berubah: disimpan sementara di cache (dibersihkan otomatis saat Sheet diedit). */
var TABEL_TETAP = ['Kelas', 'Unit', 'Soal', 'Angkatan', 'Pengaturan'];

var ATURAN_BAWAAN = {
  hari_aktif: [1, 2, 3, 4, 5, 6],   /* 0 = Ahad … 6 = Sabtu. hari_ke dihitung hanya pada hari-hari ini. */
  jam_rilis: '08:00',
  masa_normal_bulan: 1,
  masa_toleransi_bulan: 1,
  batas_lulus: 60,
  saat_penuh: 'antre',               /* 'antre' = pendaftar masuk daftar tunggu; 'tutup' = pendaftaran ditutup bila tidak ada angkatan yang menerima */
  bobot: { tes_harian: 20, tes_pekanan: 30, ujian: 50 },
  kesempatan: { tes_harian: 2, tes_pekanan: 2, ujian: 2, kuis_latihan: 0 }, /* 0 = tanpa batas */
  durasi: { tes_harian: 15, tes_pekanan: 30, ujian: 60 },  /* menit per pengerjaan; 0 = tanpa batas */
  detik_kuis: 20                                           /* batas waktu per soal kuis latihan */
};
var TENGGANG_MS = 5 * 60e3; /* jawaban yang terlambat terkirim (sinyal putus) masih diterima 5 menit setelah waktu habis */
var TIPE_TES = ['tes_harian', 'tes_pekanan', 'ujian', 'kuis_latihan'];
var STATUS_TUTUP = ['dipindah', 'batal'];
/** Kuota bawaan per angkatan bila kolom kuota kosong. 0 = tanpa batas. */
var KUOTA_BAWAAN = 50;
var STATUS_IKUT = ['menunggu', 'aktif', 'toleransi'];

/* ================= pintu masuk ================= */
function doGet() {
  return json_({ ok: true, data: { aplikasi: NAMA_APP, versi: VERSI }, kini: Date.now() });
}
function doPost(e) {
  var r, m = {};
  mulaiPermintaan_();
  try {
    m = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    try { perbaikiNoWa_(false); } catch (x) { console.error('perbaikiNoWa_', x); }
    r = { ok: true, data: jalankan_(String(m.aksi || ''), m.data || {}, m.token || '') };
  } catch (err) {
    r = err && err.galat ? { ok: false, error: err.message, kode: err.kode || '' } : { ok: false, error: 'Terjadi kesalahan di server. Coba lagi sebentar lagi.', kode: 'SERVER', detail: String(err && err.message || err) };
    if (!(err && err.galat)) console.error(err && err.stack || err);
  }
  /* Log berkelompok yang ikut menumpang permintaan biasa (tidak menggagalkan permintaan utama bila server sibuk). */
  if (m && Array.isArray(m._log) && m._log.length && String(m.aksi || '') !== 'logKirim') {
    try { if (simpanLogBatch_(m._log, m.token || '', false)) r._logOk = true; } catch (x) {}
  }
  r.kini = Date.now();
  return json_(r);
}
/* Nomor WA yang telanjur tersimpan sebagai tanggal/angka dikembalikan menjadi teks.
   PENTING: nilai dibaca DULU, baru format kolom diubah ke teks. Kalau format diubah lebih dulu, sel tanggal terbaca
   sebagai nomor seri hari (mis. 98268) dan nomor aslinya hilang. (Itulah kesalahan v1.20.0.) */
function nilaiNoWa_(x) {
  if (Object.prototype.toString.call(x) === '[object Date]') return isNaN(x) ? '' : String(x.getTime());
  if (typeof x === 'number') return String(Math.round(x));
  return String(x || '').replace(/\D/g, '');
}
function perbaikiNoWa_(paksa) {
  var props = PropertiesService.getScriptProperties();
  if (!paksa && props.getProperty('perbaikan_no_wa_2')) return null;
  return kunciTulis_(function () {
    var s = lembar_('Akun'), k = kepala_('Akun'), i = k.indexOf('no_wa'), n = s.getLastRow() - 1;
    var hasil = { diubah: 0, cek: [] };
    if (i >= 0 && n > 0) {
      var r = s.getRange(2, i + 1, n, 1), v = r.getValues(), nama = s.getRange(2, k.indexOf('nama') + 1, n, 1).getValues();
      var baru = v.map(function (b, j) {
        var x = b[0], tgl = Object.prototype.toString.call(x) === '[object Date]';
        if (typeof x === 'string' && !/^62\d{8,13}$/.test(x) && x) hasil.cek.push(nama[j][0] + ' (' + x + ')');
        if (!tgl && typeof x !== 'number') return [x];
        var t = nilaiNoWa_(x); hasil.diubah++;
        if (!/^62\d{8,13}$/.test(t) || (tgl && /000$/.test(t))) hasil.cek.push(nama[j][0] + ' (' + t + ')');
        return [t];
      });
      s.getRange(2, i + 1, Math.max(1, s.getMaxRows() - 1), 1).setNumberFormat('@');
      r.setValues(baru); kotor_('Akun');
    } else if (i >= 0) s.getRange(2, i + 1, Math.max(1, s.getMaxRows() - 1), 1).setNumberFormat('@'); /* Sheet masih kosong: siapkan formatnya saja */
    props.setProperty('perbaikan_no_wa_2', JSON.stringify({ waktu: Date.now(), diubah: hasil.diubah, cek: hasil.cek }));
    delete MEMO.Akun;
    return hasil;
  });
}
/** Pulihkan nomor WA dari salinan Sheet versi lama (File → Histori versi → Buat salinan), dicocokkan per id akun.
    Hanya mengganti nomor yang sekarang tidak wajar (bukan 62…), jadi nomor yang sudah benar/baru diubah admin tidak tersentuh. */
function pulihkanNoWaDari_(alamat) {
  var id = (String(alamat).match(/[-\w]{25,}/) || [])[0];
  if (!id) throw Galat('Alamat salinan Sheet tidak dikenali.');
  var lama = SpreadsheetApp.openById(id).getSheetByName('Akun');
  if (!lama) throw Galat('Tab "Akun" tidak ada di salinan itu.');
  var lv = lama.getDataRange().getValues(), lk = lv[0].map(function (x) { return String(x).trim(); }), li = lk.indexOf('id'), lw = lk.indexOf('no_wa'), peta = {};
  lv.slice(1).forEach(function (r) { var t = nilaiNoWa_(r[lw]); if (/^62\d{8,13}$/.test(t)) peta[r[li]] = t; });
  return kunciTulis_(function () {
    var s = lembar_('Akun'), k = kepala_('Akun'), iw = k.indexOf('no_wa'), ii = k.indexOf('id'), inm = k.indexOf('nama'), n = s.getLastRow() - 1, hasil = { dipulihkan: 0, gagal: [] };
    if (n > 0) {
      var data = s.getRange(2, 1, n, k.length).getValues();
      var baru = data.map(function (r) {
        var kini = nilaiNoWa_(r[iw]);
        if (/^62\d{8,13}$/.test(kini) && Object.prototype.toString.call(r[iw]) !== '[object Date]') return [kini];
        if (Object.prototype.toString.call(r[iw]) === '[object Date]' && /^62\d{8,13}$/.test(kini)) { hasil.dipulihkan++; return [kini]; }
        if (peta[r[ii]]) { hasil.dipulihkan++; return [peta[r[ii]]]; }
        hasil.gagal.push(r[inm] + ' (' + (r[iw] === '' ? 'kosong' : String(r[iw])) + ')'); return [String(r[iw])];
      });
      s.getRange(2, iw + 1, Math.max(1, s.getMaxRows() - 1), 1).setNumberFormat('@');
      s.getRange(2, iw + 1, n, 1).setValues(baru); kotor_('Akun');
    }
    delete MEMO.Akun;
    return hasil;
  });
}
function perbaikiNoWaMenu() {
  var h = perbaikiNoWa_(true);
  SpreadsheetApp.getUi().alert('Nomor WA diperiksa', h.diubah + ' nomor dikembalikan ke format teks.' + (h.cek.length ? '\n\nTidak wajar (pulihkan lewat menu "Pulihkan nomor WA dari salinan versi lama"):\n' + h.cek.join('\n') : '\n\nSemua nomor tampak wajar.'), SpreadsheetApp.getUi().ButtonSet.OK);
}
function pulihkanNoWaMenu() {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt('Pulihkan nomor WA', 'Tempel alamat (URL) salinan Sheet versi lama.\nCara membuatnya: File → Histori versi → Lihat histori versi → pilih versi sebelum nomor rusak → ⋮ → Buat salinan.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var h = pulihkanNoWaDari_(r.getResponseText());
  ui.alert('Selesai', h.dipulihkan + ' nomor dipulihkan.' + (h.gagal.length ? '\n\nBelum bisa dipulihkan (perbaiki lewat aplikasi → Peserta → Ubah data):\n' + h.gagal.join('\n') : '\n\nSemua nomor sudah wajar.'), ui.ButtonSet.OK);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function Galat(pesan, kode) { var e = new Error(pesan); e.galat = true; e.kode = kode || ''; return e; }

var PUBLIK = { status: 1, setup: 1, daftar: 1, login: 1, sertifikatCek: 1, landing: 1, logKirim: 1, rekening: 1, bukuInfo: 1, bukuPesan: 1, ebookMulai: 1, ebookBagian: 1 };
var AKSI = {};
function jalankan_(aksi, d, token) {
  var f = AKSI[aksi];
  if (!f) throw Galat('Perintah tidak dikenal: ' + aksi);
  if (PUBLIK[aksi]) return f(d, null, token);
  var saya = akunDariToken_(token);
  if (!saya) throw Galat('Sesi berakhir. Silakan masuk lagi.', 'SESI');
  tandaiOnline_(saya);
  return f(d, saya, token);
}

/* ================= peserta online =================
   "Online" = mengirim permintaan ke server dalam 5 menit terakhir. Dicatat di CacheService
   (bukan Sheet, supaya tidak menambah beban): kunci on_<akunId> berisi waktu terakhir.
   Ringkasan dihitung paling sering sekali per 30 detik. */
var ONLINE_MS = 5 * 60e3, ONLINE_SEDANG = 50, ONLINE_RAMAI = 100;
function tandaiOnline_(saya) {
  if (isAdmin_(saya)) return;
  try { CacheService.getScriptCache().put('on_' + saya.id, String(Date.now()), ONLINE_MS / 1000); } catch (e) {}
}
function dataOnline_() {
  var c = CacheService.getScriptCache(), s = c.get('online_ringkas');
  if (s) { try { return JSON.parse(s); } catch (e) {} }
  var akun = baca_('Akun').filter(function (a) { return !isAdmin_(a); }), got = {}, kini = Date.now();
  for (var i = 0; i < akun.length; i += 400) {
    var g = c.getAll(akun.slice(i, i + 400).map(function (a) { return 'on_' + a.id; }));
    Object.keys(g).forEach(function (k) { got[k] = g[k]; });
  }
  var list = akun.filter(function (a) { var t = +got['on_' + a.id]; return t && kini - t <= ONLINE_MS; })
    .map(function (a) { return { nama: a.nama || '-', jk: jkBaku_(a.jenis_kelamin), kota: a.kota || '', waktu: +got['on_' + a.id] }; })
    .sort(function (x, y) { return y.waktu - x.waktu; });
  var r = { n: list.length, list: list, pada: kini };
  try { c.put('online_ringkas', JSON.stringify(r), 30); } catch (e) {}
  return r;
}
AKSI.online = function (d, saya) {
  var r = dataOnline_(), o = { n: r.n, tingkat: r.n >= ONLINE_RAMAI ? 'ramai' : r.n >= ONLINE_SEDANG ? 'sedang' : 'sepi', pada: r.pada };
  if (isAdmin_(saya)) o.list = r.list;
  return o;
};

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
/* Alat bantu per permintaan: Sheet, tab, dan kepala kolom cukup dicari sekali. */
var SS = null, LEMBAR = {}, KEPALA = {};
function mulaiPermintaan_() { SS = null; LEMBAR = {}; KEPALA = {}; KOLOM_DICEK = {}; lupakanVersi_(); }
function ss_() {
  if (SS) return SS;
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return (SS = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet());
}
var KOLOM_DICEK = {};
/** Ambil tab. Tab atau kolom baru dari pembaruan aplikasi ditambahkan otomatis (tanpa perlu menjalankan Siapkan Sheet lagi). */
function lembar_(nama) {
  if (LEMBAR[nama] && (KOLOM_DICEK[nama] || !TABEL[nama])) return LEMBAR[nama];
  var ss = ss_(), s = LEMBAR[nama] || ss.getSheetByName(nama);
  if (!s && TABEL[nama] && nama !== 'Kelas' && ss.getSheetByName('Kelas')) {
    s = ss.insertSheet(nama); s.getRange(1, 1, 1, TABEL[nama].length).setValues([TABEL[nama]]).setFontWeight('bold'); s.setFrozenRows(1);
    if (nama === 'Pengaturan') s.getRange('A:B').setNumberFormat('@');
  }
  if (!s) throw Galat('Tab "' + nama + '" belum ada. Jalankan menu KHOBAR → Siapkan Sheet.', 'SETUP');
  if (TABEL[nama] && !KOLOM_DICEK[nama]) {
    KOLOM_DICEK[nama] = true;
    var lc = Math.max(1, s.getLastColumn()), ada = s.getRange(1, 1, 1, lc).getValues()[0].map(function (x) { return String(x).trim(); });
    var kurang = TABEL[nama].filter(function (k) { return ada.indexOf(k) < 0; });
    if (kurang.length && ada.join('')) { s.getRange(1, lc + 1, 1, kurang.length).setValues([kurang]).setFontWeight('bold'); ada = ada.concat(kurang); kotor_(nama); }
    KEPALA[nama] = ada;
  }
  return (LEMBAR[nama] = s);
}
function sel_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v) ? '' : v.getTime();
  return v;
}
/** Baca satu tab menjadi daftar objek. _r = nomor baris di Sheet.
    Tabel tetap dan tabel gesit diambil dari salinan sementara (cache) bila masih sah, sehingga Sheet tidak dibaca ulang tiap ketukan.
    Di dalam kunciTulis_, tabel gesit SELALU dibaca langsung dari Sheet: nomor baris dan isinya pasti yang terbaru sebelum menulis. */
function baca_(nama, segar) {
  if (MEMO[nama] && !segar) return MEMO[nama];
  var gesit = !!TABEL_GESIT[nama], simpan = !segar && (gesit ? KEDALAMAN_KUNCI === 0 || !!BACA_SAJA[nama] : TABEL_TETAP.indexOf(nama) >= 0), kunci = '';
  if (simpan) {
    kunci = kunciTabel_(nama); /* versi dicatat SEBELUM Sheet dibaca */
    var c = ambilTabel_(nama); if (c) { if (gesit) DARI_CACHE[nama] = true; return (MEMO[nama] = c); }
  }
  var out = bacaSheet_(nama);
  if (simpan) taruhTabel_(nama, kunci, out);
  delete DARI_CACHE[nama];
  return (MEMO[nama] = out);
}
function bacaSheet_(nama) {
  var s = LEMBAR[nama] || ss_().getSheetByName(nama); if (!s) s = lembar_(nama);
  var v = s.getDataRange().getValues(), kepala = v[0].map(function (x) { return String(x).trim(); }), out = [];
  if (TABEL[nama] && TABEL[nama].some(function (k) { return kepala.indexOf(k) < 0; })) { /* ada kolom baru dari pembaruan aplikasi */
    s = lembar_(nama); v = s.getDataRange().getValues(); kepala = v[0].map(function (x) { return String(x).trim(); });
  } else KOLOM_DICEK[nama] = true;
  LEMBAR[nama] = s; KEPALA[nama] = kepala;
  for (var i = 1; i < v.length; i++) {
    var o = { _r: i + 1 }, isi = false;
    for (var k = 0; k < kepala.length; k++) if (kepala[k]) { o[kepala[k]] = sel_(v[i][k]); if (v[i][k] !== '' && v[i][k] !== null) isi = true; }
    if (isi) out.push(o);
  }
  return out;
}

/* ---------- salinan sementara tabel ----------
   TABEL_GESIT = tabel yang sering berubah tetapi lebih sering lagi dibaca. Tiap tabel punya nomor versi di cache; setiap penulisan
   lewat tambah_/ubah_/hapusBaris_ mengganti versinya (kotor_), jadi salinan lama langsung tidak terpakai.
   Isi daftar = kolom besar yang tidak ikut disalin (dibaca langsung lewat percobaanLengkap_).
   Bila baris dihapus manual di Sheet: menu KHOBAR → Terapkan perubahan sekarang (atau tunggu ≤ 6 menit). */
var TABEL_GESIT = { Akun: [], Pendaftaran: [], Progres: [], Percobaan: ['jawaban_json'], Ulasan: [] };
/* Tabel yang di dalam kunci ini hanya dibaca, tidak pernah ditulis, jadi boleh dari salinan. Aman: penulis lain mengganti versi sebelum
   melepas kunci, dan versi dibaca ulang begitu kunci didapat. Hanya dipakai kunciTes_ (tes menulis Percobaan & Pendaftaran saja). */
var BACA_SAJA = {};
function kunciTes_(fn) {
  return kunciTulis_(function () { BACA_SAJA = { Progres: 1, Ulasan: 1 }; try { return fn(); } finally { BACA_SAJA = {}; } });
}
var VER = null, KEPING = null, DARI_CACHE = {}, KOTOR = {};
var UMUR_GESIT = 360, KEPING_MAKS = 20;
function lupakanVersi_() { VER = null; KEPING = null; DARI_CACHE = {}; }
function kunciTabel_(nama) {
  if (!VER) {
    var c = CacheService.getScriptCache(), g = Object.keys(TABEL_GESIT), ks = ['versi'].concat(g.map(function (n) { return 'vt_' + n; })), baru = {};
    VER = c.getAll(ks) || {};
    ks.forEach(function (k) { if (!VER[k]) VER[k] = baru[k] = Utilities.getUuid().slice(0, 8); });
    if (Object.keys(baru).length) c.putAll(baru, 21600);
  }
  return 'tc_' + nama + '_' + VER.versi + '_' + (VER['vt_' + nama] || '');
}
/** Keping pertama semua tabel (kecuali Soal) diambil sekaligus: satu panggilan cache untuk satu permintaan. */
function ambilTabel_(nama) {
  try {
    var c = CacheService.getScriptCache(), k = kunciTabel_(nama);
    if (!KEPING) KEPING = c.getAll(TABEL_TETAP.concat(Object.keys(TABEL_GESIT)).filter(function (n) { return n !== 'Soal'; }).map(kunciTabel_)) || {};
    var t = KEPING[k] || (nama === 'Soal' ? c.get(k) : null); if (!t) return null;
    var i = t.indexOf('|'), n = +t.slice(0, i); t = t.slice(i + 1);
    if (n > 1) {
      var ks = []; for (i = 1; i < n; i++) ks.push(k + '_' + i);
      var m = c.getAll(ks); for (i = 0; i < ks.length; i++) { if (m[ks[i]] === undefined) return null; t += m[ks[i]]; }
    }
    var d = JSON.parse(t);
    return d.b.map(function (r) { var o = {}; for (var j = 0; j < d.k.length; j++) o[d.k[j]] = r[j]; return o; });
  } catch (e) { return null; }
}
function taruhTabel_(nama, kunci, baris) {
  try {
    var buang = TABEL_GESIT[nama] || [], kol = ['_r'].concat((KEPALA[nama] || []).filter(function (x) { return x && buang.indexOf(x) < 0; }));
    var t = JSON.stringify({ k: kol, b: baris.map(function (o) { return kol.map(function (x) { return o[x]; }); }) });
    /* batas CacheService 100 KB dihitung dalam byte; huruf Arab 2 byte, jadi teks non-ASCII ditulis sebagai \uXXXX */
    t = t.replace(/[\u0080-\uffff]/g, function (h) { return '\\u' + ('000' + h.charCodeAt(0).toString(16)).slice(-4); });
    var n = Math.ceil(t.length / 90000) || 1, m = {}; if (n > KEPING_MAKS) return;
    for (var i = 1; i < n; i++) m[kunci + '_' + i] = t.slice(i * 90000, (i + 1) * 90000);
    m[kunci] = n + '|' + t.slice(0, 90000);
    CacheService.getScriptCache().putAll(m, TABEL_GESIT[nama] ? UMUR_GESIT : 600);
  } catch (e) {}
}
/** Tandai tabel berubah. Di dalam kunci: versinya diganti saat kunci dilepas, sesudah semua tulisan masuk ke Sheet. */
function kotor_(nama) {
  if (!TABEL_GESIT[nama]) return;
  KOTOR[nama] = 1;
  if (KEDALAMAN_KUNCI === 0) { SpreadsheetApp.flush(); gantiVersi_(); }
}
function gantiVersi_() {
  var ns = Object.keys(KOTOR); if (!ns.length) return;
  KOTOR = {};
  var m = {}; ns.forEach(function (n) { m['vt_' + n] = Utilities.getUuid().slice(0, 8); });
  var c = CacheService.getScriptCache();
  try { c.putAll(m, 21600); } catch (e) { try { c.put('versi', Utilities.getUuid().slice(0, 8), 21600); } catch (x) {} }
  lupakanVersi_();
}
/** Percobaan beserta jawaban_json (salinan di cache tidak memuat jawaban). */
function percobaanLengkap_() { return baca_('Percobaan', !MEMO.Percobaan || !!DARI_CACHE.Percobaan); }
function kepala_(nama) { lembar_(nama); return KEPALA[nama]; }
/* Kolom yang selalu disimpan sebagai teks. Nomor WA 13 digit (62812…) jangan sampai dianggap angka/tanggal oleh Sheet. */
var KOLOM_TEKS = ['no_wa'];
/* Angka 1e12–1e13 (milidetik) ditulis sebagai tanggal supaya terbaca di Sheet, KECUALI kolom teks. */
function tulisNilai_(v, kol) {
  if (kol === 'resi') return v === '' ? '' : "'" + String(v).replace(/^'/, ''); /* resi bisa berupa angka panjang: apostrof = tetap teks */
  if (kol && KOLOM_TEKS.indexOf(kol) >= 0) return v === '' ? '' : String(v);
  return typeof v === 'number' && v > 1e12 && v < 1e13 ? new Date(v) : v;
}
function tambah_(nama, o) {
  var k = kepala_(nama);
  var s = lembar_(nama);
  s.appendRow(k.map(function (x) { var v = o[x]; return v === undefined || v === null ? '' : tulisNilai_(v, x); }));
  if (KEDALAMAN_KUNCI > 0 && MEMO[nama] && (nama === 'Progres' || nama === 'Percobaan')) { /* kunci dipegang: baris baru pasti yang terakhir, tabel tidak perlu dibaca ulang */
    var b = { _r: s.getLastRow() }; k.forEach(function (x) { if (x) b[x] = o[x] === undefined || o[x] === null ? '' : o[x]; }); MEMO[nama].push(b);
  } else delete MEMO[nama];
  kotor_(nama);
}
function tambahBanyak_(nama, daftar) {
  if (!daftar || !daftar.length) return;
  var s = lembar_(nama), k = kepala_(nama);
  var mat = daftar.map(function (o) { return k.map(function (x) { var v = o[x]; return v === undefined || v === null ? '' : tulisNilai_(v, x); }); });
  s.getRange(s.getLastRow() + 1, 1, mat.length, k.length).setValues(mat);
  delete MEMO[nama]; kotor_(nama);
}
/** diam = salinan sementara tidak perlu diperbarui (hanya untuk posisi audio). */
function ubah_(nama, baris, patch, diam) {
  var k = kepala_(nama), s = lembar_(nama);
  Object.keys(patch).forEach(function (x) { baris[x] = patch[x]; });
  s.getRange(baris._r, 1, 1, k.length).setValues([k.map(function (x) { var v = baris[x]; return v === undefined || v === null ? '' : tulisNilai_(v, x); })]);
  if (!diam) kotor_(nama);
}
/** Hapus beberapa baris sekaligus (dari bawah ke atas supaya nomor baris tidak bergeser). */
function hapusBaris_(nama, baris) {
  var s = lembar_(nama);
  baris.map(function (b) { return b._r; }).sort(function (a, b) { return b - a; }).forEach(function (r) { s.deleteRow(r); });
  delete MEMO[nama]; kotor_(nama);
}
function idBaru_(awal) { return awal + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase(); }
var KEDALAMAN_KUNCI = 0;
/** Tulis dengan kunci (satu penulis dalam satu waktu). Boleh dipanggil bertingkat. */
function kunciTulis_(fn) {
  if (KEDALAMAN_KUNCI > 0) { KEDALAMAN_KUNCI++; try { return fn(); } finally { KEDALAMAN_KUNCI--; } }
  var l = LockService.getScriptLock();
  if (!l.tryLock(25000)) throw Galat('Permintaan belum sempat diproses. Mohon coba lagi beberapa detik lagi.', 'SIBUK');
  KEDALAMAN_KUNCI = 1;
  try { MEMO = {}; lupakanVersi_(); return fn(); } finally { try { SpreadsheetApp.flush(); gantiVersi_(); } finally { KEDALAMAN_KUNCI = 0; l.releaseLock(); } }
}

/* ---------- cache (dipecah per 90 KB karena batas CacheService 100 KB per kunci) ---------- */
function bersihkanCache() { CacheService.getScriptCache().put('versi', Utilities.getUuid().slice(0, 8), 21600); MEMO = {}; lupakanVersi_(); }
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
/* ================= rampingkan data ================= */
/* Membuang baris yang tidak dipakai lagi supaya tab yang sering dibaca tetap ringan.
   Data peserta asli (Akun, Pendaftaran, Progres, Percobaan peserta sungguhan) tidak disentuh. */
var UMUR_LOG_AKTIF = 864e5; /* 1 hari */
function rencanaRamping_() {
  var kini = Date.now();
  var sesi = baca_('Sesi', true).filter(function (x) { var d = +x.dibuat_pada || 0; return d <= 1 || kini - d > UMUR_SESI; });
  var log = baca_('Log', true).filter(function (x) { var w = +x.waktu || 0; return w && kini - w > UMUR_LOG_AKTIF; });
  var ujiP = baca_('Pendaftaran', true).filter(function (x) { return !!x.uji; }), idUji = {};
  ujiP.forEach(function (x) { idUji[x.id] = 1; });
  var milikUji = function (x) { return !!idUji[x.pendaftaran_id]; };
  return { sesi: sesi, log: log, uji: { Pendaftaran: ujiP, Progres: baca_('Progres', true).filter(milikUji), Percobaan: baca_('Percobaan', true).filter(milikUji), KuisSkor: baca_('KuisSkor', true).filter(milikUji) } };
}
/** Salin baris (apa adanya) ke tab arsip tersembunyi "Arsip <nama>", lalu hapus dari tab asal. */
function pindahArsip_(nama, baris, tanpaArsip) {
  if (!baris.length) return 0;
  var s = lembar_(nama), v = s.getDataRange().getValues(), nomor = baris.map(function (b) { return b._r; }).sort(function (a, b) { return a - b; });
  if (!tanpaArsip) {
    var ss = ss_(), na = 'Arsip ' + nama, a = ss.getSheetByName(na);
    if (!a) { a = ss.insertSheet(na); a.getRange(1, 1, 1, v[0].length).setValues([v[0]]).setFontWeight('bold'); a.setFrozenRows(1); a.hideSheet(); }
    var mat = nomor.map(function (r) { return v[r - 1]; });
    a.getRange(a.getLastRow() + 1, 1, mat.length, v[0].length).setValues(mat);
  }
  /* hapus per rentang berurutan, dari bawah ke atas */
  var rentang = [], i = 0;
  while (i < nomor.length) { var j = i; while (j + 1 < nomor.length && nomor[j + 1] === nomor[j] + 1) j++; rentang.push([nomor[i], j - i + 1]); i = j + 1; }
  rentang.reverse().forEach(function (r) { s.deleteRows(r[0], r[1]); });
  delete MEMO[nama]; kotor_(nama);
  return nomor.length;
}
/** Pindahkan Log lama ke file Sheet TERPISAH (di Drive pemilik), supaya file data utama ringan. Tab tersembunyi tidak membantu karena tetap satu file.
    Baris di file utama baru dihapus sesudah jumlah baris di arsip terbukti sama. */
function arsipkanLog_() {
  var s = lembar_('Log'), v = s.getDataRange().getValues(), kol = v[0].length, w = v[0].map(String).indexOf('waktu'), kini = Date.now(), lama = [], baru = [];
  v.slice(1).forEach(function (r) { var t = +sel_(r[w]) || 0; (t && kini - t <= UMUR_LOG_AKTIF ? baru : lama).push(r); });
  if (!lama.length) return 0;
  var f = SpreadsheetApp.create('Arsip Log KHOBAR ' + tglDariMs_(kini), lama.length + 1, kol), a = f.getSheets()[0];
  a.getRange(1, 1, 1, kol).setValues([v[0]]);
  for (var i = 0; i < lama.length; i += 10000) { var b = lama.slice(i, i + 10000); a.getRange(i + 2, 1, b.length, kol).setValues(b); }
  SpreadsheetApp.flush();
  if (a.getLastRow() !== lama.length + 1) throw Galat('Arsip Log tidak lengkap. Log di Sheet utama tidak diubah.');
  if (baru.length) s.getRange(2, 1, baru.length, kol).setValues(baru); else s.getRange(2, 1, 1, kol).clearContent();
  var awal = Math.max(baru.length, 1) + 2, sisa = s.getMaxRows() - awal + 1;
  if (sisa > 0) s.deleteRows(awal, sisa);
  delete MEMO.Log;
  return lama.length;
}
function rampingkan_(denganUji) {
  return kunciTulis_(function () {
    var r = rencanaRamping_(), hasil = { sesi: pindahArsip_('Sesi', r.sesi, true), log: arsipkanLog_(), uji: 0 };
    if (denganUji) ['Progres', 'Percobaan', 'KuisSkor', 'Pendaftaran'].forEach(function (n) { hasil.uji += pindahArsip_(n, r.uji[n]); });
    return hasil;
  });
}
function rampingkanDataMenu() {
  var ui = SpreadsheetApp.getUi(), r = rencanaRamping_(), u = r.uji, nUji = u.Pendaftaran.length + u.Progres.length + u.Percobaan.length + u.KuisSkor.length;
  var pesan = 'Yang akan dirapikan:\n\n' +
    '1. Sesi login yang sudah keluar atau kedaluwarsa (lebih dari 60 hari): ' + r.sesi.length + ' baris. Dihapus, tidak ada yang perlu disimpan.\n' +
    '2. Catatan Log lebih dari 1 hari: ' + r.log.length + ' baris. Dipindah ke file Sheet baru "Arsip Log KHOBAR" di Drive Anda.\n\n' +
    'Data peserta (akun, pendaftaran, progres, nilai) tidak disentuh.\n\nLanjutkan?';
  if (ui.alert('Rampingkan data', pesan, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var denganUji = false;
  if (nUji) denganUji = ui.alert('Data uji admin',
    'Ada data uji dari mode peserta admin (Pratinjau / Ikut angkatan): ' + u.Pendaftaran.length + ' pendaftaran, ' + u.Progres.length + ' progres, ' + u.Percobaan.length + ' percobaan tes, ' + u.KuisSkor.length + ' skor kuis.\n\n' +
    'Pindahkan juga ke tab arsip? Bila ya, mode peserta admin akan mulai dari awal lagi.', ui.ButtonSet.YES_NO) === ui.Button.YES;
  var h = rampingkan_(denganUji);
  ui.alert('Selesai', 'Sesi dihapus: ' + h.sesi + ' baris.\nLog dipindah ke arsip: ' + h.log + ' baris.' + (denganUji ? '\nData uji dipindah ke arsip: ' + h.uji + ' baris.' : ''), ui.ButtonSet.OK);
}

/* ================= cadangan harian =================
   Pemicu tiap hari sekitar pukul 02.00 WIB menyalin tabel penting ke SATU dari 7 file "Cadangan KHOBAR" (satu file per hari
   dalam sepekan) di Drive pemilik, jadi selalu ada salinan 7 hari terakhir dan file tidak menumpuk. Data utama hanya dibaca.
   Tab disalin utuh (copyTo), sehingga format nomor WA dan tanggal ikut terbawa apa adanya. Isi file yang lama baru dibuang
   sesudah semua salinan baru lengkap. File bersifat pribadi milik pemilik Sheet; jangan dibagikan (berisi data peserta).
   Tidak ikut: Sesi, Notif (token perangkat) dan Log (punya arsip sendiri). */
var CADANGAN_LEWATI = ['Sesi', 'Notif', 'Log'];
function fileCadangan_(hari) {
  var pr = PropertiesService.getScriptProperties(), k = 'cadangan_file_' + hari, id = pr.getProperty(k), f = null;
  if (id) try { if (!DriveApp.getFileById(id).isTrashed()) f = SpreadsheetApp.openById(id); } catch (e) { f = null; }
  if (!f) { f = SpreadsheetApp.create('Cadangan KHOBAR · ' + HARI[hari]); f.setSpreadsheetTimeZone(ZONA); pr.setProperty(k, f.getId()); }
  return f;
}
function cadanganHarian() {
  mulaiPermintaan_(); MEMO = {};
  var kini = Date.now(), tgl = tglDariMs_(kini), hari = hariDari_(tgl), src = ss_(), f = fileCadangan_(hari), baru = [], AWAL = 'baru_';
  f.getSheets().forEach(function (s) { if (s.getName().indexOf(AWAL) === 0) f.deleteSheet(s); }); /* sisa penyalinan yang terputus */
  Object.keys(TABEL).forEach(function (n) {
    var s = CADANGAN_LEWATI.indexOf(n) < 0 && src.getSheetByName(n); if (!s) return;
    var awal = s.getLastRow(), x = s.copyTo(f); x.setName(AWAL + n);
    SpreadsheetApp.flush();
    /* data boleh bertambah selama penyalinan, tetapi tidak boleh kurang */
    if (x.getLastRow() < awal) throw new Error('Cadangan tab ' + n + ' tidak lengkap (' + x.getLastRow() + ' dari ' + awal + ' baris). Salinan sebelumnya tidak diubah.');
    baru.push({ n: n, s: x, baris: Math.max(0, x.getLastRow() - 1) });
  });
  if (!baru.length) throw new Error('Tidak ada tabel yang bisa dicadangkan.');
  f.getSheets().forEach(function (s) { if (s.getName().indexOf(AWAL) !== 0) f.deleteSheet(s); });
  baru.forEach(function (b) { b.s.setName(b.n); });
  var ket = f.insertSheet('Keterangan'), isi = [['Cadangan KHOBAR Kelas Online', ''], ['Dibuat', labelTgl_(tgl, true) + ', ' + labelJam_(kini)], ['Diganti otomatis', 'setiap ' + HARI[hari]], ['', ''], ['Tabel', 'Jumlah baris']]
    .concat(baru.map(function (b) { return [b.n, b.baris]; }));
  ket.getRange(1, 1, isi.length, 2).setValues(isi);
  SpreadsheetApp.flush();
  var hasil = { waktu: kini, hari: hari, tabel: baru.length, baris: baru.reduce(function (t, b) { return t + b.baris; }, 0) };
  PropertiesService.getScriptProperties().setProperty('cadangan_info', JSON.stringify(hasil));
  return hasil;
}
/** Menu: pasang pemicu harian (yang lama diganti) lalu langsung membuat cadangan pertama. Aman dijalankan ulang kapan saja. */
function pasangCadanganMenu() {
  var ui = SpreadsheetApp.getUi();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cadanganHarian') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cadanganHarian').timeBased().everyDays(1).atHour(2).inTimezone(ZONA).create();
  try {
    var h = cadanganHarian();
    ui.alert('Cadangan harian', 'Sudah dipasang. Setiap hari sekitar pukul 02.00 WIB data disalin otomatis.\n\nCadangan pertama sudah dibuat: ' + h.tabel + ' tabel, ' + h.baris + ' baris.\nLihat di Google Drive: "Cadangan KHOBAR · ' + HARI[h.hari] + '".', ui.ButtonSet.OK);
  } catch (e) {
    ui.alert('Cadangan harian', 'Pemicu sudah dipasang, tetapi cadangan pertama gagal: ' + (e && e.message || e) + '\n\nData utama tidak berubah. Coba jalankan menu ini sekali lagi.', ui.ButtonSet.OK);
  }
}

/** Pemanas server: dijalankan pemicu waktu tiap 5 menit (dipasang sekali oleh Ustadz di menu Pemicu Apps Script).
 * Menjaga salinan tabel tetap (Kelas, Unit, Soal, Angkatan, Pengaturan) selalu terisi di cache, sehingga permintaan peserta
 * jarang perlu membaca Sheet dari awal, dan server tidak lama "tertidur". Tidak menulis apa pun ke Sheet.
 * Pukul 00.00–03.59 WIB dilewati agar hemat kuota harian pemicu. */
function panaskanServer() {
  var jam = new Date(Date.now() + 7 * 3600e3).getUTCHours();   // jam WIB
  if (jam < 4) return 'lewat';
  MEMO = {}; mulaiPermintaan_();
  TABEL_TETAP.forEach(function (n) { try { baca_(n); } catch (e) {} });
  Object.keys(TABEL_GESIT).forEach(function (n) { try { var k = kunciTabel_(n); taruhTabel_(n, k, baca_(n, true)); } catch (e) {} });
  /* hitung ulang peringkat angkatan yang sedang berjalan, agar peserta selalu mendapat salinan siap pakai */
  try {
    baca_('Angkatan').forEach(function (ak) {
      var st = String(ak.status).toLowerCase(); if (st === 'draf' || st === 'arsip') return;
      var k = baca_('Kelas').filter(function (x) { return x.id === ak.kelas_id; })[0]; if (!k || !tgl_(ak.tanggal_mulai)) return;
      var per = periode_({}, ak, aturan_(k)), kini = Date.now();
      if (kini >= per.mulaiMs - 864e5 && kini <= per.tolMs + 864e5) peringkatCache_(ak, true);
    });
  } catch (e) {}
  return 'ok';
}
/** Pemicu sederhana: perubahan langsung di Sheet (Unit, Soal, Angkatan, Kelas) segera berlaku. */
function onEdit(e) {
  try { var n = e && e.range ? e.range.getSheet().getName() : ''; if (TABEL_TETAP.indexOf(n) >= 0 || TABEL_GESIT[n]) bersihkanCache(); } catch (x) {}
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
/** Semua HP yang masuk dengan akun ini harus masuk ulang (dipakai saat password diatur ulang). Token `kecuali` tetap berlaku. */
function putuskanSesi_(akunId, kecuali) {
  var c = CacheService.getScriptCache(), n = 0;
  baca_('Sesi', true).forEach(function (x) {
    if (x.akun_id !== akunId || (+x.dibuat_pada || 0) <= 1 || x.token === kecuali) return;
    ubah_('Sesi', x, { dibuat_pada: 1 }); c.remove('sesi_' + x.token); n++;
  });
  return n;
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
  return { id: a.id, nama: a.nama, namaSertifikat: a.nama_sertifikat, namaArab: a.nama_arab || '', jk: a.jenis_kelamin, wa: String(a.no_wa), kota: a.kota, email: a.email, pengalaman: a.pengalaman_belajar, admin: isAdmin_(a), waTidakAktif: !!a.wa_tidak_aktif };
}

AKSI.status = function () {
  var kini = Date.now();
  return {
    aplikasi: NAMA_APP, versi: VERSI, siap: adaAdmin_(), linkInfo: pengaturan_().linkInfo || '', sosmed: pengaturan_().sosmed || '', fbUrl: pengaturan_().fbUrl || '', ytUrl: pengaturan_().ytUrl || '',
    kelas: kelasAktif_().map(function (k) {
      var ak = angkatanTujuan_(k.id, kini);
      return { id: k.id, kode: k.kode, nama: k.nama, deskripsi: k.deskripsi, biaya: +k.biaya || 0, angkatan: ak ? { nama: ak.nama, mulai: tgl_(ak.tanggal_mulai), label: labelTgl_(tgl_(ak.tanggal_mulai), true), sisa: infoKuota_(ak).sisa } : null, buka: adaAngkatanBuka_(k.id), penuh: ak ? '' : ((angkatanPenuh_(k.id, kini) || {}).nama || ''), tutup: tutupDaftar_(k, kini), tutupL: tutupDaftar_(k, kini, 'L'), tutupP: tutupDaftar_(k, kini, 'P') };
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
  /* Tanpa kunciTulis_: appendRow aman dipanggil bersamaan, jadi orang tetap bisa masuk walau antrean tulis sedang penuh. */
  return { token: buatSesi_(a.id) };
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
  if (!emailSah_(d.email)) throw Galat('Isi email yang aktif. Email dipakai bila nomor WhatsApp Anda tidak bisa dihubungi.');
  cekPw_(d.password); if (d.password !== d.ulang) throw Galat('Ulangan password tidak sama.');
  var k = kelasAktif_().filter(function (x) { return x.id === d.kelasId; })[0];
  if (!k) throw Galat('Pilih kelas yang ingin diikuti.');
  if (!adaAngkatanBuka_(k.id)) throw Galat('Pendaftaran ' + k.nama + ' belum dibuka. Pantau info dari KHOBAR.');
  return kunciTulis_(function () {
    if (baca_('Akun').some(function (x) { return normalWa_(x.no_wa) === wa; })) throw Galat('Nomor WA ini sudah terdaftar. Silakan masuk dengan password Anda.', 'ADA');
    var tutup = tutupDaftar_(k, Date.now(), d.jk); if (tutup) throw Galat(tutup, 'TUTUP'); /* dicek sebelum akun dibuat */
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
    ubah_('Akun', a, { nama: String(d.nama).trim(), nama_sertifikat: String(d.namaSertifikat).trim(), nama_arab: String(d.namaArab || '').trim(), kota: d.kota || '', email: d.email || '' });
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
  a.durasi = Object.assign({}, ATURAN_BAWAAN.durasi, x.durasi || {});
  return a;
}
function angkatanKelas_(kelasId) { return baca_('Angkatan').filter(function (a) { return a.kelas_id === kelasId && tgl_(a.tanggal_mulai); }).sort(function (a, b) { return tgl_(a.tanggal_mulai) < tgl_(b.tanggal_mulai) ? -1 : 1; }); }
/** Masa pendaftaran angkatan (kolom daftar_buka / daftar_tutup, keduanya opsional): 'belum' sebelum 00.00 tanggal buka, 'lewat' sesudah 23.59 tanggal tutup, selain itu 'buka'. */
function masaDaftar_(a, kini) {
  var b = tgl_(a.daftar_buka), t = tgl_(a.daftar_tutup);
  if (b && kini < msTgl_(b, '00:00')) return 'belum';
  if (t && kini >= msTgl_(geser_(t, 1), '00:00')) return 'lewat';
  return 'buka';
}
function adaAngkatanBuka_(kelasId) { var kini = Date.now(); return angkatanKelas_(kelasId).some(function (a) { return String(a.status).toLowerCase() === 'buka' && masaDaftar_(a, kini) !== 'belum'; }); }
/** Angkatan berstatus "buka" yang masa pendaftarannya belum tiba (untuk landing: "dibuka tanggal …"). */
function angkatanAkanBuka_(kelasId, kini) { return angkatanKelas_(kelasId).filter(function (a) { return String(a.status).toLowerCase() === 'buka' && masaDaftar_(a, kini) === 'belum'; })[0] || null; }
/** Angkatan yang menerima pendaftar baru: yang berstatus "buka" dan belum dimulai. */
function angkatanTujuan_(kelasId, kini, jk) {
  var k = baca_('Kelas').filter(function (x) { return x.id === kelasId; })[0], at = aturan_(k);
  return angkatanKelas_(kelasId).filter(function (a) { return String(a.status).toLowerCase() === 'buka' && masaDaftar_(a, kini) === 'buka' && kini < msTgl_(tgl_(a.tanggal_mulai), at.jam_rilis) && !penuh_(a, jk); })[0] || null;
}
/** Pendaftaran milik admin untuk mengecek tampilan peserta (uji = pratinjau / ikut). Tidak dihitung di mana pun. */
function nyata_(p) { return !p.uji; }
function pendNyata_() { return baca_('Pendaftaran').filter(nyata_); }
/** Kuota angkatan: kolom kosong = KUOTA_BAWAAN, 0 = tanpa batas.
   Bila kuota_jk = 'Y', kuota dipisah: kuota_l untuk ikhwan dan kuota_p untuk akhawat (masing-masing kosong = KUOTA_BAWAAN, 0 = tanpa batas). */
function angkaKuota_(v) { return v === '' || v === null || v === undefined || isNaN(+v) ? KUOTA_BAWAAN : Math.max(0, Math.round(+v)); }
function kuotaDipisah_(a) { return String(a.kuota_jk || '').toUpperCase() === 'Y'; }
function jkBaku_(v) { return String(v || '').toUpperCase() === 'P' ? 'P' : 'L'; }
function kuota_(a, jk) {
  if (!kuotaDipisah_(a)) return angkaKuota_(a.kuota);
  if (jk) return angkaKuota_(jkBaku_(jk) === 'P' ? a.kuota_p : a.kuota_l);
  var l = angkaKuota_(a.kuota_l), pr = angkaKuota_(a.kuota_p); return l && pr ? l + pr : 0;
}
function jkAkun_() {
  var akun = baca_('Akun');
  if (MEMO._jk && MEMO._jkSrc === akun) return MEMO._jk;
  var m = {}; akun.forEach(function (a) { m[a.id] = jkBaku_(a.jenis_kelamin); }); MEMO._jkSrc = akun; return (MEMO._jk = m);
}
function isiAngkatan_(a, jk) {
  var m = jk ? jkAkun_() : null, j = jk ? jkBaku_(jk) : '';
  return pendNyata_().filter(function (p) { return p.angkatan_id === a.id && STATUS_TUTUP.indexOf(p.status) < 0 && (!jk || m[p.akun_id] === j); }).length;
}
/** Penuh untuk jenis kelamin tertentu; tanpa jk (kuota dipisah) = kedua kursi sudah penuh. */
function penuh_(a, jk) {
  if (kuotaDipisah_(a) && !jk) return penuh_(a, 'L') && penuh_(a, 'P');
  var q = kuota_(a, jk); return q > 0 && isiAngkatan_(a, kuotaDipisah_(a) ? jk : '') >= q;
}
function infoKuota_(a) {
  if (!kuotaDipisah_(a)) { var q = kuota_(a), n = isiAngkatan_(a); return { kuota: q, terisi: n, sisa: q ? Math.max(0, q - n) : null }; }
  var per = {};
  ['L', 'P'].forEach(function (j) { var q = kuota_(a, j), n = isiAngkatan_(a, j); per[j] = { kuota: q, terisi: n, sisa: q ? Math.max(0, q - n) : null }; });
  return { dipisah: true, jk: per, kuota: kuota_(a), terisi: per.L.terisi + per.P.terisi, sisa: per.L.sisa === null || per.P.sisa === null ? null : per.L.sisa + per.P.sisa };
}
/** Untuk landing page bila kuota dipisah: per jenis kelamin, angkatan tujuan + sisa kursi, atau nama angkatan yang penuh. null bila tidak dipisah. */
function kuotaJkPublik_(kelasId, kini) {
  var ada = angkatanKelas_(kelasId).some(function (a) { return String(a.status).toLowerCase() === 'buka' && kuotaDipisah_(a); });
  if (!ada) return null;
  var o = {};
  ['L', 'P'].forEach(function (j) {
    var ak = angkatanTujuan_(kelasId, kini, j), pn = ak ? null : angkatanPenuh_(kelasId, kini, j), q = ak ? kuota_(ak, j) : 0;
    o[j] = { angkatan: ak ? ak.nama : '', kuota: q, sisa: ak && q ? Math.max(0, q - isiAngkatan_(ak, kuotaDipisah_(ak) ? j : '')) : null, penuh: pn ? pn.nama : '' };
  });
  return o;
}
/** Angkatan yang masih menerima pendaftaran tetapi kuotanya sudah penuh (untuk pesan "kuota penuh"). */
function angkatanPenuh_(kelasId, kini, jk) {
  var k = baca_('Kelas').filter(function (x) { return x.id === kelasId; })[0], at = aturan_(k);
  return angkatanKelas_(kelasId).filter(function (a) { return String(a.status).toLowerCase() === 'buka' && masaDaftar_(a, kini) === 'buka' && kini < msTgl_(tgl_(a.tanggal_mulai), at.jam_rilis) && penuh_(a, jk); }).slice(-1)[0] || null;
}
/** Tempatkan daftar tunggu sebuah kelas ke angkatan yang masih punya kursi, urut tanggal daftar (yang lebih dulu, lebih dulu dapat). */
function aturAntrean_(kelasId) {
  var antre = function () { return pendNyata_().filter(function (p) { return p.kelas_id === kelasId && !p.angkatan_id && STATUS_TUTUP.indexOf(p.status) < 0; }); };
  if (!antre().length || !angkatanTujuan_(kelasId, Date.now())) return 0;
  return kunciTulis_(function () {
    var n = 0, kini = Date.now();
    var m = jkAkun_(), habis = {};
    antre().sort(function (a, b) { return (+tgl_ms_(a.tanggal_daftar) || 0) - (+tgl_ms_(b.tanggal_daftar) || 0); }).forEach(function (p) {
      var j = m[p.akun_id] || 'L'; if (habis[j]) return;
      var ak = angkatanTujuan_(kelasId, kini, j);
      if (!ak) { habis[j] = true; return; }
      ubah_('Pendaftaran', p, { angkatan_id: ak.id }); n++;
    });
    return n;
  });
}
function tgl_ms_(v) { return v instanceof Date ? v.getTime() : +v || 0; }
/** Pesan "pendaftaran ditutup" bila kelas memakai saat_penuh = 'tutup' dan tidak ada angkatan yang menerima pendaftar (penuh/sudah berjalan); '' bila masih bisa daftar. */
function tutupDaftar_(k, kini, jk) {
  if (aturan_(k).saat_penuh !== 'tutup' || !adaAngkatanBuka_(k.id) || angkatanTujuan_(k.id, kini, jk)) return '';
  var nanti = angkatanAkanBuka_(k.id, kini);
  if (nanti && tgl_(nanti.daftar_buka)) return 'Pendaftaran ' + nanti.nama + ' ' + k.nama + ' dibuka ' + labelTgl_(tgl_(nanti.daftar_buka), true) + ' pukul 00.00 WIB. Ikuti kabarnya di saluran WhatsApp atau Instagram KHOBAR.';
  var pn = angkatanPenuh_(k.id, kini, jk);
  return (pn ? 'Kuota ' + (jk && kuotaDipisah_(pn) ? (jkBaku_(jk) === 'P' ? 'akhawat ' : 'ikhwan ') : '') + pn.nama + ' sudah penuh, jadi pendaftaran ditutup.' : 'Pendaftaran ' + k.nama + ' sedang ditutup.') +
    ' Ikuti kabar angkatan berikutnya di saluran WhatsApp atau Instagram KHOBAR.';
}
function daftarkan_(akunId, k) {
  var kini = Date.now(), semua = baca_('Pendaftaran').filter(function (p) { return p.akun_id === akunId && p.kelas_id === k.id; });
  var masih = semua.filter(function (p) { return STATUS_IKUT.indexOf(p.status) >= 0; })[0];
  if (masih) throw Galat('Anda sudah terdaftar di kelas ini.');
  if (!adaAngkatanBuka_(k.id)) throw Galat('Pendaftaran ' + k.nama + ' belum dibuka. Pantau info dari KHOBAR.');
  var akunIni = baca_('Akun').filter(function (x) { return x.id === akunId; })[0], jk = akunIni ? jkBaku_(akunIni.jenis_kelamin) : 'L';
  var tutup = tutupDaftar_(k, kini, jk); if (tutup) throw Galat(tutup, 'TUTUP');
  var ak = angkatanTujuan_(k.id, kini, jk), penuh = ak ? null : angkatanPenuh_(k.id, kini, jk);
  var tahan = akunIni ? cekTahan_(akunIni, k.id, ak) : null;
  if (tahan) throw Galat(tahan);
  var p = { id: idBaru_('P'), akun_id: akunId, angkatan_id: ak ? ak.id : '', kelas_id: k.id, percobaan_ke: semua.length + 1, status: 'menunggu', nilai_akhir: '', tanggal_daftar: kini, bayar_status: +k.biaya > 0 ? 'belum' : '' };
  tambah_('Pendaftaran', p);
  return { id: p.id, angkatan: ak ? ak.nama : '', antre: !ak, penuh: penuh ? (kuotaDipisah_(penuh) ? (jk === 'P' ? 'akhawat ' : 'ikhwan ') : '') + penuh.nama : '' };
}
AKSI.daftarKelas = function (d, saya) {
  var k = kelasAktif_().filter(function (x) { return x.id === d.kelasId; })[0];
  if (!k) throw Galat('Kelas tidak ditemukan.');
  return kunciTulis_(function () { return daftarkan_(saya.id, k); });
};

/* ================= inti: hitung keadaan satu pendaftaran ================= */
function isPemanasan_(u) { return !!u && (String(u.hari_ke) === '0' || String(u.pemanasan || '').toUpperCase() === 'Y'); }
function parseTglJamWib_(s, defJam) {
  var m = String(s || '').trim().match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{1,2}:\d{2}))?/);
  if (!m) return 0;
  return msTgl_(m[1], m[2] || defJam || '00:00');
}
function formatTglJamWib_(ms) {
  var d = new Date(ms + JAM_WIB);
  return d.getUTCFullYear() + '-' + pad_(d.getUTCMonth() + 1) + '-' + pad_(d.getUTCDate()) + 'T' + pad_(d.getUTCHours()) + ':' + pad_(d.getUTCMinutes());
}
/** Jadwal buka/tutup Bab 0 · Pemanasan per angkatan (disimpan di Pengaturan: pemanasan_<angkatanId>).
    Bawaan: 2 hari sebelum tanggal mulai pukul 08.00 WIB s.d. 1 hari sebelum tanggal mulai pukul 23.59 WIB
    (untuk Senin 7 Des 2026 → Sabtu 5 Des 08.00 WIB s.d. Ahad 6 Des 23.59 WIB). */
function jadwalPemanasan_(ak) {
  var set = pengaturan_(), raw = ak ? set['pemanasan_' + ak.id] : '', cfg = {};
  if (raw) { try { cfg = JSON.parse(raw) || {}; } catch (e) {} }
  var mulai = ak ? tgl_(ak.tanggal_mulai) : '';
  var defBuka = mulai ? geser_(mulai, -2) + 'T08:00' : '2026-12-05T08:00';
  var defTutup = mulai ? geser_(mulai, -1) + 'T23:59' : '2026-12-06T23:59';
  var bukaStr = cfg.buka || defBuka, tutupStr = cfg.tutup || defTutup;
  var bukaMs = parseTglJamWib_(bukaStr, '08:00') || parseTglJamWib_(defBuka, '08:00');
  var tutupMs = (parseTglJamWib_(tutupStr, '23:59') || parseTglJamWib_(defTutup, '23:59')) + 59999;
  return {
    buka: formatTglJamWib_(bukaMs), tutup: formatTglJamWib_(tutupMs - 59999),
    bukaMs: bukaMs, tutupMs: tutupMs,
    bukaLabel: labelTgl_(tglDariMs_(bukaMs), true) + ', ' + labelJam_(bukaMs),
    tutupLabel: labelTgl_(tglDariMs_(tutupMs - 59999), true) + ', ' + labelJam_(tutupMs - 59999)
  };
}
/** Masa percobaan pekan pertama: batas Sabtu pertama (pada/sesudah tanggal mulai) pukul 23.59 WIB.
    Peringatan ke peserta mulai Kamis pekan itu 00.00. Ahad pertama = hari sesudahnya (testimoni & infak dibuka). */
function jadwalPercobaan_(ak) {
  var mulai = ak ? tgl_(ak.tanggal_mulai) : '';
  if (!mulai) return null;
  var sabtu = geser_(mulai, (6 - hariDari_(mulai) + 7) % 7), kamis = geser_(sabtu, -2), ahad = geser_(sabtu, 1);
  var batasMs = akhirHari_(sabtu);
  return { batas: sabtu, batasMs: batasMs, batasLabel: labelTgl_(sabtu, true) + ', 23.59 WIB', peringatanMs: msTgl_(kamis < mulai ? mulai : kamis, '00:00'),
    ahad: ahad, ahadMs: msTgl_(ahad, '00:00'), ahadLabel: labelTgl_(ahad, true), lewat: Date.now() > batasMs };
}
function unitKelas_(kelasId) {
  /* Bab 0 · Pemanasan (hari_ke 0) dihapus 11 Des 2026: baris lamanya di Sheet diabaikan. */
  return baca_('Unit').filter(function (u) { return u.kelas_id === kelasId && !isPemanasan_(u) && (FITUR_KUIS || u.tipe !== 'kuis_latihan'); })
    .sort(function (a, b) { return (+a.urutan || 0) - (+b.urutan || 0); });
}
function wajib_(u) { return !isPemanasan_(u) && String(u.wajib).toUpperCase() !== 'N' && u.tipe !== 'kuis_latihan'; }
function namaUnit_(u) {
  if (isPemanasan_(u)) return u.tipe === 'materi' ? 'Bab 0 · Pemanasan' : 'Kuis Bab 0 · Pemanasan';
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
  if (!aturAntrean_(p.kelas_id)) return;
  var b = baca_('Pendaftaran').filter(function (x) { return x.id === p.id; })[0];
  if (b && b.angkatan_id) p.angkatan_id = b.angkatan_id;
}

/** Pratinjau admin: semua unit sudah rilis, masa belajar masih berjalan. */
function periodePratinjau_(at) {
  var hari = tglDariMs_(Date.now()), mulai = geser_(hari, -60), normal = geser_(hari, 30), tol = geser_(hari, 60);
  return { mulai: mulai, mulaiMs: msTgl_(mulai, at.jam_rilis), normal: normal, normalMs: akhirHari_(normal), tol: tol, tolMs: akhirHari_(tol) };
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
  var pratinjau = p.uji === 'pratinjau', per = pratinjau ? periodePratinjau_(at) : periode_(p, ak, at);
  var fase = !per ? 'antre' : kini < per.mulaiMs ? 'menunggu' : kini <= per.normalMs ? 'aktif' : kini <= per.tolMs ? 'toleransi' : 'tutup';
  var tutupStatus = STATUS_TUTUP.indexOf(p.status) >= 0;
  var perluBayar = +k.biaya > 0 && p.bayar_status !== 'terverifikasi' && p.status !== 'lulus';
  if (perluBayar && fase !== 'tutup') fase = 'bayar';
  var pm = ak || pratinjau ? jadwalPemanasan_(ak) : null;

  var prog = {}, coba = {};
  baca_('Progres').forEach(function (r) { if (r.pendaftaran_id === p.id) prog[r.unit_id] = r; });
  baca_('Percobaan').forEach(function (r) { if (r.pendaftaran_id === p.id && r.dikirim_pada !== '' && r.dikirim_pada !== undefined) (coba[r.unit_id] = coba[r.unit_id] || []).push(r); });

  var units = unitKelas_(k.id), idx = {};
  units.forEach(function (u) {
    if (isPemanasan_(u)) idx['pm|' + u.tipe] = u;
    else idx[u.tipe + '|' + (u.tipe === 'tes_pekanan' || u.tipe === 'kuis_latihan' ? u.pekan : u.bab)] = u;
  });
  var selesai = function (u) { return !u ? true : u.tipe === 'materi' ? !!(prog[u.id] && prog[u.id].selesai_pada) : !!(coba[u.id] && coba[u.id].length); };

  var plus = plusAktif_(p) && (fase === 'aktif' || fase === 'toleransi');
  var hasil = units.map(function (u) {
    var pem = isPemanasan_(u), awal = plus && !pem && u.tipe === 'materi'; /* Plus: materi terbuka lebih awal, jadwal dan urutan tes tetap */
    var rilisTgl = pem ? (pm ? tglDariMs_(pm.bukaMs) : '') : (per ? tglHariKe_(per.mulai, Math.max(1, +u.hari_ke || 1), at.hari_aktif) : '');
    var rilisMs = pem ? (pm ? pm.bukaMs : 0) : (per ? msTgl_(rilisTgl, at.jam_rilis) : 0);
    var kurang = [];
    if (pem) {
      if (u.tipe === 'tes_harian') {
        var m0p = idx['pm|materi']; if (m0p && !selesai(m0p)) kurang.push('materi Bab 0 · Pemanasan');
      }
    } else if (u.tipe === 'materi' && +u.bab > 1) {
      var m0 = idx['materi|' + (+u.bab - 1)], t0 = idx['tes_harian|' + (+u.bab - 1)];
      if (m0 && !selesai(m0)) kurang.push('materi Bab ' + (+u.bab - 1));
      else if (t0 && !selesai(t0)) kurang.push('tes harian Bab ' + (+u.bab - 1));
    } else if (u.tipe === 'tes_harian') {
      var m1 = idx['materi|' + u.bab]; if (m1 && !selesai(m1)) kurang.push('materi Bab ' + u.bab);
      else if (plus && +u.bab > 1) { var tl = idx['tes_harian|' + (+u.bab - 1)]; if (tl && !selesai(tl)) kurang.push('tes harian Bab ' + (+u.bab - 1)); } /* tanpa Plus sudah terjamin lewat urutan materi */
    } else if (u.tipe === 'tes_pekanan') {
      var bl = units.filter(function (x) { return !isPemanasan_(x) && x.tipe === 'tes_harian' && +x.pekan === +u.pekan && !selesai(x); }).map(function (x) { return x.bab; });
      if (bl.length) kurang.push('tes harian Bab ' + gabungKata_(bl));
    } else if (u.tipe === 'ujian') {
      var pk = units.filter(function (x) { return !isPemanasan_(x) && x.tipe === 'tes_pekanan' && !selesai(x); }).map(function (x) { return x.pekan; });
      if (pk.length) kurang.push('tes pekanan ' + gabungKata_(pk));
    }
    if (pratinjau || awal) kurang = [];
    var kunciWaktu = pem ? (!pratinjau && (!pm || kini < pm.bukaMs || kini > pm.tutupMs)) : (!per || kini < rilisMs);
    var tes = TIPE_TES.indexOf(u.tipe) >= 0;
    var list = coba[u.id] || [], maks = tes && !pratinjau ? (+at.kesempatan[u.tipe] || 0) : 0;
    var terbaik = list.length ? Math.max.apply(null, list.map(function (c) { return +c.nilai || 0; })) : null;
    var pesan = '', pesanProgres = kurang.length ? (u.tipe === 'tes_harian' && kurang[0].indexOf('materi') === 0 ? 'Simak dulu ' : u.tipe === 'materi' && kurang[0].indexOf('materi') === 0 ? 'Selesaikan dulu ' : 'Kerjakan dulu ') + kurang.join('') + '.' : '';
    if (tutupStatus) pesan = 'Pendaftaran ini sudah ditutup.';
    else if (fase === 'antre') pesan = 'Menunggu angkatan berikutnya dibuka.';
    else if (fase === 'bayar') pesan = p.bayar_status === 'menunggu' ? 'Menunggu verifikasi pembayaran oleh admin.' : 'Selesaikan pembayaran dulu, lalu kirim bukti transfer di Beranda.';
    else if (pem) {
      if (!pratinjau && pm && kini < pm.bukaMs) pesan = 'Pemanasan dibuka ' + pm.bukaLabel + '.';
      else if (!pratinjau && pm && kini > pm.tutupMs) pesan = 'Masa pemanasan sudah ditutup (' + pm.tutupLabel + ').';
      if (pesanProgres) pesan += (pesan ? ' ' : '') + pesanProgres;
    } else if (fase === 'tutup') pesan = 'Masa angkatan sudah berakhir.';
    else {
      if (kunciWaktu && !awal) pesan = namaUnit_(u) + ' terbuka ' + labelTgl_(rilisTgl, true).replace(/ \d{4}$/, '') + ', ' + labelJam_(rilisMs) + '.';
      if (pesanProgres) pesan += (pesan ? ' ' : '') + pesanProgres;
    }
    var terbuka = pem
      ? (!tutupStatus && fase !== 'antre' && fase !== 'bayar' && !kunciWaktu && !kurang.length)
      : (!tutupStatus && (fase === 'aktif' || fase === 'toleransi') && (!kunciWaktu || awal) && !kurang.length);
    return {
      u: u, id: u.id, tipe: u.tipe, pemanasan: pem, nama: namaUnit_(u), judul: u.judul || '', bab: u.bab, pekan: u.pekan, wajib: wajib_(u),
      rilis: rilisMs, rilisTgl: rilisTgl, kunciWaktu: kunciWaktu, kunciProgres: kurang.length > 0, terbuka: terbuka, pesan: pesan, pesanProgres: pesanProgres,
      selesai: selesai(u), nilai: terbaik, dikerjakan: list.length, maks: maks, sisa: tes ? (maks ? Math.max(0, maks - list.length) : null) : null,
      posisi: prog[u.id] ? +prog[u.id].posisi_audio || 0 : 0, adaAudio: !!String(u.audio_url || '').trim(),
      selesaiMs: u.tipe === 'materi' ? (prog[u.id] && prog[u.id].selesai_pada ? tgl_ms_(prog[u.id].selesai_pada) : 0) : (list.length ? Math.min.apply(null, list.map(function (c) { return tgl_ms_(c.dikirim_pada); })) : 0),
      nilaiPertama: list.length ? +list.slice().sort(function (a, b) { return tgl_ms_(a.dikirim_pada) - tgl_ms_(b.dikirim_pada); })[0].nilai || 0 : null
    };
  });

  /* nilai akhir & status (unit pemanasan WAJIB dikecualikan) */
  var total = 0, bobotTotal = 0, rinci = {};
  Object.keys(at.bobot).forEach(function (tp) {
    var w = +at.bobot[tp] || 0, us = hasil.filter(function (x) { return !x.pemanasan && x.tipe === tp && x.wajib; });
    if (!w || !us.length) return;
    var rata = us.reduce(function (s, x) { return s + (x.nilai || 0); }, 0) / us.length;
    rinci[tp] = Math.round(rata * 10) / 10; total += w * rata; bobotTotal += w;
  });
  var nilaiAkhir = bobotTotal ? Math.round(total / bobotTotal * 10) / 10 : 0;
  var tesWajib = hasil.filter(function (x) { return !x.pemanasan && x.wajib && TIPE_TES.indexOf(x.tipe) >= 0; });
  var semua = tesWajib.length > 0 && tesWajib.every(function (x) { return x.dikerjakan > 0; });
  var habis = semua && tesWajib.every(function (x) { return x.maks && x.dikerjakan >= x.maks; });
  var status;
  if (tutupStatus) status = p.status;
  else if (semua && nilaiAkhir >= at.batas_lulus) status = 'lulus';
  else if (habis) status = 'tidak_lulus';
  else if (fase === 'tutup') status = semua ? 'tidak_lulus' : 'tidak_selesai';
  else status = fase === 'antre' || fase === 'bayar' ? 'menunggu' : fase;
  if (p.status === 'lulus' && !tutupStatus) status = 'lulus'; /* kelulusan tidak dicabut */

  var patch = {};
  if (status !== p.status) patch.status = status;
  if (String(nilaiAkhir) !== String(p.nilai_akhir)) patch.nilai_akhir = nilaiAkhir;
  if (status === 'lulus' && !p.tanggal_lulus) patch.tanggal_lulus = kini;
  var perluNomor = status === 'lulus' && !p.no_sertifikat;
  if ((Object.keys(patch).length || perluNomor) && !opsi.tanpaSimpan) kunciTulis_(function () {
    var b = baca_('Pendaftaran').filter(function (x) { return x.id === p.id; })[0]; if (!b) return;
    if (perluNomor && !b.no_sertifikat) patch.no_sertifikat = nomorSertifikat_(k, ak, b);
    ubah_('Pendaftaran', b, patch);
  });
  Object.keys(patch).forEach(function (x) { p[x] = patch[x]; });

  return { p: p, kelas: k, aturan: at, angkatan: ak, periode: per, pemanasan: pm, fase: fase, plus: plus, units: hasil, nilaiAkhir: nilaiAkhir, rinci: rinci, status: status, semuaTes: semua,
    lencana: per && !p.uji ? lencana_(hasil, at, status) : [] };
}

/* ================= lencana pencapaian =================
   Semua peserta bisa meraihnya (tidak bersaing), terlihat di Peringkat, dan sekali diraih tidak hilang.
   Dihitung dari data yang sudah ada: waktu selesai materi, waktu kirim tes, dan nilai. */
var LENCANA = [
  { id: 'mubakkir', ar: 'مُبَكِّر', nama: 'Mubakkir', arti: 'Bersegera', syarat: 'Menyimak 5 bab dalam 3 jam setelah materinya rilis', target: 5 },
  { id: 'istiqamah', ar: 'اِسْتِقَامَة', nama: 'Istiqamah', arti: 'Konsisten', syarat: 'Menyelesaikan bab tepat di hari rilisnya, 5 hari aktif berturut-turut', target: 5 },
  { id: 'tamam', ar: 'تَمَام', nama: 'Tamam', arti: 'Pekan tuntas', syarat: 'Semua materi dan tes satu pekan selesai sebelum pekan itu berakhir', target: 1, ulang: true },
  { id: 'kamil', ar: 'كَامِل', nama: 'Kamil', arti: 'Nilai sempurna', syarat: 'Meraih nilai 100 di tes harian, tes pekanan, atau ujian', target: 1, ulang: true },
  { id: 'khatam', ar: 'خَتْم', nama: 'Khatam', arti: 'Semua bab disimak', syarat: 'Menyimak seluruh materi dari bab pertama sampai terakhir', target: 0 },
  { id: 'najih', ar: 'نَاجِح', nama: 'Najih', arti: 'Lulus', syarat: 'Lulus kelas: semua tes dikerjakan dan nilai akhir mencapai batas lulus', target: 1 }
];
function lencana_(hasil, at, status) {
  var materi = hasil.filter(function (x) { return !x.pemanasan && x.tipe === 'materi' && x.wajib; }).sort(function (a, b) { return a.bab - b.bab; });
  var tes = hasil.filter(function (x) { return !x.pemanasan && x.wajib && TIPE_TES.indexOf(x.tipe) >= 0; });
  var tglWib = function (ms) { return tglDariMs_(ms); };
  /* Peserta Plus bisa menyimak sebelum jadwal. Supaya lencana tetap adil, bab itu dihitung selesai saat tes hariannya dikirim. */
  var tesBab = {}; tes.forEach(function (x) { if (x.tipe === 'tes_harian') tesBab[x.bab] = x.selesaiMs || 0; });
  var saatSelesai = function (x) { return x.selesaiMs && x.rilis && x.selesaiMs < x.rilis && x.tipe === 'materi' ? tesBab[x.bab] || 0 : x.selesaiMs; };
  // mubakkir: materi selesai <= 3 jam setelah rilis
  var awal = materi.filter(function (x) { var t = saatSelesai(x); return t && x.rilis && t - x.rilis <= 3 * 3600e3; }).length;
  // istiqamah: rantai bab yang selesai di hari rilisnya (berurutan menurut bab)
  var rantai = 0, terpanjang = 0;
  materi.forEach(function (x) { var t = saatSelesai(x); if (t && x.rilisTgl && tglWib(t) === x.rilisTgl) { rantai++; terpanjang = Math.max(terpanjang, rantai); } else if (!x.kunciWaktu) rantai = 0; });
  // tamam: pekan yang semua unit wajibnya selesai sebelum hari rilis terakhir pekan itu berakhir
  var pekan = {}; hasil.forEach(function (x) { if (!x.pemanasan && x.wajib && x.tipe !== 'ujian' && x.pekan) (pekan[x.pekan] = pekan[x.pekan] || []).push(x); });
  var tuntas = Object.keys(pekan).filter(function (pk) {
    var us = pekan[pk], akhir = us.reduce(function (m, x) { return x.rilisTgl > m ? x.rilisTgl : m; }, '');
    var batas = akhir ? akhirHari_(akhir) : 0;
    return batas && us.every(function (x) { return x.selesaiMs && x.selesaiMs <= batas; });
  }).length;
  var sempurna = tes.filter(function (x) { return x.nilai !== null && +x.nilai >= 100; }).length;
  var simak = materi.filter(function (x) { return x.selesai; }).length;
  var nilai = { mubakkir: awal, istiqamah: terpanjang, tamam: tuntas, kamil: sempurna, khatam: simak, najih: status === 'lulus' ? 1 : 0 };
  return LENCANA.map(function (l) {
    var target = l.id === 'khatam' ? materi.length : l.target, n = nilai[l.id];
    return { id: l.id, n: n, target: target, raih: target > 0 && n >= target, kali: l.ulang ? n : (n >= target ? 1 : 0) };
  });
}
/** Ringkasan untuk peringkat: hanya yang sudah diraih. */
function lencanaRaih_(ls) { return (ls || []).filter(function (x) { return x.raih; }).map(function (x) { return x.kali > 1 ? x.id + ':' + x.kali : x.id; }); }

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
  var ak = st.angkatan, per = st.periode, kini = Date.now(), pratinjau = st.p.uji === 'pratinjau';
  var units = st.units.map(function (x) {
    return { id: x.id, tipe: x.tipe, pemanasan: !!x.pemanasan, nama: x.nama, judul: x.judul, bab: x.bab, pekan: x.pekan, wajib: x.wajib, rilis: x.rilis, terbuka: x.terbuka, kunciWaktu: x.kunciWaktu,
      kunciProgres: x.kunciProgres, pesan: x.pesan, pesanProgres: x.pesanProgres, fase: st.fase, durasi: TIPE_TES.indexOf(x.tipe) >= 0 && x.tipe !== 'kuis_latihan' ? +st.aturan.durasi[x.tipe] || 0 : 0, selesai: x.selesai, nilai: x.nilai, dikerjakan: x.dikerjakan, maks: x.maks, sisa: x.sisa, adaAudio: x.adaAudio };
  });
  var materi = units.filter(function (x) { return !x.pemanasan && x.tipe === 'materi'; });
  var sisaU = units.filter(function (x) { return !x.pemanasan && x.wajib && !x.selesai; });
  var berikut = (st.plus ? sisaU.filter(function (x) { return x.terbuka; })[0] : null) || sisaU[0] || null;
  var lencanaDef = LENCANA.map(function (l) { return { id: l.id, ar: l.ar, nama: l.nama, arti: l.arti, syarat: l.syarat }; });
  var pmUnits = units.filter(function (x) { return x.pemanasan; }), pm = st.pemanasan, pemanasanObj = null;
  if (pmUnits.length && pm && st.fase !== 'antre' && st.fase !== 'bayar') {
    var pmM = pmUnits.filter(function (x) { return x.tipe === 'materi'; })[0] || null;
    var pmT = pmUnits.filter(function (x) { return x.tipe === 'tes_harian'; })[0] || null;
    var pmStatus = pratinjau || (kini >= pm.bukaMs && kini <= pm.tutupMs) ? 'buka' : (kini < pm.bukaMs ? 'belum' : 'tutup');
    var kend = ak ? baca_('Kendala').filter(function (r) { return r.id_akun === saya.id && r.angkatan === ak.id; })[0] || null : null;
    pemanasanObj = {
      status: pmStatus, bukaMs: pm.bukaMs, tutupMs: pm.tutupMs, bukaLabel: pm.bukaLabel, tutupLabel: pm.tutupLabel,
      materiId: pmM ? pmM.id : null, tesId: pmT ? pmT.id : null,
      materiSelesai: pmM ? pmM.selesai : false, tesSelesai: pmT ? pmT.dikerjakan > 0 : false,
      kendala: kend ? { pilihan: String(kend.pilihan || ''), isian: String(kend.isian || '') } : null
    };
  }
  var jp = jadwalPercobaan_(ak), percobaanObj = null;
  if (jp && !pratinjau && !st.p.uji && st.fase === 'aktif' && STATUS_IKUT.indexOf(st.status) >= 0 && kini >= jp.peringatanMs && kini <= jp.batasMs &&
    !units.some(function (x) { return !x.pemanasan && x.tipe === 'tes_harian' && x.dikerjakan > 0; })) percobaanObj = { batasLabel: jp.batasLabel, batasMs: jp.batasMs };
  var bukaU = pratinjau || bukaUlasan_(st.p, ak), ulasU = bukaU ? baca_('Ulasan').filter(function (u) { return u.pendaftaran_id === st.p.id; })[0] : null, setU = pengaturan_();
  var testimoniObj = bukaU ? { ada: !!ulasU, rating: ulasU ? +ulasU.rating || 0 : 0 } : null;
  var rekU = bukaU && setU.donasiAktif !== 'N' && !(+st.kelas.biaya > 0) ? infoRekening_() : null;
  var infakObj = rekU && (rekU.no || rekU.qris || rekU.danaNo) ? { pesan: setU.donasiPesan || '', rekening: rekU } : null;
  return { lencana: st.lencana, lencanaDef: lencanaDef, pemanasan: pemanasanObj, percobaan: percobaanObj, testimoni: testimoniObj, infak: infakObj,
    id: st.p.id, status: st.status, fase: st.fase, percobaanKe: +st.p.percobaan_ke || 1, nilaiAkhir: st.nilaiAkhir, nilaiSementara: nilaiSementara_(st), rinci: st.rinci, semuaTes: st.semuaTes,
    kelas: { id: st.kelas.id, kode: st.kelas.kode, nama: st.kelas.nama },
    aturan: { batasLulus: st.aturan.batas_lulus, bobot: st.aturan.bobot, kesempatan: st.aturan.kesempatan, jamRilis: st.aturan.jam_rilis },
    angkatan: ak ? { id: ak.id, nama: ak.nama, grup: st.fase === 'bayar' ? '' : (saya.jenis_kelamin === 'P' ? ak.link_grup_akhawat : ak.link_grup_ikhwan), diGrup: !!st.p.grup_pada, waGrup: String(st.p.wa_grup || '').replace(/\D/g, '') } : null,
    periode: per ? { mulai: per.mulai, mulaiMs: per.mulaiMs, mulaiLabel: labelTgl_(per.mulai, true), normal: per.normal, normalMs: per.normalMs, normalLabel: labelTgl_(per.normal, true),
      tol: per.tol, tolMs: per.tolMs, tolLabel: labelTgl_(per.tol, true) } : null,
    progres: { materi: materi.filter(function (x) { return x.selesai; }).length, totalMateri: materi.length },
    berikut: berikut ? berikut.id : null,
    plus: plusRingkas_(st),
    bayar: +st.kelas.biaya > 0 ? { biaya: +st.kelas.biaya, status: st.p.bayar_status || 'belum', catatan: st.p.bayar_catatan || '', rekening: st.fase === 'bayar' ? infoRekening_() : null } : null,
    units: units
  };
}

/* ================= aksi peserta ================= */
AKSI.bootstrap = function (d, saya) {
  var kini = Date.now(), ps = baca_('Pendaftaran').filter(function (p) { return p.akun_id === saya.id && (d.mode ? p.id === d.mode : !p.uji); });
  var kelasLulus = {};
  var daftar = ps.map(function (p) {
    var st = hitung_(p), ak = st.angkatan;
    return { id: p.id, kelasId: p.kelas_id, kelas: st.kelas.nama, angkatan: ak ? ak.nama : '', status: st.status, nilaiAkhir: st.nilaiAkhir, percobaanKe: +p.percobaan_ke || 1, tanggalDaftar: +p.tanggal_daftar || 0 };
  }).sort(function (a, b) { return b.tanggalDaftar - a.tanggalDaftar; });
  var ikut = daftar.filter(function (x) { return STATUS_IKUT.indexOf(x.status) >= 0; });
  daftar.forEach(function (x) { if (x.status === 'lulus') kelasLulus[x.kelasId] = x.kelas; });
  var setB = pengaturan_();
  var out = { linkInfo: setB.linkInfo || '', linkPanduan: setB.linkPanduan || '', kontakWa: setB.kontakWa || '', sosmed: setB.sosmed || '', fbUrl: setB.fbUrl || '', ytUrl: setB.ytUrl || '', kelasLulus: Object.keys(kelasLulus).map(function (k) { return kelasLulus[k]; }),
    aplikasi: NAMA_APP, versi: VERSI, saya: akunPublik_(saya), pendaftaran: daftar, sedangIkut: ikut.length > 0,
    kelas: kelasAktif_().map(function (k) { var ak = angkatanTujuan_(k.id, kini); return { id: k.id, kode: k.kode, nama: k.nama, deskripsi: k.deskripsi, biaya: +k.biaya || 0, buka: adaAngkatanBuka_(k.id), angkatan: ak ? { nama: ak.nama, label: labelTgl_(tgl_(ak.tanggal_mulai), true) } : null }; })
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
  return { id: x.id, nama: x.nama, judul: x.judul, pemanasan: !!x.pemanasan, konten: String(x.u.konten || ''), adaAudio: x.adaAudio, audioVer: x.adaAudio ? hashPendek_(String(x.u.audio_url || '')) : '', posisi: x.posisi, selesai: x.selesai,
    berikut: (st.units.filter(function (y) { return y.tipe === 'tes_harian' && !!y.pemanasan === !!x.pemanasan && String(y.bab) === String(x.bab); })[0] || {}).id || null };
};
/** Sidik pendek sebuah teks: dipakai HP untuk tahu kapan audio yang tersimpan perlu diunduh ulang. */
function hashPendek_(t) { var x = 5381; for (var i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0; return x.toString(36); }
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
    if (r) { if (+r.posisi_audio !== pos) ubah_('Progres', r, { posisi_audio: pos }, true); }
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
/** Kuis latihan: urutan soal dan pilihan diacak setiap kali main (benih = token percobaan).
    Pilihan TIDAK diacak bila ada pilihan yang merujuk posisi/pilihan lain ("semua benar", "A dan B", "di atas", …).
    Jawaban memakai id pilihan (A–F), jadi penilaian tidak berubah; huruf yang tampil mengikuti urutan baru. */
var POLA_OPSI_TETAP = /(semua|tidak ada|bukan salah satu|di atas|di bawah)\b|\b[A-F]\s*(,|dan|&|\+|atau)\s*[A-F]\b/i;
function acakKuis_(soal, benih) {
  return acak_(soal, benih).map(function (s) {
    if ((s.tipe === 'pg' || s.tipe === 'pgb') && Array.isArray(s.opsi) && s.opsi.length > 2 && !s.opsi.some(function (o) { return POLA_OPSI_TETAP.test(o.teks); })) {
      var c = {}; for (var x in s) c[x] = s[x]; c.opsi = acak_(s.opsi, benih + s.id); return c;
    }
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
/** Nilai satu pengerjaan (0–100, satu desimal). Dipakai saat kirim tes dan saat admin menilai ulang. */
function skorTes_(soal, jw) {
  var skor = 0, maks = 0, benar = 0, dinilai = 0;
  soal.forEach(function (s) {
    var f = nilaiSoal_(s, jw[s.id]);
    if (f === null) return;
    dinilai++; maks += s.poin; skor += f * s.poin; if (f >= 1) benar++;
  });
  return { nilai: maks ? Math.round(skor / maks * 1000) / 10 : 0, benar: benar, dinilai: dinilai };
}
function tesUnit_(d, saya, lewatiCekSisa, bolehLewatMasa) {
  var p = pendaftaranSaya_(saya, d.pid), st = hitung_(p), x = unitDari_(st, d.unitId);
  if (TIPE_TES.indexOf(x.tipe) < 0) throw Galat('Unit ini bukan tes.');
  /* Tes yang sudah dimulai sebelum masa angkatan berakhir (pukul 24.00 hari terakhir) tetap boleh dikirim
     selama waktunya belum habis, walaupun pengirimannya lewat tengah malam. */
  var lewatMasa = bolehLewatMasa && !x.terbuka && st.fase === 'tutup' && st.periode && (function () {
    var r = berjalan_(p.id, x.id); return r && (+r.mulai_pada || 0) <= st.periode.tolMs;
  })();
  if (!lewatMasa) wajibTerbuka_(x);
  if (!lewatiCekSisa && x.maks && x.dikerjakan >= x.maks) throw Galat('Kesempatan mengerjakan ' + x.nama + ' sudah habis.', 'HABIS');
  var soal = paket_(paketPeserta_(x.u, p));
  if (!soal.length) throw Galat('Soal ' + x.nama + ' belum disiapkan. Mohon tunggu, insyaallah segera.');
  return { p: p, st: st, x: x, soal: soal };
}
/* ---------- tes dengan batas waktu (dihitung di server) ---------- */
function batasMs_(t) { return (+t.st.aturan.durasi[t.x.tipe] || 0) * 60e3; }
function berjalan_(pid, unitId) { return baca_('Percobaan').filter(function (r) { return r.pendaftaran_id === pid && r.unit_id === unitId && (r.dikirim_pada === '' || r.dikirim_pada === undefined); })[0] || null; }
/** Pengerjaan yang ditinggal sampai lewat waktu (dan masa tenggang) ditutup dengan nilai 0. */
function tutupKedaluwarsa_(t) {
  var r = berjalan_(t.p.id, t.x.id), bt = batasMs_(t);
  if (r && bt && Date.now() > (+r.mulai_pada || 0) + bt + TENGGANG_MS) {
    ubah_('Percobaan', r, { nilai: 0, jawaban_json: '{"_":"waktu habis, jawaban tidak terkirim"}', dikirim_pada: (+r.mulai_pada || 0) + bt, durasi: Math.round(bt / 1000) });
    MEMO = {}; return true;
  }
  return false;
}
function sisaDetik_(r, bt) { return bt ? Math.max(0, Math.round(((+r.mulai_pada || 0) + bt - Date.now()) / 1000)) : null; }
/* Membuka info tes tidak memakai kunci tulis, kecuali ada pengerjaan lewat waktu yang harus ditutup. */
AKSI.tesInfo = function (d, saya) {
  var info = function (t) {
    var x = t.x, r = berjalan_(t.p.id, x.id), bt = batasMs_(t);
    if (!r && x.maks && x.dikerjakan >= x.maks) throw Galat('Kesempatan mengerjakan ' + x.nama + ' sudah habis.', 'HABIS');
    return { id: x.id, nama: x.nama, judul: x.judul, jumlah: t.soal.length, ke: r ? +r.ke : x.dikerjakan + 1, maks: x.maks, terbaik: x.nilai, durasiMenit: bt / 60e3, bolehBahas: !r && bolehBahas_(t),
      berjalan: r ? { sisaDetik: sisaDetik_(r, bt) } : null };
  };
  var t = tesUnit_(d, saya, true), r = berjalan_(t.p.id, t.x.id), bt = batasMs_(t);
  if (!(r && bt && Date.now() > (+r.mulai_pada || 0) + bt + TENGGANG_MS)) return info(t);
  return kunciTulis_(function () {
    var t2 = tesUnit_(d, saya, true);
    if (tutupKedaluwarsa_(t2)) t2 = tesUnit_(d, saya, true);
    return info(t2);
  });
};
/* ---------- pembahasan tes: terbuka bila kesempatan habis, pernah bernilai 100, atau Pemanasan ---------- */
function percobaanTerkirim_(pid, unitId) { return baca_('Percobaan').filter(function (r) { return r.pendaftaran_id === pid && r.unit_id === unitId && r.dikirim_pada !== '' && r.dikirim_pada !== undefined; }); }
function bolehBahas_(t) {
  var semua = percobaanTerkirim_(t.p.id, t.x.id);
  if (!semua.length) return false;
  return !!t.x.pemanasan || (t.x.maks && t.x.dikerjakan >= t.x.maks) || semua.some(function (r) { return +r.nilai >= 100; });
}
function teksJawaban_(s, j) {
  if (j === undefined || j === null || j === '' || (Array.isArray(j) && !j.length)) return '';
  var opsi = function (id) { var o = (s.opsi || []).filter(function (x) { return x.id === id; })[0]; return o ? id + '. ' + o.teks : id; };
  if (s.tipe === 'pg') return opsi(j);
  if (s.tipe === 'pgb') return (Array.isArray(j) ? j : [j]).map(opsi).join('\n');
  if (s.tipe === 'bs') return j === 'B' ? 'Benar' : 'Salah';
  if (s.tipe === 'jodoh') {
    var ki = {}, ka = {}; (s.opsi.kiri || []).forEach(function (x) { ki[x.id] = x.teks; }); (s.opsi.kanan || []).forEach(function (x) { ka[x.id] = x.teks; });
    return Object.keys(j || {}).filter(function (k) { return ki[k]; }).map(function (k) { return ki[k] + ' → ' + (ka[j[k]] || '-'); }).join('\n');
  }
  return String(j);
}
/** Rincian satu pengerjaan per soal: jawaban, kunci, skor, pembahasan. */
function rincianPercobaan_(soal, r) {
  var jw = {}; try { jw = JSON.parse(r.jawaban_json || '{}') || {}; } catch (e) { jw = {}; }
  return { ke: +r.ke, nilai: +r.nilai, waktu: +r.dikirim_pada || 0, durasi: +r.durasi || 0, habisWaktu: !!jw._, soal: soal.map(function (s) {
    var j = jw[s.id], f = nilaiSoal_(s, j);
    var kunci = s.tipe === 'uraian' ? '' : s.tipe === 'isian' ? (s.kunci || []).join(' / ') : teksJawaban_(s, s.kunci);
    return { teks: s.teks, tipe: s.tipe, jawaban: teksJawaban_(s, j), kunci: kunci, skor: f, pembahasan: s.pembahasan || '' };
  }) };
}
AKSI.tesPembahasan = function (d, saya) {
  var t = tesUnit_(d, saya, true, true), x = t.x;
  if (berjalan_(t.p.id, x.id)) throw Galat('Selesaikan dulu pengerjaan yang sedang berjalan.');
  if (!bolehBahas_(t)) throw Galat('Pembahasan terbuka setelah semua kesempatan dipakai, atau bila nilai Anda 100.', 'BELUM');
  percobaanLengkap_();
  var semua = percobaanTerkirim_(t.p.id, x.id).sort(function (a, b) { return (+a.ke || 0) - (+b.ke || 0) || (+a.dikirim_pada || 0) - (+b.dikirim_pada || 0); });
  var pilih = semua.filter(function (r) { return +r.ke === +d.ke; })[0] || semua[semua.length - 1];
  var rc = rincianPercobaan_(t.soal, pilih);
  return { nama: x.nama, judul: x.judul, ke: rc.ke, nilai: rc.nilai, terbaik: x.nilai, sisa: x.sisa, habisWaktu: rc.habisWaktu, soal: rc.soal,
    percobaan: semua.map(function (r) { return { ke: +r.ke, nilai: +r.nilai }; }) };
};
adminAksi_('adminJawabanPeserta', function (d) {
  var p = pendaftaranAdmin_(d.pid), u = baca_('Unit').filter(function (x) { return x.id === d.unitId; })[0];
  if (!u) throw Galat('Tes tidak ditemukan.');
  percobaanLengkap_();
  var soal = paket_(paketPeserta_(u, p)), semua = percobaanTerkirim_(p.id, u.id).sort(function (a, b) { return (+a.ke || 0) - (+b.ke || 0); });
  if (!semua.length) throw Galat('Belum ada pengerjaan untuk tes ini.');
  return { nama: namaUnit_(u), judul: u.judul || '', percobaan: semua.map(function (r) { return rincianPercobaan_(soal, r); }) };
});
AKSI.tesMulai = function (d, saya) {
  return kunciTes_(function () {
    var t = tesUnit_(d, saya, true);
    if (tutupKedaluwarsa_(t)) t = tesUnit_(d, saya, true);
    var x = t.x, r = berjalan_(t.p.id, x.id), bt = batasMs_(t);
    if (!r) {
      if (x.maks && x.dikerjakan >= x.maks) throw Galat('Kesempatan mengerjakan ' + x.nama + ' sudah habis.', 'HABIS');
      r = { id: idBaru_('C'), pendaftaran_id: t.p.id, unit_id: x.id, ke: x.dikerjakan + 1, nilai: '', jawaban_json: '', dikirim_pada: '', mulai_pada: Date.now(), durasi: '' };
      tambah_('Percobaan', r);
    }
    return { id: x.id, nama: x.nama, judul: x.judul, ke: +r.ke, maks: x.maks, terbaik: x.nilai, sisaDetik: sisaDetik_(r, bt), durasiMenit: bt / 60e3, soal: t.soal.map(untukPeserta_) };
  });
};
AKSI.tesKirim = function (d, saya) {
  var jw = d.jawaban && typeof d.jawaban === 'object' ? d.jawaban : {};
  if (JSON.stringify(jw).length > 60000) throw Galat('Jawaban terlalu panjang.');
  return kunciTes_(function () {
    var t = tesUnit_(d, saya, true, true), x = t.x, r = berjalan_(t.p.id, x.id), bt = batasMs_(t), kini = Date.now();
    if (!r) throw Galat('Pengerjaan ini sudah dikirim atau belum dimulai. Buka tesnya lagi.', 'TIDAK_ADA');
    var mulai = +r.mulai_pada || kini;
    if (bt && kini > mulai + bt + TENGGANG_MS) { tutupKedaluwarsa_(t); throw Galat('Waktu pengerjaan sudah habis lebih dari 5 menit lalu, jadi jawaban tidak bisa diterima.', 'HABIS_WAKTU'); }
    var sk = skorTes_(t.soal, jw), nilai = sk.nilai, benar = sk.benar, dinilai = sk.dinilai;
    var simpan = {}; t.soal.forEach(function (s) { if (jw[s.id] !== undefined) simpan[s.id] = jw[s.id]; });
    var durasi = Math.round(Math.min(kini - mulai, bt || Infinity) / 1000);
    ubah_('Percobaan', r, { nilai: nilai, jawaban_json: JSON.stringify(simpan), dikirim_pada: kini, durasi: durasi });
    var st = hitung_(baca_('Pendaftaran').filter(function (y) { return y.id === t.p.id; })[0]), x2 = unitDari_(st, x.id);
    return { bolehBahas: !!x2.pemanasan || !!(x2.maks && x2.dikerjakan >= x2.maks) || nilai >= 100 || +x2.nilai >= 100, nilai: nilai, benar: benar, jumlah: dinilai, durasi: durasi, terbaik: x2.nilai, ke: x2.dikerjakan, sisa: x2.sisa, maks: x2.maks, pemanasan: !!x2.pemanasan, status: st.status, nilaiAkhir: st.nilaiAkhir, beranda: ringkas_(st, saya) };
  });
};

AKSI.riwayat = function (d, saya) {
  return baca_('Pendaftaran').filter(function (p) { return p.akun_id === saya.id && (d.mode ? p.id === d.mode : !p.uji); }).map(function (p) {
    var st = hitung_(p), per = st.periode;
    return { id: p.id, kelas: st.kelas.nama, kode: st.kelas.kode, angkatan: st.angkatan ? st.angkatan.nama : 'Daftar tunggu', percobaanKe: +p.percobaan_ke || 1, status: st.status,
      nilaiAkhir: st.nilaiAkhir, nilaiSementara: nilaiSementara_(st), rinciSementara: rinciSementara_(st).rinci, rinci: st.rinci, mulai: per ? per.mulai : '', tanggalDaftar: +p.tanggal_daftar || 0, tanggalLulus: +p.tanggal_lulus || 0, noSertifikat: p.no_sertifikat || '' };
  }).sort(function (a, b) { return b.tanggalDaftar - a.tanggalDaftar; });
};

/* ================= menu Sheet ================= */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('KHOBAR')
    .addItem('Siapkan Sheet (sekali)', 'siapkanSheet')
    .addItem('Terapkan perubahan sekarang', 'bersihkanCacheMenu')
    .addItem('Atur ulang password peserta…', 'resetPasswordMenu')
    .addItem('Periksa & perbaiki format nomor WA', 'perbaikiNoWaMenu')
    .addItem('Pulihkan nomor WA dari salinan versi lama…', 'pulihkanNoWaMenu')
    .addItem('Rampingkan data…', 'rampingkanDataMenu')
    .addItem('Pasang pengingat otomatis (notifikasi HP)', 'pasangPengingatMenu')
    .addItem('Pasang cadangan harian…', 'pasangCadanganMenu')
    .addToUi();
}
function bersihkanCacheMenu() { bersihkanCache(); SpreadsheetApp.getActive().toast('Perubahan di Sheet sudah berlaku di aplikasi.', 'KHOBAR'); }
function resetPasswordMenu() {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt('Atur ulang password', 'Nomor WA peserta:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var wa = normalWa_(r.getResponseText()), a = baca_('Akun', true).filter(function (x) { return normalWa_(x.no_wa) === wa; })[0];
  if (!a) return ui.alert('Nomor ' + wa + ' tidak ditemukan.');
  var pw = String(Math.floor(100000 + Math.random() * 900000));
  ubah_('Akun', a, { sandi_hash: buatHash_(pw) });
  putuskanSesi_(a.id);
  ui.alert('Password baru untuk ' + a.nama + ': ' + pw + '\n\nKirimkan ke peserta lewat WA. Peserta bisa menggantinya di menu Profil.');
}

/** Buat tab yang belum ada, lalu isi kelas Pengantar Ilmu Sharaf bila tab Kelas masih kosong. */
function siapkanSheet() {
  mulaiPermintaan_();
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
  MEMO = {}; mulaiPermintaan_();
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

/** Susun unit otomatis untuk kelas baru, pola sama dengan Pengantar Ilmu Sharaf:
    tiap pekan beberapa bab (materi + tes harian per hari aktif), hari aktif terakhir pekan itu kuis latihan + tes pekanan,
    lalu ujian akhir di hari aktif pertama sesudah pekan terakhir. */
function susunUnit_(k, o) {
  var at = aturan_(k), hariPekan = Math.max(1, at.hari_aktif.length), nBab = angka_(o.bab, 1, 200, 20), per = angka_(o.perPekan, 1, hariPekan, Math.min(5, hariPekan));
  var nPekan = Math.ceil(nBab / per), kd = k.kode, n2 = function (n) { return ('0' + n).slice(-2); }, baris = [], urut = 0;
  for (var pk = 1; pk <= nPekan; pk++) {
    var awal = (pk - 1) * per + 1, akhir = Math.min(nBab, pk * per), hariAkhir = (pk - 1) * hariPekan + hariPekan;
    for (var bab = awal; bab <= akhir; bab++) {
      var hk = (pk - 1) * hariPekan + (bab - awal + 1);
      baris.push([kd + '-M' + n2(bab), k.id, ++urut, 'materi', hk, pk, bab, 'Bab ' + bab, '', '', '', 'Y']);
      baris.push([kd + '-TH' + n2(bab), k.id, ++urut, 'tes_harian', hk, pk, bab, 'Tes harian Bab ' + bab, '', '', kd + '-TH' + n2(bab), 'Y']);
    }
    if (o.kuis !== false) baris.push([kd + '-KL' + pk, k.id, ++urut, 'kuis_latihan', hariAkhir, pk, '', 'Kuis latihan ' + pk, '', '', kd + '-KL' + pk, 'N']);
    if (o.pekanan !== false) baris.push([kd + '-TP' + pk, k.id, ++urut, 'tes_pekanan', hariAkhir, pk, '', 'Tes pekanan ' + pk + " (muraja'ah Bab " + awal + (akhir > awal ? '–' + akhir : '') + ')', '', '', kd + '-TP' + pk, 'Y']);
  }
  if (o.ujian !== false) baris.push([kd + '-UA', k.id, ++urut, 'ujian', nPekan * hariPekan + 1, nPekan + 1, '', 'Ujian akhir', '', '', kd + '-UA', 'Y']);
  var sh = lembar_('Unit'), kol = kepala_('Unit');
  sh.getRange(sh.getLastRow() + 1, 1, baris.length, kol.length).setValues(baris.map(function (b) { return kol.map(function (c) { var i = TABEL.Unit.indexOf(c); return i >= 0 ? b[i] : ''; }); }));
  delete MEMO.Unit;
  return { unit: baris.length, pekan: nPekan };
}
adminAksi_('adminKelasSusun', function (d) {
  var r = kunciTulis_(function () {
    var k = baca_('Kelas').filter(function (x) { return x.id === d.id; })[0];
    if (!k) throw Galat('Kelas tidak ditemukan.');
    if (baca_('Unit', true).some(function (u) { return u.kelas_id === k.id; })) throw Galat('Kelas ini sudah punya unit. Susun otomatis hanya untuk kelas yang masih kosong.');
    return susunUnit_(k, d.susun || {});
  });
  bersihkanCache();
  return r;
});

/* ================= kuis latihan (tidak disimpan, tidak memengaruhi nilai) ================= */
function teksKunci_(s) {
  var opsi = function (id) { var o = (s.opsi || []).filter(function (x) { return x.id === id; })[0]; return o ? id + '. ' + o.teks : id; };
  if (s.tipe === 'pg') return opsi(s.kunci);
  if (s.tipe === 'pgb') return s.kunci.map(opsi).join('; ');
  if (s.tipe === 'bs') return s.kunci === 'B' ? 'Benar' : 'Salah';
  if (s.tipe === 'isian') return s.kunci[0] || '';
  if (s.tipe === 'jodoh') return s.opsi.kiri.map(function (k) { var r = s.opsi.kanan.filter(function (x) { return x.id === s.kunci[k.id]; })[0]; return k.teks + ' = ' + (r ? r.teks : ''); }).join('; ');
  return '';
}
function nilaiKuis_(t, jw) {
  var skor = 0, maks = 0, benar = 0, dinilai = 0, ulas = [];
  t.soal.forEach(function (s) {
    var f = nilaiSoal_(s, jw[s.id]);
    if (f === null) return;
    dinilai++; maks += s.poin; skor += f * s.poin; if (f >= 1) benar++;
    ulas.push({ id: s.id, skor: f, kunci: teksKunci_(s), pembahasan: s.pembahasan });
  });
  return { kuis: true, nilai: maks ? Math.round(skor / maks * 1000) / 10 : 0, benar: benar, jumlah: dinilai, ulas: ulas, sisa: null };
}

/* ================= admin (Fase 2) ================= */
function wajibAdmin_(saya) { if (!isAdmin_(saya)) throw Galat('Khusus admin.'); }
function adminAksi_(nama, fn) { AKSI[nama] = function (d, saya, token) { wajibAdmin_(saya); return fn(d, saya, token); }; }
function teks_(v) { return String(v === undefined || v === null ? '' : v).trim(); }

/** Ringkasan satu peserta untuk dashboard angkatan. */
function barisPeserta_(p, akun) {
  var st = hitung_(p), a = akun[p.akun_id] || {}, u = st.units.filter(function (x) { return !x.pemanasan; });
  var materi = u.filter(function (x) { return x.tipe === 'materi'; });
  var babSelesai = materi.filter(function (x) { return x.selesai; }), babRilis = materi.filter(function (x) { return !x.kunciWaktu; }).length;
  var tesWajib = u.filter(function (x) { return x.wajib && TIPE_TES.indexOf(x.tipe) >= 0; });
  var belum = tesWajib.filter(function (x) { return !x.dikerjakan; });
  var berjalan = st.fase === 'aktif' || st.fase === 'toleransi';
  return { pid: p.id, akunId: a.id, nama: a.nama || '(akun terhapus)', namaSertifikat: a.nama_sertifikat || '', jk: a.jenis_kelamin, wa: String(a.no_wa || ''), kota: a.kota || '', email: a.email || '', waTidakAktif: !!a.wa_tidak_aktif,
    pengalaman: a.pengalaman_belajar || '', status: st.status, fase: st.fase, nilaiAkhir: st.nilaiAkhir, rinci: st.rinci, percobaanKe: +p.percobaan_ke || 1,
    babTerakhir: babSelesai.length ? Math.max.apply(null, babSelesai.map(function (x) { return +x.bab || 0; })) : 0, babSelesai: babSelesai.length, totalBab: materi.length,
    tertinggal: berjalan && STATUS_IKUT.indexOf(st.status) >= 0 ? Math.max(0, babRilis - babSelesai.length) : 0,
    tinggalUjian: belum.length === 1 && belum[0].tipe === 'ujian', tesSelesai: tesWajib.length - belum.length, totalTes: tesWajib.length,
    batasKhusus: tgl_(p.batas_khusus), tanggalDaftar: +p.tanggal_daftar || 0, tanggalLulus: +p.tanggal_lulus || 0,
    plus: String(p.plus_status || ''), bayar: +st.kelas.biaya > 0 ? (p.bayar_status || 'belum') : '', bayarCatatan: p.bayar_catatan || '', saran: saranPengingat_(st, babRilis, babSelesai.length, p), babTerbuka: babRilis,
    tesBerikut: (u.filter(function (x) { return x.wajib && TIPE_TES.indexOf(x.tipe) >= 0 && x.terbuka && !x.dikerjakan; })[0] || {}).nama || '',
    grupPada: grupPada_(p), grupManual: String(p.grup_pada || '').indexOf('m') === 0, waGrup: String(p.wa_grup || '').replace(/\D/g, ''),
    tesHarian: u.filter(function (x) { return x.tipe === 'tes_harian' && x.dikerjakan > 0; }).length,
    mulaiLabel: st.periode ? labelTgl_(st.periode.mulai, true) : '', tolLabel: st.periode ? labelTgl_(st.periode.tol, true) : '', normalLabel: st.periode ? labelTgl_(st.periode.normal, true) : '', adaUlasan: baca_('Ulasan').some(function (u) { return u.pendaftaran_id === p.id; }) };
}
function petaAkun_() { var m = {}; baca_('Akun').forEach(function (a) { m[a.id] = a; }); return m; }
function angkatanPublik_(ak) {
  var k = baca_('Kelas').filter(function (x) { return x.id === ak.kelas_id; })[0] || {}, at = aturan_(k), mulai = tgl_(ak.tanggal_mulai);
  var per = mulai ? periode_({}, ak, at) : null, pm = jadwalPemanasan_(ak);
  return { id: ak.id, kelasId: ak.kelas_id, kelasKode: k.kode || ak.kelas_id, kelas: k.nama || ak.kelas_id, nama: ak.nama, mulai: mulai, mulaiLabel: mulai ? labelTgl_(mulai, true) : 'belum diisi',
    batasNormal: tgl_(ak.batas_normal), batasToleransi: tgl_(ak.batas_toleransi), daftarBuka: tgl_(ak.daftar_buka), daftarTutup: tgl_(ak.daftar_tutup), masaDaftar: masaDaftar_(ak, Date.now()), normalLabel: per ? labelTgl_(per.normal, true) : '', tolLabel: per ? labelTgl_(per.tol, true) : '',
    periode: per ? { mulai: per.mulai, mulaiMs: per.mulaiMs, normal: per.normal, normalMs: per.normalMs, tol: per.tol, tolMs: per.tolMs } : null,
    percobaan: (function (jp) { return jp ? { batasMs: jp.batasMs, batasLabel: jp.batasLabel, lewat: jp.lewat, ahadMs: jp.ahadMs, ahadLabel: jp.ahadLabel } : null; })(jadwalPercobaan_(ak)),
    pemanasanBuka: pm.buka, pemanasanTutup: pm.tutup, pemanasanBukaLabel: pm.bukaLabel, pemanasanTutupLabel: pm.tutupLabel,
    grupIkhwan: ak.link_grup_ikhwan || '', grupAkhawat: ak.link_grup_akhawat || '', status: String(ak.status || 'draf').toLowerCase(), kuota: kuota_(ak), terisi: isiAngkatan_(ak), kuotaJk: kuotaDipisah_(ak), kuotaL: angkaKuota_(ak.kuota_l), kuotaP: angkaKuota_(ak.kuota_p), info: infoKuota_(ak),
    fase: !per ? 'draf' : Date.now() < per.mulaiMs ? 'menunggu' : Date.now() <= per.normalMs ? 'aktif' : Date.now() <= per.tolMs ? 'toleransi' : 'selesai' };
}
AKSI.adminRingkas = function (d, saya) {
  wajibAdmin_(saya);
  var ps = pendNyata_();
  return {
    urlSheet: ss_().getUrl(), akun: baca_('Akun').filter(function (a) { return !isAdmin_(a); }).length,
    plusMenunggu: ps.filter(function (p) { return p.plus_status === 'menunggu' && STATUS_TUTUP.indexOf(p.status) < 0; }).length,
    antre: ps.filter(function (p) { return !p.angkatan_id && STATUS_TUTUP.indexOf(p.status) < 0; }).length,
    kelas: baca_('Kelas').map(function (k) { return { id: k.id, nama: k.nama, kode: k.kode }; }),
    angkatan: baca_('Angkatan').map(function (ak) {
      var o = angkatanPublik_(ak), n = {};
      var anggota = ps.filter(function (p) { return p.angkatan_id === ak.id; });
      anggota.forEach(function (p) { var s = p.status || 'menunggu'; n[s] = (n[s] || 0) + 1; });
      var aktif = anggota.filter(function (p) { return STATUS_TUTUP.indexOf(p.status) < 0; });
      o.jumlah = aktif.length; o.perStatus = n; o.diGrup = aktif.filter(function (p) { return p.grup_pada; }).length;
      return o;
    }).sort(function (a, b) { return (b.mulai || '9') < (a.mulai || '9') ? -1 : 1; })
  };
};
adminAksi_('adminAngkatan', function (d) {
  var ak = baca_('Angkatan').filter(function (x) { return x.id === d.id; })[0];
  if (!ak) throw Galat('Angkatan tidak ditemukan.');
  var akun = petaAkun_();
  var peserta = pendNyata_().filter(function (p) { return p.angkatan_id === ak.id && STATUS_TUTUP.indexOf(p.status) < 0; }).map(function (p) { return barisPeserta_(p, akun); });
  var lain = baca_('Angkatan').filter(function (x) { return x.kelas_id === ak.kelas_id && x.id !== ak.id; }).map(function (x) { return { id: x.id, nama: x.nama, mulai: tgl_(x.tanggal_mulai) }; });
  var tpl = {}, set = pengaturan_(); Object.keys(set).forEach(function (k) { if (k.indexOf('tpl_') === 0) tpl[k.slice(4)] = set[k]; });
  var adaPemanasan = baca_('Unit').some(function (u) { return u.kelas_id === ak.kelas_id && isPemanasan_(u); });
  var keluar = pendNyata_().filter(function (p) { return p.angkatan_id === ak.id && p.keluar_pada; }).map(function (p) {
    var a = akun[p.akun_id] || {}, t = tahanAkun_(a)['*'] || {};
    return { pid: p.id, akunId: a.id, nama: a.nama || '(akun terhapus)', jk: a.jenis_kelamin, kota: a.kota || '', wa: String(a.no_wa || ''), waGrup: String(p.wa_grup || '').replace(/\D/g, ''),
      keluarPada: +p.keluar_pada || 0, keluarGrup: +p.keluar_grup || 0, alasan: p.keluar_alasan || '', tahan: +t.n || 0 };
  }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
  return { angkatan: angkatanPublik_(ak), peserta: peserta.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }), angkatanLain: lain, template: tpl, kodeHadir: kodeHadir_(ak), adaPemanasan: adaPemanasan, dikeluarkan: keluar };
});
/* ---------- progres per bab (admin): berapa yang sudah menyimak & mengerjakan tes, dan siapa yang belum ---------- */
adminAksi_('adminProgresBab', function (d) {
  var ak = baca_('Angkatan').filter(function (x) { return x.id === d.id; })[0];
  if (!ak) throw Galat('Angkatan tidak ditemukan.');
  var pend = pendNyata_().filter(function (p) { return p.angkatan_id === ak.id && STATUS_TUTUP.indexOf(p.status) < 0; }), ada = {};
  pend.forEach(function (p) { ada[p.id] = 1; });
  var simak = {}, terbaik = {};
  baca_('Progres').forEach(function (r) { if (ada[r.pendaftaran_id] && r.selesai_pada) simak[r.pendaftaran_id + '|' + r.unit_id] = 1; });
  baca_('Percobaan').forEach(function (r) {
    if (!ada[r.pendaftaran_id] || r.dikirim_pada === '' || r.dikirim_pada === undefined) return;
    var k = r.pendaftaran_id + '|' + r.unit_id, n = +r.nilai || 0; if (!(k in terbaik) || n > terbaik[k]) terbaik[k] = n;
  });
  /* jadwal rilis sama untuk satu angkatan: diambil dari perhitungan satu peserta */
  var jadwal = {};
  if (pend.length) { try { hitung_(pend[0]).units.forEach(function (x) { jadwal[x.id] = { rilis: x.rilis, kunci: x.kunciWaktu, tgl: x.rilisTgl }; }); } catch (e) {} }
  var info = function (u) {
    var j = jadwal[u.id] || {};
    return { terbuka: !j.kunci && !!j.rilis, label: j.rilis ? labelTgl_(j.tgl, true).replace(/ \d{4}$/, '') + ', ' + labelJam_(j.rilis) : '' };
  };
  var hitungTes = function (u) {
    var sudah = [], belum = [], jml = 0;
    pend.forEach(function (p) { var k = p.id + '|' + u.id; if (k in terbaik) { sudah.push(p.id); jml += terbaik[k]; } else belum.push(p.id); });
    return { id: u.id, n: sudah.length, rata: sudah.length ? Math.round(jml / sudah.length * 10) / 10 : null, belum: belum };
  };
  var units = unitKelas_(ak.kelas_id).filter(function (u) { return !isPemanasan_(u); }), baris = [], perBab = {};
  units.forEach(function (u) {
    if (u.tipe === 'materi' || u.tipe === 'tes_harian') {
      var b = perBab[u.bab];
      if (!b) { b = perBab[u.bab] = { jenis: 'bab', nama: 'Bab ' + u.bab, judul: '', bab: +u.bab || 0 }; baris.push(b); }
      if (u.tipe === 'materi') {
        var bs = []; pend.forEach(function (p) { if (!simak[p.id + '|' + u.id]) bs.push(p.id); });
        b.materi = { id: u.id, n: pend.length - bs.length, belum: bs }; b.judul = u.judul || b.judul; var inf = info(u); b.terbuka = inf.terbuka; b.buka = inf.label;
      } else b.tes = hitungTes(u);
    } else if (u.tipe === 'tes_pekanan' || u.tipe === 'ujian') {
      var x = info(u);
      baris.push({ jenis: u.tipe, nama: namaUnit_(u), judul: u.judul || '', terbuka: x.terbuka, buka: x.label, tes: hitungTes(u) });
    }
  });
  /* siapa yang belum hanya dikirim untuk unit yang sudah terbuka (supaya ringan) */
  baris.forEach(function (b) {
    if (b.terbuka) {
      if (b.jenis === 'bab' && b.materi && b.tes) { var m = {}; b.materi.belum.forEach(function (id) { m[id] = 1; }); b.tes.belum = b.tes.belum.filter(function (id) { return !m[id]; }); }
      return;
    }
    if (b.materi) b.materi.belum = []; if (b.tes) b.tes.belum = [];
  });
  return { jumlah: pend.length, baris: baris };
});
adminAksi_('adminPeserta', function (d) {
  var p = baca_('Pendaftaran').filter(function (x) { return x.id === d.pid; })[0];
  if (!p) throw Galat('Data pendaftaran tidak ditemukan.');
  var st = hitung_(p), coba = {}, akhir = 0;
  baca_('Progres').forEach(function (r) { if (r.pendaftaran_id === p.id) akhir = Math.max(akhir, +r.selesai_pada || 0); });
  baca_('Percobaan').forEach(function (c) { if (c.pendaftaran_id === p.id && c.dikirim_pada !== '') (coba[c.unit_id] = coba[c.unit_id] || []).push({ ke: +c.ke, nilai: +c.nilai, waktu: +c.dikirim_pada || 0 }); });
  Object.keys(coba).forEach(function (u) { coba[u].forEach(function (c) { akhir = Math.max(akhir, c.waktu); }); });
  return { baris: barisPeserta_(p, petaAkun_()), terakhir: akhir, periode: st.periode ? { normal: labelTgl_(st.periode.normal, true), tol: labelTgl_(st.periode.tol, true) } : null,
    units: st.units.filter(function (x) { return !x.pemanasan && x.tipe !== 'kuis_latihan'; }).map(function (x) {
      return { id: x.id, tipe: x.tipe, nama: x.nama, selesai: x.selesai, nilai: x.nilai, dikerjakan: x.dikerjakan, maks: x.maks, percobaan: (coba[x.id] || []).sort(function (a, b) { return a.ke - b.ke; }) };
    }) };
});
adminAksi_('adminAngkatanSimpan', function (d) {
  var o = { kelas_id: teks_(d.kelasId), nama: teks_(d.nama), tanggal_mulai: tgl_(d.mulai), batas_normal: tgl_(d.batasNormal), batas_toleransi: tgl_(d.batasToleransi),
    link_grup_ikhwan: teks_(d.grupIkhwan), link_grup_akhawat: teks_(d.grupAkhawat), kuota: angkaKuota_(d.kuota), kuota_jk: d.kuotaJk ? 'Y' : '', kuota_l: angkaKuota_(d.kuotaL), kuota_p: angkaKuota_(d.kuotaP), daftar_buka: tgl_(d.daftarBuka), daftar_tutup: tgl_(d.daftarTutup), status: ['draf', 'buka', 'tutup'].indexOf(d.status) >= 0 ? d.status : 'draf' };
  if (!o.nama) throw Galat('Isi nama angkatan.');
  if (!baca_('Kelas').some(function (k) { return k.id === o.kelas_id; })) throw Galat('Pilih kelas.');
  if (o.status === 'buka' && !o.tanggal_mulai) throw Galat('Isi tanggal mulai sebelum membuka pendaftaran.');
  if (o.batas_normal && o.batas_normal < o.tanggal_mulai) throw Galat('Batas masa normal tidak boleh sebelum tanggal mulai.');
  if (o.batas_toleransi && o.batas_normal && o.batas_toleransi < o.batas_normal) throw Galat('Batas toleransi tidak boleh sebelum batas masa normal.');
  if (o.daftar_buka && o.daftar_tutup && o.daftar_tutup < o.daftar_buka) throw Galat('Tanggal tutup pendaftaran tidak boleh sebelum tanggal buka.');
  if (o.daftar_tutup && o.tanggal_mulai && o.daftar_tutup >= o.tanggal_mulai) throw Galat('Pendaftaran harus ditutup sebelum tanggal mulai (paling lambat sehari sebelumnya). Kosongkan bila pendaftaran ditutup otomatis saat kelas dimulai.');
  if (o.daftar_buka && o.tanggal_mulai && o.daftar_buka >= o.tanggal_mulai) throw Galat('Tanggal buka pendaftaran harus sebelum tanggal mulai.');
  ['tanggal_mulai', 'batas_normal', 'batas_toleransi', 'daftar_buka', 'daftar_tutup'].forEach(function (k) { if (o[k]) o[k] = new Date(msTgl_(o[k], '00:00')); });
  var r = kunciTulis_(function () {
    var id;
    if (d.id) {
      var ak = baca_('Angkatan').filter(function (x) { return x.id === d.id; })[0];
      if (!ak) throw Galat('Angkatan tidak ditemukan.');
      ubah_('Angkatan', ak, o); id = ak.id;
    } else {
      var n = baca_('Angkatan').filter(function (x) { return x.kelas_id === o.kelas_id; }).length + 1;
      id = o.kelas_id + '-A' + ('0' + n).slice(-2);
      while (baca_('Angkatan').some(function (x) { return x.id === id; })) id = o.kelas_id + '-A' + ('0' + (++n)).slice(-2);
      o.id = id; tambah_('Angkatan', o);
    }
    if (d.pemanasanBuka !== undefined || d.pemanasanTutup !== undefined) {
      var pb = teks_(d.pemanasanBuka), pt = teks_(d.pemanasanTutup);
      var obj = {}; obj['pemanasan_' + id] = (pb || pt) ? JSON.stringify({ buka: pb, tutup: pt }) : '';
      simpanPengaturan_(obj);
    }
    return id;
  });
  bersihkanCache();
  aturAntrean_(o.kelas_id);
  return { id: r };
});

/* ---------- presensi (kehadiran) grup WhatsApp ---------- */
/* Setiap angkatan punya satu kode acak. Tautan grup ikhwan = ?hadir=<kode>L, grup akhawat = ?hadir=<kode>P.
   Peserta yang mengetuk tautan itu (hanya ada di grup) tercatat di Pendaftaran.grup_pada. Admin juga bisa menandai manual ("m" + waktu). */
function grupPada_(p) { var v = String(p.grup_pada || ''); return v ? +v.replace(/^m/, '') || 1 : 0; }
/* diawali huruf supaya Sheet tidak mengubahnya jadi angka (mis. "12e45678") */
function kodeAcak_() { return 'k' + Utilities.getUuid().replace(/-/g, '').slice(0, 7).toLowerCase(); }
function kodeHadir_(ak) {
  if (teks_(ak.kode_hadir)) return teks_(ak.kode_hadir);
  return kunciTulis_(function () {
    var x = baca_('Angkatan', true).filter(function (a) { return a.id === ak.id; })[0];
    if (teks_(x.kode_hadir)) return teks_(x.kode_hadir);
    var kode = kodeAcak_();
    ubah_('Angkatan', x, { kode_hadir: kode }); bersihkanCache(); return kode;
  });
}
AKSI.hadirGrup = function (d, saya) {
  var t = teks_(d.kode).toLowerCase(), jk = t.slice(-1).toUpperCase(), kode = t.slice(0, -1);
  var ak = kode.length >= 6 && (jk === 'L' || jk === 'P') && baca_('Angkatan').filter(function (a) { return teks_(a.kode_hadir).toLowerCase() === kode; })[0];
  if (!ak) throw Galat('Tautan presensi ini tidak dikenal atau sudah diganti. Gunakan tautan terbaru di deskripsi grup.');
  if (!isAdmin_(saya) && saya.jenis_kelamin && saya.jenis_kelamin !== jk) throw Galat('Tautan ini untuk grup ' + (jk === 'P' ? 'akhawat' : 'ikhwan') + '. Silakan bergabung ke grup ' + (jk === 'P' ? 'ikhwan' : 'akhawat') + ' ' + ak.nama + ', lalu ketuk tautan presensi di sana.');
  return kunciTulis_(function () {
    var p = baca_('Pendaftaran', true).filter(function (x) { return x.akun_id === saya.id && x.angkatan_id === ak.id && STATUS_TUTUP.indexOf(x.status) < 0; })
      .sort(function (a, b) { return (a.uji ? 1 : 0) - (b.uji ? 1 : 0); })[0];
    if (!p) throw Galat('Akun ini tidak terdaftar di ' + ak.nama + '. Pastikan Anda masuk dengan nomor WhatsApp yang dipakai saat mendaftar.');
    if (!isAdmin_(saya) && +((baca_('Kelas').filter(function (k) { return k.id === p.kelas_id; })[0] || {}).biaya) > 0 && p.bayar_status !== 'terverifikasi' && p.status !== 'lulus') throw Galat('Pembayaran Anda belum terverifikasi. Selesaikan pembayaran di aplikasi dulu; tautan grup dikirim admin setelah pembayaran dicek.');
    var sudah = !!p.grup_pada;
    if (!sudah) ubah_('Pendaftaran', p, { grup_pada: Date.now() });
    return { pid: p.id, angkatan: ak.nama, sudah: sudah };
  });
};
adminAksi_('adminHadirTandai', function (d) {
  return kunciTulis_(function () {
    var p = baca_('Pendaftaran', true).filter(function (x) { return x.id === d.pid; })[0];
    if (!p) throw Galat('Data pendaftaran tidak ditemukan.');
    ubah_('Pendaftaran', p, { grup_pada: d.hadir ? 'm' + Date.now() : '' });
    return true;
  });
});
adminAksi_('adminHadirGanti', function (d) {
  var kode = kunciTulis_(function () {
    var x = baca_('Angkatan', true).filter(function (a) { return a.id === d.id; })[0];
    if (!x) throw Galat('Angkatan tidak ditemukan.');
    var k = kodeAcak_(); ubah_('Angkatan', x, { kode_hadir: k }); return k;
  });
  bersihkanCache();
  return { kode: kode };
});

/* ================= pesan harian grup WhatsApp ================= */
/* Admin mengirim manual (salin → tempel di grup). Setiap hari dalam masa belajar diberi "kunci" menurut isi jadwalnya:
   pra (sehari sebelum mulai), bab<N> (hari Bab N rilis), pekan<N> (tes pekanan N), ujian, ahad<k> (hari libur ke-k),
   jeda<k> (hari kosong sesudah ujian), normalAkhir (hari terakhir masa normal bila kosong),
   t<k> (masa toleransi: setiap Senin & Kamis), akhir (hari terakhir masa toleransi).
   Teks bawaan ada di PESAN_BAWAAN; teks yang diubah admin disimpan per kelas di tabel PesanGrup.
   Placeholder diisi di aplikasi: {sapaan} (satu sapaan untuk grup ikhwan & akhawat; tanda terkirim jk = 'G') {kelas} {angkatan} {bab} {judul} {bab_judul} {jumlah_bab} {pekan} {cakupan} {link} {link_unit}
   {mulai} {jam} {tgl_ujian} {akhir_normal} {akhir_toleransi} {sisa_toleransi}. Baris yang placeholder-nya kosong dibuang. */
/* Teks bawaan pesan harian grup (bisa diubah admin per kelas dari aplikasi). Format WhatsApp: *tebal*, _miring_. */
var PESAN_BAWAAN = {
  pra: "Bismillah.\n\n{sapaan}, besok, *{mulai}*, {kelas} {angkatan} dimulai. Bab 1 terbuka pukul {jam} WIB.\n\nMalam ini cukup satu persiapan: meluruskan niat. Rasulullah ﷺ bersabda,\n\nإِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ\n\"Sesungguhnya amal itu tergantung niatnya.\" (HR. Al-Bukhari dan Muslim)\n\nSemoga ilmu sharaf yang kita pelajari menjadi jalan untuk lebih memahami Al-Qur'an dan Sunnah.\n\nSimpan tautan aplikasinya, agar besok tinggal ketuk:\n{link}",

  bab1: "Bismillah, hari pertama.\n\n{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nRasulullah ﷺ bersabda,\nمَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ\n\"Siapa yang menempuh jalan untuk mencari ilmu, Allah mudahkan baginya jalan menuju surga.\" (HR. Muslim)\n\nSemoga sepuluh menit pagi ini termasuk langkah di jalan itu. Simak audionya sampai selesai, lalu kerjakan tes hariannya. Selamat belajar.",

  bab2: "{sapaan}, hari kedua. *{bab_judul}* sudah bisa disimak:\n{link_unit}\n\nKalau kemarin terasa ringan, alhamdulillah. Kunci kelas ini memang bukan belajar lama, tetapi belajar rutin. Rasulullah ﷺ bersabda,\n\"Amalan yang paling dicintai Allah adalah yang paling rutin, walaupun sedikit.\" (HR. Al-Bukhari dan Muslim)\n\nSepuluh menit, setiap hari. Itu saja.",

  bab3: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nDiriwayatkan dari Umar bin Al-Khaththab raḍiyallāhu ʿanhu:\nتَعَلَّمُوا الْعَرَبِيَّةَ فَإِنَّهَا مِنْ دِينِكُمْ\n\"Pelajarilah bahasa Arab, karena ia bagian dari agama kalian.\"\n\nSetiap kata Arab yang kita pahami bentuknya, insyaallah, mendekatkan kita pada makna ayat yang kita baca setiap hari.",

  bab4: "{sapaan}, sudah hari keempat. *{bab_judul}*:\n{link_unit}\n\nSedikit saran dari pengalaman: pilih satu waktu yang sama setiap hari untuk menyimak. Selepas Subuh, saat istirahat siang, atau di perjalanan. Waktu yang tetap membuat belajar jadi kebiasaan, bukan beban.\n\nJangan lupa tes hariannya setelah menyimak, ya. Tes itu yang membuka bab berikutnya.",

  bab5: "Jumat berkah, {sapaan}. Jangan lupa perbanyak shalawat untuk Nabi ﷺ.\n\n*{bab_judul}* sudah terbuka:\n{link_unit}\n\nBesok Sabtu ada *tes pekanan pertama* (Bab 1–5). Malam ini waktu yang pas untuk membaca ulang ringkasan bab-bab pekan ini. Tidak perlu lama, cukup dibaca sekali dengan tenang.",

  pekan1: "Alhamdulillah, satu pekan terlewati. Barakallahu fiikum.\n\n{sapaan}, *tes pekanan {pekan}* ({cakupan}) sudah terbuka:\n{link_unit}\n\nWaktunya 30 menit, ada dua kesempatan, dan yang dipakai nilai tertinggi. Kuis latihan juga sudah tersedia bagi yang ingin pemanasan (opsional, tidak memengaruhi nilai).\n\nSebelum mulai, mari berdoa:\nرَبِّ زِدْنِي عِلْمًا\n\"Ya Rabbku, tambahkanlah aku ilmu.\" (QS. Thaha: 114)",

  ahad1: "Ahad pagi, {sapaan}. Hari ini tidak ada bab baru.\n\nBagi yang sudah menuntaskan pekan pertama, istirahatlah dengan tenang. Anda sudah melakukan bagian yang terpenting: memulai.\n\nBagi yang masih tertinggal satu-dua bab, hari ini kesempatan terbaik untuk mencicil. Rasulullah ﷺ bersabda,\n\"Ada dua nikmat yang banyak manusia tertipu padanya: kesehatan dan waktu luang.\" (HR. Al-Bukhari)\n\nSatu bab hari ini sudah sangat berarti:\n{link}",

  bab6: "Pekan kedua dimulai. Semangat pagi, {sapaan}.\n\n*{bab_judul}*:\n{link_unit}\n\nImam Az-Zuhri raḥimahullāh berkata, \"Siapa yang ingin meraih ilmu sekaligus, ia akan kehilangannya sekaligus. Ilmu itu hanya diraih sedikit demi sedikit, satu-dua hadits.\" (Jāmi' Bayān al-'Ilm, Ibnu 'Abdil Barr)\n\nPersis seperti cara kelas ini berjalan: satu bab sehari.",

  bab7: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nYahya bin Abi Katsir raḥimahullāh berkata,\nلَا يُسْتَطَاعُ الْعِلْمُ بِرَاحَةِ الْجِسْمِ\n\"Ilmu tidak akan diraih dengan badan yang santai.\" (diriwayatkan Imam Muslim dalam Shahih-nya)\n\nKalau hari ini terasa sibuk dan lelah, tidak apa-apa. Sepuluh menit yang diperjuangkan itu justru yang paling bernilai.",

  bab8: "{sapaan}, *{bab_judul}*:\n{link_unit}\n\nAda yang belum jelas dari bab-bab sebelumnya? Silakan tanyakan di grup ini. Mujahid raḥimahullāh berkata,\n\"Tidak akan mendapat ilmu orang yang malu (bertanya) dan orang yang sombong.\" (disebutkan Al-Bukhari dalam Shahih-nya)\n\nPertanyaan Anda mungkin juga pertanyaan teman-teman yang lain.",

  bab9: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nPara ulama mengibaratkan ilmu sebagai hewan buruan, dan tulisan sebagai tali pengikatnya. Coba sesekali tulis ulang tabel tashrif dari ringkasan dengan tangan Anda sendiri. Tidak perlu rapi, yang penting ditulis. Biasanya, yang ditulis lebih lama melekat.",

  babTengah: "Jumat berkah, {sapaan}. Allahumma shalli 'ala Muhammad.\n\n*{bab_judul}* sudah terbuka:\n{link_unit}\n\nDengan bab ini, kita sudah di tengah perjalanan: {bab} dari {jumlah_bab} bab. Besok ada *tes pekanan kedua* (Bab 6–10). Selamat mengulang ringkasan malam ini.",

  pekan2: "{sapaan}, *tes pekanan {pekan}* ({cakupan}) sudah terbuka:\n{link_unit}\n\nSebelum mulai, mari membaca doa yang diajarkan Rasulullah ﷺ:\nاللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي، وَعَلِّمْنِي مَا يَنْفَعُنِي، وَزِدْنِي عِلْمًا\n\"Ya Allah, berilah manfaat dari apa yang Engkau ajarkan kepadaku, ajarkanlah kepadaku apa yang bermanfaat, dan tambahkanlah ilmu kepadaku.\" (HR. At-Tirmidzi dan Ibnu Majah)\n\nKuis latihan pekan ini juga sudah ada. Selamat mengerjakan.",

  ahad2: "Ahad, {sapaan}. Separuh jalan sudah kita lalui bersama.\n\nAl-Hasan Al-Bashri raḥimahullāh berkata, \"Wahai anak Adam, sesungguhnya engkau hanyalah kumpulan hari. Setiap kali satu hari berlalu, berlalu pula sebagian dirimu.\"\n\nYang sudah tuntas, nikmati istirahatnya. Yang masih tertinggal, mari kejar hari ini, mumpung bab-bab baru belum menumpuk. Mulai dari satu bab saja:\n{link}",

  bab11: "Pekan ketiga, {sapaan}. Bismillah.\n\n*{bab_judul}*:\n{link_unit}\n\nImam Asy-Syafi'i raḥimahullāh berkata,\nمَنْ لَمْ يَذُقْ مُرَّ التَّعَلُّمِ سَاعَةً، تَجَرَّعَ ذُلَّ الْجَهْلِ طُولَ حَيَاتِهِ\n\"Siapa yang tidak mau merasakan pahitnya belajar sesaat, ia akan menelan hinanya kebodohan sepanjang hidupnya.\"\n\nSesaat itu, bagi kita, hanya sepuluh menit sehari.",

  bab12: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nRasulullah ﷺ bersabda,\nاحْرِصْ عَلَى مَا يَنْفَعُكَ، وَاسْتَعِنْ بِاللَّهِ، وَلَا تَعْجَزْ\n\"Bersemangatlah meraih apa yang bermanfaat bagimu, mintalah pertolongan kepada Allah, dan jangan merasa lemah.\" (HR. Muslim)",

  bab13: "{sapaan}, *{bab_judul}*:\n{link_unit}\n\nAda ungkapan yang masyhur di kalangan penuntut ilmu:\nالصَّرْفُ أُمُّ الْعُلُومِ، وَالنَّحْوُ أَبُوهَا\n\"Sharaf adalah ibu ilmu-ilmu, dan nahwu ayahnya.\"\n\nKalau ada bab yang terasa berat, itu wajar. Artinya kita sedang naik tingkat. Ulangi audionya sekali lagi, atau tanyakan di grup.",

  bab14: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nSyaikhul Islam Ibnu Taimiyah raḥimahullāh berkata, \"Bahasa Arab itu bagian dari agama, dan mengetahuinya adalah kewajiban. Memahami Al-Qur'an dan Sunnah itu wajib, dan keduanya tidak bisa dipahami kecuali dengan bahasa Arab.\" (Iqtiḍā' Aṣ-Ṣirāṭ Al-Mustaqīm)\n\nSemoga Allah menjadikan belajar kita ini bernilai ibadah.",

  bab15: "Jumat berkah, {sapaan}. Perbanyak shalawat, ya.\n\n*{bab_judul}*:\n{link_unit}\n\nBesok ada *tes pekanan ketiga* (Bab 11–15). Sesekali, coba lihat kartu *Pencapaian* di Beranda aplikasi. Ada lencana yang mungkin tinggal sedikit lagi Anda raih.",

  pekan3: "{sapaan}, *tes pekanan {pekan}* ({cakupan}) sudah terbuka:\n{link_unit}\n\nSaran kecil: kalau nilai kesempatan pertama belum memuaskan, jangan langsung pakai kesempatan kedua. Simak ulang bab yang terasa sulit, baru kerjakan lagi. Nilai tertinggi yang dipakai, jadi tidak ada ruginya bersabar sebentar.\n\nBarakallahu fiikum.",

  ahad3: "Ahad, {sapaan}. Tinggal satu pekan materi lagi.\n\nRasulullah ﷺ berpesan agar kita memanfaatkan lima perkara sebelum datang lima perkara, di antaranya: \"waktu luangmu sebelum datang waktu sibukmu.\" (HR. Al-Hakim)\n\nYang tertinggal, hari ini saat yang tepat untuk mengejar, sebelum pekan terakhir dimulai besok. Semoga Allah mudahkan:\n{link}",

  bab16: "Pekan terakhir materi, {sapaan}. Bismillah.\n\n*{bab_judul}*:\n{link_unit}\n\nAllah Ta'ala berfirman,\nإِنَّا أَنزَلْنَاهُ قُرْآنًا عَرَبِيًّا لَّعَلَّكُمْ تَعْقِلُونَ\n\"Sesungguhnya Kami menurunkannya berupa Al-Qur'an berbahasa Arab, agar kalian memahaminya.\" (QS. Yusuf: 2)",

  bab17: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nDalam bait syair yang dinisbatkan kepada Imam Asy-Syafi'i, ilmu tidak akan diraih kecuali dengan enam perkara: kecerdasan, semangat, kesungguhan, bekal, bimbingan guru, dan waktu yang panjang.\n\nSelama kelas ini, kita sedang melatih semuanya, sedikit demi sedikit.",

  bab18: "{sapaan}, *{bab_judul}*:\n{link_unit}\n\nRasulullah ﷺ bersabda, \"Sesungguhnya Allah mencintai jika salah seorang dari kalian mengerjakan suatu pekerjaan, ia mengerjakannya dengan itqan (sungguh-sungguh dan rapi).\" (HR. Ath-Thabrani dan Abu Ya'la, dihasankan Syaikh Al-Albani)\n\nTiga bab lagi. Mari selesaikan dengan sebaik-baiknya.",

  bab19: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nإِنَّمَا الْعِلْمُ بِالتَّعَلُّمِ\n\"Ilmu itu hanya diraih dengan belajar.\" (disebutkan Al-Bukhari dalam Shahih-nya, Kitab Al-'Ilm)\n\nTidak ada jalan pintas, dan Anda sudah membuktikannya selama hampir empat pekan ini.",

  babAkhir: "Jumat berkah, {sapaan}. Dan ini bab terakhir!\n\n*{bab_judul}*:\n{link_unit}\n\nAlhamdulillah, Allah mudahkan kita sampai di sini. Tinggal *tes pekanan* terakhir, lalu *ujian akhir* terbuka {tgl_ujian}.\n\nTerima kasih sudah bertahan sejauh ini. Itu bukan hal kecil.",

  pekanAkhir: "{sapaan}, *tes pekanan {pekan}* ({cakupan}) sudah terbuka:\n{link_unit}\n\nIni tes pekanan terakhir. *Ujian akhir* (semua bab, 60 menit) terbuka {tgl_ujian}, setelah semua tes pekanan dikerjakan.\n\nSemoga Allah memberkahi kesungguhan Anda selama sebulan ini.",

  ahadUjian: "Ahad, {sapaan}. Besok ujian akhir.\n\nBeberapa saran untuk hari ini:\n1. Baca ulang ringkasan semua bab, terutama tabel-tabelnya.\n2. Kerjakan lagi kuis latihan untuk pemanasan.\n3. Pastikan semua tes harian dan tes pekanan sudah dikerjakan, karena ujian baru terbuka setelahnya.\n4. Tidur cukup, dan jangan lupa berdoa.\n\n{link}\n\nبَارَكَ اللَّهُ فِيكُمْ",

  ujian: "Bismillah. {sapaan}, *ujian akhir* sudah terbuka:\n{link_unit}\n\nMencakup semua bab, waktunya 60 menit, ada dua kesempatan. Syarat lulus: nilai akhir minimal 60.\n\nTenang saja. Anda sudah belajar setiap hari selama empat pekan. Kerjakan dengan tenang, baca soal pelan-pelan, dan serahkan hasilnya kepada Allah.\n\nاللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا\n\"Ya Allah, tidak ada yang mudah kecuali yang Engkau jadikan mudah.\" (HR. Ibnu Hibban)",

  jeda1: "{sapaan}, bagi yang sudah mengerjakan ujian akhir, alhamdulillah. Bila sudah lulus, sertifikat bisa langsung diunduh dari Beranda aplikasi.\n\nBagi yang belum, tidak perlu cemas. Ujian masih terbuka, dan tes yang tertinggal masih bisa dikerjakan:\n{link}\n\nMasa normal berakhir {akhir_normal}, lalu masih ada masa toleransi sampai {akhir_toleransi}.",

  jeda2: "{sapaan}, sudah banyak teman yang menuntaskan kelas ini. Barakallahu fiikum. Mohon luangkan satu menit untuk memberi penilaian kelas saat mengunduh sertifikat. Masukan Anda sangat berarti bagi angkatan berikutnya.\n\nYang masih berproses, semangat. Kami menunggu kabar baik dari Anda:\n{link}",

  normalAkhir: "{sapaan}, hari ini hari terakhir masa normal.\n\nMulai besok masuk *masa toleransi* sampai {akhir_toleransi}. Semua bab dan tes yang tertinggal masih terbuka, jadi tidak ada kata terlambat untuk menyelesaikannya:\n{link}\n\nSemoga Allah mudahkan.",

  t1: "{sapaan}, masa toleransi sudah berjalan, sampai {akhir_toleransi} (sisa {sisa_toleransi} hari).\n\nBab dan tes yang tertinggal masih bisa dikerjakan. Satu catatan penting: tes yang belum dikerjakan sampai akhir masa toleransi akan bernilai 0.\n\nMari cicil sedikit demi sedikit:\n{link}",

  t2: "{sapaan}, sekadar menyapa yang masih berproses.\n\nAllah Ta'ala berfirman,\nفَإِذَا فَرَغْتَ فَانصَبْ\n\"Maka apabila engkau telah selesai (dari suatu urusan), tetaplah bersungguh-sungguh (untuk urusan yang lain).\" (QS. Asy-Syarh: 7)\n\nSelesai urusan hari ini, sisihkan sepuluh menit untuk satu bab:\n{link}",

  t3: "{sapaan}, masa toleransi tersisa {sisa_toleransi} hari.\n\nCara cepat mengetahui apa yang belum selesai: buka menu *Materi* di aplikasi. Yang bertanda *Terbuka* itulah yang perlu dikerjakan.\n{link}\n\nKalau ada uzur yang membuat sulit menyelesaikan tepat waktu, silakan japri admin.",

  t4: "{sapaan}, ingat lagi niat awal ketika mendaftar kelas ini? Semoga niat itu masih menyala.\n\n\"Amalan yang paling dicintai Allah adalah yang paling rutin, walaupun sedikit.\" (HR. Al-Bukhari dan Muslim)\n\nSisa {sisa_toleransi} hari. Satu bab hari ini, satu bab besok, insyaallah selesai:\n{link}",

  t5: "{sapaan}, Allah Ta'ala berfirman,\nوَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا\n\"Dan orang-orang yang bersungguh-sungguh di jalan Kami, sungguh akan Kami tunjukkan kepada mereka jalan-jalan Kami.\" (QS. Al-'Ankabut: 69)\n\nMasa toleransi masih ada sampai {akhir_toleransi}:\n{link}",

  t6: "{sapaan}, tinggal {sisa_toleransi} hari lagi.\n\nSudah banyak teman seangkatan yang meraih sertifikat. Insyaallah giliran Anda berikutnya. Mari tuntaskan yang tersisa:\n{link}",

  t7: "{sapaan}, doa untuk yang sedang mengejar:\n\nاللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا\n\"Ya Allah, tidak ada yang mudah kecuali yang Engkau jadikan mudah, dan Engkau menjadikan yang sulit, jika Engkau kehendaki, menjadi mudah.\" (HR. Ibnu Hibban)\n\nSisa {sisa_toleransi} hari:\n{link}",

  t8: "{sapaan}, pekan terakhir masa toleransi. Kelas ditutup {akhir_toleransi}.\n\nKalau masih ada tes yang belum dikerjakan, sekaranglah waktunya. Setelah masa toleransi berakhir, tes yang belum dikerjakan bernilai 0.\n{link}",

  akhir: "{sapaan}, hari ini hari terakhir masa toleransi, sampai pukul 23.59 WIB.\n\nYang masih punya tes tersisa, masih ada beberapa jam:\n{link}\n\nDan bagi yang belum sempat menyelesaikan, jangan berkecil hati. Tidak ada belajar yang sia-sia. Anda bisa *mendaftar ulang* di angkatan berikutnya lewat tombol di Beranda, dan memulai lagi dengan bekal yang sudah ada.\n\nJazakumullahu khairan untuk kebersamaan selama kelas ini.",

  pekanUmum: "{sapaan}, *tes pekanan {pekan}* ({cakupan}) sudah terbuka:\n{link_unit}\n\nWaktunya 30 menit, ada dua kesempatan, dan yang dipakai nilai tertinggi. Bismillah, semoga Allah mudahkan.\n\nرَبِّ زِدْنِي عِلْمًا",
  ahadUmum: "Ahad, {sapaan}. Hari ini tidak ada bab baru.\n\nYang sudah tuntas, istirahatlah dengan tenang. Yang masih tertinggal, hari libur adalah waktu terbaik untuk mencicil, sebelum bab-bab baru menumpuk. Satu bab saja sudah berarti:\n{link}",
  babUmum: "{sapaan}, *{bab_judul}* sudah terbuka:\n{link_unit}\n\nSimak audionya sampai selesai, lalu kerjakan tes hariannya. Semoga Allah mudahkan."
};
var HARI_TOLERANSI = [1, 4]; /* Senin & Kamis */
function kunciPesanUmum_(k) {
  if (PESAN_BAWAAN[k] !== undefined) return k;
  var m = /^([a-zA-Z]+)(\d+)$/.exec(k); if (!m) return k;
  var ada = Object.keys(PESAN_BAWAAN).filter(function (x) { return new RegExp('^' + m[1] + '\\d+$').test(x); }).length;
  if (m[1] === 'bab' || m[1] === 'pekan' || m[1] === 'ahad') return m[1] + 'Umum';
  return ada ? m[1] + (((+m[2] - 1) % ada) + 1) : k;
}
function jadwalPesan_(ak) {
  var k = baca_('Kelas').filter(function (x) { return x.id === ak.kelas_id; })[0] || {}, at = aturan_(k);
  var per = periode_({}, ak, at); if (!per) return [];
  var units = unitKelas_(ak.kelas_id), rilis = {};
  units.forEach(function (u) { var t = tglHariKe_(per.mulai, Math.max(1, +u.hari_ke || 1), at.hari_aktif); (rilis[t] = rilis[t] || []).push(u); });
  var ujian = units.filter(function (u) { return u.tipe === 'ujian'; })[0];
  var babs = units.filter(function (u) { return u.tipe === 'materi'; }).map(function (u) { return +u.bab || 0; }), maxBab = Math.max.apply(null, [0].concat(babs));
  var maxPekan = Math.max.apply(null, [0].concat(units.filter(function (u) { return u.tipe === 'tes_pekanan'; }).map(function (u) { return +u.pekan || 0; })));
  var tglUjian = ujian ? tglHariKe_(per.mulai, Math.max(1, +ujian.hari_ke || 1), at.hari_aktif) : '';
  var ubah = {}; baca_('PesanGrup').forEach(function (r) { if (r.kelas_id === ak.kelas_id && teks_(r.kunci)) ubah[r.kunci] = String(r.teks || ''); });
  var kirim = {}; baca_('PesanKirim').forEach(function (r) { if (r.angkatan_id === ak.id) (kirim[r.kunci] = kirim[r.kunci] || {})[r.jk] = tgl_ms_(r.waktu); });
  var out = [], n = { ahad: 0, jeda: 0, t: 0 }, d = geser_(per.mulai, -1);
  var sisa = function (t) { var a = new Date(t + 'T00:00:00Z'), b = new Date(per.tol + 'T00:00:00Z'); return Math.round((b - a) / 864e5) + 1; };
  while (d <= per.tol && out.length < 120) {
    var kunci = '', info = {}, us = rilis[d] || [];
    var mat = us.filter(function (u) { return u.tipe === 'materi'; })[0], pk = us.filter(function (u) { return u.tipe === 'tes_pekanan'; })[0], uj = us.filter(function (u) { return u.tipe === 'ujian'; })[0];
    if (d < per.mulai) { kunci = 'pra'; info.jenis = 'Sehari sebelum kelas dimulai'; }
    else if (d <= per.normal) {
      if (uj) { kunci = 'ujian'; info.jenis = 'Ujian akhir terbuka'; info.unit = uj.id; }
      else if (pk) {
        kunci = 'pekan' + (+pk.pekan || 1); info.jenis = 'Tes pekanan ' + (pk.pekan || '') + ' terbuka'; info.unit = pk.id; info.pekan = String(pk.pekan || '');
        var babPekan = units.filter(function (u) { return u.tipe === 'materi' && String(u.pekan) === String(pk.pekan); }).map(function (u) { return +u.bab; }).filter(Boolean);
        if (babPekan.length) info.cakupan = 'Bab ' + Math.min.apply(null, babPekan) + '–' + Math.max.apply(null, babPekan);
      }
      else if (mat) { kunci = 'bab' + (+mat.bab || 1); info.jenis = 'Bab ' + mat.bab + ' terbuka'; info.unit = mat.id; info.bab = String(mat.bab || ''); info.judul = String(mat.judul || ''); info.pekan = String(mat.pekan || ''); }
      else if (at.hari_aktif.indexOf(hariDari_(d)) < 0) { n.ahad++; kunci = 'ahad' + n.ahad; info.jenis = 'Hari libur'; }
      else if (d === per.normal) { kunci = 'normalAkhir'; info.jenis = 'Hari terakhir masa normal'; }
      else { n.jeda++; kunci = 'jeda' + n.jeda; info.jenis = 'Sesudah ujian'; }
    } else if (d === per.tol) { kunci = 'akhir'; info.jenis = 'Hari terakhir masa toleransi'; }
    else if (HARI_TOLERANSI.indexOf(hariDari_(d)) >= 0) { n.t++; kunci = 't' + n.t; info.jenis = 'Masa toleransi'; }
    /* kunci menurut posisi, supaya pesan "bab terakhir", "besok ujian", dll. tetap tepat di kelas dengan jumlah bab/pekan berbeda */
    if (kunci === 'bab' + maxBab && maxBab > 1) kunci = 'babAkhir';
    else if (maxBab >= 6 && kunci === 'bab' + Math.ceil(maxBab / 2)) kunci = 'babTengah';
    else if (kunci === 'pekan' + maxPekan && maxPekan > 1) kunci = 'pekanAkhir';
    else if (/^ahad/.test(kunci) && tglUjian && geser_(d, 1) === tglUjian) kunci = 'ahadUjian';
    if (kunci) {
      var umum = kunciPesanUmum_(kunci);
      out.push({ tgl: d, label: labelTgl_(d, true), kunci: kunci, jenis: info.jenis, unit: info.unit || '', bab: info.bab || '', judul: info.judul || '', pekan: info.pekan || '', cakupan: info.cakupan || '',
        sisaToleransi: d > per.normal ? sisa(d) : '', jumlahBab: maxBab || '', teks: ubah[kunci] !== undefined ? ubah[kunci] : (PESAN_BAWAAN[umum] || ''), diubah: ubah[kunci] !== undefined, terkirim: kirim[kunci] || {} });
    }
    d = geser_(d, 1);
  }
  return { slot: out, mulai: labelTgl_(per.mulai, true), jam: at.jam_rilis.replace(':', '.'), tglUjian: tglUjian ? labelTgl_(tglUjian, true) : '', akhirNormal: labelTgl_(per.normal, true), akhirToleransi: labelTgl_(per.tol, true), awal: geser_(per.mulai, -1), tol: per.tol };
}
adminAksi_('adminPesanGrup', function (d) {
  var hari = tglDariMs_(Date.now()), set = pengaturan_();
  var daftar = baca_('Angkatan').filter(function (a) {
    if (d.angkatanId) return a.id === d.angkatanId;
    return String(a.status).toLowerCase() !== 'draf' && tgl_(a.tanggal_mulai) && geser_(tgl_(a.tanggal_mulai), -8) <= hari;
  }).map(function (a) {
    var j = jadwalPesan_(a); if (!j.slot || (!d.angkatanId && j.tol < hari)) return null;
    var pub = angkatanPublik_(a);
    return { angkatan: { id: a.id, nama: a.nama, kelas: pub.kelas, kelasId: a.kelas_id, grupIkhwan: pub.grupIkhwan, grupAkhawat: pub.grupAkhawat }, jadwal: j };
  }).filter(Boolean);
  return { hariIni: hari, sapaan: set.sapaan, angkatan: daftar };
});
adminAksi_('adminPesanSimpan', function (d) {
  var kunci = teks_(d.kunci), kelas = teks_(d.kelasId);
  if (!kunci || !kelas) throw Galat('Data pesan tidak lengkap.');
  kunciTulis_(function () {
    var ada = baca_('PesanGrup', true).filter(function (r) { return r.kelas_id === kelas && r.kunci === kunci; });
    if (d.bawaan) { if (ada.length) hapusBaris_('PesanGrup', ada); return; }
    var teks = String(d.teks || '').slice(0, 4000);
    if (ada[0]) ubah_('PesanGrup', ada[0], { teks: teks }); else tambah_('PesanGrup', { kelas_id: kelas, kunci: kunci, teks: teks });
  });
  return true;
});
adminAksi_('adminPesanTandai', function (d) {
  var jk = ['L', 'P', 'G'].indexOf(d.jk) >= 0 ? d.jk : 'G';
  kunciTulis_(function () {
    var ada = baca_('PesanKirim', true).filter(function (r) { return r.angkatan_id === d.angkatanId && r.kunci === d.kunci && r.jk === jk; });
    if (ada.length) hapusBaris_('PesanKirim', ada);
    if (d.kirim) tambah_('PesanKirim', { angkatan_id: d.angkatanId, kunci: d.kunci, jk: jk, waktu: Date.now() });
  });
  return { waktu: d.kirim ? Date.now() : 0 };
});

/* ---------- tahan & hapus akun ---------- */
adminAksi_('adminTahan', function (d) {
  var r = kunciTulis_(function () {
    var a = baca_('Akun').filter(function (x) { return x.id === d.akunId; })[0];
    if (!a || isAdmin_(a)) throw Galat('Akun tidak ditemukan.');
    var t = tahanAkun_(a), batal = [];
    if (d.cabut) delete t[d.kelasId];
    else {
      if (!baca_('Kelas').some(function (k) { return k.id === d.kelasId; })) throw Galat('Pilih kelasnya.');
      t[d.kelasId] = { n: Math.max(0, Math.min(20, Math.round(+d.n || 0))), sejak: Date.now(), alasan: teks_(d.alasan).slice(0, 300) };
      if (d.batalkan) baca_('Pendaftaran').forEach(function (p) {
        if (p.akun_id === a.id && p.kelas_id === d.kelasId && !p.uji && STATUS_IKUT.indexOf(p.status) >= 0) { ubah_('Pendaftaran', p, { status: 'batal' }); batal.push(p.id); }
      });
    }
    ubah_('Akun', a, { tahan_json: Object.keys(t).length ? JSON.stringify(t) : '' });
    return { batal: batal.length };
  });
  if (r.batal) aturAntrean_(d.kelasId);
  return r;
});
/** Masa percobaan: keluarkan peserta yang sampai batas (Sabtu pekan 1, 23.59) belum mengerjakan satu pun tes harian.
    Pendaftaran → batal (keluar_pada dicatat), lalu ditahan n (1/2) angkatan berikutnya di SEMUA kelas (kunci '*').
    Server menghitung ulang syaratnya; yang sudah mengerjakan tes harian dilewati. */
adminAksi_('adminKeluarkanPercobaan', function (d) {
  var n = Math.max(1, Math.min(2, Math.round(+d.n || 1)));
  var ak = baca_('Angkatan').filter(function (x) { return x.id === d.id; })[0];
  if (!ak) throw Galat('Angkatan tidak ditemukan.');
  var jp = jadwalPercobaan_(ak);
  if (!jp || !jp.lewat) throw Galat('Masa percobaan belum berakhir. Peserta bisa dikeluarkan setelah ' + (jp ? jp.batasLabel : 'pekan pertama') + '.');
  var mau = {}; (d.pids || []).forEach(function (id) { mau[id] = 1; });
  var akun = petaAkun_();
  var calon = pendNyata_().filter(function (p) { return mau[p.id] && p.angkatan_id === ak.id && STATUS_IKUT.indexOf(p.status) >= 0; })
    .filter(function (p) { return (barisPeserta_(p, akun).tesHarian || 0) === 0; });
  var alasan = 'Masa percobaan ' + ak.nama + ': tidak mengerjakan tes harian di pekan pertama';
  var r = kunciTulis_(function () {
    var kini = Date.now(), jml = 0;
    calon.forEach(function (p) {
      var b = baca_('Pendaftaran').filter(function (x) { return x.id === p.id; })[0];
      if (!b || STATUS_IKUT.indexOf(b.status) < 0) return;
      ubah_('Pendaftaran', b, { status: 'batal', keluar_pada: kini, keluar_grup: '', keluar_alasan: alasan });
      var a = baca_('Akun').filter(function (x) { return x.id === p.akun_id; })[0];
      if (a && !isAdmin_(a)) { var t = tahanAkun_(a); t['*'] = { n: n, sejak: kini, alasan: alasan }; ubah_('Akun', a, { tahan_json: JSON.stringify(t) }); }
      jml++;
    });
    return { keluar: jml, dilewati: (d.pids || []).length - jml };
  });
  if (r.keluar) { aturAntrean_(ak.kelas_id); bersihkanCache(); }
  return r;
});
/** Ceklis "sudah dikeluarkan juga dari grup WA" untuk peserta yang dikeluarkan. */
adminAksi_('adminKeluarGrup', function (d) {
  return kunciTulis_(function () {
    var b = baca_('Pendaftaran').filter(function (x) { return x.id === d.pid; })[0];
    if (!b || !b.keluar_pada) throw Galat('Peserta ini tidak ada di daftar yang dikeluarkan.');
    var v = d.sudah ? Date.now() : '';
    ubah_('Pendaftaran', b, { keluar_grup: v });
    return { keluarGrup: +v || 0 };
  });
});
/** Pulihkan peserta yang dikeluarkan (masa percobaan) ke angkatan yang sama: pendaftaran → aktif lagi, progres & nilai lamanya tetap,
    penanda keluar dikosongkan, dan penahanan "semua kelas" yang dibuat oleh pengeluaran itu dicabut. */
adminAksi_('adminPulihkan', function (d) {
  var r = kunciTulis_(function () {
    var p = pendaftaranAdmin_(d.pid);
    if (!p.keluar_pada || p.status !== 'batal') throw Galat('Peserta ini tidak sedang berstatus dikeluarkan.');
    var lain = baca_('Pendaftaran').filter(function (x) { return x.id !== p.id && x.akun_id === p.akun_id && x.kelas_id === p.kelas_id && STATUS_IKUT.indexOf(x.status) >= 0; })[0];
    if (lain) { var akl = baca_('Angkatan').filter(function (x) { return x.id === lain.angkatan_id; })[0]; throw Galat('Peserta ini sudah terdaftar lagi' + (akl ? ' di ' + akl.nama : ' (daftar tunggu)') + '. Batalkan pendaftaran itu dulu bila ingin memulihkannya ke sini.'); }
    var alasan = p.keluar_alasan;
    ubah_('Pendaftaran', p, { status: 'aktif', keluar_pada: '', keluar_grup: '', keluar_alasan: '' });
    var a = baca_('Akun').filter(function (x) { return x.id === p.akun_id; })[0], cabut = false;
    if (a) { var t = tahanAkun_(a); if (t['*'] && (!t['*'].alasan || t['*'].alasan === alasan)) { delete t['*']; cabut = true; ubah_('Akun', a, { tahan_json: Object.keys(t).length ? JSON.stringify(t) : '' }); } }
    return { cabut: cabut };
  });
  bersihkanCache();
  try { hitung_(pendaftaranAdmin_(d.pid)); } catch (e) {}
  return { tahanDicabut: r.cabut };
});
/** Hapus akun beserta seluruh datanya (pendaftaran, progres, nilai, skor kuis, sesi, ulasan, donasi). Tidak bisa dibatalkan. */
adminAksi_('adminAkunHapus', function (d) {
  var kelas = kunciTulis_(function () {
    var a = baca_('Akun').filter(function (x) { return x.id === d.akunId; })[0];
    if (!a) throw Galat('Akun tidak ditemukan.');
    if (isAdmin_(a)) throw Galat('Akun admin tidak bisa dihapus dari sini.');
    var ps = baca_('Pendaftaran', true).filter(function (p) { return p.akun_id === a.id; }), pid = {}, kls = {};
    ps.forEach(function (p) { pid[p.id] = 1; kls[p.kelas_id] = 1; });
    ['Progres', 'Percobaan', 'KuisSkor', 'Ulasan', 'Donasi'].forEach(function (t) {
      var rows = baca_(t, true).filter(function (x) { return pid[x.pendaftaran_id] || x.akun_id === a.id; }); if (rows.length) hapusBaris_(t, rows);
    });
    var ses = baca_('Sesi', true).filter(function (x) { return x.akun_id === a.id; }); if (ses.length) hapusBaris_('Sesi', ses);
    if (ps.length) hapusBaris_('Pendaftaran', ps);
    hapusBaris_('Akun', [baca_('Akun', true).filter(function (x) { return x.id === a.id; })[0]]);
    MEMO = {};
    return Object.keys(kls);
  });
  kelas.forEach(aturAntrean_);
  return true;
});

/* ---------- daftar tunggu ---------- */
/** Pendaftar yang belum masuk angkatan (kuota penuh / angkatan belum dibuka), urut tanggal daftar = urutan antrean. */
adminAksi_('adminAntrean', function () {
  var akun = {}; baca_('Akun').forEach(function (a) { akun[a.id] = a; });
  var kelas = {}; baca_('Kelas').forEach(function (k) { kelas[k.id] = k; });
  var kini = Date.now(), per = {};
  pendNyata_().filter(function (p) { return !p.angkatan_id && STATUS_TUTUP.indexOf(p.status) < 0; })
    .sort(function (a, b) { return tgl_ms_(a.tanggal_daftar) - tgl_ms_(b.tanggal_daftar); })
    .forEach(function (p) {
      var k = kelas[p.kelas_id], a = akun[p.akun_id] || {}; if (!k) return;
      var g = per[k.id] || (per[k.id] = { kelasId: k.id, kelas: k.nama, peserta: [], angkatan: angkatanKelas_(k.id).filter(function (x) { var s = String(x.status).toLowerCase(); return s === 'buka' || s === 'berjalan'; }).map(function (x) { var q = infoKuota_(x); return { id: x.id, nama: x.nama, mulai: labelTgl_(tgl_(x.tanggal_mulai), true), terisi: q.terisi, kuota: q.kuota, info: q }; }) });
      g.peserta.push({ pid: p.id, nama: a.nama || '-', jk: a.jenis_kelamin || '', wa: a.no_wa || '', kota: a.kota || '', daftar: tgl_ms_(p.tanggal_daftar), percobaanKe: +p.percobaan_ke || 1 });
    });
  var tpl = {}, set = pengaturan_(); Object.keys(set).forEach(function (k) { if (k.indexOf('tpl_') === 0) tpl[k.slice(4)] = set[k]; });
  return { grup: Object.keys(per).map(function (id) { return per[id]; }), template: tpl, linkInfo: set.linkInfo || '' };
});

/* ---------- tindakan manual ---------- */
function pendaftaranAdmin_(pid) { var p = baca_('Pendaftaran').filter(function (x) { return x.id === pid; })[0]; if (!p) throw Galat('Data pendaftaran tidak ditemukan.'); return p; }
adminAksi_('adminPindah', function (d) {
  var r = kunciTulis_(function () {
    var p = pendaftaranAdmin_(d.pid), ak = baca_('Angkatan').filter(function (x) { return x.id === d.angkatanId; })[0];
    if (!ak || ak.kelas_id !== p.kelas_id) throw Galat('Pilih angkatan tujuan di kelas yang sama.');
    if (ak.id === p.angkatan_id) throw Galat('Peserta sudah berada di angkatan itu.');
    /* dari daftar tunggu: cukup ditempatkan, tanpa membuat pendaftaran baru (admin boleh melewati kuota) */
    if (!p.angkatan_id) { ubah_('Pendaftaran', p, { angkatan_id: ak.id }); return { pid: p.id, kelas: p.kelas_id }; }
    ubah_('Pendaftaran', p, { status: 'dipindah' });
    var baru = { id: idBaru_('P'), akun_id: p.akun_id, angkatan_id: ak.id, kelas_id: p.kelas_id, percobaan_ke: p.percobaan_ke, status: 'menunggu', nilai_akhir: '', tanggal_daftar: Date.now() };
    if (plusAktif_(p)) ['plus_status', 'plus_pada', 'plus_harga'].forEach(function (x) { baru[x] = p[x]; }); /* Plus yang sudah dibayar ikut pindah */
    tambah_('Pendaftaran', baru);
    return { pid: baru.id, kelas: p.kelas_id };
  });
  aturAntrean_(r.kelas);
  return { pid: r.pid };
});
adminAksi_('adminPerpanjang', function (d) {
  var t = tgl_(d.tanggal);
  if (d.tanggal && !t) throw Galat('Tanggal tidak terbaca.');
  return kunciTulis_(function () {
    var p = pendaftaranAdmin_(d.pid), patch = { batas_khusus: t ? new Date(msTgl_(t, '00:00')) : '' };
    /* peserta yang sempat "tidak selesai" karena waktu habis dibuka lagi; status dihitung ulang */
    if (t && ['tidak_selesai', 'tidak_lulus'].indexOf(p.status) >= 0) patch.status = 'aktif';
    ubah_('Pendaftaran', p, patch);
    return true;
  });
});
adminAksi_('adminResetTes', function (d) {
  return kunciTulis_(function () {
    var p = pendaftaranAdmin_(d.pid);
    var list = baca_('Percobaan').filter(function (c) { return c.pendaftaran_id === p.id && c.unit_id === d.unitId; }).sort(function (a, b) { return (+b.ke || 0) - (+a.ke || 0); });
    if (!list.length) throw Galat('Belum ada percobaan untuk tes ini.');
    hapusBaris_('Percobaan', [list[0]]);
    if (['tidak_lulus', 'tidak_selesai'].indexOf(p.status) >= 0) ubah_('Pendaftaran', p, { status: 'aktif' });
    return { dihapus: +list[0].ke || 1 };
  });
});
/* ---------- periksa jawaban isian (admin): terima jawaban yang bisa ditoleransi ----------
   Jawaban yang diterima ditambahkan ke kolom Kunci (dipisah "|"), lalu semua pengerjaan tes yang memakai
   paket soal itu dinilai ulang. Berlaku untuk semua peserta, termasuk yang mengerjakan nanti. */
function paketUnit_(u) { return String(u.paket_soal_id || u.id).trim(); }
/* ---------- versi soal per angkatan ----------
   Jawaban peserta disimpan per nomor soal, jadi paket yang sedang dipakai angkatan berjalan tidak boleh diganti.
   Revisi untuk angkatan berikutnya ditulis sebagai paket baru di tab Soal dengan akhiran @A<nomor angkatan>, mis.
   "PIS-TH01@A02": dipakai Angkatan 2 dan seterusnya, sampai ada versi yang lebih baru. Angkatan sebelumnya tetap
   memakai "PIS-TH01". Tanpa angkatan (pratinjau admin) = versi terbaru. */
function versiPaket_(paket) {
  var awal = String(paket).trim() + '@A', ada = {};
  baca_('Soal').forEach(function (r) { var k = String(r.paket_soal_id).trim(); if (k.indexOf(awal) === 0 && /^\d+$/.test(k.slice(awal.length)) && String(r.Soal || '').trim()) ada[k] = +k.slice(awal.length); });
  return Object.keys(ada).map(function (k) { return { nama: k, no: ada[k] }; }).sort(function (a, b) { return b.no - a.no; });
}
function pilihVersi_(paket, versi, angkatanId) {
  var m = String(angkatanId || '').match(/-A(\d+)$/), no = m ? +m[1] : angkatanId ? 0 : Infinity;
  var v = versi.filter(function (x) { return x.no <= no; })[0];
  return v ? v.nama : paket;
}
function paketAngkatan_(paket, angkatanId) { return pilihVersi_(paket, versiPaket_(paket), angkatanId); }
function paketPeserta_(u, p) { return paketAngkatan_(paketUnit_(u), p.angkatan_id); }
function dasarPaket_(paket) { return String(paket).trim().replace(/@A\d+$/, ''); }
function jawabanTerkirim_(paketId) {
  var dasar = dasarPaket_(paketId), versi = versiPaket_(dasar), ak = {};
  var ids = {}; baca_('Unit').forEach(function (u) { if (u.tipe !== 'kuis_latihan' && TIPE_TES.indexOf(u.tipe) >= 0 && paketUnit_(u) === dasar) ids[u.id] = 1; });
  if (versi.length) baca_('Pendaftaran').forEach(function (p) { ak[p.id] = p.angkatan_id; });
  var out = [];
  percobaanLengkap_().forEach(function (r) {
    if (!ids[r.unit_id] || r.dikirim_pada === '' || r.dikirim_pada === undefined) return;
    if (versi.length && pilihVersi_(dasar, versi, ak[r.pendaftaran_id]) !== paketId) return; /* angkatan ini memakai versi soal lain */
    var jw; try { jw = JSON.parse(r.jawaban_json || '{}'); } catch (e) { return; }
    if (jw && typeof jw === 'object' && !jw._) out.push({ r: r, jw: jw });
  });
  return out;
}
function rekapIsian_(paketId) {
  var soal = paket_(paketId).filter(function (s) { return s.tipe === 'isian'; });
  if (!soal.length) return [];
  var uji = {}; baca_('Pendaftaran').forEach(function (p) { if (p.uji) uji[p.id] = 1; });
  var kirim = jawabanTerkirim_(paketId).filter(function (x) { return !uji[x.r.pendaftaran_id]; });
  return soal.map(function (s) {
    var grup = {};
    kirim.forEach(function (x) {
      var j = x.jw[s.id]; if (j === undefined || j === null || String(j).trim() === '' || nilaiSoal_(s, j) >= 1) return;
      var n = normalIsian_(j); if (!n) return;
      var g = grup[n] = grup[n] || { bentuk: {}, peserta: {}, n: 0 };
      var t = String(j).trim(); g.bentuk[t] = (g.bentuk[t] || 0) + 1; g.peserta[x.r.pendaftaran_id] = 1; g.n++;
    });
    var salah = Object.keys(grup).map(function (k) {
      var g = grup[k], bentuk = Object.keys(g.bentuk).sort(function (a, b) { return g.bentuk[b] - g.bentuk[a]; });
      return { jawaban: bentuk[0], variasi: bentuk.length - 1, peserta: Object.keys(g.peserta).length, kali: g.n };
    }).sort(function (a, b) { return b.peserta - a.peserta || (a.jawaban < b.jawaban ? -1 : 1); });
    return { id: s.id, no: +s.id.split('#').pop(), teks: s.teks, kunci: s.kunci, salah: salah };
  });
}
adminAksi_('adminIsianDaftar', function (d) {
  var units = unitKelas_(d.kelasId).filter(function (u) { return u.tipe !== 'kuis_latihan' && TIPE_TES.indexOf(u.tipe) >= 0; }), sudah = {};
  return units.map(function (u) {
    var pk = paketUnit_(u); if (sudah[pk]) return null; sudah[pk] = 1;
    var r = rekapIsian_(pk); if (!r.length) return null;
    return { unitId: u.id, nama: namaUnit_(u), judul: u.judul || '', soal: r.length,
      perlu: r.reduce(function (a, s) { return a + s.salah.length; }, 0), peserta: r.reduce(function (a, s) { return a + s.salah.reduce(function (b, x) { return b + x.peserta; }, 0); }, 0) };
  }).filter(Boolean);
});
adminAksi_('adminIsianSoal', function (d) {
  var u = baca_('Unit').filter(function (x) { return x.id === d.unitId; })[0];
  if (!u) throw Galat('Tes tidak ditemukan.');
  return { unitId: u.id, nama: namaUnit_(u), judul: u.judul || '', soal: rekapIsian_(paketUnit_(u)) };
});
/** Nilai ulang semua pengerjaan yang memakai paket soal ini. Hanya kolom nilai yang ditulis (sekali tulis). */
function nilaiUlangPaket_(paketId) {
  var soal = paket_(paketId), sh = lembar_('Percobaan'), kol = kepala_('Percobaan').indexOf('nilai') + 1, last = sh.getLastRow();
  if (!kol || last < 2) return { percobaan: 0, peserta: 0, pids: [] };
  var rg = sh.getRange(2, kol, last - 1, 1), v = rg.getValues(), n = 0, pids = {};
  jawabanTerkirim_(paketId).forEach(function (x) {
    var baru = skorTes_(soal, x.jw).nilai, i = x.r._r - 2;
    if (i < 0 || i >= v.length || Math.abs((+v[i][0] || 0) - baru) < 0.001) return;
    v[i][0] = baru; x.r.nilai = baru; n++; pids[x.r.pendaftaran_id] = 1;
  });
  if (n) { rg.setValues(v); kotor_('Percobaan'); }
  return { percobaan: n, peserta: Object.keys(pids).length, pids: Object.keys(pids) };
}
adminAksi_('adminIsianTerima', function (d) {
  var jwb = String(d.jawaban === undefined || d.jawaban === null ? '' : d.jawaban).replace(/\|/g, ' ').trim();
  if (!jwb) throw Galat('Jawaban kosong.');
  var hasil = kunciTulis_(function () {
    var u = baca_('Unit').filter(function (x) { return x.id === d.unitId; })[0];
    if (!u) throw Galat('Tes tidak ditemukan.');
    var pk = paketUnit_(u), no = +String(d.soalId || '').split('#').pop();
    var baris = baca_('Soal', true).filter(function (r) { return String(r.paket_soal_id).trim() === pk && String(r.Soal || '').trim(); })[no - 1];
    var s = paket_(pk).filter(function (x) { return x.id === d.soalId; })[0];
    if (!baris || !s || s.tipe !== 'isian') throw Galat('Soal isian tidak ditemukan. Muat ulang halaman ini.');
    var kunci = s.kunci.slice(), n = normalIsian_(jwb), ada = kunci.some(function (k) { return normalIsian_(k) === n; });
    if (d.batal) {
      if (normalIsian_(kunci[0]) === n) throw Galat('Kunci utama tidak bisa dihapus dari sini. Ubah lewat Sheet bila perlu.');
      kunci = kunci.filter(function (k) { return normalIsian_(k) !== n; });
    } else if (!ada) kunci.push(jwb);
    else throw Galat('Jawaban ini sudah termasuk kunci.');
    lembar_('Soal').getRange(baris._r, kepala_('Soal').indexOf('Kunci') + 1, 1, 1).setValues([[kunci.join(' | ')]]);
    SpreadsheetApp.flush(); bersihkanCache();
    var r = nilaiUlangPaket_(pk);
    MEMO = {};
    var ak = {};
    baca_('Pendaftaran').forEach(function (p) {
      if (r.pids.indexOf(p.id) < 0) return;
      ak[p.angkatan_id] = 1;
      try { hitung_(p); } catch (e) {} /* status & nilai akhir ikut diperbarui */
    });
    var c = CacheService.getScriptCache(); Object.keys(ak).forEach(function (id) { c.remove('rk_' + id); });
    return { percobaan: r.percobaan, peserta: r.peserta };
  });
  MEMO = {};
  var u2 = baca_('Unit').filter(function (x) { return x.id === d.unitId; })[0];
  hasil.soal = rekapIsian_(paketUnit_(u2));
  return hasil;
});
adminAksi_('adminBatal', function (d) {
  var kls = kunciTulis_(function () { var p = pendaftaranAdmin_(d.pid); ubah_('Pendaftaran', p, { status: 'batal' }); return p.kelas_id; });
  aturAntrean_(kls);
  return true;
});
adminAksi_('adminResetPassword', function (d, saya, token) {
  return kunciTulis_(function () {
    var a = baca_('Akun').filter(function (x) { return x.id === d.akunId; })[0];
    if (!a) throw Galat('Akun tidak ditemukan.');
    var pw = String(Math.floor(100000 + Math.random() * 900000));
    ubah_('Akun', a, { sandi_hash: buatHash_(pw) });
    putuskanSesi_(a.id, token);
    return { password: pw, nama: a.nama, wa: String(a.no_wa) };
  });
});

/* ---------- mode peserta untuk admin ---------- */
/** Pratinjau: semua unit terbuka, kesempatan tak terbatas. Ikut: terdaftar di angkatan seperti peserta biasa.
    Keduanya ditandai kolom uji dan tidak dihitung di dashboard, peringkat, kuota, pengingat, alumni, maupun nomor sertifikat. */
adminAksi_('adminModePeserta', function (d, saya) {
  var k = baca_('Kelas').filter(function (x) { return x.id === d.kelasId; })[0];
  if (!k) throw Galat('Kelas tidak ditemukan.');
  var jenis = d.jenis === 'ikut' ? 'ikut' : 'pratinjau';
  return kunciTulis_(function () {
    var ada = baca_('Pendaftaran').filter(function (p) { return p.akun_id === saya.id && p.kelas_id === k.id && p.uji === jenis && STATUS_TUTUP.indexOf(p.status) < 0; })[0];
    if (ada && (jenis === 'pratinjau' || !d.angkatanId || ada.angkatan_id === d.angkatanId)) return { pid: ada.id };
    if (ada) ubah_('Pendaftaran', ada, { status: 'batal' });
    var akId = '';
    if (jenis === 'ikut') {
      var ak = baca_('Angkatan').filter(function (a) { return a.id === d.angkatanId && a.kelas_id === k.id; })[0];
      if (!ak) throw Galat('Pilih angkatan yang ingin diikuti.');
      akId = ak.id;
    }
    var p = { id: idBaru_('P'), akun_id: saya.id, angkatan_id: akId, kelas_id: k.id, percobaan_ke: 1, status: jenis === 'pratinjau' ? 'aktif' : 'menunggu', nilai_akhir: '', tanggal_daftar: Date.now(), bayar_status: +k.biaya > 0 ? 'terverifikasi' : '', uji: jenis };
    tambah_('Pendaftaran', p);
    return { pid: p.id };
  });
});
/** Mulai ulang dari nol: hapus progres, pengerjaan tes, dan skor kuis milik pendaftaran uji. */
adminAksi_('adminModePesertaReset', function (d, saya) {
  return kunciTulis_(function () {
    var p = baca_('Pendaftaran').filter(function (x) { return x.id === d.pid && x.akun_id === saya.id && x.uji; })[0];
    if (!p) throw Galat('Data uji tidak ditemukan.');
    ['Progres', 'Percobaan', 'KuisSkor'].forEach(function (t) { var rows = baca_(t, true).filter(function (r) { return r.pendaftaran_id === p.id; }); if (rows.length) hapusBaris_(t, rows); });
    ubah_('Pendaftaran', p, { status: p.uji === 'pratinjau' ? 'aktif' : 'menunggu', nilai_akhir: '', tanggal_lulus: '', no_sertifikat: '' });
    MEMO = {};
    return true;
  });
});

/* ---------- kelas, unit, soal ---------- */
adminAksi_('adminKelas', function () {
  var hitungSoal = {}; baca_('Soal').forEach(function (r) { var k = teks_(r.paket_soal_id); if (k && teks_(r.Soal)) hitungSoal[k] = (hitungSoal[k] || 0) + 1; });
  return baca_('Kelas').map(function (k) {
    return { id: k.id, kode: k.kode, nama: k.nama, deskripsi: k.deskripsi, aktif: String(k.aktif).toUpperCase() !== 'N', aturan: aturan_(k), biaya: +k.biaya || 0, landing: landingKelas_(k),
      units: baca_('Unit').filter(function (u) { return u.kelas_id === k.id && !isPemanasan_(u); }).sort(function (a, b) { return (+a.urutan || 0) - (+b.urutan || 0); }).map(function (u) {
        var paket = teks_(u.paket_soal_id) || (TIPE_TES.indexOf(u.tipe) >= 0 ? u.id : '');
        if (paket) paket = paketAngkatan_(paket, ''); /* editor soal admin membuka versi terbaru */
        return { id: u.id, urutan: +u.urutan || 0, tipe: u.tipe, pemanasan: isPemanasan_(u), hariKe: isPemanasan_(u) ? 0 : (+u.hari_ke || 0), pekan: u.pekan, bab: u.bab, judul: u.judul, audio: u.audio_url || '', konten: String(u.konten || ''),
          paket: paket, wajib: !isPemanasan_(u) && String(u.wajib).toUpperCase() !== 'N', soal: paket ? hitungSoal[paket] || 0 : 0, nama: namaUnit_(u) };
      })
    };
  });
});
function angka_(v, min, maks, bawaan) { var n = +v; return isNaN(n) || v === '' ? bawaan : Math.max(min, Math.min(maks, n)); }
adminAksi_('adminKelasSimpan', function (d) {
  var a = d.aturan || {}, at = {
    hari_aktif: (a.hari_aktif || []).map(Number).filter(function (x) { return x >= 0 && x <= 6; }).sort(),
    jam_rilis: /^\d{1,2}:\d{2}$/.test(a.jam_rilis || '') ? ('0' + a.jam_rilis).slice(-5) : '08:00',
    masa_normal_bulan: angka_(a.masa_normal_bulan, 0, 12, 1), masa_toleransi_bulan: angka_(a.masa_toleransi_bulan, 0, 12, 1), batas_lulus: angka_(a.batas_lulus, 0, 100, 60),
    bobot: { tes_harian: angka_((a.bobot || {}).tes_harian, 0, 100, 20), tes_pekanan: angka_((a.bobot || {}).tes_pekanan, 0, 100, 30), ujian: angka_((a.bobot || {}).ujian, 0, 100, 50) },
    kesempatan: { tes_harian: angka_((a.kesempatan || {}).tes_harian, 0, 9, 2), tes_pekanan: angka_((a.kesempatan || {}).tes_pekanan, 0, 9, 2), ujian: angka_((a.kesempatan || {}).ujian, 0, 9, 2), kuis_latihan: 0 },
    durasi: { tes_harian: angka_((a.durasi || {}).tes_harian, 0, 600, 15), tes_pekanan: angka_((a.durasi || {}).tes_pekanan, 0, 600, 30), ujian: angka_((a.durasi || {}).ujian, 0, 600, 60) },
    detik_kuis: angka_(a.detik_kuis, 0, 300, 20),
    saat_penuh: a.saat_penuh === 'tutup' ? 'tutup' : 'antre'
  };
  if (!at.hari_aktif.length) throw Galat('Pilih minimal satu hari aktif.');
  var o = { kode: teks_(d.kode).toUpperCase(), nama: teks_(d.nama), deskripsi: teks_(d.deskripsi), aturan_json: JSON.stringify(at), aktif: d.aktif === false ? 'N' : 'Y', biaya: angka_(d.biaya, 0, 100000000, 0) };
  if (!o.nama || !o.kode) throw Galat('Isi kode dan nama kelas.');
  if (!/^[A-Z0-9]{2,8}$/.test(o.kode)) throw Galat('Kode kelas 2–8 huruf/angka, mis. PIS.');
  var id = kunciTulis_(function () {
    var k = d.id ? baca_('Kelas').filter(function (x) { return x.id === d.id; })[0] : null;
    if (d.id && !k) throw Galat('Kelas tidak ditemukan.');
    if (baca_('Kelas').some(function (x) { return x.kode === o.kode && (!k || x.id !== k.id); })) throw Galat('Kode ' + o.kode + ' sudah dipakai kelas lain.');
    if (k) { ubah_('Kelas', k, o); return k.id; }
    o.id = o.kode; tambah_('Kelas', o);
    if (d.susun) susunUnit_(o, d.susun);
    return o.id;
  });
  bersihkanCache();
  return { id: id };
});
adminAksi_('adminUnitSimpan', function (d) {
  var tipe = ['materi', 'tes_harian', 'kuis_latihan', 'tes_pekanan', 'ujian'].indexOf(d.tipe) >= 0 ? d.tipe : '';
  if (!tipe) throw Galat('Pilih tipe unit.');
  var pem = !!d.pemanasan || String(d.hariKe) === '0';
  if (pem && tipe !== 'materi' && tipe !== 'tes_harian') throw Galat('Unit pemanasan hanya untuk tipe Materi atau Tes harian.');
  var o = { tipe: tipe, hari_ke: pem ? 0 : angka_(d.hariKe, 1, 400, 1), pekan: pem ? '0' : teks_(d.pekan), bab: pem ? '0' : teks_(d.bab), judul: teks_(d.judul), audio_url: teks_(d.audio), konten: String(d.konten || ''),
    wajib: pem || tipe === 'kuis_latihan' || d.wajib === false ? 'N' : 'Y', urutan: pem ? 0 : angka_(d.urutan, 0, 9999, 0) };
  if (o.konten.length > 45000) throw Galat('Ringkasan terlalu panjang (maksimal ±45.000 karakter).');
  if (!pem && (tipe === 'materi' || tipe === 'tes_harian') && !o.bab) throw Galat('Isi nomor bab.');
  if (!pem && (tipe === 'tes_pekanan' || tipe === 'kuis_latihan') && !o.pekan) throw Galat('Isi nomor pekan.');
  var id = kunciTulis_(function () {
    if (d.id) {
      var u = baca_('Unit').filter(function (x) { return x.id === d.id; })[0];
      if (!u) throw Galat('Unit tidak ditemukan.');
      ubah_('Unit', u, o); return u.id;
    }
    var k = baca_('Kelas').filter(function (x) { return x.id === d.kelasId; })[0];
    if (!k) throw Galat('Kelas tidak ditemukan.');
    var ada = baca_('Unit').filter(function (x) { return x.kelas_id === k.id; });
    var dasar = k.kode + '-' + ({ materi: 'M', tes_harian: 'TH', kuis_latihan: 'KL', tes_pekanan: 'TP', ujian: 'UA' })[tipe] + (tipe === 'ujian' ? '' : ('0' + (pem ? '0' : (o.bab || o.pekan))).slice(-2)), nid = dasar, n = 1;
    while (baca_('Unit').some(function (x) { return x.id === nid; })) nid = dasar + '-' + (++n);
    o.id = nid; o.kelas_id = k.id; o.paket_soal_id = tipe === 'materi' ? '' : nid;
    if (!pem && !o.urutan) o.urutan = ada.reduce(function (m, x) { return Math.max(m, +x.urutan || 0); }, 0) + 1;
    tambah_('Unit', o); return nid;
  });
  bersihkanCache();
  return { id: id };
});
adminAksi_('adminUnitHapus', function (d) {
  var r = kunciTulis_(function () {
    var u = baca_('Unit').filter(function (x) { return x.id === d.id; })[0];
    if (!u) throw Galat('Unit tidak ditemukan.');
    if (baca_('Progres').some(function (x) { return x.unit_id === u.id; }) || baca_('Percobaan').some(function (x) { return x.unit_id === u.id; }))
      throw Galat('Unit ini sudah dikerjakan peserta, jadi tidak bisa dihapus. Ubah isinya saja.');
    hapusBaris_('Unit', [u]); return true;
  });
  bersihkanCache();
  return r;
});
/* ---------- editor soal ----------
   Nomor soal dipakai sebagai penanda jawaban (PIS-TH01#3), dan nilai peserta disimpan saat tes dikirim.
   Jadi selama masih ada peserta di angkatan yang BELUM berakhir yang sudah mengerjakan paket ini, soal hanya
   boleh direvisi isinya (tidak ditambah, dihapus, atau digeser). Begitu masa angkatan itu berakhir, paket bebas
   diubah untuk angkatan berikutnya; nilai angkatan lama tetap aman karena sudah tersimpan. */
function barisPaket_(paket, segar) { return baca_('Soal', segar).filter(function (r) { return teks_(r.paket_soal_id) === paket && teks_(r.Soal); }); }
function kunciPaket_(paket) {
  var dasar = dasarPaket_(paket), versi = versiPaket_(dasar);
  var unit = {}; baca_('Unit').forEach(function (u) { if (teks_(u.paket_soal_id) === dasar && String(u.tipe).toLowerCase() !== 'kuis') unit[u.id] = u.kelas_id; });
  if (!Object.keys(unit).length) return null;
  var pend = {}; pendNyata_().forEach(function (p) { pend[p.id] = p; });
  var ak = {}; baca_('Angkatan').forEach(function (a) { ak[a.id] = a; });
  var kls = {}; baca_('Kelas').forEach(function (k) { kls[k.id] = k; });
  var kini = Date.now(), nama = {}, n = 0;
  baca_('Percobaan').forEach(function (c) {
    if (!unit[c.unit_id]) return;
    var p = pend[c.pendaftaran_id]; if (!p || STATUS_TUTUP.indexOf(p.status) >= 0) return;
    var a = ak[p.angkatan_id]; if (!a || pilihVersi_(dasar, versi, p.angkatan_id) !== paket) return;
    var per = periode_(p, a, aturan_(kls[p.kelas_id]));
    if (per && kini <= per.tolMs) { nama[a.nama] = 1; n++; }
  });
  return n ? { angkatan: Object.keys(nama).join(', ') } : null;
}
function cekKunciPaket_(paket) {
  var k = kunciPaket_(paket);
  if (k) throw Galat('Paket ' + paket + ' sudah dikerjakan peserta ' + k.angkatan + ' yang masih berjalan. Soalnya hanya bisa direvisi (tidak ditambah, dihapus, atau digeser) sampai masa angkatan itu berakhir.');
}
adminAksi_('adminSoal', function (d) {
  var paket = teks_(d.paket);
  var list = barisPaket_(paket).map(function (r) {
    var o = {}; TABEL.Soal.slice(1).forEach(function (k) { o[k] = teks_(r[k]); }); return o;
  });
  var k = kunciPaket_(paket);
  // bentuk lama (array) tetap didukung lewat properti: aplikasi baru membaca .soal & .kunci
  return { soal: list, kunci: k ? k.angkatan : '' };
});
/** Simpan satu soal: no = nomor soal (1, 2, …) untuk mengubah, kosong untuk soal baru; ke = nomor tujuan bila digeser. */
adminAksi_('adminSoalSimpan', function (d) {
  var paket = teks_(d.paket), b = d.soal || {};
  if (!paket) throw Galat('Paket soal belum dipilih.');
  var alasan = cekBarisSoal_(b); if (alasan) throw Galat(alasan + '.');
  var nilai = { Tipe: teks_(b.tipe).toUpperCase(), Bab: teks_(b.bab), Soal: teks_(b.soal), Kunci: teks_(b.kunci), Pembahasan: teks_(b.pembahasan), Poin: teks_(b.poin) || '1' };
  'ABCDEF'.split('').forEach(function (h) { nilai[h] = teks_(b[h]); });
  var r = kunciTulis_(function () {
    var rows = barisPaket_(paket, true), no = +d.no || 0, ke = +d.ke || 0;
    if (no && (no < 1 || no > rows.length)) throw Galat('Soal nomor ' + no + ' tidak ditemukan. Muat ulang daftar soal.');
    var terkunci = kunciPaket_(paket);
    if (no && (!ke || ke === no)) {
      if (terkunci && nilai.Tipe !== teks_(rows[no - 1].Tipe).toUpperCase()) throw Galat('Tipe soal tidak bisa diubah selama paket ini dipakai angkatan yang masih berjalan.');
      ubah_('Soal', rows[no - 1], nilai); delete MEMO.Soal; return { no: no };
    }
    if (terkunci) cekKunciPaket_(paket);
    var data = rows.map(function (x) { var o = {}; TABEL.Soal.forEach(function (k) { o[k] = x[k]; }); return o; });
    var baru = Object.assign({ paket_soal_id: paket }, nilai);
    if (no) data.splice(no - 1, 1);
    var tujuan = Math.max(1, Math.min(ke || (no || data.length + 1), data.length + 1));
    data.splice(tujuan - 1, 0, baru);
    tulisUlangPaket_(paket, rows, data);
    return { no: tujuan };
  });
  bersihkanCache();
  return r;
});
adminAksi_('adminSoalHapus', function (d) {
  var paket = teks_(d.paket);
  var r = kunciTulis_(function () {
    cekKunciPaket_(paket);
    var rows = barisPaket_(paket, true), no = +d.no || 0;
    if (no < 1 || no > rows.length) throw Galat('Soal tidak ditemukan. Muat ulang daftar soal.');
    hapusBaris_('Soal', [rows[no - 1]]);
    return true;
  });
  bersihkanCache();
  return r;
});
function tulisUlangPaket_(paket, lama, data) {
  hapusBaris_('Soal', lama);
  if (!data.length) return;
  var s = lembar_('Soal'), k = kepala_('Soal');
  s.getRange(s.getLastRow() + 1, 1, data.length, k.length).setNumberFormat('@').setValues(data.map(function (o) { return k.map(function (x) { return o[x] === undefined || o[x] === null ? '' : String(o[x]); }); }));
  delete MEMO.Soal;
}
var TIPE_SOAL_SAH = ['PG', 'PGB', 'BS', 'ISIAN', 'JODOH', 'URAIAN'];
function cekBarisSoal_(b) {
  var tipe = teks_(b.tipe).toUpperCase(), kunci = teks_(b.kunci), opsi = 'ABCDEF'.split('').filter(function (h) { return teks_(b[h]); });
  if (TIPE_SOAL_SAH.indexOf(tipe) < 0) return 'Tipe harus PG, PGB, BS, ISIAN, JODOH, atau URAIAN';
  if (!teks_(b.soal)) return 'Teks soal kosong';
  if (tipe === 'PG') { if (opsi.length < 2) return 'PG butuh minimal 2 pilihan'; if (opsi.indexOf(kunci.toUpperCase()) < 0) return 'Kunci PG harus huruf pilihan yang terisi'; }
  if (tipe === 'PGB') { var ks = kunci.toUpperCase().split(/[,;\s]+/).filter(Boolean); if (!ks.length || ks.some(function (k) { return opsi.indexOf(k) < 0; })) return 'Kunci PGB: huruf pilihan dipisah koma, mis. A,C'; }
  if (tipe === 'BS' && !/^(b|s|benar|salah)$/i.test(kunci)) return 'Kunci BS ditulis B atau S';
  if (tipe === 'ISIAN' && !kunci) return 'Kunci ISIAN kosong';
  if (tipe === 'JODOH') { if (opsi.length < 2) return 'JODOH butuh minimal 2 pasangan'; if (opsi.some(function (h) { return teks_(b[h]).indexOf('=') < 0; })) return 'Pasangan JODOH ditulis "kiri = kanan"'; }
  return '';
}
adminAksi_('adminSoalImpor', function (d) {
  var paket = teks_(d.paket), baris = Array.isArray(d.baris) ? d.baris : [];
  if (!paket) throw Galat('Paket soal belum dipilih.');
  if (!baris.length) throw Galat('Belum ada soal.');
  if (baris.length > 300) throw Galat('Maksimal 300 soal sekali impor.');
  var salah = [];
  baris.forEach(function (b, i) { var a = cekBarisSoal_(b); if (a) salah.push({ baris: i + 1, alasan: a }); });
  if (salah.length) return { salah: salah, disimpan: 0 };
  var r = kunciTulis_(function () {
    cekKunciPaket_(paket);
    if (d.mode === 'ganti') hapusBaris_('Soal', baca_('Soal').filter(function (x) { return teks_(x.paket_soal_id) === paket; }));
    var nilai = baris.map(function (b) {
      var t = teks_(b.tipe).toUpperCase();
      return [paket, t, teks_(b.bab), teks_(b.soal), teks_(b.A), teks_(b.B), teks_(b.C), teks_(b.D), teks_(b.E), teks_(b.F), teks_(b.kunci), teks_(b.pembahasan), teks_(b.poin) || '1'];
    });
    var s = lembar_('Soal'), awal = s.getLastRow() + 1;
    s.getRange(awal, 1, nilai.length, nilai[0].length).setNumberFormat('@').setValues(nilai);
    delete MEMO.Soal;
    return { salah: [], disimpan: nilai.length };
  });
  bersihkanCache();
  return r;
});

/* ================= sertifikat & transkrip (Fase 2 bagian 9) ================= */
/** Nomor: KHOBAR/[kode kelas]/A[angkatan]/[urut], mis. KHOBAR/PIS/A01/007. */
function nomorSertifikat_(k, ak, p) {
  if (p && p.uji) return 'KHOBAR/' + k.kode + '/CONTOH';
  var m = String(ak && ak.id || '').match(/-A(\d+)$/), no = m ? +m[1] : angkatanKelas_(k.id).map(function (x) { return x.id; }).indexOf(ak && ak.id) + 1;
  var awal = 'KHOBAR/' + k.kode + '/A' + ('0' + Math.max(1, no)).slice(-2) + '/';
  var urut = baca_('Pendaftaran').reduce(function (mx, p) { var t = String(p.no_sertifikat || ''); return t.indexOf(awal) === 0 ? Math.max(mx, +t.slice(awal.length) || 0) : mx; }, 0) + 1;
  return awal + ('00' + urut).slice(-3);
}
function predikat_(n) { n = +n || 0; return n >= 100 ? "Mumtaz Murtafi'" : n >= 90 ? 'Mumtaz' : n >= 80 ? 'Jayyid Jiddan' : n >= 70 ? 'Jayyid' : n >= 60 ? 'Maqbul' : 'Rasib'; }
var BAWAAN_SERT = { namaLembaga: 'KHOBAR', subjudul: 'Kelas Halaqoh Bahasa Arab', kota: '', tampilNilai: 'predikat', pengajarNama: '', pengajarJabatan: 'Pengajar', pimpinanNama: '', pimpinanJabatan: '',
  bankNama: '', rekeningNo: '', rekeningNama: '', danaNo: '', danaNama: '', donasiAktif: 'Y', donasiPesan: '', sosmed: '@khobar.id', kontakWa: '', linkInfo: '', linkPanduan: '', fbUrl: 'https://web.facebook.com/fp.khobar', ytUrl: 'https://youtube.com/@khobar_channel', sapaan: 'Ikhwah wa akhawat fillah' };
var GAMBAR_SERT = ['pengajar', 'pimpinan', 'stempel', 'qris'];
function pengaturan_() {
  var o = {}; Object.keys(BAWAAN_SERT).forEach(function (k) { o[k] = BAWAAN_SERT[k]; });
  baca_('Pengaturan').forEach(function (r) { var k = String(r.kunci); if (k && k.indexOf('img_') !== 0) o[k] = String(r.nilai === undefined ? '' : r.nilai); });
  return o;
}
function simpanPengaturan_(o) {
  var s = lembar_('Pengaturan'), ada = baca_('Pengaturan');
  Object.keys(o).forEach(function (k) {
    var r = ada.filter(function (x) { return x.kunci === k; })[0];
    if (r) s.getRange(r._r, 2).setValue(o[k]); else { s.appendRow([k, o[k]]); }
  });
  delete MEMO.Pengaturan; bersihkanCache();
}
/** Gambar tanda tangan/stempel disimpan di tab Pengaturan, dipecah per 40.000 karakter (batas isi satu sel). */
function gambar_(jenis) {
  var bag = baca_('Pengaturan').filter(function (r) { return String(r.kunci).indexOf('img_' + jenis + '#') === 0; })
    .sort(function (a, b) { return (+String(a.kunci).split('#')[1]) - (+String(b.kunci).split('#')[1]); });
  return bag.map(function (r) { return String(r.nilai); }).join('');
}
function paketGambar_() {
  var p = pengaturan_(), g = {}; GAMBAR_SERT.forEach(function (j) { g[j] = gambar_(j); });
  return { guru: { pengajar: g.pengajar }, pimpinan: p.pimpinanNama ? { nama: p.pimpinanNama, jabatan: p.pimpinanJabatan || 'Pimpinan', img: g.pimpinan } : null, stempel: g.stempel };
}
function lembagaSert_() { var p = pengaturan_(); return { namaLembaga: p.namaLembaga || 'KHOBAR', subjudul: p.subjudul, kota: p.kota, tampilNilai: p.tampilNilai || 'predikat' }; }

/** Data satu sertifikat + transkrip dari pendaftaran yang lulus. */
function dataSertifikat_(p) {
  var st = hitung_(p);
  if (st.status !== 'lulus') throw Galat('Sertifikat tersedia setelah dinyatakan lulus.');
  if (!st.p.no_sertifikat) { MEMO = {}; st = hitung_(baca_('Pendaftaran').filter(function (x) { return x.id === p.id; })[0]); }
  var a = baca_('Akun').filter(function (x) { return x.id === p.akun_id; })[0] || {}, set = pengaturan_(), per = st.periode;
  var lulus = tglDariMs_(+st.p.tanggal_lulus || Date.now());
  var judulBab = {}; st.units.forEach(function (x) { if (!x.pemanasan && x.tipe === 'materi') judulBab[x.bab] = x.judul && x.judul !== x.nama ? x.judul : ''; });
  var baris = function (tp) { return st.units.filter(function (x) { return !x.pemanasan && x.tipe === tp && x.wajib; }).map(function (x) { return { nama: x.nama, judul: tp === 'tes_harian' ? judulBab[x.bab] || '' : x.judul && x.judul !== x.nama ? x.judul : '', nilai: x.nilai, dikerjakan: x.dikerjakan }; }); };
  return {
    nomor: st.p.no_sertifikat, nama: a.nama_sertifikat || a.nama || '', namaArab: a.nama_arab || '', jk: a.jenis_kelamin, kitab: st.kelas.nama, kitabArab: '', online: true,
    frasa: 'yang telah menyelesaikan kelas', mulai: per ? per.mulai : '', selesai: lulus, tanggal: lulus, nilai: st.nilaiAkhir, predikat: predikat_(st.nilaiAkhir), status: 'sah',
    guru: [{ id: 'pengajar', nama: set.pengajarNama || 'Pengajar KHOBAR', jabatan: set.pengajarJabatan || 'Pengajar' }],
    angkatan: st.angkatan ? st.angkatan.nama : '', kodeKelas: st.kelas.kode, batasLulus: st.aturan.batas_lulus, bobot: st.aturan.bobot, rinci: st.rinci,
    tesHarian: baris('tes_harian'), tesPekanan: baris('tes_pekanan'), ujian: baris('ujian'), bab: st.units.filter(function (x) { return !x.pemanasan && x.tipe === 'materi'; }).length
  };
}
AKSI.sertifikatSaya = function (d, saya) {
  var p = baca_('Pendaftaran').filter(function (x) { return x.id === d.pid; })[0];
  if (!p || (p.akun_id !== saya.id && !isAdmin_(saya))) throw Galat('Data pendaftaran tidak ditemukan.');
  if (!isAdmin_(saya) && !baca_('Ulasan').some(function (u) { return u.pendaftaran_id === p.id; })) throw Galat('Isi penilaian program dulu sebelum mengunduh sertifikat.', 'ULASAN');
  return { sertifikat: [dataSertifikat_(p)], lembaga: lembagaSert_(), gambar: paketGambar_() };
};
adminAksi_('adminSertifikatAngkatan', function (d) {
  var ps = pendNyata_().filter(function (p) { return p.angkatan_id === d.id && STATUS_TUTUP.indexOf(p.status) < 0; });
  var list = []; ps.forEach(function (p) { if (hitung_(p).status === 'lulus') list.push(dataSertifikat_(baca_('Pendaftaran').filter(function (x) { return x.id === p.id; })[0])); });
  list.sort(function (a, b) { return a.nomor < b.nomor ? -1 : 1; });
  return { sertifikat: list, lembaga: lembagaSert_(), gambar: paketGambar_() };
});
/** Cek keaslian (publik, dipakai halaman ?kode=). */
AKSI.sertifikatCek = function (d) {
  var kode = String(d.kode || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^KHOBAR\/[A-Z0-9]{2,8}\/A\d{2,}\/\d{3,}$/.test(kode)) return { hasil: 'format' };
  var p = pendNyata_().filter(function (x) { return String(x.no_sertifikat).toUpperCase() === kode; })[0];
  if (!p) return { hasil: 'tidak' };
  var a = baca_('Akun').filter(function (x) { return x.id === p.akun_id; })[0] || {}, k = baca_('Kelas').filter(function (x) { return x.id === p.kelas_id; })[0] || {};
  var ak = baca_('Angkatan').filter(function (x) { return x.id === p.angkatan_id; })[0] || {};
  var sah = p.status === 'lulus';
  return { hasil: sah ? 'sah' : 'dicabut', sertifikat: { nomor: p.no_sertifikat, nama: a.nama_sertifikat || a.nama || '', namaArab: a.nama_arab || '', kelas: k.nama || '', angkatan: ak.nama || '',
    predikat: predikat_(p.nilai_akhir), nilai: +p.nilai_akhir || 0, tanggal: p.tanggal_lulus ? tglDariMs_(+p.tanggal_lulus) : '', alasan: sah ? '' : 'Pendaftaran ini sudah dibatalkan admin.' } };
};
adminAksi_('adminPengaturan', function () {
  var p = pengaturan_(), ada = {}; GAMBAR_SERT.forEach(function (j) { ada[j] = gambar_(j); });
  return { pengaturan: p, gambar: ada };
});
adminAksi_('adminPengaturanSimpan', function (d) {
  var o = {}; Object.keys(BAWAAN_SERT).forEach(function (k) { if (d[k] !== undefined) o[k] = teks_(d[k]); });
  Object.keys(d).forEach(function (k) { if (/^tpl_[a-z_]{2,20}$/.test(k)) o[k] = String(d[k] || '').slice(0, 2000); });
  if (o.tampilNilai && ['predikat', 'lengkap', 'tidak'].indexOf(o.tampilNilai) < 0) o.tampilNilai = 'predikat';
  kunciTulis_(function () { simpanPengaturan_(o); });
  return pengaturan_();
});
adminAksi_('adminGambarSimpan', function (d) {
  if (GAMBAR_SERT.indexOf(d.jenis) < 0) throw Galat('Jenis gambar tidak dikenal.');
  var data = String(d.data || '');
  if (data && !/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(data)) throw Galat('Gambar harus PNG.');
  if (data.length > 600000) throw Galat('Gambar terlalu besar. Pakai foto yang lebih kecil.');
  kunciTulis_(function () {
    hapusBaris_('Pengaturan', baca_('Pengaturan').filter(function (r) { return String(r.kunci).indexOf('img_' + d.jenis + '#') === 0; }));
    var s = lembar_('Pengaturan'), rows = [];
    for (var i = 0; i * 40000 < data.length; i++) rows.push(['img_' + d.jenis + '#' + i, data.slice(i * 40000, (i + 1) * 40000)]);
    if (rows.length) s.getRange(s.getLastRow() + 1, 1, rows.length, 2).setNumberFormat('@').setValues(rows);
    delete MEMO.Pengaturan;
  });
  bersihkanCache();
  return true;
});

/* ================= pembayaran, ulasan, donasi, landing page ================= */
function infoRekening_() {
  var p = pengaturan_();
  return { bank: p.bankNama, no: p.rekeningNo, nama: p.rekeningNama, qris: gambar_('qris'), kontakWa: p.kontakWa, danaNo: p.danaNo, danaNama: p.danaNama };
}
/** Publik: rekening pembayaran untuk halaman pemesanan buku (buku/sharaf/). Hanya data yang memang ditampilkan ke pembeli. */
AKSI.rekening = function () {
  var r = infoRekening_();
  var dana = String(r.danaNo || '').trim(); if (/^8\d{8,13}$/.test(dana)) dana = '0' + dana; /* nomor HP yang terbaca angka oleh Sheet kehilangan 0 di depan */
  return { bank: r.bank, no: r.no, nama: r.nama, qris: r.qris, danaNo: dana, danaNama: r.danaNama };
};
/* ================= notifikasi HP (Web Push lewat Firebase Cloud Messaging) =================
   Permintaan Ustadz (15 Des 2026). Peserta mengaktifkan di aplikasi → token disimpan di tab Notif.
   Kunci rahasia akun layanan Firebase disimpan di Script Properties `FCM_SA` (isi file .json), TIDAK di repo.
   Pengingat otomatis: pemicu tiap jam → `pengingatOtomatis` (pagi 08.xx: bab baru terbuka; malam 19.xx: satu pesan terpenting
   — kelas dimulai besok / masa percobaan / batas 3 hari lagi / bab hari ini belum selesai). Maks. 2 notifikasi otomatis per hari.
   Admin: pengumuman manual ke satu angkatan (adminNotifKirim). */
var URL_APLIKASI = 'https://itakh.github.io/khobar-id/';
function fcmSA_() { var t = PropertiesService.getScriptProperties().getProperty('FCM_SA'); if (!t) return null; try { return JSON.parse(t); } catch (e) { return null; } }
function b64url_(x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ''); }
function fcmAkses_() {
  var c = CacheService.getScriptCache(), ada = c.get('fcm_akses'); if (ada) return ada;
  var sa = fcmSA_(); if (!sa || !sa.private_key || !sa.client_email) throw Galat('Notifikasi belum disiapkan: isi FCM_SA di Script Properties.', 'FCM');
  var kini = Math.floor(Date.now() / 1000);
  var isi = b64url_(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64url_(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: kini, exp: kini + 3600 }));
  var jwt = isi + '.' + b64url_(Utilities.computeRsaSha256Signature(isi, sa.private_key));
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }, muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (!j.access_token) throw Galat('Gagal masuk ke Firebase: ' + (j.error_description || j.error || r.getResponseCode()), 'FCM');
  c.put('fcm_akses', j.access_token, 3000);
  return j.access_token;
}
/** Kirim banyak notifikasi sekaligus. daftar: [{token, judul, isi, url, tag}]. Token yang sudah mati ditandai aktif = N. */
function kirimNotif_(daftar) {
  if (!daftar.length) return { terkirim: 0, gagal: 0, mati: 0 };
  var akses = fcmAkses_(), sa = fcmSA_(), alamat = 'https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send';
  var hasil = { terkirim: 0, gagal: 0, mati: 0 }, mati = [];
  for (var i = 0; i < daftar.length; i += 50) {
    var bag = daftar.slice(i, i + 50);
    var res = UrlFetchApp.fetchAll(bag.map(function (m) {
      return { url: alamat, method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + akses }, muteHttpExceptions: true,
        payload: JSON.stringify({ message: { token: m.token, data: { judul: String(m.judul || 'KHOBAR'), isi: String(m.isi || ''), url: String(m.url || URL_APLIKASI), tag: String(m.tag || 'khobar') },
          webpush: { headers: { Urgency: 'high', TTL: '43200' } } } }) };
    }));
    res.forEach(function (r, k) {
      var kode = r.getResponseCode();
      if (kode === 200) hasil.terkirim++;
      else if (kode === 404 || (kode === 400 && /registration token|UNREGISTERED|not a valid FCM/i.test(r.getContentText()))) { hasil.mati++; mati.push(bag[k].token); }
      else hasil.gagal++;
    });
  }
  if (mati.length) kunciTulis_(function () {
    baca_('Notif', true).forEach(function (n) { if (mati.indexOf(n.token) >= 0 && n.aktif !== 'N') ubah_('Notif', n, { aktif: 'N' }); });
  });
  return hasil;
}
function tokenAkun_() {
  var o = {};
  baca_('Notif').forEach(function (n) { if (n.aktif !== 'N' && n.token) (o[n.akun_id] = o[n.akun_id] || []).push(String(n.token)); });
  return o;
}
AKSI.notifDaftar = function (d, saya) {
  var token = teks_(d.token);
  if (token.length < 20 || token.length > 4096) throw Galat('Token notifikasi tidak valid.');
  var baru = kunciTulis_(function () {
    var ada = baca_('Notif', true).filter(function (n) { return n.token === token; })[0], kini = Date.now();
    if (ada) { ubah_('Notif', ada, { akun_id: saya.id, aktif: 'Y', terakhir: kini, perangkat: teks_(d.perangkat).slice(0, 120) || ada.perangkat }); return false; }
    tambah_('Notif', { token: token, akun_id: saya.id, perangkat: teks_(d.perangkat).slice(0, 120), dibuat_pada: kini, terakhir: kini, aktif: 'Y' });
    return true;
  });
  var uji = null;
  if (d.uji && fcmSA_()) { try { uji = kirimNotif_([{ token: token, judul: 'Pengingat KHOBAR aktif', isi: 'Kabar bab baru dan pengingat belajar akan muncul di sini, in syaa Allah.', tag: 'uji' }]); } catch (e) { uji = { galat: e.message }; } }
  return { baru: baru, uji: uji };
};
AKSI.notifHapus = function (d, saya) {
  var token = teks_(d.token);
  kunciTulis_(function () { baca_('Notif', true).forEach(function (n) { if (n.token === token && n.akun_id === saya.id && n.aktif !== 'N') ubah_('Notif', n, { aktif: 'N' }); }); });
  return true;
};
/** Satu pesan pengingat untuk satu peserta, atau null. st = hitung_(p). */
function pesanPengingat_(st, slot, tgl, kini) {
  var per = st.periode; if (!per || st.p.uji || STATUS_IKUT.indexOf(st.status) < 0) return null;
  var hariIni = st.units.filter(function (u) { return !u.pemanasan && u.wajib && u.rilisTgl === tgl; });
  var namaMateri = function (u) { return 'Bab ' + u.bab + (u.judul && !/^bab\s*\d+$/i.test(u.judul) ? ' · ' + u.judul : ''); };
  if (slot === 'pagi') {
    if (st.fase !== 'aktif' && st.fase !== 'toleransi') return null;
    var m = hariIni.filter(function (u) { return u.tipe === 'materi'; })[0];
    if (m) return { judul: namaMateri(m) + ' sudah terbuka', isi: 'Simak materinya hari ini, lalu kerjakan tes hariannya. Semangat!', tag: 'bab-' + m.bab };
    var t = hariIni.filter(function (u) { return u.tipe === 'tes_pekanan' || u.tipe === 'ujian'; })[0];
    if (t) return { judul: t.nama + ' sudah dibuka', isi: 'Kerjakan sebelum masa belajar berakhir. Bismillah.', tag: t.tipe };
    return null;
  }
  if (st.fase === 'menunggu' && per.mulai === geser_(tgl, 1)) return { judul: 'Kelas dimulai besok', isi: 'Bab 1 terbuka besok pukul ' + String(st.aturan.jam_rilis).replace(':', '.') + ' WIB. Bismillah, sampai jumpa di kelas.', tag: 'mulai' };
  if (st.fase !== 'aktif' && st.fase !== 'toleransi') return null;
  var jp = st.angkatan ? jadwalPercobaan_(st.angkatan) : null;
  var adaTes = st.units.some(function (u) { return u.tipe === 'tes_harian' && u.dikerjakan > 0; });
  if (jp && st.fase === 'aktif' && kini >= jp.peringatanMs && kini <= jp.batasMs && !adaTes)
    return { judul: 'Masa percobaan berakhir ' + labelTgl_(jp.batas, true).replace(/ \d{4}$/, ''), isi: 'Anda belum mengerjakan satu pun tes harian. Cukup satu tes harian agar tetap di kelas.', tag: 'percobaan' };
  var batas = st.fase === 'aktif' ? per.normal : per.tol;
  if (batas === geser_(tgl, 3) && st.status !== 'lulus') return { judul: (st.fase === 'aktif' ? 'Masa belajar' : 'Masa toleransi') + ' tinggal 3 hari', isi: 'Selesaikan materi dan tes yang tersisa sebelum ' + labelTgl_(batas, true).replace(/ \d{4}$/, '') + '.', tag: 'batas' };
  var belum = hariIni.filter(function (u) { return u.tipe !== 'kuis_latihan' && !u.selesai; })[0];
  if (belum) return { judul: (belum.tipe === 'materi' ? namaMateri(belum) : belum.nama) + ' belum selesai', isi: 'Masih ada waktu malam ini. Sedikit demi sedikit, lama-lama menjadi bukit.', tag: 'malam-' + (belum.bab || belum.tipe) };
  return null;
}
/** Dijalankan pemicu tiap jam. Pagi = pukul 08.xx WIB, malam = 19.xx WIB; tiap slot sekali sehari. */
function pengingatOtomatis() {
  var kini = Date.now(), jam = new Date(kini + JAM_WIB).getUTCHours(), slot = jam === 8 ? 'pagi' : jam === 19 ? 'malam' : '';
  if (!slot || !fcmSA_()) return null;
  var tgl = tglDariMs_(kini), props = PropertiesService.getScriptProperties(), kunci = 'notif_' + tgl + '_' + slot;
  if (props.getProperty(kunci)) return null;
  props.setProperty(kunci, String(kini));
  return kirimPengingat_(slot, tgl, kini);
}
function kirimPengingat_(slot, tgl, kini) {
  MEMO = {};
  var tok = tokenAkun_(), daftar = [];
  if (!Object.keys(tok).length) return { terkirim: 0, peserta: 0 };
  var n = 0;
  baca_('Pendaftaran').forEach(function (p) {
    if (!tok[p.akun_id] || STATUS_IKUT.indexOf(p.status) < 0 || p.uji) return;
    var st; try { st = hitung_(p, { tanpaSimpan: true }); } catch (e) { return; }
    var m = pesanPengingat_(st, slot, tgl, kini); if (!m) return;
    n++;
    tok[p.akun_id].forEach(function (t) { daftar.push({ token: t, judul: m.judul, isi: m.isi, url: URL_APLIKASI, tag: m.tag }); });
  });
  var h = kirimNotif_(daftar); h.peserta = n;
  return h;
}
function pasangPengingatMenu() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'pengingatOtomatis') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pengingatOtomatis').timeBased().everyHours(1).create();
  var ok = !!fcmSA_();
  SpreadsheetApp.getUi().alert('Pengingat otomatis', 'Pemicu tiap jam sudah dipasang.' + (ok ? ' Notifikasi dikirim sekitar pukul 08.00 dan 19.00 WIB.' : '\n\nCatatan: FCM_SA belum diisi di Script Properties, jadi belum ada yang terkirim.'), SpreadsheetApp.getUi().ButtonSet.OK);
}
AKSI.adminNotifInfo = function (d, saya) {
  wajibAdmin_(saya);
  var tok = tokenAkun_(), ps = baca_('Pendaftaran').filter(function (p) { return p.angkatan_id === d.id && STATUS_IKUT.indexOf(p.status) >= 0 && !p.uji; });
  var pemicu = false; try { pemicu = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'pengingatOtomatis'; }); } catch (e) { pemicu = null; }
  return { siap: !!fcmSA_(), pemicu: pemicu, peserta: ps.length, aktif: ps.filter(function (p) { return tok[p.akun_id]; }).length };
};
AKSI.adminNotifKirim = function (d, saya) {
  wajibAdmin_(saya);
  var judul = teks_(d.judul).slice(0, 80), isi = teks_(d.isi).slice(0, 240);
  if (judul.length < 3) throw Galat('Isi judul pengumuman.');
  var tok = tokenAkun_(), daftar = [];
  var ps = baca_('Pendaftaran').filter(function (p) { return p.angkatan_id === d.id && STATUS_IKUT.indexOf(p.status) >= 0 && !p.uji && tok[p.akun_id]; });
  var akun = {}; ps.forEach(function (p) { akun[p.akun_id] = 1; });
  if (d.ujiSaya) { akun = {}; akun[saya.id] = 1; if (!tok[saya.id]) throw Galat('Notifikasi belum diaktifkan di HP Anda. Aktifkan dulu di Profil.'); }
  Object.keys(akun).forEach(function (a) { tok[a].forEach(function (t) { daftar.push({ token: t, judul: judul, isi: isi, url: URL_APLIKASI, tag: 'umum-' + Date.now() }); }); });
  var h = kirimNotif_(daftar); h.peserta = Object.keys(akun).length;
  return h;
};
/** Notifikasi ke peserta yang dicentang (d.pids) di satu angkatan. d.cek: hanya menghitung yang mengaktifkan pengingat.
    Sengaja aksi tersendiri: server versi lama menolaknya, bukan mengirim ke semua peserta. */
AKSI.adminNotifPilih = function (d, saya) {
  wajibAdmin_(saya);
  var mau = {}, n = 0;
  if (!Array.isArray(d.pids) || !d.pids.length) throw Galat('Belum ada peserta yang dipilih.');
  d.pids.forEach(function (x) { mau[String(x)] = 1; });
  var tok = tokenAkun_(), akun = {};
  baca_('Pendaftaran').forEach(function (p) {
    if (!mau[p.id] || p.angkatan_id !== d.id || STATUS_TUTUP.indexOf(p.status) >= 0 || p.uji) return;
    n++; if (tok[p.akun_id]) akun[p.akun_id] = 1;
  });
  var ids = Object.keys(akun);
  if (d.cek) return { siap: !!fcmSA_(), peserta: n, aktif: ids.length };
  var judul = teks_(d.judul).slice(0, 80), isi = teks_(d.isi).slice(0, 240), daftar = [], tag = 'umum-' + Date.now();
  if (judul.length < 3) throw Galat('Isi judul notifikasi.');
  if (!ids.length) throw Galat('Peserta yang dipilih belum mengaktifkan notifikasi.');
  ids.forEach(function (a) { tok[a].forEach(function (t) { daftar.push({ token: t, judul: judul, isi: isi, url: URL_APLIKASI, tag: tag }); }); });
  var h = kirimNotif_(daftar); h.peserta = ids.length;
  return h;
};
/* ================= penjualan buku (pre-order) =================
   Alur (Ustadz, 14 Des 2026): pembeli mengisi formulir di buku/sharaf/ → tercatat "baru" → admin mengisi ongkir, mengirim
   invoice lewat WA ("invoice") → bukti transfer dikirim pembeli lewat WA, admin menandai "lunas" dan mengunduh invoice lunas →
   setelah dicetak admin mengabari "dikirim" → "selesai" bila paket sampai. "batal" untuk pesanan yang dibatalkan.
   Pengaturan (tab Pengaturan, bisa diubah dari admin): buku_judul, buku_harga, buku_harga_po, buku_po_buka, buku_po_tutup, buku_packing. */
var BUKU_BAWAAN = { buku_judul: 'Pengantar Ilmu Sharaf · Edisi Lengkap', buku_harga: '89000', buku_harga_po: '79000',
  buku_po_buka: '2026-12-23', buku_po_tutup: '2026-12-31', buku_packing: '3000', buku_estimasi: '',
  /* ebook: harga promo berlaku s.d. tanggal promo, lalu harga normal; 'tambah' = harga ebook dalam paket / bagi pembeli buku cetak yang sudah lunas */
  buku_ebook: '0', buku_ebook_harga: '49000', buku_ebook_promo: '39000', buku_ebook_promo_sampai: '2026-12-31', buku_ebook_tambah: '15000', buku_ebook_file: '',
  /* nomor gelombang PO yang sedang/terakhir dibuka; dicatat di tiap pesanan baru */
  buku_gelombang: '2',
  buku_ambil: '1', buku_ambil_alamat: 'Kontrakan Al-Barkah, Kp. Sinarjaya, Ds. Batujajar Barat, Kec. Batujajar, Kab. Bandung Barat' };
var STATUS_PESANAN = ['baru', 'invoice', 'lunas', 'dikirim', 'selesai', 'batal'];
function tglAtur_(v) { var t = String(v || '').trim(); return /^\d{12,}$/.test(t) ? tglDariMs_(+t) : tgl_(t); }
function bukuAtur_() {
  var p = pengaturan_(), o = {};
  Object.keys(BUKU_BAWAAN).forEach(function (k) { o[k] = p[k] !== undefined && p[k] !== '' ? p[k] : BUKU_BAWAAN[k]; });
  var buka = tglAtur_(o.buku_po_buka), tutup = tglAtur_(o.buku_po_tutup), kini = Date.now();
  var fase = buka && kini < msTgl_(buka, '00:00') ? 'belum' : tutup && kini >= msTgl_(geser_(tutup, 1), '00:00') ? 'lewat' : 'buka';
  var promoS = tglAtur_(o.buku_ebook_promo_sampai), eN = +o.buku_ebook_harga || 0, eP = +o.buku_ebook_promo || 0;
  var promo = eP > 0 && eP < eN && !!promoS && kini < msTgl_(geser_(promoS, 1), '00:00');
  return { ebook: String(o.buku_ebook) === '1' && !!idDrive_(String(o.buku_ebook_file || '')), ebookHarga: promo ? eP : eN, ebookNormal: eN, ebookPromo: eP, ebookPromoSampai: promoS,
    ebookPromoLabel: promo ? labelTgl_(promoS, true) : '', ebookTambah: +o.buku_ebook_tambah || 0,
    gelombang: Math.max(1, Math.floor(+o.buku_gelombang) || 1), judul: o.buku_judul, harga: +o.buku_harga || 0, hargaPO: +o.buku_harga_po || 0, packing: +o.buku_packing || 0, estimasi: String(o.buku_estimasi || ''),
    poBuka: buka, poTutup: tutup, poBukaLabel: buka ? labelTgl_(buka, true) : '', poTutupLabel: tutup ? labelTgl_(tutup, true) : '',
    poTutupMs: tutup ? msTgl_(geser_(tutup, 1), '00:00') : 0, fase: fase,
    ambil: String(o.buku_ambil) === '1' || o.buku_ambil === true, ambilAlamat: String(o.buku_ambil_alamat || '') };
}
/** Harga yang berlaku sekarang: harga PO selama masa PO, harga normal di luar itu. Pesanan hanya diterima selama masa PO. */
function bukuHarga_(b) { return b.fase === 'buka' && b.hargaPO ? b.hargaPO : b.harga; }
AKSI.bukuInfo = function () {
  var b = bukuAtur_();
  b.hargaBerlaku = bukuHarga_(b);
  /* Rekening sengaja tidak dikirim ke halaman pemesanan: nomornya hanya di invoice, supaya pembeli tidak transfer sebelum ongkir pasti. */
  return b;
};
AKSI.bukuPesan = function (d) {
  d = d || {};
  var b = bukuAtur_();
  var produk = PRODUK_BUKU.indexOf(d.produk) >= 0 ? d.produk : 'cetak', adaEbook = produk !== 'cetak', cetak = produk !== 'ebook';
  if (adaEbook && !b.ebook) throw Galat('Ebook belum tersedia.');
  if (adaEbook && !d.setuju) throw Galat('Mohon centang persetujuan pemakaian ebook dulu.');
  if (cetak && b.fase === 'belum') throw Galat('Pre-order dibuka ' + b.poBukaLabel + '.', 'PO_BELUM');
  if (cetak && b.fase === 'lewat') throw Galat('Masa pre-order sudah berakhir. Silakan hubungi admin KHOBAR lewat WhatsApp.', 'PO_LEWAT');
  var ambil = cetak && !!d.ambil;
  if (ambil && !b.ambil) throw Galat('Pengambilan sendiri sedang tidak tersedia. Pilih dikirim.');
  var nama = teks_(d.nama).slice(0, 80), wa = normalWa_(d.wa), alamat = !cetak ? 'Ebook (tanpa pengiriman)' : ambil ? 'Diambil sendiri: ' + b.ambilAlamat : teks_(d.alamat).slice(0, 400), jumlah = cetak ? Math.floor(+d.jumlah || 0) : 0;
  var cara = ['Transfer BSI', 'DANA'].indexOf(d.caraBayar) >= 0 ? d.caraBayar : 'Transfer BSI';
  if (nama.length < 2) throw Galat('Mohon isi nama penerima.');
  if (wa.length < 10 || wa.length > 15) throw Galat('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.');
  if (alamat.length < 15) throw Galat('Mohon tulis alamat pengiriman lengkap.');
  if (cetak && (jumlah < 1 || jumlah > 50)) throw Galat('Jumlah buku 1 sampai 50. Untuk pesanan lebih banyak, hubungi admin.');
  return kunciTulis_(function () {
    var semua = baca_('PesananBuku', true), kini = Date.now();
    var kembar = semua.filter(function (x) { return normalWa_(x.no_wa) === wa && x.status !== 'batal' && produk_(x) === produk && +x.jumlah === jumlah && teks_(x.alamat) === alamat && kini - (+x.waktu || 0) < 10 * 60e3; })[0];
    if (kembar) return { id: kembar.id, no: kembar.no, ulang: true, total: +kembar.jumlah * +kembar.harga + (+kembar.harga_ebook || 0), produk: produk, hargaEbook: +kembar.harga_ebook || 0, ambil: kembar.kirim === 'ambil', rekening: cetak ? null : AKSI.rekening() };
    var maks = 0; semua.forEach(function (x) { var m = String(x.no || '').match(/(\d+)$/); if (m) maks = Math.max(maks, +m[1]); });
    var no = 'SHF-' + ('000' + (maks + 1)).slice(-4), harga = cetak ? bukuHarga_(b) : 0;
    var hEbook = !adaEbook ? 0 : cetak ? b.ebookTambah : hargaEbook_(b, semua, wa), langsung = ambil || !cetak;
    var o = { id: idBaru_('PB'), no: no, waktu: kini, nama: nama, no_wa: wa, alamat: alamat, jumlah: jumlah, harga: harga, ongkir: langsung ? 0 : '', packing: langsung ? 0 : b.packing,
      total: langsung ? jumlah * harga + hEbook : '', cara_bayar: cara, catatan: teks_(d.catatan).slice(0, 200), status: 'baru', kirim: !cetak ? 'ebook' : ambil ? 'ambil' : 'kirim',
      produk: produk, harga_ebook: hEbook, setuju_pada: adaEbook ? kini : '', gelombang: b.fase === 'buka' ? b.gelombang : 0 };
    tambah_('PesananBuku', o);
    /* Ebook saja: tanpa ongkir, totalnya pasti, jadi rekening boleh langsung ditampilkan. Buku cetak/paket tetap menunggu invoice. */
    return { id: o.id, no: no, total: jumlah * harga + hEbook, ambil: ambil, produk: produk, hargaEbook: hEbook, rekening: cetak ? null : AKSI.rekening() };
  });
};
var PRODUK_BUKU = ['cetak', 'ebook', 'paket'], STATUS_LUNAS = ['lunas', 'dikirim', 'selesai'];
/** Gelombang PO sebuah pesanan: 1, 2, dst.; 0 = di luar masa PO. Pesanan lama (kolom kosong) dikenali dari tanggalnya: gelombang pertama tutup 21 Des 2026. */
function gelombang_(x) {
  if (x.gelombang !== undefined && x.gelombang !== null && String(x.gelombang).trim() !== '' && isFinite(+x.gelombang)) return +x.gelombang;
  return (+x.waktu || 0) < msTgl_('2026-12-22', '00:00') ? 1 : 2;
}
/** Modal per gelombang: { "1": { buku: modal per eksemplar, lain: biaya lain total } }. Hanya untuk admin; tidak ada di bukuInfo. */
function modalBuku_() { try { return JSON.parse(pengaturan_().buku_modal || '{}') || {}; } catch (e) { return {}; } }
function produk_(x) { return PRODUK_BUKU.indexOf(x.produk) >= 0 ? x.produk : 'cetak'; }
/** Harga ebook satuan: pembeli buku cetak yang sudah lunas (nomor WA sama) mendapat harga tambahan paket, satu kali; selain itu harga yang berlaku. */
function hargaEbook_(b, semua, wa) {
  var punya = semua.filter(function (x) { return normalWa_(x.no_wa) === wa && x.status !== 'batal'; });
  var cetakLunas = punya.some(function (x) { return produk_(x) === 'cetak' && STATUS_LUNAS.indexOf(x.status) >= 0; });
  var sudahEbook = punya.some(function (x) { return produk_(x) !== 'cetak'; });
  return cetakLunas && !sudahEbook ? Math.min(b.ebookTambah, b.ebookHarga) : b.ebookHarga;
}
function pesananPublik_(x) {
  var ongkir = x.ongkir === '' || x.ongkir === undefined ? null : +x.ongkir, hE = +x.harga_ebook || 0, sub = (+x.jumlah || 0) * (+x.harga || 0), pk = +x.packing || 0;
  var total = ongkir === null ? null : sub + hE + ongkir + pk, dibayar = Math.max(0, +x.dibayar || 0);
  return { id: x.id, no: x.no, waktu: +x.waktu || 0, nama: x.nama, wa: normalWa_(x.no_wa), alamat: x.alamat, jumlah: +x.jumlah || 0, harga: +x.harga || 0,
    ongkir: ongkir, packing: pk, subtotal: sub, total: total, dibayar: dibayar, kurang: total === null || !dibayar ? null : total - dibayar, caraBayar: x.cara_bayar, catatan: x.catatan, status: x.status || 'baru', ambil: x.kirim === 'ambil',
    produk: produk_(x), gelombang: gelombang_(x), hargaEbook: hE, unduh: +x.ebook_unduh || 0, unduhPada: +x.ebook_unduh_pada || 0, ebookBatas: produk_(x) === 'cetak' ? 0 : batasEbook_(x), unduhMaks: EBOOK_MAKS,
    invoicePada: +x.invoice_pada || 0, lunasPada: +x.lunas_pada || 0, dikirimPada: +x.dikirim_pada || 0, selesaiPada: +x.selesai_pada || 0, catatanAdmin: x.catatan_admin || '',
    resi: String(x.resi || '').replace(/^'/, ''), resiPada: +x.resi_pada || 0, resiKabar: +x.resi_kabar || 0 };
}
AKSI.adminPesananBuku = function (d, saya) {
  wajibAdmin_(saya);
  var list = baca_('PesananBuku', true).map(pesananPublik_).sort(function (a, b) { return b.waktu - a.waktu || String(b.no).localeCompare(String(a.no)); });
  return { pesanan: list, atur: bukuAturAdmin_(), rekening: AKSI.rekening() };
};
function bukuAturAdmin_() { var a = bukuAtur_(); a.ebookAktif = pengaturan_().buku_ebook === '1'; a.ebookFile = pengaturan_().buku_ebook_file || ''; a.modal = modalBuku_(); return a; }
AKSI.adminPesananUbah = function (d, saya) {
  wajibAdmin_(saya);
  return kunciTulis_(function () {
    var x = baca_('PesananBuku', true).filter(function (r) { return r.id === d.id; })[0];
    if (!x) throw Galat('Pesanan tidak ditemukan.');
    var patch = {}, kini = Date.now();
    if (d.ongkir !== undefined && d.ongkir !== null && d.ongkir !== '') {
      var ong = Math.round(+String(d.ongkir).replace(/\D/g, ''));
      if (!(ong >= 0) || ong > 5e6) throw Galat('Ongkir belum benar.');
      patch.ongkir = ong;
    }
    if (d.dibayar !== undefined) {
      var byr = String(d.dibayar).replace(/\D/g, '') === '' ? 0 : Math.round(+String(d.dibayar).replace(/\D/g, ''));
      if (!(byr >= 0) || byr > 5e7) throw Galat('Nominal yang sudah dibayar belum benar.');
      patch.dibayar = byr;
    }
    /* cetak ↔ paket hanya sebelum lunas; setelah lunas pembeli memesan ebook sendiri (harga khusus otomatis) */
    if (d.produk !== undefined && d.produk !== produk_(x)) {
      if (produk_(x) === 'ebook' || ['cetak', 'paket'].indexOf(d.produk) < 0) throw Galat('Jenis pesanan ini tidak bisa diubah.');
      if (['baru', 'invoice'].indexOf(x.status) < 0) throw Galat('Jenis pesanan hanya bisa diubah sebelum lunas.');
      patch.produk = d.produk; patch.harga_ebook = d.produk === 'paket' ? bukuAtur_().ebookTambah : 0;
    }
    if (d.gelombang !== undefined && d.gelombang !== '') { var gl = Math.floor(+d.gelombang); if (!(gl >= 0 && gl <= 50)) throw Galat('Gelombang belum benar.'); patch.gelombang = gl; }
    if (d.ebookUlang && produk_(x) !== 'cetak') { patch.ebook_mulai = kini; patch.ebook_unduh = 0; }
    if (d.jumlah !== undefined && produk_(x) !== 'ebook') { var j = Math.floor(+d.jumlah); if (j < 1 || j > 200) throw Galat('Jumlah belum benar.'); patch.jumlah = j; }
    if (produk_(x) !== 'ebook' && (d.kirim === 'ambil' || d.kirim === 'kirim')) {
      var at = bukuAtur_();
      if (d.kirim === 'ambil' && x.kirim !== 'ambil') { patch.kirim = 'ambil'; patch.ongkir = 0; patch.packing = 0; if (d.alamat === undefined) patch.alamat = 'Diambil sendiri: ' + at.ambilAlamat; }
      if (d.kirim === 'kirim' && x.kirim === 'ambil') { patch.kirim = 'kirim'; patch.ongkir = ''; patch.packing = at.packing; patch.total = ''; }
    }
    ['nama', 'alamat', 'catatanAdmin'].forEach(function (k) { if (d[k] !== undefined && !(k === 'alamat' && produk_(x) === 'ebook')) patch[k === 'catatanAdmin' ? 'catatan_admin' : k] = teks_(d[k]).slice(0, 400); });
    if (d.wa !== undefined) { var w = normalWa_(d.wa); if (w.length < 10) throw Galat('Nomor WA belum benar.'); patch.no_wa = w; }
    if (d.status) {
      if (STATUS_PESANAN.indexOf(d.status) < 0) throw Galat('Status tidak dikenal.');
      var ong2 = patch.ongkir !== undefined ? patch.ongkir : x.ongkir;
      if (['invoice', 'lunas', 'dikirim', 'selesai'].indexOf(d.status) >= 0 && (ong2 === '' || ong2 === undefined)) throw Galat('Isi ongkir dulu.');
      if (d.status === 'lunas') {
        /* Bila nominal yang sudah dibayar dicatat dan masih kurang dari total, belum boleh lunas. Kosong = dianggap dibayar penuh (cara lama). */
        var byr2 = patch.dibayar !== undefined ? patch.dibayar : (+x.dibayar || 0);
        var jml2 = patch.jumlah !== undefined ? patch.jumlah : +x.jumlah, pk2 = patch.packing !== undefined ? patch.packing : (+x.packing || 0);
        var tot2 = jml2 * (+x.harga || 0) + (+(patch.harga_ebook !== undefined ? patch.harga_ebook : x.harga_ebook) || 0) + (+ong2 || 0) + pk2;
        if (byr2 > 0 && byr2 < tot2) throw Galat('Pembayaran masih kurang Rp' + String(tot2 - byr2).replace(/\B(?=(\d{3})+$)/g, '.') + '. Catat transfer berikutnya dulu, atau kosongkan "sudah dibayar" bila memang lunas.');
      }
      patch.status = d.status;
      var cap = { invoice: 'invoice_pada', lunas: 'lunas_pada', dikirim: 'dikirim_pada', selesai: 'selesai_pada' }[d.status];
      if (cap && !+x[cap]) patch[cap] = kini;
      if (d.status === 'lunas' && !+x.invoice_pada) patch.invoice_pada = kini;
      if (d.status === 'lunas' && !+x.ebook_mulai) patch.ebook_mulai = kini;
    }
    var gab = {}; Object.keys(x).forEach(function (k) { gab[k] = x[k]; }); Object.keys(patch).forEach(function (k) { gab[k] = patch[k]; });
    if (gab.ongkir !== '' && gab.ongkir !== undefined && gab.ongkir !== null) patch.total = (+gab.jumlah) * (+gab.harga) + (+gab.harga_ebook || 0) + (+gab.ongkir) + (+gab.packing || 0);
    ubah_('PesananBuku', x, patch);
    return pesananPublik_(x);
  });
};
/** Simpan nomor resi beberapa pesanan sekaligus: { isi: [{ id, resi }] }. Semua diperiksa dulu; satu salah = tidak ada yang disimpan.
    Resi kosong = dihapus. Pesanan lunas yang diberi resi otomatis berstatus "dikirim". */
AKSI.adminResiSimpan = function (d, saya) {
  wajibAdmin_(saya);
  var isi = Array.isArray(d.isi) ? d.isi.slice(0, 300) : [];
  if (!isi.length) throw Galat('Belum ada resi yang diisi.');
  return kunciTulis_(function () {
    var semua = baca_('PesananBuku', true), kini = Date.now(), peta = {}, baru = {}, pakai = {};
    semua.forEach(function (x) { peta[x.id] = x; });
    isi.forEach(function (o) {
      var x = peta[o.id], r = String(o.resi || '').toUpperCase().replace(/[\s-]/g, '');
      if (!x) throw Galat('Pesanan tidak ditemukan.');
      if (r) {
        if (!/^(?=.*\d)[A-Z0-9]{8,20}$/.test(r)) throw Galat('Resi ' + x.no + ' belum benar: ' + r.slice(0, 30));
        if (produk_(x) === 'ebook' || x.kirim === 'ambil') throw Galat(x.no + ' tidak dikirim lewat ekspedisi.');
        if (STATUS_LUNAS.indexOf(x.status) < 0) throw Galat(x.no + ' belum lunas.');
      }
      baru[x.id] = r;
    });
    semua.forEach(function (x) {
      var r = baru[x.id] !== undefined ? baru[x.id] : String(x.resi || '').replace(/^'/, ''); if (!r) return;
      if (pakai[r]) throw Galat('Resi ' + r + ' terpakai dua kali: ' + pakai[r] + ' dan ' + x.no + '.');
      pakai[r] = x.no;
    });
    Object.keys(baru).forEach(function (id) {
      var x = peta[id], r = baru[id], lama = String(x.resi || '').replace(/^'/, ''); if (r === lama) return;
      var patch = { resi: r, resi_pada: r ? kini : '', resi_kabar: '' };
      if (r && x.status === 'lunas') { patch.status = 'dikirim'; if (!+x.dikirim_pada) patch.dikirim_pada = kini; }
      ubah_('PesananBuku', x, patch);
    });
    return { pesanan: Object.keys(baru).map(function (id) { return pesananPublik_(peta[id]); }) };
  });
};
/** Catat bahwa pesan WA berisi resi sudah dibuka admin untuk pesanan ini. */
AKSI.adminResiKabar = function (d, saya) {
  wajibAdmin_(saya);
  return kunciTulis_(function () {
    var x = baca_('PesananBuku', true).filter(function (r) { return r.id === d.id; })[0];
    if (!x || !x.resi) throw Galat('Resi pesanan ini belum diisi.');
    ubah_('PesananBuku', x, { resi_kabar: Date.now() });
    return pesananPublik_(x);
  });
};
AKSI.adminBukuAtur = function (d, saya) {
  wajibAdmin_(saya);
  var o = {};
  if (d.judul !== undefined) o.buku_judul = teks_(d.judul).slice(0, 120);
  ['harga', 'hargaPO', 'packing', 'ebookNormal', 'ebookPromo', 'ebookTambah'].forEach(function (k) {
    if (d[k] === undefined) return; var v = +String(d[k]).replace(/\D/g, '') || 0;
    o[{ harga: 'buku_harga', hargaPO: 'buku_harga_po', packing: 'buku_packing', ebookNormal: 'buku_ebook_harga', ebookPromo: 'buku_ebook_promo', ebookTambah: 'buku_ebook_tambah' }[k]] = String(v);
  });
  ['poBuka', 'poTutup'].forEach(function (k) {
    if (d[k] === undefined) return; var t = tgl_(d[k]); if (d[k] && !t) throw Galat('Tanggal belum benar.');
    o[k === 'poBuka' ? 'buku_po_buka' : 'buku_po_tutup'] = t;
  });
  if (d.ebookPromoSampai !== undefined) { var tp = tgl_(d.ebookPromoSampai); if (d.ebookPromoSampai && !tp) throw Galat('Tanggal promo belum benar.'); o.buku_ebook_promo_sampai = tp; }
  if (d.ebookFile !== undefined) { o.buku_ebook_file = idDrive_(teks_(d.ebookFile)); if (teks_(d.ebookFile) && !o.buku_ebook_file) throw Galat('Tautan PDF induk di Drive tidak dikenali.'); }
  if (d.ebookAktif !== undefined) o.buku_ebook = (d.ebookAktif === true || d.ebookAktif === '1') ? '1' : '0';
  /* Ebook hanya boleh dijual bila PDF induknya terbaca dan punya celah watermark. */
  if (o.buku_ebook === '1') { var fInduk = o.buku_ebook_file !== undefined ? o.buku_ebook_file : idDrive_(pengaturan_().buku_ebook_file || ''); if (!fInduk) throw Galat('Isi dulu tautan PDF induk ebook.'); isiEbook_(fInduk, 'UJI', 'UJI'); }
  if (d.gelombang !== undefined) { var glb = Math.floor(+d.gelombang); if (!(glb >= 1 && glb <= 50)) throw Galat('Nomor gelombang belum benar.'); o.buku_gelombang = String(glb); }
  if (d.estimasi !== undefined) o.buku_estimasi = teks_(d.estimasi).slice(0, 120);
  if (d.ambil !== undefined) o.buku_ambil = (d.ambil === true || d.ambil === '1' || d.ambil === 'ya') ? '1' : '0';
  if (d.ambilAlamat !== undefined) o.buku_ambil_alamat = teks_(d.ambilAlamat).slice(0, 200);
  var kini0 = bukuAtur_(), b0 = o.buku_po_buka !== undefined ? o.buku_po_buka : kini0.poBuka, t0 = o.buku_po_tutup !== undefined ? o.buku_po_tutup : kini0.poTutup;
  if (b0 && t0 && t0 < b0) throw Galat('Tanggal tutup PO tidak boleh sebelum tanggal buka.');
  kunciTulis_(function () { simpanPengaturan_(o); });
  return bukuAturAdmin_();
};
AKSI.adminBukuModal = function (d, saya) {
  wajibAdmin_(saya);
  var g = Math.floor(+d.gelombang), angka = function (v) { return Math.round(+String(v === undefined || v === null ? '' : v).replace(/\D/g, '')) || 0; };
  if (!(g >= 0 && g <= 50)) throw Galat('Gelombang belum benar.');
  var buku = angka(d.buku), lain = angka(d.lain);
  if (buku > 1e7 || lain > 1e9) throw Galat('Nominal modal belum benar.');
  kunciTulis_(function () { var m = modalBuku_(); m[g] = { buku: buku, lain: lain }; simpanPengaturan_({ buku_modal: JSON.stringify(m) }); });
  return bukuAturAdmin_();
};
/* ---------- ebook: watermark per pembeli + unduhan terbatas ----------
   PDF induk disimpan PRIVAT di Drive pemilik (jangan di repo). Induk sudah berisi celah kosong berposisi kelipatan 3 byte,
   sehingga nama & kode cukup diisikan pada teks base64-nya (tanpa pustaka PDF, ringan). Berkas dikirim per bagian lewat tiket 1 jam. */
var EBOOK_MAKS = 5, EBOOK_HARI = 14, EBOOK_POTONG = 3000000; /* panjang potongan base64, harus kelipatan 4 */
var CELAH_A = '%KHOBARSLOTA', PANJANG_A = 180, CELAH_B = 'KHOBARSLOTB_', PANJANG_B = 24;
var LEBAR_HELV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
function lebarTeks_(t, ukuran) { var n = 0; for (var i = 0; i < t.length; i++) n += LEBAR_HELV[t.charCodeAt(i) - 32] || 556; return n * ukuran / 1000; }
/** Nama untuk watermark: hanya huruf latin dasar (huruf berdiakritik disederhanakan), maks. 48 huruf. */
function namaEbook_(nama) { return teks_(nama).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019\u02bb\u02bc]/g, "'").replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 48).trim(); }
function genap_(t, n) { if (t.length > n) throw Galat('Teks watermark terlalu panjang.'); while (t.length < n) t += ' '; return t; }
function b64Teks_(t) { return Utilities.base64Encode(t); }
function isiEbook_(idBerkas, nama, no) {
  var s;
  try { s = Utilities.base64Encode(DriveApp.getFileById(idBerkas).getBlob().getBytes()); } catch (e) { console.error('ebook', e); throw Galat('PDF induk ebook tidak bisa dibuka. Mohon hubungi admin KHOBAR.'); }
  return isiCelah_(s, 'Ebook ini milik: ', nama, no, 419.53, true);
}
/** Isi celah watermark pada PDF (teks base64). lebarHal = lebar halaman dalam pt (0 = tulis rata kiri di kaki halaman, untuk PDF Plus); wajibB = PDF juga harus punya celah kode tersembunyi. */
function isiCelah_(s, awalan, nama, no, lebarHal, wajibB) {
  var nm = namaEbook_(nama), kiri = awalan + (nm ? nm + '  ' : ''), kanan = '  ' + no, lebar = lebarTeks_(kiri + kanan, 6.5) + 278 * 6.5 / 1000;
  var aman = function (t) { return t.replace(/([\\()])/g, '\\$1'); };
  var a = '1 0 0 1 ' + (lebarHal ? ((lebarHal - lebar) / 2).toFixed(2) + ' 11' : '51 34') + ' Tm (' + aman(kiri) + '\\267' + aman(kanan) + ') Tj';
  var isi = function (tanda, panjang, teks) {
    var cari = b64Teks_(tanda), ganti = b64Teks_(genap_(teks, panjang)), P = panjang / 3 * 4, i = 0, n = 0, bag = [], dari = 0;
    while ((i = s.indexOf(cari, i)) >= 0) { if (i % 4) { i++; continue; } bag.push(s.slice(dari, i), ganti); dari = i = i + P; n++; }
    bag.push(s.slice(dari)); s = bag.join('');
    return n;
  };
  if (!isi(CELAH_A, PANJANG_A, a) || (wajibB && !isi(CELAH_B, PANJANG_B, no))) throw Galat(wajibB ? 'PDF induk ebook belum disiapkan untuk watermark.' : 'PDF ini belum disiapkan untuk tanda nama.');
  return s;
}
function batasEbook_(x) { var m = +x.ebook_mulai || +x.lunas_pada || 0; return m ? m + EBOOK_HARI * 864e5 : 0; }
function tiketEbook_(x) { var t = Utilities.getUuid().replace(/-/g, ''); CacheService.getScriptCache().put('eb_' + t, JSON.stringify({ nama: x.nama, no: x.no }), 3600); return t; }
AKSI.ebookMulai = function (d) {
  d = d || {};
  var c = CacheService.getScriptCache(), no = teks_(d.no).toUpperCase().replace(/\s/g, ''), wa = normalWa_(d.wa), m = no.match(/^(?:SHF-?)?(\d{1,6})$/);
  if (!m || wa.length < 10) throw Galat('Isi nomor pesanan dan nomor WhatsApp yang dipakai saat memesan.');
  no = 'SHF-' + ('000' + (+m[1])).slice(-Math.max(4, String(+m[1]).length));
  var kg = 'ebg_' + no, gagal = +c.get(kg) || 0;
  if (gagal >= 8) throw Galat('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  return kunciTulis_(function () {
    var x = baca_('PesananBuku', true).filter(function (r) { return r.no === no; })[0], kini = Date.now();
    if (!x || normalWa_(x.no_wa) !== wa || produk_(x) === 'cetak' || x.status === 'batal') { c.put(kg, String(gagal + 1), 900); throw Galat('Pesanan ebook tidak ditemukan. Periksa nomor pesanan dan nomor WhatsApp-nya.'); }
    if (STATUS_LUNAS.indexOf(x.status) < 0) throw Galat('Pembayaran pesanan ini belum dikonfirmasi admin.', 'BELUM_LUNAS');
    if (!+x.setuju_pada && !d.setuju) return { perluSetuju: true };
    if (kini >= batasEbook_(x)) throw Galat('Masa unduh ' + EBOOK_HARI + ' hari sudah berakhir. Hubungi admin KHOBAR untuk membukanya lagi.', 'HABIS');
    var pakai = +x.ebook_unduh || 0;
    /* mengulang dalam 15 menit (sinyal putus, halaman dimuat ulang) tidak dihitung lagi */
    if (pakai > 0 && kini - (+x.ebook_unduh_pada || 0) < 15 * 60e3) pakai--;
    else if (pakai >= EBOOK_MAKS) throw Galat('Batas ' + EBOOK_MAKS + ' kali unduh sudah tercapai. Hubungi admin KHOBAR untuk membukanya lagi.', 'HABIS');
    var f = idDrive_(pengaturan_().buku_ebook_file || ''); if (!f) throw Galat('Ebook belum siap diunduh. Mohon hubungi admin KHOBAR.');
    var patch = { ebook_unduh: pakai + 1 }; if (pakai + 1 !== (+x.ebook_unduh || 0)) patch.ebook_unduh_pada = kini; if (!+x.setuju_pada) patch.setuju_pada = kini;
    ubah_('PesananBuku', x, patch);
    return { tiket: tiketEbook_(x), nama: x.nama, no: no, sisa: EBOOK_MAKS - pakai - 1 };
  });
};
AKSI.ebookBagian = function (d) {
  var t = String(d && d.tiket || ''), raw = /^[0-9a-f]{32}$/.test(t) ? CacheService.getScriptCache().get('eb_' + t) : null, i = Math.floor(+(d && d.i) || 0);
  if (!raw) throw Galat('Tautan unduh sudah kedaluwarsa. Muat ulang halaman lalu coba lagi.', 'TIKET');
  var x = JSON.parse(raw), s = isiEbook_(idDrive_(pengaturan_().buku_ebook_file || ''), x.nama, x.no), n = Math.ceil(s.length / EBOOK_POTONG);
  if (i < 0 || i >= n) throw Galat('Bagian tidak ditemukan.');
  return { i: i, n: n, b64: s.slice(i * EBOOK_POTONG, (i + 1) * EBOOK_POTONG) };
};
/** Admin mengunduh salinan milik satu pembeli (untuk dikirim manual); tidak mengurangi jatah pembeli. */
AKSI.adminEbookTiket = function (d, saya) {
  wajibAdmin_(saya);
  var x = baca_('PesananBuku', true).filter(function (r) { return r.id === d.id; })[0];
  if (!x || produk_(x) === 'cetak') throw Galat('Pesanan ebook tidak ditemukan.');
  return { tiket: tiketEbook_(x), no: x.no, nama: x.nama };
};
/** Berkas (bukti transfer) disimpan di tab Berkas, dipecah per 40.000 karakter. */
function simpanBerkas_(kunci, data) {
  hapusBaris_('Berkas', baca_('Berkas').filter(function (r) { return r.kunci === kunci; }));
  if (!data) return;
  var s = lembar_('Berkas'), rows = [];
  for (var i = 0; i * 40000 < data.length; i++) rows.push([kunci, i, data.slice(i * 40000, (i + 1) * 40000)]);
  s.getRange(s.getLastRow() + 1, 1, rows.length, 3).setNumberFormat('@').setValues(rows);
  delete MEMO.Berkas;
}
function ambilBerkas_(kunci) {
  return baca_('Berkas').filter(function (r) { return r.kunci === kunci; }).sort(function (a, b) { return (+a.urut) - (+b.urut); }).map(function (r) { return String(r.data); }).join('');
}
AKSI.bayarKirim = function (d, saya) {
  var data = String(d.data || '');
  if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(data)) throw Galat('Pilih foto atau tangkapan layar bukti transfer.');
  if (data.length > 900000) throw Galat('Gambar terlalu besar.');
  return kunciTulis_(function () {
    var p = pendaftaranSaya_(saya, d.pid), k = baca_('Kelas').filter(function (x) { return x.id === p.kelas_id; })[0] || {};
    if (!(+k.biaya > 0)) throw Galat('Kelas ini gratis.');
    if (p.bayar_status === 'terverifikasi') throw Galat('Pembayaran sudah terverifikasi.');
    simpanBerkas_('bukti_' + p.id, data);
    ubah_('Pendaftaran', p, { bayar_status: 'menunggu', bayar_catatan: teks_(d.catatan).slice(0, 300) });
    return true;
  });
};
adminAksi_('adminBukti', function (d) { return { data: ambilBerkas_('bukti_' + d.pid) }; });
adminAksi_('adminBayar', function (d) {
  return kunciTulis_(function () {
    var p = pendaftaranAdmin_(d.pid);
    if (d.terima) ubah_('Pendaftaran', p, { bayar_status: 'terverifikasi', bayar_catatan: '' });
    else { if (!teks_(d.catatan)) throw Galat('Tulis alasan penolakan agar peserta tahu yang harus diperbaiki.'); ubah_('Pendaftaran', p, { bayar_status: 'ditolak', bayar_catatan: teks_(d.catatan) }); }
    return true;
  });
});
/* ================= KHOBAR Plus (2 Jan 2027) =================
   Tambahan berbayar OPSIONAL di kelas gratis, sekali bayar per pendaftaran (per angkatan). Kelas, tes, dan sertifikat tetap gratis.
   Isi: materi terbuka lebih awal (jadwal tes tetap), PDF per bab bertanda nama (rangkuman, worksheet, kunci), dan Google Meet.
   Kolom Pendaftaran.plus_status: '' | menunggu | aktif | ditolak. Bukti transfer di tab Berkas, kunci 'plus_<pid>'.
   PDF disimpan PRIVAT di satu folder Drive (jangan di repo), bernama <KODE KELAS>-<bab 2 angka>-<rangkuman|worksheet|kunci>.pdf. */
var PLUS_BAWAAN = { plus_aktif: '0', plus_harga: '49000', plus_folder: '', plus_sampel: '1', plus_meet_link: '', plus_meet_jadwal: '' };
var JENIS_PLUS = ['rangkuman', 'worksheet', 'kunci'];
function plusAktif_(p) { return p.plus_status === 'aktif'; }
function plusAtur_() {
  var p = pengaturan_(), o = {}; Object.keys(PLUS_BAWAAN).forEach(function (k) { o[k] = p[k] !== undefined ? p[k] : PLUS_BAWAAN[k]; });
  return { aktif: String(o.plus_aktif) === '1', harga: +o.plus_harga || 0, folder: String(o.plus_folder || ''), meetLink: String(o.plus_meet_link || ''), meetJadwal: String(o.plus_meet_jadwal || ''),
    sampel: String(o.plus_sampel || '').split(/[^0-9]+/).filter(Boolean).map(Number) };
}
/** Boleh melihat penawaran dan membayar: kelas gratis, bukan akun uji, angkatan belum tutup, masih ikut atau sudah lulus. */
function plusBoleh_(st) { return !(+st.kelas.biaya > 0) && !st.p.uji && !!st.angkatan && ['menunggu', 'aktif', 'toleransi'].indexOf(st.fase) >= 0 && STATUS_IKUT.concat('lulus').indexOf(st.status) >= 0; }
function plusRingkas_(st) {
  var a = plusAtur_(), s = String(st.p.plus_status || '');
  if (!plusBoleh_(st) || (!s && !a.aktif)) return null;
  return { status: s, harga: a.harga };
}
function idFolder_(s) { s = String(s || '').trim(); var m = s.match(/folders\/([\w-]{15,})/) || s.match(/[?&]id=([\w-]{15,})/) || s.match(/^([\w-]{15,})$/); return m ? m[1] : ''; }
/** Daftar PDF di folder Plus: [{ kode, bab, jenis, id }]. Disimpan sementara 10 menit. */
function berkasPlus_(folder, segar) {
  var id = idFolder_(folder); if (!id) return [];
  var c = segar ? null : cacheAmbil_('plf_' + id); if (c) return c;
  var out = [], it;
  try { it = DriveApp.getFolderById(id).getFiles(); } catch (e) { throw Galat('Folder PDF Plus tidak bisa dibuka. Periksa tautannya.'); }
  while (it.hasNext()) {
    var f = it.next(), m = String(f.getName()).match(/^([A-Z0-9]+)-(\d{2})-(rangkuman|worksheet|kunci)\.pdf$/i);
    if (m) out.push({ kode: m[1].toUpperCase(), bab: +m[2], jenis: m[3].toLowerCase(), id: f.getId() });
  }
  cacheTaruh_('plf_' + id, out);
  return out;
}
function pdfPlus_(id) {
  var s = cacheAmbil_('plb_' + id); if (s) return s;
  try { s = Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes()); } catch (e) { console.error('plus', e); throw Galat('PDF ini belum bisa dibuka. Mohon kabari admin KHOBAR.'); }
  cacheTaruh_('plb_' + id, s);
  return s;
}
AKSI.plusInfo = function (d, saya) {
  var st = hitung_(pendaftaranSaya_(saya, d.pid), { tanpaSimpan: true }), a = plusAtur_(), s = String(st.p.plus_status || '');
  if (!plusRingkas_(st)) throw Galat('KHOBAR Plus belum dibuka.');
  var aktif = s === 'aktif', judul = {}, bab = {}, berkas = [];
  st.units.forEach(function (x) { if (x.tipe === 'materi' && !x.pemanasan) judul[x.bab] = x.judul && x.judul !== x.nama ? x.judul : ''; });
  try { berkas = berkasPlus_(a.folder); } catch (e) { console.error('plus', e); }
  berkas.forEach(function (f) { if (f.kode === String(st.kelas.kode).toUpperCase()) (bab[f.bab] = bab[f.bab] || {})[f.jenis] = 1; });
  return { status: s, harga: a.harga, catatan: s === 'ditolak' ? String(st.p.plus_catatan || '') : '', totalBab: Object.keys(judul).length,
    rekening: aktif ? null : AKSI.rekening(), meet: { jadwal: a.meetJadwal, link: aktif ? a.meetLink : '' },
    bab: Object.keys(bab).map(Number).sort(function (x, y) { return x - y; }).map(function (n) { return { bab: n, judul: judul[n] || '', jenis: JENIS_PLUS.filter(function (j) { return bab[n][j]; }), sampel: a.sampel.indexOf(n) >= 0 }; }) };
};
AKSI.plusKirim = function (d, saya) {
  var data = String(d.data || '');
  if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(data)) throw Galat('Pilih foto atau tangkapan layar bukti transfer.');
  if (data.length > 900000) throw Galat('Gambar terlalu besar.');
  if (d.setuju !== true) throw Galat('Centang dulu pernyataan persetujuannya.');
  return kunciTulis_(function () {
    var p = pendaftaranSaya_(saya, d.pid), a = plusAtur_();
    if (plusAktif_(p)) throw Galat('Plus Anda sudah aktif.');
    if (!a.aktif || !plusBoleh_(hitung_(p, { tanpaSimpan: true }))) throw Galat('KHOBAR Plus sedang tidak dibuka.');
    simpanBerkas_('plus_' + p.id, data);
    ubah_('Pendaftaran', p, { plus_status: 'menunggu', plus_pada: Date.now(), plus_harga: a.harga, plus_catatan: teks_(d.catatan).slice(0, 300) });
    return true;
  });
};
/** Satu PDF bertanda nama. Bab sampel terbuka untuk semua peserta; bab lain hanya untuk Plus aktif. */
AKSI.plusUnduh = function (d, saya) {
  var st = hitung_(pendaftaranSaya_(saya, d.pid), { tanpaSimpan: true }), a = plusAtur_(), n = Math.floor(+d.bab), jenis = String(d.jenis || '');
  if (!plusRingkas_(st)) throw Galat('KHOBAR Plus belum dibuka.');
  var aktif = plusAktif_(st.p), sampel = a.sampel.indexOf(n) >= 0;
  if (!aktif && !sampel) throw Galat('PDF bab ini khusus peserta Plus.', 'KUNCI');
  var f = berkasPlus_(a.folder).filter(function (x) { return x.kode === String(st.kelas.kode).toUpperCase() && x.bab === n && x.jenis === jenis; })[0];
  if (!f) throw Galat('PDF ini belum tersedia.');
  return { nama: 'KHOBAR ' + st.kelas.kode + ' Bab ' + pad_(n) + ' ' + ({ rangkuman: 'Rangkuman', worksheet: 'Worksheet', kunci: 'Kunci Worksheet' })[jenis] + '.pdf',
    b64: isiCelah_(pdfPlus_(f.id), 'Salinan untuk: ', saya.nama, st.kelas.kode + ' ' + st.angkatan.nama, 0, false) };
};
adminAksi_('adminPlus', function () {
  var akun = petaAkun_(), ak = {}, a = plusAtur_(), berkas = [], galat = '';
  baca_('Angkatan').forEach(function (x) { ak[x.id] = x; });
  try { berkas = berkasPlus_(a.folder, true); } catch (e) { galat = e.message; }
  return { atur: a, berkas: berkas.map(function (f) { return { kode: f.kode, bab: f.bab, jenis: f.jenis }; }), galatFolder: galat,
    daftar: pendNyata_().filter(function (p) { return p.plus_status; }).map(function (p) {
      var x = akun[p.akun_id] || {};
      return { pid: p.id, nama: x.nama || '(akun terhapus)', wa: String(x.no_wa || ''), jk: x.jenis_kelamin, kelas: p.kelas_id, angkatan: (ak[p.angkatan_id] || {}).nama || '', status: p.plus_status, statusKelas: p.status, pada: +p.plus_pada || 0, harga: +p.plus_harga || 0, catatan: p.plus_catatan || '' };
    }).sort(function (x, y) { return y.pada - x.pada; }) };
});
adminAksi_('adminPlusBukti', function (d) { return { data: ambilBerkas_('plus_' + d.pid) }; });
adminAksi_('adminPlusUbah', function (d) {
  return kunciTulis_(function () {
    var p = pendaftaranAdmin_(d.pid), ket = teks_(d.catatan).slice(0, 300);
    if (d.ke === 'aktif') ubah_('Pendaftaran', p, { plus_status: 'aktif', plus_catatan: '' });
    else if (d.ke === 'ditolak') { if (!ket) throw Galat('Tulis alasannya agar peserta tahu yang harus diperbaiki.'); ubah_('Pendaftaran', p, { plus_status: 'ditolak', plus_catatan: ket }); }
    else throw Galat('Pilihan tidak dikenal.');
    return true;
  });
});
adminAksi_('adminPlusAtur', function (d) {
  var o = {}, a = plusAtur_();
  if (d.harga !== undefined) { var hr = +String(d.harga).replace(/\D/g, '') || 0; if (hr < 1000 || hr > 1e7) throw Galat('Harga belum benar.'); o.plus_harga = String(hr); }
  if (d.folder !== undefined) { if (teks_(d.folder) && !idFolder_(d.folder)) throw Galat('Tautan folder Drive tidak dikenali.'); o.plus_folder = teks_(d.folder); }
  if (d.sampel !== undefined) o.plus_sampel = teks_(d.sampel).slice(0, 40);
  if (d.meetLink !== undefined) { if (teks_(d.meetLink) && !/^https:\/\//.test(teks_(d.meetLink))) throw Galat('Tautan Google Meet harus diawali https://'); o.plus_meet_link = teks_(d.meetLink).slice(0, 300); }
  if (d.meetJadwal !== undefined) o.plus_meet_jadwal = teks_(d.meetJadwal).slice(0, 300);
  if (d.aktif !== undefined) o.plus_aktif = d.aktif === true || String(d.aktif) === '1' ? '1' : '0';
  /* Hanya boleh dibuka bila rekening ada dan semua PDF bab sampel terbaca dan punya celah tanda nama. */
  if (o.plus_aktif === '1') {
    var r = AKSI.rekening(); if (!r.no && !r.qris && !r.danaNo) throw Galat('Isi dulu rekening pembayaran di Pengaturan.');
    var fs = berkasPlus_(o.plus_folder !== undefined ? o.plus_folder : a.folder, true), sm = o.plus_sampel !== undefined ? o.plus_sampel.split(/[^0-9]+/).filter(Boolean).map(Number) : a.sampel;
    if (!fs.length) throw Galat('Belum ada PDF Plus di folder itu. Nama berkasnya harus seperti PIS-01-rangkuman.pdf.');
    /* Keputusan Ustadz 2 Jan 2027: Plus hanya dibuka bila PDF SEMUA bab sudah lengkap. */
    var kd = {}; baca_('Kelas').forEach(function (k) { kd[k.id] = String(k.kode).toUpperCase(); });
    var ada = {}; fs.forEach(function (x) { ada[x.kode + '|' + x.bab + '|' + x.jenis] = 1; });
    var kurang = {}; baca_('Unit').forEach(function (u) {
      if (u.tipe !== 'materi' || !(+u.bab > 0) || !fs.some(function (x) { return x.kode === kd[u.kelas_id]; })) return;
      if (!JENIS_PLUS.every(function (j) { return ada[kd[u.kelas_id] + '|' + (+u.bab) + '|' + j]; })) kurang[+u.bab] = 1;
    });
    kurang = Object.keys(kurang).map(Number).sort(function (x, y) { return x - y; });
    if (kurang.length) throw Galat('PDF belum lengkap untuk Bab ' + kurang.join(', ') + '. Setiap bab perlu rangkuman, worksheet, dan kunci.');
    sm.forEach(function (n) { JENIS_PLUS.forEach(function (j) {
      var f = fs.filter(function (x) { return x.bab === n && x.jenis === j; })[0]; if (!f) throw Galat('PDF contoh Bab ' + n + ' (' + j + ') belum ada di folder.');
      isiCelah_(pdfPlus_(f.id), 'UJI ', 'UJI', 'UJI', 0, false);
    }); });
  }
  kunciTulis_(function () { simpanPengaturan_(o); });
  return plusAtur_();
});
/** Nama di testimoni publik sesuai pilihan peserta: lengkap / depan (nama depan + inisial) / inisial. */
function namaTampil_(nama, pilih) {
  var k = String(nama || 'Peserta').trim().split(/\s+/).filter(String);
  if (pilih === 'inisial') return k.map(function (x) { return x.charAt(0).toUpperCase() + '.'; }).join('');
  if (pilih === 'depan') return k[0] + (k[1] ? ' ' + k[1].charAt(0).toUpperCase() + '.' : '');
  return k.join(' ');
}
/** Testimoni & infak dibuka sejak Ahad pertama pembelajaran (00.00 WIB) untuk peserta yang sedang ikut, dan tetap untuk yang lulus. */
function bukaUlasan_(p, ak) {
  if (!p) return false;
  if (p.status === 'lulus') return true;
  if (STATUS_IKUT.indexOf(p.status) < 0 || !ak) return false;
  var jp = jadwalPercobaan_(ak); return !!jp && Date.now() >= jp.ahadMs;
}
function ulasanPublik_(u) {
  return u ? { rating: +u.rating || 0, testimoni: u.testimoni || '', saran: u.saran || '', izin: u.izin_tampil === 'Y', namaTampil: u.nama_tampil || 'lengkap', diubah: +u.diubah_pada || +u.dibuat_pada || 0 } : null;
}
AKSI.ulasanSaya = function (d, saya) {
  var p = pendaftaranSaya_(saya, d.pid), ak = baca_('Angkatan').filter(function (x) { return x.id === p.angkatan_id; })[0] || null;
  var k = baca_('Kelas').filter(function (x) { return x.id === p.kelas_id; })[0] || {}, jp = jadwalPercobaan_(ak);
  var u = baca_('Ulasan').filter(function (x) { return x.pendaftaran_id === p.id; })[0];
  return { buka: bukaUlasan_(p, ak) || !!p.uji, bukaLabel: jp ? jp.ahadLabel : '', ulasan: ulasanPublik_(u),
    poster: { nama: saya.nama, kota: saya.kota || '', kelas: k.nama || '', kode: k.kode || k.id, angkatan: ak ? ak.nama : '', sosmed: pengaturan_().sosmed || '' } };
};
AKSI.ulasanKirim = function (d, saya) {
  var rating = Math.round(+d.rating || 0), testi = teks_(d.testimoni);
  if (rating < 1 || rating > 5) throw Galat('Pilih rating 1 sampai 5 bintang.');
  if (testi.length < 15) throw Galat('Tulis testimoni minimal satu kalimat.');
  return kunciTulis_(function () {
    var p = pendaftaranSaya_(saya, d.pid);
    var akU = baca_('Angkatan').filter(function (x) { return x.id === p.angkatan_id; })[0] || null;
    if (!p.uji && !bukaUlasan_(p, akU)) throw Galat('Testimoni dibuka mulai Ahad pertama pembelajaran.');
    if (p.uji) { var st0 = pengaturan_(); return { donasi: st0.donasiAktif === 'N' ? null : { pesan: st0.donasiPesan, rekening: infoRekening_() }, uji: true }; }
    var nt = ['lengkap', 'depan', 'inisial'].indexOf(d.namaTampil) >= 0 ? d.namaTampil : 'lengkap';
    var o = { rating: rating, testimoni: testi.slice(0, 1500), saran: teks_(d.saran).slice(0, 1500), izin_tampil: d.izin ? 'Y' : 'N', nama_tampil: nt, diubah_pada: Date.now() };
    if (!d.izin) o.tampil = 'N';
    var ada = baca_('Ulasan').filter(function (u) { return u.pendaftaran_id === p.id; })[0];
    if (ada) ubah_('Ulasan', ada, o);
    else { o.id = idBaru_('U'); o.pendaftaran_id = p.id; o.akun_id = saya.id; o.kelas_id = p.kelas_id; o.tampil = 'N'; o.dibuat_pada = Date.now(); tambah_('Ulasan', o); }
    var set = pengaturan_(), kl = baca_('Kelas').filter(function (x) { return x.id === p.kelas_id; })[0] || {};
    return { ulasan: ulasanPublik_(baca_('Ulasan').filter(function (u) { return u.pendaftaran_id === p.id; })[0]), donasi: set.donasiAktif === 'N' || +kl.biaya > 0 ? null : { pesan: set.donasiPesan, rekening: infoRekening_() } };
  });
};
/** Peserta melapor nomor WA lain yang ia pakai di grup (supaya mention admin tetap sampai). Kosong = sama dengan nomor terdaftar. */
AKSI.waGrupSimpan = function (d, saya) {
  var wa = String(d.wa || '').replace(/\D/g, '');
  if (wa.indexOf('0') === 0) wa = '62' + wa.slice(1); else if (wa.indexOf('8') === 0) wa = '62' + wa;
  if (wa && (wa.length < 10 || wa.length > 15)) throw Galat('Nomor WhatsApp tidak valid.');
  return kunciTulis_(function () {
    var p = pendaftaranSaya_(saya, d.pid);
    if (wa && wa === normalWa_(saya.no_wa)) wa = '';
    ubah_('Pendaftaran', p, { wa_grup: wa ? "'" + wa : '' }); /* apostrof: tetap teks di Sheet */
    return { waGrup: wa };
  });
};
/** Admin: masalah "nomor beda dengan di grup" selesai → laporan nomor lain dihapus, mention kembali memakai nomor terdaftar.
    d.wa = nomor yang dilihat admin; bila peserta baru saja melapor nomor lain lagi, ditolak supaya laporan barunya tidak hilang. */
adminAksi_('adminWaGrupSelesai', function (d) {
  return kunciTulis_(function () {
    var p = baca_('Pendaftaran').filter(function (x) { return x.id === d.pid; })[0]; if (!p) throw Galat('Peserta tidak ditemukan.');
    var kini = String(p.wa_grup || '').replace(/\D/g, '');
    if (kini && kini !== String(d.wa || '').replace(/\D/g, '')) throw Galat('Peserta baru melapor nomor lain. Muat ulang halaman ini dulu.');
    if (kini) ubah_('Pendaftaran', p, { wa_grup: '' });
    return { ok: true };
  });
});
AKSI.donasiKirim = function (d, saya) {
  var n = Math.round(+String(d.nominal || '').replace(/\D/g, '') || 0);
  if (n <= 0) throw Galat('Isi nominal donasi.');
  return kunciTulis_(function () { tambah_('Donasi', { id: idBaru_('D'), akun_id: saya.id, pendaftaran_id: teks_(d.pid), nominal: n, catatan: teks_(d.catatan).slice(0, 500), dibuat_pada: Date.now() }); return true; });
};
adminAksi_('adminUlasan', function () {
  var akun = petaAkun_(), ps = {}, ak = {}, kl = {};
  pendNyata_().forEach(function (p) { ps[p.id] = p; }); baca_('Angkatan').forEach(function (a) { ak[a.id] = a; }); baca_('Kelas').forEach(function (k) { kl[k.id] = k; });
  var list = baca_('Ulasan').map(function (u) {
    var a = akun[u.akun_id] || {}, p = ps[u.pendaftaran_id] || {};
    return { id: u.id, nama: a.nama || '', kota: a.kota || '', kelas: (kl[u.kelas_id] || {}).nama || '', angkatan: (ak[p.angkatan_id] || {}).nama || '', rating: +u.rating, testimoni: u.testimoni, saran: u.saran,
      izin: u.izin_tampil === 'Y', tampil: u.tampil === 'Y', waktu: +u.dibuat_pada || 0, diubah: +u.diubah_pada || +u.dibuat_pada || 0, namaTampil: namaTampil_(a.nama, u.nama_tampil), jk: a.jenis_kelamin || '',
      baru: !(+u.ditinjau_pada) || (+u.diubah_pada || 0) > +u.ditinjau_pada };
  }).sort(function (a, b) { return b.waktu - a.waktu; });
  var donasi = baca_('Donasi').map(function (x) { var a = akun[x.akun_id] || {}; return { nama: a.nama || '', nominal: +x.nominal, catatan: x.catatan, waktu: +x.dibuat_pada || 0 }; }).sort(function (a, b) { return b.waktu - a.waktu; });
  return { ulasan: list, donasi: donasi };
});
adminAksi_('adminUlasanTampil', function (d) {
  var r = kunciTulis_(function () {
    var u = baca_('Ulasan').filter(function (x) { return x.id === d.id; })[0];
    if (!u) throw Galat('Ulasan tidak ditemukan.');
    if (d.tampil === true && u.izin_tampil !== 'Y') throw Galat('Peserta tidak mengizinkan testimoninya ditampilkan.');
    var o = { ditinjau_pada: Date.now() }; if (d.tampil !== undefined && d.tampil !== null) o.tampil = d.tampil ? 'Y' : 'N';
    ubah_('Ulasan', u, o); return true;
  });
  bersihkanCache(); return r;
});
function landingKelas_(k) { try { return k.landing_json ? JSON.parse(k.landing_json) : {}; } catch (e) { return {}; } }
adminAksi_('adminLandingSimpan', function (d) {
  var t = JSON.stringify(d.landing || {});
  if (t.length > 45000) throw Galat('Isi landing page terlalu panjang.');
  var r = kunciTulis_(function () { var k = baca_('Kelas').filter(function (x) { return x.id === d.kelasId; })[0]; if (!k) throw Galat('Kelas tidak ditemukan.'); ubah_('Kelas', k, { landing_json: t }); return true; });
  bersihkanCache(); return r;
});
/** Data landing page (publik). */
AKSI.landing = function (d) {
  var kini = Date.now(), semua = kelasAktif_();
  var k = semua.filter(function (x) { return String(x.kode).toUpperCase() === String(d.kode || '').toUpperCase() || x.id === d.kode; })[0] || semua.filter(function (x) { return adaAngkatanBuka_(x.id); })[0] || semua[0];
  if (!k) throw Galat('Belum ada kelas.');
  var at = aturan_(k), ak = angkatanTujuan_(k.id, kini), set = pengaturan_();
  /* unit Bab 0 · Pemanasan (fitur dihapus 11 Des) tidak dihitung, walau barisnya masih ada di Sheet */
  var units = baca_('Unit').filter(function (u) { return u.kelas_id === k.id && !isPemanasan_(u); });
  var berjalan = angkatanKelas_(k.id).filter(function (a) { var m = msTgl_(tgl_(a.tanggal_mulai), at.jam_rilis); return kini >= m; }).slice(-1)[0];
  var akun = petaAkun_(), ulas = baca_('Ulasan').filter(function (u) { return u.kelas_id === k.id; }), ps = {}, akNama = {};
  baca_('Pendaftaran').forEach(function (p) { ps[p.id] = p; }); baca_('Angkatan').forEach(function (a) { akNama[a.id] = a.nama; });
  var tampil = ulas.filter(function (u) { return u.tampil === 'Y' && u.izin_tampil === 'Y'; }).map(function (u) { var a = akun[u.akun_id] || {}; var p = ps[u.pendaftaran_id] || {}; return { nama: namaTampil_(a.nama, u.nama_tampil), kota: a.kota || '', jk: a.jenis_kelamin || '', angkatan: (akNama[p.angkatan_id] || ''), rating: +u.rating, teks: u.testimoni, w: +u.diubah_pada || +u.dibuat_pada || 0 }; }).sort(function (a, b) { return b.w - a.w; });
  var per = ak ? periode_({}, ak, at) : null;
  return {
    aplikasi: NAMA_APP, kelas: { id: k.id, kode: k.kode, nama: k.nama, deskripsi: k.deskripsi, biaya: +k.biaya || 0 }, landing: landingKelas_(k),
    fakta: { bab: units.filter(function (u) { return u.tipe === 'materi'; }).length, pekan: Math.max.apply(null, [0].concat(units.filter(function (u) { return u.tipe === 'materi'; }).map(function (u) { return +u.pekan || 0; }))), jamRilis: at.jam_rilis, hariAktif: at.hari_aktif,
      normalBulan: at.masa_normal_bulan, tolBulan: at.masa_toleransi_bulan, batasLulus: at.batas_lulus, kesempatan: at.kesempatan, bobot: at.bobot, durasi: at.durasi },
    angkatan: ak ? { nama: ak.nama, mulai: per.mulai, mulaiLabel: labelTgl_(per.mulai, true), tutupDaftar: labelTgl_(tgl_(ak.daftar_tutup) || geser_(per.mulai, -1), true), normalLabel: labelTgl_(per.normal, true), tolLabel: labelTgl_(per.tol, true), sisa: infoKuota_(ak).sisa, kuota: infoKuota_(ak).kuota } : null,
    penuh: ak ? '' : ((angkatanPenuh_(k.id, kini) || {}).nama || ''), kuotaJk: kuotaJkPublik_(k.id, kini),
    akanBuka: (function (a) { return a ? { nama: a.nama, bukaLabel: labelTgl_(tgl_(a.daftar_buka), true), mulaiLabel: labelTgl_(tgl_(a.tanggal_mulai), true) } : null; })(angkatanAkanBuka_(k.id, kini)),
    berjalan: berjalan ? { nama: berjalan.nama } : null, buka: adaAngkatanBuka_(k.id), tutup: tutupDaftar_(k, kini), tutupPenuh: at.saat_penuh === 'tutup',
    pengajar: { nama: set.pengajarNama, jabatan: set.pengajarJabatan }, sosmed: set.sosmed, kontakWa: set.kontakWa, linkInfo: set.linkInfo || '', fbUrl: set.fbUrl || '', ytUrl: set.ytUrl || '',
    rating: ulas.length ? { rata: Math.round(ulas.reduce(function (a, u) { return a + (+u.rating || 0); }, 0) / ulas.length * 10) / 10, jumlah: ulas.length } : null,
    silabus: units.filter(function (u) { return u.tipe === 'materi' && !isPemanasan_(u); }).sort(function (a, b) { return (+a.urutan || 0) - (+b.urutan || 0); }).map(function (u) { return { bab: String(u.bab || ''), pekan: +u.pekan || 0, judul: String(u.judul || '') }; }),
    testimoni: tampil.slice(0, 12), kelasLain: semua.filter(function (x) { return x.id !== k.id; }).map(function (x) { return { kode: x.kode, nama: x.nama }; })
  };
};

/* ================= peringkat angkatan ================= */
/** Nilai sementara: bobot sama dengan nilai akhir, tetapi hanya atas tes yang sudah dibuka (terlewat = 0).
    Dipakai di Beranda, Riwayat, dan Peringkat supaya angkanya sama. Di akhir kelas sama dengan nilai akhir. */
function nilaiSementara_(st) { return rinciSementara_(st).nilai; }
/** Rata-rata tiap jenis tes atas tes yang sudah dibuka (null = belum ada yang dibuka). */
function rinciSementara_(st) {
  var tes = st.units.filter(function (x) { return !x.pemanasan && x.wajib && TIPE_TES.indexOf(x.tipe) >= 0; }), tot = 0, wt = 0, rinci = {};
  Object.keys(st.aturan.bobot).forEach(function (tp) {
    var w = +st.aturan.bobot[tp] || 0, us = tes.filter(function (x) { return x.tipe === tp && !x.kunciWaktu; });
    if (!w) return;
    if (!us.length) { rinci[tp] = null; return; }
    var rata = us.reduce(function (n, x) { return n + (x.nilai || 0); }, 0) / us.length;
    rinci[tp] = Math.round(rata * 10) / 10; tot += w * rata; wt += w;
  });
  return { nilai: wt ? Math.round(tot / wt * 10) / 10 : 0, rinci: rinci };
}
/** Urutan: nilai akhir (tinggi) → jumlah pengerjaan tes wajib (sedikit) → total durasi (cepat). */
function peringkat_(ak) {
  var akun = petaAkun_(), dur = {};
  baca_('Percobaan').forEach(function (c) { if (c.dikirim_pada !== '') dur[c.pendaftaran_id + '|' + c.unit_id] = (dur[c.pendaftaran_id + '|' + c.unit_id] || 0) + (+c.durasi || 0); });
  var rows = pendNyata_().filter(function (p) { return p.angkatan_id === ak.id && STATUS_TUTUP.indexOf(p.status) < 0; }).map(function (p) {
    var st = hitung_(p), a = akun[p.akun_id] || {}, tes = st.units.filter(function (x) { return !x.pemanasan && x.wajib && TIPE_TES.indexOf(x.tipe) >= 0; });
    var coba = tes.reduce(function (n, x) { return n + x.dikerjakan; }, 0), durasi = tes.reduce(function (n, x) { return n + (dur[p.id + '|' + x.id] || 0); }, 0);
    var sementara = nilaiSementara_(st);
    return { pid: p.id, akunId: p.akun_id, nama: a.nama || 'Peserta', kota: a.kota || '', jk: a.jenis_kelamin || '', lencana: lencanaRaih_(st.lencana), nilai: st.fase === 'tutup' ? st.nilaiAkhir : sementara, nilaiAkhir: st.nilaiAkhir, percobaan: coba, durasi: durasi, tesSelesai: tes.filter(function (x) { return x.dikerjakan; }).length, totalTes: tes.length, status: st.status, _st: st };
  });
  rows.sort(function (a, b) { return b.nilai - a.nilai || a.percobaan - b.percobaan || a.durasi - b.durasi || (a.nama < b.nama ? -1 : 1); });
  rows.forEach(function (r, i) { var q = rows[i - 1]; r.peringkat = q && q.nilai === r.nilai && q.percobaan === r.percobaan && q.durasi === r.durasi ? q.peringkat : i + 1; });
  var st0 = rows[0] && rows[0]._st, per = st0 ? st0.periode : null;
  if (!per) { var k = baca_('Kelas').filter(function (x) { return x.id === ak.kelas_id; })[0]; per = periode_({}, ak, aturan_(k)); }
  rows.forEach(function (r) { delete r._st; });
  return { angkatan: ak.nama, mulai: Date.now() >= per.mulaiMs, mulaiLabel: labelTgl_(per.mulai, true), final: Date.now() > per.tolMs, tutupLabel: labelTgl_(per.tol, true), daftar: rows };
}
AKSI.peringkat = function (d, saya) {
  var p = pendaftaranSaya_(saya, d.pid), ak = baca_('Angkatan').filter(function (x) { return x.id === p.angkatan_id; })[0];
  if (!ak && p.uji === 'pratinjau') ak = angkatanKelas_(p.kelas_id).filter(function (a) { return String(a.status).toLowerCase() !== 'draf'; }).slice(-1)[0];
  if (!ak) throw Galat('Peringkat tampil setelah Anda masuk angkatan.');
  var r = peringkatCache_(ak);
  r.daftar = r.daftar.map(function (x) { return { peringkat: x.peringkat, nama: x.nama, kota: x.kota, jk: x.jk || '', lencana: x.lencana || [], nilai: x.nilai, percobaan: x.percobaan, durasi: x.durasi, tesSelesai: x.tesSelesai, totalTes: x.totalTes, lulus: x.status === 'lulus', saya: x.pid === p.id }; });
  if (!r.mulai) r.daftar = [];
  r.lencanaDef = LENCANA.map(function (l) { return { id: l.id, ar: l.ar, nama: l.nama, arti: l.arti, syarat: l.syarat }; });
  return r;
};
/** Peringkat disimpan 5 menit. Bila sedang dihitung oleh permintaan lain, salinan terakhir (≤ 6 jam) yang dipakai,
    supaya ratusan peserta tidak menghitung ulang bersamaan (penyebab "server tidak menjawab dalam 60 detik"). */
function peringkatCache_(ak, paksa) {
  var c = CacheService.getScriptCache(), kc = 'rk_' + ak.id, kl = 'rkl_' + ak.id, kh = 'rkh_' + ak.id, r = null;
  if (!paksa) { try { r = JSON.parse(c.get(kc) || 'null'); } catch (e) { r = null; } if (r) return r; }
  if (!paksa && c.get(kh)) { try { r = JSON.parse(c.get(kl) || 'null'); } catch (e) { r = null; } if (r) return r; }
  c.put(kh, '1', 90);
  try {
    r = peringkat_(ak);
    var teks = JSON.stringify(r);
    try { c.put(kc, teks, 300); c.put(kl, teks, 21600); } catch (e) {}
  } finally { c.remove(kh); }
  return r;
}
adminAksi_('adminPeringkat', function (d) {
  var ak = baca_('Angkatan').filter(function (x) { return x.id === d.id; })[0];
  if (!ak) throw Galat('Angkatan tidak ditemukan.');
  var r = peringkat_(ak); r.lencanaDef = LENCANA.map(function (l) { return { id: l.id, ar: l.ar, nama: l.nama, arti: l.arti, syarat: l.syarat }; });
  return r;
});

/* ================= kuis latihan ala permainan (skor & papan peringkat) ================= */
function poinKuis_(frac, ms, batasMs) {
  if (!(frac > 0)) return 0;
  var cepat = batasMs ? Math.max(0, 1 - ms / batasMs) : 0.5;
  return Math.round(frac * (600 + 400 * cepat));
}
function kuisKonteks_(id, saya) {
  var bag = String(id || '').split('|'), p = pendaftaranSaya_(saya, bag[0]), st = hitung_(p), x = unitDari_(st, bag[1]);
  if (x.tipe !== 'kuis_latihan') throw Galat('Unit ini bukan kuis latihan.');
  return { p: p, st: st, x: x };
}
function papanKuis_(p, unitId) {
  var akun = petaAkun_(), ps = {}, best = {};
  pendNyata_().forEach(function (q) { if (q.angkatan_id && q.angkatan_id === p.angkatan_id && STATUS_TUTUP.indexOf(q.status) < 0) ps[q.id] = q; });
  if (!p.angkatan_id || p.uji) ps[p.id] = p;
  baca_('KuisSkor').forEach(function (r) {
    if (r.unit_id !== unitId || !ps[r.pendaftaran_id]) return;
    var b = best[r.pendaftaran_id] || (best[r.pendaftaran_id] = { pid: r.pendaftaran_id, skor: -1, benar: 0, jumlahSoal: 0, percobaan: 0, waktu: 0 });
    b.percobaan++;
    if (+r.skor > b.skor || (+r.skor === b.skor && +r.dimainkan_pada < b.waktu)) { b.skor = +r.skor; b.benar = +r.benar; b.jumlahSoal = +r.jumlah; b.waktu = +r.dimainkan_pada; }
  });
  var list = Object.keys(best).map(function (k) { var b = best[k], a = akun[ps[k].akun_id] || {}; b.nama = a.nama || 'Peserta'; b.saya = k === p.id; return b; });
  list.sort(function (a, b) { return b.skor - a.skor || a.waktu - b.waktu; });
  list.forEach(function (b, i) { b.peringkat = i + 1; });
  return list;
}
AKSI.kuisMulai = function (d, saya) {
  var t = kuisKonteks_(d.id, saya);
  wajibTerbuka_(t.x);
  var soal = paket_(paketPeserta_(t.x.u, t.p));
  if (!soal.length) throw Galat('Soal kuis belum disiapkan. Mohon tunggu, insyaallah segera.');
  var ke = baca_('KuisSkor').filter(function (r) { return r.pendaftaran_id === t.p.id && r.unit_id === t.x.id; }).length + 1;
  var token = Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('kz_' + token, JSON.stringify({ id: d.id, akun: saya.id, mulai: Date.now() }), 21600);
  return { percobaanId: token, ke: ke, kuis: { judul: t.x.judul || t.x.nama, waktuSoal: +t.st.aturan.detik_kuis || 0, petunjuk: '' },
    /* kuis latihan tidak dinilai, jadi kunci dikirim agar umpan balik langsung tampil; skor tetap dihitung ulang di server */
    soal: acakKuis_(soal, token).map(function (s) { return { id: s.id, tipe: s.tipe, teks: s.teks, opsi: s.opsi || null, kunci: s.kunci, pembahasan: s.pembahasan, poin: s.poin }; }) };
};
AKSI.kuisKirim = function (d, saya) {
  var c = CacheService.getScriptCache(), raw = c.get('kz_' + d.percobaanId);
  if (!raw) throw Galat('Sesi kuis kedaluwarsa. Main lagi dari awal.');
  var info = JSON.parse(raw); if (info.akun !== saya.id) throw Galat('Sesi kuis tidak cocok.');
  var t = kuisKonteks_(info.id, saya), soal = paket_(paketPeserta_(t.x.u, t.p)), batas = (+t.st.aturan.detik_kuis || 0) * 1000;
  var jaw = {}; (Array.isArray(d.jawaban) ? d.jawaban : []).forEach(function (j) { if (j && j.soalId) jaw[j.soalId] = j; });
  var skor = 0, benar = 0;
  soal.forEach(function (s) {
    var j = jaw[s.id]; if (!j) return;
    var frac = j.habis ? 0 : nilaiSoal_(s, j.jawaban) || 0, ms = Math.max(0, Math.min(+j.ms || 0, batas || 6e5));
    skor += poinKuis_(frac, ms, batas); if (frac >= 1) benar++;
  });
  return kunciTulis_(function () {
    var lama = papanKuis_(t.p, t.x.id).filter(function (b) { return b.saya; })[0];
    tambah_('KuisSkor', { id: idBaru_('K'), pendaftaran_id: t.p.id, unit_id: t.x.id, skor: skor, benar: benar, jumlah: soal.length, dimainkan_pada: Date.now() });
    c.remove('kz_' + d.percobaanId);
    var papan = papanKuis_(t.p, t.x.id), saya2 = papan.filter(function (b) { return b.saya; })[0];
    return { skor: skor, benar: benar, jumlahSoal: soal.length, ke: saya2.percobaan, rekor: saya2.skor, rekorBaru: !lama || skor > lama.skor, peringkat: saya2.peringkat, pemain: papan.length };
  });
};
AKSI.kuisPapan = function (d, saya) {
  var t = kuisKonteks_(d.id, saya);
  return { judul: t.x.judul || t.x.nama, papan: papanKuis_(t.p, t.x.id).map(function (b) { return { peringkat: b.peringkat, nama: b.nama, benar: b.benar, jumlahSoal: b.jumlahSoal, percobaan: b.percobaan, skor: b.skor, saya: b.saya }; }) };
};
AKSI.kuisInfo = function (d, saya) {
  var t = kuisKonteks_(d.id, saya), papan = papanKuis_(t.p, t.x.id), s = papan.filter(function (b) { return b.saya; })[0];
  return { judul: t.x.judul || t.x.nama, waktuSoal: +t.st.aturan.detik_kuis || 0, jumlahSoal: paket_(paketPeserta_(t.x.u, t.p)).length, rekor: s ? s.skor : null, peringkat: s ? s.peringkat : null, percobaan: s ? s.percobaan : 0, pemain: papan.length };
};

/* ================= peserta & alumni (lintas kelas dan angkatan) ================= */
/** Status yang masih "berjalan" dihitung ulang supaya status angkatan yang sudah ditutup ikut final. */
function statusTerkini_(p) { return STATUS_IKUT.indexOf(p.status) >= 0 || !p.status ? hitung_(p).status : p.status; }
/** Tandai nomor WA peserta tidak terdaftar di WhatsApp: Beranda peserta menampilkan peringatan + tombol chat admin. */
adminAksi_('adminWaTandai', function (d) {
  return kunciTulis_(function () {
    var a = baca_('Akun', true).filter(function (x) { return x.id === d.id; })[0];
    if (!a) throw Galat('Akun tidak ditemukan.');
    ubah_('Akun', a, { wa_tidak_aktif: d.tidakAktif ? Date.now() : '' });
    return true;
  });
});
function emailSah_(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()); }
adminAksi_('adminAkunUbah', function (d) {
  var wa = normalWa_(d.wa), nama = teks_(d.nama);
  if (!nama) throw Galat('Nama wajib diisi.');
  if (!/^62\d{8,13}$/.test(wa)) throw Galat('Nomor WhatsApp tidak valid. Contoh: 081234567890.');
  if (['L', 'P'].indexOf(d.jk) < 0) throw Galat('Pilih ikhwan atau akhawat.');
  return kunciTulis_(function () {
    var semua = baca_('Akun', true), a = semua.filter(function (x) { return x.id === d.id; })[0];
    if (!a) throw Galat('Akun tidak ditemukan.');
    var lain = semua.filter(function (x) { return x.id !== a.id && normalWa_(x.no_wa) === wa; })[0];
    if (lain) throw Galat('Nomor ' + wa + ' sudah dipakai akun lain (' + lain.nama + ').');
    var patch = { nama: nama, nama_sertifikat: teks_(d.namaSertifikat) || nama, jenis_kelamin: d.jk, no_wa: wa, kota: teks_(d.kota), email: teks_(d.email) };
    if (normalWa_(a.no_wa) !== wa) patch.wa_tidak_aktif = ''; /* nomor diganti: tanda "tidak aktif" dilepas */
    ubah_('Akun', a, patch);
    return true;
  });
});
function ringkasAkun_(a, ps, kelas, ak) {
  var milik = ps.filter(function (p) { return p.akun_id === a.id && STATUS_TUTUP.indexOf(p.status) < 0; });
  var hariIni = tglDariMs_(Date.now());
  /* keadaan: antre (daftar tunggu, belum punya angkatan) / bayar (kelas berbayar belum terverifikasi) / menunggu (angkatan belum mulai) / belajar */
  var keadaan = function (p, st) {
    if (STATUS_IKUT.indexOf(st) < 0) return '';
    if (!p.angkatan_id || !ak[p.angkatan_id]) return 'antre';
    if (+(kelas[p.kelas_id] || {}).biaya > 0 && p.bayar_status !== 'terverifikasi') return 'bayar';
    return tgl_(ak[p.angkatan_id].tanggal_mulai) > hariIni ? 'menunggu' : 'belajar';
  };
  var riw = milik.map(function (p) { var st = statusTerkini_(p); return { keadaan: keadaan(p, st), kelasId: p.kelas_id, kelas: (kelas[p.kelas_id] || {}).nama || p.kelas_id, kode: (kelas[p.kelas_id] || {}).kode || '', angkatan: (ak[p.angkatan_id] || {}).nama || 'Daftar tunggu', status: st, nilai: +p.nilai_akhir || 0, nomor: p.no_sertifikat || '', pid: p.id, angkatanId: p.angkatan_id, percobaanKe: +p.percobaan_ke || 1, tanggal: +p.tanggal_daftar || 0 }; });
  var lulus = {}; riw.forEach(function (r) { if (r.status === 'lulus') lulus[r.kelasId] = r.kelas; });
  return { id: a.id, nama: a.nama, namaSertifikat: a.nama_sertifikat || '', email: a.email || '', waTidakAktif: !!a.wa_tidak_aktif, kota: a.kota || '', jk: a.jenis_kelamin, wa: String(a.no_wa || ''), dibuat: +a.dibuat_pada || 0,
    jumlahKelas: Object.keys(riw.reduce(function (m, r) { m[r.kelasId] = 1; return m; }, {})).length, kelasLulus: Object.keys(lulus).map(function (k) { return lulus[k]; }),
    sedangIkut: riw.some(function (r) { return STATUS_IKUT.indexOf(r.status) >= 0; }),
    keadaan: ['belajar', 'menunggu', 'bayar', 'antre'].filter(function (x) { return riw.some(function (r) { return r.keadaan === x; }); })[0] || '', riwayat: riw.sort(function (x, y) { return y.tanggal - x.tanggal; }),
    tahan: daftarTahan_(a, kelas) };
}
/* ---------- tahan pendaftaran (skors) ----------
   Disimpan per kelas di kolom Akun.tahan_json: { kelasId: { n, sejak, alasan } }.
   n angkatan pertama yang MULAI sesudah tanggal ditahan tidak bisa diikuti; n = 0 berarti sampai dicabut admin. */
function tahanAkun_(a) { try { return JSON.parse(a.tahan_json || '{}') || {}; } catch (e) { return {}; } }
function angkatanTertahan_(t, kelasId) {
  return angkatanKelas_(kelasId).filter(function (x) { return msTgl_(tgl_(x.tanggal_mulai), '00:00') > +t.sejak; })
    .sort(function (x, y) { return tgl_(x.tanggal_mulai) < tgl_(y.tanggal_mulai) ? -1 : 1; });
}
/** null = boleh mendaftar; selain itu teks alasan penolakan. */
function cekTahan_(a, kelasId, akTujuan) {
  var semua = tahanAkun_(a);
  if (semua[kelasId] && semua['*']) return cekTahanSatu_(semua[kelasId], kelasId, akTujuan) || cekTahanSatu_(semua['*'], kelasId, akTujuan);
  var t = semua[kelasId] || semua['*']; if (!t) return null;
  return cekTahanSatu_(t, kelasId, akTujuan);
}
function cekTahanSatu_(t, kelasId, akTujuan) {
  var pesan = 'Pendaftaran Anda di kelas ini sedang ditahan oleh admin';
  if (!+t.n) return pesan + '. Silakan hubungi admin KHOBAR.';
  var lewat = angkatanTertahan_(t, kelasId);
  if (akTujuan) { var i = lewat.map(function (x) { return x.id; }).indexOf(akTujuan.id); if (i < 0 || i >= +t.n) return null; return pesan + ' untuk ' + t.n + ' angkatan (' + lewat.slice(0, +t.n).map(function (x) { return x.nama; }).join(', ') + '). Anda bisa mendaftar lagi di angkatan sesudahnya.'; }
  return lewat.length >= +t.n ? null : pesan + ' untuk ' + t.n + ' angkatan berikutnya. Silakan mendaftar lagi setelah itu.';
}
/** Ringkasan penahanan "semua kelas": berakhir bila di setiap kelas aktif n angkatan sesudah tanggal ditahan sudah dimulai. */
function tahanSemuaRingkas_(x) {
  var n = +x.n || 0, tertahan = [], berakhir = !!n;
  kelasAktif_().forEach(function (k) {
    var lewat = n ? angkatanTertahan_(x, k.id) : [];
    lewat.slice(0, n).forEach(function (y) { tertahan.push(k.nama + ' ' + y.nama); });
    var mulai = lewat.filter(function (y) { return msTgl_(tgl_(y.tanggal_mulai), '00:00') <= Date.now(); }).length;
    if (!(lewat.length > n && mulai >= n)) berakhir = false;
  });
  return { kelasId: '*', kelas: 'Semua kelas', n: n, sejak: +x.sejak, alasan: x.alasan || '', berakhir: berakhir, tertahan: tertahan };
}
function daftarTahan_(a, kelas) {
  var t = tahanAkun_(a);
  return Object.keys(t).map(function (kid) {
    if (kid === '*') return tahanSemuaRingkas_(t[kid]);
    var x = t[kid], lewat = +x.n ? angkatanTertahan_(x, kid) : [], sisa = +x.n ? Math.max(0, +x.n - lewat.filter(function (y) { return msTgl_(tgl_(y.tanggal_mulai), '00:00') <= Date.now(); }).length) : null;
    return { kelasId: kid, kelas: (kelas[kid] || {}).nama || kid, n: +x.n || 0, sejak: +x.sejak, alasan: x.alasan || '', berakhir: +x.n ? lewat.length > +x.n && sisa === 0 : false, tertahan: lewat.slice(0, +x.n || 0).map(function (y) { return y.nama; }) };
  });
}
adminAksi_('adminAkun', function () {
  var ps = pendNyata_(), kelas = {}, ak = {};
  baca_('Kelas').forEach(function (k) { kelas[k.id] = k; }); baca_('Angkatan').forEach(function (a) { ak[a.id] = a; });
  return {
    kelas: baca_('Kelas').map(function (k) { return { id: k.id, nama: k.nama }; }),
    akun: baca_('Akun').filter(function (a) { return !isAdmin_(a); }).map(function (a) { return ringkasAkun_(a, ps, kelas, ak); }).sort(function (x, y) { return y.kelasLulus.length - x.kelasLulus.length || (x.nama < y.nama ? -1 : 1); })
  };
});

/** Jenis pengingat WA yang paling cocok untuk satu peserta (null = tidak perlu diingatkan). */
function saranPengingat_(st, babRilis, babSelesai, p) {
  if (STATUS_TUTUP.indexOf(st.status) >= 0) return null;
  if (st.fase === 'bayar') return p.bayar_status === 'menunggu' ? null : 'bayar';
  if (st.status === 'lulus') return 'lulus';
  if (['tidak_lulus', 'tidak_selesai'].indexOf(st.status) >= 0) return 'daftar_lagi';
  if (st.fase === 'menunggu' && !p.grup_pada && st.angkatan && (st.angkatan.link_grup_ikhwan || st.angkatan.link_grup_akhawat)) return 'hadir';
  if (st.fase === 'menunggu' || st.fase === 'antre') return 'mulai';
  var terbuka = st.units.filter(function (x) { return !x.pemanasan && x.wajib && x.terbuka && !x.selesai; });
  var ada = function (tp) { return terbuka.some(function (x) { return x.tipe === tp; }); };
  if (ada('ujian')) return 'ujian';
  if (st.fase === 'toleransi') return 'toleransi';
  if (babRilis - babSelesai >= 2) return 'tertinggal';
  if (ada('tes_pekanan')) return 'tes_pekanan';
  if (ada('tes_harian')) return 'tes_harian';
  if (babRilis > babSelesai) return 'materi';
  if (st.semuaTes && st.nilaiAkhir < st.aturan.batas_lulus) return 'remedial';
  return null;
}

/* ================= log otomatis, lembar kendala, dan laporan pemanasan ================= */
function potong_(s, maks) { return String(s === undefined || s === null ? '' : s).replace(/[\r\n\t]+/g, ' ').trim().slice(0, maks || 200); }

/** Simpan sekumpulan kejadian log dalam satu kali tulis (batch).
    bila paksa = false (menumpang permintaan lain), gunakan kunci cepat 1,5 detik agar tidak menghambat permintaan utama. */
function simpanLogBatch_(daftar, token, paksa) {
  if (!Array.isArray(daftar) || !daftar.length) return false;
  var saya = token ? akunDariToken_(token) : null;
  var idAkun = saya ? saya.id : '';
  var baris = daftar.slice(0, 50).map(function (x) {
    if (!x || typeof x !== 'object' || x.status !== 'gagal') return null; /* hanya galat yang disimpan; kejadian biasa membuat Log membengkak */
    var lk = potong_(x.langkah, 40);
    if (!lk) return null;
    var w = +x.waktu;
    if (!w || isNaN(w) || w < 1e12) w = Date.now();
    return {
      waktu: w,
      id_akun: idAkun || potong_(x.idAkun, 30),
      angkatan: potong_(x.angkatan, 30),
      unit: potong_(x.unit, 30),
      langkah: lk,
      status: x.status === 'gagal' ? 'gagal' : 'ok',
      pesan: potong_(x.pesan, 240),
      perangkat: potong_(x.perangkat, 80),
      versi_tampilan: potong_(x.versi, 24)
    };
  }).filter(Boolean);
  if (!baris.length) return true;
  if (paksa) {
    return kunciTulis_(function () { tambahBanyak_('Log', baris); return true; });
  }
  if (KEDALAMAN_KUNCI > 0) { tambahBanyak_('Log', baris); return true; }
  var l = LockService.getScriptLock();
  if (!l.tryLock(200)) return false;
  KEDALAMAN_KUNCI = 1;
  try { tambahBanyak_('Log', baris); return true; } finally { KEDALAMAN_KUNCI = 0; SpreadsheetApp.flush(); l.releaseLock(); }
}

AKSI.logKirim = function (d, _saya, token) {
  var list = d && Array.isArray(d.daftar) ? d.daftar : [];
  if (!list.length) return { diterima: 0 };
  simpanLogBatch_(list, token || '', false); /* tidak ikut mengantre: bila Sheet sedang dipakai, catatan ini dilewati */
  return { diterima: Math.min(list.length, 50) };
};

AKSI.kendalaKirim = function (d, saya) {
  var p = d.pid ? pendaftaranSaya_(saya, d.pid) : null;
  var akId = teks_(d.angkatanId || (p && p.angkatan_id) || '');
  if (!akId) throw Galat('Angkatan tidak ditemukan.');
  var pil = Array.isArray(d.pilihan) ? d.pilihan.map(function (x) { return potong_(x, 60); }).filter(Boolean).join(', ') : potong_(d.pilihan, 300);
  var isi = String(d.isian || '').trim().slice(0, 500);
  var per = potong_(d.perangkat, 80);
  if (!pil && !isi) throw Galat('Pilih minimal satu pilihan atau tulis kendala Anda.');
  return kunciTulis_(function () {
    var ada = baca_('Kendala', true).filter(function (r) { return r.id_akun === saya.id && r.angkatan === akId; })[0];
    var data = { waktu: Date.now(), id_akun: saya.id, angkatan: akId, pilihan: pil, isian: isi, perangkat: per };
    if (ada) ubah_('Kendala', ada, data);
    else tambah_('Kendala', data);
    return { pilihan: pil, isian: isi };
  });
};

adminAksi_('adminPemanasanJadwal', function (d) {
  var ak = baca_('Angkatan').filter(function (x) { return x.id === d.id; })[0];
  if (!ak) throw Galat('Angkatan tidak ditemukan.');
  var pb = teks_(d.buka), pt = teks_(d.tutup);
  if (pb && !parseTglJamWib_(pb, '08:00')) throw Galat('Format waktu buka tidak valid.');
  if (pt && !parseTglJamWib_(pt, '23:59')) throw Galat('Format waktu tutup tidak valid.');
  if (pb && pt && parseTglJamWib_(pt, '23:59') < parseTglJamWib_(pb, '08:00')) throw Galat('Waktu tutup tidak boleh sebelum waktu buka.');
  kunciTulis_(function () {
    var o = {}; o['pemanasan_' + ak.id] = (pb || pt) ? JSON.stringify({ buka: pb, tutup: pt }) : '';
    simpanPengaturan_(o);
  });
  return jadwalPemanasan_(ak);
});

adminAksi_('adminPemanasan', function (d) {
  var ak = baca_('Angkatan').filter(function (x) { return x.id === d.id; })[0];
  if (!ak) throw Galat('Angkatan tidak ditemukan.');
  var akun = petaAkun_(), pm = jadwalPemanasan_(ak), kini = Date.now();
  var ps = pendNyata_().filter(function (p) { return p.angkatan_id === ak.id && STATUS_TUTUP.indexOf(p.status) < 0; });
  var pesertaAkun = {}, pidMap = {}, adminSet = {};
  baca_('Akun').forEach(function (a) { if (isAdmin_(a)) adminSet[a.id] = 1; });
  ps.forEach(function (p) {
    if (!adminSet[p.akun_id]) { pesertaAkun[p.akun_id] = p; pidMap[p.id] = p.akun_id; }
  });
  var total = Object.keys(pesertaAkun).length;

  var pmUnits = baca_('Unit').filter(function (u) { return u.kelas_id === ak.kelas_id && isPemanasan_(u); });
  var pmMateriIds = {}, pmTesIds = {};
  pmUnits.forEach(function (u) { if (u.tipe === 'materi') pmMateriIds[u.id] = 1; else pmTesIds[u.id] = 1; });

  var sLogin = {}, sAudio = {}, sRingkasan = {}, sMulai = {}, sKirim = {}, sKendala = {};
  /* Dari data Akun, Progres, dan Percobaan (menangkap peserta walau log belum masuk) */
  Object.keys(pesertaAkun).forEach(function (aid) {
    var a = akun[aid];
    if (a && (+a.terakhir_masuk || 0) > (+a.dibuat_pada || 0) + 60000) sLogin[aid] = 1;
  });
  baca_('Progres').forEach(function (r) {
    var aid = pidMap[r.pendaftaran_id];
    if (!aid || !pmMateriIds[r.unit_id]) return;
    sLogin[aid] = 1; sRingkasan[aid] = 1;
    if ((+r.posisi_audio || 0) > 0 || r.selesai_pada) sAudio[aid] = 1;
  });
  baca_('Percobaan').forEach(function (r) {
    var aid = pidMap[r.pendaftaran_id];
    if (!aid || !pmTesIds[r.unit_id]) return;
    sLogin[aid] = 1; sMulai[aid] = 1;
    if (r.dikirim_pada !== '' && r.dikirim_pada !== undefined) sKirim[aid] = 1;
  });

  /* Dari sheet Log (kecualikan akun admin/uji) */
  var logs = baca_('Log').filter(function (r) {
    if (r.id_akun && adminSet[r.id_akun]) return false;
    return !r.angkatan || r.angkatan === ak.id;
  });
  var galatMap = {};
  logs.forEach(function (r) {
    var aid = String(r.id_akun || '');
    if (aid && pesertaAkun[aid]) {
      if (r.langkah === 'login' && r.status === 'ok') sLogin[aid] = 1;
      if (r.langkah === 'buka_aplikasi' && r.status === 'ok') sLogin[aid] = 1;
      if (r.langkah === 'putar_audio' && r.status === 'ok' && (!r.unit || pmMateriIds[r.unit])) sAudio[aid] = 1;
      if (r.langkah === 'buka_ringkasan' && r.status === 'ok' && (!r.unit || pmMateriIds[r.unit])) sRingkasan[aid] = 1;
      if (r.langkah === 'mulai_kuis' && r.status === 'ok' && (!r.unit || pmTesIds[r.unit])) sMulai[aid] = 1;
      if (r.langkah === 'kirim_kuis' && r.status === 'ok' && (!r.unit || pmTesIds[r.unit])) sKirim[aid] = 1;
    }
    if (r.status === 'gagal') {
      var psn = String(r.pesan || r.langkah || 'Galat tidak diketahui').trim();
      var key = String(r.langkah || '') + '|' + psn;
      if (!galatMap[key]) galatMap[key] = { langkah: String(r.langkah || ''), pesan: psn, kejadian: 0, akunSet: {}, perMap: {} };
      var g = galatMap[key];
      g.kejadian++;
      if (aid) g.akunSet[aid] = 1;
      var pr = String(r.perangkat || 'Tidak diketahui');
      g.perMap[pr] = (g.perMap[pr] || 0) + 1;
    }
  });

  /* Dari sheet Kendala (kecualikan akun admin/uji) */
  var kendalaList = baca_('Kendala').filter(function (r) {
    return r.angkatan === ak.id && (!r.id_akun || !adminSet[r.id_akun]);
  }).map(function (r) {
    var a = akun[r.id_akun] || {};
    if (r.id_akun && pesertaAkun[r.id_akun]) sKendala[r.id_akun] = 1;
    return { waktu: +r.waktu || 0, idAkun: r.id_akun || '', nama: a.nama || 'Peserta', jk: a.jenis_kelamin || 'L', pilihan: String(r.pilihan || ''), isian: String(r.isian || ''), perangkat: String(r.perangkat || '') };
  }).sort(function (a, b) { return b.waktu - a.waktu; });

  var galat = Object.keys(galatMap).map(function (k) {
    var g = galatMap[k], topPer = Object.keys(g.perMap).sort(function (a, b) { return g.perMap[b] - g.perMap[a]; })[0] || '-';
    return { langkah: g.langkah, pesan: g.pesan, kejadian: g.kejadian, akun: Object.keys(g.akunSet).length, perangkat: topPer };
  }).sort(function (a, b) { return b.kejadian - a.kejadian; });

  var belumLogin = Object.keys(pesertaAkun).filter(function (aid) { return !sLogin[aid]; }).map(function (aid) {
    var p = pesertaAkun[aid], a = akun[aid] || {};
    return { pid: p.id, akunId: aid, nama: a.nama || 'Peserta', jk: a.jenis_kelamin || 'L', wa: String(a.no_wa || ''), email: a.email || '', kota: a.kota || '', waTidakAktif: !!a.wa_tidak_aktif };
  }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });

  var hitung = function (m) { var n = Object.keys(m).length; return { n: n, pct: total ? Math.round(n * 100 / total) : 0 }; };
  var tahapan = [
    { id: 'terdaftar', label: 'Terdaftar aktif', n: total, pct: total ? 100 : 0 },
    Object.assign({ id: 'login', label: 'Pernah login' }, hitung(sLogin)),
    Object.assign({ id: 'audio', label: 'Putar audio' }, hitung(sAudio)),
    Object.assign({ id: 'ringkasan', label: 'Buka ringkasan' }, hitung(sRingkasan)),
    Object.assign({ id: 'mulai', label: 'Mulai kuis' }, hitung(sMulai)),
    Object.assign({ id: 'kirim', label: 'Kirim kuis' }, hitung(sKirim)),
    Object.assign({ id: 'kendala', label: 'Isi lembar kendala' }, hitung(sKendala))
  ];

  var logRows = logs.slice(-2000).map(function (r) {
    return [r.waktu ? formatTglJamWib_(+r.waktu).replace('T', ' ') : '', r.id_akun || '', r.angkatan || '', r.unit || '', r.langkah || '', r.status || '', r.pesan || '', r.perangkat || '', r.versi_tampilan || ''];
  });

  return {
    adaUnit: pmUnits.length > 0,
    jadwal: Object.assign({ status: kini >= pm.bukaMs && kini <= pm.tutupMs ? 'buka' : kini < pm.bukaMs ? 'belum' : 'tutup' }, pm),
    total: total, tahapan: tahapan, belumLogin: belumLogin, galat: galat, kendala: kendalaList, logRows: logRows
  };
});

/* ================= hapus / arsipkan angkatan (1.26.0) =================
   Angkatan tanpa pendaftaran sama sekali boleh dihapus. Yang sudah ada pesertanya hanya bisa diarsipkan
   (status 'arsip': tidak membuka pendaftaran, disembunyikan di daftar admin), datanya tetap utuh. */
adminAksi_('adminAngkatanHapus', function (d) {
  return kunciTulis_(function () {
    var ak = baca_('Angkatan', true).filter(function (x) { return x.id === d.id; })[0];
    if (!ak) throw Galat('Angkatan tidak ditemukan.');
    if (baca_('Pendaftaran', true).some(function (p) { return p.angkatan_id === ak.id; })) throw Galat('Angkatan ini sudah punya pendaftar, jadi tidak bisa dihapus. Arsipkan saja.');
    hapusBaris_('Angkatan', [ak]); bersihkanCache();
    return { ok: true };
  });
});
adminAksi_('adminAngkatanArsip', function (d) {
  return kunciTulis_(function () {
    var ak = baca_('Angkatan', true).filter(function (x) { return x.id === d.id; })[0];
    if (!ak) throw Galat('Angkatan tidak ditemukan.');
    ubah_('Angkatan', ak, { status: d.arsip ? 'arsip' : 'tutup' }); bersihkanCache();
    return { ok: true };
  });
});
