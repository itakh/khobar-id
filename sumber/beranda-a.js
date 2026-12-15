
/* ================= Beranda peserta, desain A "kisi ikon" (dipilih Ustadz 15 Des 2026) =================
   Kanvas: https://claude.ai/artifact/3HDkgsk4ABvMn95E875ETk
   Urutan: sapaan (+ peserta online) → banner PO buku (bisa disembunyikan sampai aplikasi dibuka lagi) → pemberitahuan penting
   (hitung mundur, masa toleransi, masa percobaan, nomor WA salah, bayar) → Hari ini → ringkasan (progres + nilai, ketuk = rincian)
   → Menu kelas: ikon kecil yang membuka lembar. Titik merah = perlu dikerjakan (grup belum dikonfirmasi, testimoni belum diisi). */
IK.hati = IK.hati || '<path d="M12 19s-7-4.4-7-9.5A4 4 0 0 1 12 7a4 4 0 0 1 7 2.5C19 14.6 12 19 12 19Z"/>';
IK.toa = IK.toa || '<path d="M4 11v2a1 1 0 0 0 1 1h2l5 4V6L7 10H5a1 1 0 0 0-1 1Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>';
IK.kisi = IK.kisi || '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13.5v6M13.5 16.5h6"/>';
IK.hp = IK.hp || '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M12 8v6M9.5 11.5 12 14l2.5-2.5"/>';
var BERANDA_LAMA = VIEW.beranda;
function kepalaSapa() {
  var saya = S.boot.saya, hi = new Date(kini() + 7 * 3600e3), iso = hi.toISOString().slice(0, 10), hj = typeof tglHijri === 'function' ? tglHijri(iso) : '';
  var tgl = HARI[hi.getUTCDay()] + ', ' + hi.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return '<div class="sapa"><small>' + h(tgl) + (hj ? ' · ' + h(hj) : '') + '</small><h2>Assalamu’alaikum, ' + h(saya.nama) + '</h2></div>';
}
VIEW.beranda = function (el) {
  if (isAdmin()) return BERANDA_LAMA(el);
  if (!S.boot.pendaftaran.length) { BERANDA_LAMA(el); tempelPromoBuku(el); return; }
  pilihPendaftaran(el, function (d) {
    if (d.fase === 'bayar') {
      el.innerHTML = kepalaSapa() + pemilihKelas() + '<div class="hint" style="margin:-8px 2px 12px">' + h(d.kelas.nama) + (d.angkatan ? ' · ' + h(d.angkatan.nama) : '') + '</div>' +
        '<div class="info" style="margin-bottom:12px">' + ik('kunci2') + '<span>Materi, tes, dan tautan grup terbuka setelah pembayaran Anda <b>diverifikasi admin</b>.</span></div>' + kartuBayar(d);
      pasangPemilihKelas(el, function () { VIEW.beranda(el); });
      pasangKartuBayar(el, d, function () { VIEW.beranda(el); });
      tempelPromoBuku(el);
      return;
    }
    gambarBerandaA(el, d);
  });
};
function hariKe(d) {
  var p = d.periode; if (!p || d.fase !== 'aktif' || !p.mulaiMs) return '';
  var n = Math.max(1, Math.round((p.normalMs - p.mulaiMs) / 864e5));
  return 'Hari ke-' + Math.min(n, Math.floor((kini() - p.mulaiMs) / 864e5) + 1) + ' dari ' + n;
}
function menuKelas(d) {
  var ikut = ['menunggu', 'aktif', 'toleransi'].indexOf(d.status) >= 0, ak = d.angkatan, m = [];
  if (ak && ak.grup) m.push({ id: 'grup', t: 'Grup WA', i: 'pesan', w: 'hijau', titik: ikut && !ak.diGrup });
  m.push({ id: 'panduan', t: 'Panduan', i: 'buku', w: 'biru', href: urlPanduan() });
  if (d.lencana && d.lencana.length) m.push({ id: 'lencana', t: 'Lencana', i: 'piala', w: 'emas' });
  if (d.testimoni) m.push({ id: 'testimoni', t: 'Testimoni', i: 'bintang', w: 'ungu', titik: !d.testimoni.ada });
  if (d.status === 'lulus') m.push({ id: 'sertifikat', t: 'Sertifikat', i: 'piagam', w: 'emas' });
  if (d.infak) m.push({ id: 'infak', t: 'Dukung KHOBAR', i: 'hati', w: 'hijau' });
  m.push({ id: 'ikuti', t: 'Ikuti KHOBAR', i: 'toa', w: 'biru' });
  if (kelasBisaDiikuti().length) m.push({ id: 'kelas', t: 'Kelas lain', i: 'kisi', w: 'abu' });
  if (typeof sudahTerpasang === 'function' && !sudahTerpasang()) m.push({ id: 'pasang', t: 'Pasang aplikasi', i: 'hp', w: 'abu' });
  return '<div class="kartu menu-a"><b class="ma-judul">Menu kelas</b><div class="ma-kisi">' + m.map(function (x) {
    var isi = '<span class="ma-ikon ma-' + x.w + '">' + ik(x.i) + (x.titik ? '<i class="ma-titik" aria-label="perlu dikerjakan"></i>' : '') + '</span><span class="ma-teks">' + h(x.t) + '</span>';
    return x.href ? '<a class="ma-item" href="' + h(x.href) + '" target="_blank" rel="noopener">' + isi + '</a>' : '<button type="button" class="ma-item" data-menu="' + x.id + '">' + isi + '</button>';
  }).join('') + '</div></div>';
}
function gambarBerandaA(el, d) {
  var ikut = ['menunggu', 'aktif', 'toleransi'].indexOf(d.status) >= 0, pr = d.progres, ulang = function () { VIEW.beranda(el); };
  /* pemberitahuan: kartuWaktu tanpa garis waktu (pindah ke lembar ringkasan), kartu grup dan panduan (pindah ke Menu kelas) */
  var tmp = document.createElement('div'); tmp.innerHTML = kartuWaktu(d);
  $$('.kw-kartu, .kartu-hadir', tmp).forEach(function (x) { x.remove(); });
  $$('a', tmp).forEach(function (a) { if (/panduan/i.test(a.getAttribute('href') || '') && a.classList.contains('baris')) a.remove(); });
  var tol = d.fase === 'toleransi' && ikut && d.periode ? '<div class="peringatan" style="background:var(--oranye-muda);color:#8A4A00;margin-bottom:12px">' + ik('jam') + '<span><b>Masa toleransi, berakhir ' + h(d.periode.tolLabel) + '.</b> Selesaikan semua tes sebelum tanggal itu.</span></div>' : '';
  var hk = hariKe(d), hari = kartuHariIni(d);
  if (hk) hari = hari.replace('>Hari ini</div>', '>Hari ini · ' + hk + '</div>');
  var nilai = fNilai(ikut && d.nilaiSementara !== undefined ? d.nilaiSementara : d.nilaiAkhir);
  var ringkas = '<button type="button" class="kartu ringkas-a" id="b-ringkas"><span class="ra-kiri"><span class="ra-atas"><span>Progres materi</span><b>' + pr.materi + '/' + pr.totalMateri + ' bab</b></span>' +
    '<span class="ra-bar"><i style="width:' + (pr.totalMateri ? pr.materi / pr.totalMateri * 100 : 0) + '%"></i></span></span><span class="ra-garis"></span>' +
    '<span class="ra-nilai"><b>' + nilai + '</b><small>' + (ikut ? 'nilai' : 'nilai akhir') + '</small></span></button>';
  el.innerHTML = kepalaSapa() + pemilihKelas() +
    '<div class="sapa-ket">' + h(d.kelas.nama) + (d.angkatan ? ' · ' + h(d.angkatan.nama) : '') + (d.percobaanKe > 1 ? ' · percobaan ke-' + d.percobaanKe : '') + ' ' + chipStatus(d.status) + barOnline() + '</div>' +
    '<div class="peringatan-a">' + tmp.innerHTML + tol + kartuPercobaan(d) + kartuBayar(d) + '</div>' +
    hari + ringkas + menuKelas(d);
  pasangPemilihKelas(el, ulang);
  pasangKartuBayar(el, d, ulang);
  pasangDaftarKelas(el);
  $$('[data-ke]', el).forEach(function (b) { b.onclick = function () { buka(b.dataset.ke); }; });
  $$('[data-unit]', el).forEach(function (b) { b.onclick = function () { bukaUnit(b.dataset.unit); }; });
  $$('[data-sert]', el).forEach(function (b) { b.onclick = function () { cetakSertifikatSaya(b.dataset.sert, S.boot.saya.nama); }; });
  $('#b-ringkas', el).onclick = function () { lembarRingkas(d); };
  $$('[data-menu]', el).forEach(function (b) { b.onclick = function () { bukaMenuKelas(b.dataset.menu, d, ulang); }; });
  isiOnline(el);
  jadwalSegar(el, d);
  tempelPromoBuku(el);
}
function lembarRingkas(d) {
  var pr = d.progres;
  lembar({ judul: 'Progres belajar', tanpaFokus: true, isi: (d.periode && typeof garisWaktu === 'function' ? '<div class="kartu kw-kartu" style="margin-top:0">' + garisWaktu(d.periode) + '</div>' : '') +
      '<div class="stat-grid">' + stat('buku', 'var(--merek-muda)', 'var(--merek)', pr.materi + '/' + pr.totalMateri, 'bab selesai') +
      stat('bintang', 'var(--aksen-muda)', 'var(--aksen-tua)', fNilai(d.nilaiSementara !== undefined && ['menunggu', 'aktif', 'toleransi'].indexOf(d.status) >= 0 ? d.nilaiSementara : d.nilaiAkhir), 'nilai sementara') + '</div>' +
      '<p class="hint" style="margin-top:12px">Lulus bila semua tes wajib dikerjakan dan nilai akhir minimal ' + d.aturan.batasLulus + '.</p>',
    kaki: '<button class="btn btn-garis" data-ke-l="unit">Materi &amp; Tes</button><button class="btn btn-utama" data-ke-l="riwayat">Riwayat &amp; Nilai</button>',
    pasang: function (l) { l.$$('[data-ke-l]').forEach(function (b) { b.onclick = function () { l.tutup(true); buka(b.dataset.keL); }; }); } });
}
function bukaMenuKelas(id, d, ulang) {
  var ak = d.angkatan;
  if (id === 'testimoni') return lembarTestimoni(d.id, { selesai: ulang });
  if (id === 'infak') return lembarInfak(d);
  if (id === 'sertifikat') return cetakSertifikatSaya(d.id, S.boot.saya.nama);
  if (id === 'pasang') return pasangAplikasi();
  if (id === 'grup') return lembar({ judul: 'Grup WhatsApp', tanpaFokus: true, isi:
      (!ak.diGrup && ['menunggu', 'aktif', 'toleransi'].indexOf(d.status) >= 0 ? '<div class="info" style="margin-bottom:12px;background:#FFF4F5;color:var(--ink)"><span class="ma-titik" style="position:static;flex:none;margin-top:6px"></span><span>Anda belum konfirmasi kehadiran. Gabung ke grup ' + h(ak.nama) + ' (' + (S.boot.saya.jk === 'P' ? 'akhawat' : 'ikhwan') + '), lalu buka deskripsi grup dan ketuk <b>tautan presensi</b> di sana.</span></div>' :
        '<p class="hint" style="margin:0 0 12px">Grup ' + h(ak.nama) + ' (' + (S.boot.saya.jk === 'P' ? 'akhawat' : 'ikhwan') + '). Info penting kelas dibagikan di sana.</p>') +
      '<a class="btn btn-wa btn-blok" href="' + h(ak.grup) + '" target="_blank" rel="noopener">' + ik('pesan') + 'Buka grup WhatsApp</a>' + tautanWaGrup(d),
    pasang: function (l) { var b = l.$('#b-wa-grup'); if (b) b.onclick = function () { l.tutup(true); lembarWaGrup(d, ulang); }; } });
  if (id === 'lencana') return lembar({ judul: 'Lencana', lebar: true, tanpaFokus: true, isi: kartuLencana(d).replace('class="kartu" style="margin-top:12px"', 'class="lencana-lembar"'),
    pasang: function (l) { pasangLencana(l.el, d.lencana); } });
  if (id === 'ikuti') return lembar({ judul: 'Ikuti KHOBAR', tanpaFokus: true, isi: kartuIkutiKami().replace('class="kartu kartu-ikuti"', 'class="kartu-ikuti" style="margin:0"').replace(/<b style="display:block;font-size:15px">Ikuti KHOBAR<\/b>/, '') });
  if (id === 'kelas') return lembar({ judul: 'Kelas lain yang dibuka', lebar: true, tanpaFokus: true, isi: kartuDaftarKelas('').replace(/<div class="judul-bag">[\s\S]*?<\/div>/, ''),
    pasang: function (l) { pasangDaftarKelas(l.el); } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.sapa-ket{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:12.5px;color:var(--muted);margin:-6px 2px 14px}.sapa-ket #online-bar{margin:0}.sapa-ket .on-bar{padding:0;font-size:12.5px}' +
    '.peringatan-a:empty{display:none}.peringatan-a>*{margin-top:0!important;margin-bottom:12px!important}' +
    '.ringkas-a{display:flex;align-items:center;gap:16px;width:100%;margin-top:12px;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:14px 16px}' +
    '.ra-kiri{flex:1;min-width:0;display:flex;flex-direction:column}.ra-atas{display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted)}.ra-atas b{color:var(--ink)}' +
    '.ra-bar{display:block;height:8px;border-radius:8px;background:#E9EEEC;margin-top:8px;overflow:hidden}.ra-bar i{display:block;height:100%;background:var(--merek);border-radius:8px}' +
    '.ra-garis{width:1px;align-self:stretch;background:var(--garis,#E3E8E6)}.ra-nilai{display:flex;flex-direction:column;align-items:center;min-width:46px}.ra-nilai b{font-size:20px;line-height:1}.ra-nilai small{font-size:11px;color:var(--muted);margin-top:3px}' +
    '.menu-a{margin-top:12px;padding:16px 8px 14px}.ma-judul{display:block;font-size:13.5px;padding:0 8px 12px}.ma-kisi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));row-gap:16px}' +
    '.ma-item{display:flex;flex-direction:column;align-items:center;gap:7px;background:none;border:0;padding:0 2px;font:inherit;color:var(--ink);text-decoration:none;cursor:pointer}' +
    '.ma-ikon{position:relative;width:52px;height:52px;border-radius:16px;display:grid;place-items:center}.ma-ikon .i{width:24px;height:24px}' +
    '.ma-hijau{background:#E2EFEC;color:#095249}.ma-biru{background:#E5EEF8;color:#2E5B8C}.ma-emas{background:#F7EED6;color:#8A6A1C}.ma-ungu{background:#EFE7F4;color:#6B3F87}.ma-abu{background:#EEF1F0;color:#3E4A47}' +
    '.ma-teks{font-size:11.5px;font-weight:500;line-height:1.25;text-align:center}' +
    '.ma-titik{position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:#D9435B;border:2px solid #fff;display:block}' +
    '.lencana-lembar .grid-lencana{margin-top:6px}.lencana-lembar>div:first-child{margin-bottom:4px}';
  document.head.appendChild(st);
})();
