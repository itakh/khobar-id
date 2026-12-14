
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
/** Isi bawaan landing page; setiap bagian bisa diganti admin (Kelas → Promosi → Landing page). */
function landingBawaan(d) {
  var k = d.kelas, f = d.fakta, gratis = !(+k.biaya > 0), jam = String(f.jamRilis).replace(':', '.');
  return {
    judulArab: '',
    tagline: 'Belajar ' + k.nama + ' dari nol di aplikasi KHOBAR: audio pendek, ringkasan yang jelas, tes harian, dan sertifikat. Semuanya dari HP.',
    ringkasan: 'Setiap hari aktif pukul ' + jam + ' WIB satu bab baru terbuka. Tidak ada tatap muka dan tidak perlu online di jam tertentu: belajar kapan saja, asalkan berurutan.',
    durasiAudio: '6–10 menit',
    benefit: [
      gratis ? { judul: 'Gratis, tanpa biaya apa pun', teks: 'Pendaftaran, materi, tes, dan sertifikat semuanya gratis.' } : { judul: 'Sekali bayar ' + rupiah(k.biaya), teks: 'Sudah termasuk seluruh materi, tes, dan sertifikat.' },
      { judul: 'Audio 6–10 menit per bab', teks: 'Pas untuk yang sibuk: disimak saat istirahat atau di perjalanan, bisa dipercepat 1,5× atau 2×.' },
      { judul: 'Ada waktu mengejar', teks: 'Tertinggal? Boleh mengejar beberapa bab sehari, asalkan berurutan, ditambah masa toleransi ' + f.tolBulan + ' bulan.' }
    ],
    untuk: ['Pemula yang belum pernah belajar ilmu sharaf', 'Yang ingin memahami perubahan kata dalam bahasa Arab untuk membaca Al-Qur\'an dan kitab', 'Yang sibuk dan hanya punya sedikit waktu setiap hari', 'Yang pernah belajar tetapi ingin mengulang dari dasar secara runtut'],
    bioPengajar: '',
    perkiraanBuka: '',
    faq: [
      gratis ? { t: 'Benarkah kelas ini gratis?', j: 'Benar. Tidak ada biaya pendaftaran, materi, maupun sertifikat. Ada kesempatan berinfak, tetapi sepenuhnya sukarela.' } :
        { t: 'Bagaimana cara membayar?', j: 'Setelah mendaftar, transfer biaya kelas lalu kirim bukti transfer dari Beranda aplikasi. Materi terbuka setelah pembayaran diverifikasi admin.' },
      { t: 'Apakah harus online di jam tertentu?', j: 'Tidak. Bab baru terbuka pukul ' + jam + ' WIB setiap hari aktif (' + rentangHari(f.hariAktif) + '), dan boleh disimak kapan saja setelahnya.' },
      { t: 'Bagaimana kalau saya tertinggal?', j: 'Anda boleh mengejar beberapa bab dalam sehari, asalkan berurutan. Setelah masa belajar ' + f.normalBulan + ' bulan masih ada masa toleransi ' + f.tolBulan + ' bulan.' },
      { t: 'Apakah perlu membeli kitab?', j: 'Tidak perlu. Audio dan ringkasan materi tersedia lengkap di aplikasi.' },
      { t: 'Kapan sertifikat bisa diunduh?', j: 'Begitu semua tes wajib dikerjakan dan nilai akhir minimal ' + f.batasLulus + '. Sertifikat dan transkrip langsung bisa diunduh sebagai PDF.' }
    ],
    ajakan: gratis ? 'Gratis, dari HP, dan bisa dikerjakan kapan saja. Daftar hanya ±2 menit.' : 'Daftar sekarang dan mulai belajar bersama angkatan Anda.',
    flyerPoin: [gratis ? 'Gratis, termasuk sertifikat' : 'Biaya ' + rupiah(k.biaya), 'Audio 6–10 menit per bab', f.bab + ' bab dalam ' + (f.pekan || 4) + ' pekan', 'Sertifikat & transkrip ber-QR']
  };
}
function landingIsi(d) {
  var b = landingBawaan(d), x = d.landing || {}, o = {}, boleh = ['judulArab', 'bioPengajar', 'perkiraanBuka'];
  Object.keys(b).forEach(function (k) { var v = x[k]; o[k] = v === undefined || v === null || (Array.isArray(v) && !v.length) || (typeof v === 'string' && !v.trim() && boleh.indexOf(k) < 0) ? b[k] : v; });
  return o;
}

/* Landing page desain B "Tur aplikasi" (dipilih Ustadz 12 Des 2026). Tangkapan layar: gambar/landing/*.webp (data contoh dari uji/server-contoh.js). */
var CSS_LP = [
  '.lp{--h:#095249;--t:#063A34;--e:#C8A24A;--em:#F2DE9E;--et:#8A6A1E;--ink:#15201E;--mu:#5A6662;--ln:#E2E7E5;--bg:#F5F7F6;background:#fff;color:var(--ink);min-height:100vh;overflow-x:hidden}',
  '.lp *{box-sizing:border-box}.lp h1,.lp h2,.lp h3,.lp p{margin:0}',
  '.lp-w{max-width:1240px;margin:0 auto;padding:0 20px}@media(min-width:900px){.lp-w{padding:0 56px}}',
  '.lp-atas{position:sticky;top:0;z-index:20;background:var(--t);border-bottom:1px solid rgba(255,255,255,.12)}.lp-atas .lp-w{display:flex;align-items:center;gap:10px;height:60px}',
  '.lp-atas img{width:32px;height:32px;border-radius:8px;background:#fff}.lp-atas b{flex:1;font-size:15px;letter-spacing:.14em;color:#fff}',
  '.lp-atas a{color:#fff;text-decoration:none;font-size:13.5px}.lp-atas .lp-masuk{font-weight:600;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:8px 14px}.lp-atas .lp-ikl{display:none;margin-right:10px;opacity:.9}@media(min-width:900px){.lp-atas .lp-ikl{display:inline}}',
  '.lp-hero{background:var(--h);color:#fff}.lp-hero .lp-w{display:grid;gap:30px;padding-top:34px}@media(min-width:900px){.lp-hero .lp-w{grid-template-columns:1fr 1fr;gap:56px;align-items:center;padding-top:72px}}',
  '.lp-chip{display:inline-block;border:1px solid rgba(242,222,158,.5);color:var(--em);border-radius:99px;padding:6px 14px;font-size:12px;letter-spacing:.12em;text-transform:uppercase}',
  '.lp-hero h1{font-size:clamp(34px,8.5vw,58px);line-height:1.08;font-weight:700;letter-spacing:-.02em;margin-top:18px}',
  '.lp-ar{font-family:"Scheherazade New",serif;direction:rtl;text-align:left;line-height:1.5}.lp-hero .lp-ar{font-size:clamp(28px,7vw,40px);color:var(--em)}',
  '.lp-hero .tg{font-size:clamp(16px,4vw,19px);line-height:1.6;color:rgba(255,255,255,.86);margin-top:10px;max-width:540px}',
  '.lp-fakta{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:18px;font-size:14px;color:rgba(255,255,255,.9)}.lp-fakta span{display:inline-flex;gap:7px;align-items:center}.lp-fakta .i{width:17px;height:17px;color:var(--em)}',
  '.lp-aksi{margin-top:24px;display:flex;flex-direction:column;gap:10px;max-width:380px}@media(max-width:899px){.lp-aksi{max-width:none}}',
  '.lp-btn{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:14px 24px;border:0;border-radius:14px;font:600 16px Poppins,sans-serif;text-decoration:none;cursor:pointer}.lp-btn .i{width:20px;height:20px}',
  '.lp-btn.emas{background:var(--e);color:var(--t)}.lp-btn.hijau{background:var(--h);color:#fff}.lp-btn.garis{background:transparent;color:inherit;border:1px solid currentColor}',
  '.lp-ket{font-size:13px;color:rgba(255,255,255,.82);text-align:center;line-height:1.5}.lp-ket b{color:#fff}',
  '.lp-sos{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:22px;font-size:13px;color:rgba(255,255,255,.85)}.lp-sos a{width:40px;height:40px;display:grid;place-items:center;border-radius:50%;border:1px solid rgba(255,255,255,.25);color:var(--em)}.lp-sos .i{width:19px;height:19px}',
  '.lp-status{border-radius:18px;padding:18px;background:rgba(255,255,255,.08);margin-top:20px}.lp-status b{display:flex;gap:10px;align-items:center;font-size:15.5px}.lp-status b .i{color:var(--em);width:20px;height:20px}.lp-status p{font-size:14.5px;line-height:1.6;color:rgba(255,255,255,.84);margin-top:8px}',
  '.lp-sos3{display:flex;gap:8px}.lp-sos3 a{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border:1px solid rgba(255,255,255,.3);border-radius:14px;color:#fff;text-decoration:none;font-size:13.5px}.lp-sos3 .i{width:18px;height:18px}',
  '.lp-hp{width:var(--w,220px);flex:none;padding:calc(var(--w,220px)*.03);background:#141A19;border-radius:calc(var(--w,220px)*.13);box-shadow:0 18px 40px rgba(6,58,52,.2)}',
  '.lp-hp img{display:block;width:100%;aspect-ratio:390/844;border-radius:calc(var(--w,220px)*.1);object-fit:cover;background:#eef2f1}',
  '.lp-hero-hp{display:flex;justify-content:center;gap:22px;align-items:flex-end;margin-bottom:-120px}.lp-hero-hp .lp-hp:nth-child(2){display:none}@media(min-width:900px){.lp-hero-hp{margin-bottom:-90px}.lp-hero-hp .lp-hp:nth-child(2){display:block}}',
  '.lp-hero .lp-teks{padding-bottom:0}@media(min-width:900px){.lp-hero .lp-teks{padding-bottom:72px}}',
  '.lp-bag{padding:56px 0 0}@media(min-width:900px){.lp-bag{padding-top:96px}}',
  '.lp-lab{font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--h);margin-bottom:10px}',
  '.lp h2{font-size:clamp(24px,5.5vw,34px);line-height:1.2;font-weight:700;color:var(--t);letter-spacing:-.01em}.lp .lp-sub{margin-top:8px;font-size:15px;line-height:1.65;color:var(--mu);max-width:660px}',
  '.lp-sehari{background:var(--bg);padding:150px 0 56px}@media(min-width:900px){.lp-sehari{padding:130px 0 96px}}',
  '.lp-kartu4{display:grid;gap:22px;margin-top:30px}@media(min-width:900px){.lp-kartu4{grid-template-columns:repeat(4,minmax(0,1fr));margin-top:44px}}',
  '.lp-k{background:#fff;border-radius:22px;padding:22px;display:flex;flex-direction:column;gap:12px}.lp-k .jm{align-self:flex-start;background:var(--h);color:var(--em);border-radius:99px;padding:4px 12px;font-size:12.5px;font-weight:600}',
  '.lp-k h3{font-size:18px;line-height:1.3;color:var(--t)}.lp-k p{font-size:14px;line-height:1.65;color:var(--mu)}.lp-k .lp-hp{--w:210px;align-self:center;margin-top:auto}@media(min-width:900px){.lp-k .lp-hp{--w:200px}}',
  '.lp-pilar{display:grid;gap:24px}@media(min-width:900px){.lp-pilar{grid-template-columns:repeat(3,minmax(0,1fr));gap:40px}}.lp-pilar div{border-top:2px solid var(--e);padding-top:16px}.lp-pilar h3{font-size:18px;color:var(--t)}.lp-pilar p{font-size:14.5px;line-height:1.65;color:var(--mu);margin-top:6px}',
  '.lp-untuk{list-style:none;padding:0;margin:28px 0 0;display:grid;gap:10px}@media(min-width:900px){.lp-untuk{grid-template-columns:1fr 1fr;gap:10px 40px}}.lp-untuk li{display:flex;gap:10px;font-size:15px;line-height:1.55}.lp-untuk .i{flex:none;width:20px;height:20px;color:var(--h);margin-top:2px}',
  '.lp-sil{display:grid;gap:22px;margin-top:26px}@media(min-width:900px){.lp-sil{grid-template-columns:repeat(4,minmax(0,1fr));gap:28px}}.lp-sil b{display:block;font-size:13px;font-weight:600;color:var(--h);margin-bottom:6px}',
  '.lp-sil ul{list-style:none;margin:0;padding:0}.lp-sil li{display:flex;gap:10px;padding:7px 0;border-top:1px solid var(--ln);font-size:14px;line-height:1.4}.lp-sil li span:first-child{flex:none;width:22px;color:var(--mu)}.lp-sil small{display:block;font-size:12.5px;color:var(--mu);padding-top:8px;border-top:1px solid var(--ln)}',
  '.lp-jadwal{margin-top:56px;background:var(--t);color:#fff;padding:56px 0}@media(min-width:900px){.lp-jadwal{margin-top:96px;padding:96px 0}}.lp-jadwal h2{color:#fff}.lp-jadwal .lp-lab{color:var(--em)}',
  '.lp-gw{display:flex;flex-direction:column;margin-top:28px}.lp-gw>div{display:flex;gap:14px}.lp-gw .tt{display:flex;flex-direction:column;align-items:center}.lp-gw .tt i{width:12px;height:12px;border-radius:50%;background:var(--em);margin-top:5px}.lp-gw .tt i.on{background:var(--e);box-shadow:0 0 0 4px rgba(200,162,74,.25)}.lp-gw .tt s{flex:1;width:2px;background:rgba(255,255,255,.18)}',
  '.lp-gw small{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--em)}.lp-gw .ii{padding-bottom:18px}.lp-gw .ii b{display:block;font-size:15.5px;margin-top:2px}',
  '@media(min-width:900px){.lp-gw{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));border-top:2px solid rgba(255,255,255,.18)}.lp-gw>div{position:relative;padding:18px 18px 0 0}.lp-gw .tt{position:absolute;top:-7px;left:0}.lp-gw .tt i{margin:0}.lp-gw .tt s{display:none}.lp-gw .ii{padding:6px 0 0}.lp-gw .ii b{font-size:16px}}',
  '.lp-lulus{display:grid;gap:24px;align-items:center}@media(min-width:900px){.lp-lulus{grid-template-columns:1fr 1fr;gap:64px}}.lp-lulus .lp-hp{--w:160px;margin-top:22px}@media(min-width:900px){.lp-lulus .lp-hp{--w:190px}}',
  '.lp-sert{display:block;width:100%;height:auto;border-radius:10px;box-shadow:0 14px 34px rgba(6,58,52,.16)}',
  '.lp-testi{display:grid;gap:18px;margin-top:22px}@media(min-width:900px){.lp-testi{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}}',
  '.lp-testi figure{margin:0;background:#fff;border:1px solid var(--ln);border-radius:18px;padding:20px}.lp-testi .bt{color:var(--e);letter-spacing:3px;font-size:15px}.lp-testi blockquote{margin:10px 0 14px;font-size:15px;line-height:1.65}',
  '.lp-testi figcaption{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--mu)}.lp-testi figcaption>span:first-child{width:36px;height:36px;flex:none;border-radius:50%;background:var(--bg);display:grid;place-items:center;font-weight:600;color:var(--h)}.lp-testi figcaption b{display:block;color:var(--ink);font-weight:600}',
  '.lp-guru{display:flex;gap:16px;align-items:flex-start}.lp-guru img{width:64px;height:64px;flex:none;border-radius:18px;border:1px solid var(--ln);padding:6px;background:#fff}.lp-guru b{display:block;font-size:17px}.lp-guru small{display:block;font-size:13.5px;color:var(--mu);margin-top:2px}.lp-guru p{margin-top:10px;font-size:14.5px;line-height:1.65;white-space:pre-line}',
  '.lp-faq>div{max-width:880px}.lp-faq details{border-bottom:1px solid var(--ln)}.lp-faq summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:12px;align-items:center;padding:16px 0;font-size:15.5px;font-weight:500}',
  '.lp-faq summary::-webkit-details-marker{display:none}.lp-faq summary:after{content:"+";color:var(--h);font-size:22px;line-height:1}.lp-faq details[open] summary:after{content:"–"}.lp-faq details p{font-size:14.5px;line-height:1.65;color:var(--mu);padding:0 0 16px}',
  '.lp-ajak{margin-top:56px;background:var(--h);color:#fff;text-align:center;padding:56px 0}@media(min-width:900px){.lp-ajak{margin-top:96px;padding:88px 0}}.lp-ajak .lp-ar{text-align:center;font-size:clamp(30px,7vw,44px);color:var(--em)}',
  '.lp-ajak h2{color:#fff;margin-top:4px}.lp-ajak p{font-size:15px;line-height:1.6;color:rgba(255,255,255,.85);margin:8px auto 22px;max-width:520px}.lp-ajak .lp-btn{display:inline-flex}.lp-ajak .lp-sos3{max-width:520px;margin:10px auto 0}',
  '.lp-ikuti{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}@media(min-width:900px){.lp-ikuti{grid-template-columns:repeat(4,minmax(0,1fr))}}',
  '.lp-ikuti a{display:flex;align-items:center;gap:10px;min-height:56px;padding:12px 14px;border:1px solid var(--ln);border-radius:14px;text-decoration:none;color:var(--ink);background:#fff}.lp-ikuti a>.i{flex:none;width:22px;height:22px;color:var(--h)}.lp-ikuti b{display:block;font-size:13.5px;font-weight:600}.lp-ikuti small{display:block;font-size:12px;color:var(--mu)}',
  '.lp-kaki{text-align:center;color:var(--mu);font-size:12.5px;padding:28px 16px calc(36px + env(safe-area-inset-bottom));line-height:1.9;border-top:1px solid var(--ln);margin-top:56px}.lp-kaki a{color:var(--h)}',
  '.lp-beku{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#fff;border-top:1px solid var(--ln);box-shadow:0 -6px 20px rgba(0,0,0,.08);padding:10px 16px calc(10px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:12px;transform:translateY(110%);transition:transform .25s}',
  '.lp-beku.tampil{transform:none}.lp-beku div{flex:1;min-width:0;line-height:1.3}.lp-beku small{display:block;font-size:12px;color:var(--mu)}.lp-beku b{font-size:14.5px;color:var(--t)}.lp-beku .lp-btn{min-height:46px;padding:10px 18px;font-size:15px}@media(min-width:900px){.lp-beku{display:none}}',
  '.flyer-pratinjau{display:flex;justify-content:center;background:var(--bg);border-radius:14px;padding:12px}.flyer-pratinjau canvas{max-width:100%;max-height:62vh;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.18)}'
].join('\n');
(function () { var s = document.createElement('style'); s.textContent = CSS_LP; document.head.appendChild(s); })();
/* ikon merek untuk landing (tidak dipakai halaman lain) */
var IK_LP = {
  wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1-1.2 2 .9c-.2 1.2-1.1 1.8-2.3 1.8C11 15.5 8.5 13 8.5 9.8 8.5 8.6 9.1 7.7 10.3 7.5l.9 2z"/>',
  ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/>',
  fb: '<path d="M14.5 21v-7.5h2.6l.4-3h-3V8.7c0-.9.3-1.5 1.5-1.5h1.6V4.5c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4V10.5H9v3h2.5V21"/>',
  yt: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.5 9.3v5.4l4.5-2.7z"/>',
  lonceng: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'
};
function ikLp(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + IK_LP[n] + '</svg>'; }
var GAMBAR_LP = 'gambar/landing/';
function hpLp(nama, alt, w) { return '<div class="lp-hp"' + (w ? ' style="--w:' + w + 'px"' : '') + '><img src="' + GAMBAR_LP + nama + '.webp" alt="' + h(alt) + '" loading="lazy" decoding="async"></div>'; }
function namaAngkatan(n) { n = String(n || '').trim(); return /^angkatan\b/i.test(n) ? n : 'Angkatan ' + n; }
/** Silabus dari judul unit materi (server ≥ 1.44.0). Kosong bila judul belum diisi (hanya "Bab n"). */
function silabusLp(d) {
  var s = (d.silabus || []).filter(function (x) { return x.judul && !/^bab\s*\d+$/i.test(x.judul.trim()); });
  if (s.length < Math.min(3, (d.silabus || []).length) || !s.length) return '';
  var grup = {}, urut = [];
  (d.silabus || []).forEach(function (x) { var p = x.pekan || 0; if (!grup[p]) { grup[p] = []; urut.push(p); } grup[p].push(x); });
  var sabtu = (d.fakta.hariAktif || []).indexOf(6) >= 0;
  return '<div class="lp-sil">' + urut.map(function (p) {
    return '<div>' + (p ? '<b>Pekan ' + p + '</b>' : '') + '<ul>' + grup[p].map(function (x) { return '<li><span>' + h(x.bab) + '</span><span>' + h(x.judul && !/^bab\s*\d+$/i.test(x.judul.trim()) ? x.judul : 'Bab ' + x.bab) + '</span></li>'; }).join('') + '</ul>' + (p && sabtu ? '<small>Sabtu: kuis latihan + tes pekanan</small>' : '') + '</div>';
  }).join('') + '</div>';
}

function layarLanding(kode) {
  $('#app').innerHTML = '<div class="memuat"><div><div class="spin"></div>Memuat…</div></div>';
  call('landing', { kode: kode || '' }).then(function (d) {
    var L = landingIsi(d), k = d.kelas, ak = d.angkatan, f = d.fakta, jam = String(f.jamRilis).replace(':', '.'), gratis = !(+k.biaya > 0);
    document.title = k.nama + ' · KHOBAR Kelas Online';
    /* Buka = ada angkatan yang masih menerima pendaftar dan kursinya belum penuh. Selain itu ajakan utamanya "ikuti kabar" (keputusan Ustadz 12 Des 2026). */
    var buka = !!(d.buka && ak && !d.tutup);
    var sos = tautanSosmed(d), sosLp = { ig: 'ig', wa: 'wa', fb: 'fb', yt: 'yt' };
    var waSal = sos.filter(function (x) { return x.id === 'wa'; })[0], sosLain = sos.filter(function (x) { return x.id !== 'wa'; });
    var mulaiPendek = ak ? ak.mulaiLabel.replace(/^\w+, /, '').replace(/(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)/, function (m) { return m.slice(0, 3); }) : '';
    var hariBelajar = (f.hariAktif || []).filter(function (x) { return x !== 6; });
    var durasi = L.durasiAudio || '6–10 menit';
    var sisaTeks = '';
    if (buka && d.kuotaJk) sisaTeks = [['L', 'ikhwan'], ['P', 'akhawat']].map(function (x) { var o = d.kuotaJk[x[0]]; return o.penuh || (o.angkatan && o.sisa === 0) ? 'kursi ' + x[1] + ' penuh' : o.angkatan && o.sisa !== null ? 'sisa ' + o.sisa + ' kursi ' + x[1] : ''; }).filter(Boolean).join(' · ');
    else if (buka && ak.kuota && ak.sisa !== null) sisaTeks = ak.sisa < ak.kuota ? 'Sisa <b>' + ak.sisa + '</b> dari ' + ak.kuota + ' kursi' : 'Kuota <b>' + ak.kuota + '</b> kursi';
    var urlD = urlDaftar(k.kode);
    var btnDaftar = function (kls) { return '<a class="lp-btn ' + (kls || 'emas') + '" href="' + urlD + '">' + ik('daftar') + 'Daftar sekarang' + (gratis ? ', gratis' : '') + '</a>'; };
    var tombolIkuti = function () {
      return (waSal ? '<a class="lp-btn emas" href="' + h(waSal.u) + '" target="_blank" rel="noopener">' + ikLp('wa') + 'Ikuti Saluran WhatsApp</a>' : '') +
        (sosLain.length ? '<div class="lp-sos3">' + sosLain.map(function (x) { return '<a href="' + h(x.u) + '" target="_blank" rel="noopener">' + ikLp(sosLp[x.id]) + h(x.t) + '</a>'; }).join('') + '</div>' : '');
    };
    var alasanTutup = d.akanBuka ? 'Pendaftaran ' + h(namaAngkatan(d.akanBuka.nama)) + ' dibuka <strong style="color:#fff">' + h(d.akanBuka.bukaLabel) + '</strong>, kelas mulai ' + h(d.akanBuka.mulaiLabel) + '.' : d.penuh ? 'Kuota ' + h(namaAngkatan(d.penuh)) + ' sudah penuh.' : d.tutup ? h(d.tutup.replace(/ Ikuti kabar.*$/, '')) : d.berjalan ? h(namaAngkatan(d.berjalan.nama)) + ' sedang berjalan.' : 'Pendaftaran angkatan berikutnya belum dibuka.';
    if (!d.akanBuka) alasanTutup += L.perkiraanBuka ? ' Angkatan berikutnya diperkirakan dibuka <strong style="color:#fff">' + h(L.perkiraanBuka) + '</strong>.' : ' Kabar pembukaan angkatan berikutnya diumumkan lebih dulu di saluran KHOBAR.';

    /* --- hero --- */
    var hero = '<section class="lp-hero"><div class="lp-w"><div class="lp-teks">' +
      '<span class="lp-chip">' + (buka ? (gratis ? 'Gratis · ' : '') + h(namaAngkatan(ak.nama)) + ' · Mulai ' + h(mulaiPendek) : 'Kelas online' + (gratis ? ' gratis' : '')) + '</span>' +
      '<h1>' + h(k.nama) + '</h1>' + (L.judulArab ? '<div class="lp-ar">' + h(L.judulArab) + '</div>' : '') + '<p class="tg">' + h(L.tagline) + '</p>' +
      '<div class="lp-fakta">' + (buka ? '<span>' + ik('jam') + h(ak.mulaiLabel) + '</span>' : '') + '<span>' + ik('buku') + f.bab + ' bab · ' + (f.pekan || 4) + ' pekan</span><span>' + ik('putar') + 'Audio ' + h(durasi) + ' per bab</span><span>' + ik('piagam') + 'Sertifikat</span></div>' +
      (buka ? '<div class="lp-aksi" id="lp-aksi-atas">' + btnDaftar() + '<div class="lp-ket">' + (sisaTeks ? sisaTeks + ' · ' : '') + 'daftar ±2 menit</div></div>' +
        (sos.length ? '<div class="lp-sos" id="ikuti"><span>Ikuti kabar KHOBAR:</span>' + sos.map(function (x) { return '<a href="' + h(x.u) + '" target="_blank" rel="noopener" aria-label="' + h(x.t) + '">' + ikLp(sosLp[x.id]) + '</a>'; }).join('') + '</div>' : '')
        : '<div class="lp-status"><b>' + ikLp('lonceng') + (d.akanBuka ? 'Pendaftaran segera dibuka' : 'Pendaftaran sedang ditutup') + '</b><p>' + alasanTutup + '</p></div>' +
        '<div class="lp-aksi" id="ikuti" style="max-width:520px"><p style="font-size:15px;line-height:1.6;font-weight:500">Jangan sampai terlewat. Ikuti kabar pembukaannya di:</p>' + tombolIkuti() + '</div>') +
      '</div><div class="lp-hero-hp">' + hpLp('beranda', 'Beranda peserta di aplikasi KHOBAR', 250) + hpLp('materi', 'Halaman materi: audio dan ringkasan', 220) + '</div></div></section>';

    /* --- sehari di kelas (gabungan "yang didapatkan" + "cara belajar") --- */
    var langkah = [
      [jam, 'Bab baru terbuka pukul ' + jam, 'Simak audio penjelasan ' + durasi + ', bisa dipercepat 1,5× atau 2×. Ringkasan berharakat lengkap dengan tabel ada di bawahnya.', 'materi', 'Materi: audio dan ringkasan'],
      ['Setelah menyimak', 'Tes harian' + (f.durasi && f.durasi.tes_harian ? ', ' + f.durasi.tes_harian + ' menit' : ''), 'Soal singkat untuk mengikat pemahaman. Ada ' + f.kesempatan.tes_harian + ' kesempatan, nilai tertinggi yang dipakai, dan nilai langsung tampil.', 'tes', 'Tes harian'],
      [(f.hariAktif || []).indexOf(6) >= 0 ? 'Sabtu' : 'Akhir pekan', 'Kuis latihan ala permainan', 'Jawab cepat dan tepat untuk mengumpulkan poin, lengkap dengan pembahasan. Boleh diulang, tidak memengaruhi nilai. Lalu tes pekanan untuk muraja\'ah sepekan.', 'kuis', 'Kuis latihan'],
      ['Setiap saat', 'Papan peringkat seangkatan', 'Lihat posisi Anda di antara teman seangkatan, ikhwan dan akhawat terpisah. Saling menyemangati sampai bab terakhir.', 'peringkat', 'Papan peringkat']
    ];
    var sehari = '<section class="lp-sehari"><div class="lp-w"><div class="lp-lab">Sehari di kelas</div><h2>Begini rasanya belajar di KHOBAR</h2><p class="lp-sub">' + h(L.ringkasan) + '</p><div class="lp-kartu4">' +
      langkah.map(function (x) { return '<div class="lp-k"><span class="jm">' + h(x[0]) + '</span><h3>' + h(x[1]) + '</h3><p>' + h(x[2]) + '</p>' + hpLp(x[3], x[4]) + '</div>'; }).join('') + '</div></div></section>';

    var pilar = '<section class="lp-bag"><div class="lp-w"><div class="lp-pilar">' + L.benefit.map(function (b) { return '<div><h3>' + h(b.judul) + '</h3>' + (b.teks ? '<p>' + h(b.teks) + '</p>' : '') + '</div>'; }).join('') + '</div>' +
      (L.untuk.length ? '<ul class="lp-untuk" aria-label="Cocok untuk">' + L.untuk.map(function (u) { return '<li>' + ik('centang') + '<span>' + h(u) + '</span></li>'; }).join('') + '</ul>' : '') + '</div></section>';

    var sil = silabusLp(d);
    var materi = '<section class="lp-bag"><div class="lp-w"><div class="lp-lab">Materi</div><h2>' + f.bab + ' bab dalam ' + (f.pekan || 4) + ' pekan</h2><p class="lp-sub">Satu bab setiap hari aktif (' + rentangHari(hariBelajar.length ? hariBelajar : f.hariAktif) + ').' +
      ((f.hariAktif || []).indexOf(6) >= 0 ? ' Sabtu untuk kuis latihan dan tes pekanan.' : '') + ' Setelah semua bab selesai, ujian akhir menutup rangkaian belajar.</p>' + sil + '</div></section>';

    var jadwal = buka ? '<section class="lp-jadwal"><div class="lp-w"><div class="lp-lab">Jadwal ' + h(namaAngkatan(ak.nama)) + '</div><h2>Kelas dimulai ' + h(ak.mulaiLabel) + '</h2><div class="lp-gw">' +
      [['Pendaftaran sampai', ak.tutupDaftar], ['Kelas dimulai', ak.mulaiLabel + ' · ' + jam + ' WIB'], ['Masa belajar sampai', ak.normalLabel], ['Masa toleransi sampai', ak.tolLabel]].map(function (x, i, a) {
        return '<div><span class="tt"><i' + (i === 1 ? ' class="on"' : '') + '></i>' + (i < a.length - 1 ? '<s></s>' : '') + '</span><span class="ii"><small>' + h(x[0]) + '</small><b>' + h(x[1]) + '</b></span></div>';
      }).join('') + '</div></div></section>' : '';

    var lulus = '<section class="lp-bag"><div class="lp-w lp-lulus"><div><div class="lp-lab">Kelulusan</div><h2>Lulus dengan nilai minimal ' + f.batasLulus + '</h2><p class="lp-sub">Kerjakan semua tes wajib, lalu unduh sertifikat dan transkrip nilai ber-QR sebagai PDF langsung dari Beranda. Siapa pun bisa mengecek keasliannya.</p>' +
      hpLp('lulus', 'Beranda saat lulus: sertifikat siap diunduh') + '</div><div><img class="lp-sert" src="' + GAMBAR_LP + 'sertifikat.webp" alt="Contoh sertifikat KHOBAR" loading="lazy" decoding="async" width="1400" height="989"></div></div></section>';

    var testi = d.testimoni.length ? '<section class="lp-bag"><div class="lp-w"><div class="lp-lab">Kata peserta</div><h2>Mereka sudah merasakannya</h2>' +
      (d.rating ? '<p class="lp-sub"><span style="color:var(--e)">★</span> ' + String(d.rating.rata).replace('.', ',') + ' dari 5 · ' + d.rating.jumlah + ' penilaian</p>' : '') + '<div class="lp-testi">' +
      d.testimoni.map(function (t) { return '<figure><div class="bt" aria-label="' + t.rating + ' dari 5">' + '★★★★★'.slice(0, t.rating) + '</div><blockquote>“' + h(t.teks) + '”</blockquote><figcaption><span>' + h(String(t.nama || '?').charAt(0)) + '</span><span><b>' + h(t.nama) + '</b>' + h([t.kota, t.angkatan].filter(Boolean).join(' · ')) + '</span></figcaption></figure>'; }).join('') + '</div></div></section>' : '';

    var guru = d.pengajar.nama ? '<section class="lp-bag"><div class="lp-w"><div class="lp-lab">Pengajar</div><div class="lp-guru"><img src="' + MARK + '" alt="Logo KHOBAR"><div><b>' + h(d.pengajar.nama) + '</b><small>' + h(d.pengajar.jabatan || 'Pengajar') + ' · KHOBAR</small>' + (L.bioPengajar ? '<p>' + h(L.bioPengajar) + '</p>' : '') + '</div></div></div></section>' : '';

    var faq = '<section class="lp-bag"><div class="lp-w lp-faq"><div class="lp-lab">Tanya-jawab</div><h2>Pertanyaan yang sering diajukan</h2><div style="margin-top:10px">' + L.faq.map(function (q) { return '<details><summary>' + h(q.t) + '</summary><p>' + h(q.j) + '</p></details>'; }).join('') + '</div></div></section>';

    var ajak = '<section class="lp-ajak" id="lp-ajak"><div class="lp-w">' + (L.judulArab ? '<div class="lp-ar">' + h(L.judulArab) + '</div>' : '') +
      (buka ? '<h2>Mulai ' + h(ak.mulaiLabel) + '</h2><p>' + (sisaTeks ? sisaTeks.replace(/<\/?b>/g, '') + '. ' : '') + h(L.ajakan) + '</p>' + btnDaftar() :
        '<h2>Ingin ikut angkatan berikutnya?</h2><p>' + (d.akanBuka ? 'Pendaftaran dibuka ' + h(d.akanBuka.bukaLabel) + '. ' : L.perkiraanBuka ? 'Perkiraan dibuka ' + h(L.perkiraanBuka) + '. ' : '') + 'Ikuti saluran KHOBAR agar tidak terlewat kabar pembukaannya.</p>' + tombolIkuti()) + '</div></section>';

    var ikuti = buka && sos.length ? '<section class="lp-bag"><div class="lp-w"><h2>Ikuti KHOBAR</h2><p class="lp-sub">Kabar angkatan baru, fawaid bahasa Arab, dan kelas berikutnya.</p><div class="lp-ikuti">' +
      sos.map(function (x) { return '<a href="' + h(x.u) + '" target="_blank" rel="noopener">' + ikLp(sosLp[x.id]) + '<span><b>' + h(x.t) + '</b><small>' + h(x.s) + '</small></span></a>'; }).join('') + '</div></div></section>' : '';

    var kaki = '<div class="lp-kaki">KHOBAR · Kelas Halaqoh Bahasa Arab' + (d.kontakWa ? '<br><a href="https://wa.me/' + h(String(d.kontakWa).replace(/\D/g, '').replace(/^0/, '62')) + '" target="_blank" rel="noopener">Ada pertanyaan? Chat admin di WhatsApp</a>' : '') +
      (d.kelasLain.length ? '<br>Kelas lain: ' + d.kelasLain.map(function (x) { return '<a href="?info=' + encodeURIComponent(x.kode) + '">' + h(x.nama) + '</a>'; }).join(' · ') : '') + '<br><a href="?kode">Cek keaslian sertifikat</a></div>';

    var beku = buka ? '<div class="lp-beku" id="lp-beku" aria-hidden="true"><div><small>Mulai ' + h(mulaiPendek) + '</small><b>' + (ak.kuota && ak.sisa !== null && !d.kuotaJk && ak.sisa < ak.kuota ? 'Sisa ' + ak.sisa + ' kursi' : labelBiaya(k.biaya)) + '</b></div>' + btnDaftar('hijau').replace(', gratis', '') + '</div>' : '';

    $('#app').innerHTML = '<div class="lp"><div class="lp-atas"><div class="lp-w"><img src="' + MARK + '" alt=""><b>KHOBAR</b>' + (sos.length ? '<a class="lp-ikl" href="#ikuti">Ikuti kabar</a>' : '') + '<a class="lp-masuk" href="' + location.pathname + '">Masuk</a></div></div>' +
      hero + sehari + pilar + materi + jadwal + lulus + testi + guru + faq + ajak + ikuti + kaki + beku + '</div>';
    window.scrollTo(0, 0);
    /* bilah melayang: hanya setelah tombol daftar di kartu pembuka terlewati, dan disembunyikan saat ajakan penutup terlihat */
    var bar = $('#lp-beku'), atasEl = $('#lp-aksi-atas'), ajakEl = $('#lp-ajak');
    if (bar && atasEl && window.IntersectionObserver) {
      var lihat = { atas: true, ajak: false };
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.target === atasEl) lihat.atas = e.isIntersecting || e.boundingClientRect.top > 0; else lihat.ajak = e.isIntersecting; });
        var t = !lihat.atas && !lihat.ajak; bar.classList.toggle('tampil', t); bar.setAttribute('aria-hidden', t ? 'false' : 'true');
      });
      io.observe(atasEl); if (ajakEl) io.observe(ajakEl);
    }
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
    lembar({ judul: 'Landing page · ' + kls.nama, lebar: true, isi: '<div class="info">' + ik('infoi') + '<span>Isi sudah terisi usulan bawaan. Ubah seperlunya lalu simpan. Jadwal angkatan, sisa kursi, silabus (dari judul unit materi), alur belajar, tangkapan layar, dan testimoni tampil otomatis dari data aplikasi. Tautan: <b>' + h(urlLanding(kls.kode)) + '</b></span></div>' +
      '<form>' + fld('Judul dalam huruf Arab (opsional)', 'judulArab', L.judulArab, { dir: 'rtl', kelas: 'ar', ph: 'mis. مَدْخَلٌ إِلَى عِلْمِ الصَّرْفِ' }) +
      fld('Kalimat pembuka (tagline)', 'tagline', L.tagline, { tipe: 'textarea' }) + fld('Ringkasan program (di bawah judul "Sehari di kelas")', 'ringkasan', L.ringkasan, { tipe: 'textarea' }) +
      fld('Durasi audio per bab', 'durasiAudio', L.durasiAudio, { ph: 'mis. 6–10 menit' }) +
      fld('Perkiraan pembukaan angkatan berikutnya (opsional)', 'perkiraanBuka', L.perkiraanBuka, { ph: 'mis. awal Februari 2027', hint: 'Tampil di landing hanya saat pendaftaran sedang ditutup. Kosongkan bila belum ada perkiraan.' }) +
      fld('Keunggulan (satu per baris: Judul | keterangan; idealnya 3)', 'benefit', barisKe(L.benefit, function (b) { return b.judul + ' | ' + (b.teks || ''); }), { tipe: 'textarea', kelas: 'mono' }) +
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
          var o = { judulArab: x.judulArab, tagline: x.tagline, ringkasan: x.ringkasan, durasiAudio: x.durasiAudio, perkiraanBuka: x.perkiraanBuka, bioPengajar: x.bioPengajar, ajakan: x.ajakan,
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
