
/* ================= pengingat WhatsApp (admin) ================= */
var JENIS_WA = [
  ['antre', 'Masuk daftar tunggu'], ['mulai', 'Kelas segera dimulai (+ tautan grup)'], ['hadir', 'Belum tercatat di grup WA'], ['materi', 'Materi hari ini'], ['tes_harian', 'Tes harian belum dikerjakan'], ['tertinggal', 'Tertinggal beberapa bab'],
  ['tes_pekanan', 'Tes pekanan (Sabtu)'], ['ujian', 'Ujian akhir dibuka'], ['toleransi', 'Masa toleransi'], ['remedial', 'Nilai belum cukup, masih ada kesempatan'],
  ['bayar', 'Pembayaran belum diterima'], ['lulus', 'Selamat lulus & unduh sertifikat'], ['daftar_lagi', 'Ajak daftar angkatan berikutnya'], ['umum', 'Pesan umum']
];
var TEMPLATE_WA = {
  mulai: "Assalamu'alaikum {nama},\n\nJazakumullahu khairan sudah mendaftar {kelas} ({angkatan}). Kelas dimulai {mulai} pukul 08.00 WIB. Bab 1 akan terbuka otomatis di aplikasi.\n\nSilakan bergabung ke grup WhatsApp angkatan untuk pengumuman: {grup}\n\nAplikasi belajar: {tautan}\nSampai jumpa di Bab 1, insyaallah.",
  hadir: "Assalamu'alaikum {nama},\n\nAnda terdaftar di {kelas} ({angkatan}), mulai {mulai}. Kami belum mencatat Anda di grup WhatsApp angkatan, padahal info penting sebelum kelas dimulai dibagikan di sana.\n\nSilakan bergabung lewat tautan ini: {grup}\n\nSetelah masuk grup, buka deskripsi grup dan ketuk tautan presensi di sana agar kehadiran Anda tercatat. Jazakumullahu khairan.",
  antre: "Assalamu'alaikum {nama},\n\nJazakumullahu khairan sudah mendaftar {kelas}. Kuota angkatan saat ini sudah penuh, jadi Anda berada di daftar tunggu nomor {urut}. Begitu angkatan berikutnya dibuka, Anda otomatis terdaftar tanpa perlu mendaftar ulang, dan kami kabari jadwal serta tautan grupnya.\n\nAgar tidak ketinggalan kabar, silakan ikuti saluran info KHOBAR: {saluran}",
  materi: "Assalamu'alaikum {nama},\n\nMateri {kelas} hari ini sudah terbuka. Cukup ±10 menit: dengarkan audionya, baca ringkasannya, lalu kerjakan tes hariannya.\n\nBuka aplikasi: {tautan}\nSemangat, sedikit demi sedikit lama-lama menjadi bukit.",
  tes_harian: "Assalamu'alaikum {nama},\n\nAlhamdulillah materinya sudah disimak. Tinggal satu langkah lagi: {tes} belum dikerjakan. Bab berikutnya terbuka setelah tes ini selesai.\n\nBuka aplikasi: {tautan}",
  tertinggal: "Assalamu'alaikum {nama},\n\nSemoga Anda sehat selalu. Di {kelas}, Anda {progres}, sementara materi sudah terbuka sampai Bab {bab_terbuka}. Tidak apa-apa, masih bisa dikejar. Boleh menyelesaikan beberapa bab dalam sehari asalkan berurutan, dan satu bab cukup ±10 menit.\n\nBuka aplikasi: {tautan}\nKami tunggu, insyaallah bisa!",
  tes_pekanan: "Assalamu'alaikum {nama},\n\nHari ini waktunya muraja'ah: {tes} sudah dibuka, dan ada kuis latihan yang seru untuk pemanasan. Yuk kerjakan selagi materi pekan ini masih segar.\n\nBuka aplikasi: {tautan}",
  ujian: "Assalamu'alaikum {nama},\n\nMasyaAllah, Anda sudah sampai di ujung perjalanan: Ujian akhir {kelas} sudah dibuka. Kerjakan dengan tenang, insyaallah hasilnya baik.\n\nBuka aplikasi: {tautan}",
  toleransi: "Assalamu'alaikum {nama},\n\nMasa belajar {kelas} sudah berakhir, dan sekarang masa toleransi sampai {batas}. Setelah tanggal itu materi dan tes ditutup. Masih ada waktu untuk menyelesaikan, termasuk {tes}.\n\nBuka aplikasi: {tautan}",
  remedial: "Assalamu'alaikum {nama},\n\nSemua tes sudah Anda kerjakan, jazakumullahu khairan. Nilai akhir saat ini {nilai}, sedikit lagi menuju batas lulus {batas_lulus}. Masih ada kesempatan kedua di beberapa tes, dan nilai tertinggi yang dipakai.\n\nBuka aplikasi: {tautan}",
  bayar: "Assalamu'alaikum {nama},\n\nTerima kasih sudah mendaftar {kelas}. Pembayaran Anda belum kami terima. Setelah transfer, mohon kirim bukti transfer dari Beranda aplikasi agar materi bisa segera dibuka.\n\nBuka aplikasi: {tautan}",
  lulus: "Assalamu'alaikum {nama},\n\nBarakallahu fiik! Anda lulus {kelas} dengan nilai akhir {nilai}. Sertifikat dan transkrip bisa diunduh dari menu Riwayat di aplikasi.\n\n{tautan}\nSemoga ilmunya bermanfaat dan menjadi pemberat timbangan kebaikan.",
  daftar_lagi: "Assalamu'alaikum {nama},\n\nTerima kasih sudah mengikuti {kelas}. Anda bisa mendaftar lagi di angkatan berikutnya, dan akun yang sama tetap dipakai. Info kelas: {info}",
  umum: "Assalamu'alaikum {nama},\n\n"
};
function teksTemplate(jenis, tpl) { var x = tpl && tpl[jenis]; return x && String(x).trim() ? x : TEMPLATE_WA[jenis] || TEMPLATE_WA.umum; }
function isiTemplate(teks, p, a) {
  var nama = String(p.nama || '').split(' ')[0];
  var data = { nama: nama, nama_lengkap: p.nama, kelas: a.kelas, angkatan: a.nama, mulai: p.mulaiLabel || a.mulaiLabel, batas: p.tolLabel || a.tolLabel, tes: p.tesBerikut || 'tes berikutnya',
    bab_terakhir: p.babTerakhir, bab_terbuka: p.babTerbuka, progres: p.babTerakhir ? 'baru sampai Bab ' + p.babTerakhir : 'belum memulai Bab 1', nilai: fNilai(p.nilaiAkhir), batas_lulus: 60, tautan: location.origin + location.pathname, info: urlLanding(a.kelasKode || a.kelasId || ''),
    grup: (p.jk === 'P' ? a.grupAkhawat : a.grupIkhwan) || '', urut: p.urut || '', saluran: a.linkInfo || '' };
  /* baris yang placeholder-nya kosong (mis. grup belum diisi) dibuang, supaya tidak terkirim "{grup}" */
  return String(teks).split('\n').filter(function (baris) { var m = baris.match(/\{(grup|saluran|urut)\}/g); return !m || m.every(function (x) { return data[x.slice(1, -1)]; }); }).join('\n')
    .replace(/\n{3,}/g, '\n\n').replace(/\{([a-z_]+)\}/g, function (m, k) { return data[k] !== undefined && data[k] !== '' ? data[k] : m; });
}
function kunciKirim(pid, jenis) { var d = new Date(Date.now() + 7 * 3600e3); return 'kho_wa_' + pid + '_' + jenis + '_' + d.toISOString().slice(0, 10); }
function lembarIngatkan(p, a, tpl, jenisAwal, selesai) {
  var jenis = jenisAwal || p.saran || 'umum';
  lembar({ judul: 'Kirim WA ke ' + p.nama, lebar: true, isi: '<form>' + fld('Jenis pesan', 'jenis', jenis, { pilihan: JENIS_WA.map(function (x) { return { v: x[0], t: x[1] + (x[0] === p.saran ? ' (disarankan)' : '') }; }) }) +
    fld('Isi pesan (bisa diubah sebelum dikirim)', 'teks', isiTemplate(teksTemplate(jenis, tpl), p, a), { tipe: 'textarea' }) + '</form><p class="hint">Tombol di bawah membuka WhatsApp dengan pesan ini; Anda tinggal menekan kirim. Template diatur di menu Pengaturan.</p>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><a class="btn btn-wa" data-kirim target="_blank" rel="noopener" href="#">' + ik('pesan') + 'Buka WhatsApp</a>',
    pasang: function (l) {
      var ta = l.$('[name=teks]'); ta.style.minHeight = '220px';
      l.$('[name=jenis]').onchange = function () { jenis = this.value; ta.value = isiTemplate(teksTemplate(jenis, tpl), p, a); };
      l.$('[data-kirim]').onclick = function () { this.href = waLink(p.wa, ta.value); try { store.set(kunciKirim(p.pid, jenis), '1'); } catch (e) {} setTimeout(function () { l.tutup(true); if (selesai) selesai(); }, 300); };
    } });
}
/** Daftar peserta yang perlu diingatkan hari ini, satu tombol WA per orang. */
function lembarPengingat(a, d, segarkan) {
  var perlu = d.peserta.filter(function (p) { return p.saran; });
  var label = {}; JENIS_WA.forEach(function (x) { label[x[0]] = x[1]; });
  var gambar = function (l) {
    var urut = perlu.slice().sort(function (x, y) { return JENIS_WA.map(function (j) { return j[0]; }).indexOf(x.saran) - JENIS_WA.map(function (j) { return j[0]; }).indexOf(y.saran); });
    l.$('#isi-pengingat').innerHTML = urut.length ? '<div class="daftar">' + urut.map(function (p) {
      var sudah = store.get(kunciKirim(p.pid, p.saran));
      return '<div class="baris" style="box-shadow:none;border:1.5px solid var(--garis)' + (sudah ? ';opacity:.55' : '') + '"><span class="isi"><b>' + h(p.nama) + '</b><span>' + h(label[p.saran]) + (p.saran === 'tertinggal' ? ' · tertinggal ' + p.tertinggal + ' bab' : '') + (sudah ? ' · sudah dikirim hari ini' : '') + '</span></span>' +
        '<button class="btn btn-wa btn-kecil" data-ingat="' + p.pid + '">' + ik('pesan', 'mini') + (sudah ? 'Lagi' : 'WA') + '</button></div>';
    }).join('') + '</div>' : kosongHtml('centang', 'Semua peserta sesuai jadwal', 'Tidak ada yang perlu diingatkan saat ini.');
    l.$$('[data-ingat]').forEach(function (b) { b.onclick = function () { var p = perlu.filter(function (x) { return x.pid === b.dataset.ingat; })[0]; lembarIngatkan(p, a, d.template, p.saran, function () { gambar(l); }); }; });
  };
  lembar({ judul: 'Pengingat WA · ' + a.nama, lebar: true, tanpaFokus: true, isi: '<p class="hint" style="margin:-4px 0 12px">Daftar ini disusun otomatis dari progres setiap peserta, beserta jenis pesan yang cocok. Ketuk WA, periksa pesannya, lalu kirim. Yang sudah dikirim hari ini ditandai.</p><div id="isi-pengingat"></div>',
    kaki: '<button class="btn btn-utama" data-batal>Selesai</button>', pasang: gambar });
}
/** Editor template di menu Pengaturan. */
function bagianTemplateWa(p) {
  return '<div class="judul-bag"><h2>Template pesan WA</h2></div><div class="kartu"><p class="hint" style="margin:0 0 12px">Dipakai tombol pengingat WA di Dashboard angkatan. Kata dalam kurung kurawal diisi otomatis: {nama} (nama depan), {nama_lengkap}, {kelas}, {angkatan}, {mulai}, {batas}, {tes}, {progres}, {bab_terakhir}, {grup} (tautan grup WA sesuai ikhwan/akhawat), {urut} (nomor daftar tunggu), {saluran} (tautan saluran info), {bab_terbuka}, {nilai}, {tautan}, {info}. Kosongkan untuk memakai teks bawaan.</p><form id="f-tpl">' +
    JENIS_WA.map(function (x) { return fld(x[1], 'tpl_' + x[0], p['tpl_' + x[0]] || '', { tipe: 'textarea', ph: TEMPLATE_WA[x[0]] }); }).join('') +
    '<button type="button" class="btn btn-utama" id="b-simpan-tpl">' + ik('centang') + 'Simpan template</button></form></div>';
}

/* ================= penyempurnaan teks (menggantikan versi bawaan KHOBAR) ================= */
/** Arah baris: baris yang memuat ≥ 2 kata Latin dibaca kiri-ke-kanan (potongan Arab tetap RTL di dalamnya); selain itu dari huruf kuat pertama. */
function arahTeks(s) {
  s = String(s || '');
  if ((s.match(/[A-Za-zÀ-ɏ]{3,}/g) || []).length >= 2) return 'ltr';
  var m = s.match(/[A-Za-zÀ-ɏ]|[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/);
  return m && /[^\x00-ɏ]/.test(m[0]) ? 'rtl' : 'ltr';
}
/** Ringkasan: "| a | b |" tabel (baris kedua "|---|---|" = baris pertama jadi judul kolom), "# " judul kecil, "- " butir, "1. " butir bernomor, "> " catatan, **tebal**, *miring* atau _miring_. */
function fmtRingkasan(s) {
  var html = '', daftar = '';
  var isi = function (x) { return bungkusAr(h(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<i>$2</i>').replace(/(^|[\s(])_(?!\s)([^_]+?)_(?=[\s.,;:!?)]|$)/g, '$1<i>$2</i>')); };
  var tutup = function () { if (daftar) { html += '</' + daftar + '>'; daftar = ''; } };
  var tabel = [];
  var selTabel = function (t) { return t.replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); }); };
  var tutupTabel = function () {
    if (!tabel.length) return;
    var pisah = tabel.length > 1 && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(tabel[1]);
    var rows = tabel.filter(function (t, i) { return !(pisah && i === 1); }).map(selTabel), kol = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var acuan = rows[0].filter(function (c) { return c; }), rtl = acuan.length && acuan.every(function (c) { return arahTeks(c) === 'rtl'; });
    var sel = function (c, tag) { var ar = c && arahTeks(c) === 'rtl'; return '<' + tag + (ar ? ' class="ar" dir="rtl"' : '') + '>' + isi(c) + '</' + tag + '>'; };
    html += '<div class="tabel-bungkus" dir="' + (rtl ? 'rtl' : 'ltr') + '"><table>' + rows.map(function (r, i) {
      while (r.length < kol) r.push('');
      return (pisah && i === 0 ? '<thead>' : i === (pisah ? 1 : 0) ? '<tbody>' : '') + '<tr>' + r.map(function (c) { return sel(c, pisah && i === 0 ? 'th' : 'td'); }).join('') + '</tr>' + (pisah && i === 0 ? '</thead>' : '');
    }).join('') + '</tbody></table></div>';
    tabel = [];
  };
  String(s || '').split('\n').forEach(function (baris) {
    var t = baris.trim(), m;
    if (/^\|.*\|$/.test(t) && t.length > 2) { tutup(); tabel.push(t); return; }
    tutupTabel();
    if ((m = t.match(/^[-•]\s+(.*)$/)) || (m = t.match(/^\d+[.)]\s+(.*)$/))) {
      var jenis = /^\d/.test(t) ? 'ol' : 'ul';
      if (daftar !== jenis) { tutup(); html += '<' + jenis + '>'; daftar = jenis; }
      html += '<li dir="' + arahTeks(m[1]) + '">' + isi(m[1]) + '</li>'; return;
    }
    tutup();
    if (/^#\s+/.test(t)) html += '<h4 dir="' + arahTeks(t) + '">' + isi(t.replace(/^#\s+/, '')) + '</h4>';
    else if (/^>\s*/.test(t)) html += '<div class="info" style="margin:8px 0" dir="' + arahTeks(t) + '"><span>' + isi(t.replace(/^>\s*/, '')) + '</span></div>';
    else if (!t) html += '<div class="sela"></div>';
    else html += '<p dir="' + arahTeks(t) + '"' + (arahTeks(t) === 'rtl' ? ' class="baris-ar"' : '') + '>' + isi(t) + '</p>';
  });
  tutup(); tutupTabel();
  return '<div class="ringkasan teks-soal">' + html + '</div>';
}
