/* ================= tampilan admin v3 "Meja Kerja" (disetujui Ustadz 23 Des 2026) =================
   Rencana: dokumen proyek "usulan-admin-v3-meja-kerja", kanvas https://claude.ai/artifact/4pXEJSuqmYuNiofwYJ3Sg7
   Tahap 2 (perbaikan cepat): saringan tanpa server, tabel laptop tidak terkurung, peringatan isian belum disimpan. */

/* Kotak pencarian tetap terfokus (posisi kursor sama) saat daftar digambar ulang. */
function fokusCari(id) {
  var a = document.activeElement;
  return a && a.id === id ? { nilai: a.value, awal: a.selectionStart, akhir: a.selectionEnd } : null;
}
/* Di iPhone tombol tidak mengambil fokus, jadi kotak pencarian dilepas dulu saat saringan dikosongkan. */
function lepasFokus() { var a = document.activeElement; if (a && a.blur) a.blur(); }
function fokusLagi(id, f) {
  var c = f && document.getElementById(id); if (!c) return;
  c.focus({ preventScroll: true }); try { c.setSelectionRange(f.awal, f.akhir); } catch (e) {}
}

/* ---------- isian yang belum disimpan (khusus admin) ----------
   Lembar: ditandai data-kotor begitu admin mengetik/memilih, hanya bila isian itu berada di dalam <form> dan lembarnya punya tombol simpan. Menutup lewat latar, X, Batal,
   Escape, atau tombol kembali HP ditanya dulu (lihat `tutup` di lembar()). Setelah berhasil disimpan, lembar ditutup dengan tutup(true) sehingga tidak ditanya.
   Halaman (Pengaturan): S.kotorHal; ditanya saat pindah menu/tab. */
function tanyaBuang(lanjut) {
  konfirmasi({ judul: 'Tutup tanpa menyimpan?', pesan: 'Isian yang baru Anda ubah belum disimpan dan akan hilang.', ya: 'Tutup saja', bahaya: true }).then(function (y) { if (y) lanjut(); });
}
function jagaIsian(lanjut) {
  if (!S.kotorHal) return lanjut();
  tanyaBuang(function () { S.kotorHal = false; lanjut(); });
}
(function () {
  function tandai(el) {
    if (!S.boot || !isAdmin() || !el || !el.closest) return;
    var w = el.closest('.latar');
    if (!el.closest('form')) return;
    if (w) { if (w.querySelector('.lembar-kaki .btn-utama:not([data-batal]),.lembar-isi form .btn-utama')) w.dataset.kotor = '1'; }
    else if (S.view === 'sertifikat' && el.closest('#konten')) S.kotorHal = true;
  }
  ['input', 'change'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var el = e.target;
      if (el.readOnly || el.type === 'search') return;
      tandai(el);
    }, true);
  });
  document.addEventListener('click', function (e) { if (e.isTrusted && e.target.closest) tandai(e.target.closest('[data-pilih] button')); }, true);
  call = (function (asli) {
    return function (aksi, data) {
      var p = asli(aksi, data);
      return aksi === 'adminPengaturanSimpan' ? p.then(function (r) { S.kotorHal = false; return r; }) : p;
    };
  })(call);
  buka = (function (asli) { return function (v) { jagaIsian(function () { asli(v); }); }; })(buka);
  render = (function (asli) { return function () { S.kotorHal = false; return asli.apply(this, arguments); }; })(render);
  rwUbah = (function (asli) {
    return function (st) {
      var n = st && st.s === RW.sesi ? +st.kh || 0 : 0;
      if (S.kotorHal && !tumpukan.length && n < RW.pos) {
        RW.pos = n;
        jagaIsian(function () { buka(RW.view.length > 1 ? RW.view[RW.view.length - 2] : 'beranda'); });
        setTimeout(rwPastikan, 0); return;
      }
      return asli(st);
    };
  })(rwUbah);
  window.addEventListener('beforeunload', function (e) { if (S.kotorHal || document.querySelector('.latar[data-kotor]')) { e.preventDefault(); e.returnValue = ''; } });
  var st = document.createElement('style');
  /* tabel peserta di laptop: ikut panjang halaman, bukan kotak 280 px */
  st.textContent = '.gulir-x.adm-tabel-p{max-height:none}';
  document.head.appendChild(st);
})();
