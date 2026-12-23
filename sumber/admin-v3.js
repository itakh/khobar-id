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

/* ================= tahap 3: Beranda lintas angkatan =================
   Susunan: tanggal → semua angkatan yang berjalan/dibuka → satu daftar "Perlu tindakan" (peserta, buku, testimoni, infak, daftar tunggu)
   → pesan grup ringkas → peserta online. Angkatan yang belum mulai memakai angka dari adminRingkas; rincian peserta (adminAngkatan)
   hanya diambil untuk angkatan yang berjalan atau kelas berbayar. Buku dan testimoni diambil bergantian sesudahnya agar server tidak dibebani sekaligus. */

/** Tampilkan salinan di HP dulu (bila ada), lalu data terbaru dari server bila berbeda. */
function ambilSegar(aksi, payload, pakai) {
  var k = kunciLokal(aksi, payload), lokal = ambilLokal(k), teks = lokal ? JSON.stringify(lokal) : '';
  if (lokal) pakai(lokal);
  return call(aksi, payload).then(function (d) { taruhLokal(k, d); if (JSON.stringify(d) !== teks) pakai(d); return d; });
}
/** Keterangan waktu angkatan: { ket: 'hari ke-17 dari 31', bar: persen | '' }. */
function ketAngkatan(a) {
  var p = a.periode, skrg = kini(), ket, bar = '';
  if (a.fase === 'aktif' && p) {
    var n = Math.max(1, Math.round((p.normalMs - p.mulaiMs) / 864e5)), ke = Math.min(n, Math.floor((skrg - p.mulaiMs) / 864e5) + 1);
    ket = 'hari ke-' + ke + ' dari ' + n; bar = Math.round(ke * 100 / n);
  } else if (a.fase === 'toleransi' && p) ket = 'toleransi, ' + hariLagi(p.tolMs);
  else ket = a.masaDaftar !== 'lewat' && a.status === 'buka' ? (a.masaDaftar === 'belum' ? 'dibuka ' + tglPendek(a.daftarBuka) : a.daftarTutup ? 'pendaftaran s.d. ' + tglPendek(a.daftarTutup) : 'pendaftaran dibuka') : 'mulai ' + (p ? hariLagi(p.mulaiMs) : a.mulaiLabel);
  return { ket: ket, bar: bar };
}
function barisAngkatanBeranda(a, pakaiKelas) {
  var k = ketAngkatan(a), ket = k.ket, bar = k.bar, bawah = '';
  if (a.fase === 'menunggu') {
    var q = a.info || {}, isi = function (label, x) { return '<span>' + label + ' <b>' + x.terisi + (x.kuota ? '/' + x.kuota : '') + '</b>' + (x.kuota && x.terisi >= x.kuota ? ' · penuh' : '') + '</span>'; };
    bawah = '<span class="br-sub">' + (q.dipisah ? isi('Ikhwan', q.jk.L) + isi('Akhawat', q.jk.P) : isi('Pendaftar', q)) + '</span>';
  } else {
    var lulus = (a.perStatus || {}).lulus || 0;
    bawah = '<span class="br-sub"><span>' + (a.jumlah || 0) + ' peserta' + (lulus ? ' · ' + lulus + ' lulus' : '') + '</span></span>';
  }
  return '<button class="br-ak" data-br-ak="' + h(a.id) + '"><span class="br-atas"><b>' + (pakaiKelas ? h(a.kelas) + ' · ' : '') + h(a.nama) + '</b><span>' + h(ket) + '</span></span>' +
    (bar ? '<span class="br-bar"><i style="width:' + bar + '%"></i></span>' : '') + bawah + '</button>';
}
function berandaAdmin(el) {
  var no = berandaAdmin.no = (berandaAdmin.no || 0) + 1; /* jawaban server untuk gambar yang lama diabaikan */
  muatSegar(el, 'adminRingkas', {}, function (d) {
    S.adminRingkas = d;
    no = berandaAdmin.no = berandaAdmin.no + 1; var giliran = no;
    var masih = function () { return berandaAdmin.no === giliran && document.body.contains(el) && S.view === 'beranda'; };
    var ulang = function () { VIEW.beranda(el); }, urut = { aktif: 0, toleransi: 1, menunggu: 2 };
    var jalan = d.angkatan.filter(function (a) { return a.status !== 'arsip' && a.fase in urut; }).sort(function (a, b) { return urut[a.fase] - urut[b.fase] || (a.mulai < b.mulai ? -1 : 1); });
    var banyakKelas = jalan.some(function (a) { return a.kelasId !== jalan[0].kelasId; });
    var hari = new Date(kini() + 7 * 3600e3), hj = tglHijri(hari.toISOString().slice(0, 10));
    el.innerHTML = '<p class="br-tgl">' + h(HARI[hari.getUTCDay()] + ', ' + hari.getUTCDate() + ' ' + BULAN[hari.getUTCMonth()] + ' ' + hari.getUTCFullYear()) + (hj ? ' · ' + h(hj) : '') + '</p>' +
      (jalan.length ? '<div class="kartu adm-grup">' + jalan.map(function (a) { return barisAngkatanBeranda(a, banyakKelas); }).join('') + '</div>'
        : '<div class="kartu"><b>Belum ada angkatan yang berjalan</b><p class="hint" style="margin:4px 0 12px">Buat atau buka angkatan di menu Angkatan.</p><button class="btn btn-garis btn-kecil" data-ke-ak>Buka menu Angkatan</button></div>') +
      '<div class="judul-bag"><h2>Perlu tindakan</h2></div><div id="tindak"></div><div id="pesan-hari"></div>' + barOnline();
    if ($('[data-ke-ak]', el)) $('[data-ke-ak]', el).onclick = function () { buka('daftarAk'); };
    $$('[data-br-ak]', el).forEach(function (b) { b.onclick = function () { S.akId = b.dataset.brAk; S.tabAk = 'peserta'; S.filterPeserta = 'semua'; S.cariPeserta = ''; S.fa = saringAwal(); buka('angkatan'); }; });
    isiOnline(el); muatPesanHari($('#pesan-hari', el));

    var berbayar = {}; (S.boot.kelas || []).forEach(function (k) { if (+k.biaya > 0) berbayar[k.id] = 1; });
    var rinci = jalan.filter(function (a) { return a.fase !== 'menunggu' || berbayar[a.kelasId]; }), data = {}, sisa = {}, gagal = {}, buku = null, ulasan = null;
    rinci.forEach(function (a) { sisa[a.id] = 1; });
    var gambar = function () { if (masih()) gambarTindakan($('#tindak', el), { d: d, jalan: jalan, data: data, menunggu: Object.keys(sisa).length, gagal: gagal, buku: buku, ulasan: ulasan, ulang: ulang }); };
    gambar();
    Promise.all(rinci.map(function (a) {
      return ambilSegar('adminAngkatan', { id: a.id }, function (dd) { data[a.id] = dd; delete sisa[a.id]; gambar(); }).then(function () {}, function (e) { delete sisa[a.id]; if (!data[a.id]) gagal[a.id] = e.message; gambar(); });
    })).then(function () { if (masih()) return ambilSegar('adminPesananBuku', {}, function (x) { buku = x; gambar(); }); }).catch(function () {})
      .then(function () { if (masih()) return ambilSegar('adminUlasan', {}, function (x) { ulasan = x; gambar(); }); }).catch(function () {});
  });
}
function gambarTindakan(box, o) {
  if (!box) return;
  var baris = [], banyak = o.jalan.length > 1, awal = function (a) { return banyak ? a.nama + ' · ' : ''; };
  var tambah = function (p, n, t, s, w, f) { if (n) baris.push({ p: p, n: n, t: t, s: s, w: w, f: f }); };
  o.jalan.forEach(function (a) {
    var dd = o.data[a.id], adaGrup = a.grupIkhwan || a.grupAkhawat;
    var daftar = function (filter) { return function () {
      S.fa = saringAwal(); S.filterPeserta = filter; S.cariPeserta = '';
      S.akId = a.id; S.tabAk = 'peserta'; buka('angkatan');
    }; };
    var sesudah = function () { hapusLokal(); o.ulang(); };
    if (o.gagal[a.id]) baris.push({ p: 0, n: '!', t: a.nama + ' belum bisa dimuat', s: 'Ketuk untuk mencoba lagi', w: 'merah', f: o.ulang });
    if (dd) {
      var ps = dd.peserta, n = function (f) { return ps.filter(f).length; }, jp = dd.angkatan.percobaan;
      tambah(1, jp && dd.angkatan.fase === 'aktif' && kini() < jp.batasMs + 9 * 864e5 ? calonPercobaan(dd).length : 0, 'belum mengerjakan tes harian', awal(a) + (jp && jp.lewat ? 'masa percobaan sudah berakhir' : 'masa percobaan s.d. ' + (jp || {}).batasLabel), jp && jp.lewat ? 'merah' : 'oranye', function () { lembarPercobaan(dd.angkatan, dd, sesudah); });
      tambah(2, (dd.dikeluarkan || []).filter(function (p) { return !p.keluarGrup; }).length, 'dikeluarkan, masih di grup WA', awal(a) + 'keluarkan dari grup lalu centang', 'merah', function () { lembarCeklisGrup(dd.angkatan, dd, sesudah); });
      tambah(3, n(function (p) { return p.bayar === 'menunggu'; }), 'pembayaran menunggu verifikasi', awal(a) + 'periksa bukti transfer', 'oranye', daftar('bayar'));
      tambah(5, n(function (p) { return p.tertinggal > BATAS_TERTINGGAL; }), 'peserta tertinggal > ' + BATAS_TERTINGGAL + ' bab', awal(a) + 'ingatkan lewat mention grup', 'oranye', daftar('tertinggal'));
      tambah(7, n(function (p) { return p.waTidakAktif; }), 'nomor WA tidak aktif', awal(a) + 'hubungi lewat email', 'oranye', daftar('wa'));
    }
    var belumGrup = dd ? dd.peserta.filter(function (p) { return !p.grupPada; }).length : a.fase === 'menunggu' ? Math.max(0, (a.jumlah || 0) - (a.diGrup || 0)) : 0;
    tambah(6, adaGrup ? belumGrup : 0, 'belum hadir di grup WA', awal(a) + 'email BCC atau kontak', 'oranye', daftar('grup'));
  });
  if (o.buku) {
    var hit = function (s) { return o.buku.pesanan.filter(function (x) { return x.status === s; }).length; };
    tambah(4, hit('baru'), 'pesanan buku baru', 'Isi ongkir, lalu kirim invoice', 'oranye', function () { S.gelBuku = 'semua'; S.tabBuku = 'baru'; buka('pesananBuku'); });
  }
  if (o.ulasan) {
    tambah(8, o.ulasan.ulasan.filter(function (x) { return x.baru; }).length, 'testimoni baru', 'Pilih yang tampil di landing', '', function () { S.tabTesti = 'baru'; buka('testimoni'); });
    tambah(9, o.ulasan.donasi.filter(function (x) { return kini() - x.waktu < 7 * 864e5; }).length, 'konfirmasi infak pekan ini', 'Cocokkan dengan mutasi rekening', '', function () { S.tabTesti = 'infak'; buka('testimoni'); });
  }
  tambah(10, o.d.antre, 'di daftar tunggu', 'Tempatkan ke angkatan', '', function () { lembarAntrean(o.ulang); });
  baris.sort(function (x, y) { return x.p - y.p; });
  var memuat = o.menunggu ? '<div class="br-muat"><span class="spin"></span>Memeriksa data peserta…</div>' : '';
  box.innerHTML = baris.length || memuat ? '<div class="kartu adm-grup">' + baris.map(function (b, i) {
    return '<button class="adm-baris br-kerja" data-tindak="' + i + '"><b class="br-n ' + b.w + '">' + b.n + '</b><span class="adm-baris-isi"><b>' + h(b.t) + '</b><small>' + h(b.s) + '</small></span>' + ik('kanan', 'mini') + '</button>';
  }).join('') + memuat + '</div>' : '<div class="kartu" style="display:flex;gap:10px;align-items:center">' + ik('centang') + '<span>Tidak ada yang perlu ditindaklanjuti. Alhamdulillah.</span></div>';
  $$('[data-tindak]', box).forEach(function (b) { b.onclick = function () { baris[+b.dataset.tindak].f(); }; });
}

/* ================= tahap 3: Cari dari mana saja =================
   Kaca pembesar di kepala halaman admin. Mencari akun peserta (nama, WA, email) dan pesanan buku (nomor, nama, WA) dari salinan di HP;
   data diperbarui dari server paling sering sekali per 2 menit. */
var CARI = { q: '', waktu: 0 };
function digitWa(x) { return String(x || '').replace(/\D/g, '').replace(/^(62|0)+/, ''); }
function hasilCari(q, akun, pesanan) {
  q = String(q || '').trim().toLowerCase();
  var kata = q.split(/\s+/).filter(Boolean), angka = /^[\d\s+\-.()]+$/.test(q) ? digitWa(q) : '';
  if (q.length < 2) return null;
  var cocok = function (nama, wa, lain) {
    if (angka) return angka.length >= 3 && digitWa(wa).indexOf(angka) >= 0 || lain.some(function (x) { return String(x || '').replace(/\D/g, '').indexOf(q.replace(/\D/g, '')) >= 0 && /\d/.test(q); });
    var t = String(nama || '').toLowerCase(); return kata.every(function (k) { return t.indexOf(k) >= 0; }) || lain.some(function (x) { return String(x || '').toLowerCase().indexOf(q) >= 0; });
  };
  var depan = function (x) { return String(x.nama || '').toLowerCase().indexOf(q) === 0 ? 0 : 1; };
  var urut = function (a, b) { return depan(a) - depan(b) || (a.nama < b.nama ? -1 : 1); };
  return { akun: (akun || []).filter(function (a) { return cocok(a.nama, a.wa, angka ? [] : [a.email]); }).sort(urut), pesanan: (pesanan || []).filter(function (x) { return cocok(x.nama, x.wa, [x.no]); }).sort(urut) };
}
function lembarCari() {
  var A = ambilLokal(kunciLokal('adminAkun', {})), B = ambilLokal(kunciLokal('adminPesananBuku', {})), MAKS = 20, tunggu = false, galat = '';
  lembar({ judul: 'Cari', lebar: true, isi: '<input class="input" type="search" id="cari-semua" placeholder="Nama, nomor WA, atau nomor pesanan" autocomplete="off" enterkeyhint="search" aria-label="Cari peserta atau pesanan buku"><div id="cari-hasil" aria-live="polite"></div>',
    kaki: '<button class="btn btn-garis btn-blok" data-batal>Tutup</button>',
    pasang: function (l) {
      var ci = l.$('#cari-semua'), box = l.$('#cari-hasil'); ci.value = CARI.q;
      var gambar = function () {
        if (!document.body.contains(box)) return;
        CARI.q = ci.value; var r = hasilCari(ci.value, A && A.akun, B && B.pesanan);
        var kepala = function (t, n) { return '<p class="adm-label">' + t + ' (' + n + ')</p>'; }, lebih = function (n) { return n > MAKS ? '<p class="hint" style="margin:8px 4px">' + (n - MAKS) + ' lagi. Ketik lebih lengkap untuk mempersempit.</p>' : ''; };
        var muat = tunggu ? '<div class="br-muat"><span class="spin"></span>' + (A ? 'Memperbarui data…' : 'Mengambil data…') + '</div>' : galat ? '<p class="hint" style="margin:12px 4px">Data terbaru belum bisa diambil: ' + h(galat) + '</p>' : '';
        box.innerHTML = (!r ? '<p class="hint" style="margin:12px 4px">Ketik minimal 2 huruf nama, atau 3 angka nomor WA.</p>' :
          (r.akun.length ? kepala('Peserta', r.akun.length) + '<div class="kartu adm-grup">' + r.akun.slice(0, MAKS).map(function (a, i) {
            var t = a.riwayat[a.riwayat.length - 1];
            return '<button class="adm-baris" data-ca="' + i + '"><span class="avatar ' + (a.jk === 'P' ? '' : 'm') + '">' + h(inisial(a.nama)) + '</span><span class="adm-baris-isi"><b>' + h(a.nama) + '</b><small>' + h(fWa(a.wa)) + (t ? ' · ' + h(t.angkatan) : '') + '</small></span>' + ik('kanan', 'mini') + '</button>';
          }).join('') + '</div>' + lebih(r.akun.length) : '') +
          (r.pesanan.length ? kepala('Pesanan buku', r.pesanan.length) + '<div class="kartu adm-grup">' + r.pesanan.slice(0, MAKS).map(function (x, i) {
            return '<button class="adm-baris" data-cb="' + i + '"><span class="adm-kotak">' + ik('tas') + '</span><span class="adm-baris-isi"><b>' + h(x.nama) + '</b><small>' + h(x.no) + ' · ' + h((LABEL_PESANAN[x.status] || [x.status])[0]) + '</small></span>' + ik('kanan', 'mini') + '</button>';
          }).join('') + '</div>' + lebih(r.pesanan.length) : '') +
          (!r.akun.length && !r.pesanan.length && !tunggu ? '<p class="hint" style="margin:12px 4px">Tidak ditemukan. Coba ejaan lain atau sebagian nomor WA.</p>' : '')) + muat;
        var ulang = function () { CARI.waktu = 0; ambil(); if (S.view !== 'sertifikat') render(); };
        $$('[data-ca]', box).forEach(function (b) { b.onclick = function () { lembarAkun(r.akun[+b.dataset.ca], A, ulang); }; });
        $$('[data-cb]', box).forEach(function (b) { b.onclick = function () { lembarPesanan(r.pesanan[+b.dataset.cb], B, ulang); }; });
      };
      var ambil = function () {
        if (A && B && Date.now() - CARI.waktu < 120000) return gambar();
        tunggu = true; galat = ''; gambar();
        ambilSegar('adminAkun', {}, function (x) { A = x; gambar(); }).then(function () { return ambilSegar('adminPesananBuku', {}, function (x) { B = x; gambar(); }); })
          .then(function () { CARI.waktu = Date.now(); }, function (e) { galat = e.message; }).then(function () { tunggu = false; gambar(); });
      };
      ci.oninput = gambar; ambil();
      setTimeout(function () { ci.focus(); ci.select(); }, 60);
    } });
}
render = (function (asli) {
  return function () {
    asli.apply(this, arguments);
    var h1 = S.boot && isAdmin() && $('.topbar h1'); if (!h1 || $('#b-cari-adm')) return;
    h1.insertAdjacentHTML('afterend', '<button class="btn-ikon" id="b-cari-adm" aria-label="Cari peserta atau pesanan buku">' + ik('cari') + '</button>');
    $('#b-cari-adm').onclick = lembarCari;
  };
})(render);
(function () {
  var st = document.createElement('style');
  st.textContent = '#b-cari-adm{width:44px;height:44px;flex:none;color:var(--ink);background:none;border:0;cursor:pointer}' +
    '.br-tgl{font-size:13px;color:var(--muted);margin:2px 2px 12px}' +
    '.br-ak{display:flex;flex-direction:column;gap:8px;width:100%;padding:14px 16px;background:none;border:0;text-align:left;font:inherit;color:var(--ink);cursor:pointer}.br-ak+.br-ak{border-top:1px solid #EEF1F5}.br-ak:hover{background:#FAFBFD}' +
    '.br-atas{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.br-atas b{font-size:14.5px;font-weight:600}.br-atas>span{font-size:13px;color:var(--muted);text-align:right}' +
    '.br-bar{display:block;height:6px;border-radius:6px;background:var(--merek-muda);overflow:hidden}.br-bar i{display:block;height:100%;border-radius:6px;background:var(--merek)}' +
    '.br-sub{display:flex;flex-wrap:wrap;gap:2px 16px;font-size:13px;color:var(--muted)}.br-sub b{font-weight:600;color:var(--ink)}' +
    '.br-kerja{min-height:62px}.br-n{min-width:34px;text-align:right;font-size:20px;font-weight:600;color:var(--merek);font-variant-numeric:tabular-nums}.br-n.oranye{color:#A34F00}.br-n.merah{color:var(--merah)}' +
    '.br-muat{display:flex;align-items:center;gap:10px;padding:14px 16px;font-size:13px;color:var(--muted)}.br-muat .spin{width:16px;height:16px;margin:0;flex:none;border-color:rgba(9,82,73,.15);border-top-color:var(--merek)}.br-kerja~.br-muat{border-top:1px solid #EEF1F5}' +
    '#pesan-hari{margin-top:14px}#pesan-hari:empty{display:none}#pesan-hari .kartu+.kartu{margin-top:10px}.pr-kepala{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:2px}.pr-kepala b{font-weight:600}' +
    '.pr-aksi{display:flex;gap:8px}.pr-aksi .btn-utama,.pr-aksi .btn:first-child{flex:1}.konten>#online-bar{margin:14px 0 4px}' +
    '#cari-hasil .adm-label:first-child{margin-top:16px}';
  document.head.appendChild(st);
})();

/* ================= tahap 4: halaman angkatan =================
   Judul = pengganti angkatan; tab Peserta · Progres · Peringkat · Alat; satu tombol saringan keadaan + panel saring;
   centang peserta → bilah bawah (Salin mention, Notifikasi HP, Email BCC, Unduh CSV). Sengaja tanpa tombol WA massal.
   Daftar menampilkan 40 baris dulu. S.pilihAk (pid → 1) tidak disimpan saat aplikasi dimuat ulang. */
var MAKS_BARIS = 40;
var SARING_AK = [['semua', 'Semua peserta'], ['bayar', 'Menunggu verifikasi'], ['tertinggal', 'Tertinggal > ' + BATAS_TERTINGGAL + ' bab'], ['grup', 'Belum hadir di grup'], ['ujian', 'Tinggal ujian'], ['lulus', 'Lulus'], ['belum', 'Belum lulus'], ['wa', 'WA tidak aktif']];
var URUT_AK = { nama: 'Nama (A–Z)', terbaru: 'Terbaru daftar', nilai_tinggi: 'Nilai tertinggi', nilai_rendah: 'Nilai terendah', tertinggal: 'Paling tertinggal' };
function saringAwal() { return { jk: '', kota: '', grup: '', pengalaman: '', urut: 'nama', buka: false }; }
function cocokKeadaan(p, f) {
  if (f === 'tertinggal') return p.tertinggal > BATAS_TERTINGGAL;
  if (f === 'bayar') return p.bayar === 'menunggu';
  if (f === 'grup') return !p.grupPada;
  if (f === 'wa') return !!p.waTidakAktif;
  if (f === 'ujian') return !!p.tinggalUjian;
  if (f === 'lulus') return p.status === 'lulus';
  if (f === 'belum') return ['tidak_lulus', 'tidak_selesai'].indexOf(p.status) >= 0;
  return true;
}
/** Sembunyikan baris sesudah MAKS_BARIS, dengan tombol "Tampilkan semua" di bawahnya. */
function batasiBaris(br) {
  if (br.length <= MAKS_BARIS + 5) return;
  br.forEach(function (b, i) { if (i >= MAKS_BARIS) b.style.display = 'none'; });
  var t = document.createElement('button'); t.className = 'btn btn-garis btn-blok'; t.style.marginTop = '10px'; t.textContent = 'Tampilkan semua (' + br.length + ')';
  t.onclick = function () { br.forEach(function (b) { b.style.display = ''; }); t.remove(); };
  br[0].parentNode.insertAdjacentElement('afterend', t);
}
function kepalaAngkatan(a, d) {
  var tab = S.tabAk || 'peserta', nT = hitungTindakAk(a, d);
  return '<div class="ak4-kepala"><button class="btn-ikon" id="b-kembali-ak" aria-label="Semua angkatan">' + ik('kiri') + '</button>' +
    '<button class="ak4-judul" id="b-ganti-ak" aria-label="Ganti angkatan, sekarang ' + h(a.nama) + '"><b>' + h(a.nama) + ik('bawah', 'mini') + '</b><small>' + h(a.kelas) + ' · ' + h(a.fase === 'selesai' ? 'sudah selesai' : a.fase === 'draf' ? 'belum dijadwalkan' : ketAngkatan(a).ket) + '</small></button>' +
    '<button class="btn-ikon" id="b-menu-ak" aria-label="Menu angkatan">' + ik('titik3') + '</button></div>' +
    '<div class="tab-seg ak-tab">' + TAB_AK.map(function (t) {
      var titik = t.id === 'tindak' && nT;
      return '<button data-tab-ak="' + t.id + '" class="' + (tab === t.id ? 'on' : '') + '"' + (titik ? ' aria-label="Alat, ' + nT + ' perlu perhatian"' : '') + '>' + t.t + (titik ? '<span class="ak-badge" aria-hidden="true"></span>' : '') + '</button>';
    }).join('') + '</div>';
}
function pasangKepalaAngkatan(el, a, d, o) {
  $('#b-kembali-ak', el).onclick = function () { buka('daftarAk'); };
  $$('[data-tab-ak]', el).forEach(function (b) { b.onclick = function () { S.tabAk = b.dataset.tabAk; o.saring(); }; });
  $('#b-ganti-ak', el).onclick = function () {
    var pakai = function (r) {
      var kelasSama = r.angkatan.every(function (x) { return x.kelasId === r.angkatan[0].kelasId; });
      pilihanBawah('Pilih angkatan', r.angkatan.filter(function (x) { return x.status !== 'arsip' || x.id === a.id; }).map(function (x) {
        return { id: x.id, t: (kelasSama ? '' : x.kelas + ' · ') + x.nama, sub: (x.jumlah || 0) + ' peserta · ' + (x.fase === 'selesai' ? 'sudah selesai' : ketAngkatan(x).ket) };
      }), a.id, function (id) { S.akId = id; S.pilihAk = {}; S.filterPeserta = 'semua'; S.cariPeserta = ''; S.fa = saringAwal(); VIEW.angkatan(el); window.scrollTo(0, 0); });
    };
    if (S.adminRingkas) return pakai(S.adminRingkas);
    proses(this, function () { return call('adminRingkas', {}); }).then(function (r) { S.adminRingkas = r; pakai(r); }, function () {});
  };
  $('#b-menu-ak', el).onclick = function () {
    var opsi = S.adminRingkas ? [{ id: 'ubah', t: 'Ubah angkatan', sub: 'Mulai ' + a.mulaiLabel + (a.tolLabel ? ' · toleransi s.d. ' + a.tolLabel : '') }] : [];
    if (d.peserta.some(function (p) { return p.status === 'lulus'; })) opsi.push({ id: 'sert', t: 'Sertifikat angkatan', sub: 'Cetak sertifikat peserta yang lulus' });
    if (d.peserta.length) opsi.push({ id: 'csv', t: 'Unduh rekap (' + (o.terfilter ? o.list.length + ' sesuai saringan' : d.peserta.length + ' peserta') + ')', sub: 'Format CSV untuk Excel / Google Sheet' });
    pilihanBawah(a.nama, opsi, '', function (id) {
      if (id === 'ubah') formAngkatan(S.adminRingkas.angkatan.filter(function (x) { return x.id === a.id; })[0] || a, S.adminRingkas, o.ulang);
      else if (id === 'sert') lembarPilihCetak(function () { return call('adminSertifikatAngkatan', { id: a.id }); }, 'Sertifikat ' + a.kelas + ' ' + a.nama);
      else if (id === 'csv') unduhRekap(a, o.terfilter ? o.list : d.peserta, o.terfilter);
    });
  };
  var box = $('#tab-ak-isi', el), tab = S.tabAk; if (!box) return;
  if (tab === 'progres') { box.innerHTML = '<div class="memuat" style="min-height:24vh"><div><div class="spin"></div>Menghitung progres…</div></div>'; isiProgresBab(box, a, d); }
  else if (tab === 'peringkat') isiPeringkatAdm(box, a, d, o.segar);
  else if (tab === 'tindak') isiTindakLanjut(box, a, d, o.segar, o.saring);
}
/** Keadaan singkat untuk satu baris daftar: [warna, teks]. */
function keadaanBaris(p) {
  var t = p.tertinggal || 0;
  return p.status === 'lulus' ? ['ok', 'Lulus'] : p.bayar === 'menunggu' ? ['wr', 'Menunggu verifikasi'] : p.bayar && p.bayar !== 'terverifikasi' ? ['wr', 'Belum bayar'] : t > BATAS_TERTINGGAL ? ['bh', 'Tertinggal ' + t] : t > 0 ? ['wr', 'Tertinggal ' + t] :
    ['tidak_lulus', 'tidak_selesai'].indexOf(p.status) >= 0 ? ['bh', LABEL_STATUS[p.status][0]] : p.babTerbuka ? ['ok', 'Sesuai jadwal'] : ['mut', (LABEL_STATUS[p.status] || [p.status])[0]];
}
VIEW.angkatan = function (el) {
  if (!S.akId) return buka('beranda');
  S.fa = S.fa || saringAwal(); S.filterPeserta = S.filterPeserta || 'semua'; S.pilihAk = S.pilihAk || {};
  if (S.pilihAk._ak !== S.akId) S.pilihAk = { _ak: S.akId };
  muatSegar(el, 'adminAngkatan', { id: S.akId }, function gambar(d) {
    /* Menyaring, mencari, mencentang, dan berpindah tab memakai data yang sudah ada di HP (tanpa meminta ke server lagi). */
    var saring = el._saring = function () { gambar(d); }, fokus = fokusCari('cari-peserta');
    if (fokus) S.cariPeserta = fokus.nilai;
    var a = d.angkatan, fa = S.fa, cari = S.cariPeserta || '', tab = S.tabAk || 'peserta', f = S.filterPeserta, semua = d.peserta;
    var adaGrup = !!(a.grupIkhwan || a.grupAkhawat), n = function (fn) { return semua.filter(fn).length; };
    var nP = n(function (p) { return p.jk === 'P'; }), nL = semua.length - nP, nGrup = n(function (p) { return p.grupPada; });
    a.kelasKode = (S.adminRingkas && (S.adminRingkas.kelas.filter(function (k) { return k.id === a.kelasId; })[0] || {}).kode) || a.kelasId;
    var ulang = function () { if (document.body.contains(el)) VIEW.angkatan(el); }, segar = function () { delete S.cache; hapusLokal(); ulang(); };

    var petaPeng = {};
    semua.forEach(function (p) { var x = normKota(p.pengalaman); if (x) petaPeng[x] = (petaPeng[x] || 0) + 1; });
    var listPeng = Object.keys(petaPeng).sort(function (x, y) { return petaPeng[y] - petaPeng[x] || (x < y ? -1 : 1); });
    var cocokLanjut = function (p) {
      if (fa.jk && (fa.jk === 'P') !== (p.jk === 'P')) return false;
      if (!cocokKota(p.kota, fa.kota)) return false;
      if (fa.grup && (fa.grup === 'ya') !== !!p.grupPada) return false;
      if (fa.pengalaman && normKota(p.pengalaman) !== fa.pengalaman) return false;
      return !cari || (p.nama + ' ' + p.wa + ' ' + fWa(p.wa) + ' ' + fWa(p.wa).replace(/ /g, '') + ' ' + p.kota).toLowerCase().indexOf(cari.trim().toLowerCase()) >= 0;
    };
    var hitung = function (x) { return n(function (p) { return cocokKeadaan(p, x) && cocokLanjut(p); }); };
    var urut = fa.urut === 'nama' && f === 'tertinggal' ? 'tertinggal' : fa.urut || 'nama', nama = function (x, y) { return x.nama.toLowerCase() < y.nama.toLowerCase() ? -1 : 1; };
    var list = semua.filter(function (p) { return cocokKeadaan(p, f) && cocokLanjut(p); }).sort(function (x, y) {
      return (urut === 'terbaru' ? (y.tanggalDaftar || 0) - (x.tanggalDaftar || 0) : urut === 'nilai_tinggi' ? (y.nilaiAkhir || 0) - (x.nilaiAkhir || 0) : urut === 'nilai_rendah' ? (x.nilaiAkhir || 0) - (y.nilaiAkhir || 0) : urut === 'tertinggal' ? (y.tertinggal || 0) - (x.tertinggal || 0) : 0) || nama(x, y);
    });
    var aktif = [];
    if (fa.jk) aktif.push(['jk', fa.jk === 'P' ? 'Akhawat' : 'Ikhwan']);
    if (fa.kota) aktif.push(['kota', labelKotaTerpilih(semua, fa.kota)]);
    if (fa.grup) aktif.push(['grup', fa.grup === 'ya' ? 'Sudah di grup' : 'Belum di grup']);
    if (fa.pengalaman) aktif.push(['pengalaman', fa.pengalaman]);
    if (fa.urut && fa.urut !== 'nama') aktif.push(['urut', 'Urut: ' + URUT_AK[fa.urut]]);
    var terfilter = f !== 'semua' || aktif.length > 0 || !!cari, o = { saring: saring, ulang: ulang, segar: segar, list: list, terfilter: terfilter };
    if (tab !== 'peserta') { el.innerHTML = kepalaAngkatan(a, d) + '<div id="tab-ak-isi"></div>'; return pasangKepalaAngkatan(el, a, d, o); }

    /* berapa baris yang tampil: kembali ke 40 setiap saringan berubah */
    var tanda = [a.id, f, cari, fa.jk, fa.kota, fa.grup, fa.pengalaman, urut].join('|');
    if (!S.tampilAk || S.tampilAk.k !== tanda) S.tampilAk = { k: tanda, n: MAKS_BARIS };
    var tampil = list.slice(0, S.tampilAk.n), sisa = list.length - tampil.length;
    /* yang sudah tidak ada di angkatan ini dilepas dari pilihan */
    var ada = {}; semua.forEach(function (p) { ada[p.pid] = p; });
    Object.keys(S.pilihAk).forEach(function (k) { if (k !== '_ak' && !ada[k]) delete S.pilihAk[k]; });

    var pilihan = function (id, opsi, nilai) { return '<select class="input" id="' + id + '">' + opsi.map(function (x) { return '<option value="' + h(x[0]) + '"' + (x[0] === nilai ? ' selected' : '') + '>' + h(x[1]) + '</option>'; }).join('') + '</select>'; };
    var isianP = function (label, isi) { return '<div class="fld"><label>' + label + '</label>' + isi + '</div>'; };
    var cek = function (p) { return '<button class="pl-cek" data-cek="' + p.pid + '" role="checkbox" aria-label="Pilih ' + h(p.nama) + '"><i>' + ik('centang', 'mini') + '</i></button>'; };
    var ketKecil = function (p) { return (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') + (p.waTidakAktif ? ' · <span style="color:var(--merah)">WA nonaktif</span>' : ''); };
    el.innerHTML = kepalaAngkatan(a, d) +
      '<div class="ak4-saring"><button class="ak4-pilih' + (f !== 'semua' ? ' on' : '') + '" id="b-keadaan"><span>' + h((SARING_AK.filter(function (x) { return x[0] === f; })[0] || SARING_AK[0])[1]) + ' (' + list.length + ')</span>' + ik('bawah', 'mini') + '</button>' +
        '<button class="ak4-kotak' + (fa.buka || aktif.length ? ' on' : '') + '" id="b-filter-ak" aria-label="Saring dan urutkan" aria-expanded="' + !!fa.buka + '">' + ik('saring') + (aktif.length ? '<span class="adm-hitung">' + aktif.length + '</span>' : '') + '</button></div>' +
      '<input class="input" id="cari-peserta" placeholder="Cari nama, WA, atau kota" aria-label="Cari peserta di angkatan ini" autocomplete="off" value="' + h(cari) + '">' +
      (fa.buka ? '<div class="adm-panel-filter" style="margin-top:10px"><div class="grid2">' +
        isianP('Gender', pilihan('fa-jk', [['', 'Semua (' + semua.length + ')'], ['L', 'Ikhwan (' + nL + ')'], ['P', 'Akhawat (' + nP + ')']], fa.jk)) +
        isianP('Kota', '<select class="input" id="fa-kota">' + opsiKotaHtml(semua, fa.kota) + '</select>') +
        (adaGrup ? isianP('Presensi grup', pilihan('fa-grup', [['', 'Semua'], ['ya', 'Sudah di grup (' + nGrup + ')'], ['belum', 'Belum di grup (' + (semua.length - nGrup) + ')']], fa.grup)) : '') +
        (listPeng.length ? isianP('Pengalaman belajar', pilihan('fa-pengalaman', [['', 'Semua']].concat(listPeng.map(function (x) { return [x, x + ' (' + petaPeng[x] + ')']; })), fa.pengalaman)) : '') +
        isianP('Urutkan', pilihan('fa-urut', Object.keys(URUT_AK).map(function (k) { return [k, URUT_AK[k]]; }), fa.urut)) + '</div></div>' : '') +
      (aktif.length ? '<div class="adm-chip-aktif" style="margin-top:10px">' + aktif.map(function (c) { return '<button class="chip" data-hapus-fa="' + c[0] + '">' + h(c[1]) + ik('x', 'mini') + '</button>'; }).join('') + '</div>' : '') +
      '<div class="judul-bag ak4-jumlah"><div><h2>' + (terfilter ? list.length + ' dari ' + semua.length + ' peserta' : semua.length + ' peserta') + '</h2><small>' +
        (terfilter ? (urut === 'nama' ? '' : h(URUT_AK[urut]) + ' dulu · ') + '<button class="btn-teks-kecil" id="fa-reset">Hapus saringan</button>' : nL + ' ikhwan · ' + nP + ' akhawat' + (adaGrup ? ' · ' + nGrup + ' hadir di grup' : '')) + '</small></div>' +
        (list.length ? '<button class="btn-teks-kecil" id="b-pilih-semua"></button>' : '') + '</div>' +
      (list.length ? '<div class="kartu adm-grup adm-daftar-p">' + tampil.map(function (p) {
        var k = keadaanBaris(p), pct = p.totalBab ? Math.round(p.babSelesai * 100 / p.totalBab) : 0;
        return '<div class="pl-baris" data-br="' + p.pid + '">' + cek(p) + '<button class="adm-baris" data-p="' + p.pid + '"><span class="adm-baris-isi"><b style="font-weight:600">' + h(p.nama) + '</b><small>' + ketKecil(p) + '</small></span>' +
          '<span class="adm-prog"><b>Bab ' + p.babSelesai + '/' + p.totalBab + '</b><span class="adm-bar"><i class="' + k[0] + '" style="width:' + pct + '%"></i></span><span class="adm-ket ' + k[0] + '"><i></i>' + h(k[1]) + '</span></span></button></div>';
      }).join('') + '</div><div class="gulir-x adm-tabel-p"><table class="tabel-mini"><thead><tr><th style="width:44px"><span class="adm-sr">Pilih</span></th><th>Nama</th><th>Bab</th><th>Tes</th><th>Nilai</th><th>Status</th></tr></thead><tbody>' + tampil.map(function (p) {
        return '<tr data-p="' + p.pid + '" data-br="' + p.pid + '" style="cursor:pointer"><td class="pl-sel">' + cek(p) + '</td><td style="min-width:120px;white-space:normal"><b>' + h(p.nama) + '</b><br><span class="hint">' + ketKecil(p) + '</span></td>' +
          '<td>' + p.babSelesai + '/' + p.totalBab + (p.tertinggal ? '<br><span style="color:var(--' + (p.tertinggal > BATAS_TERTINGGAL ? 'merah' : 'oranye') + ');font-size:12px">tertinggal ' + p.tertinggal + '</span>' : '') + '</td>' +
          '<td>' + p.tesSelesai + '/' + p.totalTes + '</td><td>' + fNilai(p.nilaiAkhir) + '</td><td>' + (p.bayar && p.bayar !== 'terverifikasi' ? chipBayar(p.bayar) : chipStatus(p.status)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (sisa ? '<button class="btn btn-garis btn-blok" id="b-lagi" style="margin-top:10px">Tampilkan ' + Math.min(MAKS_BARIS, sisa) + ' lagi (tersisa ' + sisa + ')</button>' : '') :
        kosongHtml('kartu', semua.length ? 'Tidak ada yang cocok' : 'Belum ada peserta', semua.length ? 'Ubah saringan atau kata pencarian.' : 'Peserta yang mendaftar akan tampil di sini.')) +
      '<div id="bilah-pilih4"></div>';

    pasangKepalaAngkatan(el, a, d, o);
    $('#b-keadaan', el).onclick = function () {
      pilihanBawah('Tampilkan', SARING_AK.filter(function (x) { return x[0] === 'semua' || x[0] === f || ((x[0] !== 'grup' || adaGrup) && hitung(x[0])); }).map(function (x) { return { id: x[0], t: x[1] + ' (' + hitung(x[0]) + ')' }; }), f, function (id) { S.filterPeserta = id; saring(); });
    };
    $('#b-filter-ak', el).onclick = function () { fa.buka = !fa.buka; saring(); };
    ['jk', 'kota', 'grup', 'pengalaman', 'urut'].forEach(function (k) { var x = $('#fa-' + k, el); if (x) x.onchange = function () { fa[k] = this.value; saring(); }; });
    $$('[data-hapus-fa]', el).forEach(function (b) { b.onclick = function () { var k = b.dataset.hapusFa; fa[k] = k === 'urut' ? 'nama' : ''; saring(); }; });
    if ($('#fa-reset', el)) $('#fa-reset', el).onclick = function () { S.filterPeserta = 'semua'; S.cariPeserta = ''; S.fa = Object.assign(saringAwal(), { buka: fa.buka }); lepasFokus(); saring(); };
    var tmr; $('#cari-peserta', el).oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { if (document.body.contains(el) && el._saring && $('#cari-peserta', el)) el._saring(); }, 350); };
    fokusLagi('cari-peserta', fokus);
    if ($('#b-lagi', el)) $('#b-lagi', el).onclick = function () { S.tampilAk.n += MAKS_BARIS; saring(); };
    var deret = list.map(function (p) { return p.pid; });
    $$('[data-p]', el).forEach(function (b) { b.onclick = function () { lembarPeserta(b.dataset.p, d, segar, deret); }; });

    /* ---------- centang ---------- */
    var terpilih = function () { return semua.filter(function (p) { return S.pilihAk[p.pid]; }).sort(nama); };
    var tandai = function () {
      $$('[data-br]', el).forEach(function (r) { var on = !!S.pilihAk[r.dataset.br]; r.classList.toggle('dipilih', on); $('[data-cek]', r).setAttribute('aria-checked', on); });
      var ps = terpilih(), bs = $('#b-pilih-semua', el), penuh = list.length && list.every(function (p) { return S.pilihAk[p.pid]; }), luar = ps.filter(function (p) { return deret.indexOf(p.pid) < 0; }).length;
      if (bs) { bs.textContent = penuh ? 'Kosongkan' : 'Pilih semua'; bs.onclick = function () { list.forEach(function (p) { if (penuh) delete S.pilihAk[p.pid]; else S.pilihAk[p.pid] = 1; }); tandai(); }; }
      gambarBilahPilih($('#bilah-pilih4', el), a, d, ps, luar, function () { S.pilihAk = { _ak: a.id }; tandai(); });
    };
    $$('[data-cek]', el).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var id = b.dataset.cek; if (S.pilihAk[id]) delete S.pilihAk[id]; else S.pilihAk[id] = 1; tandai(); }; });
    tandai();
  });
};
function gambarBilahPilih(box, a, d, ps, luar, kosongkan) {
  if (!ps.length) { box.innerHTML = ''; return; }
  box.innerHTML = '<div class="pl-ruang"></div><div class="pl-bilah" role="region" aria-label="Tindakan untuk peserta terpilih"><div class="pl-atas"><span aria-live="polite"><b>' + ps.length + ' peserta dipilih</b>' + (luar ? '<small>' + luar + ' di luar saringan sekarang</small>' : '') + '</span><button class="btn-teks-kecil" data-pl="batal">Batal pilih</button></div>' +
    '<button class="btn btn-utama" data-pl="mention">Salin mention untuk grup</button><div class="pl-tiga">' + (VAPID_KEY ? '<button class="btn btn-garis" data-pl="notif">Notifikasi HP</button>' : '') + '<button class="btn btn-garis" data-pl="email">Email BCC</button><button class="btn btn-garis" data-pl="csv">Unduh CSV</button></div></div>';
  var aksi = { batal: kosongkan, mention: function () { mentionTerpilih(a, ps); }, notif: function () { lembarNotifTerpilih(a, ps); }, email: function () { lembarEmailTerpilih(a, d, ps); }, csv: function () { unduhRekap(a, ps, true); } };
  $$('[data-pl]', box).forEach(function (b) { b.onclick = aksi[b.dataset.pl]; });
}
function salinTeks(t, pesan) {
  var ok = function () { toast(pesan, 'sukses'); }, lama = function () { salinLama(t); ok(); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(ok, lama); } catch (e) {}
  lama();
}
/** Grup ikhwan dan akhawat terpisah, jadi mention juga disalin per grup. */
function mentionTerpilih(a, ps) {
  var bagi = { L: ps.filter(function (p) { return p.jk !== 'P'; }), P: ps.filter(function (p) { return p.jk === 'P'; }) }, grup = { L: 'ikhwan', P: 'akhawat' };
  var belum = function (x) { return x.filter(function (p) { return !p.grupPada; }).length; };
  var jalan = function (j) { var x = bagi[j]; salinTeks(x.map(function (p) { return teksMention(a, p); }).join('\n'), x.length + ' mention disalin. Tempel di grup ' + grup[j] + '.'); };
  if (!bagi.L.length || !bagi.P.length) return jalan(bagi.L.length ? 'L' : 'P');
  pilihanBawah('Salin mention untuk grup', ['L', 'P'].map(function (j) { return { id: j, t: 'Grup ' + grup[j] + ' (' + bagi[j].length + ')', sub: belum(bagi[j]) ? belum(bagi[j]) + ' belum tercatat di grup' : 'Semua sudah tercatat di grup' }; }), '', jalan);
}
function lembarNotifTerpilih(a, ps) {
  var pids = ps.map(function (p) { return p.pid; });
  lembar({ judul: 'Notifikasi ke peserta terpilih', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:120px"><div><div class="spin"></div>Memeriksa HP peserta…</div></div>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-kirim disabled>Kirim</button>',
    pasang: function (l) {
      var bk = l.$('[data-kirim]'), aktif = 0;
      call('adminNotifPilih', { id: a.id, pids: pids, cek: true }).then(function (x) {
        aktif = x.aktif;
        l.$('.lembar-isi').innerHTML = (!x.siap ? '<div class="peringatan" style="margin-bottom:12px">' + ik('awas') + '<span>Kunci Firebase (<b>FCM_SA</b>) belum diisi di Script Properties, jadi notifikasi belum bisa terkirim.</span></div>' : '') +
          '<p style="margin:0 2px 14px"><b>' + x.aktif + ' dari ' + x.peserta + '</b> peserta terpilih mengaktifkan notifikasi.' + (x.aktif < x.peserta ? ' <span class="hint">Sisanya tidak akan menerima; gunakan mention atau email.</span>' : '') + '</p>' +
          (x.aktif ? '<form>' + fld('Judul', 'judul', '', { ph: 'mis. Yuk lanjutkan belajarnya' }) + fld('Isi (singkat)', 'isi', '', { tipe: 'textarea', ph: 'Maksimal 240 huruf' }) + '</form>' : '');
        bk.disabled = !x.siap || !x.aktif;
      }, function (e) {
        l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + (/tidak dikenal/i.test(e.message) ? 'Fitur ini perlu Kode.gs versi 1.58.0 atau lebih baru. Pasang dulu di Apps Script, lalu coba lagi. Belum ada notifikasi yang terkirim.' : h(e.message)) + '</span></div>';
      });
      bk.onclick = function () {
        var v = nilaiForm(l.$('form')); if (String(v.judul || '').length < 3) return toast('Isi judul notifikasi.', 'galat');
        konfirmasi({ judul: 'Kirim notifikasi?', pesan: '“' + h(v.judul) + '” dikirim ke HP ' + aktif + ' peserta. Notifikasi yang sudah terkirim tidak bisa ditarik.', ya: 'Kirim' }).then(function (y) {
          if (y) proses(bk, function () { return call('adminNotifPilih', { id: a.id, pids: pids, judul: v.judul, isi: v.isi }); }).then(function (r) {
            l.tutup(true); toast('Terkirim ke ' + r.terkirim + ' HP dari ' + r.peserta + ' peserta' + (r.gagal ? ', ' + r.gagal + ' gagal' : '') + (r.mati ? ', ' + r.mati + ' HP sudah tidak aktif' : ''), r.terkirim ? 'sukses' : 'galat');
          }, function () {});
        });
      };
    } });
}
function lembarEmailTerpilih(a, d, ps) {
  /* semuanya belum di grup: pakai email ajakan masuk grup yang sudah ada (tautan ikhwan/akhawat terpisah) */
  if ((a.grupIkhwan || a.grupAkhawat) && ps.every(function (p) { return !p.grupPada; }) && S.filterPeserta === 'grup') return lembarEmailBelum(a, { peserta: ps });
  var ada = ps.map(function (p) { return String(p.email || '').trim(); }).filter(function (x, i, r) { return x && r.indexOf(x) === i; }), tanpa = ps.filter(function (p) { return !String(p.email || '').trim(); }).length;
  var isi = "Assalamu'alaikum warahmatullah.\n\n" + (ps.every(function (p) { return p.tertinggal > 0; }) ? 'Beberapa bab ' + a.kelas + ' sudah terbuka tetapi belum Anda simak. Tidak apa-apa, masih bisa dikejar.' : '') + '\n\nBuka aplikasi: ' + urlApp() + '\n\nJazakumullahu khairan.\nAdmin KHOBAR';
  lembar({ judul: 'Email ke peserta terpilih', lebar: true, tanpaFokus: true,
    isi: '<p class="hint" style="margin:0 2px 12px">Alamat dimasukkan ke <b>BCC</b>, jadi peserta tidak saling melihat alamat email. Dikirim dari email Ustadz sendiri. <b>' + ada.length + '</b> alamat' + (tanpa ? ', ' + tanpa + ' peserta tanpa email' : '') + '.</p>' +
      (ada.length ? fld('Subjek', 'subjek', a.kelas + ' ' + a.nama) + fld('Isi email', 'teks', isi, { tipe: 'textarea' }) + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-garis btn-kecil" data-se="bcc">' + ik('salin', 'mini') + 'Salin alamat (BCC)</button><button class="btn btn-garis btn-kecil" data-se="isi">' + ik('salin', 'mini') + 'Salin isi email</button></div>' +
        '<p class="hint" id="em-panjang" style="margin:12px 2px 0" hidden>Daftarnya terlalu panjang untuk dibuka otomatis. Buat email baru, tempel alamat ke kolom BCC, lalu tempel subjek dan isinya.</p>' : ''),
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button>' + (ada.length ? '<a class="btn btn-utama" data-buka-email>Buka aplikasi email</a>' : ''),
    pasang: function (l) {
      if (!ada.length) return;
      var ta = l.$('[name=teks]'), su = l.$('[name=subjek]'), be = l.$('[data-buka-email]'); ta.style.minHeight = '190px';
      var segar = function () { var u = 'mailto:?bcc=' + encodeURIComponent(ada.join(',')) + '&subject=' + encodeURIComponent(su.value) + '&body=' + encodeURIComponent(ta.value), muat = u.length < 1900; be.href = u; be.style.display = muat ? '' : 'none'; l.$('#em-panjang').hidden = muat; };
      ta.oninput = su.oninput = segar; segar();
      l.$('[data-se=bcc]').onclick = function () { salinTeks(ada.join(', '), ada.length + ' alamat disalin. Tempel di kolom BCC.'); };
      l.$('[data-se=isi]').onclick = function () { salinTeks(ta.value, 'Isi email disalin'); };
    } });
}

/* ================= tahap 4: detail peserta =================
   Satu lembar penuh yang isinya diganti di tempat: tampil seketika dari data daftar, lalu dilengkapi adminPeserta (tes, terakhir belajar).
   deret = urutan pid hasil saringan, untuk panah sebelum/berikut. Reset tes ada di dalam lembar jawaban tes. */
function kalimatKeadaan(p, D) {
  var t = p.tertinggal || 0, bab = p.babTerakhir, akhir = D ? D.terakhir || D.units.reduce(function (m, u) { return u.percobaan.reduce(function (x, c) { return Math.max(x, c.waktu || 0); }, m); }, 0) : 0, sub = [], u;
  if (p.bayar && p.bayar !== 'terverifikasi') u = p.bayar === 'menunggu' ? 'Pembayaran menunggu verifikasi' : p.bayar === 'ditolak' ? 'Bukti transfer ditolak' : 'Belum mengirim bukti transfer';
  else if (p.status === 'lulus') u = 'Lulus dengan nilai ' + fNilai(p.nilaiAkhir);
  else if (['tidak_lulus', 'tidak_selesai', 'dipindah', 'batal'].indexOf(p.status) >= 0) u = LABEL_STATUS[p.status][0] + (p.totalBab ? ', sampai Bab ' + bab : '');
  else if (p.fase === 'menunggu' || !p.babTerbuka) u = p.grupPada ? 'Siap, menunggu kelas dimulai' : 'Menunggu kelas dimulai, belum hadir di grup';
  else if (t) u = bab ? (t > BATAS_TERTINGGAL ? 'Berhenti di Bab ' : 'Sampai Bab ') + bab + ', tertinggal ' + t + ' bab' : 'Belum mulai belajar, tertinggal ' + t + ' bab';
  else if (p.tinggalUjian) u = 'Tinggal ujian akhir';
  else if (p.totalTes && p.tesSelesai === p.totalTes) u = 'Semua tes selesai, nilai ' + fNilai(p.nilaiAkhir);
  else u = 'Sesuai jadwal, sampai Bab ' + bab;
  if (akhir) sub.push('Terakhir belajar ' + tglKecil(akhir)); else if (p.fase === 'menunggu' && p.mulaiLabel) sub.push('Mulai ' + p.mulaiLabel);
  if (p.tesBerikut) sub.push(p.tesBerikut + ' belum dikerjakan');
  return [u, sub.join(' · ')];
}
function isiDetailPeserta(p, D, semuaTes) {
  var k = kalimatKeadaan(p, D), saran = p.saran && (JENIS_WA.filter(function (x) { return x[0] === p.saran; })[0] || [])[1], verif = p.bayar === 'menunggu', lewatEmail = p.waTidakAktif && p.email;
  var angka = function (nilai, label, warna) { return '<div><b' + (warna ? ' style="color:' + warna + '"' : '') + '>' + nilai + '</b><span>' + label + '</span></div>'; };
  var baris = function (aksi, judul, sub) { return '<button class="adm-baris pd-baris" ' + aksi + '><span class="adm-baris-isi"><b>' + judul + '</b></span>' + (sub ? '<small>' + sub + '</small>' : '') + ik('kanan', 'mini') + '</button>'; };
  var tes = D ? D.units.filter(function (u) { return u.tipe !== 'materi' && u.percobaan.length; }) : [], waktu = function (u) { return Math.max.apply(null, u.percobaan.map(function (c) { return c.waktu || 0; })); };
  if (!semuaTes) tes = tes.map(function (u, i) { return [u, i]; }).sort(function (x, y) { return waktu(y[0]) - waktu(x[0]) || y[1] - x[1]; }).map(function (x) { return x[0]; });
  var nTes = tes.length, chip = (p.percobaanKe > 1 ? '<span class="chip">Percobaan ke-' + p.percobaanKe + '</span>' : '') + (p.fase === 'aktif' && !p.tesHarian ? '<span class="chip oranye">Belum tes harian (percobaan)</span>' : '') + (p.adaUlasan ? '<span class="chip aksen">' + ik('bintang', 'mini') + 'Testimoni</span>' : '');
  var surat = p.email ? h(p.waTidakAktif ? linkEmailWa(p) : 'mailto:' + encodeURIComponent(p.email) + '?body=' + encodeURIComponent('Assalamu\'alaikum ' + p.nama + ',\n\n')) : '';
  return '<div class="kartu pd-keadaan"><b>' + h(k[0]) + '</b>' + (k[1] ? '<p>' + h(k[1]) + '</p>' : '') + (chip ? '<div class="pd-chip">' + chip + '</div>' : '') +
      (p.waTidakAktif ? '<p style="color:var(--merah)">Nomor WA ditandai tidak aktif' + (p.email ? '; hubungi lewat email.' : '.') + '</p>' : '') +
      (lewatEmail ? '<a class="btn btn-utama" href="' + surat + '">Kirim email</a>' : '<button class="btn ' + (verif ? 'btn-garis' : 'btn-utama') + '" data-aksi="wa">' + (saran ? 'Kirim WA: ' + h(saran.charAt(0).toLowerCase() + saran.slice(1)) : 'Kirim WA') + '</button>') +
      '<div class="pd-lain">' + (lewatEmail ? '<button class="btn-teks-kecil" data-aksi="wa">Tetap kirim WA</button>' : surat ? '<a class="btn-teks-kecil" href="' + surat + '">Email</a>' : '') + (p.status === 'lulus' ? '<button class="btn-teks-kecil" data-aksi="sert">Sertifikat</button>' : '') + '</div></div>' +
    (p.bayar ? '<div class="kartu" style="margin-top:14px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>Pembayaran</b>' + chipBayar(p.bayar) + '</div>' +
      (p.bayarCatatan ? '<p class="hint" style="margin-top:6px">Catatan: ' + h(p.bayarCatatan) + '</p>' : '') + (p.bayar === 'belum' ? '<p class="hint" style="margin-top:6px">Peserta belum mengirim bukti transfer.</p>' : '<div id="bukti-box" style="margin-top:10px"><div class="spin"></div></div>') +
      (verif || p.bayar === 'ditolak' ? '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-utama btn-kecil" data-bayar="terima">Verifikasi</button><button class="btn btn-garis btn-kecil" data-bayar="tolak" style="color:var(--merah)">Tolak</button></div>' : '') + '</div>' : '') +
    '<div class="kartu pd-angka">' + angka(p.babSelesai + '/' + p.totalBab, 'bab') + angka(p.tesSelesai + '/' + p.totalTes, 'tes') + angka(fNilai(p.nilaiAkhir), 'nilai') + angka(p.grupPada ? 'Hadir' : 'Belum', 'di grup', p.grupPada ? '#15724C' : '#A34F00') + '</div>' +
    '<div class="kartu adm-grup" style="margin-top:14px"><div class="pd-kepala"><b>Nilai tes</b>' + (nTes > 2 ? '<button class="btn-teks-kecil" data-semua-tes>' + (semuaTes ? 'Ringkas' : 'Semua (' + nTes + ')') + '</button>' : '') + '</div>' +
      (!D ? '<div class="br-muat" id="pd-muat"><span class="spin"></span>Memuat nilai…</div>' : nTes ? (semuaTes ? tes : tes.slice(0, 2)).map(function (u) {
        return '<button class="adm-baris pd-baris" data-jawab="' + u.id + '"><span class="adm-baris-isi"><b>' + h(u.nama) + '</b>' + (u.percobaan.length > 1 ? '<small>' + u.percobaan.map(function (c) { return fNilai(c.nilai); }).join(' → ') + '</small>' : '') + '</span><b class="pd-nilai">' + (u.nilai === null ? '-' : fNilai(u.nilai)) + '</b>' + ik('kanan', 'mini') + '</button>';
      }).join('') : '<p class="hint" style="margin:0;padding:4px 16px 14px">Belum ada tes yang dikerjakan.</p>') + '</div>' +
    '<div class="kartu adm-grup" style="margin-top:14px"><details class="pd-data"><summary class="adm-baris pd-baris"><span class="adm-baris-isi"><b>Data &amp; kontak</b></span><small>' + h(fWa(p.wa)) + '</small>' + ik('kanan', 'mini') + '</summary><div>' +
        [['Nama di sertifikat', p.namaSertifikat], ['WhatsApp', fWa(p.wa) + (p.waTidakAktif ? ' (tidak aktif)' : '')]].concat(p.waGrup ? [['Nomor di grup', fWa(p.waGrup)]] : []).concat([['Email', p.email], ['Kota', p.kota], ['Pengalaman', p.pengalaman]]).map(function (r) { return '<div class="adm-dl"><span>' + r[0] + '</span><b>' + h(r[1] || '-') + '</b></div>'; }).join('') + '</div></details>' +
      baris('data-wa-tandai', p.waTidakAktif ? 'Lepas tanda WA tidak aktif' : 'Tandai WA tidak aktif', '') +
      baris('data-aksi="perpanjang"', 'Perpanjang batas waktu', p.batasKhusus ? 's.d. ' + h(tglPendek(p.batasKhusus)) : '') + baris('data-aksi="pindah"', 'Pindah angkatan', '') + baris('data-aksi="pw"', 'Atur ulang password', '') + '</div>' +
    '<button class="pd-batal" data-aksi="batal">Batalkan pendaftaran…</button>';
}
function lembarPeserta(pid, dash, segarkan, deret) {
  var berubah = false, giliran = 0, semuaTes = false, D = null, dataBuka = false;
  deret = deret || [];
  var dariDaftar = function () { return dash.peserta.filter(function (x) { return x.pid === pid; })[0]; };
  lembar({ judul: 'Peserta', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:30vh"><div><div class="spin"></div>Memuat peserta…</div></div>',
    saatTutup: function () { if (berubah && segarkan) segarkan(); },
    pasang: function (l) {
      var isi = l.$('.lembar-isi'), kepala = l.$('.lembar-kepala h3');
      l.el.classList.add('detail-penuh', 'pd'); l.el.dataset.tempat = 'peserta';
      if (deret.length > 1) kepala.insertAdjacentHTML('afterend', '<button class="btn-ikon" data-geser="-1" aria-label="Peserta sebelumnya">' + ik('naik') + '</button><button class="btn-ikon" data-geser="1" aria-label="Peserta berikutnya">' + ik('turun') + '</button>');
      l.$$('[data-geser]').forEach(function (b) { b.onclick = function () { var i = deret.indexOf(pid) + +b.dataset.geser; if (deret[i]) ke(deret[i]); }; });
      function ke(id) { pid = id; D = null; semuaTes = false; dataBuka = false; l.el.dataset.tempatId = pid; if (dariDaftar()) gambar(); isi.scrollTop = 0; muat(); }
      function muat() {
        var n = ++giliran, id = pid;
        call('adminPeserta', { pid: id }).then(function (d) {
          if (n !== giliran || !document.body.contains(l.el)) return;
          var x = dariDaftar(); if (x) Object.assign(x, d.baris);
          D = d; gambar();
        }, function (e) {
          if (n !== giliran || !document.body.contains(l.el)) return;
          var bx = l.$('#pd-muat') || isi; if (D) return toast(e.message, 'galat');
          bx.innerHTML = '<span>' + h(e.message) + '</span> <button class="btn-teks-kecil" data-lagi>Coba lagi</button>'; $('[data-lagi]', bx).onclick = function () { bx.innerHTML = '<span class="spin"></span>Memuat nilai…'; muat(); };
        });
      }
      /* sesudah tindakan: tetap di lembar ini, data diperbarui; daftar disegarkan saat lembar ditutup */
      function ulang(pesan) { berubah = true; toast(pesan, 'sukses'); muat(); }
      function keluar(pesan) { l.tutup(true); toast(pesan, 'sukses'); if (segarkan) segarkan(); }
      function gambar() {
        var p = D ? D.baris : dariDaftar(), d = D || {}, i = deret.indexOf(pid), g = isi.scrollTop;
        kepala.innerHTML = h(p.nama) + '<small>' + [p.jk === 'P' ? 'Akhawat' : 'Ikhwan', h(p.kota)].filter(Boolean).join(' · ') + (i >= 0 && deret.length > 1 ? ' · ' + (i + 1) + ' dari ' + deret.length : '') + '</small>';
        l.$$('[data-geser]').forEach(function (b) { b.disabled = !deret[i + +b.dataset.geser] || i < 0; });
        isi.innerHTML = isiDetailPeserta(p, D, semuaTes); isi.scrollTop = g;
        var dt = l.$('.pd-data'); dt.open = dataBuka; dt.ontoggle = function () { dataBuka = dt.open; };
        if (l.$('[data-semua-tes]')) l.$('[data-semua-tes]').onclick = function () { semuaTes = !semuaTes; gambar(); };
        l.$$('[data-jawab]').forEach(function (r) { r.onclick = function () { lembarJawabanPeserta(pid, r.dataset.jawab, p.nama, ulang); }; });
        if (D && l.$('#bukti-box')) call('adminBukti', { pid: pid }).then(function (r) {
          var bx = l.$('#bukti-box'); if (!bx) return;
          bx.innerHTML = r.data ? '<a href="#" id="bukti-besar"><img src="' + r.data + '" alt="Bukti transfer" style="max-width:100%;max-height:320px;border-radius:10px;border:1px solid var(--garis)"></a>' : '<span class="hint">Bukti tidak ditemukan.</span>';
          var bb = l.$('#bukti-besar'); if (bb) bb.onclick = function (e) { e.preventDefault(); var w = window.open(''); if (w) w.document.write('<img src="' + r.data + '" style="max-width:100%">'); };
        }, function (e) { var bx = l.$('#bukti-box'); if (bx) bx.innerHTML = '<span class="hint">' + h(e.message) + '</span>'; });
        l.$$('[data-bayar]').forEach(function (b) {
          b.onclick = function () {
            if (b.dataset.bayar === 'terima') return konfirmasi({ judul: 'Verifikasi pembayaran?', pesan: 'Pastikan dana sudah masuk ke rekening. Setelah diverifikasi, materi terbuka untuk ' + h(p.nama) + '.', ya: 'Verifikasi' }).then(function (y) {
              if (y) call('adminBayar', { pid: pid, terima: true }).then(function () { berubah = true; muat(); lembarKirimGrup(p, dash, function () {}); }, function (e) { toast(e.message, 'galat'); });
            });
            lembar({ judul: 'Tolak bukti transfer', isi: '<form>' + fld('Alasan (dibaca peserta)', 'catatan', '', { wajib: 1, ph: 'mis. nominal kurang, gambar tidak terbaca' }) + '</form>', kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-hapus" data-ok>Tolak</button>',
              pasang: function (l2) { l2.$('[data-ok]').onclick = function () { var x = nilaiForm(l2.$('form')); proses(this, function () { return call('adminBayar', { pid: pid, terima: false, catatan: x.catatan }); }).then(function () { l2.tutup(true); ulang('Bukti ditolak, peserta diminta mengirim ulang'); }, function () {}); }; } });
          };
        });
        l.$('[data-aksi=wa]').onclick = function () { var ak = Object.assign({}, dash.angkatan); ak.kelasKode = (S.adminRingkas && (S.adminRingkas.kelas.filter(function (k) { return k.id === ak.kelasId; })[0] || {}).kode) || ak.kelasId; lembarIngatkan(p, ak, dash.template, p.saran); };
        pasangTandaWa(l, p.akunId, p, function () { ulang(p.waTidakAktif ? 'Ditandai WA tidak aktif. Peserta melihat peringatan di Beranda aplikasinya.' : 'Tanda dilepas'); });
        if (l.$('[data-aksi=sert]')) l.$('[data-aksi=sert]').onclick = function () { cetakSertifikatSaya(pid, p.nama); };
        l.$('[data-aksi=pw]').onclick = function () { aturUlangPassword(p.akunId, p.nama); };
        l.$('[data-aksi=pindah]').onclick = function () {
          if (!dash.angkatanLain.length) return toast('Belum ada angkatan lain di kelas ini. Buat dulu angkatan baru.', 'galat');
          lembar({ judul: 'Pindahkan ' + p.nama, isi: '<form>' + fld('Ke angkatan', 'angkatanId', dash.angkatanLain[0].id, { pilihan: dash.angkatanLain.map(function (a) { return { v: a.id, t: a.nama + (a.mulai ? ' · mulai ' + fTgl(a.mulai) : '') }; }) }) +
            '<p class="hint">Pendaftaran di angkatan ini ditandai "dipindah". Di angkatan tujuan peserta mulai lagi dari Bab 1 (progres tidak ikut pindah), tanpa menambah hitungan percobaan.</p></form>',
            kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Pindahkan</button>',
            pasang: function (l2) { l2.$('[data-ok]').onclick = function () { var x = nilaiForm(l2.$('form')); proses(this, function () { return call('adminPindah', { pid: pid, angkatanId: x.angkatanId }); }).then(function () { l2.tutup(true); keluar('Peserta dipindahkan'); }, function () {}); }; } });
        };
        l.$('[data-aksi=perpanjang]').onclick = function () {
          lembar({ judul: 'Perpanjang batas waktu', isi: '<form>' + fld('Boleh mengerjakan sampai', 'tanggal', p.batasKhusus || '', { tipe: 'date', hint: 'Hanya berlaku untuk peserta ini, dan hanya bila tanggalnya sesudah akhir masa toleransi angkatan' + (d.periode || dash.angkatan.tolLabel ? ' (' + h(d.periode ? d.periode.tol : dash.angkatan.tolLabel) + ')' : '') + '. Kosongkan untuk menghapus perpanjangan.' }) + '</form>',
            kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
            pasang: function (l2) { l2.$('[data-ok]').onclick = function () { var x = nilaiForm(l2.$('form')); proses(this, function () { return call('adminPerpanjang', { pid: pid, tanggal: x.tanggal }); }).then(function () { l2.tutup(true); ulang('Batas waktu tersimpan'); }, function () {}); }; } });
        };
        l.$('[data-aksi=batal]').onclick = function () {
          konfirmasi({ judul: 'Batalkan pendaftaran?', pesan: h(p.nama) + ' dikeluarkan dari angkatan ini. Akun dan riwayatnya tetap ada, dan ia bisa mendaftar lagi nanti.', ya: 'Batalkan pendaftaran', bahaya: true }).then(function (y) {
            if (y) call('adminBatal', { pid: pid }).then(function () { keluar('Pendaftaran dibatalkan'); }, function (e) { toast(e.message, 'galat'); });
          });
        };
      }
      ke(pid);
    } });
}
(function () {
  IK.titik3 = '<circle cx="12" cy="5.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="18.5" r="1" fill="currentColor"/>';
  IK.bawah = IK.bawah || '<path d="m6 9 6 6 6-6"/>';
  var st = document.createElement('style');
  st.textContent = '.ak4-kepala{display:flex;align-items:center;gap:2px;margin:-4px -10px 10px}.ak4-kepala .btn-ikon{width:44px;height:44px;flex:none;color:var(--ink)}' +
    '.ak4-judul{flex:1;min-width:0;min-height:44px;background:none;border:0;padding:2px 4px;text-align:left;font:inherit;color:var(--ink);cursor:pointer}.ak4-judul b{display:flex;align-items:center;gap:6px;font-size:18px;font-weight:700;line-height:1.3}.ak4-judul small{display:block;font-size:12.5px;color:var(--muted);line-height:1.4}' +
    '.ak-tab button{font-size:13px}.ak4-saring{display:flex;gap:8px;margin-bottom:8px}.ak4-pilih{flex:1;min-width:0;height:46px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 14px;border:1.5px solid var(--garis);border-radius:12px;background:#fff;font:inherit;font-weight:600;color:var(--ink);cursor:pointer}.ak4-pilih span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ak4-pilih.on,.ak4-kotak.on{border-color:var(--merek);background:var(--merek-muda);color:var(--merek)}.ak4-kotak{position:relative;width:46px;height:46px;flex:none;border:1.5px solid var(--garis);border-radius:12px;background:#fff;color:var(--ink);display:grid;place-items:center;cursor:pointer}.ak4-kotak .adm-hitung{position:absolute;top:-6px;right:-6px}' +
    '.ak4-jumlah{margin-top:14px;align-items:center}.ak4-jumlah small{font-size:12.5px;color:var(--muted)}.ak4-jumlah .btn-teks-kecil{min-height:32px}' +
    '.pl-baris{display:flex;align-items:stretch}.pl-baris+.pl-baris{border-top:1px solid #EEF1F5}.pl-baris .adm-baris{flex:1;min-width:0;padding-left:0;border-top:0}.pl-cek{width:50px;min-height:44px;flex:none;background:none;border:0;display:grid;place-items:center;cursor:pointer}' +
    '.pl-cek i{width:22px;height:22px;border-radius:7px;border:1.6px solid #8A94A8;background:#fff;color:#fff;display:grid;place-items:center}.pl-cek i .i{width:14px;height:14px;opacity:0}.dipilih .pl-cek i{background:var(--merek);border-color:var(--merek)}.dipilih .pl-cek i .i{opacity:1}.pl-baris.dipilih,tr.dipilih td{background:#F3F9F7}.tabel-mini td.pl-sel{padding:0}' +
    '.pl-bilah{position:fixed;left:0;right:0;bottom:0;z-index:35;background:#fff;border-top:1px solid var(--garis);border-radius:18px 18px 0 0;box-shadow:0 -6px 20px rgba(30,42,68,.1);padding:12px 14px calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}.pl-ruang{height:140px}' +
    '.pl-atas{display:flex;justify-content:space-between;align-items:center;gap:12px}.pl-atas b{font-weight:600}.pl-atas small{display:block;font-size:12px;color:var(--muted)}.pl-tiga{display:flex;gap:8px}.pl-tiga .btn{flex:1;min-width:0;padding:0 6px;font-size:13px;white-space:nowrap}' +
    '@media(min-width:900px){.pl-ruang{display:none}.pl-bilah{position:sticky;bottom:16px;margin-top:16px;border:1px solid var(--garis);border-radius:16px;flex-direction:row;align-items:center;padding:12px 16px}.pl-atas{flex:1}.pl-tiga .btn{padding:0 14px}#bilah-pilih4{display:contents}}' +
    '.pd .lembar{background:var(--bg)}.pd .lembar-kepala{background:#fff;margin:0;padding:12px 8px 12px 20px;gap:0;border-bottom:1px solid var(--garis)}.pd .lembar-kepala h3{min-width:0}.pd .lembar-kepala h3 small{display:block;font-size:12.5px;font-weight:400;color:var(--muted)}.pd .lembar-kepala .btn-ikon{width:44px;height:44px;flex:none}.pd .lembar-kepala .btn-ikon:disabled{opacity:.3}.pd .lembar-isi{padding-top:16px}' +
    '.pd-keadaan{display:flex;flex-direction:column;gap:4px}.pd-keadaan>b{font-size:17px;font-weight:600;line-height:1.35}.pd-keadaan p{margin:0;font-size:13px;color:var(--muted)}.pd-keadaan .btn{margin-top:10px}.pd-chip{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.pd-lain{display:flex;gap:20px;justify-content:center}.pd-lain>*{min-height:36px;display:inline-flex;align-items:center}.pd-lain:empty{display:none}' +
    '.pd-angka{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:14px 6px;text-align:center;margin-top:14px}.pd-angka b{display:block;font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}.pd-angka span{font-size:12px;color:var(--muted)}' +
    '.pd-kepala{display:flex;justify-content:space-between;align-items:center;padding:12px 16px 6px}.pd-kepala b{font-weight:600}.pd-baris{min-height:50px;padding:8px 16px}.pd-baris>small{font-size:12.5px;color:var(--muted)}.pd-nilai{font-weight:600;font-variant-numeric:tabular-nums}.pd-kepala+.adm-baris{border-top:1px solid #EEF1F5}' +
    '.pd-data>summary{list-style:none}.pd-data>summary::-webkit-details-marker{display:none}.pd-data[open]>summary>.i{transform:rotate(90deg)}.pd-data>div{background:#FAFBFD;border-top:1px solid #EEF1F5}.pd-data+.adm-baris{border-top:1px solid #EEF1F5}' +
    '.pd-batal{display:block;width:100%;min-height:48px;margin-top:8px;background:none;border:0;font:inherit;font-weight:600;color:var(--merah);cursor:pointer}';
  document.head.appendChild(st);
})();
