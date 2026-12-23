
/* ================= tampilan admin baru · tahap 1 (usulan desain 6 Des 2026, docs/desain-admin) =================
   Menu admin: Beranda · Kelas · Peserta · Lainnya. Testimoni dan Pengaturan pindah ke dalam "Lainnya".
   Tahap berikut (lihat docs/desain-admin/README.md): menu Angkatan terpisah + Beranda "hari ini". */
IK.grup = IK.grup || '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.6-3 3-5 6-5s5.4 2 6 5"/><path d="M15.5 5.5a3.2 3.2 0 0 1 0 6.2M17.5 14.6c1.8.7 3 2.4 3.5 4.9"/>';
IK.luar = IK.luar || '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>';
IK.kanan = IK.kanan || '<path d="m9 6 6 6-6 6"/>';
var SUB_LAINNYA = { sertifikat: 'Pengaturan', testimoni: 'Testimoni & infak' };
menuSaya = (function (asli) {
  return function () {
    if (!isAdmin()) return asli();
    return [{ id: 'beranda', t: 'Angkatan', i: 'home', pendek: 'Beranda' }, { id: 'kelas', t: 'Kelas & Materi', i: 'buku', pendek: 'Kelas' },
      { id: 'peserta', t: 'Peserta & Alumni', i: 'grup', pendek: 'Peserta' }, { id: 'lainnya', t: 'Lainnya', i: 'lain' }];
  };
})(menuSaya);
render = (function (asli) {
  return function () {
    asli();
    if (!isAdmin() || !SUB_LAINNYA[S.view]) return;
    $$('[data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === 'lainnya'); });
    var h1 = $('.topbar h1'); if (h1) h1.textContent = SUB_LAINNYA[S.view];
  };
})(render);
/* Pengaturan & Testimoni dibuka dari Lainnya: diberi tombol kembali. */
['sertifikat', 'testimoni'].forEach(function (v) {
  var asli = VIEW[v];
  VIEW[v] = function (el) {
    if (!isAdmin() || el.id === 'isi-sub') return asli(el);
    el.innerHTML = '<button class="btn btn-teks btn-kecil" id="b-ke-lainnya" style="margin:-4px 0 6px -8px">' + ik('kiri', 'mini') + 'Lainnya</button><div id="isi-sub"></div>';
    $('#b-ke-lainnya', el).onclick = function () { buka('lainnya'); };
    asli($('#isi-sub', el));
  };
});
VIEW.lainnya = function (el) {
  var saya = S.boot.saya, url = (S.adminRingkas || {}).urlSheet;
  var baris = function (id, ikon, judul, sub, kanan) {
    return '<button class="adm-baris" data-ln="' + id + '"><span class="adm-kotak">' + ik(ikon) + '</span><span class="adm-baris-isi"><b>' + judul + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (kanan || ik('kanan', 'mini')) + '</button>';
  };
  el.innerHTML =
    '<button class="kartu adm-profil" data-ln="akun"><div class="avatar ' + (saya.jk === 'P' ? '' : 'm') + '" style="width:46px;height:46px">' + h(inisial(saya.nama)) + '</div>' +
      '<span class="adm-baris-isi"><b style="font-size:16px">' + h(saya.nama) + '</b><small>Admin · ' + h(fWa(saya.wa || '')) + '</small></span><span class="hint">Akun saya</span>' + ik('kanan', 'mini') + '</button>' +
    '<p class="adm-label">Umpan balik peserta</p><div class="kartu adm-grup">' + baris('testimoni', 'bintang', 'Testimoni &amp; infak', 'Pilih testimoni untuk landing, konfirmasi infak') + '</div>' +
    '<p class="adm-label">Pengaturan</p><div class="kartu adm-grup">' +
      baris('sert', 'piagam', 'Sertifikat', 'Lembaga, tanda tangan, stempel') +
      baris('bayar', 'kartu', 'Rekening, infak &amp; tautan', 'BSI, QRIS, DANA, Instagram, Saluran WA, Facebook, YouTube') +
      baris('wa', 'pesan', 'Template pesan WA', 'Pengingat, mention, pesan grup') + '</div>' +
    '<p class="adm-label">Pratinjau</p><div class="kartu adm-grup">' + baris('peserta', 'mata', 'Lihat sebagai peserta', 'Semua materi &amp; tes terbuka; nilainya tidak dihitung') + '</div>' +
    (url ? '<p class="adm-label">Data</p><div class="kartu adm-grup"><a class="adm-baris" href="' + h(url) + '" target="_blank" rel="noopener"><span class="adm-kotak">' + ik('tabel') + '</span><span class="adm-baris-isi"><b>Google Sheet data</b><small>Cadangan; semua pengaturan sudah bisa dari aplikasi</small></span>' + ik('luar', 'mini') + '</a></div>' : '') +
    '<div class="kartu adm-grup" style="margin-top:14px"><button class="adm-baris" data-ln="keluar"><span class="adm-kotak" style="background:var(--merah-muda);color:var(--merah)">' + ik('keluar') + '</span><span class="adm-baris-isi"><b style="color:var(--merah)">Keluar</b></span></button></div>' +
    '<p class="hint" style="text-align:center;margin-top:14px">' + h(S.boot.aplikasi) + ' · versi ' + h(S.boot.versi) + '</p>';
  $$('[data-ln]', el).forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.ln;
      if (id === 'keluar') return tanyaKeluar();
      if (id === 'testimoni') return buka('testimoni');
      if (id === 'peserta') return mulaiPratinjau(b);
      S.tabAtur = id; buka('sertifikat');
    };
  });
};
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-label{font-size:11px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin:16px 4px 6px}' +
    '.adm-grup{padding:0;overflow:hidden}.adm-baris{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:12px 16px;background:none;border:0;text-align:left;font-family:inherit;color:var(--ink);cursor:pointer}' +
    '.adm-baris+.adm-baris{border-top:1px solid #EEF1F5}.adm-baris>.i:last-child{color:var(--muted)}.adm-baris:hover{background:#FAFBFD}' +
    '.adm-kotak{width:36px;height:36px;border-radius:10px;background:#F1F4F8;display:grid;place-items:center;flex:none}' +
    '.adm-baris-isi{flex:1;min-width:0;display:flex;flex-direction:column}.adm-baris-isi b{font-weight:500;font-size:14px;line-height:1.35}.adm-baris-isi small{font-size:12px;color:var(--muted);line-height:1.4}' +
    '.adm-profil{display:flex;align-items:center;gap:14px;width:100%;text-align:left;font-family:inherit;color:var(--ink);cursor:pointer}';
  document.head.appendChild(st);
})();

/* ================= tahap 2a: menu Angkatan terpisah + Beranda "hari ini" ================= */
menuSaya = (function (asli) {
  return function () {
    var m = asli(); if (!isAdmin()) return m;
    m[0] = { id: 'beranda', t: 'Beranda', i: 'home' };
    m.splice(1, 0, { id: 'daftarAk', t: 'Angkatan', i: 'grafik' });
    return m;
  };
})(menuSaya);
buka = (function (asli) {
  return function (v) { if (isAdmin() && S.view === 'angkatan' && v === 'beranda') v = 'daftarAk'; asli(v); };
})(buka);
render = (function (asli) {
  return function () {
    asli();
    if (!isAdmin() || S.view !== 'angkatan') return;
    $$('[data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === 'daftarAk'); });
  };
})(render);
function kartuAngkatanAdm(a, d) {
  var penuh = penuhKuota(a.info), pct = persenKuota(a.info);
  var teksDaftar = teksStatusDaftar(a);
  var warnaTitik = a.fase !== 'selesai' && a.status === 'buka' ? 'hijau' : (penuh ? 'oranye' : '');
  return '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b style="font-size:15px">' + h(a.nama) + '</b><div class="hint">' + h(a.kelas) + '</div></div>' + (a.status === 'arsip' ? '<span class="chip">Diarsipkan</span>' : chipFase(a.fase)) + '</div>' +
    (a.periode && a.status !== 'arsip' && a.fase !== 'selesai' ? '<div style="margin-top:14px">' + garisWaktu(a.periode) + '</div>' : '<div class="hint" style="margin-top:6px">Mulai ' + h(a.mulaiLabel) + (a.normalLabel ? ' · normal s.d. ' + h(a.normalLabel) : '') + '</div>') +
    '<div class="adm-meta"><span><b style="color:var(--ink)">' + teksKuota(a.info) + '</b>' + (penuh ? ' · <span style="color:var(--oranye);font-weight:600">' + h(labelPenuh(a.info)) + '</span>' : '') + '</span>' +
    '<span><i class="titik ' + warnaTitik + '"></i>' + h(teksDaftar) + '</span>' +
    (a.jumlah && (a.grupIkhwan || a.grupAkhawat) && a.fase !== 'selesai' ? '<span>' + a.diGrup + '/' + a.jumlah + ' hadir di grup</span>' : '') + '</div>' +
    (pct !== null ? '<div class="adm-bar-kuota' + (penuh ? ' penuh' : '') + '"><i style="width:' + pct + '%"></i></div>' : '') +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px"><button class="btn btn-utama btn-kecil" data-dash="' + a.id + '">' + ik('grafik', 'mini') + 'Buka angkatan</button><button class="btn btn-garis btn-kecil" data-ubah-ak="' + a.id + '">' + ik('pensil', 'mini') + 'Ubah</button>' +
    '<button class="btn btn-garis btn-kecil btn-ikon-k" data-lain-ak="' + a.id + '" aria-label="Tindakan lain">' + ik('lain', 'mini') + '</button>' +
    (penuh && d.antre ? '<button class="btn-teks-kecil" style="margin-left:auto" data-lihat-antre>' + d.antre + ' di daftar tunggu ›</button>' : '') + '</div></div>';
}
function pasangKartuAngkatan(el, d, ulang) {
  $$('[data-dash]', el).forEach(function (b) { b.onclick = function () { S.akId = b.dataset.dash; buka('angkatan'); }; });
  $$('[data-ubah-ak]', el).forEach(function (b) { b.onclick = function () { formAngkatan(d.angkatan.filter(function (a) { return a.id === b.dataset.ubahAk; })[0], d, ulang); }; });
  $$('[data-lihat-antre]', el).forEach(function (b) { b.onclick = function () { lembarAntrean(ulang); }; });
  $$('[data-lain-ak]', el).forEach(function (b) {
    b.onclick = function () {
      var a = d.angkatan.filter(function (x) { return x.id === b.dataset.lainAk; })[0], n = +(a.jumlah || a.terisi || 0);
      var segar = function (pesan) { try { hapusLokal(); } catch (e) {} toast(pesan, 'sukses'); ulang(); };
      var opsi = a.status === 'arsip' ? [{ id: 'buka', t: 'Keluarkan dari arsip', sub: 'Tampil lagi di daftar angkatan (pendaftaran tetap ditutup)' }] :
        n ? [{ id: 'arsip', t: 'Arsipkan angkatan', sub: 'Sudah ada ' + n + ' pendaftar, jadi tidak bisa dihapus. Data tetap tersimpan.' }] :
          [{ id: 'hapus', t: 'Hapus angkatan', sub: 'Belum ada pendaftar' }];
      pilihanBawah(a.kelas + ' · ' + a.nama, opsi, '', function (id) {
        if (id === 'hapus') return konfirmasi({ judul: 'Hapus ' + h(a.nama) + '?', pesan: 'Angkatan ini belum punya pendaftar dan akan dihapus permanen.', ya: 'Hapus', bahaya: true }).then(function (y) {
          if (y) call('adminAngkatanHapus', { id: a.id }).then(function () { segar('Angkatan dihapus'); }, function (e) { toast(e.message, 'galat'); });
        });
        if (id === 'arsip') return konfirmasi({ judul: 'Arsipkan ' + h(a.nama) + '?', pesan: 'Angkatan disembunyikan dari daftar dan tidak menerima pendaftaran. Peserta, nilai, dan sertifikatnya tetap tersimpan.', ya: 'Arsipkan' }).then(function (y) {
          if (y) call('adminAngkatanArsip', { id: a.id, arsip: true }).then(function () { segar('Angkatan diarsipkan'); }, function (e) { toast(e.message, 'galat'); });
        });
        call('adminAngkatanArsip', { id: a.id, arsip: false }).then(function () { segar('Dikeluarkan dari arsip'); }, function (e) { toast(e.message, 'galat'); });
      });
    };
  });
}
VIEW.daftarAk = function (el) {
  muatSegar(el, 'adminRingkas', {}, function (d) {
    S.adminRingkas = d;
    var ulang = function () { VIEW.daftarAk(el); };
    var aktifAk = d.angkatan.filter(function (a) { return a.status !== 'arsip'; }), arsipAk = d.angkatan.filter(function (a) { return a.status === 'arsip'; });
    el.innerHTML = '<div class="judul-bag" style="margin-top:0"><h2>' + aktifAk.length + ' angkatan</h2><button class="btn btn-utama btn-kecil" id="b-ak-baru">' + ik('tambah', 'mini') + 'Angkatan baru</button></div>' +
      (aktifAk.length ? '<div class="daftar">' + aktifAk.map(function (a) { return kartuAngkatanAdm(a, d); }).join('') + '</div>' : kosongHtml('lapis', 'Belum ada angkatan', 'Buat angkatan pertama untuk membuka pendaftaran.')) +
      (arsipAk.length ? '<details class="adm-arsip"><summary class="adm-label">Arsip (' + arsipAk.length + ')</summary><div class="daftar">' + arsipAk.map(function (a) { return kartuAngkatanAdm(a, d); }).join('') + '</div></details>' : '') +
      '<div class="kartu adm-grup" style="margin-top:14px"><button class="adm-baris" id="b-antre"><span class="adm-kotak">' + ik('daftar') + '</span><span class="adm-baris-isi"><b>Daftar tunggu</b><small>Pendaftar yang menunggu angkatan berikutnya</small></span><b style="font-weight:600">' + d.antre + '</b>' + ik('kanan', 'mini') + '</button></div>';
    $('#b-ak-baru', el).onclick = function () { formAngkatan(null, d, ulang); };
    $('#b-antre', el).onclick = function () { lembarAntrean(ulang); };
    pasangKartuAngkatan(el, d, ulang);
  });
};
function akBeranda(d) {
  var jalan = d.angkatan.filter(function (a) { return a.fase !== 'selesai' && a.fase !== 'draf' && a.status !== 'arsip'; });
  var pilih = jalan.filter(function (a) { return a.id === S.akBeranda; })[0];
  if (!pilih) pilih = jalan.filter(function (a) { return a.fase === 'aktif' || a.fase === 'toleransi'; })[0] || jalan[0] || d.angkatan[0] || null;
  return { a: pilih, semua: jalan };
}
function berandaAdmin(el) {
  muatSegar(el, 'adminRingkas', {}, function (d) {
    S.adminRingkas = d;
    var ulang = function () { VIEW.beranda(el); }, pk = akBeranda(d), a = pk.a;
    var hariIni = new Date(kini() + 7 * 3600e3), iso = hariIni.toISOString().slice(0, 10);
    var tgl = HARI[hariIni.getUTCDay()] + ', ' + hariIni.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), hj = tglHijri(iso);
    var angka = function (label, nilai, sub, id, awas) {
      return '<' + (id ? 'button id="' + id + '"' : 'div') + ' class="adm-angka">' + '<small>' + label + '</small><b' + (awas ? ' style="color:#B85C00"' : '') + '>' + nilai + '</b><span>' + sub + '</span></' + (id ? 'button' : 'div') + '>';
    };
    var adaGrup = a && (a.grupIkhwan || a.grupAkhawat);
    el.innerHTML = '<div class="sapa"><small>' + h(tgl) + (hj ? ' · ' + h(hj) : '') + '</small><h2>' + sapaan() + ', ' + h(S.boot.saya.nama) + '</h2></div>' + barOnline() +
      (a ? '<div class="kartu"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0"><p class="adm-label" style="margin:0">' + (a.fase === 'menunggu' ? 'Angkatan berikutnya' : 'Angkatan berjalan') + '</p>' +
        '<b style="display:block;font-size:15.5px;margin-top:2px">' + h(a.kelas) + ' · ' + h(a.nama) + '</b></div>' + (pk.semua.length > 1 ? '<button class="btn btn-garis btn-kecil" id="b-ganti-ak">Ganti</button>' : chipFase(a.fase)) + '</div>' +
        (a.periode ? '<div style="margin-top:14px">' + garisWaktu(a.periode) + '</div>' : '<div class="hint" style="margin-top:6px">Mulai ' + h(a.mulaiLabel) + (a.normalLabel ? ' · normal s.d. ' + h(a.normalLabel) : '') + '</div>') +
        '<div style="margin-top:10px"><button class="btn-teks-kecil" data-dash="' + a.id + '">Buka angkatan ›</button></div></div>' +
        '<div class="judul-bag"><h2>Perlu tindakan</h2></div><div id="tindak"></div>' : '') +
      '<div id="pesan-hari"></div>' +
      (a ? '<div id="kabar-baru"></div>' +
        '<div class="kartu adm-angka-grid">' + angka('Peserta', a.jumlah || 0, teksKuota(a.info)) + angka('Hadir di grup', adaGrup ? (a.diGrup || 0) : '–', adaGrup && a.jumlah ? Math.round((a.diGrup || 0) * 100 / a.jumlah) + '% dari peserta' : 'tautan grup belum diisi') +
        angka('Daftar tunggu', d.antre, 'ketuk untuk melihat', 'r-antre') + angka('Akun peserta', d.akun, 'semua kelas') + '</div>' : kosongHtml('lapis', 'Belum ada angkatan', 'Buat angkatan di menu Angkatan.'));
    isiOnline(el);
    muatPesanHari($('#pesan-hari', el));
    if ($('#r-antre', el)) $('#r-antre', el).onclick = function () { lembarAntrean(ulang); };
    if ($('#b-ganti-ak', el)) $('#b-ganti-ak', el).onclick = function () {
      pilihanBawah('Tampilkan angkatan', pk.semua.map(function (x) { return { id: x.id, t: x.kelas + ' · ' + x.nama, sub: (FASE_AK[x.fase] || [x.fase])[0] }; }), a.id, function (id) { S.akBeranda = id; ulang(); });
    };
    pasangKartuAngkatan(el, d, ulang);
    if (a) muatSegar($('#tindak', el), 'adminAngkatan', { id: a.id }, function (dd) {
      var ps = dd.peserta, n = function (f) { return ps.filter(f).length; };
      var jp = dd.angkatan.percobaan, nCalon = jp && dd.angkatan.fase === 'aktif' && kini() < jp.batasMs + 9 * 864e5 ? calonPercobaan(dd).length : 0;
      var nCeklis = (dd.dikeluarkan || []).filter(function (p) { return !p.keluarGrup; }).length;
      var baris = [
        nCalon ? { id: 'percobaan', ik: 'jam', w: jp.lewat ? 'merah' : 'oranye', n: nCalon, t: ' peserta belum mengerjakan tes harian', s: jp.lewat ? 'Masa percobaan sudah berakhir · tinjau & keluarkan' : 'Masa percobaan berakhir ' + jp.batasLabel } : null,
        nCeklis ? { id: 'ceklis', ik: 'keluar', w: 'merah', n: nCeklis, t: ' peserta dikeluarkan', s: 'Belum dicentang keluar dari grup WA' } : null,
        { id: 'tertinggal', ik: 'jam', w: 'oranye', n: n(function (p) { return p.tertinggal > BATAS_TERTINGGAL; }), t: ' peserta tertinggal > ' + BATAS_TERTINGGAL + ' bab', s: 'Lihat daftarnya, lalu ingatkan lewat mention grup' },
        adaGrup ? { id: 'grup', ik: 'grup', w: 'oranye', n: n(function (p) { return !p.grupPada; }), t: ' belum hadir di grup WA', s: 'Email BCC, kontak .vcf, atau WA' } : null,
        { id: 'wa', ik: 'awas', w: 'merah', n: n(function (p) { return p.waTidakAktif; }), t: ' nomor WA tidak aktif', s: 'Hubungi lewat email' },
        { id: 'bayar', ik: 'kartu', w: 'oranye', n: n(function (p) { return p.bayar === 'menunggu'; }), t: ' pembayaran menunggu verifikasi', s: 'Periksa bukti transfer' },
        { id: 'lulus', ik: 'piala', w: '', n: n(function (p) { return p.status === 'lulus'; }), t: ' peserta lulus', s: 'Sertifikat siap diunduh' }
      ].filter(function (b) { return b && b.n; });
      var box = $('#tindak', el); if (!box) return;
      box.innerHTML = baris.length ? '<div class="kartu adm-grup">' + baris.map(function (b) {
        return '<button class="adm-baris" data-tindak="' + b.id + '"><span class="adm-kotak' + (b.w ? ' adm-' + b.w : '') + '">' + ik(b.ik) + '</span><span class="adm-baris-isi"><b>' + b.n + b.t + '</b><small>' + b.s + '</small></span>' + ik('kanan', 'mini') + '</button>';
      }).join('') + '</div>' : '<div class="kartu" style="display:flex;gap:10px;align-items:center">' + ik('centang') + '<span>Tidak ada yang perlu ditindaklanjuti. Alhamdulillah.</span></div>';
      $$('[data-tindak]', box).forEach(function (b) {
        b.onclick = function () {
          var id = b.dataset.tindak, sesudah = function () { delete S.cache; hapusLokal(); ulang(); };
          if (id === 'percobaan') return lembarPercobaan(dd.angkatan, dd, sesudah);
          if (id === 'ceklis') return lembarCeklisGrup(dd.angkatan, dd, sesudah);
          S.fa = { jk: '', kota: '', grup: id === 'grup' ? 'belum' : '', pengalaman: '', wa: id === 'wa' ? 'tidak_aktif' : '', urut: 'nama', buka: false };
          S.filterPeserta = id === 'tertinggal' || id === 'bayar' || id === 'lulus' ? id : 'semua'; S.cariPeserta = '';
          S.akId = a.id; S.tabAk = 'peserta'; buka('angkatan');
        };
      });
    });
    if (a) call('adminUlasan', {}).then(function (u) {
      var box = $('#kabar-baru', el); if (!box) return;
      var nB = u.ulasan.filter(function (x) { return x.baru; }).length, nD = u.donasi.filter(function (x) { return kini() - x.waktu < 7 * 864e5; }).length;
      if (!nB && !nD) return;
      box.innerHTML = '<div class="judul-bag"><h2>Kabar baru</h2></div><div class="kartu adm-grup">' +
        (nB ? '<button class="adm-baris" data-kabar="t"><span class="adm-kotak" style="background:var(--aksen-muda);color:var(--aksen-tua)">' + ik('bintang') + '</span><span class="adm-baris-isi"><b>' + nB + ' testimoni baru</b><small>Pilih yang tampil di landing page</small></span>' + ik('kanan', 'mini') + '</button>' : '') +
        (nD ? '<button class="adm-baris" data-kabar="i"><span class="adm-kotak">' + ik('kartu') + '</span><span class="adm-baris-isi"><b>' + nD + ' konfirmasi infak pekan ini</b><small>Cocokkan dengan mutasi rekening</small></span>' + ik('kanan', 'mini') + '</button>' : '') + '</div>';
      $$('[data-kabar]', box).forEach(function (b) { b.onclick = function () { S.tabTesti = b.dataset.kabar === 'i' ? 'infak' : 'baru'; buka('testimoni'); }; });
    }, function () {});
  });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-angka-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));padding:0;overflow:hidden;margin-top:12px}' +
    '.adm-angka{display:flex;flex-direction:column;gap:1px;padding:14px 14px 14px 16px;background:none;border:0;text-align:left;font-family:inherit;color:var(--ink)}' +
    '.adm-angka:nth-child(odd){border-right:1px solid #EEF1F5}.adm-angka:nth-child(-n+2){border-bottom:1px solid #EEF1F5}button.adm-angka{cursor:pointer}' +
    '.adm-angka small{font-size:12px;color:var(--muted)}.adm-angka b{font-size:22px;font-weight:600;line-height:1.2;font-variant-numeric:tabular-nums}.adm-angka span{font-size:11.5px;color:var(--muted)}' +
    '.adm-oranye{background:var(--oranye-muda);color:#B85C00}.adm-merah{background:var(--merah-muda);color:var(--merah)}#tindak .memuat{min-height:80px}' +
    '@media(min-width:900px){.adm-angka-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.adm-angka{border-bottom:0!important;border-right:1px solid #EEF1F5}.adm-angka:last-child{border-right:0}}';
  document.head.appendChild(st);
})();

/* ================= tahap 2b: Dashboard angkatan rapi + daftar peserta ringkas di HP ================= */
function daftarRingkasPeserta(list) {
  return '<div class="kartu adm-grup adm-daftar-p">' + list.map(function (p) {
    var t = p.tertinggal || 0;
    var k = p.status === 'lulus' ? ['ok', 'Lulus'] : p.bayar === 'menunggu' ? ['wr', 'Menunggu verifikasi'] : t > BATAS_TERTINGGAL ? ['bh', 'Tertinggal ' + t] : t > 0 ? ['wr', 'Tertinggal ' + t] :
      p.babTerbuka ? ['ok', 'Sesuai jadwal'] : ['mut', (LABEL_STATUS[p.status] || [p.status])[0]];
    var pct = p.totalBab ? Math.round(p.babSelesai * 100 / p.totalBab) : 0;
    return '<button class="adm-baris" data-p="' + p.pid + '"><span class="avatar ' + (p.jk === 'P' ? '' : 'm') + '">' + h(inisial(p.nama)) + '</span>' +
      '<span class="adm-baris-isi"><b style="font-weight:600">' + h(p.nama) + '</b><small>' + (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') +
      (p.waTidakAktif ? ' · <span style="color:var(--merah)">WA nonaktif</span>' : '') + '</small></span>' +
      '<span class="adm-prog"><b>Bab ' + p.babSelesai + '/' + p.totalBab + '</b><span class="adm-bar"><i class="' + k[0] + '" style="width:' + pct + '%"></i></span><span class="adm-ket ' + k[0] + '"><i></i>' + h(k[1]) + '</span></span></button>';
  }).join('') + '</div>';
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-pil-aksi{display:flex;gap:8px;overflow-x:auto;margin:12px 0;padding-bottom:2px;-webkit-overflow-scrolling:touch}' +
    '.adm-pil-aksi button{flex:none;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--garis);background:#fff;font:inherit;font-size:13px;font-weight:500;color:var(--ink);cursor:pointer}' +
    '.adm-pil-aksi .angka{font-size:11.5px;font-weight:600;background:var(--merek-muda);color:var(--merek);border-radius:999px;padding:0 7px;line-height:18px}' +
    '@media(min-width:700px){.adm-pil-aksi{flex-wrap:wrap;overflow:visible}}' +
    '.adm-daftar-p{display:none}.adm-daftar-p .adm-baris{min-height:64px}' +
    '.adm-prog{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none;width:96px}.adm-prog b{font-size:12.5px;font-weight:600;font-variant-numeric:tabular-nums}' +
    '.adm-bar{width:64px;height:4px;border-radius:4px;background:#EDF0F4;overflow:hidden}.adm-bar i{display:block;height:100%;background:var(--merek)}.adm-bar i.wr{background:var(--oranye)}.adm-bar i.bh{background:var(--merah)}' +
    '.adm-ket{font-size:11.5px;font-weight:500;display:flex;align-items:center;gap:5px;white-space:nowrap}.adm-ket i{width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.85}' +
    '.adm-ket.ok{color:#2F7A55}.adm-ket.wr{color:#B85C00}.adm-ket.bh{color:#C2364E}.adm-ket.mut{color:var(--muted)}' +
    '@media(max-width:700px){.adm-tabel-p{display:none}.adm-daftar-p{display:block}}';
  document.head.appendChild(st);
})();

/* ================= tahap 3: detail peserta tertata (isi lembarPeserta) ================= */
function isiDetailPeserta(p, d, tesList) {
  var t = p.tertinggal || 0, sudah = tesList.filter(function (u) { return u.percobaan.length; }), belum = tesList.length - sudah.length;
  var angka = function (label, nilai, sub, warna) { return '<div class="adm-angka"><small>' + label + '</small><b' + (warna ? ' style="color:' + warna + '"' : '') + '>' + nilai + '</b><span>' + sub + '</span></div>'; };
  var baris = function (aksi, ikon, judul, sub, merah) {
    return '<button class="adm-baris" ' + aksi + '><span class="adm-kotak' + (merah ? ' adm-merah' : '') + '">' + ik(ikon) + '</span><span class="adm-baris-isi"><b' + (merah ? ' style="color:var(--merah)"' : '') + '>' + judul + '</b><small>' + sub + '</small></span>' + (merah ? '' : ik('kanan', 'mini')) + '</button>';
  };
  return '<div class="adm-det-kepala"><span class="avatar ' + (p.jk === 'P' ? '' : 'm') + '" style="width:54px;height:54px;font-size:19px">' + h(inisial(p.nama)) + '</span><div style="min-width:0">' +
      '<div class="hint">' + (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' + chipStatus(p.status) + '<span class="chip">Percobaan ke-' + p.percobaanKe + '</span>' +
        (p.fase === 'aktif' && !p.tesHarian ? '<span class="chip oranye">Belum tes harian (percobaan)</span>' : '') + (p.adaUlasan ? '<span class="chip aksen">' + ik('bintang', 'mini') + 'Testimoni</span>' : '') + '</div>' +
        (p.waGrup ? '<div class="hint" style="margin-top:4px">Nomor di grup: <b>' + h(fWa(p.waGrup)) + '</b></div>' : '') + '</div></div>' +
    '<div class="adm-det-aksi"><button class="btn btn-utama" data-aksi="wa">' + ik('pesan', 'mini') + 'Kirim WA' + (p.saran ? ' (pengingat)' : '') + '</button>' +
      (p.email ? '<a class="btn btn-garis" href="' + h(linkEmailWa(p)) + '">' + ik('surat', 'mini') + 'Kirim email</a>' : '') +
      (p.status === 'lulus' ? '<button class="btn btn-aksen" data-aksi="sert">' + ik('piagam', 'mini') + 'Sertifikat</button>' : '') + '</div>' +
    '<div class="kartu adm-angka-grid adm-det-angka">' +
      angka('Bab disimak', p.babSelesai + '<small style="font-size:14px"> /' + p.totalBab + '</small>', t ? 'tertinggal ' + t + ' bab' : 'sesuai jadwal', null) +
      angka('Tes wajib', p.tesSelesai + '<small style="font-size:14px"> /' + p.totalTes + '</small>', 'sudah dikerjakan', null) +
      angka('Nilai akhir', fNilai(p.nilaiAkhir), 'sementara, nilai tertinggi dipakai', null) +
      angka('Grup WhatsApp', p.grupPada ? 'Hadir' : 'Belum', p.grupPada ? 'presensi tercatat' : 'belum konfirmasi', p.grupPada ? '#2F7A55' : '#B85C00') + '</div>' +
    '<p class="adm-label">Nilai tes</p>' +
    (sudah.length ? '<div class="kartu adm-grup">' + sudah.map(function (u) {
      return '<div class="adm-baris" data-jawab="' + u.id + '" role="button" tabindex="0"><span class="adm-baris-isi"><b>' + h(u.nama) + '</b><small>Lihat jawaban · percobaan: ' + u.percobaan.map(function (c) { return fNilai(c.nilai); }).join(' · ') + '</small></span>' +
        '<b style="font-size:15px;font-weight:600;margin-right:4px">' + (u.nilai === null ? '-' : fNilai(u.nilai)) + '</b><button class="btn btn-garis btn-kecil" data-reset="' + u.id + '">' + ik('ulang', 'mini') + 'Reset</button></div>';
    }).join('') + '</div>' : '<div class="kartu hint">Belum ada tes yang dikerjakan.</div>') +
    '<p class="hint" style="margin:6px 4px 0">' + (belum && sudah.length ? belum + ' tes lain belum dikerjakan. ' : '') + 'Ketuk nama tes untuk melihat jawaban peserta. "Reset" menghapus percobaan terakhir, sehingga peserta mendapat kembali satu kesempatan.</p>' +
    '<p class="adm-label">Data peserta</p><div class="kartu adm-grup">' +
      [['Nama di sertifikat', p.namaSertifikat], ['WhatsApp', fWa(p.wa) + (p.waTidakAktif ? ' (tidak aktif)' : '')], ['Email', p.email], ['Kota', p.kota], ['Pengalaman', p.pengalaman],
        ['Batas waktu', d.periode ? 'toleransi s.d. ' + d.periode.tol + (p.batasKhusus ? ' (diperpanjang)' : '') : '-']].map(function (r) { return '<div class="adm-dl"><span>' + r[0] + '</span><b>' + h(r[1] || '-') + '</b></div>'; }).join('') + '</div>' +
    '<p class="adm-label">Kelola</p><div class="kartu adm-grup">' +
      baris('data-aksi="pindah"', 'lapis', 'Pindahkan ke angkatan lain', 'Riwayat tetap tersimpan') +
      baris('data-aksi="perpanjang"', 'jam', 'Perpanjang batas waktu', 'Khusus peserta ini') +
      baris('data-aksi="pw"', 'kunci2', 'Atur ulang password', 'Buat password sementara') +
      baris('data-wa-tandai', 'awas', p.waTidakAktif ? 'Lepas tanda WA tidak aktif' : 'Tandai WA tidak aktif', 'Peserta melihat peringatan di Beranda') + '</div>' +
    '<div class="kartu adm-grup" style="margin-top:12px">' + baris('data-aksi="batal"', 'x', 'Batalkan pendaftaran', 'Peserta keluar dari angkatan ini', true) + '</div>';
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-det-kepala{display:flex;gap:14px;align-items:center;margin-bottom:14px}' +
    '.adm-det-aksi{display:flex;gap:8px;flex-wrap:wrap}.adm-det-aksi .btn{flex:1 1 140px}' +
    '.adm-det-angka{margin-top:14px}.adm-dl{display:flex;justify-content:space-between;gap:16px;padding:11px 16px;font-size:13.5px}.adm-dl+.adm-dl{border-top:1px solid #EEF1F5}' +
    '.adm-dl span{color:var(--muted)}.adm-dl b{font-weight:500;text-align:right;overflow-wrap:anywhere}';
  document.head.appendChild(st);
})();

/* ================= tahap 4: Kelas & Materi ringkas (unit per pekan, bisa dilipat; satu baris per bab) ================= */
function barSiapKelas(n, kurang) {
  if (!n) return '';
  var siap = n - kurang, pct = Math.round(siap * 100 / n);
  return '<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:6px"><b>Konten siap</b><span class="hint">' + siap + ' dari ' + n + ' unit</span></div>' +
    '<div class="adm-bar" style="width:100%;height:6px"><i class="' + (kurang ? 'wr' : '') + '" style="width:' + pct + '%"></i></div>' +
    (kurang ? '<p class="hint" style="margin-top:6px">' + kurang + ' unit belum lengkap; peserta melihat pesan "belum disiapkan" di unit itu.</p>' : '') + '</div>';
}
function unitSiap(u) { return u.tipe === 'materi' ? !!(u.konten || u.audio) : !!u.soal; }
S.unitTutup = S.unitTutup || {};
function grupUnitAdm(g, units, urut, grup) {
  var pertamaKurang = (urut || []).filter(function (x) { return grup[x].some(function (u) { return !unitSiap(u); }); })[0];
  var jdl = g === 'pemanasan' ? 'Bab 0 · Pemanasan' : g === 'akhir' ? 'Ujian akhir' : 'Pekan ' + g;
  var siap = units.filter(unitSiap).length, semua = siap === units.length;
  var tutup = S.unitTutup[g] === undefined ? (semua || g !== pertamaKurang) : S.unitTutup[g];
  var st = function (u, label) { return '<button class="adm-st" data-u="' + u.id + '"><i class="' + (unitSiap(u) ? 'ok' : 'wr') + '"></i>' + label + '</button>'; };
  var stSaja = function (u, label) { return '<span class="adm-st"><i class="' + (unitSiap(u) ? 'ok' : 'wr') + '"></i>' + label + '</span>'; };
  var nama = function (u) { return h(u.judul && u.judul !== u.nama ? u.nama + ' · ' + u.judul : u.nama); };
  var hari = function (u) { return u.pemanasan ? 'Pemanasan' : 'Hari ke-' + u.hariKe; };
  var dipakai = {}, baris = [];
  units.forEach(function (u) {
    if (dipakai[u.id]) return;
    if (u.tipe === 'materi') {
      var tes = units.filter(function (x) { return x.tipe === 'tes_harian' && String(x.bab) === String(u.bab) && !dipakai[x.id] && !!x.pemanasan === !!u.pemanasan; })[0];
      if (tes) dipakai[tes.id] = 1;
      var ket = [u.audio ? 'audio' : '', u.konten ? 'ringkasan' : ''].filter(Boolean).join(' + ') || 'belum ada isi';
      baris.push('<div class="adm-baris adm-unit ' + (tes ? 'adm-unit-pasang' : '') + '"' + (tes ? '' : ' data-u="' + u.id + '"') + '><span class="adm-no">' + (u.bab === '' || u.bab === undefined ? ik('buku', 'mini') : h(u.bab)) + '</span><span class="adm-baris-isi"><b>' + nama(u) + '</b><small>' + hari(u) + ' · ' + ket + (tes && tes.soal ? ' · ' + tes.soal + ' soal' : '') + '</small></span>' +
        '<span class="adm-st-grup">' + (tes ? st(u, 'Materi') + st(tes, 'Tes') : stSaja(u, 'Materi')) + '</span></div>');
    } else {
      baris.push('<div class="adm-baris adm-unit" data-u="' + u.id + '"><span class="adm-no">' + ik(IKON_TIPE[u.tipe] || 'buku', 'mini') + '</span><span class="adm-baris-isi"><b>' + nama(u) + '</b><small>' + hari(u) + ' · ' + (u.soal ? u.soal + ' soal' : 'belum ada soal') + (u.wajib ? '' : ' · tidak dinilai') + '</small></span>' +
        '<span class="adm-st-grup">' + stSaja(u, 'Soal') + '</span></div>');
    }
    dipakai[u.id] = 1;
  });
  return '<div class="kartu adm-grup adm-pekan' + (tutup ? ' tutup' : '') + '" style="margin-top:12px"><button class="adm-baris adm-pekan-kepala" data-grup="' + h(g) + '"><span class="adm-baris-isi"><b style="font-weight:600;font-size:14.5px">' + jdl + '</b><small>' + units.length + ' unit</small></span>' +
    '<span class="chip' + (semua ? ' merek' : '') + '">' + siap + '/' + units.length + ' siap</span>' + ik('kanan', 'mini') + '</button><div class="adm-pekan-isi">' + baris.join('') + '</div></div>';
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-grup]'); if (!b) return;
  var sec = b.closest('.adm-pekan'); if (!sec) return; /* tombol grup WA juga memakai data-grup */ sec.classList.toggle('tutup'); S.unitTutup[b.dataset.grup] = sec.classList.contains('tutup');
});
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-pekan-isi{border-top:1px solid #EEF1F5}.adm-pekan.tutup .adm-pekan-isi{display:none}' +
    '.adm-pekan-kepala>.i:last-child{transform:rotate(90deg);transition:transform .15s}.adm-pekan.tutup .adm-pekan-kepala>.i:last-child{transform:none}' +
    '.adm-unit{cursor:pointer;min-height:58px}' +
    '.adm-no{width:28px;height:28px;border-radius:8px;background:#F1F4F8;display:grid;place-items:center;font-size:12.5px;font-weight:600;color:#4A5570;flex:none}' +
    '.adm-st-grup{display:flex;gap:6px;flex:none}.adm-st{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--garis);background:#fff;font:inherit;font-size:12px;font-weight:500;color:var(--ink);cursor:pointer}' +
    '.adm-st i{width:7px;height:7px;border-radius:50%;background:var(--hijau)}.adm-st i.wr{background:var(--oranye)}';
  document.head.appendChild(st);
})();

/* ================= tahap 5: Template WA berupa daftar berkelompok + Peserta & Alumni ringkas ================= */
bagianTemplateWa = (function (asli) {
  var GRUP = [['Sebelum kelas', ['antre', 'mulai', 'hadir']], ['Selama kelas', ['materi', 'tes_harian', 'tertinggal', 'tes_pekanan', 'ujian', 'toleransi']],
    ['Akhir kelas', ['remedial', 'lulus', 'daftar_lagi']], ['Lainnya', ['bayar', 'umum']]];
  return function (p) {
    var html = asli(p), hint = (html.match(/<p class="hint"[^>]*>[\s\S]*?<\/p>/) || [''])[0];
    var label = {}; JENIS_WA.forEach(function (x) { label[x[0]] = x[1]; });
    var dipakai = {}; GRUP.forEach(function (g) { g[1].forEach(function (k) { dipakai[k] = 1; }); });
    var sisa = JENIS_WA.filter(function (x) { return !dipakai[x[0]]; }).map(function (x) { return x[0]; });
    if (sisa.length) GRUP[3][1] = GRUP[3][1].concat(sisa);
    var item = function (k) {
      if (!label[k]) return '';
      var teks = p['tpl_' + k] || TEMPLATE_WA[k] || '';
      var cuplik = String(teks).split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^assalamu/i.test(x); })[0] || teks;
      return '<details class="adm-tpl"><summary class="adm-baris"><span class="adm-baris-isi"><b>' + h(label[k]) + '</b><small class="adm-cuplik">' + h(cuplik) + '</small></span>' +
        (p['tpl_' + k] ? '<span class="chip aksen">Diubah</span>' : '') + ik('kanan', 'mini') + '</summary><div class="adm-tpl-isi">' +
        fld(label[k], 'tpl_' + k, p['tpl_' + k] || '', { tipe: 'textarea', ph: TEMPLATE_WA[k] }) + '</div></details>';
    };
    return '<div class="judul-bag"><h2>Template pesan WA</h2></div>' +
      '<p class="hint" style="margin:0 4px 10px">Dipakai tombol <b>Kirim WA</b> di Pengingat WA dan detail peserta. Ketuk satu template untuk membukanya; kotak kosong = teks bawaan.</p>' +
      '<form id="f-tpl">' + GRUP.map(function (g) { return '<p class="adm-label">' + g[0] + '</p><div class="kartu adm-grup">' + g[1].map(item).join('') + '</div>'; }).join('') +
      '<details class="kartu adm-kata" style="margin-top:12px"><summary><b>Kata yang diisi otomatis</b></summary>' + hint + '</details>' +
      '<div style="position:sticky;bottom:calc(var(--nav-h) + 8px);margin-top:14px"><button type="button" class="btn btn-utama btn-blok" id="b-simpan-tpl">' + ik('centang') + 'Simpan template</button></div></form>';
  };
})(bagianTemplateWa);
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-tpl+.adm-tpl{border-top:1px solid #EEF1F5}.adm-tpl>summary{list-style:none}.adm-tpl>summary::-webkit-details-marker{display:none}' +
    '.adm-tpl>summary>.i:last-child{transition:transform .15s}.adm-tpl[open]>summary>.i:last-child{transform:rotate(90deg)}' +
    '.adm-cuplik{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.adm-tpl-isi{padding:0 16px 14px}.adm-tpl-isi .fld label{display:none}.adm-tpl-isi textarea{min-height:180px}' +
    '.adm-kata summary{cursor:pointer;list-style:none}.adm-kata .hint{margin:10px 0 0!important}@media(min-width:900px){.btn-blok#b-simpan-tpl{width:auto}}' +
    '.adm-daftar-akun{gap:0;background:#fff;border:1px solid var(--garis);border-radius:16px;overflow:hidden}' +
    '.adm-daftar-akun>.baris{border:0;border-radius:0;box-shadow:none;margin:0;padding:10px 14px;min-height:62px}.adm-daftar-akun>.baris+.baris{border-top:1px solid #EEF1F5}' +
    '.adm-daftar-akun>.baris .isi>span{font-size:12px}.adm-daftar-akun>.baris .chip{height:20px;font-size:11px;padding:0 8px}';
  document.head.appendChild(st);
})();
/* Peserta & Alumni: angka dalam satu kartu, chip status di kanan baris (bukan baris sendiri). */
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-angka-2{grid-template-columns:repeat(2,minmax(0,1fr))!important}.adm-angka-2 .adm-angka{border-bottom:0!important}.adm-angka-2 .adm-angka:last-child{border-right:0}' +
    '.adm-daftar-akun>.baris .isi{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;align-items:center}' +
    '.adm-daftar-akun>.baris .isi>b{grid-column:1;min-width:0;overflow-wrap:anywhere}.adm-daftar-akun>.baris .isi>span:first-of-type{grid-column:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.adm-daftar-akun>.baris .isi>span:nth-of-type(2) .chip{height:20px;font-size:10.5px;padding:0 7px}' +
    '.adm-daftar-akun>.baris .isi>span:nth-of-type(2){grid-column:2;grid-row:1/3;margin-top:0!important;justify-content:flex-end}' +
    '@media(max-width:700px){.adm-daftar-akun>.baris.banyak-label .isi>span:nth-of-type(2){grid-column:1/-1;grid-row:3;justify-content:flex-start;margin-top:4px!important}}';
  document.head.appendChild(st);
})();

/* ================= detail akun (Peserta & Alumni): tindakan berupa daftar ================= */
function tindakanAkunAdm(a) {
  var r = function (attr, ikon, judul, sub, merah, tag) {
    tag = tag || 'button';
    return '<' + tag + ' class="adm-baris" ' + attr + '><span class="adm-kotak' + (merah ? ' adm-merah' : '') + '">' + ik(ikon) + '</span><span class="adm-baris-isi"><b' + (merah ? ' style="color:var(--merah)"' : '') + '>' + judul + '</b><small>' + sub + '</small></span>' + (merah ? '' : ik('kanan', 'mini')) + '</' + tag + '>';
  };
  return '<p class="adm-label">Kelola akun</p><div class="kartu adm-grup">' +
    r('data-ubah-akun', 'pensil', 'Ubah data', 'Nama, nama sertifikat, nomor WA, kota, email') +
    (a.email ? r('href="' + h(linkEmailWa(a)) + '"', 'surat', 'Kirim email', h(a.email), false, 'a') : '') +
    r('data-wa-tandai', 'awas', a.waTidakAktif ? 'Lepas tanda WA tidak aktif' : 'Tandai WA tidak aktif', 'Peserta melihat peringatan di Beranda') +
    r('data-pw-akun', 'kunci2', 'Atur ulang password', 'Buat password sementara') +
    r('data-tahan', 'kunci', 'Tahan pendaftaran', 'Cegah ikut angkatan berikutnya') + '</div>' +
    '<div class="kartu adm-grup" style="margin-top:12px">' + r('data-hapus-akun', 'sampah', 'Hapus akun', 'Akun dan riwayatnya dihapus', true) + '</div>';
}

/* ================= kunci ketukan ganda di halaman admin =================
   Tombol yang baru diketuk dikunci (redup) sampai lembar/halaman yang diminta muncul, atau paling lama 8 detik,
   supaya ketukan kedua tidak membuka halaman yang sama dua kali. */
(function () {
  var kunci = null, t = null;
  function lepas() { if (kunci) { kunci.classList.remove('adm-tunggu'); kunci = null; } clearTimeout(t); }
  document.addEventListener('click', function (e) {
    if (!S.boot || !isAdmin() || !e.target.closest) return;
    var el = e.target.closest('[data-p],[data-akun],[data-dash],[data-u],[data-ln],[data-tindak],[data-ke-ak],.adm-pil-aksi button,.adm-baris,.btn');
    if (!el || el.closest('#ujian')) return;
    if (kunci === el) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    lepas(); kunci = el; el.classList.add('adm-tunggu'); t = setTimeout(lepas, 8000);
  }, true);
  var amati = function () { setTimeout(lepas, 250); };
  var ob = new MutationObserver(amati);
  ob.observe(document.getElementById('lembar-akar'), { childList: true });
  ob.observe(document.getElementById('app'), { childList: true });
  ob.observe(document.getElementById('toast'), { childList: true, characterData: true, subtree: true });
  var st = document.createElement('style');
  st.textContent = '.adm-tunggu{opacity:.6;cursor:progress}';
  document.head.appendChild(st);
})();

IK.saring = IK.saring || '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>';
/* Lihat sebagai peserta (dari Lainnya): satu mode saja, pratinjau: semua terbuka, tidak dihitung. */
function mulaiPratinjau(btn) {
  var kelas = (S.adminKelas || S.boot.kelas || []).filter(function (k) { return k.aktif !== false; });
  var jalan = function (k) {
    proses(btn, function () { return call('adminModePeserta', { kelasId: k.id, jenis: 'pratinjau', angkatanId: '' }); }).then(function (x) {
      gantiMode({ pid: x.pid, jenis: 'pratinjau', kelas: k.nama, angkatan: '' });
      toast('Mode peserta aktif. Ketuk label di atas untuk kembali ke admin.', 'sukses');
    }, function (e) { toast(e.message, 'galat'); });
  };
  if (!kelas.length) return toast('Belum ada kelas.', 'galat');
  if (kelas.length === 1) return jalan(kelas[0]);
  pilihanBawah('Lihat kelas sebagai peserta', kelas.map(function (k) { return { id: k.id, t: k.nama }; }), '', function (id) { jalan(kelas.filter(function (k) { return k.id === id; })[0]); });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-promo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}' +
    '.adm-promo button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:72px;padding:10px 6px;border:1px solid var(--garis);border-radius:12px;background:#fff;font:inherit;font-size:12.5px;font-weight:500;color:var(--ink);cursor:pointer;text-align:center}' +
    '.adm-promo button .i{color:var(--merek)}.adm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.adm-btn-filter{width:44px;padding:0!important;justify-content:center;position:relative}.adm-btn-filter .adm-hitung{position:absolute;top:-6px;right:-6px}' +
    '.btn-ikon-k{width:36px;padding:0!important;justify-content:center}.adm-arsip{margin-top:16px}.adm-arsip summary{cursor:pointer;margin:0 4px 10px}';
  document.head.appendChild(st);
})();

/* Baris unit: seluruh baris bisa diketuk. Baris berpasangan (Materi + Tes) di luar tombol → buka Materi. */
document.addEventListener('click', function (e) {
  var r = e.target.closest && e.target.closest('.adm-unit-pasang'); if (!r || e.target.closest('.adm-st')) return;
  var b = r.querySelector('.adm-st'); if (b) b.click();
});
formUnit = (function (asli) {
  return function (u, k, selesai) {
    try { return asli(u, k, selesai); } catch (e) { toast('Editor unit gagal dibuka: ' + e.message, 'galat'); if (window.console) console.error(e); }
  };
})(formUnit);

/* ================= (tampilan peserta) kartu masa belajar: garis waktu normal + toleransi ================= */
var kartuWaktuAsli = kartuWaktu;
/* Garis waktu masa belajar (normal) + toleransi. p: {mulai, mulaiMs, normal, normalMs, tol, tolMs}. */
function garisWaktu(p) {
  if (!p || !p.mulaiMs) return '';
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var pendek = function (iso) { var t = new Date(iso + 'T00:00:00Z'); return HARI[t.getUTCDay()].slice(0, 3) + ', ' + t.getUTCDate() + ' ' + BLN[t.getUTCMonth()]; };
  var sekarang = kini(), n = Math.max(1, Math.round((p.normalMs - p.mulaiMs) / 864e5)), t = Math.max(1, Math.round((p.tolMs - p.normalMs) / 864e5));
  var fase = sekarang < p.mulaiMs ? 'menunggu' : sekarang <= p.normalMs ? 'aktif' : sekarang <= p.tolMs ? 'toleransi' : 'selesai';
  var pctN = fase === 'menunggu' ? 0 : fase === 'aktif' ? (sekarang - p.mulaiMs) * 100 / (p.normalMs - p.mulaiMs) : 100;
  var pctT = fase === 'toleransi' ? (sekarang - p.normalMs) * 100 / (p.tolMs - p.normalMs) : fase === 'selesai' ? 100 : 0;
  var posisi = (pctN / 100 * n + pctT / 100 * t) / (n + t) * 100;
  var judul = fase === 'menunggu' ? 'Mulai ' + hariLagi(p.mulaiMs) : fase === 'aktif' ? 'Hari ke-' + Math.min(n, Math.floor((sekarang - p.mulaiMs) / 864e5) + 1) + ' dari ' + n : fase === 'toleransi' ? 'Masa toleransi' : 'Masa belajar selesai';
  var kanan = fase === 'aktif' ? hariLagi(p.normalMs) : fase === 'toleransi' ? hariLagi(p.tolMs) : '';
  return '<div class="kw-kepala"><b>' + judul + '</b><span>' + h(kanan) + '</span></div>' +
    '<div class="kw-bar"><div class="kw-n" style="flex:' + n + '"><i style="width:' + pctN.toFixed(1) + '%"></i></div><div class="kw-t" style="flex:' + t + '"><i style="width:' + pctT.toFixed(1) + '%"></i></div>' +
      (fase === 'aktif' || fase === 'toleransi' ? '<span class="kw-titik" style="left:calc(' + posisi.toFixed(2) + '% - 2px)"></span>' : '') + '</div>' +
    '<div class="kw-tgl"><span style="flex:' + n + '">' + pendek(p.mulai) + '</span><span style="flex:' + t + ';display:flex;justify-content:space-between"><span>' + pendek(p.normal) + '</span><span>' + pendek(p.tol) + '</span></span></div>' +
    '<div class="kw-ket"><span><i class="kw-k1"></i>Masa belajar</span><span><i class="kw-k2"></i>Toleransi</span></div>';
}
kartuWaktu = function (d) {
  var p = d.periode;
  if (!p || (d.fase !== 'aktif' && d.fase !== 'toleransi')) return kartuWaktuAsli(d);
  if (d.fase === 'toleransi' && ['aktif', 'toleransi', 'menunggu'].indexOf(d.status) < 0) return '';
  return '<div class="kartu kw-kartu">' + garisWaktu(p) +
    (d.fase === 'toleransi' ? '<p class="hint" style="margin-top:10px">Selesaikan semua tes sebelum ' + h(p.tolLabel) + '. Setelah itu materi dan tes ditutup.</p>' : '') + '</div>';
};
(function () {
  var st = document.createElement('style');
  st.textContent = '.kw-kartu{margin:12px 0}.kw-kepala{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.kw-kepala b{font-size:15px}.kw-kepala span{font-size:12.5px;color:var(--muted)}' +
    '.kw-bar{position:relative;display:flex;gap:3px;height:8px;margin:14px 0 8px}.kw-bar>div{overflow:hidden;height:100%}' +
    '.kw-n{background:var(--merek-muda);border-radius:6px 0 0 6px}.kw-n i{display:block;height:100%;background:var(--merek)}' +
    '.kw-t{background:repeating-linear-gradient(45deg,#EDF0F4 0 4px,#F7F8FA 4px 8px);border-radius:0 6px 6px 0}.kw-t i{display:block;height:100%;background:var(--oranye)}' +
    '.kw-titik{position:absolute;top:-5px;width:4px;height:18px;border-radius:2px;background:var(--ink)}' +
    '.kw-tgl{display:flex;font-size:11.5px;color:var(--muted);gap:3px}.kw-ket{display:flex;gap:16px;margin-top:10px;font-size:11.5px;color:var(--muted)}' +
    '.kw-ket i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}.kw-k1{background:var(--merek)}.kw-k2{background:var(--oranye)}';
  document.head.appendChild(st);
})();

/* Bila halaman gagal digambar (galat skrip), tampilkan pesannya, jangan biarkan kerangka abu-abu selamanya. */
muatSegar = (function (asli) {
  return function (el, aksi, payload, gambar) {
    return asli(el, aksi, payload, function (d) {
      try { return gambar(d); } catch (e) {
        if (window.console) console.error(e);
        var baris = String(e.stack || '').split('\n').slice(1, 3).join(' ').replace(/https?:\/\/[^ )]+\//g, '').slice(0, 160);
        el.innerHTML = '<div class="galat-blok"><b>Halaman gagal ditampilkan</b><p>' + h(e.message) + '</p><p class="hint" style="font-size:11px">' + h(aksi + ' · ' + baris) + '</p>' +
          '<button class="btn btn-utama" data-ulang>' + ik('ulang') + 'Coba lagi</button></div>';
        el.querySelector('[data-ulang]').onclick = function () { render(); };
      }
    });
  };
})(muatSegar);
