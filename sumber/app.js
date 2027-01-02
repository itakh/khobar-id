
/* ================= transport ================= */
var S = { token: store.get('kho_token'), boot: null, view: 'beranda', pid: store.get('kho_pid'), cache: {}, offset: 0 };
var UJ = null, KZ = null;
function kini() { return Date.now() + S.offset; }
var BATAS_FETCH = { bootstrap: 40000, login: 40000, audioAmbil: 120000 };
/* Permintaan ke Apps Script: teks biasa (tanpa preflight CORS), batas waktu, satu kali ulang untuk permintaan baca. */
function kirimFetch(aksi, data, token, ulang) {
  window.__khMinta = (window.__khMinta || 0) + 1;
  var ctl = window.AbortController ? new AbortController() : null, batas = BATAS_FETCH[aksi] || 60000;
  var tm = ctl ? setTimeout(function () { ctl.abort(); }, batas) : null;
  var selesai = function () { window.__khMinta--; if (tm) clearTimeout(tm); };
  return fetch(window.KHOBAR_API, { method: 'POST', body: JSON.stringify({ aksi: aksi, data: data || {}, token: token }), redirect: 'follow', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
    .then(function (r) {
      if (!r.ok) throw { pesan: 'Server menjawab dengan galat (HTTP ' + r.status + '). Coba lagi sebentar lagi.', jenis: 'ditolak' };
      return r.text().then(function (t) {
        try { return JSON.parse(t); } catch (e) { throw { pesan: 'Permintaan belum berhasil diproses. Mohon coba lagi sebentar lagi.', jenis: 'ditolak' }; }
      });
    })
    .then(function (r) { selesai(); return r; }, function (e) {
      selesai();
      if (ulang > 0 && !(e && e.pesan)) return kirimFetch(aksi, data, token, ulang - 1);
      var msg = e && e.pesan ? e.pesan : e && e.name === 'AbortError' ? 'Server tidak menjawab dalam ' + Math.round(batas / 1000) + ' detik. Coba lagi sebentar lagi.' : 'Tidak bisa terhubung ke server. Periksa sinyal internet lalu coba lagi.';
      var err = new Error(msg); err.jenis = e && e.jenis ? e.jenis : e && e.name === 'AbortError' ? 'waktu' : 'jaringan'; throw err;
    });
}
var AKSI_BACA = { status: 1, bootstrap: 1, beranda: 1, riwayat: 1, materiBuka: 1, tesMulai: 1, adminRingkas: 1, bukuInfo: 1, adminPesananBuku: 1 };
/* Coba ulang otomatis saat server ramai (batas 30 permintaan bersamaan di Apps Script, atau antrean tulis penuh).
   Jeda makin panjang + acak, supaya permintaan yang datang serentak tidak kembali serentak.
   Permintaan tulis hanya diulang bila jelas belum diproses server: ditolak sebelum dijalankan (HTTP/halaman galat Google)
   atau antrean tulis penuh (SIBUK). Putus sinyal / waktu habis pada permintaan tulis tidak diulang, agar tidak tercatat dua kali. */
var ULANG_MAKS = 3;
function jedaUlang(n) { return new Promise(function (ok) { setTimeout(ok, 1200 * Math.pow(2, n) + Math.random() * 1500); }); }
/* "Server sedang ramai" hanya dikatakan bila memang puluhan peserta online bersamaan (≥ 50, dari data peserta online ≤ 10 menit terakhir). */
function memangRamai() { return !!(S.online && S.online.o && +S.online.o.n >= 50 && Date.now() - S.online.t < 600000); }
function kabarRamai(n) { if (n === 0) toast((memangRamai() ? 'Server sedang ramai, permintaan Anda tetap diproses.' : 'Permintaan sedang diproses, mohon bersabar.') + ' Tidak perlu diketuk ulang.'); }
function ramaiServer(r) { return r && !r.ok && (r.kode === 'SIBUK' || (r.kode === 'SERVER' && /too many|simultan|simultaneous|invoked|terlalu banyak|timed out|lock/i.test(String(r.detail || '')))); }
function kirim(aksi, data, n) {
  if (!window.KHOBAR_API) return Promise.reject(new Error('Alamat server belum diisi di index.html.'));
  n = n || 0;
  var baca = !!AKSI_BACA[aksi];
  return kirimFetch(aksi, data, S.token, baca ? 1 : 0).then(function (r) {
    if (r && r.kini) S.offset = r.kini - Date.now();
    if (n < ULANG_MAKS && (ramaiServer(r) || (baca && r && !r.ok && r.kode === 'SERVER'))) { kabarRamai(n); return jedaUlang(n).then(function () { return kirim(aksi, data, n + 1); }); }
    return r;
  }, function (e) {
    if (n < ULANG_MAKS && (e.jenis === 'ditolak' || (baca && e.jenis !== 'waktu'))) { kabarRamai(n); return jedaUlang(n).then(function () { return kirim(aksi, data, n + 1); }); }
    throw e;
  });
}
function call(aksi, data) {
  var token = S.token;
  return kirim(aksi, data).then(function (r) {
    if (token !== S.token) return new Promise(function () {});
    if (r && r.ok) return r.data;
    var err = new Error((r && r.error) || 'Terjadi kesalahan.'); err.kode = r && r.kode;
    if (err.kode === 'SESI') { if (!S.token) return new Promise(function () {}); keluarLokal(); toast(err.message, 'galat'); }
    throw err;
  });
}
function layarGalat(pesan, ulang) {
  $('#app').innerHTML = '<div class="galat-blok">' + ik('awas') + '<b>Gagal memuat</b><p>' + h(pesan) + '</p><button class="btn btn-utama" id="b-ulang">' + ik('ulang') + 'Coba lagi</button></div>';
  $('#b-ulang').onclick = ulang;
}

/* ================= label & format ================= */
var LABEL_STATUS = { menunggu: ['Menunggu dimulai', ''], aktif: ['Sedang berjalan', 'merek'], toleransi: ['Masa toleransi', 'oranye'], lulus: ['Lulus', 'hijau'],
  tidak_lulus: ['Belum lulus', 'merah'], tidak_selesai: ['Tidak selesai', 'merah'], dipindah: ['Dipindah', ''], batal: ['Dibatalkan', ''] };
function chipStatus(s) { var x = LABEL_STATUS[s] || [s, '']; return '<span class="chip ' + x[1] + '">' + h(x[0]) + '</span>'; }
function fNilai(n) { return n === null || n === undefined || n === '' ? '-' : String(Math.round(n * 10) / 10).replace('.', ','); }
function fSisa(ms) {
  if (ms <= 0) return 'sekarang';
  var m = Math.floor(ms / 60000), j = Math.floor(m / 60), hr = Math.floor(j / 24);
  if (hr >= 1) return hr + ' hari' + (j % 24 ? ' ' + (j % 24) + ' jam' : '');
  if (j >= 1) return j + ' jam' + (m % 60 ? ' ' + (m % 60) + ' menit' : '');
  return Math.max(1, m) + ' menit';
}
function hariLagi(ms) { var d = Math.ceil((ms - kini()) / 864e5); return d <= 0 ? 'hari ini' : d === 1 ? 'besok' : d + ' hari lagi'; }
var IKON_TIPE = { materi: 'buku', tes_harian: 'ujian', tes_pekanan: 'ujian', kuis_latihan: 'kilat', ujian: 'piagam' };
function judulUnit(u) { return u.tipe === 'materi' && u.judul && u.judul !== u.nama ? u.nama + ' · ' + u.judul : u.nama; }

/* ================= masuk, daftar, setup ================= */
function mulai() {
  var q = {}; location.search.replace(/^\?/, '').split('&').forEach(function (p) { if (!p) return; var a = p.split('='); q[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || '1'); });
  if (q.kode) return layarCek(q.kode === '1' ? '' : q.kode);
  if (q.info) return layarLanding(q.info === '1' ? '' : q.info);
  if (q.daftar && !S.token) return layarDaftar(q.daftar === '1' ? '' : q.daftar);
  if (q.daftar && S.token) { S.daftarTunda = q.daftar; history.replaceState(null, '', location.pathname); }
  if (q.ke === 'grup') { try { store.set('kho_ke_grup', '1'); } catch (e) {} history.replaceState(null, '', location.pathname); }
  if (S.token) return muatBoot();
  layarMasuk();
}
function bingkai(isi) { return '<div class="masuk-wrap"><div class="masuk"><img class="logo" src="' + LOGO + '" alt="KHOBAR">' + isi + '</div></div>'; }
var STATUS_PUB = null;
function ambilStatus() { return STATUS_PUB ? Promise.resolve(STATUS_PUB) : call('status').then(function (d) { STATUS_PUB = d; setTimeout(function () { STATUS_PUB = null; }, 60000); return d; }); }
function layarMasuk() {
  $('#app').innerHTML = '<div class="memuat"><div><div class="spin"></div>Memuat…</div></div>';
  ambilStatus().then(function (d) {
    if (!d.siap) return layarSetup();
    var buka = d.kelas.some(function (k) { return k.buka; });
    $('#app').innerHTML = bingkai('<div class="kartu"><h2>Assalamu\'alaikum</h2><p class="sub">Masuk untuk melanjutkan belajar di ' + h(d.aplikasi) + '.</p>' +
      '<form id="f-masuk">' + fld('Nomor WhatsApp', 'wa', store.get('kho_wa') || '', { ac: 'tel', mode: 'tel', ph: 'contoh: 0812 3456 7890' }) + fldPw('Password', 'password') +
      '<button class="btn btn-utama btn-blok" type="submit">Masuk</button></form>' +
      (buka ? '<div class="atau"><span>belum punya akun?</span></div><button class="btn btn-aksen btn-blok" id="b-daftar">' + ik('daftar') + 'Daftar kelas gratis</button>' : '') + '</div>' +
      '<div class="kaki">Lupa password? Hubungi admin KHOBAR lewat WhatsApp untuk mengatur ulang.<br><a href="?info">Info kelas</a> · <a href="?kode">Cek keaslian sertifikat</a> · versi ' + h(d.versi) + '</div>');
    if ($('#b-daftar')) $('#b-daftar').onclick = function () { layarDaftar(); };
    pasangLihatPw($('#app'));
    var f = $('#f-masuk');
    f.onsubmit = function (e) {
      e.preventDefault();
      var x = nilaiForm(f);
      if (!x.wa || !x.password) return toast('Isi nomor WhatsApp dan password.', 'galat');
      proses(f.querySelector('button[type=submit]'), function () { return call('login', x); }).then(function (r) { store.set('kho_wa', x.wa); simpanToken(r.token); muatBoot(); }, function () {});
    };
  }).catch(function (e) { layarGalat(e.message, layarMasuk); });
}
function simpanToken(t) { S.token = t; store.set('kho_token', t); }
function layarSetup() {
  $('#app').innerHTML = bingkai('<div class="kartu"><h2>Siapkan aplikasi</h2><p class="sub">Langkah ini hanya sekali. Buat akun admin.</p><form id="f-setup">' +
    fld('Nama lengkap', 'nama', '', { wajib: 1 }) + fld('Nomor WhatsApp', 'wa', '', { wajib: 1, mode: 'tel', ac: 'tel' }) +
    fldPw('Password (minimal 6 karakter)', 'password', 'new-password') + fldPw('Ulangi password', 'ulang', 'new-password') +
    '<button class="btn btn-utama btn-blok" type="submit">Siapkan &amp; masuk</button></form></div>');
  pasangLihatPw($('#app'));
  var f = $('#f-setup');
  f.onsubmit = function (e) { e.preventDefault(); proses(f.querySelector('button[type=submit]'), function () { return call('setup', nilaiForm(f)); }).then(function (r) { simpanToken(r.token); muatBoot(); }, function () {}); };
}
function infoAngkatan(k) {
  if (k.angkatan) return '<span class="chip hijau">' + h(k.angkatan.nama) + ' · mulai ' + h(k.angkatan.label) + (k.angkatan.sisa !== null && k.angkatan.sisa <= 10 ? ' · sisa ' + k.angkatan.sisa + ' kursi' : '') + '</span>';
  if (k.buka && k.tutup) return '<span class="chip">' + (k.penuh ? 'Kuota penuh · pendaftaran ditutup' : 'Pendaftaran ditutup') + '</span>';
  return k.buka ? '<span class="chip aksen">' + (k.penuh ? 'Kuota ' + h(k.penuh) + ' penuh · daftar tunggu' : 'Daftar tunggu angkatan berikutnya') + '</span>' : '<span class="chip">Pendaftaran belum dibuka</span>';
}
function layarDaftar(kelasAwal) {
  $('#app').innerHTML = '<div class="memuat"><div><div class="spin"></div>Memuat…</div></div>';
  ambilStatus().then(function (d) {
    var kelas = d.kelas.filter(function (k) { return k.buka; });
    if (!kelas.length) { toast('Pendaftaran belum dibuka.', 'galat'); return layarMasuk(); }
    var pilih = (kelas.filter(function (k) { return k.id === kelasAwal || k.kode === kelasAwal; })[0] || kelas[0]).id;
    $('#app').innerHTML = bingkai('<div class="kartu"><h2>Daftar kelas</h2><p class="sub">Isi data berikut. Akun ini dipakai untuk semua kelas KHOBAR.</p><form id="f-daftar">' +
      (kelas.length > 1 ? pilihChip('Kelas yang ingin diikuti', 'kelasId', pilih, kelas.map(function (k) { return { v: k.id, t: k.nama }; }), { wajib: 1 }) : '<input type="hidden" name="kelasId" value="' + h(pilih) + '">') +
      '<div class="info" id="info-kelas"></div>' +
      fld('Nama lengkap', 'nama', '', { wajib: 1, ac: 'name' }) +
      fld('Nama untuk sertifikat', 'namaSertifikat', '', { hint: 'Tulis persis seperti yang ingin dicetak. Boleh dikosongkan bila sama dengan nama lengkap.' }) +
      pilihChip('Jenis kelamin', 'jk', '', [{ v: 'L', t: 'Ikhwan' }, { v: 'P', t: 'Akhawat' }], { seg: 1, wajib: 1 }) +
      fld('Nomor WhatsApp', 'wa', '', { wajib: 1, mode: 'tel', ac: 'tel', ph: 'contoh: 0812 3456 7890', hint: 'Dipakai untuk masuk ke aplikasi.' }) +
      fld('Kota', 'kota', '', { ph: 'contoh: Bandung' }) +
      pilihChip('Pengalaman belajar sharaf', 'pengalaman', '', ['Belum pernah', 'Pernah sedikit', 'Sudah pernah belajar']) +
      fld('Email', 'email', '', { tipe: 'email', ac: 'email', wajib: 1, hint: 'Dipakai bila nomor WhatsApp Anda tidak bisa dihubungi.' }) +
      '<p class="hint" style="margin:-4px 0 12px">Nama Anda akan tampil di papan peringkat angkatan bersama nilai, untuk saling memotivasi. Nomor WA tidak ditampilkan.</p>' +
      fldPw('Buat password (minimal 6 karakter)', 'password', 'new-password') + fldPw('Ulangi password', 'ulang', 'new-password') +
      '<button class="btn btn-utama btn-blok" type="submit">' + ik('daftar') + 'Daftar</button></form>' +
      '<div class="atau"><span>sudah punya akun?</span></div><button class="btn btn-garis btn-blok" id="b-ke-masuk">Masuk</button></div>');
    var f = $('#f-daftar');
    var segarInfo = function () {
      var x0 = nilaiForm(f), id = x0.kelasId, k = kelas.filter(function (x) { return x.id === id; })[0];
      var tutup = k.tutup || (x0.jk && k['tutup' + x0.jk]) || '';
      f.querySelector('button[type=submit]').style.display = tutup ? 'none' : '';
      var kotak = $('#tutup-daftar'); if (kotak) kotak.remove();
      if (tutup) { $('#info-kelas').insertAdjacentHTML('afterend', '<div id="tutup-daftar" style="margin-bottom:14px">' + htmlTutupDaftar(tutup, d) + '</div>'); if (x0.jk) $('#tutup-daftar').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      /* kelas tutup untuk semua: sembunyikan isian; tutup untuk satu jenis kelamin: isian tetap (perlu memilih ikhwan/akhawat) */
      var lewat = false; Array.prototype.forEach.call(f.children, function (el) { if (el.id === 'info-kelas') { lewat = true; return; } if (lewat && el.id !== 'tutup-daftar') el.style.display = k.tutup ? 'none' : ''; });
      var bawah = $('.atau', f.parentNode); if (bawah) bawah.style.display = '';
      $('#info-kelas').innerHTML = ik('buku') + '<span><b>' + h(k.nama) + '</b>' + (k.deskripsi ? '<br>' + h(k.deskripsi) : '') + '<br><b>' + (+k.biaya > 0 ? 'Biaya ' + rupiah(k.biaya) + '</b> (dibayar setelah mendaftar, dengan mengirim bukti transfer)' : 'Gratis</b>') + '<br><span style="display:inline-block;margin-top:6px">' + infoAngkatan(k) + '</span></span>';
    };
    pasangPilih(f, function (n) { if (n === 'kelasId' || n === 'jk') segarInfo(); }); segarInfo(); pasangLihatPw(f);
    $('#b-ke-masuk').onclick = layarMasuk;
    f.onsubmit = function (e) {
      e.preventDefault();
      var x = nilaiForm(f);
      if (!x.nama) return toast('Isi nama lengkap.', 'galat');
      if (!x.jk) return toast('Pilih ikhwan atau akhawat.', 'galat');
      if (!x.wa) return toast('Isi nomor WhatsApp.', 'galat');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(x.email || '').trim())) return toast('Isi email yang aktif.', 'galat');
      if ((x.password || '').length < 6) return toast('Password minimal 6 karakter.', 'galat');
      if (x.password !== x.ulang) return toast('Ulangan password tidak sama.', 'galat');
      var tombol = f.querySelector('button[type=submit]');
      /* baca ulang nomor dengan rapi: salah ketik lebih mudah terlihat */
      lembar({ judul: 'Periksa kontak Anda', tanpaFokus: true,
        isi: '<p style="color:var(--muted)">Admin akan menghubungi Anda (tautan grup, info kelas) lewat dua kontak ini. Mohon periksa sekali lagi:</p>' +
          '<div class="sub-judul">Nomor WhatsApp</div><div class="nomor-cek">' + h(waRapi(x.wa)) + '</div>' +
          '<div class="nomor-grup">' + ik('grup') + '<div><b>Nomor inilah yang harus masuk grup WhatsApp kelas</b><span>Admin memanggil (mention) dan mencocokkan presensi lewat nomor ini. Bila Anda bergabung dengan nomor lain, panggilan admin tidak akan sampai kepada Anda.</span></div></div>' +
          '<div class="sub-judul">Email</div><div class="nomor-cek" style="font-size:17px;word-break:break-all">' + h(String(x.email).trim()) + '</div>' +
          '<label class="cek-grup"><input type="checkbox" data-setuju> <span>Saya akan masuk grup WhatsApp memakai nomor <b>' + h(waRapi(x.wa)) + '</b>, bukan nomor lain.</span></label>' +
          '<p style="color:var(--muted)">Pastikan nomor WhatsApp <b>benar dan aktif</b>, dan email <b>benar dan bisa Anda buka</b>. Keduanya tidak bisa Anda ubah sendiri setelah mendaftar.</p>',
        kaki: '<button class="btn btn-garis" data-batal>Perbaiki</button><button class="btn btn-utama" data-ok disabled>Benar, daftar</button>',
        pasang: function (l) {
          var cb = l.$('[data-setuju]'), ok = l.$('[data-ok]');
          cb.onchange = function () { ok.disabled = !cb.checked; };
          ok.onclick = function () { if (!cb.checked) return; l.tutup(true); kirimDaftar(); };
        } });
      var kirimDaftar = function () { proses(tombol, function () { return call('daftar', x); }).then(function (r) {
        store.set('kho_wa', x.wa); simpanToken(r.token); S.pid = r.pendaftaran.id; store.set('kho_pid', S.pid);
        S.sambut = r.pendaftaran; history.replaceState(null, '', location.pathname); muatBoot();
      }, function (e) { if (e.kode === 'ADA') setTimeout(layarMasuk, 1500); }); };
    };
  }).catch(function (e) { layarGalat(e.message, function () { layarDaftar(kelasAwal); }); });
}
function lembarSambut(p, b) {
  if (!p.antre && b && b.fase === 'bayar') {
    return lembar({ judul: 'Pendaftaran berhasil', tanpaFokus: true, isi: '<div class="layar-tengah" style="min-height:0;padding:0"><div><div style="background:var(--hijau-muda);color:var(--hijau);width:64px;height:64px;border-radius:20px;display:grid;place-items:center;margin:0 auto 12px">' + ik('centang') + '</div>' +
      '<p style="margin-bottom:10px">Alhamdulillah, Anda terdaftar di <b>' + h(p.angkatan) + '</b>.</p>' +
      '<p class="hint"><b>Langkah berikutnya: pembayaran.</b> Transfer biaya kelas, lalu kirim bukti transfernya di halaman berikut. Setelah admin mengecek pembayaran, tautan grup WhatsApp dikirim ke WhatsApp Anda (atau email bila WhatsApp tidak bisa dihubungi).</p></div></div>',
      kaki: '<button class="btn btn-utama" data-batal>Ke halaman pembayaran</button>' });
  }
  if (!p.antre && b && b.angkatan && b.angkatan.grup) return lembarMasukGrup(b, true);
  lembar({ judul: 'Pendaftaran berhasil', tanpaFokus: true, isi: '<div class="layar-tengah" style="min-height:0;padding:0"><div><div class="ikon-besar" style="background:var(--hijau-muda);color:var(--hijau);width:64px;height:64px;border-radius:20px;display:grid;place-items:center;margin:0 auto 12px">' + ik('centang') + '</div>' +
    '<p style="margin-bottom:10px">Alhamdulillah. ' + (p.antre ? (p.penuh ? 'Kuota ' + h(p.penuh) + ' sudah penuh' : 'Angkatan yang sedang berjalan sudah dimulai') + ', jadi Anda masuk <b>daftar tunggu angkatan berikutnya</b>. Begitu angkatan baru dibuka, Anda otomatis terdaftar dan jadwalnya tampil di Beranda.' + (S.boot && S.boot.linkInfo ? ' Ikuti saluran info KHOBAR agar tidak ketinggalan kabarnya.' : '') :
      'Anda terdaftar di <b>' + h(p.angkatan) + '</b>' + (b && b.periode ? ', mulai <b>' + h(b.periode.mulaiLabel) + '</b> pukul ' + h(String(b.aturan.jamRilis).replace(':', '.')) + ' WIB' : '') + '.') + '</p></div></div>',
    kaki: (p.antre && S.boot && S.boot.linkInfo ? '<a class="btn btn-wa" href="' + h(S.boot.linkInfo) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Ikuti saluran info</a>' : '') + '<button class="btn btn-utama" data-batal>Lanjut</button>' });
}
/** Arahan masuk grup WA (setelah daftar kelas gratis, atau dari tautan ?ke=grup yang dikirim admin setelah pembayaran diverifikasi). */
function lembarMasukGrup(b, baruDaftar) {
  var ak = b.angkatan, jk = S.boot.saya.jk === 'P' ? 'akhawat' : 'ikhwan';
  var langkah = function (n, isi) { return '<div style="display:flex;gap:10px;align-items:flex-start;margin:10px 0"><span class="inisial" style="flex:none;width:28px;height:28px;font-size:13px">' + n + '</span><div style="flex:1;line-height:1.55">' + isi + '</div></div>'; };
  lembar({ judul: baruDaftar ? 'Satu langkah lagi: masuk grup' : 'Masuk grup WhatsApp', tanpaFokus: true, isi:
    (baruDaftar ? '<p style="margin-bottom:6px">Alhamdulillah, Anda terdaftar di <b>' + h(ak.nama) + '</b>' + (b.periode ? ', mulai <b>' + h(b.periode.mulaiLabel) + '</b>' : '') + '.</p>' : '<p style="margin-bottom:6px">Pembayaran Anda sudah terverifikasi. Jazakumullahu khairan.</p>') +
    '<p style="color:var(--muted)">Semua info kelas dibagikan di grup WhatsApp. <b>Wajib</b> lakukan dua hal ini sekarang:</p>' +
    langkah(1, 'Ketuk tombol hijau di bawah untuk <b>bergabung ke grup ' + h(ak.nama) + ' (' + jk + ')</b> memakai WhatsApp nomor <b>' + h(waRapi(S.boot.saya.wa)) + '</b>, nomor yang Anda daftarkan.') +
    langkah(2, 'Di grup, buka <b>deskripsi grup</b> (ketuk nama grup di bagian atas), lalu ketuk <b>tautan presensi</b> di sana agar kehadiran Anda tercatat.') +
    '<div class="info" style="margin-top:12px">' + ik('awas') + '<span>Admin memanggil (mention) dan mencocokkan presensi lewat nomor itu. Bila Anda masuk grup dengan nomor lain, panggilan admin tidak akan sampai.</span></div>' +
    '<p class="hint" style="margin-top:12px">Setelah itu, tunggu kelas dimulai. Jadwal dan hitung mundurnya tampil di Beranda.</p>',
    kaki: '<button class="btn btn-garis" data-batal>Nanti</button><a class="btn btn-wa" href="' + h(ak.grup) + '" target="_blank" rel="noopener" data-grup>' + ik('pesan') + 'Gabung grup WA</a>',
    pasang: function (l) { l.$('[data-grup]').addEventListener('click', function () { setTimeout(function () { l.tutup(true); }, 300); }); } });
}

/* ================= muat awal & kerangka ================= */
function kunciSalinan() { return 'kho_cepat_' + String(S.token || '').slice(0, 12); }
function muatBoot() {
  var salinan = null;
  try { salinan = JSON.parse(store.get(kunciSalinan()) || 'null'); } catch (e) {}
  var cepat = !!(salinan && salinan.boot && Date.now() - salinan.waktu < 7 * 864e5);
  var minta = call('bootstrap', { beranda: true }); /* diminta sebelum halaman digambar, supaya Beranda memakai jawaban yang sama (hemat.js) */
  if (cepat) { S.boot = salinan.boot; S.beranda = salinan.beranda; S.view = 'beranda'; render(); tandaSegar(true); }
  else $('#app').innerHTML = '<div class="memuat"><div><div class="spin"></div>Memuat data…</div></div>';
  return minta.then(function (b) {
    if (cepat) tandaSegar(false);
    var br = b.beranda; delete b.beranda;
    S.boot = b;
    if (br && (!S.pid || !b.pendaftaran.some(function (p) { return p.id === S.pid; }))) S.pid = br.id;
    if (br && br.id === S.pid) { S.beranda = br; taruhLokal(kunciLokal('beranda', { pid: S.pid }), br); /* gambar ulang di bawah memakai data terbaru, bukan salinan lama di HP */ } else if (!br) S.beranda = null;
    try { store.set(kunciSalinan(), JSON.stringify({ boot: b, beranda: S.beranda, waktu: Date.now() })); } catch (e) {}
    if (!cepat || (S.view === 'beranda' && !tumpukan.length && !UJ)) render();
    if (S.sambut) { lembarSambut(S.sambut, S.beranda); S.sambut = null; }
    else if (store.get('kho_ke_grup') && !isAdmin()) {
      store.del('kho_ke_grup');
      var bg = S.beranda;
      if (bg && bg.angkatan && bg.angkatan.grup) lembarMasukGrup(bg, false);
      else if (bg && bg.fase === 'bayar') toast('Pembayaran Anda belum terverifikasi. Tautan grup muncul setelah admin mengecek pembayaran.', 'galat');
    }
    else if (S.daftarTunda && !isAdmin()) { var kd = S.daftarTunda; S.daftarTunda = null; tawarkanKelas(kd); }
  }).catch(function (e) { if (cepat) tandaSegar(false); if (e.kode !== 'SESI') { if (cepat) toast('Gagal memperbarui: ' + e.message, 'galat'); else layarGalat(e.message, muatBoot); } });
}
function isAdmin() { return !!(S.boot && S.boot.saya && S.boot.saya.admin); }
function menuSaya() {
  if (isAdmin()) return [{ id: 'beranda', t: 'Angkatan', i: 'angkatan' }, { id: 'kelas', t: 'Kelas & Materi', i: 'buku', pendek: 'Kelas' }, { id: 'peserta', t: 'Peserta & Alumni', i: 'kartu', pendek: 'Peserta' }, { id: 'testimoni', t: 'Testimoni', i: 'bintang' }, { id: 'sertifikat', t: 'Pengaturan', i: 'gir' }];
  return [{ id: 'beranda', t: 'Beranda', i: 'home' }, { id: 'unit', t: 'Materi & Tes', i: 'buku', pendek: 'Materi' }, { id: 'peringkat', t: 'Peringkat', i: 'piala' }, { id: 'riwayat', t: 'Riwayat & Nilai', i: 'bintang', pendek: 'Riwayat' }, { id: 'saya', t: 'Profil & Akun', i: 'kartu', pendek: 'Profil' }];
}
function buka(v) { catatView(v); S.view = v; render(); }
var TIK = null;
var BOOT_ULANG = 0;
function render() {
  clearInterval(TIK); TIK = null;
  /* Pengaman: data akun belum ada (salinan lama/rusak). Muat ulang sekali dari server; bila tetap kosong, kembali ke layar masuk. */
  if (!S.boot || !S.boot.saya) {
    try { catatLog('galat_js', 'gagal', 'render tanpa data akun (' + (S.boot ? 'boot tanpa saya' : 'boot kosong') + ')'); } catch (e) {}
    try { store.del(kunciSalinan()); } catch (e) {}
    if (S.token && BOOT_ULANG++ < 1) { muatBoot(); return; }
    keluarLokal(); return;
  }
  BOOT_ULANG = 0;
  var b = S.boot, menu = menuSaya(), saya = b.saya;
  var judul = S.view === 'angkatan' ? 'Angkatan' : S.view === 'saya' && isAdmin() ? 'Akun Saya' : (menu.filter(function (m) { return m.id === S.view; })[0] || {}).t || '';
  var menuOn = S.view === 'angkatan' ? 'beranda' : S.view;
  $('#app').innerHTML = '<div class="shell"><aside class="sidebar"><div class="merek"><img src="' + MARK + '" alt=""><div><b>KHOBAR</b><small>Kelas Online</small></div></div><nav class="menu">' +
    menu.map(function (m) { return '<button data-v="' + m.id + '" class="' + (menuOn === m.id ? 'on' : '') + '">' + ik(m.i) + h(m.t) + '</button>'; }).join('') +
    '</nav><div class="profil"><div class="avatar ' + (saya.jk === 'P' ? '' : 'm') + '">' + h(inisial(saya.nama)) + '</div><div><b>' + h(saya.nama) + '</b><small>' + (isAdmin() ? 'Admin' : 'Peserta') + '</small></div>' +
    '<button class="btn-ikon" id="b-keluar" title="Keluar">' + ik('keluar') + '</button></div></aside>' +
    '<main><header class="topbar"><img src="' + MARK + '" alt=""><h1>' + h(judul) + '</h1><button class="avatar ' + (saya.jk === 'P' ? '' : 'm') + '" id="b-avatar" aria-label="Akun">' + h(inisial(saya.nama)) + '</button></header>' +
    '<div class="konten" id="konten"></div></main></div>' +
    '<nav class="botnav">' + menu.map(function (m) { return '<button data-v="' + m.id + '" class="' + (menuOn === m.id ? 'on' : '') + '"><span class="nb">' + ik(m.i) + '</span>' + h(m.pendek || m.t) + '</button>'; }).join('') + '</nav>';
  $$('[data-v]').forEach(function (el) { el.onclick = function (e) { e.preventDefault(); buka(el.dataset.v); }; });
  $('#b-keluar').onclick = tanyaKeluar;
  $('#b-avatar').onclick = function () { buka('saya'); };
  (VIEW[S.view] || VIEW.beranda)($('#konten'));
  window.scrollTo(0, 0);
  rwMulai();
}
function tanyaKeluar() { konfirmasi({ judul: 'Keluar?', pesan: 'Anda perlu memasukkan nomor WhatsApp dan password lagi untuk masuk.', ya: 'Keluar' }).then(function (y) { if (y) keluar(); }); }
function keluarLokal() {
  RW.siap = false; RW.view = []; hapusLokal(true); nSegar = 1; tandaSegar(false); clearInterval(TIK);
  S.token = null; S.boot = null; S.beranda = null; S.cache = {}; S.view = 'beranda'; S.akId = null; store.del('kho_token'); try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('kho_cepat_') === 0 || k.indexOf('kho_pos_') === 0) localStorage.removeItem(k); }); } catch (e) {}
  tumpukan.slice().forEach(function (t) { t(true); }); tutupTes(); layarMasuk();
}
function keluar() { kirim('logout', {}).catch(function () {}); keluarLokal(); }

/* ================= data pendaftaran terpilih ================= */
function pendaftaranIkut() { return S.boot.pendaftaran.filter(function (p) { return ['menunggu', 'aktif', 'toleransi'].indexOf(p.status) >= 0; }); }
function pilihPendaftaran(el, gambar) {
  var list = S.boot.pendaftaran, ikut = pendaftaranIkut();
  if (!list.length) return gambar(null);
  if (!S.pid || !list.some(function (p) { return p.id === S.pid; })) S.pid = (ikut[0] || list[0]).id;
  store.set('kho_pid', S.pid);
  muatSegar(el, 'beranda', { pid: S.pid }, function (d) { S.beranda = d; gambar(d); });
}
function pemilihKelas() {
  var ikut = pendaftaranIkut();
  if (ikut.length < 2) return '';
  return '<div class="filter" id="f-pd" style="margin-bottom:12px">' + ikut.map(function (p) { return '<button data-pd="' + p.id + '" class="' + (p.id === S.pid ? 'on' : '') + '">' + h(p.kelas) + '</button>'; }).join('') + '</div>';
}
function pasangPemilihKelas(el, ulang) { $$('[data-pd]', el).forEach(function (b) { b.onclick = function () { S.pid = b.dataset.pd; store.set('kho_pid', S.pid); ulang(); }; }); }
function perbaruiDari(d) {
  S.beranda = d;
  taruhLokal(kunciLokal('beranda', { pid: d.id }), d);
  S.boot.pendaftaran.forEach(function (p) { if (p.id === d.id) { p.status = d.status; p.nilaiAkhir = d.nilaiAkhir; } });
}

/* ================= halaman ================= */
var VIEW = {};
function kelasBisaDiikuti() {
  /* kelas yang sedang diikuti atau sudah lulus tidak ditawarkan lagi; kelas yang belum lulus ditawarkan di kartu statusnya sendiri */
  var ikut = pendaftaranIkut().map(function (p) { return p.kelasId; }), lulus = S.boot.pendaftaran.filter(function (p) { return p.status === 'lulus'; }).map(function (p) { return p.kelasId; });
  var ulang = S.beranda && ['tidak_lulus', 'tidak_selesai'].indexOf(S.beranda.status) >= 0 ? S.beranda.kelas.id : '';
  return S.boot.kelas.filter(function (k) { return k.buka && ikut.indexOf(k.id) < 0 && lulus.indexOf(k.id) < 0 && k.id !== ulang; });
}
function kartuDaftarKelas(judul) {
  var kelas = kelasBisaDiikuti();
  if (!kelas.length) return judul ? '' : kosongHtml('buku', 'Belum ada kelas yang dibuka', 'Pantau info pendaftaran dari KHOBAR.');
  return '<div class="judul-bag"><h2>' + (judul || 'Kelas yang dibuka') + '</h2></div><div class="daftar">' + kelas.map(function (k) {
    return '<div class="kartu"><b style="font-size:15px">' + h(k.nama) + '</b>' + (k.deskripsi ? '<p class="hint" style="margin:4px 0 8px">' + h(k.deskripsi) + '</p>' : '') + infoAngkatan(k) +
      '<div style="margin-top:12px"><button class="btn btn-utama btn-kecil" data-dk="' + k.id + '">' + ik('daftar', 'mini') + 'Daftar kelas ini</button></div></div>';
  }).join('') + '</div>';
}
/** Dibuka dari tautan ?daftar=KODE saat sudah masuk: tawarkan pendaftaran kelas itu bila belum diikuti. */
function tawarkanKelas(kode) {
  var k = S.boot.kelas.filter(function (x) { return x.id === kode || x.kode === kode; })[0];
  if (!k) return;
  if (pendaftaranIkut().some(function (p) { return p.kelasId === k.id; })) return toast('Anda sudah terdaftar di ' + k.nama + '.', 'info');
  if (!k.buka) return toast('Pendaftaran ' + k.nama + ' belum dibuka.', 'info');
  konfirmasi({ judul: 'Daftar ' + h(k.nama) + '?', pesan: 'Akun Anda dipakai untuk semua kelas. ' + (+k.biaya > 0 ? 'Biaya ' + rupiah(k.biaya) + ', dibayar setelah mendaftar.' : 'Kelas ini gratis.'), ya: 'Daftar' }).then(function (y) {
    if (y) call('daftarKelas', { kelasId: k.id }).then(function (p) { S.pid = p.id; store.set('kho_pid', p.id); S.sambut = p; try { store.del(kunciSalinan()); } catch (e) {} muatBoot(); }, function (e) { toast(e.message, 'galat'); });
  });
}
function pasangDaftarKelas(el) {
  $$('[data-dk]', el).forEach(function (b) {
    b.onclick = function () {
      proses(b, function () { return call('daftarKelas', { kelasId: b.dataset.dk }); }).then(function (p) { S.pid = p.id; store.set('kho_pid', p.id); S.sambut = p; try { store.del(kunciSalinan()); } catch (e) {} muatBoot(); }, function () {});
    };
  });
}
function unitBerikut(d) { return d.units.filter(function (u) { return u.id === d.berikut; })[0] || null; }
function kartuHariIni(d) {
  var u = unitBerikut(d);
  if (d.status === 'lulus') return '<div class="kartu banner">' + '<span class="bulat">' + ik('piala') + '</span><div class="isi"><b>Alhamdulillah, Anda lulus</b><span>Nilai akhir ' + fNilai(d.nilaiAkhir) + '. Sertifikat dan transkrip siap diunduh.</span></div><button class="btn btn-aksen btn-kecil" data-sert="' + d.id + '">' + ik('unduh', 'mini') + 'Unduh</button></div>';
  if (['tidak_lulus', 'tidak_selesai', 'dipindah', 'batal'].indexOf(d.status) >= 0)
    return '<div class="kartu"><b>' + h(LABEL_STATUS[d.status][0]) + '</b><p class="hint" style="margin-top:4px">' + (d.status === 'tidak_lulus' ? 'Nilai akhir ' + fNilai(d.nilaiAkhir) + ', belum mencapai ' + d.aturan.batasLulus + '. ' : d.status === 'tidak_selesai' ? 'Masa angkatan berakhir sebelum semua tes dikerjakan. ' : '') + (function () {
      var k = d.status === 'tidak_lulus' || d.status === 'tidak_selesai' ? S.boot.kelas.filter(function (x) { return x.id === d.kelas.id; })[0] : null;
      if (!k) return 'Anda bisa mendaftar lagi di angkatan berikutnya.</p>';
      if (!k.buka) return 'Anda bisa mengulang dari awal di angkatan berikutnya. Pendaftarannya belum dibuka; pantau info dari KHOBAR.</p>';
      return 'Anda bisa <b>mengulang dari awal</b> di angkatan berikutnya. Nilai dan riwayat angkatan ini tetap tersimpan.</p>' + infoAngkatan(k) +
        '<div style="margin-top:12px"><button class="btn btn-utama btn-kecil" data-dk="' + k.id + '">' + ik('daftar', 'mini') + 'Daftar ulang</button></div>';
    })() + '</div>';
  if (!u) {
    var ulang = d.units.filter(function (x) { return x.wajib && x.sisa > 0 && x.terbuka && x.nilai < 100; });
    if (d.semuaTes && d.nilaiAkhir < d.aturan.batasLulus) return '<div class="kartu"><b>Nilai akhir ' + fNilai(d.nilaiAkhir) + ', sedikit lagi menuju ' + d.aturan.batasLulus + '</b><p class="hint" style="margin-top:4px">' +
      (ulang.length ? 'Masih ada kesempatan kedua di ' + ulang.length + ' tes, dan nilai tertinggi yang dipakai. Pilih tes yang nilainya paling rendah di menu Materi & Tes.' : 'Semua kesempatan sudah dipakai.') + '</p>' +
      (ulang.length ? '<button class="btn btn-utama btn-blok" data-ke="unit" style="margin-top:12px">' + ik('ujian') + 'Lihat tes yang bisa diulang</button>' : '') + '</div>';
    return '<div class="kartu"><b>Semua sudah dikerjakan</b><p class="hint" style="margin-top:4px">Nilai akhir Anda sedang dihitung.</p></div>';
  }
  var aksi = u.terbuka ? '<button class="btn btn-utama btn-blok" data-unit="' + u.id + '" style="margin-top:12px">' + ik(u.tipe === 'materi' ? 'putar' : 'ujian') + (u.tipe === 'materi' ? 'Mulai belajar' : 'Kerjakan tes') + '</button>' : '';
  return '<div class="kartu"><div class="sub-judul" style="margin-top:0">Hari ini</div><div style="display:flex;gap:12px;align-items:center"><span class="inisial kotak">' + ik(u.terbuka ? IKON_TIPE[u.tipe] : 'kunci2') + '</span><div style="flex:1;min-width:0"><b style="display:block;font-size:15.5px">' + h(judulUnit(u)) + '</b>' +
    '<span class="hint">' + (u.terbuka ? (u.tipe === 'materi' ? (u.adaAudio ? 'Audio 6–10 menit + ringkasan' : 'Ringkasan materi') : 'Kesempatan ' + (u.dikerjakan + 1) + (u.maks ? ' dari ' + u.maks : '')) : h(u.pesan)) + '</span></div></div>' + aksi + '</div>';
}
function kartuWaktu(d) {
  var p = d.periode;
  if (d.fase === 'antre') return '<div class="info" style="flex-wrap:wrap">' + ik('jam') + '<span style="flex:1;min-width:200px">Anda berada di <b>daftar tunggu angkatan berikutnya</b>. Begitu angkatan baru dibuka, Anda otomatis terdaftar dan jadwal serta tautan grupnya tampil di sini.' + (S.boot.linkInfo ? ' Ikuti saluran info KHOBAR agar tidak ketinggalan kabarnya.' : '') + '</span>' + (S.boot.linkInfo ? '<a class="btn btn-wa btn-kecil" style="margin-top:8px" target="_blank" rel="noopener" href="' + h(S.boot.linkInfo) + '">' + ik('pesan', 'mini') + 'Ikuti saluran info</a>' : '') + '</div>';
  if (!p) return '';
  if (d.fase === 'menunggu') return '<div class="kartu kartu-mulai"><div class="km-label">Kelas dimulai dalam</div><div class="nilai-besar" id="hitung-mundur">' + fSisa(p.mulaiMs - kini()) + '</div><div class="km-ket">' + h(p.mulaiLabel) + ', ' + h(String(d.aturan.jamRilis).replace(':', '.')) + ' WIB · Bab 1 terbuka otomatis</div></div>';
  if (d.fase === 'toleransi' && ['aktif', 'toleransi', 'menunggu'].indexOf(d.status) >= 0) return '<div class="peringatan" style="background:var(--oranye-muda);color:#8A4A00">' + ik('jam') + '<span><b>Masa toleransi, berakhir ' + h(p.tolLabel) + '.</b> Selesaikan semua tes sebelum tanggal itu.</span></div>';
  if (d.fase === 'aktif') return '<div class="hint" style="margin:10px 2px">' + ik('jam', 'mini') + ' Masa belajar sampai <b>' + h(p.normalLabel) + '</b> (' + hariLagi(p.normalMs) + '), lalu ada masa toleransi sampai ' + h(p.tolLabel) + '.</div>';
  return '';
}
VIEW.beranda = function (el) {
  if (isAdmin()) return berandaAdmin(el);
  var saya = S.boot.saya;
  var kepala = (function () { /* tanggal Masehi + Hijriah (nama bulan baku, nav.js), sapaan salam */
    var hi = new Date(kini() + 7 * 3600e3), iso = hi.toISOString().slice(0, 10), hj = typeof tglHijri === 'function' ? tglHijri(iso) : '';
    var tgl = HARI[hi.getUTCDay()] + ', ' + hi.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    return '<div class="sapa"><small>' + h(tgl) + (hj ? ' · ' + h(hj) : '') + '</small><h2>Assalamu’alaikum, ' + h(saya.nama) + '</h2></div>';
  })();
  if (!S.boot.pendaftaran.length) { el.innerHTML = kepala + kartuDaftarKelas(); pasangDaftarKelas(el); return; }
  pilihPendaftaran(el, function (d) {
    if (d.fase === 'bayar') {
      el.innerHTML = kepala + pemilihKelas() + '<div class="hint" style="margin:-8px 2px 12px">' + h(d.kelas.nama) + (d.angkatan ? ' · ' + h(d.angkatan.nama) : '') + '</div>' +
        '<div class="info" style="margin-bottom:12px">' + ik('kunci2') + '<span>Materi, tes, dan tautan grup terbuka setelah pembayaran Anda <b>diverifikasi admin</b>.</span></div>' + kartuBayar(d);
      pasangPemilihKelas(el, function () { VIEW.beranda(el); });
      pasangKartuBayar(el, d, function () { VIEW.beranda(el); });
      return;
    }
    var ikut = ['menunggu', 'aktif', 'toleransi'].indexOf(d.status) >= 0, pr = d.progres;
    el.innerHTML = kepala + pemilihKelas() +
      '<div class="hint" style="margin:-8px 2px 12px">' + h(d.kelas.nama) + (d.angkatan ? ' · ' + h(d.angkatan.nama) : '') + (d.percobaanKe > 1 ? ' · percobaan ke-' + d.percobaanKe : '') + ' ' + chipStatus(d.status) + '</div>' +
      kartuWaktu(d) + kartuPercobaan(d) + kartuBayar(d) + (d.fase === 'bayar' ? '' : barOnline() + kartuHariIni(d)) +
      '<div class="stat-grid">' + stat('buku', 'var(--merek-muda)', 'var(--merek)', pr.materi + '/' + pr.totalMateri, 'bab selesai', 'unit') +
      stat('bintang', 'var(--aksen-muda)', 'var(--aksen-tua)', fNilai(ikut && d.nilaiSementara !== undefined ? d.nilaiSementara : d.nilaiAkhir), ikut ? 'nilai sementara' : 'nilai akhir', 'riwayat') + '</div>' +
      '<div class="kartu" style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-size:13px"><b>Progres materi</b><span class="hint">' + pr.materi + ' dari ' + pr.totalMateri + ' bab</span></div>' +
      '<div class="uj-progres" style="margin-top:8px;border-radius:9px;height:8px"><i style="width:' + (pr.totalMateri ? pr.materi / pr.totalMateri * 100 : 0) + '%"></i></div>' +
      '<p class="hint" style="margin-top:8px">Lulus bila semua tes wajib dikerjakan dan nilai akhir minimal ' + d.aturan.batasLulus + '.</p></div>' + kartuLencana(d) + kartuTestimoni(d) + kartuInfak(d) +
      (d.angkatan && d.angkatan.grup ? '<a class="btn btn-wa btn-blok" style="margin-top:12px" href="' + h(d.angkatan.grup) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Grup WhatsApp ' + h(d.angkatan.nama) + (saya.jk === 'P' ? ' (akhawat)' : ' (ikhwan)') + '</a>' + tautanWaGrup(d) : '') +
      kartuIkutiKami() + kartuDaftarKelas(pendaftaranIkut().length || S.beranda ? 'Kelas lain yang dibuka' : '');
    pasangPemilihKelas(el, function () { VIEW.beranda(el); });
    pasangKartuBayar(el, d, function () { VIEW.beranda(el); });
    pasangDaftarKelas(el);
    pasangLencana(el, d.lencana);
    pasangKartuAjak(el, d, function () { VIEW.beranda(el); });
    if ($('#b-wa-grup', el)) $('#b-wa-grup', el).onclick = function () { lembarWaGrup(d, function () { VIEW.beranda(el); }); };
    $$('[data-ke]', el).forEach(function (b) { b.onclick = function () { buka(b.dataset.ke); }; });
    $$('[data-unit]', el).forEach(function (b) { b.onclick = function () { bukaUnit(b.dataset.unit); }; });
    $$('[data-sert]', el).forEach(function (b) { b.onclick = function () { cetakSertifikatSaya(b.dataset.sert, S.boot.saya.nama); }; });
    isiOnline(el);
    jadwalSegar(el, d);
  });
};
/** Halaman tetap hidup: hitung mundur berjalan, dan daftar diperbarui sendiri saat unit berikutnya terbuka. */
function jadwalSegar(el, d) {
  clearInterval(TIK);
  var target = d.units.filter(function (u) { return u.kunciWaktu && u.rilis > kini(); }).map(function (u) { return u.rilis; }).sort()[0];
  TIK = setInterval(function () {
    if (!document.body.contains(el)) return clearInterval(TIK);
    var hm = $('#hitung-mundur', el); if (hm && d.periode) hm.textContent = fSisa(d.periode.mulaiMs - kini());
    if (target && kini() >= target + 5000 && !tumpukan.length && !UJ) { target = null; VIEW[S.view](el); }
  }, 30000);
}
function sapaan() { var j = new Date(kini() + 7 * 3600e3).getUTCHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }

VIEW.unit = function (el) {
  if (!S.boot.pendaftaran.length) { el.innerHTML = kartuDaftarKelas(); pasangDaftarKelas(el); return; }
  pilihPendaftaran(el, function (d) {
    var grup = {}, urut = [];
    d.units.forEach(function (u) {
      if (u.pemanasan && d.pemanasan && d.pemanasan.status === 'tutup' && !u.selesai && !u.dikerjakan) return;
      var k = u.pemanasan ? 'pemanasan' : u.tipe === 'ujian' ? 'akhir' : u.pekan;
      if (!grup[k]) { grup[k] = []; urut.push(k); }
      grup[k].push(u);
    });
    /* Yang harus dikerjakan berikutnya selalu paling atas, supaya tidak perlu menggulir. */
    var lanjut = ['menunggu', 'aktif', 'toleransi'].indexOf(d.status) >= 0 && unitBerikut(d) ? '<div id="unit-lanjut" style="margin-bottom:12px">' + kartuHariIni(d).replace('>Hari ini</div>', '>Lanjutkan belajar</div>') + '</div>' : '';
    el.innerHTML = pemilihKelas() + lanjut + kartuWaktu(d) + urut.map(function (k) {
      var jdl = k === 'pemanasan' ? 'Bab 0 · Pemanasan (tidak dinilai)' : k === 'akhir' ? 'Ujian akhir' : 'Pekan ' + k;
      return '<div class="judul-bag"><h2>' + jdl + '</h2></div><div class="daftar">' + grup[k].map(barisUnit).join('') + '</div>';
    }).join('') + '<p class="hint" style="margin:16px 2px">Materi terbuka setiap hari aktif pukul ' + h(String(d.aturan.jamRilis).replace(':', '.')) + ' WIB. Boleh mengejar beberapa bab sehari, asalkan berurutan.</p>';
    pasangPemilihKelas(el, function () { VIEW.unit(el); });
    $$('[data-unit]', el).forEach(function (b) { b.onclick = function () { bukaUnit(b.dataset.unit); }; });
    jadwalSegar(el, d);
  });
};
function barisUnit(u) {
  var ikon, warna, kanan = '', ket;
  if (u.selesai && u.tipe === 'materi') { ikon = 'centang'; warna = 'background:var(--hijau-muda);color:var(--hijau)'; kanan = '<span class="chip hijau">Selesai</span>'; }
  else if (u.dikerjakan) { ikon = 'centang'; warna = 'background:var(--hijau-muda);color:var(--hijau)'; kanan = u.pemanasan ? '<span class="chip">Selesai</span>' : '<span class="chip ' + (u.nilai >= 60 ? 'hijau' : 'oranye') + '">Nilai ' + fNilai(u.nilai) + '</span>'; }
  else if (u.terbuka) { ikon = IKON_TIPE[u.tipe]; warna = ''; kanan = u.pemanasan ? '<span class="chip aksen">Pemanasan</span>' : u.tipe === 'kuis_latihan' ? '<span class="chip aksen">Latihan</span>' : '<span class="chip merek">Terbuka</span>'; }
  else { ikon = 'kunci2'; warna = 'background:var(--bg);color:var(--muted)'; kanan = ''; }
  if (!u.terbuka && !u.selesai && !u.dikerjakan) ket = u.kunciWaktu && u.rilis && !u.pemanasan && (u.fase === 'aktif' || u.fase === 'toleransi' || u.fase === 'menunggu') ? 'Terbuka ' + tglKecil(u.rilis) + ', ' + jamKecil(u.rilis) + (u.pesanProgres ? ' · ' + u.pesanProgres : '') : u.pesan;
  else if (u.tipe === 'materi') ket = u.pemanasan ? (u.selesai ? 'Sudah disimak · tidak dinilai' : 'Tidak dinilai · audio + ringkasan') : (u.selesai ? 'Sudah disimak' : (u.adaAudio ? 'Audio + ringkasan' : 'Ringkasan'));
  else if (u.tipe === 'kuis_latihan') ket = 'Opsional · tidak dinilai · boleh diulang';
  else if (u.pemanasan) ket = u.dikerjakan ? 'Dikerjakan ' + u.dikerjakan + '× · tidak dinilai' : 'Tidak dinilai · untuk mencoba aplikasi';
  else ket = u.dikerjakan ? 'Dikerjakan ' + u.dikerjakan + '×' + (u.sisa !== null ? ' · sisa ' + u.sisa + ' kesempatan' : '') : (u.maks ? u.maks + ' kesempatan, nilai tertinggi dipakai' : 'Latihan');
  return '<button class="baris" data-unit="' + u.id + '"' + (u.terbuka || u.selesai || u.dikerjakan ? '' : ' style="opacity:.75"') + '><span class="inisial kotak" style="' + warna + '">' + ik(ikon) + '</span><span class="isi"><b>' + h(judulUnit(u)) + '</b><span>' + h(ket) + '</span></span><span class="kanan">' + kanan + '</span></button>';
}
function jamKecil(ms) { var d = new Date(ms + 7 * 3600e3); return ('0' + d.getUTCHours()).slice(-2) + '.' + ('0' + d.getUTCMinutes()).slice(-2) + ' WIB'; }
function fWa(w) { w = String(w || ''); if (w.indexOf('62') === 0) w = '0' + w.slice(2); return w.replace(/(\d{4})(\d{4})(\d+)/, '$1 $2 $3'); }
function tglKecil(ms) { var d = new Date(ms + 7 * 3600e3); return HARI[d.getUTCDay()].slice(0, 3) + ', ' + d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()].slice(0, 3); }
/** Lembar "memuat" yang langsung tampil saat tombol diketuk, supaya peserta tahu sedang diproses dan
    tidak mengetuk berulang (lembar menutupi layar). Kembalikan fungsi penutup. */
function lembarMemuat(pesan) {
  var l = lembar({ judul: '', tanpaFokus: true, isi: '<div class="memuat" style="min-height:22vh"><div><div class="spin"></div>' + h(pesan || 'Memuat…') + '</div></div>' });
  return function () { try { l.tutup(true); } catch (e) {} };
}
var KETUK_UNIT = {};
function bukaUnit(id) {
  var d = S.beranda;
  if (d && !d.units) { muatBoot(); return; } /* data Beranda tidak lengkap: ambil ulang, jangan macet */
  var u = d && d.units.filter(function (x) { return x.id === id; })[0];
  if (!u) return;
  if (KETUK_UNIT[id] && Date.now() - KETUK_UNIT[id] < 1500) return; /* cegah ketukan ganda */
  KETUK_UNIT[id] = Date.now();
  if (!u.terbuka) {
    if (u.selesai || u.dikerjakan) return lembarHasilUnit(u);
    return toast(u.pesan || 'Belum terbuka.', 'info');
  }
  catatLog('buka_unit', 'ok', u.nama, u.id);
  if (u.tipe === 'materi') return bukaMateri(u);
  if (u.tipe === 'kuis_latihan') return lembarKuis(u);
  if (u.sisa === 0) return lembarPembahasan(S.pid, u); /* kesempatan habis: jawaban tiap pengerjaan, kunci & pembahasan */
  mulaiTes(u);
}
function lembarHasilUnit(u) {
  lembar({ judul: judulUnit(u), tanpaFokus: true, isi: u.tipe === 'materi' ? '<p class="hint">Materi ini sudah Anda simak.</p>' :
    '<div style="display:flex;gap:14px;align-items:center"><div class="nilai-besar">' + fNilai(u.nilai) + '</div><div class="hint">' + (u.pemanasan ? 'Pemanasan tidak dinilai. ' : '') + 'Nilai tertinggi dari ' + u.dikerjakan + ' kali mengerjakan.' + (u.sisa === 0 ? '<br>Kesempatan sudah habis.' : '') + '</div></div>',
    kaki: '<button class="btn btn-utama" data-batal>Tutup</button>' });
}

/* ================= materi ================= */
var AUDIO_URL = {};
/* Materi langsung terbuka: dari salinan di HP bila pernah dibuka (lalu diperbarui diam-diam),
   atau dengan tanda "Membuka materi…" sambil menunggu server. Jadi tidak ada jeda tanpa tanda yang memancing ketukan berulang. */
function bukaMateri(u) {
  var pid = S.pid, kunci = kunciLokal('materiBuka', { pid: pid, unitId: u.id }), lokal = ambilLokal(kunci);
  var m = null, audio = null, simpanTerakhir = 0, tSimpan = null, sudahLogPutar = false, bolehSelesai = false, L = null, tertutup = false, kontenTampil = null;
  var simpanPosisi = function (paksa) {
    if (!audio || !m || m.selesai) return;
    var pos = Math.floor(audio.currentTime || 0);
    try { store.set('kho_pos_' + pid + '_' + u.id, String(pos)); } catch (e) {}
    if (paksa || Math.abs(pos - simpanTerakhir) >= 180) { simpanTerakhir = pos; call('posisiSimpan', { pid: pid, unitId: u.id, posisi: pos }).catch(function () {}); }
  };
  var judulHtml = function (x) { return h(x.nama) + (x.judul && x.judul !== x.nama ? ' <span style="font-weight:500;color:var(--muted)">· ' + h(x.judul) + '</span>' : ''); };
  var aktifkan = function () { if (!bolehSelesai) { bolehSelesai = true; var t = L && L.$('#b-selesai'); if (t) t.disabled = false; } };
  var cekGulir = function () { var isi = L && L.$('.lembar-isi'); if (isi && m && !m.adaAudio && !m.selesai && isi.scrollTop + isi.clientHeight >= isi.scrollHeight - 30) aktifkan(); };
  var aturTombol = function () {
    var tombol = L.$('#b-selesai'); if (!tombol || tombol.disabled && tombol.querySelector('.spin')) return;
    if (m.selesai) { bolehSelesai = true; tombol.disabled = false; tombol.innerHTML = m.berikut ? ik('ujian') + (m.pemanasan ? 'Kerjakan kuis pemanasan' : 'Kerjakan tes harian') : ik('centang') + 'Sudah selesai'; }
    else { tombol.disabled = !bolehSelesai; tombol.innerHTML = ik('centang') + (m.adaAudio ? 'Selesai mendengar' : 'Selesai membaca'); }
  };
  var gambarRingkasan = function () {
    if (kontenTampil === m.konten) return;
    kontenTampil = m.konten;
    L.$('#materi-ringkasan').innerHTML = m.konten ? '<div class="sub-judul" id="judul-ringkasan" style="margin-top:18px">Ringkasan materi</div>' + fmtRingkasan(m.konten) : (m.adaAudio ? '' : '<p class="hint">Ringkasan belum tersedia.</p>');
    setTimeout(cekGulir, 400);
  };
  var gambarAudio = function () {
    var kotak = L.$('#materi-audio');
    if (audio || kotak.dataset.siap === (m.adaAudio ? '1' : '0')) return;
    kotak.dataset.siap = m.adaAudio ? '1' : '0';
    if (!m.adaAudio) { kotak.innerHTML = ''; return; }
    kotak.innerHTML = '<div class="kartu" style="box-shadow:none;background:var(--bg);margin-bottom:14px" id="kotak-audio"><div style="display:flex;gap:12px;align-items:center"><span class="inisial kotak">' + ik('audio') + '</span><div style="flex:1"><b>Audio materi</b><div class="hint">Dengarkan sampai habis untuk menandai selesai.</div></div></div>' +
      '<div id="pemutar" style="margin-top:12px"><button class="btn btn-utama btn-blok" id="b-muat-audio">' + ik('putar') + ((m.posisi || +store.get('kho_pos_' + pid + '_' + u.id)) ? 'Lanjutkan audio' : 'Putar audio') + '</button></div></div>';
    var bm = L.$('#b-muat-audio');
    /* Audio mulai diunduh begitu materi dibuka, jadi saat tombol Putar diketuk biasanya sudah siap.
       Tidak untuk materi yang sudah selesai (menghemat kuota) atau bila HP memakai mode hemat data. */
    var ambilAudio = function () { return call('audioAmbil', { pid: pid, unitId: u.id }).then(function (a) { return (AUDIO_URL[u.id] = a.url || URL.createObjectURL(b64Blob(a.b64, a.mime))); }); };
    var unduhan = null, hemat = navigator.connection && navigator.connection.saveData;
    if (!m.selesai && !AUDIO_URL[u.id] && !hemat) { unduhan = ambilAudio(); unduhan.catch(function () { unduhan = null; }); }
    bm.onclick = function () {
      proses(bm, function () { return AUDIO_URL[u.id] ? AUDIO_URL[u.id] : unduhan || ambilAudio(); }).then(function (url) {
        if (tertutup) return;
        var laju = +store.get('kho_laju') || 1; if ([1, 1.5, 2].indexOf(laju) < 0) laju = 1;
        L.$('#pemutar').innerHTML = '<audio controls controlslist="nodownload noplaybackrate" oncontextmenu="return false" preload="auto" style="width:100%" src="' + h(url) + '"></audio>' +
          '<div class="laju-audio"><span>Kecepatan</span><div class="chip-pilih">' + [1, 1.5, 2].map(function (x) { return '<button type="button" data-laju="' + x + '"' + (x === laju ? ' class="on"' : '') + '>' + String(x).replace('.', ',') + '×</button>'; }).join('') + '</div></div>' +
          (m.selesai ? '' : '<p class="hint" style="margin:8px 0 0">Audio bisa diulang, tetapi belum bisa dilompati ke bagian yang belum didengar.</p>');
        audio = L.$('audio');
        var awal = Math.max(+m.posisi || 0, +store.get('kho_pos_' + pid + '_' + u.id) || 0);
        /* Batas dengar: peserta boleh mundur, tetapi tidak boleh melompat melewati bagian terjauh yang sudah didengar (kecuali materi sudah selesai). */
        var kJauh = 'kho_jauh_' + pid + '_' + u.id, terjauh = Math.max(awal, +store.get(kJauh) || 0), pasangLaju = function () { audio.playbackRate = laju; try { audio.defaultPlaybackRate = laju; } catch (e) {} };
        L.$$('[data-laju]').forEach(function (b) {
          b.onclick = function () { laju = +b.dataset.laju; try { store.set('kho_laju', String(laju)); } catch (e) {} pasangLaju(); L.$$('[data-laju]').forEach(function (x) { x.classList.toggle('on', x === b); }); };
        });
        audio.addEventListener('loadedmetadata', pasangLaju);
        audio.addEventListener('ratechange', function () { if (audio.playbackRate !== laju) pasangLaju(); });
        audio.addEventListener('timeupdate', function () { if (!audio.seeking && audio.currentTime > terjauh && audio.currentTime <= terjauh + 3) { terjauh = audio.currentTime; if (Math.floor(terjauh) % 5 === 0) try { store.set(kJauh, String(Math.floor(terjauh))); } catch (e) {} } });
        audio.addEventListener('seeking', function () {
          if (m.selesai || !audio.duration) return;
          if (audio.currentTime > terjauh + 1.5) { audio.currentTime = terjauh; toast('Audio belum bisa dilompati. Dengarkan dulu sampai bagian itu.', ''); }
        });
        audio.addEventListener('play', function () { if (!sudahLogPutar) { sudahLogPutar = true; catatLog('putar_audio', 'ok', m.nama, u.id); } });
        audio.addEventListener('error', function () {
          var kd = audio.error ? 'kode ' + audio.error.code : 'gagal putar';
          catatLog('audio_gagal', 'gagal', 'elemen audio: ' + kd, u.id);
          toast('Audio gagal diputar (' + kd + '). Coba muat ulang.', 'galat');
        });
        audio.addEventListener('loadedmetadata', function () { if (awal && awal < audio.duration - 3) audio.currentTime = awal; audio.play().catch(function () {}); });
        audio.addEventListener('timeupdate', function () { if (audio.duration && audio.currentTime / audio.duration >= 0.95) aktifkan(); });
        audio.addEventListener('ended', aktifkan);
        audio.addEventListener('pause', function () { simpanPosisi(true); });
        tSimpan = setInterval(function () { simpanPosisi(false); }, 15000);
      }, function () {});
    };
  };
  /* Pakai data (dari HP atau dari server) untuk mengisi lembar yang sudah terbuka. */
  var pakai = function (d, dariServer) {
    var pertama = !m;
    if (dariServer && m && m.selesai && !d.selesai) d.selesai = true;   /* jangan mundur bila baru saja ditandai selesai */
    m = d;
    if (pertama) { simpanTerakhir = m.posisi || 0; if (m.selesai) bolehSelesai = true; L.$('.lembar-kepala h3').innerHTML = judulHtml(m); }
    if (dariServer && m.posisi > simpanTerakhir && !audio) simpanTerakhir = m.posisi;
    gambarAudio(); gambarRingkasan(); aturTombol();
    if (m.konten && m.adaAudio && !L.$('#b-ke-ringkasan')) {
      L.$('#materi-audio').insertAdjacentHTML('afterend', '<button class="btn btn-garis btn-blok" id="b-ke-ringkasan" style="margin-top:10px">' + ik('daftar') + 'Baca ringkasan materi ↓</button>');
      L.$('#b-ke-ringkasan').onclick = function () { var j = L.$('#judul-ringkasan'); if (j) j.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    }
  };
  L = lembar({ judulHtml: judulHtml(u), lebar: true, tanpaFokus: true,
    isi: '<div id="materi-audio"></div><div id="materi-ringkasan">' + (lokal ? '' : '<div class="memuat" style="min-height:30vh"><div><div class="spin"></div>Membuka materi…</div></div>') + '</div><div id="ujung-materi" style="height:1px"></div>',
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" id="b-selesai" disabled>' + ik('centang') + 'Selesai</button>',
    saatTutup: function () { tertutup = true; simpanPosisi(true); if (audio) audio.pause(); clearInterval(tSimpan); },
    pasang: function (l) {
      L = l;
      l.$('.lembar-isi').addEventListener('scroll', cekGulir);
      var tombol = l.$('#b-selesai');
      tombol.onclick = function () {
        if (!m) return;
        if (m.selesai) { l.tutup(true); var t = S.beranda.units.filter(function (x) { return x.id === m.berikut; })[0]; if (t) bukaUnit(t.id); return; }
        proses(tombol, function () { return call('materiSelesai', { pid: pid, unitId: u.id, posisi: audio ? Math.floor(audio.currentTime) : 0 }); }).then(function (d) {
          perbaruiDari(d); store.del('kho_pos_' + pid + '_' + u.id); store.del('kho_jauh_' + pid + '_' + u.id);
          try { var c = ambilLokal(kunci); if (c) { c.selesai = true; taruhLokal(kunci, c); } } catch (e) {}
          if (audio) audio.pause();
          l.tutup(true); toast('Alhamdulillah, ' + m.nama + ' selesai', 'sukses');
          var t = d.units.filter(function (x) { return x.id === m.berikut; })[0];
          if (t && t.terbuka) konfirmasi({ judul: m.pemanasan ? 'Lanjut ke kuis pemanasan?' : 'Lanjut ke tes harian?', pesan: 'Kerjakan ' + h(t.nama) + ' sekarang selagi materinya masih segar.', ya: 'Kerjakan sekarang' }).then(function (y) { if (y) mulaiTes(t); else render(); });
          else render();
        }, function () {});
      };
    } });
  if (lokal) { try { pakai(lokal, false); } catch (e) { m = null; } }
  call('materiBuka', { pid: pid, unitId: u.id }).then(function (d) {
    taruhLokal(kunci, d);
    if (tertutup) return;
    if (d.konten && (!lokal || !m)) catatLog('buka_ringkasan', 'ok', d.nama, u.id);
    pakai(d, true);
  }, function (e) {
    if (tertutup) return;
    if (m) { toast('Belum bisa memperbarui. Yang tampil adalah salinan materi di HP ini.', 'galat'); return; }
    L.tutup(true); toast(e.message, 'galat');
  });
  if (lokal && lokal.konten) catatLog('buka_ringkasan', 'ok', lokal.nama, u.id);
}
function b64Blob(b64, mime) { var bin = atob(b64), n = bin.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime || 'audio/mpeg' }); }

/* ================= tes ================= */
function kunciDraf() { return 'kho_tes_' + UJ.pid + '_' + UJ.unit.id + '_' + UJ.ke; }
function tutupTes() { if (UJ) clearInterval(UJ.tmr); UJ = null; var w = document.getElementById('ujian'); if (w) w.remove(); }
function fDurasi2(dtk) { dtk = Math.max(0, Math.round(+dtk || 0)); var m = Math.floor(dtk / 60), d = dtk % 60; return m ? m + ' mnt' + (d ? ' ' + d + ' dtk' : '') : d + ' dtk'; }
function fJam(dtk) { dtk = Math.max(0, Math.ceil(dtk)); var m = Math.floor(dtk / 60), d = dtk % 60; return (m < 10 ? '0' : '') + m + ':' + (d < 10 ? '0' : '') + d; }
function mulaiTes(u) {
  var pid = S.pid;
  if ($('#ujian')) return; /* sudah sedang dibuka */
  var w = document.createElement('div'); w.id = 'ujian'; w.innerHTML = '<div class="layar-tengah"><div style="text-align:center;color:var(--muted);font-size:14px"><div class="spin" style="width:34px;height:34px;margin:0 auto 12px;border-color:rgba(9,82,73,.15);border-top-color:var(--merek)"></div>Membuka ' + h(judulUnit(u)) + '…</div></div>';
  document.body.appendChild(w);
  call('tesInfo', { pid: pid, unitId: u.id }).then(function (t) {
    UJ = { pid: pid, unit: u, ke: t.ke, maks: t.maks, soal: [], i: 0, jawaban: {}, nama: t.nama, info: true };
    try { var dr = JSON.parse(store.get(kunciDraf()) || 'null'); if (dr) UJ.jawaban = dr; } catch (e) {}
    rwPastikan();
    var lanjut = t.berjalan;
    w.innerHTML = '<div class="layar-tengah"><div class="kartu"><div class="ikon-besar" style="background:var(--merek-muda);color:var(--merek)">' + ik('ujian') + '</div><h2 style="font-size:19px">' + h(t.nama) + '</h2>' +
      '<p class="hint" style="margin-top:4px">' + t.jumlah + ' soal · ' + (t.durasiMenit ? t.durasiMenit + ' menit · ' : '') + 'kesempatan ke-' + t.ke + (t.maks ? ' dari ' + t.maks : '') + (u.pemanasan ? ' · tidak dinilai' : '') + '</p>' +
      '<ul class="aturan">' + (t.durasiMenit ? '<li>Waktu <b>' + t.durasiMenit + ' menit</b>, mulai dihitung saat menekan Mulai dan <b>tetap berjalan walau aplikasi ditutup</b>.</li><li>Saat waktu habis, jawaban terkirim otomatis.</li>' : '<li>Tidak ada batas waktu, tetapi lama pengerjaan dicatat.</li>') +
      '<li>Jawaban tersimpan di HP selama mengerjakan. Nilai langsung tampil setelah dikirim.</li>' + (t.maks > 1 ? '<li>Nilai tertinggi dari ' + t.maks + ' kesempatan yang dipakai.</li>' : '') +
      (u.pemanasan ? '<li><b>Pemanasan tidak dinilai</b> dan tidak memengaruhi peringkat maupun kelulusan.</li>' : '<li>Peringkat: bila nilai sama, yang lebih sedikit memakai kesempatan dan lebih cepat selesai berada di atas.</li>') +
      (t.terbaik !== null && t.terbaik !== undefined ? '<li>Nilai tertinggi Anda sejauh ini: <b>' + fNilai(t.terbaik) + '</b>.</li>' : '') + '</ul>' +
      '<button class="btn btn-utama btn-blok" id="uj-mulai">' + (lanjut ? 'Lanjutkan' + (lanjut.sisaDetik !== null ? ' (sisa ' + fJam(lanjut.sisaDetik) + ')' : '') : 'Mulai') + '</button>' + (t.bolehBahas ? '<button class="btn btn-garis btn-blok" id="uj-bahas" style="margin-top:8px">' + ik('daftar') + 'Lihat kunci &amp; pembahasan</button>' : '') + '<button class="btn btn-teks btn-blok" id="uj-batal" style="margin-top:6px">Nanti saja</button></div></div>';
    if ($('#uj-bahas')) $('#uj-bahas').onclick = function () { tutupTes(); lembarPembahasan(pid, u); };
    $('#uj-mulai').onclick = function () {
      var b = this;
      proses(b, function () { return call('tesMulai', { pid: pid, unitId: u.id }); }).then(function (m) {
        if (!UJ) return;
        catatLog('mulai_kuis', 'ok', m.nama, u.id);
        if (m.ke !== UJ.ke) { UJ.ke = m.ke; UJ.jawaban = {}; try { var dr2 = JSON.parse(store.get(kunciDraf()) || 'null'); if (dr2) UJ.jawaban = dr2; } catch (e) {} }
        UJ.soal = m.soal; UJ.info = false;
        UJ.akhir = m.sisaDetik === null ? null : Date.now() + m.sisaDetik * 1000;
        gambarTes(); jalankanTimer();
      }, function () {});
    };
    $('#uj-batal').onclick = function () { tutupTes(); };
  }, function (e) { tutupTes(); if (e.kode === 'HABIS') return lembarPembahasan(pid, u); toast(e.message, 'galat'); });
}
function jalankanTimer() {
  clearInterval(UJ && UJ.tmr);
  if (!UJ || !UJ.akhir) return;
  var ref = UJ;
  UJ.tmr = setInterval(function () {
    if (UJ !== ref) return clearInterval(ref.tmr);
    var sisa = (UJ.akhir - Date.now()) / 1000, el = $('#uj-timer');
    if (el) { el.lastChild.textContent = fJam(sisa); el.classList.toggle('kritis', sisa <= 60); }
    if (sisa <= 0 && !UJ.mengirim) { clearInterval(UJ.tmr); kirimOtomatis(); }
  }, 500);
}
function kirimOtomatis() {
  var l = $$('.latar'); l.forEach(function (x) { x.remove(); }); tumpukan.length = 0;
  var w = $('#ujian'); if (!w) return;
  w.innerHTML = '<div class="layar-tengah"><div class="kartu"><div class="ikon-besar" style="background:var(--oranye-muda);color:#8A4A00">' + ik('jam') + '</div><h2 style="font-size:19px">Waktu habis</h2><p class="hint" style="margin-top:6px">Mengirim jawaban…</p><div class="spin" style="margin:14px auto 0;border-color:rgba(9,82,73,.15);border-top-color:var(--merek)"></div></div></div>';
  var coba = function (n) {
    kirimTes().catch(function (e) {
      if (n > 0 && !/habis|sudah dikirim/i.test(e.message)) return setTimeout(function () { coba(n - 1); }, 4000);
      w.innerHTML = '<div class="layar-tengah"><div class="kartu"><h2 style="font-size:19px">Jawaban belum terkirim</h2><p class="hint" style="margin:8px 0 14px">' + h(e.message) + '</p><button class="btn btn-utama btn-blok" id="uj-ulang-kirim">' + ik('ulang') + 'Coba kirim lagi</button><button class="btn btn-teks btn-blok" id="uj-tutup2">Tutup</button></div></div>';
      $('#uj-ulang-kirim').onclick = function () { kirimOtomatis(); };
      $('#uj-tutup2').onclick = function () { tutupTes(); render(); };
    });
  };
  coba(3);
}
function terjawab(s) { var j = UJ.jawaban[s.id]; if (j === undefined || j === null || j === '') return false; if (Array.isArray(j)) return j.length > 0; if (typeof j === 'object') return Object.keys(j).some(function (k) { return j[k]; }); return true; }
function simpanDraf() { try { store.set(kunciDraf(), JSON.stringify(UJ.jawaban)); } catch (e) {} }
function gambarTes() {
  var w = $('#ujian'); if (!w || !UJ) return;
  var s = UJ.soal[UJ.i], n = UJ.soal.length, dijawab = UJ.soal.filter(terjawab).length;
  w.innerHTML = '<div class="uj-kepala"><button class="btn-ikon" id="uj-grid" title="Daftar nomor">' + ik('lain') + '</button><div class="judul"><b>' + h(UJ.nama) + '</b><span class="simpan-st">' + dijawab + ' dari ' + n + ' terjawab</span></div>' +
    (UJ.akhir ? '<span class="timer" id="uj-timer">' + ik('jam', 'mini') + '<span>' + fJam((UJ.akhir - Date.now()) / 1000) + '</span></span>' : '') + '<button class="btn-ikon" id="uj-x" title="Tutup">' + ik('x') + '</button></div><div class="uj-progres"><i style="width:' + (dijawab / n * 100) + '%"></i></div>' +
    '<div class="uj-isi"><div class="kartu"><div class="uj-nomor">Soal ' + (UJ.i + 1) + ' dari ' + n + ' · ' + TIPE_SOAL[s.tipe] + (s.poin !== 1 ? ' · ' + s.poin + ' poin' : '') + '</div>' +
    '<div class="teks-soal">' + teksKaya(s.teks) + '</div><div id="uj-jawab">' + htmlJawab(s, UJ.jawaban[s.id], false) + '</div></div></div>' +
    '<div class="uj-kaki"><button class="btn btn-garis ikon-saja" id="uj-mundur"' + (UJ.i ? '' : ' disabled') + ' aria-label="Sebelumnya">' + ik('kiri') + '</button><span style="flex:1"></span>' +
    (UJ.i < n - 1 ? '<button class="btn btn-utama" id="uj-maju">Berikutnya ' + ik('kanan') + '</button>' : '<button class="btn btn-utama" id="uj-selesai">' + ik('centang') + 'Kirim jawaban</button>') + '</div>';
  var box = $('#uj-jawab');
  $$('[data-o]', box).forEach(function (b) {
    b.onclick = function () {
      var v = b.dataset.o;
      if (s.tipe === 'pgb') { var a = (UJ.jawaban[s.id] || []).slice(), k = a.indexOf(v); if (k >= 0) a.splice(k, 1); else a.push(v); UJ.jawaban[s.id] = a; } else UJ.jawaban[s.id] = v;
      simpanDraf(); gambarTes();
    };
  });
  var isian = $('[data-isian]', box) || $('[data-uraian]', box);
  if (isian) { isian.oninput = function () { UJ.jawaban[s.id] = isian.value; simpanDraf(); }; pasangKb(box, function () {}); }
  $$('[data-kiri]', box).forEach(function (sel) { sel.onchange = function () { var o = Object.assign({}, UJ.jawaban[s.id] || {}); o[sel.dataset.kiri] = sel.value; UJ.jawaban[s.id] = o; simpanDraf(); }; });
  $('#uj-mundur').onclick = function () { UJ.i--; gambarTes(); };
  if ($('#uj-maju')) $('#uj-maju').onclick = function () { UJ.i++; gambarTes(); };
  if ($('#uj-selesai')) $('#uj-selesai').onclick = konfirmasiKirim;
  $('#uj-grid').onclick = function () { lembar({ judul: 'Daftar soal', isi: htmlGridNomor(true), kaki: '<button class="btn btn-garis" data-batal>Tutup</button>', pasang: function (l) { l.$$('[data-i]').forEach(function (b) { b.onclick = function () { UJ.i = +b.dataset.i; l.tutup(true); gambarTes(); }; }); } }); };
  $('#uj-x').onclick = function () { konfirmasi({ judul: 'Tutup tes?', pesan: 'Jawaban yang sudah diisi tetap tersimpan di HP ini, dan Anda bisa melanjutkan nanti.' + (UJ.akhir ? ' <b>Waktu tetap berjalan</b>: bila habis sebelum Anda kembali dan mengirim, pengerjaan ini dinilai 0.' : ''), ya: 'Tutup' }).then(function (y) { if (y) tutupTes(); }); };
  $('.uj-isi').scrollTop = 0;
}
function htmlGridNomor(tandaiKini) {
  return '<div class="grid-no">' + UJ.soal.map(function (s, i) { return '<button class="' + (terjawab(s) ? 'isi' : '') + (tandaiKini && i === UJ.i ? ' kini' : '') + '" data-i="' + i + '">' + (i + 1) + '</button>'; }).join('') + '</div>';
}
function konfirmasiKirim() {
  var kosong = []; UJ.soal.forEach(function (s, i) { if (!terjawab(s)) kosong.push(i + 1); });
  lembar({ judul: 'Kirim jawaban?', isi: (kosong.length ? '<div class="peringatan">' + ik('awas') + '<span><b>' + kosong.length + ' soal belum dijawab:</b> nomor ' + kosong.join(', ') + '. Ketuk nomornya untuk mengisi.</span></div>' :
    '<div class="info" style="background:var(--hijau-muda);color:#0F5E3F">' + ik('centang') + '<span>Semua <b>' + UJ.soal.length + ' soal</b> sudah dijawab.</span></div>') + htmlGridNomor(false) +
    '<p class="hint" style="margin-top:14px">Setelah dikirim, kesempatan ke-' + UJ.ke + (UJ.maks ? ' dari ' + UJ.maks : '') + ' terpakai.</p>',
    kaki: '<button class="btn btn-garis" data-batal>Periksa lagi</button><button class="btn btn-utama" data-kirim>' + ik('centang') + (kosong.length ? 'Tetap kirim' : 'Kirim') + '</button>',
    pasang: function (l) {
      l.$$('[data-i]').forEach(function (b) { b.onclick = function () { UJ.i = +b.dataset.i; l.tutup(true); gambarTes(); }; });
      l.$('[data-kirim]').onclick = function () { var btn = this; proses(btn, kirimTes).then(function () { l.tutup(true); }, function () {}); };
    } });
}
function kirimTes() {
  UJ.mengirim = true; var ref = UJ;
  return call('tesKirim', { pid: UJ.pid, unitId: UJ.unit.id, jawaban: UJ.jawaban }).then(function (r) {
    if (UJ !== ref) return;
    clearInterval(UJ.tmr); store.del(kunciDraf());
    catatLog('kirim_kuis', 'ok', ref.nama, ref.unit.id);
    perbaruiDari(r.beranda);
    var w = $('#ujian'), unit = UJ.unit, lulusKini = !r.pemanasan && r.status === 'lulus';
    w.innerHTML = '<div class="layar-tengah"><div class="kartu"><div class="ikon-besar" style="background:var(--hijau-muda);color:var(--hijau)">' + ik(lulusKini ? 'piala' : 'centang') + '</div><h2 style="font-size:19px">' + (r.pemanasan ? 'Pemanasan selesai' : 'Jawaban terkirim') + '</h2>' +
      '<div class="nilai-besar" style="margin:12px 0 4px;font-size:40px">' + fNilai(r.nilai) + '</div><p class="hint">Benar ' + r.benar + ' dari ' + r.jumlah + ' soal · ' + fDurasi2(r.durasi) + (r.ke > 1 ? ' · nilai tertinggi ' + fNilai(r.terbaik) : '') + '</p>' +
      '<p class="hint" style="margin:6px 0 14px">' + (r.pemanasan ? 'Pemanasan tidak dinilai — hanya untuk mencoba aplikasi sebelum kelas dimulai.' : (r.sisa === null ? '' : r.sisa > 0 ? 'Sisa ' + r.sisa + ' kesempatan. Nilai tertinggi yang dipakai.' : 'Kesempatan untuk tes ini sudah habis.')) + (!r.pemanasan && !r.bolehBahas ? '<br>Kunci jawaban &amp; pembahasan terbuka setelah semua kesempatan dipakai.' : '') + '</p>' +
      (lulusKini ? '<div class="info" style="background:var(--hijau-muda);color:#0F5E3F;text-align:left">' + ik('piala') + '<span><b>Alhamdulillah, Anda lulus</b> dengan nilai akhir ' + fNilai(r.nilaiAkhir) + '.</span></div>' : '') +
      '<button class="btn btn-utama btn-blok" id="uj-kembali">' + (r.pemanasan ? 'Lanjutkan' : 'Kembali') + '</button>' + (r.bolehBahas ? '<button class="btn btn-garis btn-blok" id="uj-bahas" style="margin-top:8px">' + ik('daftar') + 'Lihat kunci &amp; pembahasan</button>' : '') + (r.sisa > 0 ? '<button class="btn btn-teks btn-blok" id="uj-ulang" style="margin-top:6px">Kerjakan lagi' + (r.nilai >= 100 ? ' (latihan)' : '') + '</button>' + (r.nilai >= 100 && !r.pemanasan ? '<p class="hint" style="text-align:center;margin-top:4px">Nilai tertinggi yang dipakai. Mengulang menambah jumlah percobaan dan total waktu di peringkat.</p>' : '') : '') + '</div></div>';
    $('#uj-kembali').onclick = function () {
      tutupTes();
      render();
    };
    if ($('#uj-bahas')) $('#uj-bahas').onclick = function () { tutupTes(); render(); lembarPembahasan(ref.pid, unit); };
    if ($('#uj-ulang')) $('#uj-ulang').onclick = function () { tutupTes(); var u2 = r.beranda.units.filter(function (x) { return x.id === unit.id; })[0]; if (u2) mulaiTes(u2); };
  }, function (e) { if (UJ === ref) UJ.mengirim = false; if (e.kode === 'HABIS_WAKTU' || e.kode === 'TIDAK_ADA') { store.del('kho_tes_' + ref.pid + '_' + ref.unit.id + '_' + ref.ke); hapusLokal(); } throw e; });
}

/* ================= riwayat & profil ================= */
var NAMA_BOBOT = { tes_harian: 'Tes harian', tes_pekanan: 'Tes pekanan', ujian: 'Ujian akhir' };
VIEW.riwayat = function (el) {
  muatSegar(el, 'riwayat', {}, function (list) {
    el.innerHTML = list.length ? '<div class="daftar">' + list.map(function (p) {
      return '<div class="kartu"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0"><b style="font-size:15px">' + h(p.kelas) + '</b><div class="hint">' + h(p.angkatan) + ' · percobaan ke-' + p.percobaanKe + (p.mulai ? ' · mulai ' + h(fTgl(p.mulai)) : '') + '</div></div>' + chipStatus(p.status) + '</div>' +
        '<div style="display:flex;gap:16px;align-items:center;margin-top:12px"><div><div class="nilai-besar">' + fNilai(['menunggu', 'aktif', 'toleransi'].indexOf(p.status) >= 0 && p.nilaiSementara !== undefined ? p.nilaiSementara : p.nilaiAkhir) + '</div><div class="hint">' + (['menunggu', 'aktif', 'toleransi'].indexOf(p.status) >= 0 ? 'nilai sementara' : 'nilai akhir') + '</div></div><div style="flex:1">' +
        (function () { var jalan = ['menunggu', 'aktif', 'toleransi'].indexOf(p.status) >= 0 && p.rinciSementara, r = jalan ? p.rinciSementara : (p.rinci || {});
          return Object.keys(r).map(function (k) { return '<div class="detail-row" style="padding:5px 0"><span>' + h(NAMA_BOBOT[k] || k) + '</span><b>' + (r[k] === null ? '<span style="color:var(--muted);font-weight:400">belum</span>' : fNilai(r[k])) + '</b></div>'; }).join(''); })() + '</div></div>' +
        (p.status === 'lulus' && p.noSertifikat ? '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px"><button class="btn btn-aksen btn-kecil" data-sert="' + p.id + '">' + ik('piagam', 'mini') + 'Sertifikat & transkrip</button><span class="hint">No. ' + h(p.noSertifikat) + '</span></div>' +
          (!S.boot.saya.namaArab ? '<p class="hint" style="margin-top:8px">Ingin nama dalam huruf Arab tampil di sertifikat? Isi di menu Profil.</p>' : '') : '') + '</div>';
    }).join('') + '</div>' : kosongHtml('bintang', 'Belum ada riwayat', 'Kelas yang pernah Anda ikuti akan tampil di sini.');
    $$('[data-sert]', el).forEach(function (b) { b.onclick = function () { cetakSertifikatSaya(b.dataset.sert, S.boot.saya.nama); }; });
  });
};
VIEW.saya = function (el) {
  var a = S.boot.saya;
  var lulus = S.boot.kelasLulus || [];
  el.innerHTML = '<div class="kartu"><div style="display:flex;gap:12px;align-items:center;margin-bottom:8px"><div class="avatar ' + (a.jk === 'P' ? '' : 'm') + '" style="width:48px;height:48px">' + h(inisial(a.nama)) + '</div><div><b style="font-size:16px">' + h(a.nama) + '</b><div class="hint">' + (a.admin ? 'Admin' : a.jk === 'P' ? 'Akhawat' : 'Ikhwan') + '</div></div></div>' +
    (lulus.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px"><span class="chip aksen">' + ik('piagam', 'mini') + ' Alumni' + (lulus.length > 1 ? ' ×' + lulus.length : '') + '</span>' + lulus.map(function (k) { return '<span class="chip">' + h(k) + '</span>'; }).join('') + '</div>' : '') +
    [['Nama di sertifikat', a.namaSertifikat], ['Nama (huruf Arab)', a.namaArab], ['Nomor WhatsApp', fWa(a.wa)], ['Kota', a.kota], ['Email', a.email], ['Pengalaman sharaf', a.pengalaman]].map(function (r) { return '<div class="detail-row"><span>' + r[0] + '</span><b>' + h(r[1] || '-') + '</b></div>'; }).join('') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn btn-garis btn-kecil" id="b-profil">' + ik('pensil', 'mini') + 'Ubah profil</button><button class="btn btn-garis btn-kecil" id="b-pw">' + ik('kunci2', 'mini') + 'Ganti password</button></div></div>' +
    '<button class="baris" id="b-keluar2" style="margin-top:12px"><span class="inisial kotak" style="background:var(--merah-muda);color:var(--merah)">' + ik('keluar') + '</span><span class="isi"><b>Keluar</b></span></button>' +
    '<p class="hint" style="text-align:center;margin-top:16px">' + h(S.boot.aplikasi) + ' · versi ' + h(S.boot.versi) + '</p>';
  $('#b-keluar2', el).onclick = tanyaKeluar;
  $('#b-pw', el).onclick = function () {
    lembar({ judul: 'Ganti password', isi: '<form>' + fldPw('Password lama', 'lama') + fldPw('Password baru (minimal 6 karakter)', 'baru', 'new-password') + fldPw('Ulangi password baru', 'ulang', 'new-password') + '</form>',
      kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-simpan>Simpan</button>',
      pasang: function (l) { pasangLihatPw(l.el); l.$('[data-simpan]').onclick = function () { proses(this, function () { return call('gantiPassword', nilaiForm(l.$('form'))); }).then(function () { l.tutup(true); toast('Password tersimpan', 'sukses'); }, function () {}); }; } });
  };
  $('#b-profil', el).onclick = function () {
    lembar({ judul: 'Ubah profil', isi: '<form>' + fld('Nama lengkap', 'nama', a.nama, { wajib: 1 }) + fld('Nama untuk sertifikat', 'namaSertifikat', a.namaSertifikat, { wajib: 1, hint: 'Periksa ejaannya. Nama ini yang dicetak di sertifikat.' }) +
      '<div class="field"><label>Nama dalam huruf Arab (opsional)</label><input class="input ar" name="namaArab" dir="rtl" data-kbt="prof-ar" value="' + h(a.namaArab || '') + '" placeholder="contoh: أحمد فوزي"><span class="hint">Tampil di sertifikat, di bawah nama. Kosongkan bila tidak ingin ditampilkan.</span></div>' +
      '<div class="baris-kb">' + tombolKb('prof-ar') + '<button type="button" class="btn btn-garis btn-kecil" id="b-prof-usul">' + ik('ulang', 'mini') + 'Usulkan otomatis</button><button type="button" class="btn btn-garis btn-kecil" id="b-prof-hapus" style="color:var(--merah)">' + ik('x', 'mini') + 'Hapus</button></div>' + panelKb('prof-ar', false) +
      fld('Kota', 'kota', a.kota) + fld('Email', 'email', a.email, { tipe: 'email' }) + '</form>',
      kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-simpan>Simpan</button>',
      pasang: function (l) {
        pasangKb(l.el);
        l.$('#b-prof-usul').onclick = function () {
          var s = l.$('[name=namaSertifikat]').value || l.$('[name=nama]').value;
          var u = usulkanNamaArab(s);
          l.$('[name=namaArab]').value = u;
          toast(u ? 'Usulan nama Arab diisi' : 'Isi nama dulu', u ? 'sukses' : 'galat');
        };
        l.$('#b-prof-hapus').onclick = function () { l.$('[name=namaArab]').value = ''; };
        l.$('[data-simpan]').onclick = function () { proses(this, function () { return call('profilSimpan', nilaiForm(l.$('form'))); }).then(function (x) { S.boot.saya = x; l.tutup(true); toast('Profil tersimpan', 'sukses'); render(); }, function () {}); };
      } });
  };
};

function stat(i, bg, fg, angka, label, ke) { return '<' + (ke ? 'button data-ke="' + ke + '"' : 'div') + ' class="stat"><span class="ik" style="background:' + bg + ';color:' + fg + '">' + ik(i) + '</span><div><b>' + h(angka) + '</b><span>' + h(label) + '</span></div></' + (ke ? 'button' : 'div') + '>'; }



/** Pendaftaran ditutup (kelas dengan pilihan "tutup bila penuh"): arahkan ke saluran WA / Instagram. */
function htmlTutupDaftar(pesan, d) {
  var ig = d && d.sosmed && /^@?[\w.]+$/.test(d.sosmed.trim()) ? 'https://instagram.com/' + d.sosmed.trim().replace(/^@/, '') : '';
  return '<div class="info" style="background:var(--aksen-muda);color:var(--aksen-tua);margin-top:4px">' + ik('kunci2') + '<span>' + h(pesan) + '</span></div>' +
    (d && d.linkInfo ? '<a class="btn btn-wa btn-blok" style="margin-top:10px" href="' + h(d.linkInfo) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Ikuti saluran WhatsApp KHOBAR</a>' : '') +
    (ig ? '<a class="btn btn-garis btn-blok" style="margin-top:8px" href="' + h(ig) + '" target="_blank" rel="noopener">Instagram ' + h(d.sosmed) + '</a>' : '');
}
