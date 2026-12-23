
/* ================= sertifikat & transkrip (desain sertifikat dari KHOBAR) ================= */
var CSS_TRK = [
  '.sert.trk{padding:12mm 16mm 11mm;display:flex;flex-direction:column}',
  '.trk .tk-kepala{display:flex;align-items:center;gap:12px;padding-bottom:4mm;border-bottom:2px solid var(--emas)}',
  '.trk .tk-kepala img{width:15mm;height:15mm}.trk .tk-lb b{display:block;font-size:15px;letter-spacing:.16em;color:var(--hijau)}.trk .tk-lb small{font-size:10.5px;color:var(--abu)}',
  '.trk .tk-judul{flex:1;text-align:center;font-family:Cinzel,"Playfair Display",serif;font-weight:700;font-size:25px;letter-spacing:.16em;color:var(--hijau)}',
  '.trk .tk-no{text-align:right;font-size:10.5px;color:var(--abu)}.trk .tk-no b{display:block;font-size:12.5px;color:var(--tinta);letter-spacing:.04em}',
  '.trk .tk-id{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1.2mm 8mm;margin:3.5mm 0 3.5mm;font-size:11.5px}',
  '.trk .tk-id div{display:flex;gap:6px;min-width:0}.trk .tk-id span{color:var(--abu);flex:none;width:24mm}.trk .tk-id b{font-weight:600;min-width:0}',
  '.trk .tk-id .ar{font-size:15px;line-height:1}',
  '.trk .tk-isi{flex:1;display:grid;grid-template-columns:1.15fr 1fr;gap:9mm;min-height:0}',
  '.trk h4{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--emas-tua);margin:0 0 1.5mm;font-weight:600}',
  '.trk table{width:100%;border-collapse:collapse;font-size:10.5px}.trk th{text-align:left;font-weight:600;color:var(--abu);font-size:9.5px;padding:1.1mm 1.5mm;border-bottom:1px solid #C9CFD9}',
  '.trk td{padding:.75mm 1.5mm;border-bottom:1px solid #EEF0F4;vertical-align:top}.trk td.n,.trk th.n{text-align:right;white-space:nowrap}',
  '.trk tr.jml td{border-bottom:0;border-top:1px solid #C9CFD9;font-weight:600}',
  '.trk .tk-kanan{display:flex;flex-direction:column;gap:3.5mm;min-width:0}',
  '.trk .tk-akhir{display:flex;align-items:center;gap:14px;padding:3mm 4mm;border-radius:3mm;background:#F3F6F5}',
  '.trk .tk-akhir .an{font-family:"Playfair Display",serif;font-weight:700;font-size:30px;line-height:1;color:var(--hijau)}',
  '.trk .tk-akhir b{display:block;font-size:13px}.trk .tk-akhir small{font-size:10px;color:var(--abu)}',
  '.trk .tk-skala{font-size:9px;color:var(--abu);line-height:1.5}',
  '.trk .tk-kaki{margin-top:auto;display:flex;align-items:flex-end;gap:6mm}',
  '.trk .tk-ttd{flex:1;text-align:center;font-size:11px}.trk .tk-ttd .ruang{height:14mm;position:relative}',
  '.trk .tk-ttd .ttd-img{position:absolute;left:50%;bottom:-1mm;transform:translateX(-50%);max-height:18mm;max-width:50mm}',
  '.trk .tk-ttd .ttd-stempel{position:absolute;left:50%;top:50%;width:24mm;transform:translate(-95%,-60%);opacity:.82;mix-blend-mode:multiply}',
  '.trk .tk-ttd b{display:inline-block;min-width:70%;border-top:1px solid var(--tinta);padding-top:1mm;font-size:11.5px}',
  '.sert .qr{flex:none;width:24mm;text-align:center;font-size:8.5px;line-height:1.3;color:var(--abu);margin-left:auto}.sert .qr svg{display:block;width:24mm;height:24mm;margin-bottom:1mm}',
  '.trk .tk-kaki .qr{margin-left:0}'
].join('\n');
CSS_SERT += '\n' + CSS_TRK;
(function () { var s = document.createElement('style'); s.textContent = CSS_TRK; document.head.appendChild(s); })();
var SKALA_PRED = "100 Mumtaz Murtafi' · 90–99 Mumtaz · 80–89 Jayyid Jiddan · 70–79 Jayyid · 60–69 Maqbul · di bawah 60 Rasib";
function urlCek(nomor) { return location.origin + location.pathname + '?kode=' + encodeURIComponent(nomor); }
function qrSert(s) { try { return window.svgQR ? window.svgQR(urlCek(s.nomor), '#063A34') : ''; } catch (e) { return ''; } }
function htmlTranskrip(s, L, G) {
  G = G || { guru: {} };
  var t = s.guru[0] || {}, pim = G.pimpinan, cap = pim || t;
  var baris = function (list, judulKolom, tanpaRata) {
    return '<table><thead><tr><th style="width:26%">Tes</th>' + (judulKolom ? '<th>Materi</th>' : '') + '<th class="n">Dikerjakan</th><th class="n">Nilai</th></tr></thead><tbody>' + list.map(function (x) {
      return '<tr><td>' + h(x.nama.replace('Tes harian ', '').replace('Tes pekanan ', 'Pekan ')) + '</td>' + (judulKolom ? '<td>' + h(x.judul || '') + '</td>' : '') + '<td class="n">' + (x.dikerjakan || 0) + '×</td><td class="n"><b>' + fN(x.nilai) + '</b></td></tr>';
    }).join('') + (tanpaRata ? '' : '<tr class="jml"><td colspan="' + (judulKolom ? 3 : 2) + '">Rata-rata</td><td class="n">' + fN(rataTk(list)) + '</td></tr>') + '</tbody></table>';
  };
  var bobotTotal = Object.keys(s.bobot).reduce(function (a, k) { return a + (+s.bobot[k] || 0); }, 0) || 1;
  var nama = { tes_harian: 'Tes harian', tes_pekanan: 'Tes pekanan', ujian: 'Ujian akhir' };
  var rekap = '<table><thead><tr><th>Komponen</th><th class="n">Rata-rata</th><th class="n">Bobot</th><th class="n">Kontribusi</th></tr></thead><tbody>' + Object.keys(s.bobot).filter(function (k) { return s.rinci[k] !== undefined; }).map(function (k) {
    return '<tr><td>' + nama[k] + '</td><td class="n">' + fN(s.rinci[k]) + '</td><td class="n">' + s.bobot[k] + '%</td><td class="n">' + fN(Math.round(s.rinci[k] * s.bobot[k] / bobotTotal * 10) / 10) + '</td></tr>';
  }).join('') + '<tr class="jml"><td colspan="3">Nilai akhir</td><td class="n">' + fN(s.nilai) + '</td></tr></tbody></table>';
  var ttd = '<div class="tk-ttd">' + h((L.kota ? L.kota + ', ' : '') + fTgl(s.tanggal)) + '<br>' + h(t.jabatan || 'Pengajar') + '<div class="ruang">' + (G.guru.pengajar ? '<img class="ttd-img" src="' + G.guru.pengajar + '" alt="">' : '') +
    (!pim && G.stempel ? '<img class="ttd-stempel" src="' + G.stempel + '" alt="">' : '') + '</div><b>' + h(t.nama || '') + '</b></div>';
  if (pim) ttd = '<div class="tk-ttd">&nbsp;<br>' + h(pim.jabatan) + '<div class="ruang">' + (pim.img ? '<img class="ttd-img" src="' + pim.img + '" alt="">' : '') + (G.stempel ? '<img class="ttd-stempel" src="' + G.stempel + '" alt="">' : '') + '</div><b>' + h(pim.nama) + '</b></div>' + ttd;
  return '<div class="sert trk"><div class="tk-kepala"><img src="' + MARK + '" alt=""><div class="tk-lb"><b>' + h((L.namaLembaga || 'KHOBAR').toUpperCase()) + '</b><small>' + h(L.subjudul || '') + '</small></div>' +
    '<div class="tk-judul">TRANSKRIP NILAI</div><div class="tk-no">Nomor sertifikat<b>' + h(s.nomor) + '</b></div></div>' +
    '<div class="tk-id"><div><span>Nama</span><b>' + h(s.nama) + '</b></div><div><span>Kelas</span><b>' + h(s.kitab) + ' (daring)</b></div><div><span>Periode</span><b>' + h(rentangTgl(s.mulai, s.selesai)) + '</b></div>' +
    '<div><span>Nama (Arab)</span><b class="ar">' + (s.namaArab ? h(s.namaArab) : '-') + '</b></div><div><span>Angkatan</span><b>' + h(s.angkatan) + '</b></div><div><span>Tanggal lulus</span><b>' + h(fTgl(s.tanggal)) + '</b></div></div>' +
    '<div class="tk-isi"><div><h4>Tes harian · ' + s.tesHarian.length + ' bab</h4>' + baris(s.tesHarian, true) + '</div>' +
    '<div class="tk-kanan"><div><h4>Tes pekanan & ujian akhir</h4>' + baris(s.tesPekanan.concat(s.ujian), false, true) + '</div><div><h4>Rekapitulasi</h4>' + rekap + '</div>' +
    '<div class="tk-akhir"><div class="an">' + fN(s.nilai) + '</div><div><b>Predikat ' + h(s.predikat) + ' · Lulus</b><small>Batas lulus ' + s.batasLulus + '. Nilai tiap tes = nilai tertinggi dari kesempatan yang dipakai.<br>' + SKALA_PRED + '.</small></div></div>' +
    '<div class="tk-kaki">' + ttd + (s.qr ? '<div class="qr">' + s.qr + 'Pindai untuk cek keaslian</div>' : '') + '</div></div></div></div>';
}
function rataTk(list) { if (!list.length) return null; return Math.round(list.reduce(function (a, x) { return a + (+x.nilai || 0); }, 0) / list.length * 10) / 10; }
/** Pratinjau cetak: tiap peserta = halaman sertifikat lalu halaman transkrip (cocok untuk cetak bolak-balik). */
function dalamAplikasiLain() { return /\bwv\b|FBAN|FBAV|Instagram|Line\/|; ?wv\)/i.test(navigator.userAgent); }
/** Rapikan huruf besar-kecil nama untuk sertifikat: kata yang ditulis KAPITAL SEMUA atau kecil semua
 *  dijadikan Kapital Di Awal Kata. Kata campuran (mis. S.Pd, McDonald) dibiarkan. Setelah titik/tanda hubung
 *  huruf berikutnya ikut kapital (S.PD. → S.Pd., AL-FATIH → Al-Fatih); setelah apostrof tidak (MA'RUF → Ma'ruf).
 *  Sesuai EYD, bin/binti/boru/van selalu huruf kecil kecuali di awal nama. */
function rapikanNama(nama) {
  return String(nama || '').replace(/\s+/g, ' ').trim().split(' ').map(function (k, i) {
    if (i > 0 && /^(bin|binti|boru|van)$/i.test(k)) return k.toLowerCase(); /* EYD: kata bermakna 'anak dari' huruf kecil */
    var huruf = k.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
    if (!huruf || (huruf !== huruf.toUpperCase() && huruf !== huruf.toLowerCase())) return k;
    if (huruf.length === 1 && huruf === huruf.toUpperCase()) return k;
    return k.toLowerCase().replace(/(^|[.\-])([a-zà-öø-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }).join(' ');
}
function bukaSertifikat(d, judul, pilihan) {
  pilihan = pilihan || 'keduanya';
  var hal = [];
  d.sertifikat.forEach(function (s) {
    s.nama = rapikanNama(s.nama);
    s.qr = qrSert(s);
    if (pilihan !== 'transkrip') hal.push(s);
    if (pilihan !== 'sertifikat') hal.push({ __html: htmlTranskrip(s, d.lembaga, d.gambar) });
  });
  if (!hal.length) return toast('Belum ada sertifikat.', 'galat');
  cetakSertifikat(hal, d.lembaga, judul, d.gambar);
  if (dalamAplikasiLain()) { var p = document.querySelector('#cetak .ct-petunjuk'); if (p) p.insertAdjacentHTML('beforebegin', '<p class="ct-petunjuk" style="background:#FFF3E0;color:#8A4A00;border-radius:10px;padding:8px 10px">Anda membuka aplikasi dari dalam aplikasi lain (mis. Instagram/Facebook). Bila tombol Simpan PDF tidak bekerja, buka tautan aplikasi di Chrome atau Safari.</p>'); }
}
function lembarPilihCetak(muat, judul) {
  lembar({ judul: judul, isi: '<p class="hint" style="margin:-4px 0 12px">Sertifikat dan transkrip sama-sama A4 mendatar. Pilih "Keduanya" untuk mencetak bolak-balik: depan sertifikat, belakang transkrip.</p>' +
    pilihChip('Yang dicetak', 'pilih', 'keduanya', [{ v: 'keduanya', t: 'Keduanya' }, { v: 'sertifikat', t: 'Sertifikat saja' }, { v: 'transkrip', t: 'Transkrip saja' }], { seg: 1 }),
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>' + ik('unduh') + 'Buka</button>',
    pasang: function (l) {
      pasangPilih(l.el);
      l.$('[data-ok]').onclick = function () { var p = nilaiForm(l.el).pilih; proses(this, muat).then(function (d) { l.tutup(true); bukaSertifikat(d, judul, p); }, function () {}); };
    } });
}

/* ---------- cek keaslian (halaman publik ?kode=) ---------- */
function layarCek(kode) {
  $('#app').innerHTML = bingkai('<div class="kartu"><h2>Cek keaslian sertifikat</h2><p class="sub">Nomor sertifikat tercetak di sertifikat dan transkrip, mis. KHOBAR/PIS/A01/007.</p>' +
    '<form id="f-cek">' + fld('Nomor sertifikat', 'kode', kode || '', { ph: 'KHOBAR/PIS/A01/007', attr: ' autocapitalize="characters" spellcheck="false"' }) + '<button class="btn btn-utama btn-blok" type="submit">' + ik('cari') + 'Cek</button></form><div id="hasil-cek"></div></div>' +
    '<div class="kaki"><a href="' + location.pathname + '">Masuk ke ' + h('KHOBAR Kelas Online') + '</a></div>');
  var f = $('#f-cek'), cek = function () {
    var box = $('#hasil-cek'), v = f.kode.value.trim();
    if (!v) return;
    proses(f.querySelector('button'), function () { return call('sertifikatCek', { kode: v }); }).then(function (r) {
      if (r.hasil === 'sah' || r.hasil === 'dicabut') {
        var x = r.sertifikat, sah = r.hasil === 'sah';
        box.innerHTML = '<div class="cek-hasil ' + (sah ? 'sah' : 'cabut') + '">' + ik(sah ? 'centang' : 'x') + '<div><b>' + (sah ? 'Asli dan berlaku' : 'Tidak berlaku lagi') + '</b><span>' + h(x.nomor) + (sah ? '' : ' · ' + h(x.alasan)) + '</span></div></div>' +
          barisDetail('Nama', x.nama) + (x.namaArab ? barisDetail('Nama (Arab)', '', '<span class="ar">' + h(x.namaArab) + '</span>') : '') + barisDetail('Kelas', x.kelas + ' (daring)') + barisDetail('Angkatan', x.angkatan) +
          barisDetail('Predikat', x.predikat + ' · nilai ' + fN(x.nilai)) + barisDetail('Tanggal lulus', fTgl(x.tanggal));
      } else box.innerHTML = '<div class="cek-hasil tidak">' + ik('awas') + '<div><b>' + (r.hasil === 'format' ? 'Format nomor tidak dikenali' : 'Nomor tidak terdaftar') + '</b><span>' + (r.hasil === 'format' ? 'Contoh format: KHOBAR/PIS/A01/007.' : 'Periksa kembali setiap huruf dan angka.') + '</span></div></div>';
    }, function () {});
  };
  f.onsubmit = function (e) { e.preventDefault(); cek(); };
  if (kode) cek();
}

/* ---------- pengaturan sertifikat (admin) ---------- */
var SAMPEL_SERT = { nomor: 'KHOBAR/PIS/A01/007', nama: 'Ahmad Fauzi', namaArab: 'أحمد فوزي', jk: 'L', kitab: 'Pengantar Ilmu Sharaf', kitabArab: '', online: true, frasa: 'yang telah menyelesaikan kelas',
  mulai: '2026-12-07', selesai: '2027-01-08', tanggal: '2027-01-08', nilai: 92.5, predikat: 'Mumtaz', status: 'sah', angkatan: 'Angkatan 1', batasLulus: 60,
  bobot: { tes_harian: 20, tes_pekanan: 30, ujian: 50 }, rinci: { tes_harian: 94, tes_pekanan: 90.5, ujian: 93 } };
function contohSert(p, G) {
  var s = JSON.parse(JSON.stringify(SAMPEL_SERT));
  s.guru = [{ id: 'pengajar', nama: p.pengajarNama || 'Nama pengajar', jabatan: p.pengajarJabatan || 'Pengajar' }];
  s.tesHarian = []; for (var i = 1; i <= 20; i++) s.tesHarian.push({ nama: 'Tes harian Bab ' + i, judul: i === 1 ? 'Pengertian Ilmu Sharaf' : 'Judul bab ' + i, nilai: [100, 90, 95, 85][i % 4], dikerjakan: i % 3 ? 1 : 2 });
  s.tesPekanan = [1, 2, 3, 4].map(function (k) { return { nama: 'Tes pekanan ' + k, nilai: [92, 88, 90, 92][k - 1], dikerjakan: 1 }; });
  s.ujian = [{ nama: 'Ujian akhir', nilai: 93, dikerjakan: 1 }];
  return { sertifikat: [s], lembaga: { namaLembaga: p.namaLembaga || 'KHOBAR', subjudul: p.subjudul, kota: p.kota, tampilNilai: p.tampilNilai || 'predikat' }, gambar: G };
}
VIEW.sertifikat = function (el) {
  S.tabAtur = S.tabAtur || 'sert';
  muatSegar(el, 'adminPengaturan', {}, function (d) {
    var p = d.pengaturan, g = d.gambar, tab = S.tabAtur;
    var tabs = [['sert', 'Sertifikat'], ['bayar', 'Pembayaran & Kontak'], ['wa', 'Template WA'], ['akun', 'Akun saya']];
    var isi = '';
    if (tab === 'sert') {
      isi = '<div class="kartu"><form id="f-sert">' +
        '<div class="sub-judul" style="margin-top:0">Lembaga</div><div class="grid2">' + fld('Nama lembaga', 'namaLembaga', p.namaLembaga) + fld('Subjudul', 'subjudul', p.subjudul) + '</div>' +
        fld('Kota', 'kota', p.kota, { ph: 'contoh: Bandung', hint: 'Tampil sebelum tanggal: "Bandung, 8 Januari 2027".' }) +
        pilihChip('Nilai di sertifikat', 'tampilNilai', p.tampilNilai || 'predikat', [{ v: 'predikat', t: 'Predikat saja' }, { v: 'lengkap', t: 'Predikat + nilai akhir' }, { v: 'tidak', t: 'Tanpa nilai' }]) +
        '<div class="sub-judul">Pengajar</div><div class="grid2">' + fld('Nama', 'pengajarNama', p.pengajarNama, { ph: 'contoh: Iqbal Tawakal, B.A.' }) + fld('Jabatan', 'pengajarJabatan', p.pengajarJabatan, { ph: 'Pengajar' }) + '</div>' +
        '<div class="sub-judul">Pimpinan (opsional)</div><div class="grid2">' + fld('Nama', 'pimpinanNama', p.pimpinanNama, { hint: 'Kosongkan bila hanya pengajar yang tanda tangan.' }) + fld('Jabatan', 'pimpinanJabatan', p.pimpinanJabatan, { ph: 'Mudir' }) + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-utama" id="b-simpan-sert">' + ik('centang') + 'Simpan</button><button type="button" class="btn btn-garis" id="b-contoh">' + ik('mata') + 'Lihat contoh</button></div></form></div>' +
        '<div class="judul-bag"><h2>Tanda tangan & stempel</h2></div><div class="kartu"><p class="hint" style="margin:0 0 12px">Tanda tangani kertas putih polos dengan pulpen, lalu foto atau pindai. Latar putih dihapus otomatis dan tepinya dipotong.</p>' +
        kotakTtd('pengajar', 'Tanda tangan pengajar', 'Kolom "' + h(p.pengajarJabatan || 'Pengajar') + '" di sertifikat dan transkrip.', g.pengajar) +
        kotakTtd('pimpinan', 'Tanda tangan pimpinan', 'Hanya tampil bila nama pimpinan diisi.', g.pimpinan) +
        kotakTtd('stempel', 'Stempel', 'Ditempel menimpa tanda tangan pimpinan (atau pengajar bila tanpa pimpinan).', g.stempel) + '</div>';
    } else if (tab === 'bayar') {
      isi = '<div class="kartu"><form id="f-bayar"><p class="hint" style="margin:0 0 12px">Rekening ini tampil untuk peserta kelas berbayar (bersama formulir bukti transfer) dan di halaman donasi kelas gratis.</p>' +
        '<div class="grid3">' + fld('Bank', 'bankNama', p.bankNama, { ph: 'mis. BSI' }) + fld('No. rekening', 'rekeningNo', p.rekeningNo, { mode: 'numeric' }) + fld('Atas nama', 'rekeningNama', p.rekeningNama) + '</div>' +
        '<div class="grid2">' + fld('No. DANA (untuk donasi)', 'danaNo', p.danaNo, { mode: 'tel', ph: '0812…', hint: 'Metode kedua di bawah rekening bank, untuk kelas berbayar dan halaman donasi.' }) + fld('Atas nama DANA', 'danaNama', p.danaNama) + '</div>' +
        pilihChip('Halaman donasi (kelas gratis)', 'donasiAktif', p.donasiAktif || 'Y', [{ v: 'Y', t: 'Tampilkan' }, { v: 'N', t: 'Sembunyikan' }], { seg: 1, hint: 'Muncul setelah peserta mengisi penilaian, sebelum mengunduh sertifikat. Selalu bisa dilewati.' }) +
        fld('Pesan donasi', 'donasiPesan', p.donasiPesan, { tipe: 'textarea', ph: 'Kosongkan untuk memakai pesan bawaan: kelas tetap gratis, donasi sukarela, boleh dilewati.' }) +
        '<div class="grid2">' + fld('Akun media sosial', 'sosmed', p.sosmed, { ph: '@khobar.id', hint: 'Tampil di flyer dan landing page.' }) + fld('WA admin (untuk pertanyaan)', 'kontakWa', p.kontakWa, { mode: 'tel', ph: '0812…' }) + '</div>' +
        fld('Facebook Page', 'fbUrl', p.fbUrl, { ph: 'https://web.facebook.com/…', hint: 'Tampil di landing page (Ikuti KHOBAR).' }) +
        fld('Kanal YouTube', 'ytUrl', p.ytUrl, { ph: 'https://youtube.com/@…', hint: 'Tampil di landing page dengan keterangan "Segera hadir".' }) +
        fld('Tautan saluran / grup info KHOBAR', 'linkInfo', p.linkInfo, { ph: 'https://whatsapp.com/channel/…', hint: 'Ditawarkan kepada pendaftar di <b>daftar tunggu</b> agar mereka tahu saat angkatan berikutnya dibuka. Paling cocok: Saluran WhatsApp KHOBAR.' }) +
        fld('Tautan buku panduan peserta', 'linkPanduan', p.linkPanduan, { ph: 'kosongkan untuk memakai panduan bawaan', hint: 'Tampil di menu Profil peserta dan di Beranda sebelum kelas dimulai. Bila dikosongkan, aplikasi memakai buku panduan bawaan: <b>' + h(urlPanduanBawaan()) + '</b>' }) +
        '<button type="button" class="btn btn-utama" id="b-simpan-bayar">' + ik('centang') + 'Simpan</button></form>' +
        '<div style="margin-top:14px">' + kotakTtd('qris', 'Gambar QRIS (opsional)', 'Tampil di bawah info rekening.', g.qris) + '</div></div>';
    } else if (tab === 'wa') {
      isi = bagianTemplateWa(p);
    } else {
      isi = '<div id="tab-akun"></div>';
    }

    el.innerHTML = '<div class="adm-tab" role="tablist">' + tabs.map(function (t) {
      return '<button type="button" role="tab" data-tab-atur="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + h(t[1]) + '</button>';
    }).join('') + '</div>' + isi;

    $$('[data-tab-atur]', el).forEach(function (b) {
      b.onclick = function () { jagaIsian(function () { S.tabAtur = b.dataset.tabAtur; VIEW.sertifikat(el); }); };
    });

    if (tab === 'akun') { VIEW.saya($('#tab-akun', el)); return; }
    if (tab === 'sert') {
      var f = $('#f-sert', el); pasangPilih(f);
      $('#b-simpan-sert', el).onclick = function () { proses(this, function () { return call('adminPengaturanSimpan', nilaiForm(f)); }).then(function () { toast('Pengaturan sertifikat tersimpan', 'sukses'); hapusLokal(); }, function () {}); };
      $('#b-contoh', el).onclick = function () {
        var x = nilaiForm(f);
        bukaSertifikat(contohSert(x, { guru: { pengajar: g.pengajar }, pimpinan: x.pimpinanNama ? { nama: x.pimpinanNama, jabatan: x.pimpinanJabatan || 'Pimpinan', img: g.pimpinan } : null, stempel: g.stempel }), 'Contoh sertifikat');
      };
    } else if (tab === 'bayar') {
      var fb = $('#f-bayar', el); pasangPilih(fb);
      $('#b-simpan-bayar', el).onclick = function () { proses(this, function () { return call('adminPengaturanSimpan', nilaiForm(fb)); }).then(function () { toast('Tersimpan', 'sukses'); hapusLokal(); }, function () {}); };
    } else if (tab === 'wa') {
      $$('#f-tpl textarea', el).forEach(function (t) { t.style.minHeight = '110px'; });
      $('#b-simpan-tpl', el).onclick = function () { var x = nilaiForm($('#f-tpl', el)); proses(this, function () { return call('adminPengaturanSimpan', x); }).then(function () { toast('Template tersimpan', 'sukses'); hapusLokal(); }, function () {}); };
    }
    $$('.kotak-ttd', el).forEach(function (k) {
      var jenis = k.dataset.jenis, inp = k.querySelector('input[type=file]'), hapus = k.querySelector('[data-hapus]');
      var simpan = function (data, pesan) { return call('adminGambarSimpan', { jenis: jenis, data: data }).then(function () { toast(pesan, 'sukses'); hapusLokal(); VIEW.sertifikat(el); }); };
      inp.onchange = function () {
        var file = inp.files[0]; if (!file) return;
        var lbl = inp.parentNode; lbl.classList.add('memuat');
        (jenis === 'qris' ? gambarKecil(file, 900, 'image/png') : olahGambarTtd(file, jenis)).then(function (url) { return simpan(url, 'Gambar tersimpan'); }).catch(function (e) { lbl.classList.remove('memuat'); inp.value = ''; toast(e.message, 'galat'); });
      };
      if (hapus) hapus.onclick = function () { konfirmasi({ judul: 'Hapus gambar ini?', pesan: 'Sertifikat berikutnya tampil tanpa gambar ini.', ya: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('', 'Gambar dihapus').catch(function (e) { toast(e.message, 'galat'); }); }); };
    });
  });
};
