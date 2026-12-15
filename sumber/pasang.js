
/* ================= Pasang aplikasi di layar utama HP (PWA) =================
   Permintaan Ustadz (15 Des 2026): satu tombol agar peserta bisa memasang aplikasi tanpa mengatur sendiri di menu Chrome.
   - Chrome/Edge/Samsung Internet Android & Chrome komputer: tombol memunculkan jendela "Instal" bawaan (beforeinstallprompt).
   - Peramban di dalam WhatsApp/Instagram/Facebook (Android): tombol membuka halaman ini di Chrome; pasang dari sana.
   - iPhone/iPad: Apple tidak mengizinkan tombol pasang otomatis → lembar langkah bergambar (Bagikan → Tambahkan ke Layar Utama).
   Tampil di: layar Masuk, Beranda peserta (bisa "Nanti saja", muncul lagi setelah 7 hari), Profil. Hilang bila sudah terpasang. */
var PASANG = { prompt: null };
addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PASANG.prompt = e; });
addEventListener('appinstalled', function () {
  PASANG.prompt = null; store.set('kho_terpasang', '1');
  $$('.kartu-pasang, .tombol-pasang').forEach(function (x) { x.remove(); });
  toast('Aplikasi KHOBAR terpasang. Buka dari layar utama HP Anda.', 'sukses');
});
function sudahTerpasang() {
  return !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone);
}
function jenisPeramban() {
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var dalamApp = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|TikTok|musical_ly|; wv\)/.test(ua);
  var iosBukanSafari = ios && /CriOS|FxiOS|EdgiOS/.test(ua);
  return { ios: ios, android: android, dalamApp: dalamApp, iosBukanSafari: iosBukanSafari, hp: ios || android };
}
function tautanApp() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
function pasangAplikasi() {
  if (sudahTerpasang()) return toast('Aplikasi sudah terpasang. Buka dari layar utama HP Anda.', 'sukses');
  if (PASANG.prompt) {
    var p = PASANG.prompt;
    p.prompt();
    return (p.userChoice || Promise.resolve({})).then(function (c) {
      if (c && c.outcome === 'accepted') { PASANG.prompt = null; store.set('kho_terpasang', '1'); }
    });
  }
  lembarCaraPasang();
}
var IK_BAGI = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
var IK_TAMBAH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" style="vertical-align:-4px"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
var IK_TITIK = '<b style="font-size:20px;line-height:0;vertical-align:-2px">⋮</b>';
function lembarCaraPasang() {
  var j = jenisPeramban(), url = tautanApp(), langkah, judul = 'Pasang aplikasi KHOBAR', atas = '', tombol = '';
  var daftar = function (arr) { return '<ol class="pasang-langkah">' + arr.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'; };
  if (j.android && j.dalamApp) {
    atas = '<p class="hint" style="margin:0 0 12px">Halaman ini sedang terbuka di dalam aplikasi lain (WhatsApp/Instagram), yang tidak bisa memasang aplikasi. Buka dulu di Chrome:</p>';
    tombol = '<a class="btn btn-utama btn-blok" href="intent://' + h(url.replace(/^https?:\/\//, '')) + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + h(encodeURIComponent(url)) + ';end">Buka di Chrome</a>';
    langkah = daftar(['Ketuk <b>Buka di Chrome</b> di atas.', 'Di Chrome, ketuk <b>Pasang aplikasi di HP</b> (ada di halaman Masuk dan di Profil), lalu <b>Instal</b>. Setelah itu Anda perlu masuk sekali lagi di aplikasi.']);
  } else if (j.ios && (j.dalamApp || j.iosBukanSafari)) {
    atas = '<p class="hint" style="margin:0 0 12px">Di iPhone, aplikasi hanya bisa dipasang dari <b>Safari</b>.</p>';
    tombol = '<button class="btn btn-utama btn-blok" data-salin-url>Salin tautan aplikasi</button>';
    langkah = daftar(['Ketuk <b>Salin tautan aplikasi</b> di atas.', 'Buka <b>Safari</b>, tempel tautan di kolom alamat, lalu buka.', 'Ikuti langkah iPhone: ketuk ' + IK_BAGI + ' <b>Bagikan</b> → <b>Tambahkan ke Layar Utama</b> ' + IK_TAMBAH + ' → <b>Tambah</b>.']);
  } else if (j.ios) {
    langkah = daftar(['Ketuk tombol ' + IK_BAGI + ' <b>Bagikan</b> di bilah bawah Safari (di iPad: kanan atas).',
      'Gulir ke bawah, pilih <b>Tambahkan ke Layar Utama</b> ' + IK_TAMBAH + '.', 'Ketuk <b>Tambah</b> di kanan atas. Ikon KHOBAR muncul di layar utama.']);
  } else if (j.android) {
    langkah = daftar(['Ketuk ' + IK_TITIK + ' (titik tiga) di kanan atas Chrome.', 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.', 'Ketuk <b>Instal</b>. Ikon KHOBAR muncul di layar utama HP.']);
  } else {
    langkah = daftar(['Buka halaman ini di Google Chrome atau Microsoft Edge.', 'Klik ikon pasang ' + IK_TAMBAH + ' di ujung kanan kolom alamat, lalu klik <b>Instal</b>.']);
  }
  lembar({ judul: judul, tanpaFokus: true, isi: '<div class="pasang-kepala"><img src="ikon-192.png" alt=""><div><b>KHOBAR Online</b><small>Dibuka langsung dari layar HP, tanpa mencari tautan.</small></div></div>' + atas + tombol + langkah +
      (j.ios && !j.dalamApp && !j.iosBukanSafari ? '<p class="hint" style="margin-top:4px">Apple belum mengizinkan tombol pasang otomatis di iPhone, jadi langkah ini dilakukan sekali secara manual.</p>' : ''),
    kaki: '<button class="btn btn-garis btn-blok" data-batal>Tutup</button>',
    pasang: function (l) { var s = l.$('[data-salin-url]'); if (s) s.onclick = function () { salin(url); }; } });
}
function htmlKartuPasang() {
  return '<div class="kartu kartu-pasang"><img src="ikon-192.png" alt=""><div class="kp-isi"><b>Pasang aplikasi KHOBAR</b><small>Buka kelas langsung dari layar HP, seperti aplikasi biasa.</small>' +
    '<div class="kp-tombol"><button class="btn btn-utama btn-kecil" data-pasang>Pasang</button><button class="btn btn-teks btn-kecil" data-nanti-pasang>Nanti saja</button></div></div></div>';
}
function bolehTawarPasang() {
  if (sudahTerpasang()) return false;
  var nanti = +store.get('kho_pasang_nanti') || 0;
  return Date.now() - nanti > 7 * 864e5;
}
/* Beranda peserta: kartu sesudah "Hari ini" (sebelum angka), atau sesudah sapaan bila belum ikut kelas */
VIEW.beranda = (function (asli) {
  return function (el) {
    asli(el);
    if (isAdmin() || !bolehTawarPasang() || !jenisPeramban().hp && !PASANG.prompt) return;
    var n = 0, tempel = function () {
      if (!document.body.contains(el) || $('.kartu-pasang', el)) return;
      var stat = $('.stat-grid', el), sapa = $('.sapa', el);
      if (!stat && !sapa) { if (n++ < 20) setTimeout(tempel, 250); return; }
      if (stat) stat.insertAdjacentHTML('beforebegin', htmlKartuPasang());
      else ($('.promo-buku', el) || sapa).insertAdjacentHTML('afterend', htmlKartuPasang());
      var k = $('.kartu-pasang', el);
      $('[data-pasang]', k).onclick = pasangAplikasi;
      $('[data-nanti-pasang]', k).onclick = function () { store.set('kho_pasang_nanti', String(Date.now())); k.remove(); };
    };
    tempel();
  };
})(VIEW.beranda);
/* Profil: baris tetap (selama belum terpasang) */
VIEW.saya = (function (asli) {
  return function (el) {
    asli(el);
    if (sudahTerpasang()) return;
    var k = $('#b-keluar2', el); if (!k) return;
    k.insertAdjacentHTML('beforebegin', '<button class="baris tombol-pasang" style="margin:12px 0"><span class="inisial kotak" style="background:var(--merek-muda);color:var(--merek)">' + IK_TAMBAH + '</span>' +
      '<span class="isi"><b>Pasang aplikasi di HP</b><small>Ikon KHOBAR di layar utama, dibuka seperti aplikasi biasa</small></span>' + ik('kanan', 'mini') + '</button>');
    $('.tombol-pasang', el).onclick = pasangAplikasi;
  };
})(VIEW.saya);
/* Layar Masuk: tombol kecil di bawah formulir */
layarMasuk = (function (asli) {
  return function () {
    asli();
    if (sudahTerpasang()) return;
    var n = 0, tempel = function () {
      var kaki = $('#app .masuk .kaki');
      if (!kaki) { if (n++ < 40) setTimeout(tempel, 250); return; }
      if ($('#app .tombol-pasang')) return;
      kaki.insertAdjacentHTML('beforebegin', '<button class="btn btn-garis btn-blok tombol-pasang" style="margin-top:12px">' + IK_TAMBAH + ' Pasang aplikasi di HP</button>');
      $('#app .tombol-pasang').onclick = pasangAplikasi;
    };
    tempel();
  };
})(layarMasuk);
(function () {
  var st = document.createElement('style');
  st.textContent = '.kartu-pasang{display:flex;gap:12px;align-items:flex-start;margin-bottom:12px}.kartu-pasang img{width:48px;height:48px;border-radius:12px;flex:none;box-shadow:0 2px 8px rgba(0,0,0,.12)}' +
    '.kp-isi{flex:1;min-width:0}.kp-isi b{display:block;font-size:14.5px}.kp-isi small{display:block;color:var(--ink-3,#6B7480);font-size:12.5px;margin-top:2px;line-height:1.45}.kp-tombol{display:flex;gap:6px;margin-top:10px;align-items:center}' +
    '.pasang-kepala{display:flex;gap:12px;align-items:center;margin-bottom:14px}.pasang-kepala img{width:52px;height:52px;border-radius:13px;box-shadow:0 2px 8px rgba(0,0,0,.12)}.pasang-kepala b{display:block}.pasang-kepala small{color:#6B7480;font-size:12.5px}' +
    '.pasang-langkah{counter-reset:pl;list-style:none;margin:14px 0 6px;padding:0}.pasang-langkah li{counter-increment:pl;position:relative;padding:8px 0 10px 40px;font-size:14px;line-height:1.55}' +
    '.pasang-langkah li::before{content:counter(pl);position:absolute;left:0;top:7px;width:28px;height:28px;border-radius:50%;background:var(--merek,#095249);color:#fff;font-weight:600;font-size:13px;display:grid;place-items:center}' +
    '.tombol-pasang svg{vertical-align:-5px}';
  document.head.appendChild(st);
})();
