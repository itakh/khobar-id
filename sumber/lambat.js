
/* ================= saat server lambat ================= */
/* 1) Tombol yang sedang diproses menampilkan "Memproses…" (bukan hanya putaran) dan tetap terkunci sampai selesai.
   2) Bila tindakan peserta belum selesai setelah beberapa detik, muncul pesan tunggu di atas layar.
   3) Layar "Memuat…" yang lama diberi keterangan agar peserta tidak memuat ulang halaman. */
var LAMBAT = { tunggu: [], teks1: 6000, teks2: 25000, buang: 180000 };

function tandaiTunggu(p) {
  var x = { t: Date.now() };
  LAMBAT.tunggu.push(x);
  var lepas = function () { LAMBAT.tunggu = LAMBAT.tunggu.filter(function (y) { return y !== x; }); cekLambat(); };
  p.then(lepas, lepas);
  return p;
}

proses = (function (asli) {
  return function (btn, fn) {
    if (!btn || btn.disabled) return asli(btn, fn);
    var pakaiTeks = btn.classList.contains('btn') && !btn.classList.contains('btn-ikon') && !!btn.textContent.trim();
    var lebar = btn.offsetWidth;
    var p = asli(btn, fn);
    var t2 = null;
    if (pakaiTeks) {
      if (lebar) btn.style.minWidth = lebar + 'px';
      btn.innerHTML = '<span class="spin"></span><span class="teks-proses">Memproses…</span>';
      t2 = setTimeout(function () { var s = btn.disabled && btn.querySelector('.teks-proses'); if (s) s.textContent = 'Masih memproses…'; }, 10000);
    }
    var beres = function () { if (t2) clearTimeout(t2); if (pakaiTeks) btn.style.minWidth = ''; };
    p.then(beres, beres);
    return tandaiTunggu(p);
  };
})(proses);

/* Pengiriman otomatis saat waktu tes habis tidak lewat tombol, jadi ditandai di sini. */
kirimTes = (function (asli) {
  return function () { return tandaiTunggu(Promise.resolve().then(asli)); };
})(kirimTes);

function cekLambat() {
  var el = $('#lambat'); if (!el) return;
  var kini2 = Date.now();
  LAMBAT.tunggu = LAMBAT.tunggu.filter(function (x) { return kini2 - x.t < LAMBAT.buang; });
  var tertua = LAMBAT.tunggu.reduce(function (m, x) { return Math.min(m, x.t); }, kini2), umur = kini2 - tertua;
  var tampil = LAMBAT.tunggu.length > 0 && umur >= LAMBAT.teks1;
  el.classList.toggle('on', tampil);
  document.body.classList.toggle('lambat-on', tampil);
  if (tampil) {
    var t = umur >= LAMBAT.teks2 ? ['Masih diproses…', 'Terima kasih atas kesabarannya. Jangan tutup atau muat ulang halaman.']
      : [memangRamai() ? 'Server sedang ramai' : 'Permintaan sedang diproses', 'Mohon bersabar sebentar, tidak perlu diketuk ulang.'];
    var b = el.querySelector('b'), s = el.querySelector('small');
    if (b.textContent !== t[0]) { b.textContent = t[0]; s.textContent = t[1]; }
  }
  /* layar "Memuat…" yang lama */
  var m = $('#app > .memuat > div');
  if (m) {
    if (!m.dataset.sejak) m.dataset.sejak = kini2;
    else if (kini2 - (+m.dataset.sejak) >= LAMBAT.teks1 && !m.querySelector('.memuat-ket'))
      m.insertAdjacentHTML('beforeend', '<p class="memuat-ket">' + (memangRamai() ? 'Server sedang ramai. ' : 'Permintaan sedang diproses. ') + 'Mohon bersabar sebentar, jangan muat ulang halaman.</p>');
  }
}
setInterval(cekLambat, 1000);
