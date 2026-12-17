
/* ================= Materi & Tes peserta, desain B "tab pekan + tabel ringkas" (dipilih Ustadz 17 Des 2026) =================
   Kanvas: https://claude.ai/artifact/TiYTAJZFMN36ijj7hdS8vW
   Urutan: pemberitahuan penting → kartu unit berikutnya → tab pekan → tabel (satu baris per bab: materi + tes) → progres (ketuk = rincian).
   Tab awal = pekan berisi unit berikutnya; pilihan tab hanya berlaku selama halaman ini dibuka (ikut dipulihkan saat dimuat ulang). */
var IKUT_KELAS = ['menunggu', 'aktif', 'toleransi'];
function hariWib(ms) { return Math.floor((ms + 7 * 3600e3) / 864e5); }
function kunciPekan(u) { return u.tipe === 'ujian' ? 'akhir' : String(u.pekan || 1); }
/** Baris tabel satu pekan: materi dan tes harian bab yang sama digabung. */
function barisPekan(units) {
  var baris = [], perBab = {};
  units.forEach(function (u) {
    var slot = u.tipe === 'materi' ? 'materi' : 'tes', b = (u.tipe === 'materi' || u.tipe === 'tes_harian') && u.bab ? perBab[u.bab] : null;
    if (b && !b[slot]) { b[slot] = u; return; }
    b = { materi: null, tes: null }; b[slot] = u; baris.push(b);
    if ((u.tipe === 'materi' || u.tipe === 'tes_harian') && u.bab) perBab[u.bab] = b;
  });
  return baris;
}
function tanggalUnit(u) {
  if (!u.rilis) return '';
  var beda = hariWib(u.rilis) - hariWib(kini());
  return beda === 0 ? (u.terbuka || u.selesai || u.dikerjakan || kini() >= u.rilis ? 'hari ini' : 'hari ini, ' + jamKecil(u.rilis)) : beda > 0 ? tglKecil(u.rilis) : '';
}
function selMateri(u) {
  if (!u) return '';
  var a = h(judulUnit(u));
  if (u.selesai) return '<button class="mb-sel mb-ok" data-unit="' + u.id + '" aria-label="Buka lagi ' + a + '">' + ik('centang') + '</button>';
  if (u.terbuka) return '<button class="mb-sel mb-buka" data-unit="' + u.id + '" aria-label="Mulai ' + a + '">' + ik('putar') + '</button>';
  return '<button class="mb-sel mb-kunci" data-unit="' + u.id + '" aria-label="' + a + ' masih terkunci">' + ik('kunci2') + '</button>';
}
function selTes(u, lulus) {
  if (!u) return '';
  var a = h(u.nama);
  if (u.tipe === 'kuis_latihan') return u.terbuka ? '<button class="mb-sel mb-main" data-unit="' + u.id + '" aria-label="Main ' + a + '">Main</button>' : '<button class="mb-sel mb-kunci" data-unit="' + u.id + '" aria-label="' + a + ' masih terkunci">' + ik('kunci2') + '</button>';
  if (u.dikerjakan) return '<button class="mb-sel ' + (u.nilai >= lulus ? 'mb-ok' : 'mb-kurang') + '" data-unit="' + u.id + '" aria-label="Nilai ' + a + ' ' + fNilai(u.nilai) + '"><b>' + fNilai(u.nilai) + '</b>' + (u.terbuka && u.sisa > 0 && u.nilai < 100 ? '<small>sisa ' + u.sisa + '×</small>' : '') + '</button>';
  if (u.terbuka) return '<button class="mb-sel mb-buka" data-unit="' + u.id + '" aria-label="Kerjakan ' + a + '">' + ik('ujian') + '</button>';
  return '<button class="mb-sel mb-kunci" data-unit="' + u.id + '" aria-label="' + a + ' masih terkunci">' + ik('kunci2') + '</button>';
}
function barisTabel(b, d) {
  var u = b.materi || b.tes, t = b.tes, tgl = tanggalUnit(u), atas, judul;
  if (b.materi || u.tipe === 'tes_harian') {
    judul = u.judul && u.judul !== u.nama ? u.judul : u.nama;
    atas = judul === u.nama ? '' : b.materi ? u.nama : 'Tes harian';
  } else {
    judul = u.nama;
    var mnt = u.durasi ? u.durasi + ' menit' : '';
    if (tgl) atas = u.tipe === 'kuis_latihan' ? 'Opsional' : mnt; /* ringkas supaya tanggal muat satu baris */
    else atas = u.tipe === 'kuis_latihan' ? 'Opsional, boleh diulang' : [u.tipe === 'ujian' ? 'Semua bab' : 'Muraja’ah pekan ini', mnt].filter(Boolean).join(' · ');
  }
  var kini_ = (b.materi && b.materi.id === d.berikut) || (t && t.id === d.berikut), kunci = !u.terbuka && !u.selesai && !u.dikerjakan;
  return '<div class="mb-baris' + (kini_ ? ' kini' : '') + (kunci ? ' kunci' : '') + '"><div class="mb-isi"><small>' + h([atas, tgl].filter(Boolean).join(' · ')) + '</small><b>' + h(judul) + '</b></div>' +
    '<div class="mb-kol">' + selMateri(b.materi) + '</div><div class="mb-kol">' + selTes(t, d.aturan.batasLulus || 60) + '</div></div>';
}
/** Kartu unit berikutnya (selalu paling atas). */
function kartuBerikut(d) {
  if (IKUT_KELAS.indexOf(d.status) < 0) return '';
  var u = unitBerikut(d);
  if (!u) return d.semuaTes && d.nilaiAkhir < d.aturan.batasLulus ? kartuHariIni(d).replace(/<button[\s\S]*?<\/button>/, '').replace(' di menu Materi &amp; Tes', '').replace(' di menu Materi & Tes', '') : '';
  var m = u.tipe === 'materi', label = !u.terbuka ? 'Berikutnya' : u.rilis && hariWib(u.rilis) === hariWib(kini()) ? 'Hari ini' : 'Lanjutkan belajar';
  return '<section class="kartu mb-lanjut" id="unit-lanjut"><div class="mb-isi"><small>' + label + '</small><b>' + h(judulUnit(u)) + '</b><span>' +
    h(!u.terbuka ? u.pesan : m ? (u.adaAudio ? 'Audio + ringkasan' : 'Ringkasan') : 'Kesempatan ' + (u.dikerjakan + 1) + (u.maks ? ' dari ' + u.maks : '')) + '</span></div>' +
    (u.terbuka ? '<button class="btn btn-utama" data-unit="' + u.id + '">' + ik(m ? 'putar' : 'ujian') + (m ? 'Mulai' : 'Kerjakan') + '</button>' : '') + '</section>';
}
function ketPekan(k, units) {
  var bab = units.filter(function (u) { return u.tipe === 'materi'; }), wajib = units.filter(function (u) { return u.tipe !== 'kuis_latihan'; });
  var beres = function (u) { return u.tipe === 'materi' ? u.selesai : !!u.dikerjakan; };
  if (wajib.length && wajib.every(beres)) return k === 'akhir' ? 'Sudah dikerjakan' : 'Pekan ini sudah selesai';
  var awal = Math.min.apply(null, units.map(function (u) { return u.rilis || Infinity; }));
  if (isFinite(awal) && awal > kini()) return (k === 'akhir' ? 'Terbuka ' : 'Mulai ') + tglKecil(awal) + ', ' + jamKecil(awal);
  return bab.length ? bab.filter(beres).length + ' dari ' + bab.length + ' bab disimak' : '';
}
VIEW.unit = function (el) {
  if (!S.boot.pendaftaran.length) { el.innerHTML = kartuDaftarKelas(); pasangDaftarKelas(el); return; }
  pilihPendaftaran(el, function (d) { gambarUnitB(el, d); });
};
function gambarUnitB(el, d) {
  var grup = {}, urut = [];
  d.units.forEach(function (u) { if (u.pemanasan) return; var k = kunciPekan(u); if (!grup[k]) { grup[k] = []; urut.push(k); } grup[k].push(u); });
  var pr = d.progres, u = unitBerikut(d), t = S.tabUnit;
  var tab = t && t.pid === d.id && t.berikut === (d.berikut || '') && grup[t.k] ? t.k : u && grup[kunciPekan(u)] ? kunciPekan(u) : d.status === 'menunggu' ? urut[0] : urut[urut.length - 1];
  /* pemberitahuan: garis waktu pindah ke rincian progres; kartu grup ada di Menu kelas Beranda */
  var tmp = document.createElement('div'); tmp.innerHTML = kartuWaktu(d);
  $$('.kw-kartu, .kartu-hadir', tmp).forEach(function (x) { x.remove(); });
  var tol = d.fase === 'toleransi' && IKUT_KELAS.indexOf(d.status) >= 0 && d.periode ? '<div class="peringatan" style="background:var(--oranye-muda);color:#8A4A00">' + ik('jam') + '<span><b>Masa toleransi, berakhir ' + h(d.periode.tolLabel) + '.</b> Selesaikan semua tes sebelum tanggal itu.</span></div>' : '';
  el.innerHTML = '<div class="mb">' + pemilihKelas() + tmp.innerHTML + tol + kartuBerikut(d) +
    (urut.length ? '<div class="mb-tab">' + urut.map(function (k) {
      var belum = grup[k].every(function (x) { return !x.terbuka && !x.selesai && !x.dikerjakan; });
      return '<button data-pekan="' + k + '" aria-pressed="' + (k === tab) + '" class="' + (k === tab ? 'on' : belum ? 'belum' : '') + '"><small>' + (k === 'akhir' ? 'Akhir' : 'Pekan') + '</small><b>' + (k === 'akhir' ? 'Ujian' : h(k)) + '</b></button>';
    }).join('') + '</div><section class="kartu mb-tabel"><div class="mb-kepala"><span>' + h(ketPekan(tab, grup[tab])) + '</span>' + (tab === 'akhir' ? '<i></i>' : '<i>Materi</i>') + '<i>Tes</i></div>' +
      barisPekan(grup[tab]).map(function (b) { return barisTabel(b, d); }).join('') + '</section>' : kosongHtml('buku', 'Belum ada materi', '')) +
    '<button type="button" class="mb-progres" id="mb-progres"><span>' + (h(hariKe(d)) || 'Progres') + '</span><i><u style="width:' + (pr.totalMateri ? pr.materi / pr.totalMateri * 100 : 0) + '%"></u></i><span>' + pr.materi + ' dari ' + pr.totalMateri + ' bab</span></button>' +
    '<p class="hint mb-catatan">Materi terbuka setiap hari aktif pukul ' + h(String(d.aturan.jamRilis).replace(':', '.')) + ' WIB. Boleh mengejar beberapa bab sehari, asalkan berurutan.</p></div>';
  pasangPemilihKelas(el, function () { VIEW.unit(el); });
  $$('[data-unit]', el).forEach(function (b) { b.onclick = function () { bukaUnit(b.dataset.unit); }; });
  $$('[data-pekan]', el).forEach(function (b) { b.onclick = function () { S.tabUnit = { k: b.dataset.pekan, pid: d.id, berikut: d.berikut || '' }; gambarUnitB(el, S.beranda && S.beranda.id === d.id ? S.beranda : d); }; });
  $('#mb-progres', el).onclick = function () { lembarRingkas(d); };
  var on = $('.mb-tab .on', el); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - 60;
  jadwalSegar(el, d);
}
/* Membuka menu Materi dari halaman lain selalu kembali ke pekan yang sedang dikerjakan. */
buka = (function (asli) { return function (v) { if (v === 'unit') S.tabUnit = null; asli(v); }; })(buka);
(function () {
  var st = document.createElement('style');
  st.textContent = '.mb{display:flex;flex-direction:column;gap:12px;max-width:720px}.mb>*{margin-top:0!important;margin-bottom:0!important}' +
    '.mb-isi{flex:1;min-width:0;display:flex;flex-direction:column}.mb-isi small{font-size:12px;color:#5B6780;line-height:1.4}.mb-isi b{font-weight:500;font-size:14px;line-height:1.35;overflow-wrap:anywhere}' +
    '.mb-lanjut{display:flex;align-items:center;gap:12px;padding:14px 14px 14px 16px}.mb-lanjut small{color:var(--merek);font-weight:600;font-size:12.5px}.mb-lanjut b{font-size:16px;font-weight:600;line-height:1.3;margin:2px 0}.mb-lanjut span{font-size:12.5px;color:#5B6780}.mb-lanjut .btn{flex:none;height:48px;padding:0 18px 0 14px}' +
    '.mb-tab{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.mb-tab::-webkit-scrollbar{display:none}.mb-tab button{flex:1 0 58px;min-height:56px;border:0;border-radius:14px;background:#fff;color:var(--ink);font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.mb-tab small{font-size:11.5px;line-height:1.3}.mb-tab b{font-size:16px;font-weight:600;line-height:1.25}.mb-tab .belum{color:#5B6780}.mb-tab .on{background:var(--merek);color:#fff}' +
    '.mb-tabel{padding:12px 8px 8px}.mb-kepala{display:flex;align-items:center;padding:0 8px 6px;color:#5B6780;font-size:13px}.mb-kepala span{flex:1}.mb-kepala i{width:54px;text-align:center;font-style:normal;font-size:12px}' +
    '.mb-baris{display:flex;align-items:center;min-height:58px;padding:4px 8px;border-radius:14px}.mb-baris.kini{background:var(--merek-muda)}.mb-baris.kunci b{color:#5B6780}.mb-baris .mb-isi{padding-right:8px}.mb-kol{width:54px;flex:none;display:grid;place-items:center}' +
    '.mb-sel{width:48px;height:46px;border:0;border-radius:13px;background:none;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;line-height:1.15}.mb-sel svg{width:20px;height:20px}.mb-sel b{font-size:15px;font-weight:600}.mb-sel small{font-size:11px;color:#5B6780}' +
    '.mb-ok{color:#14704A}.mb-kurang{color:#A84F00}.mb-kunci{color:#5B6780}.mb-kunci svg{width:17px;height:17px}.mb-buka{background:var(--merek);color:#fff}.mb-main{color:var(--merek);font-size:13.5px;font-weight:600}' +
    '.mb-progres{display:flex;align-items:center;gap:10px;border:0;background:none;font:inherit;font-size:12.5px;color:#5B6780;padding:0 4px;min-height:44px;cursor:pointer;width:100%}.mb-progres i{flex:1;height:5px;border-radius:5px;background:#DDE5EA;overflow:hidden}.mb-progres u{display:block;height:100%;background:var(--merek)}' +
    '.mb-catatan{padding:0 4px}';
  document.head.appendChild(st);
})();
