
/* ================= landing page, flyer, rupiah ================= */
function rupiah(n) { return 'Rp' + String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function labelBiaya(b) { return +b > 0 ? rupiah(b) : 'Gratis'; }
function urlLanding(kode) { return location.origin + location.pathname + '?info=' + encodeURIComponent(kode); }
function urlDaftar(kode) { return location.pathname + '?daftar=' + encodeURIComponent(kode); }
var HARI_P = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function rentangHari(arr) {
  var a = (arr || []).slice().sort();
  if (a.length > 2 && a[a.length - 1] - a[0] === a.length - 1) return HARI_P[a[0]] + '–' + HARI_P[a[a.length - 1]];
  return a.map(function (x) { return HARI_P[x]; }).join(', ');
}
/** Isi bawaan landing page; setiap bagian bisa diganti admin. */
function landingBawaan(d) {
  var k = d.kelas, f = d.fakta, gratis = !(+k.biaya > 0), jam = String(f.jamRilis).replace(':', '.');
  return {
    judulArab: '',
    tagline: 'Belajar ' + k.nama + ' dari nol, bertahap satu bab sehari bersama teman seangkatan.',
    ringkasan: 'Kelas mandiri dari KHOBAR (Kelas Halaqoh Bahasa Arab). Setiap hari aktif pukul ' + jam + ' WIB satu bab baru terbuka: audio penjelasan singkat dan ringkasan materi di aplikasi, lalu tes harian untuk mengikat pemahaman. Tanpa jadwal tatap muka, tanpa absensi. Belajar kapan saja, asalkan berurutan.',
    benefit: [
      gratis ? { judul: 'Gratis, tanpa biaya apa pun', teks: 'Tidak ada biaya pendaftaran, materi, maupun sertifikat.' } : { judul: 'Biaya terjangkau', teks: 'Sekali bayar ' + rupiah(k.biaya) + ' untuk seluruh materi, tes, dan sertifikat.' },
      { judul: '±10 menit sehari dari HP', teks: 'Audio pendek dan ringkasan yang jelas. Cocok untuk yang sibuk.' },
      { judul: f.bab + ' bab, runtut dan terarah', teks: 'Satu bab per hari aktif, tuntas dalam ' + (f.pekan || 4) + ' pekan. Tidak loncat-loncat.' },
      { judul: 'Langsung tahu hasilnya', teks: 'Tes harian dan tes pekanan dinilai otomatis. Nilai langsung tampil.' },
      { judul: 'Ada waktu mengejar', teks: 'Tertinggal? Ada masa toleransi ' + f.tolBulan + ' bulan, dan boleh mengejar beberapa bab sehari.' },
      { judul: 'Sertifikat & transkrip', teks: 'Lulus dengan nilai minimal ' + f.batasLulus + ': sertifikat dan transkrip nilai ber-QR yang bisa dicek keasliannya.' }
    ],
    untuk: ['Pemula yang belum pernah belajar ilmu sharaf', 'Yang ingin bisa memahami perubahan kata dalam bahasa Arab untuk membaca Al-Qur\'an dan kitab', 'Yang sibuk dan hanya punya sedikit waktu setiap hari', 'Yang pernah belajar tetapi ingin mengulang dari dasar secara runtut'],
    bioPengajar: '',
    faq: [
      gratis ? { t: 'Benarkah kelas ini gratis?', j: 'Benar. Tidak ada biaya pendaftaran, materi, maupun sertifikat. Di akhir kelas ada kesempatan berdonasi, tetapi sepenuhnya sukarela dan boleh dilewati.' } :
        { t: 'Bagaimana cara membayar?', j: 'Setelah mendaftar, transfer biaya kelas lalu kirim bukti transfer dari Beranda aplikasi. Materi terbuka setelah pembayaran diverifikasi admin.' },
      { t: 'Apakah harus online di jam tertentu?', j: 'Tidak. Bab baru terbuka pukul ' + jam + ' WIB setiap hari aktif (' + rentangHari(f.hariAktif) + '), dan boleh disimak kapan saja setelahnya.' },
      { t: 'Bagaimana kalau saya tertinggal?', j: 'Anda boleh mengejar beberapa bab dalam sehari, asalkan berurutan. Setelah masa belajar ' + f.normalBulan + ' bulan masih ada masa toleransi ' + f.tolBulan + ' bulan.' },
      { t: 'Apakah perlu membeli kitab?', j: 'Tidak perlu. Audio dan ringkasan materi tersedia lengkap di aplikasi.' },
      { t: 'Kapan sertifikat bisa diunduh?', j: 'Begitu semua tes wajib dikerjakan dan nilai akhir minimal ' + f.batasLulus + '. Sertifikat dan transkrip langsung bisa diunduh sebagai PDF.' }
    ],
    ajakan: gratis ? 'Kesempatan belajar gratis. Daftar sekarang, lalu mulai belajar bersama angkatan Anda.' : 'Daftar sekarang dan mulai belajar bersama angkatan Anda.',
    flyerPoin: [gratis ? 'Gratis, termasuk sertifikat' : 'Biaya ' + rupiah(k.biaya), '±10 menit sehari dari HP', f.bab + ' bab dalam ' + (f.pekan || 4) + ' pekan', 'Sertifikat & transkrip ber-QR']
  };
}
function landingIsi(d) {
  var b = landingBawaan(d), x = d.landing || {}, o = {};
  Object.keys(b).forEach(function (k) { var v = x[k]; o[k] = v === undefined || v === null || (Array.isArray(v) && !v.length) || (typeof v === 'string' && !v.trim() && k !== 'judulArab' && k !== 'bioPengajar') ? b[k] : v; });
  return o;
}

var CSS_LP = [
  '.lp{--lp-hijau:#095249;--lp-tua:#063A34;--lp-emas:#C8A24A;--lp-emas-muda:#F2DE9E;background:#F6F8F7;min-height:100vh;padding-bottom:86px}',
  '.lp-atas{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:10px;padding:10px 16px;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--garis)}',
  '.lp-atas img{width:30px;height:30px}.lp-atas b{flex:1;font-size:15px;letter-spacing:.12em;color:var(--lp-hijau)}',
  '.lp-hero{position:relative;color:#fff;background-color:var(--lp-hijau);padding:42px 20px 46px;text-align:center;overflow:hidden}',
  '.lp-hero:after{content:"";position:absolute;left:0;right:0;bottom:0;height:5px;background:var(--lp-emas)}',
  '.lp-hero .chip-lp{display:inline-block;border:1px solid rgba(242,222,158,.6);color:var(--lp-emas-muda);border-radius:99px;padding:5px 14px;font-size:12px;letter-spacing:.12em;text-transform:uppercase}',
  '.lp-hero h1{font-size:clamp(30px,8vw,52px);line-height:1.12;margin:16px auto 6px;max-width:760px;font-weight:700}',
  '.lp-hero .ar{font-family:"Scheherazade New",serif;font-size:clamp(28px,7vw,44px);color:var(--lp-emas-muda);line-height:1.5;direction:rtl}',
  '.lp-hero p.tg{font-size:clamp(15px,4vw,18px);opacity:.9;max-width:620px;margin:10px auto 0;line-height:1.6}',
  '.lp-harga{display:inline-flex;align-items:center;gap:8px;margin-top:20px;background:linear-gradient(135deg,#E9CF86,#C8A24A);color:var(--lp-tua);font-weight:700;border-radius:14px;padding:10px 22px;font-size:22px;box-shadow:0 6px 18px rgba(0,0,0,.18)}',
  '.lp-harga small{font-size:12px;font-weight:600;opacity:.8;letter-spacing:.06em;text-transform:uppercase}',
  '.lp-fakta{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 18px;margin-top:20px;font-size:13.5px;opacity:.92}.lp-fakta span{display:inline-flex;align-items:center;gap:6px}.lp-fakta svg{width:16px;height:16px}',
  '.lp-hero .btn{margin-top:22px}',
  '.lp-bag{max-width:980px;margin:0 auto;padding:34px 18px 4px}',
  '.lp-bag h2{font-size:22px;color:var(--lp-tua);margin-bottom:4px}.lp-bag .sub-lp{color:var(--muted);font-size:14px;margin-bottom:16px;line-height:1.6}',
  '.lp-penuh{margin:4px auto 16px;max-width:300px;font-size:13.5px;line-height:1.5;color:#F2DE9E;font-weight:600}',
  '.lp-ringkas{font-size:15.5px;line-height:1.75;color:var(--teks);background:#fff;border-radius:18px;padding:18px 20px;box-shadow:var(--bayang)}',
  '.lp-grid{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:720px){.lp-grid{grid-template-columns:1fr 1fr 1fr}}',
  '.lp-ben{background:#fff;border-radius:18px;padding:16px;box-shadow:var(--bayang);display:flex;gap:12px;align-items:flex-start}',
  '.lp-ben .ik-lp{width:42px;height:42px;border-radius:13px;flex:none;display:grid;place-items:center;background:var(--merek-muda);color:var(--lp-hijau)}.lp-ben .ik-lp svg{width:22px;height:22px}',
  '.lp-ben b{display:block;font-size:15px;margin-bottom:3px}.lp-ben span{font-size:13.5px;color:var(--muted);line-height:1.55}',
  '.lp-alur{display:grid;gap:0;background:#fff;border-radius:18px;padding:8px 18px;box-shadow:var(--bayang)}',
  '.lp-alur div{display:flex;gap:14px;padding:12px 0;border-bottom:1px solid var(--garis)}.lp-alur div:last-child{border-bottom:0}',
  '.lp-alur i{flex:none;width:30px;height:30px;border-radius:50%;background:var(--lp-hijau);color:var(--lp-emas-muda);font-style:normal;font-weight:700;display:grid;place-items:center;font-size:14px}',
  '.lp-alur b{display:block;font-size:14.5px}.lp-alur span{font-size:13.5px;color:var(--muted);line-height:1.55}',
  '.lp-jadwal{background:linear-gradient(135deg,var(--lp-hijau),var(--lp-tua));color:#fff;border-radius:18px;padding:18px 20px;display:grid;gap:10px}@media(min-width:720px){.lp-jadwal{grid-template-columns:repeat(4,1fr)}}',
  '.lp-jadwal div small{display:block;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--lp-emas-muda)}.lp-jadwal div b{font-size:15px}',
  '.lp-untuk{list-style:none;display:grid;gap:8px;padding:0;margin:0}.lp-untuk li{display:flex;gap:10px;align-items:flex-start;background:#fff;border-radius:14px;padding:12px 14px;box-shadow:var(--bayang);font-size:14.5px;line-height:1.5}',
  '.lp-untuk svg{flex:none;width:20px;height:20px;color:var(--lp-hijau);margin-top:1px}',
  '.lp-guru{background:#fff;border-radius:18px;padding:18px;box-shadow:var(--bayang);display:flex;gap:14px;align-items:flex-start}.lp-guru .av{width:56px;height:56px;border-radius:16px;background:var(--lp-hijau);color:var(--lp-emas-muda);display:grid;place-items:center;font-weight:700;font-size:20px;flex:none}',
  '.lp-guru b{display:block;font-size:16px}.lp-guru small{color:var(--muted)}.lp-guru p{font-size:14px;line-height:1.65;margin-top:8px;white-space:pre-line}',
  '.lp-testi{display:grid;gap:12px}@media(min-width:720px){.lp-testi{grid-template-columns:1fr 1fr}}',
  '.lp-testi div{background:#fff;border-radius:18px;padding:16px;box-shadow:var(--bayang)}.lp-testi p{font-size:14px;line-height:1.65;margin:6px 0 8px}.lp-testi small{color:var(--muted);font-size:12.5px}',
  '.bintang-lp{color:#E0A526;letter-spacing:2px;font-size:15px}',
  '.lp-faq details{background:#fff;border-radius:14px;box-shadow:var(--bayang);margin-bottom:8px;padding:0 16px}.lp-faq summary{cursor:pointer;padding:14px 0;font-weight:600;font-size:14.5px;list-style:none;display:flex;justify-content:space-between;gap:10px}',
  '.lp-faq summary::-webkit-details-marker{display:none}.lp-faq summary:after{content:"+";color:var(--lp-hijau);font-size:20px;line-height:1}.lp-faq details[open] summary:after{content:"–"}',
  '.lp-faq p{font-size:14px;line-height:1.65;color:var(--muted);padding:0 0 14px}',
  '.lp-ajak{max-width:980px;margin:30px auto 0;padding:0 18px}.lp-ajak div{background-color:var(--lp-hijau);color:#fff;border-radius:20px;padding:26px 20px;text-align:center}',
  '.lp-ajak b{display:block;font-size:20px;margin-bottom:6px}.lp-ajak p{opacity:.9;font-size:14.5px;line-height:1.6;max-width:560px;margin:0 auto}',
  '.lp-ikuti{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media(min-width:720px){.lp-ikuti{grid-template-columns:repeat(4,minmax(0,1fr))}}' +
  '.lp-ikuti a{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--garis);border-radius:16px;padding:14px;text-decoration:none;color:var(--ink);min-height:44px}' +
  '.lp-ikuti a>.i{flex:none;width:22px;height:22px;color:var(--merek)}.lp-ikuti b{display:block;font-size:13.5px;font-weight:600}.lp-ikuti small{display:block;font-size:12px;color:var(--muted)}',
  '.lp-saluran{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid var(--garis);border-radius:18px;padding:16px 18px}.lp-saluran>.i{flex:none;width:26px;height:26px;color:#1DA851}.lp-saluran>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.lp-saluran b{font-size:15px}.lp-saluran span{font-size:13.5px;color:var(--muted);line-height:1.5}.lp-saluran .btn{flex:none}',
  '.lp-kaki{text-align:center;color:var(--muted);font-size:12.5px;padding:26px 16px 10px;line-height:1.8}.lp-kaki a{color:var(--lp-hijau)}',
  '.lp-beku{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#fff;border-top:1px solid var(--garis);box-shadow:0 -6px 20px rgba(0,0,0,.08);padding:10px 16px calc(10px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:12px;justify-content:center}',
  '.lp-beku .hg{display:flex;flex-direction:column;line-height:1.2}.lp-beku .hg small{font-size:11.5px;color:var(--muted)}.lp-beku .hg b{font-size:17px;color:var(--lp-hijau)}',
  '.lp-beku .btn{flex:1;max-width:340px}',
  '.flyer-pratinjau{display:flex;justify-content:center;background:var(--bg);border-radius:14px;padding:12px}.flyer-pratinjau canvas{max-width:100%;max-height:62vh;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.18)}'
].join('\n');
(function () { var s = document.createElement('style'); s.textContent = CSS_LP; document.head.appendChild(s); })();
var IKON_BEN = ['piala', 'jam', 'buku', 'centang', 'ulang', 'piagam', 'bintang', 'kilat'];

function layarLanding(kode) {
  $('#app').innerHTML = '<div class="memuat"><div><div class="spin"></div>Memuat…</div></div>';
  call('landing', { kode: kode || '' }).then(function (d) {
    var L = landingIsi(d), k = d.kelas, ak = d.angkatan, f = d.fakta, jam = String(f.jamRilis).replace(':', '.');
    document.title = k.nama + ' · KHOBAR Kelas Online';
    var pola = typeof polaSert === 'function' ? polaSert('#E2C26E', .16, 46) : 'none';
    var bisaDaftar = d.buka, ditutup = !!(d.buka && d.tutup);
    if (ditutup) bisaDaftar = false;
    var igUrl = d.sosmed && /^@?[\w.]+$/.test(d.sosmed.trim()) ? 'https://instagram.com/' + d.sosmed.trim().replace(/^@/, '') : '';
    var aksiTutup = (d.linkInfo ? '<a class="btn btn-aksen" href="' + h(d.linkInfo) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Ikuti saluran WhatsApp</a>' : '') +
      (igUrl ? '<a class="btn" style="background:rgba(255,255,255,.14);color:#fff" href="' + h(igUrl) + '" target="_blank" rel="noopener">Instagram ' + h(d.sosmed) + '</a>' : '');
    var alur = [
      ['Daftar & gabung grup', 'Isi formulir singkat (±2 menit), lalu bergabung ke grup WhatsApp angkatan untuk pengumuman.'],
      ['Bab baru setiap pagi', 'Setiap hari aktif (' + rentangHari(f.hariAktif.filter(function (x) { return x !== 6; }).length ? f.hariAktif.filter(function (x) { return x !== 6; }) : f.hariAktif) + ') pukul ' + jam + ' WIB satu bab terbuka: audio ±10 menit + ringkasan.'],
      ['Tes harian', 'Setelah menyimak, kerjakan tes singkat bab itu' + (f.durasi && f.durasi.tes_harian ? ' (' + f.durasi.tes_harian + ' menit)' : '') + '. Ada ' + f.kesempatan.tes_harian + ' kesempatan, dan nilai tertinggi yang dipakai.'],
      ['Papan peringkat', 'Nilai dan peringkat seluruh peserta angkatan tampil sejak hari pertama, untuk saling memotivasi.'],
      ['Sabtu: muraja\'ah', 'Kuis latihan ala permainan (opsional, ada papan skor) dan tes pekanan untuk mengulang lima bab sepekan.'],
      ['Ujian akhir', 'Setelah semua bab selesai, ujian akhir menutup rangkaian belajar.'],
      ['Sertifikat & transkrip', 'Nilai akhir minimal ' + f.batasLulus + ': unduh sertifikat dan transkrip nilai ber-QR.']
    ];
    var html = '<div class="lp"><div class="lp-atas"><img src="' + MARK + '" alt=""><b>KHOBAR</b><a class="btn btn-garis btn-kecil" href="' + location.pathname + '">Masuk</a></div>' +
      '<section class="lp-hero" style="background-image:' + pola + '"><span class="chip-lp">Kelas Online' + (ak ? ' · ' + h(ak.nama) : '') + '</span>' +
      '<h1>' + h(k.nama) + '</h1>' + (L.judulArab ? '<div class="ar">' + h(L.judulArab) + '</div>' : '') + '<p class="tg">' + h(L.tagline) + '</p>' +
      '<div class="lp-harga">' + (+k.biaya > 0 ? '<small>Biaya</small>' + rupiah(k.biaya) : 'GRATIS') + '</div>' +
      '<div class="lp-fakta">' + (ak ? '<span>' + ik('jam') + 'Mulai ' + h(ak.mulaiLabel) + '</span>' : '') + '<span>' + ik('buku') + f.bab + ' bab · ' + (f.pekan || 4) + ' pekan</span><span>' + ik('putar') + '±10 menit/hari</span><span>' + ik('piagam') + 'Sertifikat</span></div>' +
      (ditutup ? '<p class="lp-penuh">' + h(d.tutup.replace(/ Ikuti kabar.*$/, '')) + ' Kabar angkatan berikutnya diumumkan di saluran WhatsApp dan Instagram KHOBAR.</p><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">' + aksiTutup + '</div>' :
      bisaDaftar && d.penuh ? '<p class="lp-penuh">Kuota ' + h(d.penuh) + ' sudah penuh. Pendaftar baru masuk daftar tunggu angkatan berikutnya.</p>' : bisaDaftar && d.kuotaJk ? (catatanKuotaJk(d.kuotaJk, d.tutupPenuh) ? '<p class="lp-penuh">' + catatanKuotaJk(d.kuotaJk, d.tutupPenuh) + '</p>' : '') : bisaDaftar && ak && ak.kuota && ak.sisa <= 10 ? '<p class="lp-penuh">Tersisa ' + ak.sisa + ' kursi</p>' : '') +
      (bisaDaftar ? '<a class="btn btn-aksen" href="' + urlDaftar(k.kode) + '">' + ik('daftar') + (d.penuh ? 'Daftar di daftar tunggu' : 'Daftar sekarang') + '</a>' : '') + '</section>' +
      '<div class="lp-bag"><div class="lp-ringkas">' + h(L.ringkasan) + '</div></div>' +
      '<div class="lp-bag"><h2>Yang Anda dapatkan</h2><p class="sub-lp">Dirancang untuk orang dewasa yang belajar mandiri dari HP.</p><div class="lp-grid">' +
      L.benefit.map(function (b, i) { return '<div class="lp-ben"><span class="ik-lp">' + ik(IKON_BEN[i % IKON_BEN.length]) + '</span><div><b>' + h(b.judul) + '</b><span>' + h(b.teks || '') + '</span></div></div>'; }).join('') + '</div></div>' +
      '<div class="lp-bag"><h2>Jadwal angkatan</h2>' + (ak ? '<div class="lp-jadwal"><div><small>Pendaftaran sampai</small><b>' + h(ak.tutupDaftar) + '</b></div><div><small>Kelas dimulai</small><b>' + h(ak.mulaiLabel) + ', ' + jam + ' WIB</b></div>' +
        '<div><small>Masa belajar sampai</small><b>' + h(ak.normalLabel) + '</b></div><div><small>Masa toleransi sampai</small><b>' + h(ak.tolLabel) + '</b></div>' + (d.kuotaJk ? '<div><small>Kuota</small><b>' + kuotaJkJadwal(d.kuotaJk) + '</b></div>' : ak.kuota ? '<div><small>Kuota</small><b>' + (ak.sisa <= 10 ? 'Tersisa ' + ak.sisa + ' kursi' : ak.kuota + ' peserta') + '</b></div>' : '') + '</div>' :
        '<div class="lp-ringkas">' + (ditutup ? h(d.tutup.replace(/ Ikuti kabar.*$/, '')) + ' Kabar angkatan berikutnya diumumkan di saluran WhatsApp dan Instagram ' + h(d.sosmed || 'KHOBAR') + '.' : bisaDaftar && d.penuh ? 'Kuota ' + h(d.penuh) + ' sudah penuh. Pendaftar baru masuk daftar tunggu angkatan berikutnya dan akan dikabari jadwalnya.' : bisaDaftar ? 'Angkatan ' + (d.berjalan ? h(d.berjalan.nama) + ' ' : '') + 'sudah berjalan. Pendaftar baru masuk daftar tunggu angkatan berikutnya dan akan dikabari jadwalnya.' : 'Pendaftaran angkatan berikutnya belum dibuka. Pantau info dari ' + h(d.sosmed || 'KHOBAR') + '.') + '</div>') + '</div>' +
      '<div class="lp-bag"><h2>Cara belajarnya</h2><p class="sub-lp">Tanpa tatap muka dan tanpa absensi. Yang dicatat hanya materi yang sudah disimak dan nilai tes.</p><div class="lp-alur">' +
      alur.map(function (a, i) { return '<div><i>' + (i + 1) + '</i><p><b>' + h(a[0]) + '</b><span>' + h(a[1]) + '</span></p></div>'; }).join('') + '</div></div>' +
      '<div class="lp-bag"><h2>Cocok untuk</h2><ul class="lp-untuk">' + L.untuk.map(function (u) { return '<li>' + ik('centang') + '<span>' + h(u) + '</span></li>'; }).join('') + '</ul></div>' +
      (d.pengajar.nama ? '<div class="lp-bag"><h2>Pengajar</h2><div class="lp-guru"><div class="av">' + h(inisial(d.pengajar.nama)) + '</div><div><b>' + h(d.pengajar.nama) + '</b><small>' + h(d.pengajar.jabatan || 'Pengajar') + ' · KHOBAR</small>' + (L.bioPengajar ? '<p>' + h(L.bioPengajar) + '</p>' : '') + '</div></div></div>' : '') +
      (d.testimoni.length ? '<div class="lp-bag"><h2>Kata peserta</h2>' + (d.rating ? '<p class="sub-lp"><span class="bintang-lp">★</span> ' + String(d.rating.rata).replace('.', ',') + ' dari 5 · ' + d.rating.jumlah + ' penilaian</p>' : '') + '<div class="lp-testi">' +
        d.testimoni.map(function (t) { return '<div><span class="bintang-lp">' + '★★★★★'.slice(0, t.rating) + '</span><p>“' + h(t.teks) + '”</p><small><b style="color:var(--ink);font-weight:600">' + h(t.nama) + '</b>' + (t.kota ? ' · ' + h(t.kota) : '') + (t.angkatan ? ' · ' + h(t.angkatan) : '') + '</small></div>'; }).join('') + '</div></div>' : '') +
      '<div class="lp-bag lp-faq"><h2>Pertanyaan yang sering diajukan</h2><div style="margin-top:12px">' + L.faq.map(function (q) { return '<details><summary>' + h(q.t) + '</summary><p>' + h(q.j) + '</p></details>'; }).join('') + '</div></div>' +
      '<div class="lp-ajak"><div style="background-image:' + pola + '"><b>' + h(k.nama) + '</b><p>' + h(L.ajakan) + '</p>' + (bisaDaftar ? '<a class="btn btn-aksen" style="margin-top:16px" href="' + urlDaftar(k.kode) + '">' + ik('daftar') + 'Daftar sekarang</a>' : '') + '</div></div>' +
      htmlIkutiKami(d) +
      '<div class="lp-kaki">KHOBAR · Kelas Halaqoh Bahasa Arab' + (d.sosmed ? ' · ' + h(d.sosmed) : '') + (d.linkInfo ? ' · <a href="' + h(d.linkInfo) + '" target="_blank" rel="noopener">Saluran WhatsApp</a>' : '') + (d.kontakWa ? '<br>Ada pertanyaan? <a href="https://wa.me/' + h(String(d.kontakWa).replace(/\D/g, '').replace(/^0/, '62')) + '" target="_blank" rel="noopener">Chat admin di WhatsApp</a>' : '') +
      (d.kelasLain.length ? '<br>Kelas lain: ' + d.kelasLain.map(function (x) { return '<a href="?info=' + encodeURIComponent(x.kode) + '">' + h(x.nama) + '</a>'; }).join(' · ') : '') + '<br><a href="?kode">Cek keaslian sertifikat</a></div>' +
      (bisaDaftar ? '<div class="lp-beku"><div class="hg"><small>' + (ak ? 'Mulai ' + h(ak.mulaiLabel.replace(/^\w+, /, '')) : 'Daftar tunggu') + '</small><b>' + labelBiaya(k.biaya) + '</b></div><a class="btn btn-utama" href="' + urlDaftar(k.kode) + '">' + ik('daftar') + 'Daftar sekarang</a></div>' : '') + '</div>';
    $('#app').innerHTML = html;
    window.scrollTo(0, 0);
  }).catch(function (e) { layarGalat(e.message, function () { layarLanding(kode); }); });
}

/* ---------- editor landing (admin) ---------- */
function barisKe(list, fn) { return list.map(fn).join('\n'); }
function dariBaris(t, pisah) {
  return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
    if (!pisah) return x; var i = x.indexOf('|'); return i < 0 ? [x, ''] : [x.slice(0, i).trim(), x.slice(i + 1).trim()];
  });
}
function editorLanding(kls) {
  call('landing', { kode: kls.kode }).then(function (d) {
    var L = landingIsi(d);
    lembar({ judul: 'Landing page · ' + kls.nama, lebar: true, isi: '<div class="info">' + ik('infoi') + '<span>Isi sudah terisi usulan bawaan. Ubah seperlunya lalu simpan. Jadwal angkatan, biaya, alur belajar, dan testimoni tampil otomatis dari data aplikasi. Tautan: <b>' + h(urlLanding(kls.kode)) + '</b></span></div>' +
      '<form>' + fld('Judul dalam huruf Arab (opsional)', 'judulArab', L.judulArab, { dir: 'rtl', kelas: 'ar', ph: 'mis. مَدْخَلٌ إِلَى عِلْمِ الصَّرْفِ' }) +
      fld('Kalimat pembuka (tagline)', 'tagline', L.tagline, { tipe: 'textarea' }) + fld('Ringkasan program', 'ringkasan', L.ringkasan, { tipe: 'textarea' }) +
      fld('Keunggulan (satu per baris: Judul | keterangan)', 'benefit', barisKe(L.benefit, function (b) { return b.judul + ' | ' + (b.teks || ''); }), { tipe: 'textarea', kelas: 'mono' }) +
      fld('Cocok untuk (satu per baris)', 'untuk', L.untuk.join('\n'), { tipe: 'textarea' }) +
      fld('Profil singkat pengajar', 'bioPengajar', L.bioPengajar, { tipe: 'textarea', hint: 'Nama pengajar diambil dari menu Pengaturan. Kosongkan bila tidak perlu profil.' }) +
      fld('Tanya-jawab (satu per baris: Pertanyaan | Jawaban)', 'faq', barisKe(L.faq, function (q) { return q.t + ' | ' + q.j; }), { tipe: 'textarea', kelas: 'mono' }) +
      fld('Ajakan penutup', 'ajakan', L.ajakan, { tipe: 'textarea' }) +
      fld('Poin di flyer (maksimal 4, satu per baris)', 'flyerPoin', L.flyerPoin.join('\n'), { tipe: 'textarea' }) + '</form>',
      kaki: '<button class="btn btn-teks" data-bawaan style="margin-right:auto">Kembalikan bawaan</button><a class="btn btn-garis" target="_blank" rel="noopener" href="' + h(urlLanding(kls.kode)) + '">' + ik('mata') + 'Lihat</a><button class="btn btn-utama" data-simpan>Simpan</button>',
      pasang: function (l) {
        $$('textarea', l.el).forEach(function (t) { t.style.minHeight = Math.min(260, 60 + t.value.split('\n').length * 22) + 'px'; });
        l.$('[data-simpan]').onclick = function () {
          var x = nilaiForm(l.$('form'));
          var o = { judulArab: x.judulArab, tagline: x.tagline, ringkasan: x.ringkasan, bioPengajar: x.bioPengajar, ajakan: x.ajakan,
            benefit: dariBaris(x.benefit, true).map(function (a) { return { judul: a[0], teks: a[1] }; }), untuk: dariBaris(x.untuk),
            faq: dariBaris(x.faq, true).map(function (a) { return { t: a[0], j: a[1] }; }), flyerPoin: dariBaris(x.flyerPoin).slice(0, 4) };
          proses(this, function () { return call('adminLandingSimpan', { kelasId: kls.id, landing: o }); }).then(function () { l.tutup(true); toast('Landing page tersimpan', 'sukses'); }, function () {});
        };
        l.$('[data-bawaan]').onclick = function () {
          konfirmasi({ judul: 'Kembalikan isi bawaan?', pesan: 'Semua perubahan teks landing page kelas ini dihapus.', ya: 'Kembalikan', bahaya: true }).then(function (y) {
            if (y) call('adminLandingSimpan', { kelasId: kls.id, landing: {} }).then(function () { l.tutup(true); toast('Kembali ke isi bawaan', 'sukses'); editorLanding(kls); }, function (e) { toast(e.message, 'galat'); });
          });
        };
      } });
  }, function (e) { toast(e.message, 'galat'); });
}
function lembarBagikan(kls) {
  var url = urlLanding(kls.kode);
  lembar({ judul: 'Bagikan ' + kls.nama, isi: '<div style="display:flex;justify-content:center"><div style="width:180px">' + (window.svgQR ? window.svgQR(url, '#063A34') : '') + '</div></div>' +
    '<div class="tautan-baris"><input class="input" readonly value="' + h(url) + '"><button class="btn btn-garis btn-kecil" data-salin>' + ik('salin') + 'Salin</button></div>',
    kaki: '<a class="btn btn-garis" target="_blank" rel="noopener" href="' + h(url) + '">' + ik('mata') + 'Buka</a><button class="btn btn-utama" data-flyer>' + ik('gambar') + 'Buat flyer</button>',
    pasang: function (l) { l.$('[data-salin]').onclick = function () { salin(url); }; l.$('[data-flyer]').onclick = function () { l.tutup(true); lembarFlyer(kls); }; } });
}

/* ---------- flyer (canvas → PNG) ---------- */
function bungkusTeks(cx, teks, lebar) {
  var kata = String(teks).split(/\s+/), baris = [], kini = '';
  kata.forEach(function (w) { var c = kini ? kini + ' ' + w : w; if (cx.measureText(c).width > lebar && kini) { baris.push(kini); kini = w; } else kini = c; });
  if (kini) baris.push(kini); return baris;
}
function kotakBulat(cx, x, y, w, hh, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + hh, r); cx.arcTo(x + w, y + hh, x, y + hh, r); cx.arcTo(x, y + hh, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
function muatGambar(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
function siapFont() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.race([Promise.all(['700 60px Poppins', '600 30px Poppins', '400 30px Poppins', '700 60px "Scheherazade New"'].map(function (f) { return document.fonts.load(f, 'Ab شهادة').catch(function () {}); })), new Promise(function (r) { setTimeout(r, 3000); })]);
}
function gambarFlyer(cv, d, rasio) {
  var W = 1080, H = rasio === '916' ? 1920 : 1350, story = rasio === '916';
  cv.width = W; cv.height = H;
  var urlPola = (polaSert('#E2C26E', .2, 46).match(/url\("(.*)"\)/) || [])[1];
  return Promise.all([muatGambar(MARK), urlPola ? muatGambar(urlPola) : null, siapFont()]).then(function (g) {
    /* gambar ulang dengan ukuran lebih kecil bila isi tidak muat di atas bagian bawah (jadwal + QR) */
    for (var f = story ? 1.12 : 1, i = 0; i < 12; i++, f -= .05) if (lukisFlyer(cv, d, story, g[0], g[1], f)) break;
  });
}
function lukisFlyer(cv, d, story, logo, pola, f) {
  var W = cv.width, H = cv.height, cx = cv.getContext('2d'), L = landingIsi(d), k = d.kelas, ak = d.angkatan;
  var hijau = '#095249', tua = '#063A34', emas = '#C8A24A', emasMuda = '#F2DE9E', P = 84;
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.textAlign = 'left'; cx.direction = 'ltr'; cx.textBaseline = 'alphabetic';
  var bg = cx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, hijau); bg.addColorStop(1, tua); cx.fillStyle = bg; cx.fillRect(0, 0, W, H);
  if (pola) { cx.save(); cx.globalAlpha = .9; cx.fillStyle = cx.createPattern(pola, 'repeat'); cx.fillRect(0, 0, W, H); cx.restore(); }
  cx.fillStyle = emas; cx.fillRect(0, H - 14, W, 14);
  /* bagian bawah: jadwal + QR (posisi tetap) */
  var qrUk = story ? 270 : 220, yq = H - 14 - (story ? 140 : 70) - qrUk;
  cx.fillStyle = '#fff'; kotakBulat(cx, W - P - qrUk, yq, qrUk, qrUk, 20); cx.fill();
  var m = window.qrModul(urlLanding(k.kode)), sel = (qrUk - 28) / m.n; cx.fillStyle = tua;
  for (var r = 0; r < m.n; r++) for (var c = 0; c < m.n; c++) if (m.gelap(r, c)) cx.fillRect(Math.floor(W - P - qrUk + 14 + c * sel), Math.floor(yq + 14 + r * sel), Math.ceil(sel), Math.ceil(sel));
  var lebarKiri = W - 2 * P - qrUk - 36, yk = yq + 10;
  cx.fillStyle = emasMuda; cx.font = '600 24px Poppins'; cx.fillText(ak ? 'KELAS DIMULAI' : 'PENDAFTARAN DIBUKA', P, yk + 22);
  cx.fillStyle = '#fff'; cx.font = '700 38px Poppins';
  var tgl = ak ? ak.mulaiLabel : 'Daftar tunggu angkatan berikutnya', bt = bungkusTeks(cx, tgl, lebarKiri).slice(0, 2);
  bt.forEach(function (b, i) { cx.fillText(b, P, yk + 70 + i * 46); });
  var ys = yk + 70 + bt.length * 46;
  cx.fillStyle = 'rgba(255,255,255,.8)'; cx.font = '400 26px Poppins';
  if (ak) { cx.fillText('Daftar sampai ' + ak.tutupDaftar.replace(/^\w+, /, ''), P, ys + 4); ys += 40; }
  cx.fillStyle = emasMuda; cx.font = '600 26px Poppins'; cx.fillText('Pindai QR untuk info & daftar →', P, ys + 28);
  cx.fillStyle = 'rgba(255,255,255,.7)'; cx.font = '400 24px Poppins'; cx.fillText((d.sosmed ? d.sosmed + '  ·  ' : '') + location.host + location.pathname.replace(/\/$/, ''), P, H - 14 - (story ? 64 : 26));
  /* bagian atas */
  var y = story ? 140 : 76;
  cx.fillStyle = '#fff'; kotakBulat(cx, P, y, 92, 92, 22); cx.fill();
  if (logo) cx.drawImage(logo, P + 15, y + 15, 62, 62);
  cx.fillStyle = '#fff'; cx.font = '700 40px Poppins'; cx.fillText('KHOBAR', P + 116, y + 46);
  cx.fillStyle = 'rgba(255,255,255,.75)'; cx.font = '400 24px Poppins'; cx.fillText('Kelas Halaqoh Bahasa Arab', P + 116, y + 80);
  y += 92 + 62 * f;
  var lbl = 'KELAS ONLINE' + (ak ? ' · ' + ak.nama.toUpperCase() : ''); cx.font = '600 26px Poppins';
  var lw = cx.measureText(lbl).width + 52; cx.strokeStyle = emasMuda; cx.lineWidth = 2; kotakBulat(cx, P, y, lw, 54, 27); cx.stroke();
  cx.fillStyle = emasMuda; cx.fillText(lbl, P + 26, y + 37);
  y += 54 + 96 * f;
  var uk = Math.round(88 * f); cx.fillStyle = '#fff'; cx.font = '700 ' + uk + 'px Poppins'; var bj = bungkusTeks(cx, k.nama, W - 2 * P);
  if (bj.length > 2) { uk = Math.round(72 * f); cx.font = '700 ' + uk + 'px Poppins'; bj = bungkusTeks(cx, k.nama, W - 2 * P); }
  bj.forEach(function (b, i) { cx.fillText(b, P, y + i * uk * 1.08); }); y += (bj.length - 1) * uk * 1.08;
  if (L.judulArab) { cx.save(); cx.direction = 'rtl'; cx.textAlign = 'left'; cx.fillStyle = emasMuda; cx.font = '700 ' + Math.round(60 * f) + 'px "Scheherazade New"'; cx.fillText(L.judulArab, P, y + 84 * f); cx.restore(); y += 104 * f; }
  y += 58 * f; cx.fillStyle = 'rgba(255,255,255,.88)'; cx.font = '400 ' + Math.round(31 * f) + 'px Poppins';
  bungkusTeks(cx, L.tagline, W - 2 * P).slice(0, 3).forEach(function (b, i) { cx.fillText(b, P, y + i * 44 * f); y += i ? 44 * f : 0; });
  y += 40 * f;
  var harga = +k.biaya > 0 ? rupiah(k.biaya) : 'GRATIS', hh = Math.round(88 * f); cx.font = '700 ' + Math.round(54 * f) + 'px Poppins'; var hw = cx.measureText(harga).width + 76 * f;
  var gr = cx.createLinearGradient(P, y, P + hw, y + hh); gr.addColorStop(0, '#E9CF86'); gr.addColorStop(1, emas); cx.fillStyle = gr; kotakBulat(cx, P, y, hw, hh, 22 * f); cx.fill();
  cx.fillStyle = tua; cx.fillText(harga, P + 38 * f, y + hh * .7);
  y += hh + 40 * f;
  var poin = L.flyerPoin.slice(0, 4), tb = Math.round(76 * f), ph = poin.length * tb + 34 * f;
  cx.fillStyle = 'rgba(255,255,255,.97)'; kotakBulat(cx, P, y, W - 2 * P, ph, 26); cx.fill();
  poin.forEach(function (p, i) {
    var yy = y + 17 * f + i * tb + tb / 2, rr = 21 * f;
    cx.fillStyle = hijau; cx.beginPath(); cx.arc(P + 50, yy, rr, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = emasMuda; cx.lineWidth = 5 * f; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(P + 50 - rr * .5, yy + 1); cx.lineTo(P + 50 - rr * .12, yy + rr * .42); cx.lineTo(P + 50 + rr * .55, yy - rr * .38); cx.stroke();
    cx.fillStyle = '#1B2638'; cx.font = '600 ' + Math.round(33 * f) + 'px Poppins'; var t = p; while (cx.measureText(t).width > W - 2 * P - 120 && t.length > 4) t = t.slice(0, -2) + '…'; cx.fillText(t, P + 92, yy + 11 * f);
  });
  y += ph;
  return y <= yq - (story ? 60 : 34);
}
function lembarFlyer(kls) {
  call('landing', { kode: kls.kode }).then(function (d) {
    var rasio = '45';
    lembar({ judul: 'Flyer · ' + kls.nama, lebar: true, tanpaFokus: true, isi: pilihChip('Ukuran', 'rasio', '45', [{ v: '45', t: 'Feed IG 4:5' }, { v: '916', t: 'Status WA / Story 9:16' }], { seg: 1 }) +
      '<div class="flyer-pratinjau"><canvas id="cv-flyer"></canvas></div><p class="hint" style="margin-top:8px">Isi flyer diambil dari data kelas, angkatan yang sedang dibuka, dan "Poin di flyer" di editor landing page. QR mengarah ke ' + h(urlLanding(kls.kode)) + '.</p>',
      kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" data-unduh>' + ik('unduh') + 'Unduh PNG</button>',
      pasang: function (l) {
        var cv = l.$('#cv-flyer'), gambar = function () { return gambarFlyer(cv, d, rasio); };
        gambar();
        pasangPilih(l.el, function () { rasio = nilaiForm(l.el).rasio; gambar(); });
        l.$('[data-unduh]').onclick = function () {
          gambar().then(function () { cv.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Flyer ' + kls.nama + (d.angkatan ? ' ' + d.angkatan.nama : '') + (rasio === '916' ? ' 9x16' : ' 4x5') + '.png'; document.body.appendChild(a); a.click(); a.remove(); toast('Flyer diunduh', 'sukses'); }, 'image/png'); });
        };
      } });
  }, function (e) { toast(e.message, 'galat'); });
}

/** Kuota dipisah ikhwan/akhawat: catatan singkat di hero (hanya bila ada yang penuh atau tersisa sedikit). */
function catatanKuotaJk(q, tutup) {
  return [['L', 'ikhwan'], ['P', 'akhawat']].map(function (x) {
    var o = q[x[0]];
    if (o.penuh) return 'Kursi ' + x[1] + ' ' + h(o.penuh) + ' sudah penuh: ' + (tutup ? 'pendaftaran ' + x[1] + ' ditutup' : 'pendaftar ' + x[1] + ' masuk daftar tunggu');
    return o.angkatan && o.sisa !== null && o.sisa <= 10 ? 'Kursi ' + x[1] + ' tersisa ' + o.sisa : '';
  }).filter(Boolean).join('<br>');
}
function kuotaJkJadwal(q) {
  return [['L', 'Ikhwan'], ['P', 'Akhawat']].map(function (x) {
    var o = q[x[0]];
    return x[1] + ' ' + (o.penuh ? 'penuh' : !o.kuota ? 'tanpa batas' : o.sisa <= 10 ? 'tersisa ' + o.sisa : o.kuota + ' kursi');
  }).join(' · ');
}

/** Tautan "Ikuti KHOBAR" (landing): Instagram, Saluran WhatsApp, Facebook, YouTube — dari Pengaturan → Kontak & tautan. */
function tautanSosmed(d) {
  var ig = d && d.sosmed && /^@?[\w.]+$/.test(String(d.sosmed).trim()) ? 'https://instagram.com/' + String(d.sosmed).trim().replace(/^@/, '') : '';
  return [ig ? { id: 'ig', t: 'Instagram', s: String(d.sosmed).trim(), u: ig, i: 'kamera' } : null,
    d && d.linkInfo ? { id: 'wa', t: 'Saluran WhatsApp', s: 'KHOBAR', u: d.linkInfo, i: 'pesan' } : null,
    d && d.fbUrl ? { id: 'fb', t: 'Facebook', s: 'fp.khobar', u: d.fbUrl, i: 'grup' } : null,
    d && d.ytUrl ? { id: 'yt', t: 'YouTube', s: 'Segera hadir', u: d.ytUrl, i: 'putar' } : null].filter(Boolean);
}
IK.kamera = IK.kamera || '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>';
/** Beranda peserta: kartu "Ikuti KHOBAR". Data dari bootstrap (Kode.gs ≥ 1.40.0); sebelum itu memakai tautan bawaan. */
function kartuIkutiKami() {
  var b = S.boot || {}, d = { sosmed: b.sosmed !== undefined ? b.sosmed : '@khobar.id', linkInfo: b.linkInfo || '', fbUrl: b.fbUrl !== undefined ? b.fbUrl : 'https://web.facebook.com/fp.khobar', ytUrl: b.ytUrl !== undefined ? b.ytUrl : 'https://youtube.com/@khobar_channel' };
  var t = tautanSosmed(d); if (!t.length) return '';
  return '<div class="kartu kartu-ikuti"><b style="display:block;font-size:15px">Ikuti KHOBAR</b><p class="hint" style="margin:2px 0 12px">Kabar angkatan baru, fawaid bahasa Arab, dan kelas berikutnya.</p><div class="lp-ikuti">' +
    t.map(function (x) { return '<a href="' + h(x.u) + '" target="_blank" rel="noopener">' + ik(x.i) + '<span><b>' + h(x.t) + '</b><small>' + h(x.s) + '</small></span></a>'; }).join('') + '</div></div>';
}
(function () { var s = document.createElement('style'); s.textContent = '.kartu-ikuti{margin-top:12px}.kartu-ikuti .lp-ikuti{grid-template-columns:repeat(2,minmax(0,1fr))!important}.kartu-ikuti .lp-ikuti a{background:var(--bg,#F5F7FB);border-color:transparent}'; document.head.appendChild(s); })();
function htmlIkutiKami(d) {
  var t = tautanSosmed(d); if (!t.length) return '';
  return '<div class="lp-bag"><h2>Ikuti KHOBAR</h2><p class="sub-lp">Kabar angkatan baru, fawaid bahasa Arab, dan kelas berikutnya.</p><div class="lp-ikuti">' +
    t.map(function (x) { return '<a href="' + h(x.u) + '" target="_blank" rel="noopener">' + ik(x.i) + '<span><b>' + h(x.t) + '</b><small>' + h(x.s) + '</small></span></a>'; }).join('') + '</div></div>';
}
