/* ================= pesan harian grup WhatsApp (admin) ================= */
/* Admin menyalin pesan yang sudah disiapkan lalu menempelkannya di grup. Placeholder diisi di sini. */
var PH_PESAN = [['{sapaan}', 'sapaan (mis. Ikhwah wa akhawat fillah)'], ['{kelas}', 'nama kelas'], ['{angkatan}', 'nama angkatan'], ['{bab}', 'nomor bab hari itu'], ['{bab_judul}', '“Bab 3: judul” (atau “Bab 3” bila judul kosong)'], ['{judul}', 'judul bab'], ['{jumlah_bab}', 'jumlah bab kelas'], ['{pekan}', 'nomor pekan'],
  ['{cakupan}', 'cakupan tes pekanan'], ['{link}', 'tautan aplikasi'], ['{link_unit}', 'tautan langsung ke bab/tes hari itu'], ['{mulai}', 'tanggal mulai'], ['{jam}', 'jam rilis'],
  ['{tgl_ujian}', 'tanggal ujian'], ['{akhir_normal}', 'akhir masa normal'], ['{akhir_toleransi}', 'akhir masa toleransi'], ['{sisa_toleransi}', 'sisa hari toleransi']];
function urlApp() { return location.origin + location.pathname; }
function isiPesan(teks, slot, g, sapaan) {
  var j = g.jadwal, nilai = {
    sapaan: sapaan, bab_judul: slot.bab ? 'Bab ' + slot.bab + (slot.judul && !/^bab\s*\d+$/i.test(slot.judul.trim()) ? ': ' + slot.judul : '') : '', kelas: g.angkatan.kelas, angkatan: g.angkatan.nama, bab: slot.bab, judul: slot.judul, pekan: slot.pekan, cakupan: slot.cakupan,
    jumlah_bab: slot.jumlahBab ? String(slot.jumlahBab) : '', link: urlApp(), link_unit: slot.unit ? urlApp() + '?u=' + encodeURIComponent(slot.unit) : urlApp(), mulai: j.mulai, jam: j.jam, tgl_ujian: j.tglUjian,
    akhir_normal: j.akhirNormal, akhir_toleransi: j.akhirToleransi, sisa_toleransi: slot.sisaToleransi === '' ? '' : String(slot.sisaToleransi)
  };
  return String(teks || '').split('\n').filter(function (b) {
    var m = b.match(/\{([a-z_]+)\}/g) || [];
    return m.every(function (x) { var k = x.slice(1, -1); return !(k in nilai) || String(nilai[k] || '') !== ''; });
  }).join('\n').replace(/\{([a-z_]+)\}/g, function (x, k) { return k in nilai ? String(nilai[k]) : x; }).replace(/\n{3,}/g, '\n\n').trim();
}
/** Pratinjau ala WhatsApp: *tebal*, _miring_, baris Arab rata kanan. */
function htmlPesanWa(t) {
  return t.split('\n').map(function (b) {
    var ar = /[؀-ۿ]/.test(b) && !/[a-zA-Z]{3}/.test(b);
    var x = h(b).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|\s)_([^_\n]+)_/g, '$1<i>$2</i>').replace(/(https?:\/\/[^\s<]+)/g, '<span class="pw-link">$1</span>');
    return '<div' + (ar ? ' class="pw-ar" dir="rtl"' : '') + '>' + (x || '&nbsp;') + '</div>';
  }).join('');
}
function salinDanBuka(teks, link) {
  salinLama(teks);
  try { if (navigator.clipboard) navigator.clipboard.writeText(teks).catch(function () {}); } catch (e) {}
  if (link) { window.open(link, '_blank', 'noopener'); toast('Pesan disalin. Tempel di grup, lalu kirim.', 'sukses'); }
  else toast('Pesan disalin', 'sukses');
}
var PESAN_DATA = null;
function sapaanPesan(d) { return d.sapaan || 'Ikhwah wa akhawat fillah'; }
function jamKirim(ms) { var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2); }

/** Kartu ringkas di Beranda admin: satu kartu per angkatan yang punya pesan hari ini; isi lengkapnya di "Baca / ubah". */
function muatPesanHari(box) {
  if (!box) return;
  call('adminPesanGrup', {}).then(function (d) { PESAN_DATA = d; gambarPesanHari(box, d); }, function () { box.innerHTML = ''; });
}
function gambarPesanHari(box, d) {
  var semua = function (g, i) { return '<button class="btn-teks-kecil" data-pesan-semua="' + i + '">Semua pesan (' + g.jadwal.slot.length + ')</button>'; };
  var hariIni = function (g) { return g.jadwal.slot.filter(function (x) { return x.tgl === d.hariIni; })[0]; };
  box.innerHTML = d.angkatan.map(function (g, i) {
    var hari = hariIni(g), berikut = g.jadwal.slot.filter(function (x) { return x.tgl > d.hariIni; })[0], nama = h(g.angkatan.nama);
    if (!hari) return berikut ? '<div class="kartu kartu-pesan"><div class="pr-kepala"><b>Pesan grup ' + nama + '</b>' + semua(g, i) + '</div><p class="hint" style="margin:0">Tidak ada pesan hari ini. Berikutnya ' + h(berikut.label) + '.</p></div>' : '';
    var t = hari.terkirim.G;
    return '<div class="kartu kartu-pesan"><div class="pr-kepala"><b>Pesan grup hari ini</b>' + semua(g, i) + '</div>' +
      '<p class="hint" style="margin:0 0 12px">' + nama + ' · ' + h(hari.jenis) + ' · ' + (t ? '<span style="color:var(--hijau);font-weight:600">terkirim ' + jamKirim(t) + '</span>' : 'belum dikirim') + '</p>' +
      '<div class="pr-aksi"><button class="btn ' + (t ? 'btn-garis' : 'btn-utama') + '" data-pesan-kirim="' + i + '">' + (t ? 'Kirim lagi' : 'Kirim ke grup') + '</button><button class="btn btn-garis" data-pesan-buka="' + i + '">Baca / ubah</button></div></div>';
  }).join('');
  var segar = function () { if (document.body.contains(box)) gambarPesanHari(box, d); };
  $$('[data-pesan-semua]', box).forEach(function (b) { b.onclick = function () { lembarSemuaPesan(d.angkatan[+b.dataset.pesanSemua], d, function () { muatPesanHari(box); }); }; });
  $$('[data-pesan-buka]', box).forEach(function (b) { b.onclick = function () { var g = d.angkatan[+b.dataset.pesanBuka]; lembarPesan(g, hariIni(g), d, segar); }; });
  $$('[data-pesan-kirim]', box).forEach(function (b) {
    b.onclick = function () {
      var g = d.angkatan[+b.dataset.pesanKirim], slot = hariIni(g);
      window.open('https://wa.me/?text=' + encodeURIComponent(isiPesan(slot.teks, slot, g, sapaanPesan(d))), '_blank', 'noopener');
      if (!slot.terkirim.G) proses(b, function () { return call('adminPesanTandai', { angkatanId: g.angkatan.id, kunci: slot.kunci, jk: 'G', kirim: true }); }).then(function (r) { slot.terkirim.G = r.waktu; segar(); }, function () {});
    };
  });
}
function tombolKirim(g, slot, i) {
  var v = i + '|' + slot.kunci + '|G', t = slot.terkirim.G;
  return '<div class="baris-kirim"><button class="btn btn-wa btn-kecil" data-kirim="' + v + '">' + ik('pesan', 'mini') + '<span>Kirim ke grup</span></button>' +
    '<button class="btn btn-kecil tombol-salin" data-salin-pesan="' + v + '" aria-label="Salin teks">' + ik('salin', 'mini') + '</button>' +
    '<button class="btn btn-kecil tanda-kirim' + (t ? ' on' : '') + '" data-tandai-kirim="' + v + '" aria-label="Tandai terkirim">' + ik('centang', 'mini') + '</button></div>' +
    '<p class="hint ket-kirim">' + ketKirim(slot) + '</p>';
}
function ketKirim(slot) {
  var t = slot.terkirim.G;
  return t ? 'Terkirim pukul ' + jamKirim(t) + '. Ketuk ✓ untuk membatalkan tanda.' : '"Kirim ke grup" membuka WhatsApp dengan pesan terisi. Pilih grup ikhwan dan akhawat sekaligus, lalu kirim. Tanda terkirim tercatat otomatis.';
}
function pasangKirim(root, d, segar) {
  var cari = function (v) { var p = v.split('|'), g = d.angkatan[+p[0]]; return { g: g, slot: g.jadwal.slot.filter(function (x) { return x.kunci === p[1]; })[0], jk: p[2] }; };
  var tandai = function (v, kirim, b) {
    var c = cari(v); b = b || root.querySelector('[data-tandai-kirim="' + v + '"]');
    if (!b) return;
      proses(b, function () { return call('adminPesanTandai', { angkatanId: c.g.angkatan.id, kunci: c.slot.kunci, jk: c.jk, kirim: kirim }); }).then(function (r) {
        if (kirim) c.slot.terkirim[c.jk] = r.waktu; else delete c.slot.terkirim[c.jk];
        b.classList.toggle('on', kirim); b.innerHTML = ik('centang', 'mini');
        var ket = b.closest('.baris-kirim').parentNode.querySelector('.ket-kirim'); if (ket) ket.textContent = ketKirim(c.slot);
      }, function () {});
  };
  $$('[data-kirim]', root).forEach(function (b) {
    b.onclick = function () {
      var c = cari(b.dataset.kirim);
      window.open('https://wa.me/?text=' + encodeURIComponent(isiPesan(c.slot.teks, c.slot, c.g, sapaanPesan(d))), '_blank', 'noopener');
      if (!c.slot.terkirim[c.jk]) tandai(b.dataset.kirim, true);
    };
  });
  $$('[data-salin-pesan]', root).forEach(function (b) {
    b.onclick = function () { var c = cari(b.dataset.salinPesan); salinDanBuka(isiPesan(c.slot.teks, c.slot, c.g, sapaanPesan(d)), ''); };
  });
  $$('[data-tandai-kirim]', root).forEach(function (b) {
    b.onclick = function () { var c = cari(b.dataset.tandaiKirim); tandai(b.dataset.tandaiKirim, !c.slot.terkirim[c.jk], b); };
  });
}

/** Daftar semua pesan satu angkatan, urut tanggal. */
function lembarSemuaPesan(g, d, segar) {
  var ubah = false, s = g.jadwal.slot;
  var isi = function () {
    return '<p class="hint" style="margin-bottom:10px">Pesan disiapkan untuk setiap hari masa normal, lalu Senin dan Kamis selama masa toleransi. Tidak wajib dikirim semua; hari yang terlewat tidak apa-apa.</p>' +
      '<div class="info" style="margin-bottom:12px">' + ik('pesan') + '<span>Sapaan: <b>' + h(sapaanPesan(d)) + '</b>. <button class="btn-teks-kecil" data-ubah-sapaan>Ubah</button></span></div>' +
      '<div class="daftar-soal">' + s.map(function (x, i) {
        var lewat = x.tgl < d.hariIni, kini = x.tgl === d.hariIni;
        var tanda = x.terkirim.G ? '<span class="chip hijau">Terkirim ✓</span>' : '';
        return '<button class="baris-soal" data-slot="' + i + '"' + (lewat && !kini ? ' style="opacity:.62"' : '') + '><span class="isi"><b style="font-size:14px">' + h(x.label) + (kini ? ' <span class="chip aksen">Hari ini</span>' : '') + '</b><small>' + h(x.jenis) + (x.bab && x.judul && !/^bab\s*\d+$/i.test(x.judul) ? ': ' + h(x.judul) : '') + (x.diubah ? ' · diubah' : '') + '</small>' +
          (tanda ? '<span style="display:flex;gap:4px;margin-top:4px">' + tanda + '</span>' : '') + '</span>' + ik('kanan', 'mini') + '</button>';
      }).join('') + '</div>';
  };
  lembar({ judul: 'Pesan grup · ' + g.angkatan.nama, lebar: true, tanpaFokus: true, isi: '<div id="isi-semua-pesan">' + isi() + '</div>',
    kaki: '<button class="btn btn-utama" data-batal>Selesai</button>',
    saatTutup: function () { if (ubah && segar) segar(); },
    pasang: function (l) {
      var pasang = function () {
        l.$$('[data-slot]').forEach(function (b) { b.onclick = function () { lembarPesan(g, s[+b.dataset.slot], d, function () { ubah = true; l.$('#isi-semua-pesan').innerHTML = isi(); pasang(); }); }; });
        l.$('[data-ubah-sapaan]').onclick = function () { lembarSapaan(d, function () { ubah = true; l.$('#isi-semua-pesan').innerHTML = isi(); pasang(); }); };
      };
      pasang();
      var t = l.$('.chip.aksen'); if (t) setTimeout(function () { t.closest('.baris-soal').scrollIntoView({ block: 'center' }); }, 250);
    } });
}
function lembarSapaan(d, selesai) {
  lembar({ judul: 'Sapaan di pesan grup', isi: '<form>' + fld('Sapaan', 'sapaan', sapaanPesan(d), { wajib: 1 }) + '<p class="hint">Menggantikan {sapaan} di setiap pesan, untuk grup ikhwan maupun akhawat.</p></form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) {
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form')); if (!x.sapaan) return toast('Isi sapaan.', 'galat');
        proses(this, function () { return call('adminPengaturanSimpan', x); }).then(function () { d.sapaan = x.sapaan; l.tutup(true); toast('Sapaan tersimpan', 'sukses'); if (selesai) selesai(); }, function () {});
      };
    } });
}
/** Satu pesan: pratinjau per grup, salin & buka, tandai terkirim, ubah teks. */
function lembarPesan(g, slot, d, selesai) {
  if (!slot) return;
  var jk = 'L', i = d.angkatan.indexOf(g), berubah = false;
  var gambar = function (l) {
    l.$('#pw-isi').innerHTML = htmlPesanWa(isiPesan(slot.teks, slot, g, sapaanPesan(d)));
  };
  lembar({ judul: slot.label, lebar: true, tanpaFokus: true,
    isi: '<div class="pesan-sub" style="margin-bottom:10px">' + h(slot.jenis) + (slot.bab && slot.judul && !/^bab\s*\d+$/i.test(slot.judul) ? ': ' + h(slot.judul) : '') + (slot.diubah ? ' · teks sudah diubah' : '') + '</div>' +
      '<div class="pratinjau-wa" id="pw-isi"></div><div id="pw-kirim" style="margin-top:12px">' + tombolKirim(g, slot, i) + '</div>',
    kaki: '<button class="btn btn-garis" data-ubah-teks>' + ik('pensil', 'mini') + 'Ubah teks</button><button class="btn btn-utama" data-batal>Tutup</button>',
    saatTutup: function () { if (selesai) selesai(); },
    pasang: function (l) {
      gambar(l);
      pasangKirim(l.el, d, null);
      l.$('[data-ubah-teks]').onclick = function () { lembarUbahPesan(g, slot, function () { berubah = true; gambar(l); }); };
    } });
}
function lembarUbahPesan(g, slot, selesai) {
  lembar({ judul: 'Ubah pesan · ' + slot.label, lebar: true,
    isi: '<form>' + fld('Isi pesan', 'teks', slot.teks, { tipe: 'textarea', kelas: 'ta-pesan' }) +
      '<p class="hint">Format WhatsApp: *tebal*, _miring_. Perubahan berlaku untuk pesan "' + h(slot.jenis) + '" di semua angkatan kelas ini. Baris yang berisi kode kosong (misalnya {judul} belum diisi) otomatis tidak ikut terkirim.</p>' +
      '<div class="sub-judul">Kode yang bisa dipakai</div><div class="chip-ph">' + PH_PESAN.map(function (p) { return '<button type="button" class="chip" data-ph="' + p[0] + '" title="' + h(p[1]) + '">' + p[0] + '</button>'; }).join('') + '</div></form>',
    kaki: (slot.diubah ? '<button class="btn btn-teks" data-bawaan style="margin-right:auto">Kembalikan bawaan</button>' : '') + '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) {
      var ta = l.$('[name=teks]');
      l.$$('[data-ph]').forEach(function (b) { b.onclick = function () { var a = ta.selectionStart || ta.value.length; ta.value = ta.value.slice(0, a) + b.dataset.ph + ta.value.slice(ta.selectionEnd || a); ta.focus(); ta.selectionStart = ta.selectionEnd = a + b.dataset.ph.length; }; });
      l.$('[data-ok]').onclick = function () {
        var teks = ta.value.trim(); if (!teks) return toast('Isi pesan tidak boleh kosong.', 'galat');
        proses(this, function () { return call('adminPesanSimpan', { kelasId: g.angkatan.kelasId, kunci: slot.kunci, teks: teks }); }).then(function () { slot.teks = teks; slot.diubah = true; l.tutup(true); toast('Pesan tersimpan', 'sukses'); selesai(); }, function () {});
      };
      if (l.$('[data-bawaan]')) l.$('[data-bawaan]').onclick = function () {
        proses(this, function () { return call('adminPesanSimpan', { kelasId: g.angkatan.kelasId, kunci: slot.kunci, bawaan: true }); }).then(function () {
          return call('adminPesanGrup', { angkatanId: g.angkatan.id }).then(function (r) { var b = r.angkatan[0].jadwal.slot.filter(function (x) { return x.kunci === slot.kunci; })[0]; slot.teks = b.teks; slot.diubah = false; l.tutup(true); toast('Teks bawaan dipulihkan', 'sukses'); selesai(); });
        }, function () {});
      };
    } });
}

/* ---------- tautan langsung ke bab/tes: ?u=<unitId> ---------- */
mulai = (function (asli) {
  return function () {
    var m = location.search.match(/[?&]u=([^&]+)/);
    if (m) { try { store.set('kho_unit', decodeURIComponent(m[1])); } catch (e) {} history.replaceState(null, '', location.pathname); }
    return asli();
  };
})(mulai);
muatBoot = (function (asli) {
  return function () { var r = asli.apply(this, arguments); return r && r.then ? r.then(function (x) { bukaUnitTunda(0); return x; }) : r; };
})(muatBoot);
function bukaUnitTunda(n) {
  var id = store.get('kho_unit');
  if (!id || !S.token || !S.boot || isAdmin()) return;
  if (!S.beranda || !S.beranda.units) { if (n < 20) setTimeout(function () { bukaUnitTunda(n + 1); }, 400); return; }
  store.del('kho_unit');
  var u = S.beranda.units.filter(function (x) { return x.id === id; })[0];
  if (u) setTimeout(function () { bukaUnit(id); }, 300); else buka('materi');
}
