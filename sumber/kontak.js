/* ================= nomor WA tidak aktif & email ================= */
IK.surat = '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7 7.5 6 7.5-6"/>';
function wa62(w) { var n = String(w || '').replace(/\D/g, ''); if (n[0] === '0') n = '62' + n.slice(1); else if (n[0] === '8') n = '62' + n; return n; }
/** "+62 812-3456-7890": dibaca ulang dengan rapi supaya salah ketik mudah terlihat. */
function waRapi(w) { var n = wa62(w); return '+62 ' + n.slice(2).replace(/^(\d{3})(\d{4})(\d+)$/, '$1-$2-$3'); }
function linkWaAdmin(pesan) { var k = S.boot && S.boot.kontakWa; return k ? 'https://wa.me/' + wa62(k) + (pesan ? '?text=' + encodeURIComponent(pesan) : '') : ''; }

/** Beranda peserta: peringatan bila admin menandai nomor WA-nya tidak terdaftar di WhatsApp. */
kartuWaktu = (function (asli) {
  return function (d) {
    var saya = S.boot && S.boot.saya, html = asli(d);
    if (!saya || !saya.waTidakAktif) return html;
    var link = linkWaAdmin('Assalamu\'alaikum admin KHOBAR, saya ' + saya.nama + '. Nomor WhatsApp saya yang benar adalah nomor ini (sebelumnya terdaftar ' + fWa(saya.wa) + ').');
    return '<div class="peringatan kartu-wa-salah" style="flex-wrap:wrap;align-items:flex-start">' + ik('pesan') + '<span style="flex:1;min-width:200px"><b>Nomor WhatsApp Anda tidak bisa kami hubungi</b><br>' +
      'Nomor yang terdaftar, <b>' + h(fWa(saya.wa)) + '</b>, tidak terdaftar di WhatsApp. Akibatnya Anda tidak menerima tautan grup dan info kelas. Kirim pesan ke admin dari nomor WhatsApp Anda yang benar.</span>' +
      (link ? '<a class="btn btn-wa btn-blok" style="margin-top:10px" href="' + h(link) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Hubungi admin lewat WhatsApp</a>' : '') + '</div>' + html;
  };
})(kartuWaktu);

/** Email ke peserta (membuka aplikasi email admin). */
function linkEmailWa(a) {
  var subj = 'Nomor WhatsApp Anda di KHOBAR Kelas Online';
  var isi = 'Assalamu\'alaikum ' + a.nama + ',\n\nKami dari KHOBAR Kelas Online. Nomor WhatsApp yang Anda daftarkan (' + fWa(a.wa) + ') ternyata tidak terdaftar di WhatsApp, sehingga kami belum bisa mengirim tautan grup dan info kelas.\n\n' +
    'Mohon balas email ini dengan nomor WhatsApp Anda yang benar, atau kirim pesan langsung ke admin' + (S.boot && S.boot.kontakWa ? ' di ' + fWa(S.boot.kontakWa) : '') + '.\n\nJazakumullahu khairan.\nAdmin KHOBAR';
  return 'mailto:' + encodeURIComponent(a.email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(isi);
}
function tombolKontakAdmin(a) {
  return (a.email ? '<a class="btn btn-garis btn-kecil" href="' + h(linkEmailWa(a)) + '">' + ik('surat', 'mini') + 'Kirim email</a>' : '') +
    '<button class="btn btn-garis btn-kecil" data-wa-tandai style="' + (a.waTidakAktif ? 'color:var(--merah)' : '') + '">' + ik('pesan', 'mini') + (a.waTidakAktif ? 'Lepas tanda WA tidak aktif' : 'Tandai WA tidak aktif') + '</button>';
}
function pasangTandaWa(l, akunId, a, selesai) {
  var b = l.$('[data-wa-tandai]'); if (!b) return;
  b.onclick = function () {
    var jadi = !a.waTidakAktif;
    var go = function () { proses(b, function () { return call('adminWaTandai', { id: akunId, tidakAktif: jadi }); }).then(function () { a.waTidakAktif = jadi; if (selesai) selesai(); }, function () {}); };
    if (!jadi) return go();
    konfirmasi({ judul: 'Tandai nomor WA tidak aktif?', pesan: 'Gunakan bila nomor ' + h(fWa(a.wa)) + ' tidak terdaftar di WhatsApp. Saat peserta membuka aplikasi, Beranda-nya menampilkan peringatan dan tombol untuk menghubungi admin dari nomornya yang benar. Tanda lepas otomatis bila nomornya diubah lewat Ubah data.', ya: 'Tandai' }).then(function (y) { if (y) go(); });
  };
}

/* ---------- ekspor kontak (.vcf) & email massal (BCC) dari lembar Presensi grup ---------- */
function nomorAngkatan(a) { var m = String(a.id || '').match(/(\d+)\s*$/) || String(a.nama || '').match(/(\d+)/); return ('0' + (m ? +m[1] : 1)).slice(-2); }
function kodeKelasAdmin(a) { return (S.adminRingkas && (S.adminRingkas.kelas.filter(function (k) { return k.id === a.kelasId; })[0] || {}).kode) || a.kelasId || 'KLS'; }
/** Awalan nama kontak, mis. PIS01I (ikhwan) / PIS01A (akhawat). */
function awalanKontak(a, jk) { return String(kodeKelasAdmin(a)).toUpperCase().replace(/[^A-Z0-9]/g, '') + nomorAngkatan(a) + (jk === 'P' ? 'A' : 'I'); }
function unduhTeks(nama, isi, tipe) {
  var url = URL.createObjectURL(new Blob([isi], { type: tipe }));
  var el = document.createElement('a'); el.href = url; el.download = nama; document.body.appendChild(el); el.click();
  setTimeout(function () { URL.revokeObjectURL(url); el.remove(); }, 1500);
}
function lembarEksporKontak(a, d) {
  var pilih = { siapa: 'belum', jk: 'semua' };
  var daftar = function () {
    return d.peserta.filter(function (p) { return (pilih.siapa === 'semua' || !p.grupPada) && (pilih.jk === 'semua' || (p.jk === 'P' ? 'P' : 'L') === pilih.jk) && wa62(p.wa).length >= 10; });
  };
  var vcard = function (p) { var nm = awalanKontak(a, p.jk) + ' ' + String(p.nama || '').trim(); return 'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:' + nm + '\r\nN:;' + nm + ';;;\r\nTEL;TYPE=CELL:+' + wa62(p.wa) + '\r\nEND:VCARD\r\n'; };
  var gambar = function (l) {
    var x = daftar(), tdk = x.filter(function (p) { return p.waTidakAktif; }).length;
    var contoh = x[0] ? awalanKontak(a, x[0].jk) + ' ' + x[0].nama : awalanKontak(a, 'P') + ' Nama Lengkap';
    l.$('#ringkas-kontak').innerHTML = '<b>' + x.length + ' kontak</b> akan diunduh. Contoh nama: <b>' + h(contoh) + '</b>' + (tdk ? '<br><span style="color:var(--merah)">' + tdk + ' di antaranya bertanda WA tidak aktif dan tidak ikut diunduh.</span>' : '');
  };
  lembar({ judul: 'Ekspor kontak · ' + a.nama, tanpaFokus: true,
    isi: '<form>' + pilihChip('Peserta', 'siapa', 'belum', [{ v: 'belum', t: 'Belum tercatat di grup' }, { v: 'semua', t: 'Semua peserta' }], { seg: 1 }) +
      pilihChip('Jenis', 'jk', 'semua', [{ v: 'semua', t: 'Ikhwan & akhawat' }, { v: 'L', t: 'Ikhwan' }, { v: 'P', t: 'Akhawat' }], { seg: 1 }) + '</form>' +
      '<div class="info" id="ringkas-kontak" style="display:block"></div>' +
      '<p class="hint" style="margin-top:10px">Nama kontak diawali kode kelas + angkatan + <b>I</b> (ikhwan) atau <b>A</b> (akhawat), jadi mudah dicari saat menambahkan anggota grup. Buka file .vcf di HP, lalu pilih simpan ke Kontak. Agar tidak dianggap massal oleh WhatsApp, tambahkan anggota ke grup bertahap (misalnya 20–30 orang sekali tambah, beri jeda).</p>',
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" data-unduh>' + ik('unduh', 'mini') + 'Unduh .vcf</button>',
    pasang: function (l) {
      pasangPilih(l.el, function () { var f = nilaiForm(l.$('form')); pilih.siapa = f.siapa; pilih.jk = f.jk; gambar(l); });
      gambar(l);
      l.$('[data-unduh]').onclick = function () {
        var x = daftar().filter(function (p) { return !p.waTidakAktif; });
        if (!x.length) return toast('Tidak ada kontak untuk diunduh.', 'galat');
        unduhTeks('Kontak ' + awalanKontak(a, pilih.jk === 'P' ? 'P' : 'L').slice(0, -1) + (pilih.jk === 'semua' ? '' : pilih.jk === 'P' ? 'A' : 'I') + (pilih.siapa === 'belum' ? ' belum di grup' : '') + '.vcf', x.map(vcard).join(''), 'text/vcard');
        toast(x.length + ' kontak diunduh', 'sukses');
      };
    } });
}
function lembarEmailBelum(a, d) {
  var subj = a.kelas + ' ' + a.nama + ': bergabung ke grup WhatsApp';
  var isi = function (jk) {
    var grup = jk === 'P' ? a.grupAkhawat : a.grupIkhwan;
    return 'Assalamu\'alaikum warahmatullah.\n\nAnda terdaftar sebagai peserta ' + a.kelas + ' KHOBAR, ' + a.nama + ' (' + (jk === 'P' ? 'akhawat' : 'ikhwan') + '), yang dimulai ' + (a.mulaiLabel || '') + '. ' +
      'Kami belum mencatat Anda di grup WhatsApp angkatan, padahal info penting sebelum kelas dimulai dibagikan di sana.\n\n' +
      '1. Bergabung ke grup ' + (jk === 'P' ? 'akhawat' : 'ikhwan') + ' lewat tautan ini:\n' + grup + '\n\n2. Setelah masuk, buka deskripsi grup dan ketuk tautan presensi di sana.\n\n' +
      'Bila nomor WhatsApp yang Anda daftarkan keliru, balas email ini dengan nomor yang benar.\n\nAplikasi kelas: ' + urlApp() + '\n\nJazakumullahu khairan.\nAdmin KHOBAR';
  };
  var blok = function (jk, judul) {
    var x = d.peserta.filter(function (p) { return !p.grupPada && (p.jk === 'P' ? 'P' : 'L') === jk; }), ada = x.filter(function (p) { return p.email; });
    if (!x.length) return '';
    var bcc = ada.map(function (p) { return String(p.email).trim(); }).join(','), mail = 'mailto:?bcc=' + encodeURIComponent(bcc) + '&subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(isi(jk));
    return '<div class="kartu" style="box-shadow:none;border:1.5px solid var(--garis);padding:14px;margin-bottom:12px"><b>' + judul + '</b><p class="hint" style="margin:4px 0 10px">' + x.length + ' belum tercatat · <b>' + ada.length + '</b> punya email' + (x.length > ada.length ? ' · ' + (x.length - ada.length) + ' tanpa email (hubungi lewat cara lain)' : '') + '</p>' +
      (ada.length ? (mail.length < 1900 ? '<a class="btn btn-utama btn-kecil" href="' + h(mail) + '" style="margin:0 6px 6px 0">' + ik('surat', 'mini') + 'Buka aplikasi email</a>' : '') +
        '<button class="btn btn-garis btn-kecil" data-salin-email="' + jk + '" style="margin:0 6px 6px 0">' + ik('salin', 'mini') + 'Salin daftar email (BCC)</button><button class="btn btn-garis btn-kecil" data-salin-isi="' + jk + '" style="margin-bottom:6px">' + ik('salin', 'mini') + 'Salin isi email</button>' : '') + '</div>';
  };
  lembar({ judul: 'Email ke yang belum tercatat', lebar: true, tanpaFokus: true,
    isi: '<p class="hint" style="margin-bottom:12px">Satu email untuk banyak penerima: alamat dimasukkan ke <b>BCC</b>, jadi peserta tidak saling melihat alamat email. Dikirim dari email Ustadz sendiri (Gmail umumnya membatasi ±500 penerima per hari). Ikhwan dan akhawat dikirim terpisah karena tautan grupnya berbeda.</p>' +
      blok('L', 'Grup ikhwan') + blok('P', 'Grup akhawat') +
      '<p class="hint"><b>Bila tombol "Buka aplikasi email" tidak muncul</b> (daftar terlalu panjang): buat email baru di Gmail, tempel daftar email ke kolom BCC, salin subjek "' + h(subj) + '", lalu tempel isi email.</p>',
    kaki: '<button class="btn btn-utama" data-batal>Selesai</button>',
    pasang: function (l) {
      l.$$('[data-salin-email]').forEach(function (b) { b.onclick = function () { salin(d.peserta.filter(function (p) { return !p.grupPada && p.email && (p.jk === 'P' ? 'P' : 'L') === b.dataset.salinEmail; }).map(function (p) { return String(p.email).trim(); }).join(', ')); }; });
      l.$$('[data-salin-isi]').forEach(function (b) { b.onclick = function () { salin(isi(b.dataset.salinIsi)); }; });
    } });
}

/* ---------- buku panduan peserta ---------- */
function urlPanduanBawaan() { return new URL('panduan-peserta.pdf', location.href.split('?')[0].split('#')[0]).href; }
function urlPanduan() { return (S.boot && S.boot.linkPanduan) || urlPanduanBawaan(); }
function barisPanduan() {
  return '<a class="baris" href="' + h(urlPanduan()) + '" target="_blank" rel="noopener" style="margin:12px 0;text-decoration:none;color:inherit"><span class="inisial kotak" style="background:var(--merek-muda);color:var(--merek)">' + ik('buku') + '</span>' +
    '<span class="isi"><b>Buku panduan peserta</b><small>Cara memakai aplikasi, langkah demi langkah · PDF</small></span>' + ik('unduh', 'mini') + '</a>';
}
/* Beranda: tautan panduan selama menunggu kelas dimulai */
kartuWaktu = (function (asli) {
  return function (d) { var html = asli(d); return d && (d.status === 'menunggu' || d.status === 'antre') ? html + barisPanduan() : html; };
})(kartuWaktu);
/* Profil: tautan panduan sebelum tombol Keluar */
VIEW.saya = (function (asli) {
  return function (el) { asli(el); var k = $('#b-keluar2', el); if (k && !isAdmin()) k.insertAdjacentHTML('beforebegin', barisPanduan()); };
})(VIEW.saya);
