/* ================= masa percobaan pekan pertama (admin) =================
   Aturan (Ustadz, 11 Des 2026): peserta yang sampai Sabtu pekan 1 pukul 23.59 belum mengerjakan
   satu pun tes harian boleh dikeluarkan; ditahan 1 atau 2 angkatan berikutnya di semua kelas.
   Sesudahnya admin mencentang satu per satu bahwa mereka juga sudah dikeluarkan dari grup WA.
   Server: adminKeluarkanPercobaan, adminKeluarGrup; data dari adminAngkatan (p.tesHarian, a.percobaan, d.dikeluarkan). */
function calonPercobaan(d) {
  return d.peserta.filter(function (p) { return p.fase === 'aktif' && (p.status === 'aktif' || p.status === 'menunggu') && !(p.tesHarian > 0); })
    .sort(function (x, y) { return x.nama.toLowerCase() < y.nama.toLowerCase() ? -1 : 1; });
}
function waMention(p) { return wa62(p.waGrup || p.wa); }
function cbHtml(on) { return '<span class="cb' + (on ? ' on' : '') + '" aria-hidden="true">' + (on ? ik('centang', 'mini') : '') + '</span>'; }
(function () {
  var st = document.createElement('style');
  st.textContent = '.cb{flex:none;width:22px;height:22px;border-radius:7px;border:1.6px solid #C5CCD8;background:#fff;display:inline-flex;align-items:center;justify-content:center;color:#fff}' +
    '.cb.on{background:var(--merek);border-color:var(--merek)}.cb .i{width:14px;height:14px}' +
    '.pc-baris{display:flex;align-items:center;gap:12px;width:100%;padding:11px 14px;background:none;border:0;border-top:1px solid #EEF1F5;font:inherit;color:var(--ink);text-align:left;cursor:pointer}' +
    '.pc-baris:first-child{border-top:0}.pc-baris>span:nth-child(2){flex:1;min-width:0}.pc-baris b{display:block;font-weight:600;font-size:13.5px}.pc-baris small{display:block;font-size:12px;color:var(--muted);line-height:1.45}' +
    '.pc-baris.sudah b{color:var(--muted);text-decoration:line-through}' +
    '.pc-pilih{display:flex;gap:8px}.pc-pilih button{flex:1;height:44px;border-radius:11px;border:1px solid var(--garis);background:#fff;font:inherit;font-size:13px;color:var(--ink);cursor:pointer}' +
    '.pc-pilih button.on{border:1.6px solid var(--merek);background:var(--merek-muda);color:var(--merek);font-weight:600}' +
    '.pc-bilah{height:6px;border-radius:9px;background:var(--merek-muda);overflow:hidden}.pc-bilah>i{display:block;height:100%;background:var(--merek)}';
  document.head.appendChild(st);
})();

function lembarPercobaan(a, d, selesai) {
  var jp = a.percobaan || {}, semua = calonPercobaan(d), pilih = {}, o = { jk: '', n: 1 };
  semua.forEach(function (p) { pilih[p.pid] = true; });
  var lewat = !!jp.lewat;
  var ket = function (p) {
    return (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') + ' · ' + (p.babSelesai ? p.babSelesai + ' materi disimak' : 'belum menyimak materi') + ' · ' + (p.grupPada ? 'presensi grup ✓' : 'belum di grup');
  };
  var gambar = function (l) {
    var list = semua.filter(function (p) { return !o.jk || (o.jk === 'P' ? p.jk === 'P' : p.jk !== 'P'); });
    var nL = semua.filter(function (p) { return p.jk !== 'P'; }).length, nP = semua.length - nL;
    var dipilih = semua.filter(function (p) { return pilih[p.pid]; }).length;
    l.$('.lembar-isi').innerHTML =
      '<div class="kartu" style="padding:14px 16px;margin-bottom:12px">' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">' + (lewat ? '<span class="chip merah">Sudah berakhir</span>' : '<span class="chip oranye">Berjalan</span>') + '<span class="chip">Batas ' + h(jp.batasLabel || '-') + '</span></div>' +
        '<b style="font-size:15px;line-height:1.4;display:block">' + semua.length + ' peserta belum mengerjakan satu pun tes harian</b>' +
        '<p class="hint" style="margin:6px 0 0">' + (lewat ? 'Yang mengerjakan tes setelah batas tetap dianggap lolos dan hilang sendiri dari daftar ini. Hapus centang bila ada uzur.' :
          'Sebelum batas, daftar ini hanya pantauan; peserta juga melihat peringatan di Berandanya sejak Kamis. Setelah batas, Anda bisa mengeluarkan mereka di sini.') + '</p></div>' +
      (semua.length ?
        '<div class="filter" style="margin-bottom:10px"><button data-jk="" class="' + (!o.jk ? 'on' : '') + '">Semua ' + semua.length + '</button><button data-jk="L" class="' + (o.jk === 'L' ? 'on' : '') + '">Ikhwan ' + nL + '</button><button data-jk="P" class="' + (o.jk === 'P' ? 'on' : '') + '">Akhawat ' + nP + '</button></div>' +
        (lewat ? '<div style="display:flex;justify-content:space-between;align-items:center;margin:0 2px 6px"><b style="font-size:13px">' + dipilih + ' dipilih</b><button class="btn-teks-kecil" data-semua>' + (dipilih === semua.length ? 'Hapus semua centang' : 'Pilih semua') + '</button></div>' : '') +
        '<div class="kartu adm-grup">' + list.map(function (p) {
          return '<button class="pc-baris" data-pc="' + h(p.pid) + '">' + (lewat ? cbHtml(pilih[p.pid]) : '') + '<span><b>' + h(p.nama) + '</b><small>' + ket(p) + '</small></span></button>';
        }).join('') + '</div>' +
        (lewat ? '<div class="kartu" style="padding:14px 16px;margin-top:12px"><b style="display:block;font-size:13.5px;margin-bottom:8px">Tahan pendaftaran berikutnya</b>' +
          '<div class="pc-pilih"><button data-n="1" class="' + (o.n === 1 ? 'on' : '') + '">1 angkatan</button><button data-n="2" class="' + (o.n === 2 ? 'on' : '') + '">2 angkatan</button></div>' +
          '<p class="hint" style="margin:8px 0 0">Berlaku untuk semua kelas KHOBAR. Bisa dicabut satu per satu di detail akun (Peserta).</p></div>' :
          '<p class="hint" style="margin:10px 2px 0">Ingin mengingatkan dulu? Salin mention per grup (format @PIS1I/@PIS1A + nama), tempel di grup WA, lalu cek satu per satu.</p>')
        : '<p class="hint" style="margin:6px 2px">Semua peserta sudah mengerjakan tes harian. Alhamdulillah.</p>');
    var kaki = l.$('.lembar-kaki');
    kaki.innerHTML = '<button class="btn btn-garis" data-batal>Tutup</button>' + (!semua.length ? '' : lewat ?
      '<button class="btn btn-hapus" data-keluar' + (dipilih ? '' : ' disabled') + '>' + ik('keluar', 'mini') + 'Keluarkan ' + dipilih + ' peserta</button>' :
      '<button class="btn btn-utama" data-mention>' + ik('salin', 'mini') + 'Salin mention ' + (o.jk === 'P' ? 'akhawat' : 'ikhwan') + '</button>');
    $$('[data-batal]', kaki).forEach(function (b) { b.onclick = l.tutup; });
    l.$$('[data-jk]').forEach(function (b) { b.onclick = function () { o.jk = b.dataset.jk; gambar(l); }; });
    l.$$('[data-n]').forEach(function (b) { b.onclick = function () { o.n = +b.dataset.n; gambar(l); }; });
    if (l.$('[data-semua]')) l.$('[data-semua]').onclick = function () { var on = dipilih !== semua.length; semua.forEach(function (p) { pilih[p.pid] = on; }); gambar(l); };
    l.$$('[data-pc]').forEach(function (b) {
      b.onclick = function () {
        if (lewat) { pilih[b.dataset.pc] = !pilih[b.dataset.pc]; gambar(l); return; }
        lembarPeserta(b.dataset.pc, d, selesai);
      };
    });
    if (l.$('[data-mention]')) l.$('[data-mention]').onclick = function () {
      var jk = o.jk === 'P' ? 'P' : 'L';
      var t = semua.filter(function (p) { return jk === 'P' ? p.jk === 'P' : p.jk !== 'P'; }).map(function (p) { return teksMention(a, p); }).join('\n');
      if (!t) return toast('Tidak ada peserta ' + (jk === 'P' ? 'akhawat' : 'ikhwan') + ' untuk di-mention.', 'galat');
      salin(t);
    };
    if (l.$('[data-keluar]')) l.$('[data-keluar]').onclick = function () {
      var b = this, pids = semua.filter(function (p) { return pilih[p.pid]; }).map(function (p) { return p.pid; });
      konfirmasi({ judul: 'Keluarkan ' + pids.length + ' peserta?', pesan: 'Mereka tidak bisa lagi membuka materi dan tes ' + h(a.nama) + ', dan pendaftarannya ditahan <b>' + o.n + ' angkatan berikutnya</b> di semua kelas. Akun dan riwayatnya tetap ada.', ya: 'Keluarkan', bahaya: true }).then(function (y) {
        if (!y) return;
        proses(b, function () { return call('adminKeluarkanPercobaan', { id: a.id, n: o.n, pids: pids }); }).then(function (r) {
          l.tutup(true);
          toast(r.keluar + ' peserta dikeluarkan' + (r.dilewati ? ' · ' + r.dilewati + ' dilewati (sudah mengerjakan tes)' : ''), 'sukses');
          delete S.cache; hapusLokal();
          call('adminAngkatan', { id: a.id }).then(function (d2) { lembarCeklisGrup(a, d2, selesai); if (selesai) selesai(); }, function () { if (selesai) selesai(); });
        }, function () {});
      });
    };
  };
  lembar({ judul: 'Masa percobaan pekan pertama', lebar: true, tanpaFokus: true, isi: '', kaki: ' ', pasang: gambar });
}

function lembarCeklisGrup(a, d, selesai) {
  var list = (d.dikeluarkan || []).slice(), o = { jk: list.some(function (p) { return p.jk !== 'P'; }) || !list.length ? 'L' : 'P' }, berubah = false;
  var gambar = function (l) {
    var grup = list.filter(function (p) { return o.jk === 'P' ? p.jk === 'P' : p.jk !== 'P'; });
    var hit = function (jk) { var g = list.filter(function (p) { return jk === 'P' ? p.jk === 'P' : p.jk !== 'P'; }); return g.filter(function (p) { return p.keluarGrup; }).length + '/' + g.length; };
    var sudah = grup.filter(function (p) { return p.keluarGrup; }).length;
    l.$('.lembar-isi').innerHTML =
      '<p class="hint" style="margin:0 2px 12px">Peserta ini sudah dikeluarkan dari kelas di aplikasi. Keluarkan juga dari grup WhatsApp, lalu centang. Centang tersimpan di server, jadi bisa dilanjutkan dari HP lain. Ketuk <b>Pulihkan</b> untuk mengembalikan peserta ke angkatan ini.</p>' +
      (list.length ?
        '<div class="filter" style="margin-bottom:10px"><button data-jk="L" class="' + (o.jk === 'L' ? 'on' : '') + '">Ikhwan · ' + hit('L') + '</button><button data-jk="P" class="' + (o.jk === 'P' ? 'on' : '') + '">Akhawat · ' + hit('P') + '</button></div>' +
        '<div class="kartu" style="padding:12px 14px;margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:6px"><b>Grup ' + (o.jk === 'P' ? 'akhawat' : 'ikhwan') + '</b><span class="hint" style="margin:0">' + sudah + ' dari ' + grup.length + ' sudah</span></div><div class="pc-bilah"><i style="width:' + (grup.length ? Math.round(sudah / grup.length * 100) : 0) + '%"></i></div></div>' +
        (grup.length ? '<div class="kartu adm-grup">' + grup.map(function (p) {
          var nomor = p.waGrup || p.wa;
          return '<div class="pc-baris' + (p.keluarGrup ? ' sudah' : '') + '" style="cursor:default"><button class="btn-ikon" data-cek="' + h(p.pid) + '" aria-label="Tandai sudah dikeluarkan dari grup" style="padding:0;width:32px;height:32px">' + cbHtml(!!p.keluarGrup) + '</button>' +
            '<span><b>' + h(p.nama) + '</b><small>' + h(fWa(nomor)) + (p.waGrup ? ' (nomor di grup)' : '') + (p.tahan ? ' · ditahan ' + p.tahan + ' angkatan' : '') + '</small></span>' +
            '<button class="btn-ikon" data-salin-no="' + h(nomor) + '" aria-label="Salin nomor">' + ik('salin') + '</button>' +
            '<button class="btn btn-garis btn-kecil" data-pulih="' + h(p.pid) + '" style="flex:none">Pulihkan</button></div>';
        }).join('') + '</div>' : '<p class="hint" style="margin:6px 2px">Tidak ada peserta ' + (o.jk === 'P' ? 'akhawat' : 'ikhwan') + ' yang dikeluarkan.</p>')
        : '<p class="hint" style="margin:6px 2px">Belum ada peserta yang dikeluarkan dari angkatan ini.</p>');
    l.$$('[data-jk]').forEach(function (b) { b.onclick = function () { o.jk = b.dataset.jk; gambar(l); }; });
    l.$$('[data-salin-no]').forEach(function (b) { b.onclick = function () { salin(fWa(b.dataset.salinNo)); }; });
    l.$$('[data-pulih]').forEach(function (b) {
      b.onclick = function () {
        var p = list.filter(function (x) { return x.pid === b.dataset.pulih; })[0]; if (!p) return;
        konfirmasi({ judul: 'Pulihkan ' + h(p.nama) + '?', pesan: 'Ia kembali aktif di ' + h(a.nama) + ' dan melanjutkan dari progres terakhirnya. Penahanan pendaftarannya ikut dicabut. Setelah ini, masukkan lagi ke grup WhatsApp.', ya: 'Pulihkan' }).then(function (y) {
          if (!y) return;
          proses(b, function () { return call('adminPulihkan', { pid: p.pid }); }).then(function () {
            list = list.filter(function (x) { return x.pid !== p.pid; }); berubah = true; gambar(l);
            toast(p.nama + ' dipulihkan ke ' + a.nama, 'sukses');
          }, function (e) { toast(e.message, 'galat'); });
        });
      };
    });
    l.$$('[data-cek]').forEach(function (b) {
      b.onclick = function () {
        var p = list.filter(function (x) { return x.pid === b.dataset.cek; })[0]; if (!p) return;
        var lama = p.keluarGrup; p.keluarGrup = lama ? 0 : Date.now(); berubah = true; gambar(l);
        call('adminKeluarGrup', { pid: p.pid, sudah: !lama }).catch(function (e) { p.keluarGrup = lama; gambar(l); toast(e.message, 'galat'); });
      };
    });
    var s = l.$('[data-salin-semua]'); if (s) s.disabled = !grup.length;
  };
  lembar({ judul: 'Keluarkan dari grup WA', lebar: true, tanpaFokus: true, isi: '',
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" data-salin-semua>' + ik('salin', 'mini') + 'Salin nama &amp; nomor</button>',
    saatTutup: function () { if (berubah && selesai) { delete S.cache; hapusLokal(); selesai(); } },
    pasang: function (l) {
      gambar(l);
      l.$('[data-salin-semua]').onclick = function () {
        var g = list.filter(function (p) { return (o.jk === 'P' ? p.jk === 'P' : p.jk !== 'P') && !p.keluarGrup; });
        if (!g.length) return toast('Semua di grup ini sudah dicentang.', 'sukses');
        salin(g.map(function (p) { return p.nama + ' — ' + fWa(p.waGrup || p.wa); }).join('\n'));
      };
    } });
}

/* ================= sisi peserta =================
   Kartu peringatan masa percobaan (Kamis–Sabtu pekan 1, hanya bila belum ada tes harian yang dikerjakan; server: beranda.percobaan),
   dan lapor nomor WA lain yang dipakai di grup (server: waGrupSimpan) supaya mention admin tetap sampai. */
function kartuPercobaan(d) {
  if (!d.percobaan) return '';
  return '<div class="kartu kartu-percobaan"><div style="display:flex;gap:12px;align-items:flex-start"><span class="inisial kotak" style="background:var(--oranye-muda);color:#9A4D00">' + ik('jam') + '</span>' +
    '<div style="flex:1;min-width:0"><b style="display:block;font-size:15px">Masa percobaan berakhir ' + h(d.percobaan.batasLabel) + '</b>' +
    '<p class="hint" style="margin:4px 0 0;line-height:1.55">Anda belum mengerjakan satu pun tes harian. Peserta yang sampai batas itu belum mengerjakan tes harian bisa dikeluarkan dari kelas dan grup. Cukup satu tes harian untuk lolos; mulai dari kartu "Hari ini" di bawah.</p></div></div></div>';
}
function tautanWaGrup(d) {
  var lain = d.angkatan && d.angkatan.waGrup;
  return '<button class="btn-teks-kecil" id="b-wa-grup" style="display:block;margin:8px auto 0">' + (lain ? 'Nomor di grup: ' + h(waRapi(lain)) + ' · ubah' : 'Terlanjur masuk grup dengan nomor lain?') + '</button>';
}
function lembarWaGrup(d, selesai) {
  var lain = (d.angkatan && d.angkatan.waGrup) || '';
  lembar({ judul: 'Nomor WhatsApp di grup', isi:
    '<p style="color:var(--muted)">Sebaiknya Anda masuk grup dengan nomor yang didaftarkan: <b>' + h(waRapi(S.boot.saya.wa)) + '</b>. Bila terlanjur memakai nomor lain, tulis nomor itu di sini supaya panggilan (mention) admin tetap sampai.</p>' +
    '<div class="field"><label>Nomor yang ada di grup</label><input class="input" name="wa" inputmode="tel" placeholder="08…" value="' + h(lain ? '0' + String(lain).replace(/^62/, '') : '') + '"></div>' +
    (lain ? '<p class="hint">Kosongkan bila Anda sudah masuk grup dengan nomor terdaftar.</p>' : ''),
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) {
      l.$('[data-ok]').onclick = function () {
        var wa = l.$('[name=wa]').value;
        proses(this, function () { return call('waGrupSimpan', { pid: d.id, wa: wa }); }).then(function (r) {
          l.tutup(true); if (S.beranda && S.beranda.angkatan) S.beranda.angkatan.waGrup = r.waGrup; hapusLokal();
          toast(r.waGrup ? 'Tersimpan. Admin akan memanggil nomor itu di grup.' : 'Tersimpan. Admin memakai nomor terdaftar.', 'sukses'); if (selesai) selesai();
        }, function () {});
      };
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.kartu-percobaan{border-color:#F5C89A;background:#FFFBF6;margin-bottom:12px}' +
    '.nomor-grup{display:flex;gap:10px;align-items:flex-start;border:1.6px solid var(--merek);background:var(--merek-muda);border-radius:14px;padding:12px 14px;margin:-4px 0 14px;color:var(--merek-tua)}' +
    '.nomor-grup>.i{flex:none;width:20px;height:20px;margin-top:2px}.nomor-grup b{display:block;font-size:14px;line-height:1.4}.nomor-grup span{display:block;font-size:13px;line-height:1.55;color:var(--ink);margin-top:4px}' +
    '.cek-grup{display:flex;gap:10px;align-items:flex-start;padding:12px;border:1px solid var(--garis);border-radius:12px;margin:14px 0 10px;font-size:13.5px;line-height:1.5;cursor:pointer}' +
    '.cek-grup input{flex:none;width:20px;height:20px;margin:1px 0 0;accent-color:var(--merek)}';
  document.head.appendChild(st);
})();
