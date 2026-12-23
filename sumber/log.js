
/* ================= catatan otomatis (log berkelompok, hemat beban server) ================= */
var VERSI_TAMPILAN = '__VERSI_TAMPILAN__'; /* diisi bangun.py dari CACHE di sw.js */
var KUNCI_LOG = 'kho_log_q';
var LOG_MAKS = 50;

/** Ringkasan singkat perangkat dari user agent (tanpa data pribadi). */
function perangkatRingkas() {
  var ua = String(navigator.userAgent || '');
  var os = /Android/i.test(ua) ? 'Android'
    : /iPhone/i.test(ua) ? 'iPhone'
    : /iPad/i.test(ua) ? 'iPad'
    : /Windows/i.test(ua) ? 'Windows'
    : /Macintosh|Mac OS/i.test(ua) ? 'Mac'
    : /Linux/i.test(ua) ? 'Linux' : 'Lainnya';
  var br = /FBAN|FBAV/i.test(ua) ? 'Facebook'
    : /Instagram/i.test(ua) ? 'Instagram'
    : /Line\//i.test(ua) ? 'Line'
    : /; wv\)|\bwv\b/i.test(ua) ? 'WebView'
    : /EdgA?\/(\d+)/i.test(ua) ? 'Edge ' + RegExp.$1
    : /OPR\/(\d+)/i.test(ua) ? 'Opera ' + RegExp.$1
    : /SamsungBrowser\/(\d+)/i.test(ua) ? 'Samsung ' + RegExp.$1
    : /Firefox\/(\d+)|FxiOS\/(\d+)/i.test(ua) ? 'Firefox ' + (RegExp.$1 || RegExp.$2)
    : /CriOS\/(\d+)|Chrome\/(\d+)/i.test(ua) ? 'Chrome ' + (RegExp.$1 || RegExp.$2)
    : /Version\/(\d+).*Safari/i.test(ua) ? 'Safari ' + RegExp.$1
    : /Safari/i.test(ua) ? 'Safari' : 'Browser';
  return os + ' · ' + br;
}

function bacaAntreLog() {
  try {
    var raw = localStorage.getItem(KUNCI_LOG);
    var arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}
function simpanAntreLog(arr) {
  try {
    if (!arr.length) localStorage.removeItem(KUNCI_LOG);
    else localStorage.setItem(KUNCI_LOG, JSON.stringify(arr.slice(-LOG_MAKS)));
  } catch (e) {}
}

/** Tampung satu kejadian ke localStorage (tidak langsung kirim ke server).
    Tidak pernah mencatat password, token, jawaban, atau data pribadi selain id akun. */
function catatLog(langkah, status, pesan, unitId) {
  try {
    var arr = bacaAntreLog();
    var idAkun = (S.boot && S.boot.saya && S.boot.saya.id) || '';
    var ak = (S.beranda && S.beranda.angkatan && S.beranda.angkatan.id) || '';
    arr.push({
      waktu: Date.now(),
      idAkun: idAkun,
      angkatan: ak,
      unit: unitId || '',
      langkah: String(langkah || '').slice(0, 40),
      status: status === 'gagal' ? 'gagal' : 'ok',
      pesan: String(pesan || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 220),
      perangkat: perangkatRingkas(),
      versi: VERSI_TAMPILAN
    });
    simpanAntreLog(arr);
  } catch (e) {}
}

var LOG_SEDANG_KIRIM = false;
/** Kirim kumpulan log yang tertampung (dipakai saat halaman ditutup/disembunyikan atau antrean penuh). */
function kirimLogAntre(saatTutup) {
  if (LOG_SEDANG_KIRIM || !window.KHOBAR_API) return;
  var arr = bacaAntreLog();
  /* Hanya galat yang dikirim, paling sering sekali per 10 menit per HP. Kejadian biasa cukup tinggal di HP:
     setiap kiriman menulis ke Sheet dan menahan peserta lain. */
  arr = arr.filter(function (x) { return x && x.status === 'gagal'; });
  simpanAntreLog(arr);
  if (!arr.length) return;
  try { if (Date.now() - (+localStorage.getItem('kho_log_t') || 0) < 600000) return; localStorage.setItem('kho_log_t', String(Date.now())); } catch (e) {}
  var kirimDaftar = arr.slice(0, 40);
  var body = JSON.stringify({ aksi: 'logKirim', data: { daftar: kirimDaftar }, token: S.token || '' });
  if (saatTutup) {
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(window.KHOBAR_API, new Blob([body], { type: 'text/plain;charset=UTF-8' }))) {
        simpanAntreLog(arr.slice(kirimDaftar.length));
        return;
      }
    } catch (e) {}
    try {
      fetch(window.KHOBAR_API, { method: 'POST', body: body, keepalive: true, redirect: 'follow', cache: 'no-store' }).catch(function () {});
      simpanAntreLog(arr.slice(kirimDaftar.length));
    } catch (e) {}
    return;
  }
  LOG_SEDANG_KIRIM = true;
  fetch(window.KHOBAR_API, { method: 'POST', body: body, redirect: 'follow', cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (r) {
      if (r && r.ok) simpanAntreLog(bacaAntreLog().slice(kirimDaftar.length));
    }).catch(function () {}).then(function () { LOG_SEDANG_KIRIM = false; });
}

/* Log tidak lagi menumpang permintaan apa pun (17 Des): menulis log menahan antrean tulis. Dikirim hanya lewat kirimLogAntre. */
var LOG_TUMPANG = {};
kirimFetch = (function (asli) {
  return function (aksi, data, token, ulang) {
    var tempel = LOG_TUMPANG[aksi] ? bacaAntreLog().slice(0, 25) : [];
    if (!tempel.length) return asli(aksi, data, token, ulang);
    window.__khMinta = (window.__khMinta || 0) + 1;
    var ctl = window.AbortController ? new AbortController() : null, batas = BATAS_FETCH[aksi] || 60000;
    var tm = ctl ? setTimeout(function () { ctl.abort(); }, batas) : null;
    var selesai = function () { window.__khMinta--; if (tm) clearTimeout(tm); };
    return fetch(window.KHOBAR_API, { method: 'POST', body: JSON.stringify({ aksi: aksi, data: data || {}, token: token, _log: tempel }), redirect: 'follow', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw { pesan: 'Server menjawab dengan galat (HTTP ' + r.status + '). Coba lagi sebentar lagi.', jenis: 'ditolak' };
        return r.text().then(function (t) {
          try { return JSON.parse(t); } catch (e) { throw { pesan: 'Permintaan belum berhasil diproses. Mohon coba lagi sebentar lagi.', jenis: 'ditolak' }; }
        });
      })
      .then(function (r) {
        selesai();
        if (r && r._logOk) simpanAntreLog(bacaAntreLog().slice(tempel.length));
        return r;
      }, function (e) {
        selesai();
        if (ulang > 0 && !(e && e.pesan)) return asli(aksi, data, token, ulang - 1);
        var msg = e && e.pesan ? e.pesan : e && e.name === 'AbortError' ? 'Server tidak menjawab dalam ' + Math.round(batas / 1000) + ' detik. Coba lagi sebentar lagi.' : 'Tidak bisa terhubung ke server. Periksa sinyal internet lalu coba lagi.';
        var err = new Error(msg); err.jenis = e && e.jenis ? e.jenis : e && e.name === 'AbortError' ? 'waktu' : 'jaringan'; throw err;
      });
  };
})(kirimFetch);

/* Catat sibuk_coba_ulang, kirim_gagal, dan login secara otomatis lewat pembungkus kirim(). */
kirim = (function (asli) {
  return function (aksi, data, n) {
    n = n || 0;
    if (n > 0) catatLog('sibuk_coba_ulang', 'gagal', aksi + ' · percobaan ke-' + n, (data && data.unitId) || '');
    return asli(aksi, data, n).then(function (r) {
      if (aksi === 'login' && n === 0) {
        if (r && r.ok) catatLog('login', 'ok', '');
        else catatLog('login', 'gagal', (r && r.error) || 'Gagal masuk');
      }
      if (n === 0 && r && !r.ok && r.kode !== 'SESI' && r.kode !== 'ULASAN' && aksi !== 'login') {
        var lk = aksi === 'tesKirim' ? 'kirim_gagal' : aksi === 'audioAmbil' ? 'audio_gagal' : aksi === 'tesMulai' ? 'mulai_kuis' : aksi === 'materiBuka' ? 'buka_unit' : 'kirim_gagal';
        catatLog(lk, 'gagal', aksi + ': ' + (r.error || r.kode || 'gagal'), (data && data.unitId) || '');
      }
      return r;
    }, function (e) {
      if (n === 0) {
        var lk = aksi === 'login' ? 'login' : aksi === 'audioAmbil' ? 'audio_gagal' : 'kirim_gagal';
        catatLog(lk, 'gagal', aksi + ': ' + (e && e.message || 'jaringan'), (data && data.unitId) || '');
      }
      throw e;
    });
  };
})(kirim);

/* Tangkap galat JS tak tertangani dan Promise yang ditolak. */
window.addEventListener('error', function (e) {
  var msg = (e && e.message) ? e.message + (e.lineno ? ' (baris ' + e.lineno + ')' : '') : 'Galat skrip';
  catatLog('galat_js', 'gagal', msg);
});
window.addEventListener('unhandledrejection', function (e) {
  var r = e && e.reason;
  var msg = r && r.message ? r.message : String(r || 'Promise ditolak');
  catatLog('galat_promise', 'gagal', msg);
});
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'hidden') kirimLogAntre(true);
});
window.addEventListener('pagehide', function () { kirimLogAntre(true); });

/* Catat pembukaan aplikasi sekali per muat halaman. */
catatLog('buka_aplikasi', 'ok', '');
