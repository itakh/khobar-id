
/* ================= KHOBAR Plus (2 Jan 2027) =================
   Tambahan berbayar opsional di kelas gratis. Server: plusInfo, plusKirim, plusUnduh, adminPlus, adminPlusBukti, adminPlusUbah, adminPlusAtur.
   Peserta: d.plus = null (belum dibuka / server lama) | { status: ''|menunggu|aktif|ditolak, harga }. Selama null, tidak ada yang tampil. */
IK.plus = '<path d="m4 8 4 3.5L12 5l4 6.5L20 8l-1.5 9.5h-13Z"/>'; /* mahkota: pilihan Ustadz, sengaja beda dari bintang testimoni */
var NAMA_JENIS = { rangkuman: 'Rangkuman', worksheet: 'Worksheet', kunci: 'Kunci worksheet' };
var KET_KUNCI = 'Kunci worksheet hanya berisi jawaban worksheet, <b>bukan</b> jawaban tes harian, tes pekanan, atau ujian akhir.';
var LABEL_PLUS = { menunggu: ['Menunggu verifikasi', 'aksen'], aktif: ['Aktif', 'hijau'], ditolak: ['Bukti ditolak', 'merah'] };
function chipPlus(s) { var x = LABEL_PLUS[s]; return x ? '<span class="chip ' + x[1] + '">' + x[0] + '</span>' : ''; }

/* ---------- Beranda: kartu + ikon di Menu kelas ---------- */
function kartuPlus(d) {
  var p = d.plus; if (!p || p.status === 'aktif') return '';
  if (p.status === 'menunggu') return '<button type="button" class="kartu plus-status" data-plus>' + ik('jam') + '<span><b>Pembayaran Plus sedang diperiksa</b><small>Plus aktif setelah diverifikasi admin.</small></span>' + ik('kanan', 'mini') + '</button>';
  if (p.status === 'ditolak') return '<button type="button" class="kartu plus-status tolak" data-plus>' + ik('awas') + '<span><b>Bukti transfer Plus perlu dikirim ulang</b><small>Ketuk untuk melihat alasannya.</small></span>' + ik('kanan', 'mini') + '</button>';
  try { if (sessionStorage.getItem('kho_plus_tutup')) return ''; } catch (e) {}
  return '<section class="plus-kartu"><button type="button" class="pb-tutup" data-plus-tutup aria-label="Sembunyikan">' + ik('x') + '</button><small>OPSIONAL</small><b>KHOBAR Plus</b>' +
    '<p>Materi terbuka lebih awal, rangkuman dan worksheet PDF, serta Google Meet.</p><div><span>' + rupiah(p.harga) + ' <i>sekali bayar</i></span><button type="button" class="pb-tombol" data-plus>Lihat contohnya</button></div></section>';
}
menuKelas = (function (asli) {
  return function (d) {
    var t = asli(d); if (!d.plus) return t;
    return t.replace('<div class="ma-kisi">', '<div class="ma-kisi"><button type="button" class="ma-item" data-plus><span class="ma-ikon ma-emas">' + ik('plus') + '</span><span class="ma-teks">Plus</span></button>');
  };
})(menuKelas);
gambarBerandaA = (function (asli) {
  return function (el, d) {
    asli(el, d); if (!d.plus) return;
    var t = kartuPlus(d), tempat = $('.ringkas-a', el); if (t && tempat) tempat.insertAdjacentHTML('afterend', t);
    $$('[data-plus]', el).forEach(function (b) { b.onclick = function () { lembarPlus(d, function () { hapusLokal(); VIEW.beranda(el); }); }; });
    var x = $('[data-plus-tutup]', el); if (x) x.onclick = function () { try { sessionStorage.setItem('kho_plus_tutup', '1'); } catch (e) {} $('.plus-kartu', el).remove(); };
  };
})(gambarBerandaA);
gambarUnitB = (function (asli) {
  return function (el, d) {
    asli(el, d); if (!d.plus || d.plus.status !== 'aktif' || (d.fase !== 'aktif' && d.fase !== 'toleransi')) return;
    var c = $('.mb-catatan', el); if (c) c.innerHTML = '<b>Plus aktif.</b> Semua materi sudah terbuka. Tes tetap terbuka sesuai jadwal pukul ' + h(String(d.aturan.jamRilis).replace(':', '.')) + ' WIB dan dikerjakan berurutan.';
  };
})(gambarUnitB);

/* ---------- unduh PDF ---------- */
function pasangUnduhPlus(l, pid) {
  l.$$('[data-pdf]').forEach(function (b) {
    b.onclick = function () {
      var x = b.dataset.pdf.split('|');
      proses(b, function () { return call('plusUnduh', { pid: pid, bab: +x[0], jenis: x[1] }); }).then(function (r) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(b64Blob(r.b64, 'application/pdf')); a.download = r.nama; a.target = '_blank'; a.rel = 'noopener';
        a.className = b.className + ' sudah'; a.textContent = '✓ ' + NAMA_JENIS[x[1]]; a.setAttribute('aria-label', 'Simpan lagi ' + r.nama);
        b.replaceWith(a); a.click(); toast('PDF siap. Ketuk tombolnya lagi bila belum tersimpan.', 'sukses');
      }, function () {});
    };
  });
}
function barisPdf(b) {
  return '<div class="plus-bab"><span><small>Bab ' + b.bab + '</small><b>' + h(b.judul || 'Bab ' + b.bab) + '</b></span><div>' + b.jenis.map(function (j) {
    return '<button type="button" class="btn btn-garis btn-kecil" data-pdf="' + b.bab + '|' + j + '" aria-label="Unduh ' + NAMA_JENIS[j] + ' Bab ' + b.bab + '">' + NAMA_JENIS[j] + '</button>';
  }).join('') + '</div></div>';
}
function rentangBab(list) {
  var n = list.map(function (b) { return b.bab; }); if (!n.length) return '';
  return n.length > 1 && n[n.length - 1] - n[0] === n.length - 1 ? 'Bab ' + n[0] + '–' + n[n.length - 1] : 'Bab ' + n.join(', ');
}

/* ---------- lembar Plus ---------- */
function lembarPlus(d, ulang) {
  lembar({ judul: 'KHOBAR Plus', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:30vh"><div><div class="spin"></div>Memuat…</div></div>', pasang: function (l) {
    var isi = l.$('.lembar-isi');
    call('plusInfo', { pid: d.id }).then(function (p) {
      if (!document.body.contains(l.el)) return;
      isi.innerHTML = p.status === 'aktif' ? isiPlusAktif(d, p) : isiTawaranPlus(d, p);
      pasangUnduhPlus(l, d.id); pasangSalinRek(l.el);
      var k = l.$('#b-plus-kirim'); if (!k) return;
      k.onclick = function () {
        var f = l.$('#in-plus').files[0]; if (!f) return toast('Pilih foto bukti transfer dulu.', 'galat');
        if (!l.$('#in-plus-setuju').checked) return toast('Centang dulu pernyataan di atas tombol.', 'galat');
        var catatan = l.$('[name=catatanPlus]').value;
        proses(k, function () { return gambarKecil(f, 1400, 'image/jpeg', .72).then(function (data) { return call('plusKirim', { pid: d.id, data: data, catatan: catatan, setuju: true }); }); })
          .then(function () { l.tutup(true); toast('Bukti terkirim. Mohon tunggu verifikasi admin.', 'sukses'); ulang(); }, function () {});
      };
    }, function (e) { if (document.body.contains(l.el)) isi.innerHTML = '<div class="galat-blok"><b>Belum bisa dimuat</b><p>' + h(e.message) + '</p></div>'; });
  } });
}
function isiPlusAktif(d, p) {
  return '<div class="info" style="background:var(--hijau-muda);color:#0F5E3F;margin-bottom:16px">' + ik('centang') + '<span><b>Plus Anda aktif.</b> Semua materi sudah bisa dibuka' + (d.fase === 'menunggu' && d.periode ? ' mulai ' + h(d.periode.mulaiLabel) : '') + '. Tes tetap sesuai jadwal.</span></div>' +
    '<div class="sub-judul">Google Meet</div><p class="plus-teks">' + (p.meet.jadwal ? h(p.meet.jadwal) : 'Pertemuan pertama pada pekan kedua kelas. Hari, jam, dan tautannya akan tampil di sini.') + '</p>' + (p.meet.link ? '<a class="btn btn-utama btn-blok" style="margin-bottom:6px" href="' + h(p.meet.link) + '" target="_blank" rel="noopener">' + ik('luar') + 'Masuk Google Meet</a>' : '') +
    '<div class="sub-judul" style="margin-top:18px">PDF per bab</div><p class="hint" style="margin:0 0 4px;line-height:1.6">Diunduh satu per satu, sesuai bab yang sedang dipelajari. ' + KET_KUNCI + '</p>' + (p.bab.length ? p.bab.map(barisPdf).join('') : '<p class="hint">PDF belum tersedia.</p>') +
    '<p class="hint" style="margin-top:12px">Setiap PDF memuat nama Anda. Mohon dipakai sendiri dan tidak dibagikan.</p>';
}
function isiTawaranPlus(d, p) {
  var sampel = p.bab.filter(function (b) { return b.sampel; }), poin = function (ikon, t, s) { return '<li>' + ik(ikon) + '<span><b>' + t + '</b><small>' + s + '</small></span></li>'; };
  var tanya = function (q, a) { return '<details><summary>' + q + '</summary><p>' + a + '</p></details>'; };
  var status = p.status === 'menunggu' ? '<div class="info" style="margin-bottom:16px">' + ik('jam') + '<span><b>Bukti transfer sedang diperiksa.</b> Bila salah kirim, Anda bisa mengirim ulang di bagian bawah.</span></div>' :
    p.status === 'ditolak' ? '<div class="peringatan" style="margin-bottom:16px">' + ik('awas') + '<span><b>Bukti perlu dikirim ulang.</b> ' + h(p.catatan) + '</span></div>' : '';
  return status + '<p class="plus-teks">Kelas, tes, dan sertifikat <b>tetap gratis</b> untuk semua peserta. Plus adalah tambahan bagi yang ingin belajar lebih leluasa.</p>' +
    '<ul class="plus-poin">' + poin('buku', 'Materi terbuka lebih awal', 'Semua audio dan ringkasan bisa dibuka sejak hari pertama. Tes tetap sesuai jadwal.') +
      poin('unduh', 'PDF untuk semua bab', 'Rangkuman, worksheet siap cetak (A4), dan kunci worksheet. Diunduh satu per satu per bab.') +
      poin('grup', 'Google Meet dua pekan sekali', 'Tanya jawab dengan Ustadz selama 1 jam, tanpa rekaman. ' + (p.meet.jadwal ? 'Terdekat: ' + h(p.meet.jadwal.replace(/\.$/, '')) + '.' : 'Mulai pekan kedua kelas.')) + '</ul>' +
    '<div class="plus-tahu"><b>Mohon diketahui sebelum membayar</b><ul><li>Plus <b>tidak termasuk</b> buku maupun ebook <i>Pengantar Ilmu Sharaf</i>. Keduanya dijual terpisah.</li><li>Pembeli buku atau ebook juga <b>tidak otomatis</b> mendapat Plus.</li><li>Kunci yang diberikan adalah <b>kunci worksheet</b>, bukan kunci tes harian, tes pekanan, atau ujian akhir.</li><li>Pembayaran <b>tidak bisa dikembalikan</b>. Silakan coba contohnya dulu.</li></ul></div>' +
    (sampel.length ? '<div class="plus-sampel"><b>Coba dulu contohnya, gratis</b><p class="hint" style="margin:2px 0 0">Ketuk untuk mengunduh. ' + KET_KUNCI + '</p>' + sampel.map(barisPdf).join('') + '</div>' : '') +
    '<div class="plus-harga"><span><b>' + rupiah(p.harga) + '</b><small>sekali bayar untuk ' + h(d.angkatan.nama) + '</small></span></div>' +
    '<div class="plus-tanya">' + tanya('Apakah Plus wajib?', 'Tidak. Tanpa Plus pun Anda bisa menyelesaikan kelas, lulus, dan mendapat sertifikat.') +
      tanya('Apakah Plus memengaruhi nilai?', 'Tidak. Soal, jumlah kesempatan, syarat lulus, dan aturan masa percobaan sama untuk semua peserta.') +
      tanya('Berlaku sampai kapan?', 'Sampai kelas ' + h(d.angkatan.nama) + ' ditutup' + (d.periode ? ', ' + h(d.periode.tolLabel) : '') + '. PDF yang sudah Anda unduh tetap bisa dipakai setelahnya.') +
      tanya('Saya sudah membeli buku atau ebook. Apakah otomatis mendapat Plus?', 'Tidak. Plus, buku, dan ebook adalah tiga hal yang terpisah. Pembeli buku atau ebook diperlakukan sama dengan peserta lainnya.') +
      tanya('Apakah Plus mendapat kunci jawaban tes?', 'Tidak. Kunci yang diberikan hanya untuk mencocokkan worksheet. Tes dikerjakan sendiri, dan pembahasannya terbuka di aplikasi setelah kedua kesempatan dipakai. Ini berlaku sama untuk semua peserta.') +
      tanya('Apakah PDF boleh dibagikan?', 'Mohon dipakai sendiri. Setiap PDF memuat nama pemiliknya.') + '</div>' +
    '<div id="plus-bayar" class="plus-bayar"><b>Cara mengambil Plus</b><p class="hint">1. Transfer ' + rupiah(p.harga) + ' ke salah satu rekening di bawah.<br>2. Kirim foto bukti transfernya di sini.<br>3. Plus aktif setelah admin memeriksanya.</p>' +
      htmlDonasiMetode(p.rekening || {}) + '<div class="field" style="margin-top:12px"><label>Bukti transfer</label><input type="file" accept="image/*" id="in-plus" class="input"></div>' +
      fld('Catatan (opsional)', 'catatanPlus', '', { ph: 'mis. transfer dari rekening a.n. …' }) +
      '<label class="plus-setuju"><input type="checkbox" id="in-plus-setuju"><span>Saya paham bahwa Plus tidak termasuk buku atau ebook, tidak berisi kunci tes, dan pembayarannya tidak bisa dikembalikan.</span></label>' +
      '<button type="button" class="btn btn-utama btn-blok" id="b-plus-kirim">' + ik('unggah') + (p.status ? 'Kirim ulang bukti' : 'Kirim bukti transfer') + '</button></div>';
}

/* ---------- admin: Lainnya → Penjualan → KHOBAR Plus ---------- */
SUB_LAINNYA.plus = 'KHOBAR Plus';
VIEW.lainnya = (function (asli) {
  return function (el) {
    asli(el); var bk = $('[data-ln-buku]', el); if (!bk) return;
    var n = (S.adminRingkas || {}).plusMenunggu;
    bk.insertAdjacentHTML('afterend', '<button class="adm-baris" data-ln-plus><span class="adm-kotak">' + ik('plus') + '</span><span class="adm-baris-isi"><b>KHOBAR Plus</b><small>' + (n ? n + ' pembayaran menunggu verifikasi' : 'Pembayaran, harga, folder PDF, Google Meet') + '</small></span>' + ik('kanan', 'mini') + '</button>');
    $('[data-ln-plus]', el).onclick = function () { buka('plus'); };
  };
})(VIEW.lainnya);
gambarTindakan = (function (asli) {
  return function (box, o) {
    asli(box, o); var n = o.d && o.d.plusMenunggu; if (!n || !box) return;
    var t = '<button class="adm-baris br-kerja" data-tindak-plus><b class="br-n oranye">' + n + '</b><span class="adm-baris-isi"><b>pembayaran Plus menunggu</b><small>Periksa bukti transfer</small></span>' + ik('kanan', 'mini') + '</button>', g = $('.adm-grup', box);
    if (g) g.insertAdjacentHTML('afterbegin', t); else box.innerHTML = '<div class="kartu adm-grup">' + t + '</div>';
    $('[data-tindak-plus]', box).onclick = function () { S.tabPlus = 'menunggu'; buka('plus'); };
  };
})(gambarTindakan);
VIEW.plus = function (el) {
  if (!isAdmin()) return buka('beranda');
  el.innerHTML = '<button class="btn btn-teks btn-kecil" id="b-ke-lainnya" style="margin:-4px 0 6px -8px">' + ik('kiri', 'mini') + 'Lainnya</button><div id="isi-plus"></div>';
  $('#b-ke-lainnya', el).onclick = function () { buka('lainnya'); };
  var ulang = function () { hapusLokal(); VIEW.plus(el); };
  muatSegar($('#isi-plus', el), 'adminPlus', {}, function (d) {
    var isi = $('#isi-plus', el), a = d.atur, n = function (s) { return d.daftar.filter(function (x) { return x.status === s; }); }, aktif = n('aktif');
    var tab = S.tabPlus || (n('menunggu').length ? 'menunggu' : 'aktif'), list = n(tab), bab = {};
    d.berkas.forEach(function (f) { (bab[f.bab] = bab[f.bab] || []).push(f.jenis); });
    var nomor = Object.keys(bab).map(Number).sort(function (x, y) { return x - y; }), kurang = nomor.filter(function (b) { return bab[b].length < 3; });
    isi.innerHTML = '<div class="kartu"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div style="min-width:0"><b style="font-size:15px">' + rupiah(a.harga) + ' per angkatan</b><div class="hint" style="margin-top:4px;line-height:1.7">' +
        (a.aktif ? '<span class="chip hijau">Dibuka</span> tampil di Beranda peserta' : '<span class="chip">Belum dibuka</span> peserta belum melihat apa pun') +
        '<br>PDF: ' + (d.galatFolder ? '<span style="color:var(--merah)">' + h(d.galatFolder) + '</span>' : nomor.length ? h(rentangBab(nomor.map(function (b) { return { bab: b }; }))) + (kurang.length ? ', belum lengkap: Bab ' + kurang.join(', ') : ' lengkap') : 'belum ada') +
        '<br>Contoh gratis: ' + (a.sampel.length ? 'Bab ' + a.sampel.join(', ') : 'tidak ada') + '<br>Google Meet: ' + (a.meetJadwal ? h(a.meetJadwal) : 'jadwal belum diisi') + (a.meetLink ? '' : ' · tautan belum diisi') + '</div></div>' +
        '<button class="btn btn-garis btn-kecil" data-atur-plus>' + ik('gir', 'mini') + 'Atur</button></div></div>' +
      '<div class="kartu adm-angka-grid testi-angka"><div class="adm-angka"><small>Aktif</small><b>' + aktif.length + '</b><span>peserta</span></div><div class="adm-angka"><small>Menunggu</small><b>' + n('menunggu').length + '</b><span>bukti</span></div><div class="adm-angka"><small>Uang masuk</small><b style="font-size:17px">' + rupiah(aktif.reduce(function (s, x) { return s + x.harga; }, 0)) + '</b><span>yang aktif</span></div></div>' +
      '<div class="tab-seg" style="margin:12px 0">' + [['menunggu', 'Menunggu'], ['aktif', 'Aktif'], ['ditolak', 'Ditolak']].map(function (t) { return '<button data-tab-plus="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + ' ' + n(t[0]).length + '</button>'; }).join('') + '</div>' +
      (list.length ? '<div class="kartu adm-grup">' + list.map(function (x) { return '<button class="adm-baris" data-plus-pid="' + h(x.pid) + '"><span class="adm-baris-isi"><b>' + h(x.nama) + '</b><small>' + h(x.angkatan) + ' · ' + (x.jk === 'P' ? 'akhawat' : 'ikhwan') + ' · ' + rupiah(x.harga) + ' · ' + h(tglKecil(x.pada)) + '</small></span>' + chipPlus(x.status) + '</button>'; }).join('') + '</div>' : kosongHtml('plus', 'Tidak ada data di sini', ''));
    $('[data-atur-plus]', isi).onclick = function () { lembarAturPlus(a, ulang); };
    $$('[data-tab-plus]', isi).forEach(function (b) { b.onclick = function () { S.tabPlus = b.dataset.tabPlus; VIEW.plus(el); }; });
    $$('[data-plus-pid]', isi).forEach(function (b) { b.onclick = function () { lembarBuktiPlus(d.daftar.filter(function (x) { return x.pid === b.dataset.plusPid; })[0], ulang); }; });
  });
};
function lembarAturPlus(a, ulang) {
  lembar({ judul: 'Atur KHOBAR Plus', tanpaFokus: true, isi: '<form>' + fld('Penjualan Plus', 'aktif', a.aktif ? '1' : '0', { pilihan: [{ v: '0', t: 'Belum dibuka' }, { v: '1', t: 'Dibuka, tampil di Beranda peserta' }], hint: 'Bila ditutup lagi, peserta yang sudah aktif tetap Plus.' }) +
      fld('Harga sekali bayar', 'harga', a.harga, { mode: 'numeric' }) +
      fld('Tautan folder PDF di Drive', 'folder', a.folder, { ph: 'https://drive.google.com/drive/folders/…', hint: 'Foldernya tetap privat. Nama berkas: PIS-01-rangkuman.pdf, PIS-01-worksheet.pdf, PIS-01-kunci.pdf.' }) +
      fld('Bab contoh gratis', 'sampel', a.sampel.join(', '), { ph: 'mis. 1 atau 1, 2' }) +
      fld('Jadwal Google Meet', 'meetJadwal', a.meetJadwal, { ph: 'mis. Ahad, 17 Januari 2027, 20.00 WIB', hint: 'Dibaca semua peserta.' }) +
      fld('Tautan Google Meet', 'meetLink', a.meetLink, { ph: 'https://meet.google.com/…', hint: 'Hanya tampil untuk peserta Plus yang aktif.' }) + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) { l.$('[data-ok]').onclick = function () { var v = nilaiForm(l.$('form')); proses(this, function () { return call('adminPlusAtur', v); }).then(function () { l.tutup(true); toast('Tersimpan', 'sukses'); ulang(); }, function () {}); }; } });
}
function lembarBuktiPlus(x, ulang) {
  if (!x) return;
  var wa = function (t) { return '<a class="btn btn-wa btn-blok" style="margin-top:12px" href="' + h(waLink(x.wa, t)) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Kabari lewat WA</a>'; }, salam = 'Assalamu’alaikum, ' + x.nama + '.\n\n';
  lembar({ judul: x.nama, tanpaFokus: true, isi: '<div class="detail-row"><span>Status</span>' + chipPlus(x.status) + '</div><div class="detail-row"><span>Angkatan</span><b>' + h(x.angkatan) + '</b></div><div class="detail-row"><span>Nominal</span><b>' + rupiah(x.harga) + '</b></div>' + (x.catatan ? '<div class="detail-row"><span>' + (x.status === 'ditolak' ? 'Alasan' : 'Catatan') + '</span><b>' + h(x.catatan) + '</b></div>' : '') +
      '<div class="sub-judul" style="margin-top:14px">Bukti transfer</div><div id="plus-bukti"><span class="hint">Memuat…</span></div>' +
      (x.status === 'aktif' ? wa(salam + 'Pembayaran KHOBAR Plus Anda sudah kami terima. Jazakumullahu khairan.\n\nPlus sudah aktif. Buka aplikasi KHOBAR, lalu ketuk menu *Plus* di Beranda untuk mengunduh PDF dan melihat jadwal Google Meet.') : x.status === 'ditolak' ? wa(salam + 'Bukti transfer KHOBAR Plus Anda belum bisa kami verifikasi: ' + x.catatan + '\n\nMohon kirim ulang lewat menu *Plus* di aplikasi KHOBAR.') : ''),
    kaki: (x.status === 'ditolak' ? '' : '<button class="btn btn-garis" data-tolak>' + (x.status === 'aktif' ? 'Batalkan Plus' : 'Tolak') + '</button>') + (x.status === 'aktif' ? '' : '<button class="btn btn-utama" data-terima>Verifikasi</button>'),
    pasang: function (l) {
      call('adminPlusBukti', { pid: x.pid }).then(function (r) { var b = l.$('#plus-bukti'); if (b) b.innerHTML = r.data ? '<img src="' + h(r.data) + '" alt="Bukti transfer" style="max-width:100%;border-radius:10px;border:1px solid var(--garis)">' : '<span class="hint">Bukti tidak ditemukan.</span>'; }, function (e) { var b = l.$('#plus-bukti'); if (b) b.innerHTML = '<span class="hint">' + h(e.message) + '</span>'; });
      var t = l.$('[data-terima]'), o = l.$('[data-tolak]');
      if (t) t.onclick = function () { konfirmasi({ judul: 'Aktifkan Plus?', pesan: 'Pastikan ' + rupiah(x.harga) + ' sudah masuk ke rekening. Plus langsung aktif untuk ' + h(x.nama) + '.', ya: 'Aktifkan' }).then(function (y) {
        if (y) proses(t, function () { return call('adminPlusUbah', { pid: x.pid, ke: 'aktif' }); }).then(function () { l.tutup(true); toast('Plus aktif untuk ' + x.nama, 'sukses'); x.status = 'aktif'; x.catatan = ''; ulang(); lembarBuktiPlus(x, ulang); }, function () {}); }); };
      if (o) o.onclick = function () {
        lembar({ judul: x.status === 'aktif' ? 'Batalkan Plus' : 'Tolak bukti transfer', isi: '<form>' + fld('Alasan (dibaca peserta)', 'catatan', '', { wajib: 1, ph: 'mis. nominal kurang, gambar tidak terbaca' }) + '</form>', kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-hapus" data-ok>Simpan</button>',
          pasang: function (l2) { l2.$('[data-ok]').onclick = function () { var v = nilaiForm(l2.$('form')); proses(this, function () { return call('adminPlusUbah', { pid: x.pid, ke: 'ditolak', catatan: v.catatan }); }).then(function () { l2.tutup(true); l.tutup(true); toast('Tersimpan', 'sukses'); ulang(); }, function () {}); }; } });
      };
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.plus-kartu{position:relative;margin-top:12px;padding:16px;border-radius:18px;background:linear-gradient(135deg,#0B6357,#063A34);color:#F6EFDD}.plus-kartu>small{font-size:10.5px;letter-spacing:.12em;color:#E8CC80;font-weight:600}.plus-kartu>b{display:block;font-size:17px;color:#fff}.plus-kartu p{font-size:13px;line-height:1.5;margin:4px 0 12px;color:rgba(246,239,221,.88)}' +
    '.plus-kartu>div{display:flex;justify-content:space-between;align-items:center;gap:10px}.plus-kartu>div>span{font-weight:600;color:#E8CC80}.plus-kartu i{font-style:normal;font-weight:400;font-size:12px;color:rgba(246,239,221,.8)}.plus-kartu .pb-tombol{border:0;font-family:inherit;cursor:pointer;min-height:40px;padding:0 16px}' +
    '.plus-status{display:flex;align-items:center;gap:12px;width:100%;margin-top:12px;text-align:left;font:inherit;color:inherit;cursor:pointer}.plus-status>span{flex:1;min-width:0}.plus-status b,.plus-status small{display:block}.plus-status b{font-size:14px}.plus-status small{color:var(--muted);font-size:12.5px}.plus-status.tolak>.i:first-child{color:var(--merah)}' +
    '.plus-teks{line-height:1.6;margin:0 0 14px}.plus-poin{list-style:none;margin:0 0 18px;padding:0;display:grid;gap:14px}.plus-poin li{display:flex;gap:12px}.plus-poin .i{flex:none;color:var(--merek);width:22px;height:22px;margin-top:1px}.plus-poin b,.plus-poin small{display:block}.plus-poin small{color:var(--muted);font-size:13px;line-height:1.5}' +
    '.plus-sampel{background:var(--bg);border-radius:14px;padding:14px 14px 4px;margin-bottom:18px}.plus-bab{padding:12px 0;border-top:1px solid var(--garis)}.plus-sampel .plus-bab:first-of-type{border-top:0}.plus-bab small{color:var(--muted);font-size:12px;display:block}.plus-bab b{font-size:14.5px}.plus-bab>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}.plus-bab .btn{min-height:42px;padding:0 4px;text-decoration:none;justify-content:center;font-size:12.5px;line-height:1.25;white-space:normal;text-align:center}.plus-bab .sudah{color:var(--merek);border-color:var(--merek)}' +
    '.plus-tahu{border:1px solid var(--garis);border-left:3px solid var(--emas,#C8A24A);border-radius:12px;padding:12px 14px;margin:0 0 18px;font-size:13.5px;line-height:1.55}.plus-tahu ul{margin:8px 0 0;padding-left:18px;display:grid;gap:6px}.plus-setuju{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.5;margin:14px 0}.plus-setuju input{flex:none;width:20px;height:20px;margin-top:1px}.plus-harga{margin-bottom:12px}.plus-harga b{font-size:24px;color:var(--merek);margin-right:8px}.plus-harga small{color:var(--muted)}.plus-tanya details{border-top:1px solid var(--garis);padding:12px 0}.plus-tanya summary{cursor:pointer;font-weight:500;font-size:14px}.plus-tanya p{margin:8px 0 0;color:var(--muted);font-size:13.5px;line-height:1.6}.plus-bayar{border-top:1px solid var(--garis);padding-top:16px;margin-top:4px}.plus-bayar>b{font-size:16px}.plus-bayar>.hint{line-height:1.8;margin:6px 0 12px}';
  document.head.appendChild(st);
})();
