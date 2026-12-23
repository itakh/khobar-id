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
function barisAngkatanBeranda(a, pakaiKelas) {
  var p = a.periode, skrg = kini(), ket, bar = '', bawah = '';
  if (a.fase === 'aktif' && p) {
    var n = Math.max(1, Math.round((p.normalMs - p.mulaiMs) / 864e5)), ke = Math.min(n, Math.floor((skrg - p.mulaiMs) / 864e5) + 1);
    ket = 'hari ke-' + ke + ' dari ' + n; bar = Math.round(ke * 100 / n);
  } else if (a.fase === 'toleransi' && p) ket = 'toleransi, ' + hariLagi(p.tolMs);
  else ket = a.masaDaftar !== 'lewat' && a.status === 'buka' ? (a.masaDaftar === 'belum' ? 'dibuka ' + tglPendek(a.daftarBuka) : a.daftarTutup ? 'pendaftaran s.d. ' + tglPendek(a.daftarTutup) : 'pendaftaran dibuka') : 'mulai ' + (p ? hariLagi(p.mulaiMs) : a.mulaiLabel);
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
    $$('[data-br-ak]', el).forEach(function (b) { b.onclick = function () { S.akId = b.dataset.brAk; S.tabAk = 'peserta'; S.filterPeserta = 'semua'; S.cariPeserta = ''; S.fa = { jk: '', kota: '', grup: '', pengalaman: '', wa: '', urut: 'nama', buka: false }; buka('angkatan'); }; });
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
    var daftar = function (filter, fa) { return function () {
      S.fa = Object.assign({ jk: '', kota: '', grup: '', pengalaman: '', wa: '', urut: 'nama', buka: false }, fa || {}); S.filterPeserta = filter; S.cariPeserta = '';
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
      tambah(7, n(function (p) { return p.waTidakAktif; }), 'nomor WA tidak aktif', awal(a) + 'hubungi lewat email', 'oranye', daftar('semua', { wa: 'tidak_aktif' }));
    }
    var belumGrup = dd ? dd.peserta.filter(function (p) { return !p.grupPada; }).length : a.fase === 'menunggu' ? Math.max(0, (a.jumlah || 0) - (a.diGrup || 0)) : 0;
    tambah(6, adaGrup ? belumGrup : 0, 'belum hadir di grup WA', awal(a) + 'email BCC atau kontak', 'oranye', daftar('semua', { grup: 'belum' }));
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
