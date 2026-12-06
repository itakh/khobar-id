/* ================= presensi (kehadiran) grup WhatsApp ================= */
/* Peserta mengetuk tautan presensi yang disematkan di grup WA angkatan (?hadir=<kode>L / <kode>P).
   Bila belum masuk, kode disimpan dulu lalu diproses setelah login. */
function urlHadir(kode, jk) { return location.origin + location.pathname + '?hadir=' + encodeURIComponent(kode + jk); }
mulai = (function (asli) {
  return function () {
    var m = location.search.match(/[?&]hadir=([^&]+)/);
    if (m) { try { store.set('kho_hadir', decodeURIComponent(m[1])); } catch (e) {} history.replaceState(null, '', location.pathname); }
    return asli();
  };
})(mulai);
bingkai = (function (asli) {
  return function (isi) {
    var html = asli(isi);
    if (S.token || !store.get('kho_hadir')) return html;
    return html.replace('<div class="kartu">', '<div class="info" style="margin-bottom:12px">' + ik('pesan') + '<span><b>Presensi grup WhatsApp</b><br>Masuk dengan akun yang dipakai saat mendaftar. Kehadiran Anda di grup langsung tercatat setelah masuk.</span></div><div class="kartu">');
  };
})(bingkai);
muatBoot = (function (asli) {
  return function () { var r = asli.apply(this, arguments); return r && r.then ? r.then(function (x) { prosesHadir(); return x; }) : r; };
})(muatBoot);
function prosesHadir() {
  var kode = store.get('kho_hadir');
  if (!kode || !S.token || !S.boot) return;
  store.del('kho_hadir');
  call('hadirGrup', { kode: kode }).then(function (r) {
    if (S.beranda && S.beranda.id === r.pid && S.beranda.angkatan) S.beranda.angkatan.diGrup = true;
    try { store.del(kunciSalinan()); } catch (e) {}
    if (S.view === 'beranda' && !isAdmin()) render();
    lembar({ judul: 'Kehadiran di grup', tanpaFokus: true, isi: '<div class="layar-tengah" style="min-height:0;padding:0"><div><div style="background:var(--hijau-muda);color:var(--hijau);width:64px;height:64px;border-radius:20px;display:grid;place-items:center;margin:0 auto 12px">' + ik('centang') + '</div>' +
      '<p><b>' + (r.sudah ? 'Kehadiran Anda sudah tercatat sebelumnya.' : 'Alhamdulillah, kehadiran Anda di grup tercatat.') + '</b></p><p class="hint" style="margin-top:6px">' + h(r.angkatan) + '. Pantau grup untuk info sebelum kelas dimulai.</p></div></div>',
      kaki: '<button class="btn btn-utama" data-batal>Oke</button>' });
  }, function (e) {
    if (e.kode === 'SESI') { try { store.set('kho_hadir', kode); } catch (x) {} return; }
    lembar({ judul: 'Kehadiran belum tercatat', tanpaFokus: true, isi: '<p style="color:var(--muted)">' + h(e.message) + '</p>', kaki: '<button class="btn btn-utama" data-batal>Tutup</button>' });
  });
}

/** Kartu pengingat di Beranda peserta: muncul selama peserta belum hadir di grup angkatannya. */
kartuWaktu = (function (asli) {
  return function (d) {
    var html = asli(d), ak = d.angkatan;
    if (!ak || !ak.grup || ak.diGrup || ['menunggu', 'aktif', 'toleransi'].indexOf(d.status) < 0 || d.fase === 'bayar') return html;
    return html + '<div class="kartu kartu-hadir"><div style="display:flex;gap:12px;align-items:flex-start"><span class="inisial kotak" style="background:#E3F5EA;color:#178A4C;flex:none">' + ik('pesan') + '</span>' +
      '<div style="flex:1;min-width:0"><b style="display:block;font-size:15px">Konfirmasi kehadiran di grup</b><p class="hint" style="margin-top:3px">Gabung ke grup ' + h(ak.nama) + ' (' + (S.boot.saya.jk === 'P' ? 'akhawat' : 'ikhwan') + '), lalu buka deskripsi grup dan ketuk <b>tautan presensi</b> di sana. Info penting sebelum kelas dibagikan di sana.</p></div></div>' +
      '<a class="btn btn-wa btn-blok" style="margin-top:12px" href="' + h(ak.grup) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Buka grup WhatsApp</a></div>';
  };
})(kartuWaktu);

/** Admin: siapa yang sudah dan belum hadir di grup, tautan hadir per grup, dan tombol WA untuk yang belum. */
function lembarHadir(a, d, segar) {
  var kode = d.kodeHadir, tab = 'belum', ubah = false;
  var tautan = function (jk) { return urlHadir(kode, jk); };
  var pesanGrup = function (jk) {
    return 'Bismillah. Presensi kehadiran grup ' + a.kelas + ' ' + a.nama + ' (' + (jk === 'P' ? 'akhawat' : 'ikhwan') + ').\n\nKetuk tautan di bawah, lalu masuk dengan akun aplikasi bila diminta. Cukup sekali, kehadiran langsung tercatat:\n' + tautan(jk) +
      '\n\nYang belum tercatat akan kami hubungi lewat WA pribadi, agar tidak ada yang ketinggalan info sebelum kelas dimulai.';
  };
  var gambar = function (l) {
    var ps = d.peserta, sudah = ps.filter(function (p) { return p.grupPada; }), belum = ps.filter(function (p) { return !p.grupPada; });
    var list = tab === 'belum' ? belum : sudah;
    var blok = function (jk, judul, link) {
      var x = list.filter(function (p) { return (p.jk === 'P' ? 'P' : 'L') === jk; });
      var nTotal = ps.filter(function (p) { return (p.jk === 'P' ? 'P' : 'L') === jk; }).length, nSudah = sudah.filter(function (p) { return (p.jk === 'P' ? 'P' : 'L') === jk; }).length;
      if (!nTotal) return '';
      return '<div class="sub-judul" style="display:flex;justify-content:space-between;align-items:center"><span>' + judul + ' · ' + nSudah + '/' + nTotal + ' sudah tercatat</span></div>' +
        (x.length ? '<div class="daftar-soal">' + x.map(function (p) {
          return '<div class="baris-soal" style="cursor:default"><span class="isi"><b style="font-size:14px">' + h(p.nama) + '</b><small>' +
            (p.grupPada ? (p.grupManual ? 'ditandai admin · ' : 'tercatat ') + fTglJam(p.grupPada) : [p.kota, fWa(p.wa)].filter(Boolean).join(' · ')) + '</small></span>' +
            (p.grupPada ? '<button class="btn btn-teks btn-kecil" data-batal-hadir="' + h(p.pid) + '">Batalkan</button>' :
              '<button class="btn btn-garis btn-kecil" data-tandai="' + h(p.pid) + '" title="Tandai sudah di grup">' + ik('centang', 'mini') + '</button>' +
              (link ? '<button class="btn btn-wa btn-kecil" data-wa-hadir="' + h(p.pid) + '">' + ik('pesan', 'mini') + 'WA</button>' : '')) + '</div>';
        }).join('') + '</div>' : '<p class="hint" style="margin:4px 0 12px">' + (tab === 'belum' ? 'Semua sudah tercatat. Alhamdulillah.' : 'Belum ada yang tercatat.') + '</p>');
    };
    l.$('#isi-hadir').innerHTML =
      '<div class="filter" style="margin-bottom:6px"><button data-tab="belum" class="' + (tab === 'belum' ? 'on' : '') + '">Belum tercatat (' + belum.length + ')</button><button data-tab="sudah" class="' + (tab === 'sudah' ? 'on' : '') + '">Sudah tercatat (' + sudah.length + ')</button></div>' +
      (ps.length ? blok('L', 'Ikhwan', a.grupIkhwan) + blok('P', 'Akhawat', a.grupAkhawat) : kosongHtml('kartu', 'Belum ada peserta', 'Peserta angkatan ini akan tampil di sini.'));
    l.$$('[data-tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; gambar(l); }; });
    l.$$('[data-wa-hadir]').forEach(function (b) {
      b.onclick = function () { var p = ps.filter(function (x) { return x.pid === b.dataset.waHadir; })[0]; lembarIngatkan(p, a, d.template, 'hadir', function () { gambar(l); }); };
    });
    var tandai = function (pid, hadir, btn) {
      proses(btn, function () { return call('adminHadirTandai', { pid: pid, hadir: hadir }); }).then(function () {
        ps.forEach(function (p) { if (p.pid === pid) { p.grupPada = hadir ? Date.now() : 0; p.grupManual = hadir; } });
        ubah = true; gambar(l); toast(hadir ? 'Ditandai sudah di grup' : 'Tanda kehadiran dibatalkan', 'sukses');
      }, function () {});
    };
    l.$$('[data-tandai]').forEach(function (b) { b.onclick = function () { tandai(b.dataset.tandai, true, b); }; });
    l.$$('[data-batal-hadir]').forEach(function (b) {
      b.onclick = function () { konfirmasi({ judul: 'Batalkan tanda kehadiran?', pesan: 'Peserta ini akan kembali ke daftar "Belum tercatat" dan kartu pengingat muncul lagi di Beranda-nya.', ya: 'Batalkan tanda' }).then(function (y) { if (y) tandai(b.dataset.batalHadir, false, b); }); };
    });
  };
  var htmlTautan = function () {
    return '<div class="kartu" style="box-shadow:none;border:1.5px solid var(--garis);padding:14px"><b style="font-size:14px">Tautan presensi</b><p class="hint" style="margin:4px 0 10px">Sematkan di masing-masing grup. Tautan grup ikhwan hanya menerima akun ikhwan, begitu pula akhawat. Peserta yang belum masuk aplikasi akan diminta masuk dulu.</p>' +
      [['L', 'Grup ikhwan', a.grupIkhwan], ['P', 'Grup akhawat', a.grupAkhawat]].filter(function (x) { return x[2]; }).map(function (x) {
        return '<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span style="flex:1;min-width:0"><b style="font-size:13px">' + x[1] + '</b><br><span class="hint" style="word-break:break-all;font-size:12px">' + h(tautan(x[0])) + '</span></span>' +
          '<button class="btn btn-utama btn-kecil" data-salin-hadir="' + x[0] + '">' + ik('salin', 'mini') + 'Salin pesan</button></div>';
      }).join('') + '</div>';
  };
  lembar({ judul: 'Presensi grup · ' + a.nama, lebar: true, tanpaFokus: true,
    isi: '<div id="tautan-hadir">' + htmlTautan() + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn btn-garis btn-kecil" data-ekspor-kontak>' + ik('unduh', 'mini') + 'Ekspor kontak</button><button class="btn btn-garis btn-kecil" data-email-belum>' + ik('surat', 'mini') + 'Email ke yang belum</button></div>' +
      '<div id="isi-hadir" style="margin-top:12px"></div>',
    kaki: '<button class="btn btn-garis" data-ganti>' + ik('ulang', 'mini') + 'Ganti tautan</button><button class="btn btn-utama" data-batal>Selesai</button>',
    saatTutup: function () { if (ubah && segar) segar(); },
    pasang: function (l) {
      var pasangSalin = function () { l.$$('[data-salin-hadir]').forEach(function (b) { b.onclick = function () { salin(pesanGrup(b.dataset.salinHadir)); }; }); };
      pasangSalin(); gambar(l);
      l.$('[data-ekspor-kontak]').onclick = function () { lembarEksporKontak(a, d); };
      l.$('[data-email-belum]').onclick = function () { lembarEmailBelum(a, d); };
      l.$('[data-ganti]').onclick = function () {
        var btn = this;
        konfirmasi({ judul: 'Ganti tautan presensi?', pesan: 'Tautan lama tidak berlaku lagi, jadi tautan baru perlu disematkan ulang di kedua grup. Kehadiran yang sudah tercatat tetap tersimpan.', ya: 'Ganti tautan' }).then(function (y) {
          if (!y) return;
          proses(btn, function () { return call('adminHadirGanti', { id: a.id }); }).then(function (r) { kode = d.kodeHadir = r.kode; l.$('#tautan-hadir').innerHTML = htmlTautan(); pasangSalin(); toast('Tautan baru siap disalin', 'sukses'); }, function () {});
        });
      };
    } });
}
