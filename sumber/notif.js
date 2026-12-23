
/* ================= notifikasi HP: pengingat belajar (Web Push lewat Firebase Cloud Messaging) =================
   Permintaan Ustadz (15 Des 2026). Server: notifDaftar, notifHapus, adminNotifInfo, adminNotifKirim, pemicu pengingatOtomatis (Kode.gs ≥ 1.49.0).
   Tampilan pesan di HP diurus sw.js (push + notificationclick). Konfigurasi Firebase dan kunci VAPID aman berada di sini (bukan rahasia);
   kunci akun layanan (rahasia) hanya di Script Properties FCM_SA. */
var FIREBASE_CFG = { apiKey: 'AIzaSyA_2t_0kwPSvMIiYXtJm78IHcXdbaajL9c', authDomain: 'khobar-online.firebaseapp.com', projectId: 'khobar-online',
  storageBucket: 'khobar-online.firebasestorage.app', messagingSenderId: '61683050283', appId: '1:61683050283:web:ef7a05c8e4f5cf90be076e' };
var VAPID_KEY = 'BJljc3TDIoBa3Z85d0cRyoQiDNvdN7NXSV8ujK1kcfV-YQEBlkrVqQMt_sutD3T3Cm_prr7co1ixJohimFn_Pl0'; /* Web Push certificate (Firebase → Project settings → Cloud Messaging). Kosong = fitur disembunyikan. */
var FB_VERSI = '10.12.2';
IK.lonceng = IK.lonceng || '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>';
var NOTIF = { m: null };
function notifDidukung() { return !!(VAPID_KEY && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && location.protocol === 'https:'); }
function notifAktif() { return !!(store.get('kho_notif') && window.Notification && Notification.permission === 'granted'); }
function iosPerluPasang() { return !!(VAPID_KEY && typeof jenisPeramban === 'function' && jenisPeramban().ios && !sudahTerpasang()); }
function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat layanan notifikasi. Periksa sinyal lalu coba lagi.')); }; document.head.appendChild(s); }); }
function muatFirebase() {
  if (NOTIF.m) return Promise.resolve(NOTIF.m);
  var dasar = 'https://www.gstatic.com/firebasejs/' + FB_VERSI + '/';
  return muatSkrip(dasar + 'firebase-app-compat.js').then(function () { return muatSkrip(dasar + 'firebase-messaging-compat.js'); }).then(function () {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CFG);
    return (NOTIF.m = firebase.messaging());
  });
}
function perangkatSingkat() {
  var ua = navigator.userAgent || '', j = typeof jenisPeramban === 'function' ? jenisPeramban() : {};
  return (j.ios ? 'iPhone/iPad' : j.android ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Lainnya') + (typeof sudahTerpasang === 'function' && sudahTerpasang() ? ' · aplikasi' : ' · peramban');
}
function ambilToken() {
  return Promise.all([muatFirebase(), navigator.serviceWorker.ready]).then(function (x) { return x[0].getToken({ vapidKey: VAPID_KEY, serviceWorkerRegistration: x[1] }); });
}
function aktifkanNotif(btn) {
  if (iosPerluPasang()) return lembar({ judul: 'Pasang aplikasi dulu', tanpaFokus: true, isi: '<p style="color:var(--muted);line-height:1.6">Di iPhone, pengingat hanya bisa aktif bila KHOBAR sudah dipasang di layar utama. Pasang dulu, buka KHOBAR dari ikonnya, lalu aktifkan pengingat dari sana.</p>',
    kaki: '<button class="btn btn-garis" data-batal>Nanti</button><button class="btn btn-utama" data-pasang-dulu>Cara memasang</button>', pasang: function (l) { l.$('[data-pasang-dulu]').onclick = function () { l.tutup(true); pasangAplikasi(); }; } });
  if (!notifDidukung()) return toast('HP atau peramban ini belum mendukung notifikasi. Coba buka di Chrome.', 'galat');
  var jalan = function () {
    return Notification.requestPermission().then(function (izin) {
      if (izin !== 'granted') { var e = new Error(izin === 'denied' ? 'ditolak' : 'batal'); e.izin = izin; throw e; }
      return ambilToken();
    }).then(function (token) {
      if (!token) throw new Error('Belum bisa menyiapkan notifikasi. Coba lagi.');
      return call('notifDaftar', { token: token, perangkat: perangkatSingkat(), uji: true }).then(function () { store.set('kho_notif', token); store.set('kho_notif_cek', String(Date.now())); return token; });
    });
  };
  var p = btn ? proses(btn, jalan) : jalan();
  return p.then(function () {
    toast('Pengingat aktif. Sebuah notifikasi percobaan dikirim ke HP ini.', 'sukses');
    $$('.kartu-notif').forEach(function (x) { x.remove(); }); if (S.view === 'saya') render();
  }, function (e) {
    if (e && e.izin === 'denied') lembarIzinDitolak();
    else if (e && e.izin === 'default') toast('Izin notifikasi belum diberikan.', 'galat');
  });
}
function lembarIzinDitolak() {
  var j = typeof jenisPeramban === 'function' ? jenisPeramban() : {};
  lembar({ judul: 'Izin notifikasi ditolak', tanpaFokus: true, isi: '<p style="color:var(--muted);line-height:1.6">HP ini sedang menolak notifikasi dari KHOBAR. Untuk mengaktifkannya lagi:</p>' +
    '<ol class="pasang-langkah">' + (j.ios ? '<li>Buka <b>Pengaturan</b> iPhone → <b>Notifikasi</b>.</li><li>Pilih <b>KHOBAR</b>, nyalakan <b>Izinkan Notifikasi</b>.</li><li>Buka KHOBAR lagi, lalu ketuk Aktifkan pengingat.</li>' :
      '<li>Ketuk ikon gembok/pengaturan di samping alamat (atau tahan ikon aplikasi KHOBAR → <b>Info aplikasi</b>).</li><li>Pilih <b>Notifikasi</b> → <b>Izinkan</b>.</li><li>Kembali ke KHOBAR, lalu ketuk Aktifkan pengingat.</li>') + '</ol>',
    kaki: '<button class="btn btn-utama btn-blok" data-batal>Mengerti</button>' });
}
function matikanNotif(btn) {
  var token = store.get('kho_notif');
  return proses(btn, function () {
    return call('notifHapus', { token: token || '' }).then(function () { return muatFirebase().then(function (m) { return m.deleteToken(); }).catch(function () {}); });
  }).then(function () { store.del('kho_notif'); toast('Pengingat dimatikan untuk HP ini.', 'sukses'); render(); }, function () {});
}
/* token bisa berganti: periksa sekali sehari saat aplikasi dibuka */
function segarkanTokenNotif() {
  if (!S.token || !notifDidukung() || !notifAktif()) return;
  if (Date.now() - (+store.get('kho_notif_cek') || 0) < 864e5) return;
  store.set('kho_notif_cek', String(Date.now()));
  ambilToken().then(function (t) {
    if (t && t !== store.get('kho_notif')) return call('notifDaftar', { token: t, perangkat: perangkatSingkat() }).then(function () { store.set('kho_notif', t); });
  }).catch(function () {});
}
muatBoot = (function (asli) {
  return function () { var r = asli.apply(this, arguments); setTimeout(segarkanTokenNotif, 4000); return r; };
})(muatBoot);

/* ---------- Beranda: kartu ajakan (sebelum Menu kelas) ---------- */
function kartuPengingat() {
  if (!VAPID_KEY || notifAktif()) return '';
  if (!notifDidukung() && !iosPerluPasang()) return '';
  if (window.Notification && Notification.permission === 'denied') return '';
  if (Date.now() - (+store.get('kho_notif_nanti') || 0) < 7 * 864e5) return '';
  return '<div class="kartu kartu-notif"><span class="kn-ikon">' + ik('lonceng') + '</span><div class="kn-isi"><b>Aktifkan pengingat belajar</b><small>Kabar bab baru tiap pagi, dan pengingat bila bab hari ini belum selesai.</small>' +
    '<div class="kn-tombol"><button class="btn btn-utama btn-kecil" data-notif-on>Aktifkan</button><button class="btn btn-teks btn-kecil" data-notif-nanti>Nanti saja</button></div></div></div>';
}
function pasangKartuPengingat(el) {
  var k = $('.kartu-notif', el); if (!k) return;
  $('[data-notif-on]', k).onclick = function () { aktifkanNotif(this); };
  $('[data-notif-nanti]', k).onclick = function () { store.set('kho_notif_nanti', String(Date.now())); k.remove(); };
}
if (typeof gambarBerandaA === 'function') {
  gambarBerandaA = (function (asli) {
    return function (el, d) {
      asli(el, d);
      var menu = $('.menu-a', el), html = kartuPengingat();
      if (menu && html) { menu.insertAdjacentHTML('beforebegin', html); pasangKartuPengingat(el); }
    };
  })(gambarBerandaA);
}
/* ---------- Profil: sakelar ---------- */
VIEW.saya = (function (asli) {
  return function (el) {
    asli(el);
    if (!VAPID_KEY || (!notifDidukung() && !iosPerluPasang())) return;
    var k = $('#b-keluar2', el); if (!k) return;
    var on = notifAktif(), tolak = window.Notification && Notification.permission === 'denied';
    k.insertAdjacentHTML('beforebegin', '<button class="baris baris-notif" style="margin:12px 0"><span class="inisial kotak" style="background:var(--merek-muda);color:var(--merek)">' + ik('lonceng') + '</span>' +
      '<span class="isi"><b>Pengingat di HP</b><small>' + (on ? 'Aktif di HP ini · ketuk untuk mematikan' : tolak ? 'Izin notifikasi ditolak · ketuk untuk caranya' : 'Bab baru tiap pagi dan pengingat belajar') + '</small></span>' +
      '<span class="sakelar' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '"><i></i></span></button>');
    $('.baris-notif', el).onclick = function () {
      var b = this;
      if (tolak) return lembarIzinDitolak();
      if (!on) return aktifkanNotif(b);
      konfirmasi({ judul: 'Matikan pengingat?', pesan: 'HP ini tidak akan menerima kabar bab baru dan pengingat belajar.', ya: 'Matikan' }).then(function (y) { if (y) matikanNotif(b); });
    };
  };
})(VIEW.saya);

/* ---------- Admin: tab Alat → Notifikasi ke HP peserta ---------- */
if (typeof isiTindakLanjut === 'function') {
  isiTindakLanjut = (function (asli) {
    return function (box, a, d, segar, saring) {
      asli(box, a, d, segar, saring);
      if (!VAPID_KEY) return;
      var ref = $('[data-alat=progres]', box); if (!ref) return;
      ref.insertAdjacentHTML('afterend', barisAlat('notif', 'lonceng', '', 'Notifikasi ke HP peserta', 'Pengingat otomatis pagi & malam, dan pengumuman', 0));
      $('[data-alat=notif]', box).onclick = function () { lembarNotifAdmin(a); };
    };
  })(isiTindakLanjut);
}
function lembarNotifAdmin(a) {
  lembar({ judul: 'Notifikasi ke HP peserta', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:120px"><div><div class="spin"></div>Memuat…</div></div>',
    kaki: '<button class="btn btn-garis" data-uji-saya>Uji ke HP saya</button><button class="btn btn-utama" data-kirim>Kirim ke peserta</button>',
    pasang: function (l) {
      call('adminNotifInfo', { id: a.id }).then(function (x) {
        l.$('.lembar-isi').innerHTML =
          (!x.siap ? '<div class="peringatan" style="margin-bottom:12px">' + ik('awas') + '<span>Kunci Firebase (<b>FCM_SA</b>) belum diisi di Script Properties, jadi belum ada notifikasi yang terkirim.</span></div>' : '') +
          (x.pemicu === false ? '<div class="info" style="margin-bottom:12px">' + ik('infoi') + '<span>Pengingat otomatis belum terpasang. Di Google Sheet: menu <b>KHOBAR → Pasang pengingat otomatis</b>.</span></div>' : '') +
          '<div class="kartu" style="margin:0 0 14px;display:flex;align-items:center;gap:12px"><span class="adm-kotak">' + ik('lonceng') + '</span><span><b style="font-size:20px">' + x.aktif + '</b> <span class="hint" style="margin:0">dari ' + x.peserta + ' peserta ' + h(a.nama) + ' mengaktifkan pengingat</span></span></div>' +
          '<p class="hint" style="margin:0 2px 12px">Otomatis: sekitar pukul 08.00 (bab baru terbuka) dan 19.00 (satu pengingat terpenting: kelas dimulai besok, masa percobaan, batas 3 hari lagi, atau bab hari ini belum selesai).</p>' +
          '<form>' + fld('Judul pengumuman', 'judul', '', { ph: 'mis. Kajian tanya-jawab malam ini' }) + fld('Isi (singkat)', 'isi', '', { tipe: 'textarea', ph: 'Maksimal 240 huruf' }) + '</form>';
      }, function (e) { l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
      var kirimKe = function (b, uji) {
        var f = l.$('form'); if (!f) return;
        var v = nilaiForm(f); if (!v.judul) return toast('Isi judul pengumuman.', 'galat');
        var jalan = function () { proses(b, function () { return call('adminNotifKirim', { id: a.id, judul: v.judul, isi: v.isi, ujiSaya: uji }); }).then(function (r) {
          toast(uji ? 'Terkirim ke HP Anda' : 'Terkirim ke ' + r.peserta + ' peserta (' + r.terkirim + ' HP)' + (r.mati ? ', ' + r.mati + ' HP sudah tidak aktif' : ''), 'sukses'); if (!uji) l.tutup(true);
        }, function () {}); };
        if (uji) return jalan();
        konfirmasi({ judul: 'Kirim pengumuman?', pesan: 'Notifikasi “' + h(v.judul) + '” dikirim ke HP semua peserta ' + h(a.nama) + ' yang mengaktifkan pengingat.', ya: 'Kirim' }).then(function (y) { if (y) jalan(); });
      };
      l.$('[data-kirim]').onclick = function () { kirimKe(this, false); };
      l.$('[data-uji-saya]').onclick = function () { kirimKe(this, true); };
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.kartu-notif{display:flex;gap:12px;align-items:flex-start;margin-top:12px}.kn-ikon{width:44px;height:44px;border-radius:13px;background:var(--aksen-muda);color:var(--aksen-tua);display:grid;place-items:center;flex:none}' +
    '.kn-isi{flex:1;min-width:0}.kn-isi b{display:block;font-size:14.5px}.kn-isi small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px;line-height:1.45}.kn-tombol{display:flex;gap:6px;margin-top:10px;align-items:center}' +
    '.baris-notif .sakelar{pointer-events:none;flex:none}';
  document.head.appendChild(st);
})();
