
/* ================= penjualan buku: pesanan pre-order (admin) + kartu promosi di Beranda peserta =================
   Permintaan Ustadz (14 Des 2026). Pembeli memesan di buku/sharaf/ (aksi publik bukuPesan). Admin: Lainnya → Pesanan buku.
   Alur: baru → isi ongkir, unduh invoice, kirim lewat WA (status "invoice") → bukti transfer datang lewat WA → Tandai lunas,
   unduh invoice lunas, kabari "mohon tunggu masa cetak" → setelah dicetak: "siap dikirim" (status "dikirim") → "selesai" bila sampai.
   Server: adminPesananBuku, adminPesananUbah, adminBukuAtur, bukuInfo. */
var URL_BUKU = 'buku/sharaf/';
/* produk (Kode.gs 1.55.0): cetak / ebook / paket. Pesanan lama tanpa kolom produk = cetak. */
function isiPesanan(x) { return x.produk === 'ebook' ? 'Ebook' : x.jumlah + ' buku' + (x.produk === 'paket' ? ' + ebook' : ''); }
function rinciHarga(x) { return x.produk === 'ebook' ? '1 ebook = ' + rupiah(x.hargaEbook) : x.jumlah + ' buku × ' + rupiah(x.harga) + ' = ' + rupiah(x.subtotal) + (x.produk === 'paket' ? '\nEbook: ' + rupiah(x.hargaEbook) : ''); }
/* gelombang PO (Kode.gs 1.56.0): 1, 2, dst.; 0 = di luar masa PO. Server lama: dikenali dari tanggal. */
function gelPesanan(x) { return x.gelombang !== undefined ? x.gelombang : x.waktu < Date.parse('2026-12-22T00:00:00+07:00') ? 1 : 2; }
function namaGel(g) { return g === 0 ? 'Di luar PO' : 'Gelombang ' + g; }
/** Rincian uang dari pesanan yang sudah lunas. Laba null bila modal per buku ada yang belum diisi. */
function hitungUang(lunas, modal) {
  var u = { masuk: 0, ongkir: 0, ongkirSimpan: 0, packing: 0, packingSimpan: 0, jual: 0, buku: 0, ebook: 0, modalBuku: 0, lain: 0, kurang: [], laba: null }, gel = {};
  lunas.forEach(function (x) {
    var g = gelPesanan(x), m = modal[g], simpan = x.status !== 'selesai';
    gel[g] = 1; u.masuk += x.total || 0; u.ongkir += x.ongkir || 0; u.packing += x.packing || 0; u.jual += x.subtotal + (x.hargaEbook || 0); u.buku += x.jumlah; if (x.produk && x.produk !== 'cetak') u.ebook++;
    if (simpan) { u.ongkirSimpan += x.ongkir || 0; u.packingSimpan += x.packing || 0; }
    if (x.jumlah) { if (m && m.buku) u.modalBuku += x.jumlah * m.buku; else if (u.kurang.indexOf(g) < 0) u.kurang.push(g); }
  });
  Object.keys(gel).forEach(function (g) { u.lain += (modal[g] && modal[g].lain) || 0; });
  if (!u.kurang.length) u.laba = u.jual - u.modalBuku - u.lain;
  return u;
}
function urlUnduh(x) { return new URL(URL_BUKU + 'unduh.html?no=' + x.no, location.href).href; }
function teksUnduh(x) { return 'Ebook bisa diunduh di:\n' + urlUnduh(x) + '\nMasukkan nomor pesanan ' + x.no + ' dan nomor WhatsApp ini. Batasnya ' + (x.unduhMaks || 5) + ' kali unduh dalam 14 hari.\n\nEbook ini khusus untuk Anda dan memuat nama Anda di setiap halaman. Mohon tidak dibagikan.'; }
var LABEL_PESANAN = { baru: ['Pesanan baru', 'aksen'], invoice: ['Menunggu bayar', 'oranye'], lunas: ['Lunas', 'hijau'], dikirim: ['Siap dikirim', 'merek'], selesai: ['Sampai', ''], batal: ['Dibatalkan', 'merah'] };
function chipPesanan(s, ambil, eb, resi) { if (resi && s === 'dikirim') return '<span class="chip merek">Dikirim</span>'; if (eb && (s === 'dikirim' || s === 'selesai')) return '<span class="chip">Terkirim</span>'; if (ambil && (s === 'dikirim' || s === 'selesai')) return '<span class="chip ' + (s === 'dikirim' ? 'merek' : '') + '">' + (s === 'dikirim' ? 'Siap diambil' : 'Sudah diambil') + '</span>'; var x = LABEL_PESANAN[s] || [s, '']; return '<span class="chip ' + x[1] + '">' + h(x[0]) + '</span>'; }
IK.tas = IK.tas || '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>';
IK.unduh = IK.unduh || '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>';
SUB_LAINNYA.pesananBuku = 'Pesanan buku';

/* ---------- Lainnya: grup Penjualan ---------- */
VIEW.lainnya = (function (asli) {
  return function (el) {
    asli(el);
    var lbl = $('.adm-label', el); if (!lbl) return;
    var g = document.createElement('div');
    g.innerHTML = '<p class="adm-label">Penjualan</p><div class="kartu adm-grup"><button class="adm-baris" data-ln-buku><span class="adm-kotak">' + ik('tas') + '</span><span class="adm-baris-isi"><b>Pesanan buku</b><small>Pre-order Pengantar Ilmu Sharaf · invoice, lunas, pengiriman</small></span>' + ik('kanan', 'mini') + '</button></div>';
    while (g.firstChild) lbl.parentNode.insertBefore(g.firstChild, lbl);
    $('[data-ln-buku]', el).onclick = function () { buka('pesananBuku'); };
  };
})(VIEW.lainnya);

/* ---------- halaman Pesanan buku ---------- */
VIEW.pesananBuku = function (el) {
  el.innerHTML = '<button class="btn btn-teks btn-kecil" id="b-ke-lainnya" style="margin:-4px 0 6px -8px">' + ik('kiri', 'mini') + 'Lainnya</button><div id="isi-buku"></div>';
  $('#b-ke-lainnya', el).onclick = function () { buka('lainnya'); };
  var isi = $('#isi-buku', el);
  var ulang = function () { hapusLokal(); VIEW.pesananBuku(el); };
  muatSegar(isi, 'adminPesananBuku', {}, function (d) {
    var semua = d.pesanan, a = d.atur, gels = [];
    semua.forEach(function (x) { var g = gelPesanan(x); if (gels.indexOf(g) < 0) gels.push(g); });
    var gKini = a.gelombang || 2; if (gels.indexOf(gKini) < 0) gels.push(gKini);
    gels.sort(function (m, n) { return (n || -1) - (m || -1); }); /* terbaru dulu, "di luar PO" paling akhir */
    var gSel = S.gelBuku === undefined ? gKini : S.gelBuku; if (gSel !== 'semua' && gels.indexOf(gSel) < 0) gSel = gKini;
    var p = gSel === 'semua' ? semua : semua.filter(function (x) { return gelPesanan(x) === gSel; }), aktif = p.filter(function (x) { return x.status !== 'batal'; });
    var hitung = function (s) { return p.filter(function (x) { return x.status === s; }).length; };
    var lunas = aktif.filter(function (x) { return ['lunas', 'dikirim', 'selesai'].indexOf(x.status) >= 0; });
    var nEb = function (l) { var n = l.filter(function (x) { return x.produk && x.produk !== 'cetak'; }).length; return n ? ' · ' + n + ' ebook' : ''; };
    var uang = hitungUang(lunas, a.modal || {});
    var brsUang = function (k, v, o) { o = o || {}; return '<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:14px' + (o.tebal ? ';font-weight:600;border-top:1px solid var(--garis);margin-top:4px;padding-top:9px' : '') + '"><span>' + k + (o.ket ? '<small class="hint" style="display:block;margin:0;font-weight:400">' + o.ket + '</small>' : '') + '</span><span style="white-space:nowrap">' + v + '</span></div>'; };
    var tab = S.tabBuku || (hitung('baru') ? 'baru' : 'semua');
    var grup = { baru: ['baru'], invoice: ['invoice'], lunas: ['lunas'], dikirim: ['dikirim', 'selesai'] };
    var list = tab === 'semua' ? p : p.filter(function (x) { return grup[tab].indexOf(x.status) >= 0; });
    var fase = a.fase === 'buka' ? '<span class="chip hijau">PO dibuka</span> sampai ' + h(a.poTutupLabel) : a.fase === 'belum' ? '<span class="chip">Belum dibuka</span> mulai ' + h(a.poBukaLabel) : '<span class="chip merah">PO ditutup</span> sejak ' + h(a.poTutupLabel);
    isi.innerHTML =
      '<div class="kartu"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div style="min-width:0"><b style="font-size:15px">' + h(a.judul) + '</b>' +
        '<div class="hint" style="margin-top:4px;line-height:1.7">' + fase + '<br>Harga PO ' + rupiah(a.hargaPO) + ' · normal ' + rupiah(a.harga) + ' · packing ' + rupiah(a.packing) + '<br>Ebook: ' + (a.ebook ? '<span class="chip hijau">dijual</span> ' + rupiah(a.ebookHarga) + ' · paket +' + rupiah(a.ebookTambah) : '<span class="chip">belum dijual</span>') + '</div></div>' +
        '<button class="btn btn-garis btn-kecil" data-atur>' + ik('gir', 'mini') + 'Atur</button></div>' +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><a class="btn btn-garis btn-kecil" href="' + URL_BUKU + '" target="_blank" rel="noopener">' + ik('luar', 'mini') + 'Halaman pemesanan</a>' +
        '<button class="btn btn-garis btn-kecil" data-salin-tautan>Salin tautan</button></div></div>' +
      '<button class="btn btn-utama btn-blok" data-label style="margin-top:12px">' + ik('unduh', 'mini') + 'Cetak label alamat</button>' +
      '<button class="btn btn-garis btn-blok" data-resi style="margin-top:8px">' + ik('pesan', 'mini') + 'Nomor resi & kabari pembeli</button>' +
      '<div class="tab-seg" style="margin:12px 0">' + gels.concat(['semua']).map(function (g) { return '<button data-gel="' + g + '" class="' + (gSel === g ? 'on' : '') + '">' + (g === 'semua' ? 'Semua' : namaGel(g)) + '</button>'; }).join('') + '</div>' +
      '<div class="kartu adm-angka-grid testi-angka">' +
        '<div class="adm-angka"><small>Pesanan</small><b>' + aktif.length + '</b><span>' + aktif.reduce(function (s, x) { return s + x.jumlah; }, 0) + ' buku' + nEb(aktif) + '</span></div>' +
        '<div class="adm-angka"><small>Lunas</small><b>' + lunas.length + '</b><span>' + lunas.reduce(function (s, x) { return s + x.jumlah; }, 0) + ' buku' + nEb(lunas) + '</span></div>' +
        '<div class="adm-angka"><small>Uang masuk</small><b style="font-size:17px">' + rupiah(lunas.reduce(function (s, x) { return s + (x.total || 0); }, 0)) + '</b><span>termasuk ongkir</span></div></div>' +
      '<div class="kartu"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px"><b style="font-size:15px">Rincian uang</b>' + (a.modal && gSel !== 'semua' ? '<button class="btn btn-garis btn-kecil" data-modal>' + ik('pensil', 'mini') + (uang.kurang.length ? 'Isi modal' : 'Modal') + '</button>' : '') + '</div>' +
        brsUang('Uang masuk', rupiah(uang.masuk), { ket: 'pesanan yang sudah lunas' }) +
        brsUang('Ongkir', '− ' + rupiah(uang.ongkir), { ket: uang.ongkir ? 'masih perlu disimpan: <b>' + rupiah(uang.ongkirSimpan) + '</b>' : '' }) +
        brsUang('Packing', '− ' + rupiah(uang.packing), { ket: uang.packing ? 'masih perlu disimpan: <b>' + rupiah(uang.packingSimpan) + '</b>' : '' }) +
        brsUang('Hasil penjualan', rupiah(uang.jual), { tebal: 1, ket: uang.buku + ' buku' + (uang.ebook ? ' · ' + uang.ebook + ' ebook' : '') }) +
        (uang.modalBuku ? brsUang('Modal buku', '− ' + rupiah(uang.modalBuku)) : '') + (uang.lain ? brsUang('Biaya lain', '− ' + rupiah(uang.lain)) : '') +
        (uang.laba !== null ? brsUang('Perkiraan laba bersih', '<span style="color:' + (uang.laba < 0 ? 'var(--merah)' : 'var(--merek)') + ';font-size:17px">' + (uang.laba < 0 ? '− ' : '') + rupiah(Math.abs(uang.laba)) + '</span>', { tebal: 1 }) :
          '<div class="info" style="margin:10px 0 0">' + ik('jam') + '<span>' + (a.modal ? 'Laba bersih tampil setelah modal per buku diisi (' + uang.kurang.map(namaGel).join(', ') + ').' : 'Laba bersih tampil setelah Kode.gs versi terbaru dipasang.') + '</span></div>') + '</div>' +
      '<div class="tab-seg" style="margin:12px 0">' + [['baru', 'Baru ' + hitung('baru')], ['invoice', 'Invoice ' + hitung('invoice')], ['lunas', 'Lunas ' + hitung('lunas')], ['dikirim', 'Dikirim ' + (hitung('dikirim') + hitung('selesai'))], ['semua', 'Semua']]
        .map(function (t) { return '<button data-tab-b="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      (list.length ? '<div class="kartu adm-grup">' + list.map(function (x) {
        return '<button class="adm-baris" data-pesanan="' + h(x.id) + '"><span class="adm-baris-isi"><b>' + h(x.nama) + ' <span class="hint" style="font-weight:400">· ' + h(x.no) + '</span></b>' +
          '<small>' + (gSel === 'semua' ? namaGel(gelPesanan(x)) + ' · ' : '') + isiPesanan(x) + ' · ' + (x.ambil ? 'ambil sendiri · ' : '') + (x.total === null ? 'ongkir belum diisi' : rupiah(x.total) + (x.ongkir ? ' (ongkir ' + rupiah(x.ongkir) + ')' : '')) + (x.dibayar ? ' · sudah bayar ' + rupiah(x.dibayar) : '') + ' · ' + h(tglKecil(x.waktu)) + '</small></span>' + chipPesanan(x.status, false, x.produk === 'ebook', x.resi) + '</button>';
      }).join('') + '</div>' : kosongHtml('tas', tab === 'semua' ? 'Belum ada pesanan' : 'Tidak ada pesanan di sini', 'Pesanan dari halaman pemesanan muncul di sini.'));
    $('[data-atur]', isi).onclick = function () { lembarAturBuku(a, ulang); };
    $('[data-label]', isi).onclick = function () { lembarLabel(semua, a); };
    $('[data-resi]', isi).onclick = function () { lembarResi(semua, d, ulang); };
    $('[data-salin-tautan]', isi).onclick = function () { salin(new URL(URL_BUKU, location.href).href); };
    $$('[data-gel]', isi).forEach(function (b) { b.onclick = function () { S.gelBuku = b.dataset.gel === 'semua' ? 'semua' : +b.dataset.gel; S.tabBuku = 'semua'; VIEW.pesananBuku(el); }; });
    var bm = $('[data-modal]', isi); if (bm) bm.onclick = function () { lembarModal(gSel, (a.modal || {})[gSel] || {}, ulang); };
    $$('[data-tab-b]', isi).forEach(function (b) { b.onclick = function () { S.tabBuku = b.dataset.tabB; VIEW.pesananBuku(el); }; });
    $$('[data-pesanan]', isi).forEach(function (b) {
      b.onclick = function () { lembarPesanan(semua.filter(function (x) { return x.id === b.dataset.pesanan; })[0], d, ulang); };
    });
  });
};

/* ---------- teks pesan WA ---------- */
function teksRekening(r) {
  var t = [];
  if (r && r.no) t.push('• ' + (r.bank || 'BSI') + ' ' + r.no + (r.nama ? ' a.n. ' + r.nama : ''));
  if (r && r.danaNo) t.push('• DANA ' + r.danaNo + (r.danaNama ? ' a.n. ' + r.danaNama : ''));
  return t.join('\n');
}
/* Pembeli kadang transfer sebelum invoice (ongkir belum pasti): nominalnya dicatat admin di "Sudah dibayar". */
function perluBayar(x) { return !(x.dibayar && x.kurang !== null && x.kurang <= 0); }
function teksSisa(x) {
  if (!x.dibayar || x.kurang === null) return '';
  return '\nSudah kami terima: ' + rupiah(x.dibayar) + (x.kurang > 0 ? '\n*Sisa yang perlu dibayar: ' + rupiah(x.kurang) + '*' : x.kurang < 0 ? '\nKelebihan transfer: ' + rupiah(-x.kurang) + ' (mohon kabari: dijadikan infak atau dikembalikan?)' : '\nPembayaran sudah pas.');
}
var URL_JNT = 'https://jet.co.id/track';
function pesanBuku(jenis, x, d) {
  var eb = x.produk === 'ebook', adaEb = eb || x.produk === 'paket', judul = d.atur.judul, salam = 'Assalamu’alaikum, ' + x.nama + '.\n\n';
  if (jenis === 'invoice') return salam + 'Terima kasih telah memesan ' + (eb ? 'ebook' : adaEb ? 'buku dan ebook' : 'buku') + ' *' + judul + '*.\n\n' +
    'No. pesanan: ' + x.no + '\n' + rinciHarga(x) + (eb ? '' : x.ambil ? '\nPengambilan: diambil sendiri (tanpa ongkir dan packing)' : '\nOngkir: ' + rupiah(x.ongkir) + '\nPacking: ' + rupiah(x.packing)) + '\n*Total: ' + rupiah(x.total) + '*' + teksSisa(x) + '\n\n' +
    (perluBayar(x) ? (teksRekening(d.rekening) ? 'Pembayaran ke salah satu rekening berikut:\n' + teksRekening(d.rekening) + '\n\n' : '') +
    'Invoice terlampir. Setelah transfer, mohon kirimkan bukti transfernya di chat ini. Jazakumullahu khairan.' : 'Invoice terlampir. Pembayaran Anda sudah kami terima. Jazakumullahu khairan.');
  if (jenis === 'lunas') return salam + 'Pembayaran pesanan ' + x.no + ' sebesar ' + rupiah(x.total) + ' sudah kami terima. Jazakumullahu khairan. Invoice lunas terlampir.\n\n' +
    (adaEb ? teksUnduh(x) + (eb ? '' : '\n\n') : '') + (eb ? '' :
    'Buku sedang dalam masa cetak' + (d.atur.estimasi ? ' (perkiraan selesai: ' + d.atur.estimasi + ')' : '') + '. Mohon ditunggu; kami akan mengabari Anda begitu buku siap ' + (x.ambil ? 'diambil' : 'dikirim') + '.');
  if (jenis === 'unduh') return salam + teksUnduh(x);
  if (jenis === 'dikirim' && x.ambil) return salam + 'Alhamdulillah, buku *' + judul + '* pesanan ' + x.no + ' sudah selesai dicetak dan siap diambil di ' + (d.atur.ambilAlamat || 'tempat pengambilan') + '.\n\nMohon kabari kami sebelum datang mengambil. Jazakumullahu khairan.';
  if (jenis === 'resi') return salam + 'Alhamdulillah, buku *' + judul + '* pesanan ' + x.no + ' sudah kami kirim lewat J&T.\n\nNomor resi: *' + x.resi + '*\nCek perjalanan paket di situs resmi J&T:\n' + URL_JNT + '\n\nBila diminta 4 digit terakhir nomor HP, isi *' + String(x.wa).slice(-4) + '* (dari nomor WhatsApp ini).\n\nMohon kabari kami jika paket telah sampai. Jazakumullahu khairan.';
  if (jenis === 'dikirim') return salam + 'Alhamdulillah, buku *' + judul + '* pesanan ' + x.no + ' sudah selesai dicetak dan siap dikirim ke alamat Anda.\n\nMohon kabari kami jika paket telah sampai. Jazakumullahu khairan.';
  return salam;
}

/* ---------- lembar satu pesanan ---------- */
function lembarPesanan(x, d, ulang) {
  if (!x) return;
  var eb = x.produk === 'ebook', adaEb = eb || x.produk === 'paket', bisaOngkir = !eb && !x.ambil && ['baru', 'invoice'].indexOf(x.status) >= 0, am = x.ambil;
  var baris = function (k, v) { return '<div style="display:flex;gap:12px;padding:9px 0;border-top:1px solid #EEF1F5"><span class="hint" style="width:92px;flex:none;margin:0">' + k + '</span><span style="flex:1;min-width:0;overflow-wrap:anywhere">' + v + '</span></div>'; };
  var wa = function (jenis, label, cls) { return '<a class="btn ' + (cls || 'btn-wa') + ' btn-blok" data-wa="' + jenis + '" target="_blank" rel="noopener" href="' + h(waLink(x.wa, pesanBuku(jenis, x, d))) + '">' + ik('pesan', 'mini') + label + '</a>'; };
  var langkah = '';
  if (x.status === 'baru') langkah = x.ongkir === null ? '<p class="hint" style="margin:0">Isi ongkir J&amp;T ke alamat ini, lalu simpan. Setelah itu tombol invoice muncul.</p>' :
    '<button class="btn btn-garis btn-blok" data-inv>' + ik('unduh', 'mini') + 'Unduh invoice</button>' + wa('invoice', 'Kirim invoice lewat WA', 'btn-utama') + '<p class="hint" style="margin:0">Lampirkan gambar invoice di chat. Status otomatis menjadi “Menunggu bayar”.</p>';
  if (x.status === 'invoice') langkah = '<div class="info" style="margin:0">' + ik('jam') + '<span>Menunggu bukti transfer dari pembeli lewat WhatsApp.</span></div>' +
    '<button class="btn btn-utama btn-blok" data-status="lunas">' + ik('centang', 'mini') + 'Transfer sudah diterima · tandai lunas</button>' +
    '<button class="btn btn-garis btn-blok" data-inv>' + ik('unduh', 'mini') + 'Unduh invoice</button>' + wa('invoice', 'Kirim ulang invoice');
  if (x.status === 'lunas') langkah = '<button class="btn btn-garis btn-blok" data-inv>' + ik('unduh', 'mini') + 'Unduh invoice lunas</button>' + wa('lunas', 'Kabari: lunas, mohon tunggu masa cetak') +
    '<p class="hint" style="margin:6px 0 0">Setelah buku selesai dicetak:</p>' + wa('dikirim', am ? 'Kabari: buku siap diambil' : 'Kabari: buku siap dikirim', 'btn-utama') + '<p class="hint" style="margin:0">Status otomatis menjadi “' + (am ? 'Siap diambil' : 'Siap dikirim') + '”.</p>';
  if (x.status === 'dikirim') langkah = '<div class="info" style="margin:0">' + ik('jam') + '<span>' + (am ? 'Menunggu pembeli datang mengambil buku.' : 'Menunggu kabar dari pembeli bahwa paket sudah sampai.') + '</span></div>' +
    '<button class="btn btn-utama btn-blok" data-status="selesai">' + ik('centang', 'mini') + (am ? 'Buku sudah diambil' : 'Paket sudah sampai') + '</button>' + (x.resi ? wa('resi', x.resiKabar ? 'Kirim ulang nomor resi' : 'Kabari nomor resi') : wa('dikirim', am ? 'Kirim ulang kabar siap diambil' : 'Kirim ulang kabar siap dikirim')) +
    '<button class="btn btn-garis btn-blok" data-inv>' + ik('unduh', 'mini') + 'Unduh invoice lunas</button>';
  if (x.status === 'selesai') langkah = '<div class="info" style="margin:0;background:var(--hijau-muda);color:var(--hijau)">' + ik('centang') + '<span>Selesai. ' + (am ? 'Buku diambil ' : 'Paket sampai ') + h(tglKecil(x.selesaiPada)) + '.</span></div><button class="btn btn-garis btn-blok" data-inv>' + ik('unduh', 'mini') + 'Unduh invoice lunas</button>';
  /* ebook saja: tanpa ongkir dan masa cetak; rekening sudah tampil ke pembeli sejak memesan */
  if (eb && (x.status === 'baru' || x.status === 'invoice')) langkah = '<div class="info" style="margin:0">' + ik('jam') + '<span>Total dan rekening sudah tampil ke pembeli saat memesan. Tunggu bukti transfernya di WhatsApp.</span></div>' +
    '<button class="btn btn-utama btn-blok" data-status="lunas">' + ik('centang', 'mini') + 'Transfer sudah diterima · tandai lunas</button>' + wa('invoice', 'Ingatkan lewat WA', 'btn-garis');
  if (eb && ['lunas', 'dikirim', 'selesai'].indexOf(x.status) >= 0) langkah = wa('lunas', x.status === 'lunas' ? 'Kirim tautan unduh lewat WA' : 'Kirim ulang tautan unduh', x.status === 'lunas' ? 'btn-utama' : 'btn-wa') +
    '<button class="btn btn-garis btn-blok" data-inv>' + ik('unduh', 'mini') + 'Unduh invoice lunas</button>';
  if (adaEb && ['lunas', 'dikirim', 'selesai'].indexOf(x.status) >= 0) langkah += '<div class="kartu" style="margin:4px 0 0;background:#FAFBFD"><b style="font-size:14px">Ebook</b><p class="hint" style="margin:4px 0 10px">Sudah diunduh ' + x.unduh + ' dari ' + x.unduhMaks + ' kali' + (x.unduhPada ? ', terakhir ' + h(tglKecil(x.unduhPada)) : '') + '. Bisa diunduh sampai ' + h(tglKecil(x.ebookBatas)) + '.</p>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-garis btn-kecil" data-eb-ulang>Buka lagi jatah unduh</button><button class="btn btn-garis btn-kecil" data-eb-salinan>Unduh salinan pembeli ini</button>' +
    (eb ? '' : '<a class="btn btn-garis btn-kecil" target="_blank" rel="noopener" href="' + h(waLink(x.wa, pesanBuku('unduh', x, d))) + '">Kirim tautan unduh</a>') + '</div></div>';
  if (x.status === 'batal') langkah = '<div class="info" style="margin:0">' + ik('x') + '<span>Pesanan dibatalkan.</span></div><button class="btn btn-garis btn-blok" data-status="baru">Pulihkan pesanan</button>';
  var l = lembar({ judulHtml: h(x.no) + ' ' + chipPesanan(x.status, am, eb, x.resi), lebar: true, tanpaFokus: true, isi:
    '<div style="margin-top:-6px">' + baris('Nama', '<b>' + h(x.nama) + '</b>') +
      baris('WhatsApp', '<a href="' + h(waLink(x.wa)) + '" target="_blank" rel="noopener" style="color:var(--merek);font-weight:500">' + h(fWa(x.wa)) + '</a>') +
      (eb ? '' : am ? baris('Pengiriman', '<span class="chip aksen">Diambil sendiri</span><div class="hint" style="margin:4px 0 0">' + h(d.atur.ambilAlamat || '') + '</div>') :
        baris('Alamat', h(x.alamat) + ' <button class="btn-teks-kecil" data-salin-alamat>Salin</button>')) +
      (x.resi ? baris('Resi J&amp;T', '<b>' + h(x.resi) + '</b> <button class="btn-teks-kecil" data-salin-resi>Salin</button> <a class="btn-teks-kecil" target="_blank" rel="noopener" href="' + URL_JNT + '">Cek</a>' + (x.resiKabar ? '<div class="hint" style="margin:2px 0 0">Dikabari ' + h(tglKecil(x.resiKabar)) + '</div>' : '')) : '') +
      baris('Pesanan', h(rinciHarga(x)).replace('\n', '<br>')) +
      baris('Cara bayar', h(x.caraBayar || '-')) + (x.catatan ? baris('Catatan', h(x.catatan)) : '') + baris('Dipesan', h(fTglJam(x.waktu))) + '</div>' +
    '<div class="kartu" style="margin-top:12px;background:#FAFBFD">' +
      (bisaOngkir ? '<div class="field" style="margin-bottom:8px"><label>Ongkir (J&amp;T)</label><div style="display:flex;gap:8px"><input class="input" name="ongkir" inputmode="numeric" placeholder="mis. 18000" value="' + (x.ongkir === null ? '' : x.ongkir) + '"><button class="btn btn-garis" data-simpan-ongkir style="flex:none">Simpan</button></div></div>' :
        eb ? '' : am ? '<div style="display:flex;justify-content:space-between"><span class="hint" style="margin:0">Ongkir &amp; packing</span><span>– (diambil sendiri)</span></div>' :
        '<div style="display:flex;justify-content:space-between"><span class="hint" style="margin:0">Ongkir</span><span>' + rupiah(x.ongkir) + '</span></div>') +
      (am || eb ? '' : '<div style="display:flex;justify-content:space-between"><span class="hint" style="margin:0">Packing</span><span>' + rupiah(x.packing) + '</span></div>') +
      '<div style="display:flex;justify-content:space-between;margin-top:6px;font-size:16px"><b>Total</b><b id="total-psn">' + (x.ongkir === null ? '–' : rupiah(x.total)) + '</b></div>' +
      (x.dibayar ? '<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="hint" style="margin:0">Sudah dibayar</span><span>' + rupiah(x.dibayar) + '</span></div>' +
        (x.kurang === null ? '<p class="hint" style="margin:4px 0 0">Ongkir belum diisi, sisa belum bisa dihitung.</p>' :
          '<div style="display:flex;justify-content:space-between;margin-top:4px"><b style="color:' + (x.kurang > 0 ? 'var(--merah)' : 'var(--hijau)') + '">' + (x.kurang > 0 ? 'Kurang' : x.kurang < 0 ? 'Kelebihan' : 'Pas') + '</b><b style="color:' + (x.kurang > 0 ? 'var(--merah)' : 'var(--hijau)') + '">' + (x.kurang === 0 ? '✓' : rupiah(Math.abs(x.kurang))) + '</b></div>') : '') +
      (['baru', 'invoice'].indexOf(x.status) >= 0 ? '<div class="field" style="margin:14px 0 0"><label>Sudah ditransfer pembeli (Rp)</label><div style="display:flex;gap:8px"><input class="input" name="dibayar" inputmode="numeric" placeholder="mis. 79000" value="' + (x.dibayar || '') + '"><button class="btn btn-garis" data-simpan-bayar style="flex:none">Simpan</button></div>' +
        '<p class="hint" style="margin:6px 0 0">Isi bila pembeli sudah transfer sebelum invoice dikirim. Kosongkan bila belum. Invoice dan pesan WA otomatis menulis sisanya.</p></div>' : '') + '</div>' +
    '<div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">' + langkah + '</div>' +
    '<div style="display:flex;gap:16px;justify-content:center;margin-top:16px"><button class="btn-teks-kecil" data-ubah-psn>Ubah data pesanan</button>' +
      (['baru', 'invoice'].indexOf(x.status) >= 0 ? '<button class="btn-teks-kecil" data-status="batal" style="color:var(--merah)">Batalkan pesanan</button>' : '') + '</div>',
    pasang: function (l) {
      var ubah = function (data, pesan) {
        return call('adminPesananUbah', Object.assign({ id: x.id }, data)).then(function (r) {
          if (pesan) toast(pesan, 'sukses');
          var i = d.pesanan.indexOf(x); if (i >= 0) d.pesanan[i] = r;
          l.tutup(true); hapusLokal(); lembarPesanan(r, d, ulang); ulang();
          return r;
        });
      };
      var inOng = l.$('[name=ongkir]');
      if (inOng) inOng.oninput = function () { var v = +inOng.value.replace(/\D/g, ''); l.$('#total-psn').textContent = inOng.value.trim() ? rupiah(x.subtotal + (x.hargaEbook || 0) + v + x.packing) : '–'; };
      var bs = l.$('[data-simpan-ongkir]');
      if (bs) bs.onclick = function () {
        if (!inOng.value.trim()) return toast('Isi ongkir dulu.', 'galat');
        proses(bs, function () { return ubah({ ongkir: inOng.value }, 'Ongkir tersimpan'); }).catch(function () {});
      };
      var inBy = l.$('[name=dibayar]'), bb = l.$('[data-simpan-bayar]');
      if (bb) bb.onclick = function () { proses(bb, function () { return ubah({ dibayar: inBy.value }, 'Tersimpan'); }).catch(function () {}); };
      var sa = l.$('[data-salin-alamat]'); if (sa) sa.onclick = function () { salin(x.nama + '\n' + fWa(x.wa) + '\n' + x.alamat); };
      l.$$('[data-inv]').forEach(function (b) { b.onclick = function () { proses(b, function () { return unduhInvoice(x, d); }).catch(function () {}); }; });
      var sr = l.$('[data-salin-resi]'); if (sr) sr.onclick = function () { salin(x.resi); };
      l.$$('[data-wa]').forEach(function (a) {
        a.addEventListener('click', function () {
          if (a.dataset.wa === 'resi') return catatKabarResi(x, d, ulang);
          var ke = a.dataset.wa === 'invoice' && x.status === 'baru' ? 'invoice' : (a.dataset.wa === 'dikirim' && x.status === 'lunas') ? 'dikirim' : eb && a.dataset.wa === 'lunas' && x.status === 'lunas' ? 'selesai' : '';
          if (ke) setTimeout(function () { ubah({ status: ke }).catch(function (e) { toast(e.message, 'galat'); }); }, 300);
        });
      });
      l.$$('[data-status]').forEach(function (b) {
        b.onclick = function () {
          var s = b.dataset.status, tanya = { lunas: ['Tandai lunas?', x.dibayar ? 'Tercatat sudah dibayar ' + rupiah(x.dibayar) + ' dari total ' + rupiah(x.total) + '. Pastikan dana dari ' + h(x.nama) + ' sudah masuk ke rekening.' : 'Pastikan transfer ' + rupiah(x.total) + ' dari ' + h(x.nama) + ' sudah masuk ke rekening.', 'Tandai lunas'],
            selesai: [am ? 'Buku sudah diambil?' : 'Paket sudah sampai?', 'Pesanan ' + h(x.no) + ' ditandai selesai.', am ? 'Ya, sudah diambil' : 'Ya, sudah sampai'], batal: ['Batalkan pesanan?', 'Pesanan ' + h(x.no) + ' atas nama ' + h(x.nama) + ' dibatalkan. Bisa dipulihkan lagi nanti.', 'Batalkan'],
            baru: ['Pulihkan pesanan?', 'Pesanan kembali berstatus baru.', 'Pulihkan'] }[s];
          konfirmasi({ judul: tanya[0], pesan: tanya[1], ya: tanya[2], bahaya: s === 'batal' }).then(function (ya) {
            if (ya) proses(b, function () { return ubah({ status: s }, s === 'lunas' ? 'Ditandai lunas' : 'Tersimpan'); }).catch(function () {});
          });
        };
      });
      var bu = l.$('[data-eb-ulang]'); if (bu) bu.onclick = function () { proses(bu, function () { return ubah({ ebookUlang: 1 }, 'Jatah unduh dibuka lagi 14 hari'); }).catch(function () {}); };
      var bc = l.$('[data-eb-salinan]'); if (bc) bc.onclick = function () { proses(bc, function () { return unduhSalinanEbook(x); }).catch(function () {}); };
      l.$('[data-ubah-psn]').onclick = function () { lembarUbahPesanan(x, function (data) { return ubah(data, 'Data pesanan tersimpan'); }); };
    } });
  return l;
}
/** Admin mengunduh PDF ber-watermark milik satu pembeli (cadangan bila pembeli kesulitan mengunduh sendiri). */
function unduhSalinanEbook(x) {
  var potong = [];
  return call('adminEbookTiket', { id: x.id }).then(function (t) {
    var lanjut = function (i) { return call('ebookBagian', { tiket: t.tiket, i: i }).then(function (r) { var s = atob(r.b64), u = new Uint8Array(s.length); for (var k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); potong.push(u); return i + 1 < r.n ? lanjut(i + 1) : true; }); };
    return lanjut(0);
  }).then(function () {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(potong, { type: 'application/pdf' })); a.download = 'Pengantar Ilmu Sharaf - ' + x.no + '.pdf';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 60000); toast('Salinan ebook diunduh', 'sukses');
  });
}
function lembarUbahPesanan(x, simpan) {
  var eb = x.produk === 'ebook', awal = ['baru', 'invoice'].indexOf(x.status) >= 0;
  lembar({ judul: 'Ubah data ' + x.no, tanpaFokus: true, isi: '<form>' + fld(eb ? 'Nama (tercetak di ebook)' : 'Nama penerima', 'nama', x.nama, { wajib: 1 }) + fld('Nomor WhatsApp', 'wa', fWa(x.wa), { wajib: 1, mode: 'tel' }) +
      (eb ? '' : (awal ? fld('Jenis pesanan', 'produk', x.produk || 'cetak', { pilihan: [{ v: 'cetak', t: 'Buku cetak' }, { v: 'paket', t: 'Paket cetak + ebook' }] }) : '') + fld('Alamat pengiriman', 'alamat', x.alamat, { tipe: 'textarea', wajib: 1 }) + fld('Jumlah buku', 'jumlah', x.jumlah, { mode: 'numeric', wajib: 1 }) + fld('Pengiriman', 'kirim', x.ambil ? 'ambil' : 'kirim', { pilihan: [{ v: 'kirim', t: 'Dikirim (J&T)' }, { v: 'ambil', t: 'Diambil sendiri' }] })) + (x.gelombang !== undefined ? fld('Gelombang', 'gelombang', String(x.gelombang), { pilihan: [0, 1, 2, 3, 4, 5].concat(x.gelombang > 5 ? [x.gelombang] : []).map(function (g) { return { v: String(g), t: namaGel(g) }; }) }) : '') + fld('Catatan admin (tidak dilihat pembeli)', 'catatanAdmin', x.catatanAdmin, { tipe: 'textarea' }) + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) {
      l.$('[data-ok]').onclick = function () {
        var v = nilaiForm(l.$('form')), b = this;
        proses(b, function () { return simpan(v); }).then(function () { l.tutup(true); }, function () {});
      };
    } });
}
function lembarModal(g, m, ulang) {
  lembar({ judul: 'Modal ' + namaGel(g).toLowerCase(), tanpaFokus: true, isi: '<form>' +
      fld('Modal per buku', 'buku', m.buku || '', { mode: 'numeric', hint: 'Biaya cetak satu buku, sudah termasuk pembatas dan poster A3.' }) +
      fld('Biaya lain (total)', 'lain', m.lain || '', { mode: 'numeric', hint: 'Boleh kosong. Misalnya ongkos dari percetakan atau iklan.' }) +
      '<p class="hint">Modal dihitung dari buku yang terjual. Buku yang dicetak lebih tetapi belum terjual tidak ikut dihitung.</p></form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) { l.$('[data-ok]').onclick = function () { var v = nilaiForm(l.$('form')); v.gelombang = g; proses(this, function () { return call('adminBukuModal', v); }).then(function () { l.tutup(true); toast('Tersimpan', 'sukses'); ulang(); }, function () {}); }; } });
}
function lembarAturBuku(a, ulang) {
  lembar({ judul: 'Atur pre-order', tanpaFokus: true, isi: '<form>' + fld('Judul buku', 'judul', a.judul, { wajib: 1 }) +
      '<div class="grid2">' + fld('Harga PO', 'hargaPO', a.hargaPO, { mode: 'numeric' }) + fld('Harga normal', 'harga', a.harga, { mode: 'numeric' }) + '</div>' +
      '<div class="grid2">' + fld('PO dibuka', 'poBuka', a.poBuka, { tipe: 'date' }) + fld('PO ditutup (s.d. 23.59)', 'poTutup', a.poTutup, { tipe: 'date' }) + '</div>' +
      (a.modal ? fld('Gelombang ke', 'gelombang', a.gelombang, { mode: 'numeric', hint: 'Dicatat di setiap pesanan baru. Naikkan angkanya saat membuka PO berikutnya.' }) : '') +
      fld('Biaya packing per pesanan', 'packing', a.packing, { mode: 'numeric' }) +
      fld('Boleh diambil sendiri (tanpa ongkir & packing)', 'ambil', a.ambil ? '1' : '0', { pilihan: [{ v: '1', t: 'Ya, tampilkan pilihan ambil sendiri' }, { v: '0', t: 'Tidak' }] }) +
      fld('Tempat pengambilan', 'ambilAlamat', a.ambilAlamat, { tipe: 'textarea' }) +
      fld('Perkiraan buku selesai dicetak', 'estimasi', a.estimasi, { ph: 'mis. pekan kedua Januari 2027', hint: 'Tampil di halaman pemesanan dan di pesan “mohon tunggu masa cetak”. Boleh kosong.' }) +
      '<p class="adm-label" style="margin-top:18px">Ebook</p>' +
      fld('Jual ebook', 'ebookAktif', a.ebookAktif ? '1' : '0', { pilihan: [{ v: '0', t: 'Belum dijual' }, { v: '1', t: 'Ya, tampilkan pilihan ebook dan paket' }] }) +
      fld('Tautan PDF induk di Drive', 'ebookFile', a.ebookFile, { ph: 'https://drive.google.com/file/d/…', hint: 'Berkasnya tetap privat, jangan dibagikan. Diperiksa saat disimpan.' }) +
      '<div class="grid2">' + fld('Harga promo ebook', 'ebookPromo', a.ebookPromo, { mode: 'numeric' }) + fld('Harga normal ebook', 'ebookNormal', a.ebookNormal, { mode: 'numeric' }) + '</div>' +
      '<div class="grid2">' + fld('Promo sampai', 'ebookPromoSampai', a.ebookPromoSampai, { tipe: 'date' }) + fld('Tambahan paket', 'ebookTambah', a.ebookTambah, { mode: 'numeric' }) + '</div>' +
      '<p class="hint">“Tambahan paket” juga menjadi harga ebook bagi pembeli buku cetak yang sudah lunas (nomor WA sama, satu kali).</p>' +
      '<p class="hint">Di luar masa PO, pemesanan buku cetak dan paket ditutup (ebook tetap bisa dipesan) dan kartu promosi di Beranda peserta tidak tampil.</p></form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) {
      l.$('[data-ok]').onclick = function () {
        var v = nilaiForm(l.$('form'));
        proses(this, function () { return call('adminBukuAtur', v); }).then(function () { l.tutup(true); BUKU_INFO = null; toast('Tersimpan', 'sukses'); ulang(); }, function () {});
      };
    } });
}

/* ---------- invoice (gambar PNG, mudah dilampirkan di WhatsApp) ---------- */
function muatGambar(src) { return new Promise(function (ok, gagal) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = gagal; i.src = src; }); }
function unduhInvoice(x, d) {
  var W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H;
  var g = c.getContext('2d'), lunas = ['lunas', 'dikirim', 'selesai'].indexOf(x.status) >= 0, HJ = '#095249', TUA = '#06362F', EMAS = '#C8A24A', ABU = '#6B7480', TINTA = '#1E2A28';
  var F = function (b, ukuran) { return (b ? '600 ' : '400 ') + ukuran + 'px Poppins, system-ui, sans-serif'; };
  var teks = function (t, x0, y0, f, warna, rata) { g.font = f; g.fillStyle = warna || TINTA; g.textAlign = rata || 'left'; g.fillText(t, x0, y0); };
  var bungkus = function (t, x0, y0, lebar, f, warna, tinggi) {
    g.font = f; var kata = String(t).split(/\s+/), baris = '', y = y0;
    kata.forEach(function (k) { var coba = baris ? baris + ' ' + k : k; if (g.measureText(coba).width > lebar && baris) { teks(baris, x0, y, f, warna); baris = k; y += tinggi; } else baris = coba; });
    if (baris) teks(baris, x0, y, f, warna); return y;
  };
  return (document.fonts && document.fonts.load ? Promise.all([document.fonts.load(F(1, 40)), document.fonts.load(F(0, 30))]).catch(function () {}) : Promise.resolve())
    .then(function () { return muatGambar(LOGO); }).then(function (logo) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.fillStyle = HJ; g.fillRect(0, 0, W, 14);
      var M = 96;
      g.drawImage(logo, M, 84, 130, 128);
      teks('Kelas Halaqoh Bahasa Arab', M + 156, 140, F(1, 30), TUA); teks('Batujajar, Kab. Bandung Barat', M + 156, 182, F(0, 24), ABU);
      teks('INVOICE', W - M, 136, F(1, 56), HJ, 'right'); teks(x.no, W - M, 184, F(0, 28), ABU, 'right');
      var y = 300;
      teks('KEPADA', M, y, F(1, 22), EMAS); teks('TANGGAL', W - M, y, F(1, 22), EMAS, 'right');
      teks(x.nama, M, y + 46, F(1, 32)); teks(tglPanjang(lunas ? x.lunasPada : (x.invoicePada || kini())), W - M, y + 46, F(0, 28), TINTA, 'right');
      teks(fWa(x.wa), M, y + 88, F(0, 26), ABU);
      var yA = bungkus(x.produk === 'ebook' ? 'Ebook (PDF), tanpa pengiriman' : x.ambil ? 'Diambil sendiri di ' + (d.atur.ambilAlamat || '') : x.alamat, M, y + 128, 640, F(0, 26), ABU, 38);
      y = Math.max(yA + 90, 560);
      teks('RINCIAN', M, y, F(1, 22), EMAS); y += 30;
      var kol = function (a, b2, c2, d2, f, warna) { teks(a, M, y, f, warna); teks(b2, 760, y, f, warna, 'right'); teks(c2, 900, y, f, warna, 'right'); teks(d2, W - M, y, f, warna, 'right'); };
      g.fillStyle = '#F3F5F4'; g.fillRect(M - 20, y, W - 2 * M + 40, 64); y += 43;
      kol('Keterangan', 'Harga', 'Jml', 'Subtotal', F(1, 24), ABU); y += 72;
      var yJ = bungkus(d.atur.judul + (x.produk === 'ebook' ? ' (ebook PDF)' : ' (softcover, A5)'), M, y, 520, F(1, 28), TINTA, 38);
      kol('', rupiah(x.produk === 'ebook' ? x.hargaEbook : x.harga), String(x.produk === 'ebook' ? 1 : x.jumlah), rupiah(x.produk === 'ebook' ? x.hargaEbook : x.subtotal), F(0, 28)); y = yJ + 70;
      if (x.produk === 'paket') { kol('Ebook (PDF)', rupiah(x.hargaEbook), '1', rupiah(x.hargaEbook), F(0, 28)); y += 58; }
      (x.produk === 'ebook' ? [] : x.ambil ? [['Diambil sendiri · tanpa ongkir & packing', 'Rp0']] : [['Ongkos kirim (J&T)', rupiah(x.ongkir)], ['Packing', rupiah(x.packing)]]).forEach(function (r) { kol(r[0], '', '', r[1], F(0, 28)); y += 58; });
      g.fillStyle = '#E4E8E6'; g.fillRect(M, y - 20, W - 2 * M, 2); y += 46;
      teks('Total', 680, y, F(1, 32)); teks(rupiah(x.total), W - M, y, F(1, 44), TUA, 'right');
      if (x.dibayar && !lunas) {
        y += 58; teks('Sudah dibayar', 680, y, F(0, 28)); teks('− ' + rupiah(x.dibayar), W - M, y, F(0, 28), TINTA, 'right');
        y += 62; teks(x.kurang > 0 ? 'Sisa bayar' : x.kurang < 0 ? 'Kelebihan' : 'Pas', 680, y, F(1, 32)); teks(x.kurang === 0 ? '✓' : rupiah(Math.abs(x.kurang)), W - M, y, F(1, 44), TUA, 'right');
      }
      y += 110;
      if (lunas) {
        g.save(); g.translate(M + 150, y + 40); g.rotate(-0.12); g.strokeStyle = HJ; g.lineWidth = 6; g.strokeRect(-140, -64, 280, 118);
        teks('LUNAS', 0, 22, F(1, 64), HJ, 'center'); g.restore();
        teks('Pembayaran diterima', M + 340, y + 20, F(1, 28), HJ); teks(tglPanjang(x.lunasPada) + ' · ' + (x.caraBayar || ''), M + 340, y + 62, F(0, 26), ABU);
        y += 180;
      } else {
        teks('BELUM LUNAS', M, y, F(1, 30), '#B8661A'); y += 54;
        if (perluBayar(x)) {
          teks(x.dibayar ? 'Kekurangan ditransfer ke salah satu rekening berikut:' : 'Transfer ke salah satu rekening berikut:', M, y, F(0, 26), ABU); y += 50;
          var r = d.rekening || {};
          if (r.no) { teks((r.bank || 'BSI') + '  ' + r.no, M, y, F(1, 30)); teks(r.nama ? 'a.n. ' + r.nama : '', M, y + 40, F(0, 24), ABU); y += 96; }
          if (r.danaNo) { teks('DANA  ' + r.danaNo, M, y, F(1, 30)); teks(r.danaNama ? 'a.n. ' + r.danaNama : '', M, y + 40, F(0, 24), ABU); y += 96; }
          teks('Kirim bukti transfer ke WhatsApp admin KHOBAR.', M, y, F(0, 26), ABU); y += 60;
        } else { teks('Pembayaran sudah kami terima. Menunggu konfirmasi admin.', M, y, F(0, 26), ABU); y += 60; }
      }
      var yb = H - 150;
      if (d.atur.estimasi && x.produk !== 'ebook') teks('Pre-order · perkiraan buku selesai dicetak: ' + d.atur.estimasi, M, yb - 50, F(0, 24), ABU);
      teks('Jazakumullahu khairan atas pesanan Anda.', M, yb, F(1, 26), TUA);
      teks('KHOBAR · Instagram @khobar.id · WA +62 813-2098-4388', M, yb + 44, F(0, 22), ABU);
      g.fillStyle = HJ; g.fillRect(0, H - 14, W, 14);
      return new Promise(function (ok) { c.toBlob(ok, 'image/png'); });
    }).then(function (blob) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'Invoice ' + x.no + (lunas ? ' LUNAS' : '') + ' - ' + String(x.nama).replace(/[^\w\s.-]/g, '').trim() + '.png';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      toast('Invoice diunduh', 'sukses');
    });
}
function tglPanjang(ms) { var t = new Date((+ms || Date.now()) + 7 * 3600e3); return t.getUTCDate() + ' ' + BULAN[t.getUTCMonth()] + ' ' + t.getUTCFullYear(); }

/* ---------- kartu promosi di Beranda peserta (hanya selama masa PO) ---------- */
var BUKU_INFO = null, BUKU_INFO_PADA = 0;
function ambilBukuInfo() {
  if (BUKU_INFO && Date.now() - BUKU_INFO_PADA < 10 * 60e3) return Promise.resolve(BUKU_INFO);
  return kirim('bukuInfo', {}).then(function (r) { if (r && r.ok) { BUKU_INFO = r.data; BUKU_INFO_PADA = Date.now(); } return BUKU_INFO; }, function () { return null; });
}
function labelPo(b) { var n = b.gelombang || 2; return 'PO GELOMBANG ' + (['', 'PERTAMA', 'KEDUA', 'KETIGA', 'KEEMPAT', 'KELIMA', 'KEENAM'][n] || n); }
function kartuPromoBuku(b) {
  var sisa = Math.ceil((b.poTutupMs - kini()) / 864e5);
  return '<div class="promo-buku"><a class="pb-sampul" href="' + URL_BUKU + '" target="_blank" rel="noopener" aria-label="Lihat buku"><img src="' + URL_BUKU + 'depan.webp" alt="" loading="lazy"></a>' +
    '<span class="pb-isi"><small>' + labelPo(b) + '</small><b>' + h(b.judul) + '</b>' +
    '<span class="pb-harga">' + (b.ebook ? '<i>Buku cetak</i> ' : '') + rupiah(b.hargaBerlaku) + (b.harga > b.hargaBerlaku ? ' <s>' + rupiah(b.harga) + '</s>' : '') + '</span>' +
    (b.ebook ? '<span class="pb-harga"><i>Ebook baru</i> ' + rupiah(b.ebookHarga) + (b.ebookNormal > b.ebookHarga ? ' <s>' + rupiah(b.ebookNormal) + '</s>' : '') + '</span>' : '') +
    '<span class="pb-kaki"><span>' + (sisa <= 1 ? 'Hari terakhir PO' : 'Sisa ' + sisa + ' hari · s.d. ' + h(b.poTutupLabel.replace(/^\w+, /, '').replace(/ \d{4}$/, '').replace(/ Desember/, ' Des'))) + '</span>' +
    '<a class="pb-tombol" href="' + URL_BUKU + '" target="_blank" rel="noopener">Lihat &amp; pesan</a></span></span>' +
    '<button class="pb-tutup" type="button" data-tutup-promo aria-label="Sembunyikan iklan">' + ik('x', 'mini') + '</button></div>';
}
/* Banner PO di Beranda peserta (desain A, dipilih Ustadz 15 Des 2026): tampil setiap aplikasi dibuka, tombol × menyembunyikannya
   sampai aplikasi dibuka lagi (sessionStorage), hanya selama masa PO. */
function promoTertutup() { try { return sessionStorage.getItem('kho_promo_tutup') === '1'; } catch (e) { return false; } }
function tempelPromoBuku(el) {
  if (isAdmin() || promoTertutup()) return;
  ambilBukuInfo().then(function (b) {
    if (!b || b.fase !== 'buka') return;
    var n = 0, pasang = function () {
      if (!document.body.contains(el) || $('.promo-buku', el)) return;
      var tempat = $('.sapa-ket', el) || $('.sapa', el);
      if (!tempat) { if (n++ < 20) setTimeout(pasang, 250); return; }
      tempat.insertAdjacentHTML('afterend', kartuPromoBuku(b));
      $('[data-tutup-promo]', el).onclick = function () { try { sessionStorage.setItem('kho_promo_tutup', '1'); } catch (e) {} var k = $('.promo-buku', el); if (k) k.remove(); };
    };
    pasang();
  });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.promo-buku{display:flex;gap:14px;align-items:center;padding:14px;margin:0 0 12px;border-radius:18px;background:linear-gradient(135deg,#0B6357,#063A34);color:#F6EFDD;overflow:hidden;position:relative}.pb-sampul{flex:none;position:relative;z-index:1;display:block}' +
    '.promo-buku::after{content:"";position:absolute;right:-70px;bottom:-110px;width:170px;height:170px;border-radius:50%;border:1px solid rgba(200,162,74,.35)}' +
    '.promo-buku img{display:block;width:70px;height:99px;object-fit:cover;border-radius:2px 4px 4px 2px;box-shadow:0 6px 14px rgba(0,0,0,.35);flex:none}' +
    '.pb-isi{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;position:relative;z-index:1}.pb-isi small{font-size:10.5px;letter-spacing:.12em;color:#E8CC80;font-weight:600}' +
    '.pb-isi b{font-size:14.5px;line-height:1.3;color:#fff;font-weight:600}.pb-harga{font-size:15px;font-weight:600;color:#E8CC80}.pb-harga i{font-style:normal;font-weight:500;font-size:12.5px;color:rgba(246,239,221,.85);display:inline-block;min-width:76px}.pb-harga{white-space:nowrap}.pb-harga s{font-size:12px;font-weight:400;color:rgba(246,239,221,.6)}' +
    '@media(max-width:374px){.pb-harga i ~ s{display:none}}.pb-kaki{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:rgba(246,239,221,.8);margin-top:2px}' +
    '.lembar a.btn-blok{white-space:normal;text-align:center;line-height:1.35;height:auto;min-height:44px;padding-top:9px;padding-bottom:9px}' +
    '.pb-tombol{display:inline-flex;align-items:center;background:#C8A24A;color:#06362F!important;font-weight:600;font-size:12.5px;padding:7px 12px;border-radius:99px;text-decoration:none;white-space:nowrap}' +
    '.pb-isi b{padding-right:22px}.pb-tutup{position:absolute;top:8px;right:8px;z-index:2;width:30px;height:30px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;display:grid;place-items:center;cursor:pointer}.pb-tutup .i{width:15px;height:15px}';
  document.head.appendChild(st);
})();

/* ---------- cetak label alamat paket (permintaan Ustadz, 1 Jan 2027) ----------
   Semua gelombang sekaligus. Bawaan: pesanan lunas yang dikirim tercentang; yang diambil sendiri dan yang sudah
   ditandai dikirim tampil tanpa centang. Tidak ada yang diubah di server. Alamat dicetak apa adanya. */
var UKURAN_LABEL = { 8: { k: 2, b: 4, f: 13 }, 4: { k: 2, b: 2, f: 17 }, 10: { k: 2, b: 5, f: 11.5 } };
function alamatRapi(t) { return String(t || '').split(/\r?\n/).map(function (b) { return b.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n'); }
function pengirimLabel(a) {
  var o = {}; try { o = JSON.parse(localStorage.getItem('kho_pengirim2') || '{}') || {}; } catch (e) {}
  return { nama: o.nama || 'KHOBAR', wa: o.wa || (S.boot && S.boot.kontakWa ? fWa(wa62(S.boot.kontakWa)) : ''), alamat: o.alamat !== undefined ? o.alamat : a.ambilAlamat || '' };
}
function lembarLabel(semua, a) {
  var list = semua.filter(function (x) { return x.produk !== 'ebook' && ['lunas', 'dikirim'].indexOf(x.status) >= 0; })
    .sort(function (m, n) { return (!!m.ambil - !!n.ambil) || ((m.status === 'dikirim') - (n.status === 'dikirim')) || String(m.no).localeCompare(String(n.no)); });
  if (!list.length) return toast('Belum ada pesanan lunas yang perlu dikirim.', 'galat');
  var g = pengirimLabel(a);
  lembar({ judul: 'Cetak label alamat', tanpaFokus: true, lebar: true,
    isi: '<form>' + fld('Ukuran', 'ukuran', '8', { pilihan: [{ v: '8', t: '8 label per lembar A4' }, { v: '4', t: '4 label per lembar A4 (besar)' }, { v: '10', t: '10 label per lembar A4 (kecil)' }] }) +
      '<details style="margin-bottom:14px"><summary style="cursor:pointer;font-weight:600;font-size:14px;padding:6px 0">Data pengirim</summary><div style="padding-top:8px">' +
      '<div class="grid2">' + fld('Nama', 'nama', g.nama) + fld('WA', 'wa', g.wa) + '</div>' + fld('Alamat', 'alamat', g.alamat, { tipe: 'textarea' }) + '</div></details></form>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px"><b style="font-size:14px" id="lb-n"></b><button type="button" class="btn btn-teks btn-kecil" data-lb-semua data-bebas>Hapus semua centang</button></div>' +
      '<div class="kartu" style="box-shadow:none;border:1.5px solid var(--garis);padding:4px 14px">' + list.map(function (x, i) {
        var t = alamatRapi(x.alamat), pendek = !x.ambil && t.length < 40;
        return '<label style="display:flex;gap:12px;align-items:flex-start;padding:11px 0;cursor:pointer' + (i ? ';border-top:1px solid var(--garis)' : '') + '"><input type="checkbox" data-lb="' + h(x.id) + '"' + (!x.ambil && x.status === 'lunas' ? ' checked' : '') + ' style="width:20px;height:20px;flex:none;margin-top:1px;accent-color:var(--merek)">' +
          '<span style="flex:1;min-width:0"><b style="font-size:14px">' + h(x.nama) + '</b> <span class="hint" style="margin:0">· ' + h(x.no) + ' · ' + x.jumlah + ' buku</span>' +
          '<span class="hint" style="display:block;margin:2px 0 0;line-height:1.5">' + (x.ambil ? 'Diambil sendiri' : h(t || 'Alamat kosong')) + (x.status === 'dikirim' ? ' · sudah ditandai dikirim' : '') + '</span>' +
          (pendek ? '<span style="display:block;font-size:12.5px;color:var(--merah);margin-top:2px">Alamat pendek, periksa dulu kelengkapannya.</span>' : '') + '</span></label>';
      }).join('') + '</div>',
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" data-cetak></button>',
    pasang: function (l) {
      var cek = l.$$('[data-lb]'), pilih = function () { return cek.filter(function (c) { return c.checked; }); };
      var segar = function () {
        var n = pilih().length, u = +l.$('[name=ukuran]').value; l.$('#lb-n').textContent = n + ' label dipilih';
        l.$('[data-cetak]').textContent = n ? 'Buka untuk dicetak (' + Math.ceil(n / u) + ' lembar)' : 'Pilih dulu'; l.$('[data-cetak]').disabled = !n;
        l.$('[data-lb-semua]').textContent = n ? 'Hapus semua centang' : 'Centang semua';
      };
      cek.forEach(function (c) { c.onchange = segar; }); l.$('[name=ukuran]').onchange = segar; segar();
      l.$('[data-lb-semua]').onclick = function () { var n = pilih().length; cek.forEach(function (c) { c.checked = !n; }); segar(); };
      l.$('[data-cetak]').onclick = function () {
        var v = nilaiForm(l.$('form')), ids = pilih().map(function (c) { return c.dataset.lb; }), kirim = { nama: v.nama || 'KHOBAR', wa: v.wa || '', alamat: alamatRapi(v.alamat) };
        try { localStorage.setItem('kho_pengirim2', JSON.stringify({ nama: kirim.nama, wa: kirim.wa, alamat: kirim.alamat === alamatRapi(a.ambilAlamat || '') ? undefined : kirim.alamat })); localStorage.removeItem('kho_pengirim'); } catch (e) {}
        bukaLabel(list.filter(function (x) { return ids.indexOf(x.id) >= 0; }), kirim, +v.ukuran || 8);
      };
    } });
}
function htmlLabel(list, g, per) {
  var u = UKURAN_LABEL[per] || UKURAN_LABEL[8], hal = [];
  for (var i = 0; i < list.length; i += per) hal.push(list.slice(i, i + per));
  return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Label alamat buku KHOBAR</title>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap"><style>' +
    '@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Poppins,system-ui,sans-serif;color:#111;background:#e9ecec}' +
    '.alat{position:sticky;top:0;z-index:2;background:#fff;padding:12px 16px;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:14px;border-bottom:1px solid #d5dada}.alat button{font:600 15px Poppins,sans-serif;background:#095249;color:#fff;border:0;border-radius:10px;padding:11px 20px;cursor:pointer}' +
    '.hal{width:210mm;height:296.5mm;margin:14px auto;background:#fff;display:grid;grid-template-columns:repeat(' + u.k + ',1fr);grid-template-rows:repeat(' + u.b + ',1fr);overflow:hidden;break-after:page}.hal:last-child{break-after:auto}' +
    '.lb{padding:7mm 8mm 6mm;display:flex;flex-direction:column;overflow:hidden;min-width:0;min-height:0;border-bottom:.25mm dashed #aaa;border-right:.25mm dashed #aaa}.lb:nth-child(' + u.k + 'n){border-right:0}.lb:nth-last-child(-n+' + u.k + '):nth-child(n+' + (per - u.k + 1) + '){border-bottom:0}' +
    '.isi{flex:1;min-height:0;overflow:hidden;font-size:' + u.f + 'pt;line-height:1.35}.isi small{font-size:.68em;color:#444}.isi b{display:block;font-weight:700;font-size:1.12em;line-height:1.25;overflow-wrap:anywhere}.isi .hp{font-weight:600}.isi p{margin:.25em 0 0;white-space:pre-line;overflow-wrap:anywhere}' +
    '.dari{border-top:.3mm solid #111;margin-top:2mm;padding-top:1.6mm;font-size:7.5pt;line-height:1.35;display:flex;gap:4mm;justify-content:space-between}.dari div:last-child{text-align:right;white-space:nowrap;font-weight:600}' +
    '@media print{.alat{display:none}body{background:#fff}.hal{margin:0}}</style></head><body><div class="alat"><button onclick="window.print()">Cetak / Simpan PDF</button><span>' + list.length + ' label · ' + hal.length + ' lembar A4. Gunakan skala 100%, margin bawaan atau tidak ada.</span></div>' +
    hal.map(function (b) {
      return '<section class="hal">' + b.map(function (x) {
        return '<article class="lb"><div class="isi"><small>Kepada</small><b>' + h(x.nama) + '</b><span class="hp">' + h(fWa(x.wa)) + '</span><p>' + h(x.ambil ? 'Diambil sendiri' : alamatRapi(x.alamat)) + '</p></div>' +
          '<div class="dari"><div>Pengirim: <b>' + h(g.nama) + '</b>' + (g.wa ? ' · ' + h(g.wa) : '') + (g.alamat ? '<br>' + h(g.alamat.replace(/\n/g, ', ')) : '') + '</div><div>' + h(x.no) + '<br>' + x.jumlah + ' buku</div></div></article>';
      }).join('') + '</section>';
    }).join('') +
    '</body></html>';
}
function bukaLabel(list, g, per) {
  var w = window.open('', '_blank');
  if (!w) return toast('Tab baru diblokir browser. Izinkan pop-up untuk halaman ini, lalu coba lagi.', 'galat');
  w.document.open(); w.document.write(htmlLabel(list, g, per)); w.document.close();
  /* alamat panjang: huruf dikecilkan sampai muat. Dijalankan dari sini (bukan skrip di tab baru) supaya tidak menunggu font. */
  var pas = function () {
    try {
      [].forEach.call(w.document.querySelectorAll('.isi'), function (e) { var u = (UKURAN_LABEL[per] || UKURAN_LABEL[8]).f; e.style.fontSize = u + 'pt'; while (e.scrollHeight > e.clientHeight + 1 && u > 6.5) { u -= .5; e.style.fontSize = u + 'pt'; } });
    } catch (e) {}
  };
  toast('Label dibuka di tab baru', 'sukses');
  pas(); [300, 1200, 3000].forEach(function (ms) { setTimeout(pas, ms); });
  try { w.document.fonts.ready.then(pas); w.onbeforeprint = pas; } catch (e) {}
}

/* ---------- nomor resi J&T (permintaan Ustadz, 2 Jan 2027) ----------
   Isi sekaligus: tempel daftar "SHF-0012 JX123…" atau ketik per pesanan, simpan, lalu kabari satu per satu lewat WA.
   Pesan WA memuat resi, tautan resmi J&T, dan 4 digit terakhir nomor pembeli (diminta situs J&T untuk verifikasi). */
function bacaDaftarResi(teks, list) {
  var hasil = {}, gagal = [];
  String(teks || '').split(/\r?\n/).forEach(function (b) {
    var t = b.trim(); if (!t) return;
    var m = t.match(/SHF[\s-]*(\d+)/i), x = m && list.filter(function (o) { return +String(o.no).replace(/\D/g, '') === +m[1]; })[0];
    var r = (m ? t.replace(m[0], ' ') : t).toUpperCase().split(/[^A-Z0-9]+/).filter(function (k) { return /^(?=.*\d)[A-Z0-9]{8,20}$/.test(k); });
    if (!x || r.length !== 1) gagal.push(t); else hasil[x.id] = r[0];
  });
  return { hasil: hasil, gagal: gagal };
}
function gantiPesanan(d, baru) { baru.forEach(function (r) { d.pesanan.forEach(function (x, i) { if (x.id === r.id) d.pesanan[i] = r; }); }); hapusLokal(); }
function catatKabarResi(x, d, setelah) {
  return call('adminResiKabar', { id: x.id }).then(function (r) { gantiPesanan(d, [r]); if (setelah) setelah(r); }, function (e) { toast(e.message, 'galat'); });
}
function lembarResi(semua, d, ulang) {
  var list = d.pesanan.filter(function (x) { return x.produk !== 'ebook' && !x.ambil && ['lunas', 'dikirim'].indexOf(x.status) >= 0; }).sort(function (m, n) { return String(m.no).localeCompare(String(n.no)); });
  if (!list.length) return toast('Belum ada pesanan lunas yang perlu dikirim.', 'galat');
  if (list[0].resi === undefined) return toast('Fitur resi butuh Kode.gs 1.61.0. Pasang dulu, lalu coba lagi.', 'galat');
  var adaResi = list.filter(function (x) { return x.resi; }).length;
  lembar({ judul: 'Nomor resi J&T', tanpaFokus: true, lebar: true,
    isi: '<details' + (adaResi ? '' : ' open') + ' style="margin-bottom:14px"><summary style="cursor:pointer;font-weight:600;font-size:14px;padding:6px 0">Tempel daftar resi</summary>' +
      '<div class="field" style="margin:8px 0 0"><textarea class="input" data-rs-teks rows="5" placeholder="SHF-0001 JX1234567890&#10;SHF-0002 JX1234567891"></textarea><p class="hint" style="margin:6px 0 10px">Satu baris satu pesanan: nomor pesanan, lalu nomor resi.</p><button class="btn btn-garis btn-kecil" data-rs-isi data-bebas>Masukkan ke daftar</button></div><div data-rs-gagal></div></details>' +
      '<div class="kartu" style="box-shadow:none;border:1.5px solid var(--garis);padding:4px 14px">' + list.map(function (x, i) {
        return '<div style="padding:12px 0' + (i ? ';border-top:1px solid #EEF1F5' : '') + '"><div style="display:flex;justify-content:space-between;gap:10px;font-size:14px;margin-bottom:6px"><b style="min-width:0;overflow-wrap:anywhere">' + h(x.nama) + '</b><span class="hint" style="margin:0;flex:none">' + h(x.no) + '</span></div>' +
          '<input class="input" data-rs="' + h(x.id) + '" value="' + h(x.resi) + '" placeholder="Nomor resi" aria-label="Resi ' + h(x.no) + '" autocapitalize="characters" autocomplete="off" spellcheck="false">' +
          '<div data-rs-wa="' + h(x.id) + '"></div></div>';
      }).join('') + '</div>',
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" data-rs-simpan></button>',
    pasang: function (l) {
      var ambil = function (id) { return d.pesanan.filter(function (x) { return x.id === id; })[0]; }, rapi = function (v) { return v.toUpperCase().replace(/[\s-]/g, ''); };
      var inp = l.$$('[data-rs]'), ubahan = function () { return inp.filter(function (i) { return rapi(i.value) !== ambil(i.dataset.rs).resi; }); };
      var segar = function () {
        var n = ubahan().length, b = l.$('[data-rs-simpan]'); b.textContent = n ? 'Simpan ' + n + ' resi' : 'Simpan'; b.disabled = !n;
        inp.forEach(function (i) {
          var x = ambil(i.dataset.rs), w = l.$('[data-rs-wa="' + x.id + '"]'), siap = x.resi && rapi(i.value) === x.resi;
          w.innerHTML = siap ? '<a class="btn ' + (x.resiKabar ? 'btn-garis' : 'btn-wa') + ' btn-kecil" data-bebas style="margin-top:8px" target="_blank" rel="noopener" href="' + h(waLink(x.wa, pesanBuku('resi', x, d))) + '">' + ik('pesan', 'mini') + (x.resiKabar ? 'Kabari lagi' : 'Kabari lewat WA') + '</a>' + (x.resiKabar ? '<span class="hint" style="margin:0 0 0 10px">Sudah dikabari ' + h(tglKecil(x.resiKabar)) + '</span>' : '') : '';
          var a = l.$('[data-rs-wa="' + x.id + '"] a'); if (a) a.addEventListener('click', function () { catatKabarResi(x, d, function () { segar(); ulang(); }); });
        });
      };
      inp.forEach(function (i) { i.oninput = segar; }); segar();
      l.$('[data-rs-isi]').onclick = function () {
        var o = bacaDaftarResi(l.$('[data-rs-teks]').value, list), n = Object.keys(o.hasil).length;
        inp.forEach(function (i) { if (o.hasil[i.dataset.rs]) i.value = o.hasil[i.dataset.rs]; }); segar();
        l.$('[data-rs-gagal]').innerHTML = o.gagal.length ? '<div class="info" style="margin-top:10px">' + ik('x') + '<span><b>' + o.gagal.length + ' baris tidak dikenali:</b><br>' + o.gagal.map(h).join('<br>') + '</span></div>' : '';
        toast(n ? n + ' resi dimasukkan. Periksa, lalu simpan.' : 'Tidak ada resi yang dikenali.', n ? 'sukses' : 'galat');
      };
      l.$('[data-rs-simpan]').onclick = function () {
        proses(this, function () {
          return call('adminResiSimpan', { isi: ubahan().map(function (i) { return { id: i.dataset.rs, resi: rapi(i.value) }; }) }).then(function (r) {
            gantiPesanan(d, r.pesanan); toast('Resi tersimpan', 'sukses');
          });
        }).then(function () { inp.forEach(function (i) { i.value = ambil(i.dataset.rs).resi; }); segar(); ulang(); }, function () {});
      };
    } });
}
