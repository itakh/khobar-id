
/* ================= admin: angkatan & dashboard ================= */
var NAMA_TIPE = { materi: 'Materi', tes_harian: 'Tes harian', kuis_latihan: 'Kuis latihan', tes_pekanan: 'Tes pekanan', ujian: 'Ujian akhir' };
var HARI_PENDEK = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var FASE_AK = { draf: ['Belum dijadwalkan', ''], menunggu: ['Belum mulai', 'aksen'], aktif: ['Berjalan', 'merek'], toleransi: ['Masa toleransi', 'oranye'], selesai: ['Selesai', ''] };
function chipFase(f) { var x = FASE_AK[f] || [f, '']; return '<span class="chip ' + x[1] + '">' + h(x[0]) + '</span>'; }
/* pembantu bersama untuk filter kota & pengelompokan peserta */
function normKota(s) { return String(s || '').trim().replace(/\s+/g, ' '); }
function daftarKota(list) {
  var peta = {}, kosong = 0;
  list.forEach(function (x) {
    var k = normKota(x.kota);
    if (!k) { kosong++; return; }
    var id = k.toLowerCase();
    if (!peta[id]) peta[id] = { id: id, nama: k, n: 0 };
    peta[id].n++;
  });
  var arr = Object.keys(peta).map(function (k) { return peta[k]; }).sort(function (a, b) { return b.n - a.n || (a.nama < b.nama ? -1 : 1); });
  return { list: arr, kosong: kosong };
}
function opsiKotaHtml(list, terpilih) {
  var dk = daftarKota(list);
  return '<option value="">Semua kota</option>' +
    dk.list.map(function (k) { return '<option value="' + h(k.id) + '"' + (terpilih === k.id ? ' selected' : '') + '>' + h(k.nama) + ' (' + k.n + ')</option>'; }).join('') +
    (dk.kosong ? '<option value="__kosong__"' + (terpilih === '__kosong__' ? ' selected' : '') + '>Belum diisi (' + dk.kosong + ')</option>' : '');
}
function cocokKota(kota, filterKota) {
  if (!filterKota) return true;
  var k = normKota(kota).toLowerCase();
  return filterKota === '__kosong__' ? !k : k === filterKota;
}
function labelKotaTerpilih(list, filterKota) {
  if (!filterKota) return '';
  if (filterKota === '__kosong__') return 'Kota: Belum diisi';
  var dk = daftarKota(list).list.filter(function (k) { return k.id === filterKota; })[0];
  return 'Kota: ' + (dk ? dk.nama : filterKota);
}
function persenKuota(q) {
  if (!q) return null;
  if (q.dipisah && q.jk) {
    var tot = (q.jk.L.kuota || 0) + (q.jk.P.kuota || 0);
    if (!tot) return null;
    return Math.min(100, Math.round(((q.jk.L.terisi || 0) + (q.jk.P.terisi || 0)) * 100 / tot));
  }
  if (!q.kuota) return null;
  return Math.min(100, Math.round((q.terisi || 0) * 100 / q.kuota));
}

function berandaAdmin(el) {
  muatSegar(el, 'adminRingkas', {}, function (d) {
    S.adminRingkas = d;
    el.innerHTML = '<div class="sapa"><small>' + sapaan() + '</small><h2>' + h(S.boot.saya.nama) + '</h2></div>' +
      '<div class="stat-grid">' + stat('kartu', 'var(--merek-muda)', 'var(--merek)', d.akun, 'akun peserta') + stat('jam', 'var(--aksen-muda)', 'var(--aksen-tua)', d.antre, 'daftar tunggu') + '</div>' +
      '<div id="pesan-hari"></div>' +
      '<div class="judul-bag"><h2>Angkatan</h2><button class="btn btn-utama btn-kecil" id="b-ak-baru">' + ik('tambah', 'mini') + 'Angkatan baru</button></div>' +
      (d.angkatan.length ? '<div class="daftar">' + d.angkatan.map(function (a) {
        var penuh = penuhKuota(a.info), pct = persenKuota(a.info);
        var teksDaftar = a.fase === 'selesai' ? 'Angkatan ditutup' : (a.status === 'buka' ? (a.fase === 'menunggu' || a.fase === 'draf' ? 'Pendaftaran dibuka' : 'Pendaftar baru → antre') : a.status === 'tutup' ? 'Pendaftaran ditutup' : 'Draf');
        var warnaTitik = a.fase !== 'selesai' && a.status === 'buka' ? 'hijau' : (penuh ? 'oranye' : '');
        return '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b style="font-size:15px">' + h(a.nama) + '</b><div class="hint">' + h(a.kelas) + '</div></div>' + chipFase(a.fase) + '</div>' +
          '<div class="hint" style="margin-top:6px">Mulai ' + h(a.mulaiLabel) + (a.normalLabel ? ' · normal s.d. ' + h(a.normalLabel) : '') + '</div>' +
          '<div class="adm-meta"><span><b style="color:var(--ink)">' + teksKuota(a.info) + '</b>' + (penuh ? ' · <span style="color:var(--oranye);font-weight:600">' + h(labelPenuh(a.info)) + '</span>' : '') + '</span>' +
          '<span><i class="titik ' + warnaTitik + '"></i>' + h(teksDaftar) + '</span>' +
          (a.jumlah && (a.grupIkhwan || a.grupAkhawat) && a.fase !== 'selesai' ? '<span>' + a.diGrup + '/' + a.jumlah + ' hadir di grup</span>' : '') + '</div>' +
          (pct !== null ? '<div class="adm-bar-kuota' + (penuh ? ' penuh' : '') + '"><i style="width:' + pct + '%"></i></div>' : '') +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px"><button class="btn btn-utama btn-kecil" data-dash="' + a.id + '">' + ik('grafik', 'mini') + 'Dashboard</button><button class="btn btn-garis btn-kecil" data-ubah-ak="' + a.id + '">' + ik('pensil', 'mini') + 'Ubah</button>' +
          (penuh && d.antre ? '<button class="btn-teks-kecil" style="margin-left:auto" data-lihat-antre>' + d.antre + ' di daftar tunggu ›</button>' : '') + '</div></div>';
      }).join('') + '</div>' : kosongHtml('lapis', 'Belum ada angkatan', 'Buat angkatan pertama untuk membuka pendaftaran.')) +
      '<p class="hint" style="margin-top:16px"><a href="' + h(d.urlSheet) + '" target="_blank" rel="noopener">Buka Google Sheet data</a> (cadangan; semua pengaturan sudah bisa dari aplikasi).</p>';
    muatPesanHari($('#pesan-hari', el));
    $('#b-ak-baru', el).onclick = function () { formAngkatan(null, d, function () { VIEW.beranda(el); }); };
    var sa = $$('.stat-grid .stat', el)[1];
    $$('[data-lihat-antre]', el).forEach(function (b) { b.onclick = function () { lembarAntrean(function () { VIEW.beranda(el); }); }; });
    if (sa) { sa.classList.add('stat-ketuk'); sa.insertAdjacentHTML('beforeend', ik('kanan', 'mini')); sa.onclick = function () { lembarAntrean(function () { VIEW.beranda(el); }); }; }
    $$('[data-dash]', el).forEach(function (b) { b.onclick = function () { S.akId = b.dataset.dash; buka('angkatan'); }; });
    $$('[data-ubah-ak]', el).forEach(function (b) { b.onclick = function () { formAngkatan(d.angkatan.filter(function (a) { return a.id === b.dataset.ubahAk; })[0], d, function () { VIEW.beranda(el); }); }; });
  });
}
function formAngkatan(a, ringkas, selesai) {
  var baru = !a; a = a || { kelasId: (ringkas.kelas[0] || {}).id, status: 'draf' };
  lembar({ judul: baru ? 'Angkatan baru' : 'Ubah ' + a.nama, isi: '<form>' +
    fld('Kelas', 'kelasId', a.kelasId, { pilihan: ringkas.kelas.map(function (k) { return { v: k.id, t: k.nama }; }), wajib: 1 }) +
    fld('Nama angkatan', 'nama', a.nama || 'Angkatan ' + (ringkas.angkatan.filter(function (x) { return x.kelasId === a.kelasId; }).length + 1), { wajib: 1 }) +
    fld('Tanggal mulai', 'mulai', a.mulai || '', { tipe: 'date', hint: 'Sebaiknya hari Senin. Bab 1 terbuka pukul jam rilis pada tanggal ini.' }) +
    '<div class="grid2">' + fld('Akhir masa normal', 'batasNormal', a.batasNormal || '', { tipe: 'date', hint: 'Kosongkan: otomatis sesuai aturan kelas.' }) +
    fld('Akhir masa toleransi', 'batasToleransi', a.batasToleransi || '', { tipe: 'date', hint: 'Kosongkan: otomatis.' }) + '</div>' +
    pilihChip('Kuota peserta', 'jenisKuota', a.kuotaJk ? 'jk' : 'gabung', [{ v: 'gabung', t: 'Gabungan' }, { v: 'jk', t: 'Dipisah ikhwan & akhawat' }], { seg: 1 }) +
    '<div id="kuota-gabung"' + (a.kuotaJk ? ' hidden' : '') + '>' + fld('Jumlah kursi', 'kuota', a.kuota === undefined ? 50 : a.kuota, { tipe: 'number' }) + '</div>' +
    '<div id="kuota-jk"' + (a.kuotaJk ? '' : ' hidden') + '><div class="grid2">' + fld('Kursi ikhwan', 'kuotaL', a.kuotaL === undefined ? 50 : a.kuotaL, { tipe: 'number' }) + fld('Kursi akhawat', 'kuotaP', a.kuotaP === undefined ? 50 : a.kuotaP, { tipe: 'number' }) + '</div></div>' +
    '<p class="hint" style="margin:-6px 0 14px">Bila penuh, pendaftar berikutnya otomatis masuk angkatan selanjutnya yang dibuka (atau daftar tunggu sampai angkatan itu dibuat). Kuota dipisah: kursi ikhwan dan akhawat dihitung sendiri-sendiri, jadi akhawat tetap bisa masuk walau kursi ikhwan penuh. Isi 0 untuk tanpa batas.</p>' +
    fld('Tautan grup WA ikhwan', 'grupIkhwan', a.grupIkhwan || '', { ph: 'https://chat.whatsapp.com/…' }) + fld('Tautan grup WA akhawat', 'grupAkhawat', a.grupAkhawat || '', { ph: 'https://chat.whatsapp.com/…' }) +
    '<div class="grid2">' + fld('Pemanasan buka (WIB)', 'pemanasanBuka', a.pemanasanBuka || '', { tipe: 'datetime-local', hint: 'Bawaan: Sabtu 08.00 WIB sebelum mulai.' }) +
    fld('Pemanasan tutup (WIB)', 'pemanasanTutup', a.pemanasanTutup || '', { tipe: 'datetime-local', hint: 'Bawaan: Ahad 23.59 WIB.' }) + '</div>' +
    pilihChip('Pendaftaran', 'status', a.status, [{ v: 'draf', t: 'Draf' }, { v: 'buka', t: 'Dibuka' }, { v: 'tutup', t: 'Ditutup' }], { seg: 1, hint: '"Dibuka": calon peserta bisa mendaftar sampai tanggal mulai. Pendaftar sesudahnya masuk daftar tunggu angkatan berikutnya.' }) + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-simpan>Simpan</button>',
    pasang: function (l) {
      pasangPilih(l.el, function (n) {
        if (n !== 'jenisKuota') return;
        var jk = nilaiForm(l.$('form')).jenisKuota === 'jk'; l.$('#kuota-jk').hidden = !jk; l.$('#kuota-gabung').hidden = jk;
      });
      l.$('[data-simpan]').onclick = function () {
        var x = nilaiForm(l.$('form')); x.id = baru ? '' : a.id; x.kuotaJk = x.jenisKuota === 'jk';
        proses(this, function () { return call('adminAngkatanSimpan', x); }).then(function () { l.tutup(true); toast('Angkatan tersimpan', 'sukses'); STATUS_PUB = null; if (selesai) selesai(); }, function () {});
      };
    } });
}
var FILTER_PESERTA = [{ v: 'semua', t: 'Semua' }, { v: 'bayar', t: 'Menunggu verifikasi' }, { v: 'tertinggal', t: 'Tertinggal > 3 hari' }, { v: 'ujian', t: 'Tinggal ujian' }, { v: 'lulus', t: 'Lulus' }, { v: 'belum', t: 'Belum lulus / tidak selesai' }];
VIEW.angkatan = function (el) {
  if (!S.akId) return buka('beranda');
  if (!S.fa) S.fa = { jk: '', kota: '', grup: '', pengalaman: '', wa: '', urut: 'nama', buka: false };
  S.filterPeserta = S.filterPeserta || 'semua';
  muatSegar(el, 'adminAngkatan', { id: S.akId }, function (d) {
    var a = d.angkatan, fa = S.fa, cari = S.cariPeserta || '';
    var adaGrup = !!(a.grupIkhwan || a.grupAkhawat), adaBayar = d.peserta.some(function (p) { return !!p.bayar; });
    var adaLulus = d.peserta.some(function (p) { return p.status === 'lulus'; });
    var sudahMulai = a.fase !== 'menunggu' && a.fase !== 'draf';
    var nL = d.peserta.filter(function (p) { return p.jk !== 'P'; }).length;
    var nP = d.peserta.length - nL;
    var nGrup = d.peserta.filter(function (p) { return p.grupPada; }).length;
    var nLulus = d.peserta.filter(function (p) { return p.status === 'lulus'; }).length;
    var nPerhatian = d.peserta.filter(function (p) { return p.tertinggal > 3 || p.bayar === 'menunggu' || p.waTidakAktif; }).length;
    var nSaran = d.peserta.filter(function (p) { return p.saran; }).length;

    /* daftar pengalaman belajar unik */
    var petaPeng = {};
    d.peserta.forEach(function (p) { var x = normKota(p.pengalaman); if (x) petaPeng[x] = (petaPeng[x] || 0) + 1; });
    var listPeng = Object.keys(petaPeng).sort(function (x, y) { return petaPeng[y] - petaPeng[x] || (x < y ? -1 : 1); });

    var cocokLanjut = function (p) {
      if (fa.jk === 'L' && p.jk === 'P') return false;
      if (fa.jk === 'P' && p.jk !== 'P') return false;
      if (!cocokKota(p.kota, fa.kota)) return false;
      if (fa.grup === 'ya' && !p.grupPada) return false;
      if (fa.grup === 'belum' && p.grupPada) return false;
      if (fa.pengalaman && normKota(p.pengalaman) !== fa.pengalaman) return false;
      if (fa.wa === 'tidak_aktif' && !p.waTidakAktif) return false;
      return !cari || (p.nama + ' ' + p.wa + ' ' + p.kota).toLowerCase().indexOf(cari.toLowerCase()) >= 0;
    };
    var cocokStatus = function (p, f) {
      if (f === 'tertinggal') return p.tertinggal > 3;
      if (f === 'bayar') return p.bayar === 'menunggu';
      if (f === 'ujian') return !!p.tinggalUjian;
      if (f === 'lulus') return p.status === 'lulus';
      if (f === 'belum') return ['tidak_lulus', 'tidak_selesai'].indexOf(p.status) >= 0;
      return true;
    };
    var cocok = function (p) { return cocokStatus(p, S.filterPeserta) && cocokLanjut(p); };
    var hitung = function (f) { return d.peserta.filter(function (p) { return cocokStatus(p, f) && cocokLanjut(p); }).length; };

    /* filter chip status: sembunyikan yang tidak relevan agar tidak memenuhi layar */
    var filterTampil = FILTER_PESERTA.filter(function (f) {
      if (f.v === 'semua') return true;
      if (f.v === 'bayar') return adaBayar || S.filterPeserta === 'bayar';
      return sudahMulai || hitung(f.v) > 0 || S.filterPeserta === f.v;
    });

    var list = d.peserta.filter(cocok).slice();
    if (fa.urut === 'terbaru') list.sort(function (x, y) { return (y.tanggalDaftar || 0) - (x.tanggalDaftar || 0); });
    else if (fa.urut === 'nilai_tinggi') list.sort(function (x, y) { return (y.nilaiAkhir || 0) - (x.nilaiAkhir || 0) || (x.nama < y.nama ? -1 : 1); });
    else if (fa.urut === 'nilai_rendah') list.sort(function (x, y) { return (x.nilaiAkhir || 0) - (y.nilaiAkhir || 0) || (x.nama < y.nama ? -1 : 1); });
    else if (fa.urut === 'tertinggal') list.sort(function (x, y) { return (y.tertinggal || 0) - (x.tertinggal || 0) || (x.nama < y.nama ? -1 : 1); });
    else list.sort(function (x, y) { return x.nama.toLowerCase() < y.nama.toLowerCase() ? -1 : 1; });

    /* hitung filter lanjutan aktif untuk badge & chip */
    var aktif = [];
    if (fa.jk) aktif.push({ k: 'jk', t: fa.jk === 'P' ? 'Akhawat' : 'Ikhwan' });
    if (fa.kota) aktif.push({ k: 'kota', t: labelKotaTerpilih(d.peserta, fa.kota) });
    if (fa.grup) aktif.push({ k: 'grup', t: fa.grup === 'ya' ? 'Sudah di grup' : 'Belum di grup' });
    if (fa.pengalaman) aktif.push({ k: 'pengalaman', t: fa.pengalaman });
    if (fa.wa) aktif.push({ k: 'wa', t: 'WA tidak aktif' });
    if (fa.urut && fa.urut !== 'nama') {
      var lblU = { terbaru: 'Terbaru daftar', nilai_tinggi: 'Nilai tertinggi', nilai_rendah: 'Nilai terendah', tertinggal: 'Paling tertinggal' }[fa.urut];
      if (lblU) aktif.push({ k: 'urut', t: 'Urut: ' + lblU });
    }
    var terfilter = S.filterPeserta !== 'semua' || aktif.length > 0 || !!cari;

    el.innerHTML = '<button class="btn btn-teks btn-kecil" id="b-kembali-ak" style="margin-bottom:6px">' + ik('kiri', 'mini') + 'Semua angkatan</button>' +
      '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b style="font-size:16px">' + h(a.nama) + '</b><div class="hint">' + h(a.kelas) + '</div></div>' + chipFase(a.fase) + '</div>' +
      '<div class="hint" style="margin-top:6px">Mulai ' + h(a.mulaiLabel) + (a.normalLabel ? ' · normal s.d. ' + h(a.normalLabel) + ' · toleransi s.d. ' + h(a.tolLabel) : '') + '</div></div>' +
      '<div class="adm-ringkas">' +
        '<div class="adm-r-item"><b>' + d.peserta.length + '</b><small>' + nL + ' ikhwan · ' + nP + ' akhawat</small></div>' +
        (adaGrup ? '<button class="adm-r-item ketuk" id="r-hadir"><b>' + nGrup + '/' + d.peserta.length + '</b><small>hadir di grup (' + (d.peserta.length ? Math.round(nGrup * 100 / d.peserta.length) : 0) + '%)</small></button>' :
          '<div class="adm-r-item"><b>' + (sudahMulai ? d.peserta.filter(function (p) { return p.babSelesai > 0; }).length : 0) + '</b><small>sudah mulai belajar</small></div>') +
        '<div class="adm-r-item"><b>' + (sudahMulai ? nLulus : '—') + '</b><small>' + (sudahMulai ? 'peserta lulus' : 'belum dimulai') + '</small></div>' +
        '<button class="adm-r-item ketuk' + (nPerhatian ? ' awas' : '') + '" id="r-perhatian"><b>' + nPerhatian + '</b><small>perlu perhatian</small></button>' +
      '</div>' +
      (a.fase === 'menunggu' || a.fase === 'draf' ? kartuPemanasanAdmin(a, d) : '') +
      '<div class="adm-pil-aksi">' +
        (adaGrup ? '<button id="b-hadir">' + ik('centang', 'mini') + 'Presensi grup <span class="angka">' + nGrup + '/' + d.peserta.length + '</span></button>' : '') +
        '<button id="b-pengingat">' + ik('pesan', 'mini') + 'Pengingat WA' + (nSaran ? ' <span class="angka">' + nSaran + '</span>' : '') + '</button>' +
        '<button id="b-peringkat">' + ik('piala', 'mini') + 'Peringkat</button>' +
        (a.fase === 'menunggu' || a.fase === 'draf' ? '' : '<button id="b-lap-pm">' + ik('grafik', 'mini') + 'Pemanasan</button>') +
        '<button id="b-lainnya">' + ik('lain', 'mini') + 'Lainnya</button>' +
      '</div>' +
      (filterTampil.length > 1 ? '<div class="filter" style="margin-bottom:10px">' + filterTampil.map(function (f) { return '<button data-fp="' + f.v + '" class="' + (S.filterPeserta === f.v ? 'on' : '') + '">' + h(f.t) + ' (' + hitung(f.v) + ')</button>'; }).join('') + '</div>' : '') +
      '<div class="adm-baris-cari"><input class="input" id="cari-peserta" placeholder="Cari nama, WA, atau kota" value="' + h(cari) + '">' +
        '<button class="btn btn-garis btn-kecil adm-btn-filter' + (fa.buka || aktif.length ? ' on' : '') + '" id="b-filter-ak">' + ik('tabel', 'mini') + 'Filter' + (aktif.length ? '<span class="adm-hitung">' + aktif.length + '</span>' : '') + '</button></div>' +
      (fa.buka ? '<div class="adm-panel-filter"><div class="grid2">' +
        '<div class="fld"><label>Gender</label><select class="input" id="fa-jk"><option value="">Semua (' + d.peserta.length + ')</option><option value="L"' + (fa.jk === 'L' ? ' selected' : '') + '>Ikhwan (' + nL + ')</option><option value="P"' + (fa.jk === 'P' ? ' selected' : '') + '>Akhawat (' + nP + ')</option></select></div>' +
        '<div class="fld"><label>Kota</label><select class="input" id="fa-kota">' + opsiKotaHtml(d.peserta, fa.kota) + '</select></div>' +
        (adaGrup ? '<div class="fld"><label>Presensi grup</label><select class="input" id="fa-grup"><option value="">Semua</option><option value="ya"' + (fa.grup === 'ya' ? ' selected' : '') + '>Sudah di grup (' + nGrup + ')</option><option value="belum"' + (fa.grup === 'belum' ? ' selected' : '') + '>Belum di grup (' + (d.peserta.length - nGrup) + ')</option></select></div>' : '') +
        (listPeng.length ? '<div class="fld"><label>Pengalaman belajar</label><select class="input" id="fa-peng"><option value="">Semua</option>' + listPeng.map(function (x) { return '<option value="' + h(x) + '"' + (fa.pengalaman === x ? ' selected' : '') + '>' + h(x) + ' (' + petaPeng[x] + ')</option>'; }).join('') + '</select></div>' : '') +
        '<div class="fld"><label>Nomor WhatsApp</label><select class="input" id="fa-wa"><option value="">Semua</option><option value="tidak_aktif"' + (fa.wa === 'tidak_aktif' ? ' selected' : '') + '>WA tidak aktif (' + d.peserta.filter(function (p) { return p.waTidakAktif; }).length + ')</option></select></div>' +
        '<div class="fld"><label>Urutkan</label><select class="input" id="fa-urut"><option value="nama"' + (fa.urut === 'nama' ? ' selected' : '') + '>Nama (A–Z)</option><option value="terbaru"' + (fa.urut === 'terbaru' ? ' selected' : '') + '>Terbaru daftar</option><option value="nilai_tinggi"' + (fa.urut === 'nilai_tinggi' ? ' selected' : '') + '>Nilai tertinggi</option><option value="nilai_rendah"' + (fa.urut === 'nilai_rendah' ? ' selected' : '') + '>Nilai terendah</option><option value="tertinggal"' + (fa.urut === 'tertinggal' ? ' selected' : '') + '>Paling tertinggal</option></select></div>' +
        '</div><div class="adm-panel-kaki"><span class="hint">Menampilkan ' + list.length + ' dari ' + d.peserta.length + ' peserta</span>' + (terfilter ? '<button class="btn btn-teks btn-kecil" id="fa-reset">Reset filter</button>' : '') + '</div></div>' : '') +
      (aktif.length ? '<div class="adm-chip-aktif">' + aktif.map(function (c) { return '<button class="chip" data-hapus-fa="' + c.k + '">' + h(c.t) + ik('x', 'mini') + '</button>'; }).join('') + '<button class="btn-teks-kecil" id="fa-reset-chip" style="color:var(--muted)">Reset</button></div>' : '') +
      '<div class="judul-bag" style="margin-top:6px"><h2>' + (terfilter ? list.length + ' dari ' + d.peserta.length + ' peserta' : d.peserta.length + ' peserta') + '</h2>' + (list.length ? '<button class="btn btn-teks btn-kecil" id="b-csv">' + ik('unduh', 'mini') + (terfilter ? 'Unduh hasil filter' : 'Unduh CSV') + '</button>' : '') + '</div>' +
      (list.length ? daftarRingkasPeserta(list) + '<div class="gulir-x adm-tabel-p"><table class="tabel-mini"><thead><tr><th>Nama</th><th>Bab</th><th>Tes</th><th>Nilai</th><th>Status</th></tr></thead><tbody>' + list.map(function (p) {
        return '<tr data-p="' + p.pid + '" style="cursor:pointer"><td style="min-width:120px;max-width:150px;white-space:normal"><b>' + h(p.nama) + '</b><br><span class="hint">' + (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') + (p.waTidakAktif ? ' · <span style="color:var(--merah)">WA nonaktif</span>' : '') + '</span></td>' +
          '<td>' + p.babSelesai + '/' + p.totalBab + (p.tertinggal ? '<br><span style="color:var(--' + (p.tertinggal > 3 ? 'merah' : 'oranye') + ');font-size:12px">tertinggal ' + p.tertinggal + '</span>' : '') + '</td>' +
          '<td>' + p.tesSelesai + '/' + p.totalTes + '</td><td>' + fNilai(p.nilaiAkhir) + '</td><td>' + (p.bayar && p.bayar !== 'terverifikasi' ? chipBayar(p.bayar) : chipStatus(p.status)) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="hint" style="margin-top:8px">"Tertinggal" = jumlah bab yang sudah terbuka tetapi belum disimak (satu bab per hari aktif). Ketuk baris untuk tindakan.</p>' :
        kosongHtml('kartu', d.peserta.length ? 'Tidak ada yang cocok' : 'Belum ada peserta', d.peserta.length ? 'Ubah filter atau kata pencarian.' : 'Peserta yang mendaftar akan tampil di sini.'));

    var ulang = function () { VIEW.angkatan(el); };
    var resetSemua = function () { S.filterPeserta = 'semua'; S.cariPeserta = ''; S.fa = { jk: '', kota: '', grup: '', pengalaman: '', wa: '', urut: 'nama', buka: S.fa.buka }; ulang(); };
    $('#b-kembali-ak', el).onclick = function () { buka('beranda'); };
    if ($('#b-lap-pm', el)) $('#b-lap-pm', el).onclick = function () { lembarPemanasanAdmin(a, d, ulang); };
    if ($('#b-jdw-pm', el)) $('#b-jdw-pm', el).onclick = function () { lembarJadwalPemanasan(a, ulang); };
    $$('[data-fp]', el).forEach(function (b) { b.onclick = function () { S.filterPeserta = b.dataset.fp; ulang(); }; });
    $('#b-filter-ak', el).onclick = function () { fa.buka = !fa.buka; ulang(); };
    if ($('#fa-jk', el)) $('#fa-jk', el).onchange = function () { fa.jk = this.value; ulang(); };
    if ($('#fa-kota', el)) $('#fa-kota', el).onchange = function () { fa.kota = this.value; ulang(); };
    if ($('#fa-grup', el)) $('#fa-grup', el).onchange = function () { fa.grup = this.value; ulang(); };
    if ($('#fa-peng', el)) $('#fa-peng', el).onchange = function () { fa.pengalaman = this.value; ulang(); };
    if ($('#fa-wa', el)) $('#fa-wa', el).onchange = function () { fa.wa = this.value; ulang(); };
    if ($('#fa-urut', el)) $('#fa-urut', el).onchange = function () { fa.urut = this.value; ulang(); };
    if ($('#fa-reset', el)) $('#fa-reset', el).onclick = resetSemua;
    if ($('#fa-reset-chip', el)) $('#fa-reset-chip', el).onclick = resetSemua;
    $$('[data-hapus-fa]', el).forEach(function (b) {
      b.onclick = function () { var k = b.dataset.hapusFa; fa[k] = k === 'urut' ? 'nama' : ''; ulang(); };
    });
    if ($('#r-hadir', el)) $('#r-hadir', el).onclick = function () { fa.grup = fa.grup === 'belum' ? '' : 'belum'; ulang(); };
    if ($('#r-perhatian', el)) $('#r-perhatian', el).onclick = function () {
      if (adaBayar && d.peserta.some(function (p) { return p.bayar === 'menunggu'; })) S.filterPeserta = 'bayar';
      else if (d.peserta.some(function (p) { return p.tertinggal > 3; })) S.filterPeserta = 'tertinggal';
      else if (d.peserta.some(function (p) { return p.waTidakAktif; })) fa.wa = 'tidak_aktif';
      else return toast('Semua peserta aman, belum ada yang perlu perhatian.', 'sukses');
      ulang();
    };
    var ci = $('#cari-peserta', el), tmr;
    ci.oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { S.cariPeserta = ci.value; ulang(); setTimeout(function () { var c = $('#cari-peserta', el); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 0); }, 350); };
    if ($('#b-csv', el)) $('#b-csv', el).onclick = function () { unduhRekap(a, list, terfilter); };
    a.kelasKode = (S.adminRingkas && (S.adminRingkas.kelas.filter(function (k) { return k.id === a.kelasId; })[0] || {}).kode) || a.kelasId;
    if ($('#b-hadir', el)) $('#b-hadir', el).onclick = function () { lembarHadir(a, d, function () { delete S.cache; hapusLokal(); ulang(); }); };
    if ($('#b-pengingat', el)) $('#b-pengingat', el).onclick = function () { lembarPengingat(a, d, ulang); };
    $('#b-peringkat', el).onclick = function () { lembarPeringkatAdmin(a, d, function () { hapusLokal(); ulang(); }); };
    $('#b-lainnya', el).onclick = function () {
      var opsi = S.adminRingkas ? [{ id: 'ubah', t: 'Ubah angkatan', sub: 'Nama, tanggal mulai, kuota, tautan grup' }] : [];
      if (adaLulus) opsi.push({ id: 'sert', t: 'Sertifikat angkatan', sub: 'Cetak sertifikat peserta yang lulus' });
      if (d.peserta.length) opsi.push({ id: 'csv', t: terfilter ? 'Unduh rekap sesuai filter (' + list.length + ')' : 'Unduh rekap semua peserta (' + d.peserta.length + ')', sub: 'Format CSV untuk Excel / Google Sheet' });
      pilihanBawah('Tindakan angkatan', opsi, '', function (id) {
        if (id === 'ubah') formAngkatan(S.adminRingkas.angkatan.filter(function (x) { return x.id === a.id; })[0] || a, S.adminRingkas, ulang);
        else if (id === 'sert') lembarPilihCetak(function () { return call('adminSertifikatAngkatan', { id: a.id }); }, 'Sertifikat ' + a.kelas + ' ' + a.nama);
        else if (id === 'csv') unduhRekap(a, list, terfilter);
      });
    };
    $$('[data-p]', el).forEach(function (tr) { tr.onclick = function () { lembarPeserta(tr.dataset.p, d, function () { delete S.cache; hapusLokal(); ulang(); }); }; });
  });
};
function unduhRekap(a, list, terfilter) {
  var kol = [['Nama', 'nama'], ['Nama sertifikat', 'namaSertifikat'], ['L/P', 'jk'], ['WA', function (p) { return fWa(p.wa); }], ['Kota', 'kota'], ['Pengalaman', 'pengalaman'], ['Percobaan ke', 'percobaanKe'],
    ['Bab selesai', 'babSelesai'], ['Bab terakhir', 'babTerakhir'], ['Tertinggal (bab)', 'tertinggal'], ['Tes wajib selesai', 'tesSelesai'], ['Nilai tes harian', function (p) { return p.rinci.tes_harian; }],
    ['Nilai tes pekanan', function (p) { return p.rinci.tes_pekanan; }], ['Nilai ujian', function (p) { return p.rinci.ujian; }], ['Nilai akhir', 'nilaiAkhir'], ['Status', function (p) { return (LABEL_STATUS[p.status] || [p.status])[0]; }],
    ['Perpanjangan sampai', 'batasKhusus']];
  var sel = function (v) { v = v === undefined || v === null ? '' : String(v).replace('.', v === +v ? ',' : '.'); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var csv = '﻿' + [kol.map(function (k) { return k[0]; }).join(';')].concat(list.map(function (p) { return kol.map(function (k) { return sel(typeof k[1] === 'function' ? k[1](p) : p[k[1]]); }).join(';'); })).join('\n');
  var x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  x.download = 'Rekap ' + a.kelas + ' ' + a.nama + (terfilter ? ' (terfilter)' : '') + '.csv'; document.body.appendChild(x); x.click(); x.remove();
  toast('Rekap diunduh (' + list.length + ' peserta)', 'sukses');
}
function waLink(wa, teks) { return 'https://wa.me/' + String(wa).replace(/\D/g, '') + (teks ? '?text=' + encodeURIComponent(teks) : ''); }
function lembarPeserta(pid, dash, segarkan) {
  call('adminPeserta', { pid: pid }).then(function (d) {
    var p = d.baris, berubah = false;
    var tesList = d.units.filter(function (u) { return u.tipe !== 'materi'; });
    lembar({ judul: p.nama, lebar: true, tanpaFokus: true,
      isi: (p.bayar ? '<div class="kartu" style="box-shadow:none;border:1.5px solid var(--garis);margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>Pembayaran</b>' + chipBayar(p.bayar) + '</div>' +
        (p.bayarCatatan ? '<p class="hint" style="margin-top:6px">Catatan: ' + h(p.bayarCatatan) + '</p>' : '') + (p.bayar === 'belum' ? '<p class="hint" style="margin-top:6px">Peserta belum mengirim bukti transfer.</p>' : '<div id="bukti-box" style="margin-top:10px"><div class="spin"></div></div>') +
        (p.bayar === 'menunggu' || p.bayar === 'ditolak' ? '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-utama btn-kecil" data-bayar="terima">' + ik('centang', 'mini') + 'Verifikasi</button><button class="btn btn-garis btn-kecil" data-bayar="tolak" style="color:var(--merah)">' + ik('x', 'mini') + 'Tolak</button></div>' : '') + '</div>' : '') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' + chipStatus(p.status) + '<span class="hint">percobaan ke-' + p.percobaanKe + ' · nilai akhir ' + fNilai(p.nilaiAkhir) + '</span></div>' +
        [['Nama sertifikat', p.namaSertifikat], ['WhatsApp', fWa(p.wa)], ['Kota', p.kota], ['Pengalaman', p.pengalaman], ['Bab', p.babSelesai + ' dari ' + p.totalBab + (p.tertinggal ? ' (tertinggal ' + p.tertinggal + ')' : '')],
          ['Tes wajib', p.tesSelesai + ' dari ' + p.totalTes], ['Batas waktu', d.periode ? 'toleransi sampai ' + d.periode.tol + (p.batasKhusus ? ' (diperpanjang)' : '') : '-']].map(function (r) { return '<div class="detail-row"><span>' + r[0] + '</span><b>' + h(r[1] || '-') + '</b></div>'; }).join('') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px">' + (p.status === 'lulus' ? '<button class="btn btn-aksen btn-kecil" data-aksi="sert">' + ik('piagam', 'mini') + 'Sertifikat</button>' : '') + '<button class="btn btn-wa btn-kecil" data-aksi="wa">' + ik('pesan', 'mini') + 'Kirim WA' + (p.saran ? ' (pengingat)' : '') + '</button>' +
        '<button class="btn btn-garis btn-kecil" data-aksi="pindah">' + ik('lapis', 'mini') + 'Pindahkan</button><button class="btn btn-garis btn-kecil" data-aksi="perpanjang">' + ik('jam', 'mini') + 'Perpanjang</button>' +
        tombolKontakAdmin(p) + '<button class="btn btn-garis btn-kecil" data-aksi="pw">' + ik('kunci2', 'mini') + 'Atur ulang password</button><button class="btn btn-garis btn-kecil" data-aksi="batal" style="color:var(--merah)">' + ik('x', 'mini') + 'Batalkan</button></div>' +
        '<div class="sub-judul">Tes</div><div class="gulir-x"><table class="tabel-mini"><thead><tr><th>Tes</th><th>Percobaan</th><th>Tertinggi</th><th></th></tr></thead><tbody>' + tesList.map(function (u) {
          return '<tr><td>' + h(u.nama) + '</td><td>' + (u.percobaan.length ? u.percobaan.map(function (c) { return fNilai(c.nilai); }).join(' · ') : '<span class="hint">belum</span>') + '</td><td>' + (u.nilai === null ? '-' : '<b>' + fNilai(u.nilai) + '</b>') + '</td>' +
            '<td>' + (u.percobaan.length ? '<button class="btn btn-teks btn-kecil" data-reset="' + u.id + '">Reset terakhir</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="hint" style="margin-top:6px">"Reset terakhir" menghapus satu percobaan paling akhir, sehingga peserta mendapat kembali satu kesempatan.</p>',
      kaki: '<button class="btn btn-utama" data-batal>Tutup</button>',
      saatTutup: function () { if (berubah && segarkan) segarkan(); },
      pasang: function (l) {
        var ulang = function (pesan) { berubah = true; l.tutup(true); toast(pesan, 'sukses'); lembarPeserta(pid, dash, segarkan); };
        l.$$('[data-reset]').forEach(function (b) {
          b.onclick = function () {
            var u = tesList.filter(function (x) { return x.id === b.dataset.reset; })[0];
            konfirmasi({ judul: 'Reset ' + h(u.nama) + '?', pesan: 'Percobaan terakhir (nilai ' + fNilai(u.percobaan[u.percobaan.length - 1].nilai) + ') dihapus. Peserta mendapat satu kesempatan lagi.', ya: 'Reset', bahaya: true }).then(function (y) {
              if (y) call('adminResetTes', { pid: pid, unitId: u.id }).then(function () { ulang('Percobaan dihapus'); }, function (e) { toast(e.message, 'galat'); });
            });
          };
        });
        if (l.$('#bukti-box')) call('adminBukti', { pid: pid }).then(function (r) { var bx = l.$('#bukti-box'); if (bx) bx.innerHTML = r.data ? '<a href="#" id="bukti-besar"><img src="' + r.data + '" alt="Bukti transfer" style="max-width:100%;max-height:320px;border-radius:10px;border:1px solid var(--garis)"></a>' : '<span class="hint">Bukti tidak ditemukan.</span>';
          var bb = l.$('#bukti-besar'); if (bb) bb.onclick = function (e) { e.preventDefault(); var w = window.open(''); if (w) w.document.write('<img src="' + r.data + '" style="max-width:100%">'); }; }, function () {});
        l.$$('[data-bayar]').forEach(function (b) {
          b.onclick = function () {
            if (b.dataset.bayar === 'terima') return konfirmasi({ judul: 'Verifikasi pembayaran?', pesan: 'Pastikan dana sudah masuk ke rekening. Setelah diverifikasi, materi terbuka untuk ' + h(p.nama) + '.', ya: 'Verifikasi' }).then(function (y) {
              if (y) call('adminBayar', { pid: pid, terima: true }).then(function () { ulang('Pembayaran terverifikasi'); }, function (e) { toast(e.message, 'galat'); });
            });
            lembar({ judul: 'Tolak bukti transfer', isi: '<form>' + fld('Alasan (dibaca peserta)', 'catatan', '', { wajib: 1, ph: 'mis. nominal kurang, gambar tidak terbaca' }) + '</form>', kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-hapus" data-ok>Tolak</button>',
              pasang: function (l2) { l2.$('[data-ok]').onclick = function () { var x = nilaiForm(l2.$('form')); proses(this, function () { return call('adminBayar', { pid: pid, terima: false, catatan: x.catatan }); }).then(function () { l2.tutup(true); ulang('Bukti ditolak, peserta diminta mengirim ulang'); }, function () {}); }; } });
          };
        });
        l.$('[data-aksi=wa]').onclick = function () { var ak = Object.assign({}, dash.angkatan); ak.kelasKode = (S.adminRingkas && (S.adminRingkas.kelas.filter(function (k) { return k.id === ak.kelasId; })[0] || {}).kode) || ak.kelasId; lembarIngatkan(p, ak, dash.template, p.saran); };
        pasangTandaWa(l, p.akunId, p, function () { ulang(p.waTidakAktif ? 'Ditandai WA tidak aktif. Peserta melihat peringatan di Beranda aplikasinya.' : 'Tanda dilepas'); });
        if (l.$('[data-aksi=sert]')) l.$('[data-aksi=sert]').onclick = function () { cetakSertifikatSaya(pid, p.nama); };
        l.$('[data-aksi=pindah]').onclick = function () {
          if (!dash.angkatanLain.length) return toast('Belum ada angkatan lain di kelas ini. Buat dulu angkatan baru.', 'galat');
          lembar({ judul: 'Pindahkan ' + p.nama, isi: '<form>' + fld('Ke angkatan', 'angkatanId', dash.angkatanLain[0].id, { pilihan: dash.angkatanLain.map(function (a) { return { v: a.id, t: a.nama + (a.mulai ? ' · mulai ' + fTgl(a.mulai) : '') }; }) }) +
            '<p class="hint">Pendaftaran di angkatan ini ditandai "dipindah". Di angkatan tujuan peserta mulai lagi dari Bab 1 (progres tidak ikut pindah), tanpa menambah hitungan percobaan.</p></form>',
            kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Pindahkan</button>',
            pasang: function (l2) { l2.$('[data-ok]').onclick = function () { var x = nilaiForm(l2.$('form')); proses(this, function () { return call('adminPindah', { pid: pid, angkatanId: x.angkatanId }); }).then(function () { l2.tutup(true); berubah = true; l.tutup(true); toast('Peserta dipindahkan', 'sukses'); }, function () {}); }; } });
        };
        l.$('[data-aksi=perpanjang]').onclick = function () {
          lembar({ judul: 'Perpanjang batas waktu', isi: '<form>' + fld('Boleh mengerjakan sampai', 'tanggal', p.batasKhusus || '', { tipe: 'date', hint: 'Hanya berlaku untuk peserta ini, dan hanya bila tanggalnya sesudah akhir masa toleransi angkatan' + (d.periode ? ' (' + h(d.periode.tol) + ')' : '') + '. Kosongkan untuk menghapus perpanjangan.' }) + '</form>',
            kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
            pasang: function (l2) { l2.$('[data-ok]').onclick = function () { var x = nilaiForm(l2.$('form')); proses(this, function () { return call('adminPerpanjang', { pid: pid, tanggal: x.tanggal }); }).then(function () { l2.tutup(true); ulang('Batas waktu tersimpan'); }, function () {}); }; } });
        };
        l.$('[data-aksi=pw]').onclick = function () { aturUlangPassword(p.akunId, p.nama); };
        l.$('[data-aksi=batal]').onclick = function () {
          konfirmasi({ judul: 'Batalkan pendaftaran?', pesan: h(p.nama) + ' dikeluarkan dari angkatan ini. Akun dan riwayatnya tetap ada, dan ia bisa mendaftar lagi nanti.', ya: 'Batalkan', bahaya: true }).then(function (y) {
            if (y) call('adminBatal', { pid: pid }).then(function () { berubah = true; l.tutup(true); toast('Pendaftaran dibatalkan', 'sukses'); }, function (e) { toast(e.message, 'galat'); });
          });
        };
      } });
  }, function (e) { toast(e.message, 'galat'); });
}

/* ================= admin: kelas, unit, soal ================= */
VIEW.kelas = function (el) {
  muatSegar(el, 'adminKelas', {}, function (list) {
    S.adminKelas = list;
    var k = list.filter(function (x) { return x.id === S.kelasId; })[0] || list[0];
    if (!k) { el.innerHTML = kosongHtml('buku', 'Belum ada kelas', '') + '<button class="btn btn-utama" id="b-kelas-baru">' + ik('tambah') + 'Kelas baru</button>'; $('#b-kelas-baru', el).onclick = function () { formKelas(null, function () { VIEW.kelas(el); }); }; return; }
    S.kelasId = k.id;
    var at = k.aturan, grup = {}, urut = [];
    k.units.forEach(function (u) { var g = u.pemanasan ? 'pemanasan' : u.tipe === 'ujian' ? 'akhir' : u.pekan || '-'; if (!grup[g]) { grup[g] = []; urut.push(g); } grup[g].push(u); });
    var kurang = k.units.filter(function (u) { return (u.tipe === 'materi' && !u.konten && !u.audio) || (u.tipe !== 'materi' && !u.soal); });
    el.innerHTML = (list.length > 1 ? tombolPilihKelas(k.nama, list.length) : '') +
      '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b style="font-size:16px">' + h(k.nama) + '</b><div class="hint">Kode ' + h(k.kode) + ' · ' + labelBiaya(k.biaya) + (k.aktif ? '' : ' · nonaktif') + '</div></div><button class="btn btn-garis btn-kecil" id="b-ubah-kelas">' + ik('pensil', 'mini') + 'Aturan</button></div>' +
      '<div class="hint" style="margin-top:8px;line-height:1.6">Rilis ' + h(at.jam_rilis.replace(':', '.')) + ' WIB pada hari ' + at.hari_aktif.map(function (x) { return HARI_PENDEK[x]; }).join(', ') + '<br>Masa normal ' + at.masa_normal_bulan + ' bulan + toleransi ' + at.masa_toleransi_bulan + ' bulan · lulus ≥ ' + at.batas_lulus + (at.saat_penuh === 'tutup' ? ' · <b>pendaftaran ditutup bila penuh</b>' : '') +
      '<br>Bobot: harian ' + at.bobot.tes_harian + '%, pekanan ' + at.bobot.tes_pekanan + '%, ujian ' + at.bobot.ujian + '% · kesempatan ' + at.kesempatan.tes_harian + '/' + at.kesempatan.tes_pekanan + '/' + at.kesempatan.ujian + '<br>Waktu: harian ' + (at.durasi.tes_harian || '∞') + ' mnt, pekanan ' + (at.durasi.tes_pekanan || '∞') + ' mnt, ujian ' + (at.durasi.ujian || '∞') + ' mnt · kuis ' + (at.detik_kuis || '∞') + ' dtk/soal</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn btn-utama btn-kecil" id="b-landing">' + ik('layar', 'mini') + 'Landing page</button><button class="btn btn-garis btn-kecil" id="b-sbg">' + ik('mata', 'mini') + 'Lihat sebagai peserta</button><button class="btn btn-garis btn-kecil" id="b-bagikan">' + ik('tautan', 'mini') + 'Tautan & QR</button><button class="btn btn-garis btn-kecil" id="b-flyer">' + ik('gambar', 'mini') + 'Flyer</button></div></div>' +
      (kurang.length ? '<div class="peringatan" style="margin-top:12px">' + ik('awas') + '<span><b>' + kurang.length + ' unit belum lengkap</b> (materi tanpa ringkasan/audio, atau tes tanpa soal). Peserta akan melihat pesan "belum disiapkan" di unit itu.</span></div>' : '') +
      (k.units.length ? '' : '<div class="kartu" style="margin-top:12px;text-align:center"><b>Kelas ini belum punya unit</b><p class="hint" style="margin:6px 0 12px">Buat semua bab, tes harian, kuis latihan, tes pekanan, dan ujian akhir sekaligus.</p><button class="btn btn-utama" id="b-susun">' + ik('kilat') + 'Susun otomatis</button></div>') +
      urut.map(function (g) {
        var jdlG = g === 'pemanasan' ? 'Bab 0 · Pemanasan (tidak dinilai)' : g === 'akhir' ? 'Ujian akhir' : 'Pekan ' + g;
        return '<div class="judul-bag"><h2>' + jdlG + '</h2></div><div class="daftar">' + grup[g].map(function (u) {
          var lengkap = u.tipe === 'materi' ? (u.konten || u.audio) : u.soal;
          var ket = u.tipe === 'materi' ? [u.audio ? 'audio' : '', u.konten ? 'ringkasan' : ''].filter(Boolean).join(' + ') || 'belum ada isi' : u.soal ? u.soal + ' soal' : 'belum ada soal';
          return '<button class="baris" data-u="' + u.id + '"><span class="inisial kotak"' + (lengkap ? '' : ' style="background:var(--oranye-muda);color:#8A4A00"') + '>' + ik(IKON_TIPE[u.tipe] || 'buku') + '</span><span class="isi"><b>' + h(u.tipe === 'materi' && u.judul && u.judul !== u.nama ? u.nama + ' · ' + u.judul : u.nama) + '</b><span>' + (u.pemanasan ? 'Pemanasan (hari 0)' : 'Hari ke-' + u.hariKe) + ' · ' + h(ket) + (u.wajib ? '' : ' · tidak dinilai') + '</span></span><span class="kanan">' + ik('kanan') + '</span></button>';
        }).join('') + '</div>';
      }).join('') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button class="btn btn-garis btn-kecil" id="b-unit-baru">' + ik('tambah', 'mini') + 'Unit baru</button><button class="btn btn-garis btn-kecil" id="b-kelas-baru">' + ik('tambah', 'mini') + 'Kelas baru</button></div>';
    var segar = function () { VIEW.kelas(el); };
    var pk = $('[data-pilih-kelas]', el); if (pk) pk.onclick = function () { pilihanBawah('Pilih kelas', list.map(function (x) { return { id: x.id, t: x.nama, sub: 'Kode ' + x.kode + (x.biaya ? ' · berbayar' : ' · gratis') + (x.aktif === false ? ' · nonaktif' : '') + ' · ' + x.units.length + ' unit' }; }), k.id, function (id) { S.kelasId = id; segar(); }); };
    $('#b-ubah-kelas', el).onclick = function () { formKelas(k, segar); };
    $('#b-landing', el).onclick = function () { editorLanding(k); };
    if ($('#b-susun', el)) $('#b-susun', el).onclick = function () { lembarSusun(k, segar); };
    $('#b-sbg', el).onclick = function () { lembarModePeserta(k); };
    $('#b-bagikan', el).onclick = function () { lembarBagikan(k); };
    $('#b-flyer', el).onclick = function () { lembarFlyer(k); };
    $('#b-kelas-baru', el).onclick = function () { formKelas(null, segar); };
    $('#b-unit-baru', el).onclick = function () { formUnit(null, k, segar); };
    $$('[data-u]', el).forEach(function (b) { b.onclick = function () { formUnit(k.units.filter(function (u) { return u.id === b.dataset.u; })[0], k, segar); }; });
  });
};
function formKelas(k, selesai) {
  var baru = !k, at = k ? k.aturan : { hari_aktif: [1, 2, 3, 4, 5, 6], jam_rilis: '08:00', masa_normal_bulan: 1, masa_toleransi_bulan: 1, batas_lulus: 60, bobot: { tes_harian: 20, tes_pekanan: 30, ujian: 50 }, kesempatan: { tes_harian: 2, tes_pekanan: 2, ujian: 2 } };
  k = k || { aktif: true };
  lembar({ judul: baru ? 'Kelas baru' : 'Aturan ' + k.nama, lebar: true, isi: '<form>' +
    '<div class="grid2">' + fld('Kode', 'kode', k.kode || '', { wajib: 1, ph: 'mis. PIS', hint: 'Dipakai di nomor sertifikat.' }) + fld('Nama kelas', 'nama', k.nama || '', { wajib: 1 }) + '</div>' +
    fld('Deskripsi singkat', 'deskripsi', k.deskripsi || '', { tipe: 'textarea', hint: 'Tampil di formulir pendaftaran.' }) +
    fld('Biaya (Rp)', 'biaya', k.biaya || 0, { tipe: 'number', mode: 'numeric', hint: '0 = gratis. Bila berbayar, peserta mengirim bukti transfer dan materi terbuka setelah Anda verifikasi.' }) +
    pilihChip('Hari aktif', 'hari', at.hari_aktif.map(String), HARI_PENDEK.map(function (x, i) { return { v: String(i), t: x }; }), { multi: 1, hint: 'hari_ke setiap unit dihitung hanya pada hari-hari ini.' }) +
    '<div class="grid2">' + fld('Jam rilis (WIB)', 'jam', at.jam_rilis, { tipe: 'time' }) + fld('Batas nilai lulus', 'lulus', at.batas_lulus, { tipe: 'number', mode: 'numeric' }) + '</div>' +
    '<div class="grid2">' + fld('Masa normal (bulan)', 'normal', at.masa_normal_bulan, { tipe: 'number' }) + fld('Masa toleransi (bulan)', 'tol', at.masa_toleransi_bulan, { tipe: 'number' }) + '</div>' +
    pilihChip('Bila kuota penuh atau angkatan sudah berjalan', 'saatPenuh', at.saat_penuh === 'tutup' ? 'tutup' : 'antre', [{ v: 'antre', t: 'Masuk daftar tunggu' }, { v: 'tutup', t: 'Tutup pendaftaran' }], { seg: 1 }) +
    '<p class="hint" style="margin:-6px 0 14px">"Tutup pendaftaran": formulir daftar dan landing page menampilkan kuota penuh, lalu mengarahkan calon peserta ke saluran WhatsApp dan Instagram. Peserta yang sudah di daftar tunggu tetap ditempatkan otomatis bila kuota ditambah.</p>' +
    '<div class="sub-judul">Bobot nilai akhir (%)</div><div class="grid3">' + fld('Tes harian', 'bh', at.bobot.tes_harian, { tipe: 'number' }) + fld('Tes pekanan', 'bp', at.bobot.tes_pekanan, { tipe: 'number' }) + fld('Ujian akhir', 'bu', at.bobot.ujian, { tipe: 'number' }) + '</div>' +
    '<div class="sub-judul">Batas waktu per pengerjaan (menit, 0 = tanpa batas)</div><div class="grid3">' + fld('Tes harian', 'dh', (at.durasi || {}).tes_harian === undefined ? 15 : at.durasi.tes_harian, { tipe: 'number' }) + fld('Tes pekanan', 'dp', (at.durasi || {}).tes_pekanan === undefined ? 30 : at.durasi.tes_pekanan, { tipe: 'number' }) + fld('Ujian akhir', 'du', (at.durasi || {}).ujian === undefined ? 60 : at.durasi.ujian, { tipe: 'number' }) + '</div>' +
    fld('Kuis latihan: detik per soal (0 = tanpa batas)', 'dk', at.detik_kuis === undefined ? 20 : at.detik_kuis, { tipe: 'number' }) +
    '<div class="sub-judul">Kesempatan mengerjakan (nilai tertinggi dipakai)</div><div class="grid3">' + fld('Tes harian', 'kh', at.kesempatan.tes_harian, { tipe: 'number' }) + fld('Tes pekanan', 'kp', at.kesempatan.tes_pekanan, { tipe: 'number' }) + fld('Ujian akhir', 'ku', at.kesempatan.ujian, { tipe: 'number' }) + '</div>' +
    pilihChip('Status', 'aktif', k.aktif ? 'Y' : 'N', [{ v: 'Y', t: 'Aktif' }, { v: 'N', t: 'Nonaktif' }], { seg: 1 }) +
    (baru ? '<div class="sub-judul">Susunan unit</div>' + bagianSusun() : '') + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-simpan>Simpan</button>',
    pasang: function (l) {
      pasangPilih(l.el, function () { if (baru) pratinjauSusun(l); });
      if (baru) { l.$$('[name=sBab],[name=sPer]').forEach(function (i) { i.addEventListener('input', function () { pratinjauSusun(l); }); }); pratinjauSusun(l); }
      l.$('[data-simpan]').onclick = function () {
        var x = nilaiForm(l.$('form'));
        if (+x.bh + +x.bp + +x.bu !== 100) return toast('Jumlah bobot harus 100%.', 'galat');
        var d = { id: baru ? '' : k.id, kode: x.kode, nama: x.nama, deskripsi: x.deskripsi, aktif: x.aktif !== 'N', biaya: x.biaya,
          aturan: { hari_aktif: x.hari.map(Number), jam_rilis: x.jam, masa_normal_bulan: x.normal, masa_toleransi_bulan: x.tol, batas_lulus: x.lulus,
            bobot: { tes_harian: x.bh, tes_pekanan: x.bp, ujian: x.bu }, kesempatan: { tes_harian: x.kh, tes_pekanan: x.kp, ujian: x.ku },
            durasi: { tes_harian: x.dh, tes_pekanan: x.dp, ujian: x.du }, detik_kuis: x.dk, saat_penuh: x.saatPenuh } };
        if (baru && x.susunMode !== 'kosong') d.susun = dataSusun(x);
        proses(this, function () { return call('adminKelasSimpan', d); }).then(function (r) { S.kelasId = r.id; l.tutup(true); toast('Kelas tersimpan', 'sukses'); STATUS_PUB = null; if (selesai) selesai(); }, function () {});
      };
    } });
}
function formUnit(u, k, selesai) {
  var baru = !u; u = u || { tipe: 'materi', pemanasan: false, hariKe: '', pekan: '', bab: '', judul: '', audio: '', konten: '', wajib: true, urutan: '' };
  var tes = u.tipe !== 'materi';
  lembar({ judul: baru ? 'Unit baru' : u.nama, lebar: true, isi: '<form>' +
    (baru ? fld('Tipe', 'tipe', u.tipe, { pilihan: Object.keys(NAMA_TIPE).map(function (t) { return { v: t, t: NAMA_TIPE[t] }; }) }) : '<input type="hidden" name="tipe" value="' + h(u.tipe) + '">') +
    '<div data-hanya="bisa-pm">' + pilihChip('Unit Pemanasan (Bab 0 · hari ke-0)', 'pemanasan', u.pemanasan ? 'Y' : 'N', [{ v: 'N', t: 'Unit kelas biasa' }, { v: 'Y', t: 'Bab 0 · Pemanasan' }], { seg: 1, hint: 'Pemanasan tidak dinilai, tidak masuk peringkat/lencana/sertifikat, dan terbuka sesuai jadwal pemanasan per angkatan.' }) + '</div>' +
    '<div data-hanya="biasa"><div class="grid3">' + fld('Bab', 'bab', u.bab, { tipe: 'number' }) + fld('Pekan', 'pekan', u.pekan, { tipe: 'number' }) + fld('Hari ke-', 'hariKe', u.hariKe, { tipe: 'number', hint: 'Hari aktif ke-n sejak tanggal mulai.' }) + '</div></div>' +
    fld('Judul', 'judul', u.judul, { ph: 'mis. Pengertian Ilmu Sharaf' }) +
    '<div data-hanya="materi">' + fld('Audio (tautan atau ID file Google Drive)', 'audio', u.audio, { ph: 'https://drive.google.com/file/d/…', hint: 'Unggah MP3 ke Drive akun admin (tidak perlu dibagikan), lalu salin tautannya. Disarankan MP3 mono 48–64 kbps.' }) +
    fld('Ringkasan materi', 'konten', u.konten, { tipe: 'textarea', kelas: 'mono', hint: 'Baris "# " = judul kecil, "- " = butir, **tebal**. Teks Arab otomatis memakai huruf Arab.' }) +
    '<button type="button" class="btn btn-garis btn-kecil" id="b-pratinjau">' + ik('mata', 'mini') + 'Pratinjau ringkasan</button><div id="pratinjau-konten" style="margin-top:10px"></div></div>' +
    '<div data-hanya="biasa2"><div class="grid2">' + fld('Urutan tampil', 'urutan', u.urutan, { tipe: 'number', hint: baru ? 'Kosongkan: ditaruh paling akhir.' : '' }) + '</div>' +
    pilihChip('Wajib', 'wajib', u.wajib ? 'Y' : 'N', [{ v: 'Y', t: 'Wajib' }, { v: 'N', t: 'Opsional' }], { seg: 1 }) + '</div></form>' +
    (!baru && tes ? '<div class="info" style="margin-top:6px">' + ik('ujian') + '<span><b>' + (u.soal || 'Belum ada') + ' soal</b> di paket ' + h(u.paket) + '.</span></div>' : ''),
    kaki: (!baru ? '<button class="btn btn-teks" data-hapus style="color:var(--merah);margin-right:auto">Hapus</button>' : '') + (!baru && tes ? '<button class="btn btn-garis" data-soal>' + ik('ujian') + 'Soal</button>' : '<button class="btn btn-garis" data-batal>Batal</button>') +
      '<button class="btn btn-utama" data-simpan>Simpan</button>',
    pasang: function (l) {
      var atur = function () {
        var t = l.$('[name=tipe]').value;
        var bisaPm = t === 'materi' || t === 'tes_harian';
        var pm = bisaPm && nilaiForm(l.$('form')).pemanasan === 'Y';
        l.$('[data-hanya=materi]').style.display = t === 'materi' ? '' : 'none';
        l.$('[data-hanya=bisa-pm]').style.display = bisaPm ? '' : 'none';
        l.$('[data-hanya=biasa]').style.display = pm ? 'none' : '';
        l.$('[data-hanya=biasa2]').style.display = pm ? 'none' : '';
      };
      pasangPilih(l.el, atur);
      if (l.$('select[name=tipe]')) l.$('select[name=tipe]').onchange = atur; atur();
      l.$('#b-pratinjau').onclick = function () { var v = l.$('[name=konten]').value; l.$('#pratinjau-konten').innerHTML = v ? '<div class="kartu" style="box-shadow:none;border:1px solid var(--garis)">' + fmtRingkasan(v) + '</div>' : '<p class="hint">Ringkasan masih kosong.</p>'; };
      l.$('[data-simpan]').onclick = function () {
        var x = nilaiForm(l.$('form')); x.id = baru ? '' : u.id; x.kelasId = k.id;
        x.pemanasan = (x.tipe === 'materi' || x.tipe === 'tes_harian') && x.pemanasan === 'Y';
        if (x.pemanasan) { x.hariKe = 0; x.bab = '0'; x.pekan = '0'; x.wajib = false; } else x.wajib = x.wajib !== 'N';
        proses(this, function () { return call('adminUnitSimpan', x); }).then(function () { l.tutup(true); toast('Unit tersimpan', 'sukses'); if (selesai) selesai(); }, function () {});
      };
      if (l.$('[data-soal]')) l.$('[data-soal]').onclick = function () { l.tutup(true); lembarSoal(u, selesai); };
      if (l.$('[data-hapus]')) l.$('[data-hapus]').onclick = function () {
        konfirmasi({ judul: 'Hapus ' + h(u.nama) + '?', pesan: 'Unit dihapus dari kelas. Unit yang sudah dikerjakan peserta tidak bisa dihapus. Soal di paketnya tidak ikut terhapus.', ya: 'Hapus', bahaya: true }).then(function (y) {
          if (y) call('adminUnitHapus', { id: u.id }).then(function () { l.tutup(true); toast('Unit dihapus', 'sukses'); if (selesai) selesai(); }, function (e) { toast(e.message, 'galat'); });
        });
      };
    } });
}
function lembarSoal(u, selesai) {
  call('adminSoal', { paket: u.paket }).then(function (list) {
    lembar({ judul: 'Soal ' + u.nama, lebar: true, isi: (list.length ? '<div class="jumlah">' + list.length + ' soal · paket ' + h(u.paket) + '</div><div class="gulir-x"><table class="tabel-mini"><thead><tr><th>#</th><th>Tipe</th><th>Soal</th><th>Kunci</th></tr></thead><tbody>' +
      list.map(function (s, i) { return '<tr><td>' + (i + 1) + '</td><td>' + h(s.Tipe) + '</td><td>' + teksKaya(String(s.Soal).slice(0, 140)) + '</td><td>' + teksKaya(s.Kunci) + '</td></tr>'; }).join('') + '</tbody></table></div>' :
      kosongHtml('ujian', 'Belum ada soal', 'Tempel soal dari Google Sheet atau dari hasil bank soal KHOBAR (format TSV).')),
      kaki: '<button class="btn btn-garis" data-batal>Tutup</button>' + (list.length ? '<button class="btn btn-garis" data-impor="tambah">' + ik('tambah') + 'Tambah soal</button>' : '') + '<button class="btn btn-utama" data-impor="ganti">' + ik('unggah') + (list.length ? 'Ganti semua' : 'Impor soal') + '</button>',
      pasang: function (l) { l.$$('[data-impor]').forEach(function (b) { b.onclick = function () { l.tutup(true); imporPaket(u, b.dataset.impor, function () { if (selesai) selesai(); lembarSoal(Object.assign({}, u), selesai); }); }; }); } });
  }, function (e) { toast(e.message, 'galat'); });
}
/* diadaptasi dari menu Impor Soal KHOBAR: format kolom sama persis */
function imporPaket(u, mode, selesai) {
  var baris = [];
  lembar({ judul: (mode === 'ganti' ? 'Impor soal: ' : 'Tambah soal: ') + u.nama, lebar: true, isi: '<div class="info">' + ik('infoi') + '<span>Satu soal per baris. <b>Tipe</b>: PG, PGB (pilih beberapa), BS, ISIAN, JODOH. <b>Kunci</b>: PG huruf (B); PGB huruf dipisah koma (A,C); BS ditulis B atau S; ISIAN jawaban dipisah | . Untuk JODOH, kolom A–F diisi "kiri = kanan". Soal URAIAN tidak dinilai otomatis.</span></div>' +
    (mode === 'ganti' ? '<div class="peringatan">' + ik('awas') + '<span>Semua soal lama di paket ini akan <b>diganti</b>. Nilai yang sudah masuk tidak berubah.</span></div>' : '') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn btn-garis btn-kecil" data-salinjudul>' + ik('salin') + 'Salin judul kolom</button><button class="btn btn-garis btn-kecil" data-salincontoh>' + ik('salin') + 'Salin contoh soal</button></div>' +
    '<div class="field"><label>Tempel dari Google Sheet / Excel (termasuk baris judul)</label><textarea class="input mono" id="tempel-soal" placeholder="Tipe&#9;Bab&#9;Soal&#9;A&#9;B&#9;…"></textarea></div><div id="pratinjau-impor"></div>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-impor disabled>' + ik('unggah') + 'Impor</button>',
    pasang: function (l) {
      l.$('[data-salinjudul]').onclick = function () { salin(KOLOM_SOAL.join('\t')); };
      l.$('[data-salincontoh]').onclick = function () { salin([KOLOM_SOAL].concat(CONTOH_SOAL.slice(0, 5)).map(function (r) { return r.join('\t'); }).join('\n')); };
      var tombol = l.$('[data-impor]');
      var urai = function (salah) {
        var t = l.$('#tempel-soal').value.replace(/\r/g, '').split('\n').filter(function (x) { return x.trim(); });
        if (!t.length) { baris = []; tombol.disabled = true; l.$('#pratinjau-impor').innerHTML = ''; return; }
        var sel = t.map(function (x) { return x.split('\t'); }), kepala = sel[0].map(function (x) { return x.trim().toLowerCase(); });
        var adaJudul = kepala.indexOf('tipe') >= 0 && kepala.indexOf('soal') >= 0;
        var kolom = adaJudul ? kepala.map(function (x) { var i = KOLOM_SOAL.map(function (k) { return k.toLowerCase(); }).indexOf(x); return i >= 0 ? KOLOM_SOAL[i] : null; }) : KOLOM_SOAL;
        baris = (adaJudul ? sel.slice(1) : sel).map(function (c) { var o = {}; kolom.forEach(function (k, i) { if (k) o[k.length === 1 ? k : k.toLowerCase()] = (c[i] || '').trim(); }); return o; });
        var gp = {}; (salah || []).forEach(function (x) { gp[x.baris] = x.alasan; });
        l.$('#pratinjau-impor').innerHTML = (salah && salah.length ? '<div class="peringatan">' + ik('awas') + '<span>' + salah.length + ' baris perlu diperbaiki. Belum ada soal yang disimpan.</span></div>' : '') +
          '<div class="jumlah">' + baris.length + ' soal terbaca</div><div class="gulir-x"><table class="tabel-mini"><thead><tr><th>#</th><th>Tipe</th><th>Soal</th><th>Kunci</th>' + (salah && salah.length ? '<th>Masalah</th>' : '') + '</tr></thead><tbody>' +
          baris.map(function (b, i) { return '<tr class="' + (gp[i + 1] ? 'salah' : '') + '"><td>' + (i + 1) + '</td><td>' + h(b.tipe) + '</td><td>' + h(String(b.soal || '').slice(0, 60)) + '</td><td>' + h(b.kunci) + '</td>' + (salah && salah.length ? '<td>' + h(gp[i + 1] || '') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
        tombol.disabled = !baris.length; tombol.innerHTML = ik('unggah') + 'Impor ' + baris.length + ' soal';
      };
      l.$('#tempel-soal').oninput = function () { urai(); };
      tombol.onclick = function () {
        proses(tombol, function () { return call('adminSoalImpor', { paket: u.paket, mode: mode, baris: baris }); }).then(function (r) {
          if (r.salah.length) { urai(r.salah); toast(r.salah.length + ' baris bermasalah', 'galat'); return; }
          l.tutup(true); toast(r.disimpan + ' soal diimpor', 'sukses'); if (selesai) selesai();
        }, function () {});
      };
    } });
}

/* ---------- susun unit otomatis ---------- */
function bagianSusun(tanpaCara) {
  return (tanpaCara ? '' : pilihChip('Cara', 'susunMode', 'otomatis', [{ v: 'otomatis', t: 'Susun otomatis' }, { v: 'kosong', t: 'Kosongkan' }], { seg: 1 })) +
    '<div id="kotak-susun"><div class="grid2">' + fld('Jumlah bab', 'sBab', 20, { tipe: 'number', mode: 'numeric' }) + fld('Bab per pekan', 'sPer', 5, { tipe: 'number', mode: 'numeric' }) + '</div>' +
    pilihChip('Sertakan', 'sIsi', ['kuis', 'pekanan', 'ujian'], [{ v: 'kuis', t: 'Kuis latihan' }, { v: 'pekanan', t: 'Tes pekanan' }, { v: 'ujian', t: 'Ujian akhir' }], { multi: 1 }) +
    '<div class="info" id="ringkas-susun"></div></div>';
}
function dataSusun(x) { var isi = x.sIsi || []; return { bab: +x.sBab || 20, perPekan: +x.sPer || 5, kuis: isi.indexOf('kuis') >= 0, pekanan: isi.indexOf('pekanan') >= 0, ujian: isi.indexOf('ujian') >= 0 }; }
function pratinjauSusun(l, hariAktif) {
  var x = nilaiForm(l.$('form') || l.el), kotak = l.$('#kotak-susun'); if (!kotak) return;
  kotak.style.display = x.susunMode === 'kosong' ? 'none' : '';
  var hari = (hariAktif || (x.hari || []).map(Number)).slice().sort(), d = dataSusun(x);
  if (!hari.length) { l.$('#ringkas-susun').innerHTML = ik('infoi') + '<span>Pilih hari aktif dulu.</span>'; return; }
  var per = Math.min(Math.max(1, d.perPekan), hari.length), pekan = Math.ceil(d.bab / per), akhir = HARI_PENDEK[hari[hari.length - 1]] || '';
  var n = d.bab * 2 + (d.kuis ? pekan : 0) + (d.pekanan ? pekan : 0) + (d.ujian ? 1 : 0);
  l.$('#ringkas-susun').innerHTML = ik('infoi') + '<span><b>' + n + ' unit</b> dalam <b>' + pekan + ' pekan</b>: ' + per + ' bab per pekan (materi + tes harian tiap hari aktif)' +
    (d.kuis || d.pekanan ? ', ' + [d.kuis ? 'kuis latihan' : '', d.pekanan ? 'tes pekanan' : ''].filter(Boolean).join(' dan ') + ' setiap ' + akhir : '') +
    (d.ujian ? ', ujian akhir di hari aktif pertama pekan ke-' + (pekan + 1) : '') + '.' + (d.perPekan > hari.length ? ' Bab per pekan dibatasi ' + hari.length + ' (jumlah hari aktif).' : '') + ' Unit tetap bisa diubah satu per satu.</span>';
}
function lembarSusun(k, selesai) {
  lembar({ judul: 'Susun otomatis · ' + k.nama, isi: '<form>' + bagianSusun(true) + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>' + ik('kilat') + 'Buat unit</button>',
    pasang: function (l) {
      var hari = k.aturan.hari_aktif;
      pasangPilih(l.el, function () { pratinjauSusun(l, hari); });
      l.$$('[name=sBab],[name=sPer]').forEach(function (i) { i.addEventListener('input', function () { pratinjauSusun(l, hari); }); });
      pratinjauSusun(l, hari);
      l.$('[data-ok]').onclick = function () {
        var d = dataSusun(nilaiForm(l.$('form')));
        proses(this, function () { return call('adminKelasSusun', { id: k.id, susun: d }); }).then(function (r) { l.tutup(true); toast(r.unit + ' unit dibuat', 'sukses'); selesai(); }, function (e) { toast(e.message, 'galat'); });
      };
    } });
}

/* ---------- daftar tunggu ---------- */
function lembarAntrean(segar) {
  call('adminAntrean', {}).then(function (res) {
    var grup = res.grup || res;
    var n = grup.reduce(function (t, g) { return t + g.peserta.length; }, 0);
    lembar({ judul: 'Daftar tunggu', lebar: true, isi:
      '<p class="hint" style="margin-bottom:12px">Pendaftar yang belum mendapat kursi karena kuota angkatan penuh atau angkatan berikutnya belum dibuka. Urutan = urutan mendaftar; saat angkatan baru dibuka atau ada kursi kosong, mereka masuk otomatis sesuai urutan ini.</p>' +
      (n ? grup.map(function (g) {
        return '<div class="sub-judul">' + h(g.kelas) + ' · ' + g.peserta.length + ' orang</div><div class="daftar-soal">' + g.peserta.map(function (p, i) {
          return '<div class="baris-soal" style="cursor:default"><span class="no">' + (i + 1) + '</span><span class="isi"><b style="font-size:14px">' + h(p.nama) + '</b><small>' + [p.jk === 'P' ? 'Akhawat' : p.jk === 'L' ? 'Ikhwan' : '', p.kota, 'daftar ' + fTglJam(p.daftar), p.percobaanKe > 1 ? 'mengulang (ke-' + p.percobaanKe + ')' : ''].filter(Boolean).join(' · ') + '</small></span>' +
            '<button class="btn btn-garis btn-kecil" data-kabar="' + h(p.pid) + '" data-kls="' + h(g.kelasId) + '" data-urut="' + (i + 1) + '">' + ik('pesan', 'mini') + '</button>' +
            (g.angkatan.length ? '<button class="btn btn-utama btn-kecil" data-tempat="' + h(p.pid) + '" data-kls="' + h(g.kelasId) + '">Tempatkan</button>' : '') + '</div>';
        }).join('') + '</div>' + (g.angkatan.length ? '' : '<p class="hint" style="margin:6px 0 14px">Belum ada angkatan yang dibuka untuk kelas ini. Buat angkatan baru; pendaftar di atas akan masuk otomatis.</p>');
      }).join('') : kosongHtml('jam', 'Daftar tunggu kosong', 'Semua pendaftar sudah mendapat kursi di angkatan.')),
      kaki: '<button class="btn btn-utama" data-batal>Tutup</button>',
      pasang: function (l) {
        l.$$('[data-kabar]').forEach(function (b) {
          b.onclick = function () {
            var g = grup.filter(function (x) { return x.kelasId === b.dataset.kls; })[0], p = g.peserta.filter(function (x) { return x.pid === b.dataset.kabar; })[0];
            lembarIngatkan(Object.assign({ urut: b.dataset.urut, saran: 'antre' }, p), { kelas: g.kelas, kelasId: g.kelasId, nama: 'daftar tunggu', linkInfo: res.linkInfo }, res.template || {}, 'antre');
          };
        });
        l.$$('[data-tempat]').forEach(function (b) {
          b.onclick = function () {
            var g = grup.filter(function (x) { return x.kelasId === b.dataset.kls; })[0];
            pilihanBawah('Tempatkan ke angkatan', g.angkatan.map(function (a) { return { id: a.id, t: a.nama, sub: 'Mulai ' + a.mulai + ' · ' + teksKuota(a.info) + (penuhKuota(a.info) ? ' · penuh (tetap bisa ditambahkan admin)' : '') }; }), '', function (akId) {
              call('adminPindah', { pid: b.dataset.tempat, angkatanId: akId }).then(function () { l.tutup(true); toast('Peserta ditempatkan', 'sukses'); if (segar) segar(); lembarAntrean(segar); }, function (e) { toast(e.message, 'galat'); });
            });
          };
        });
      } });
  }, function (e) { toast(e.message, 'galat'); });
}
function fTglJam(ms) { if (!ms) return '-'; var d = new Date(+ms); return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()] + ', ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2); }

/** "25/50 peserta" atau, bila kuota dipisah, "Ikhwan 25/50 · Akhawat 25/50". */
function teksKuota(q) {
  if (!q) return '';
  var f = function (x) { return x.terisi + (x.kuota ? '/' + x.kuota : ''); };
  return q.dipisah ? 'Ikhwan ' + f(q.jk.L) + ' · Akhawat ' + f(q.jk.P) : f(q) + ' peserta';
}
/** Penuh bila kursi sudah habis; pada kuota dipisah, cukup salah satu (ikhwan/akhawat) yang penuh. */
function penuhKuota(q) {
  if (!q) return false;
  var p = function (x) { return x.kuota && x.terisi >= x.kuota; };
  return q.dipisah ? p(q.jk.L) || p(q.jk.P) : p(q);
}
function labelPenuh(q) {
  if (!q.dipisah) return 'Penuh';
  var p = function (x) { return x.kuota && x.terisi >= x.kuota; }, l = p(q.jk.L), pr = p(q.jk.P);
  return l && pr ? 'Penuh' : l ? 'Kursi ikhwan penuh' : 'Kursi akhawat penuh';
}

/** Atur ulang password akun mana pun (peserta angkatan, daftar tunggu, alumni): 6 angka acak, tampil sekali + tombol kirim WA. */
function aturUlangPassword(akunId, nama) {
  konfirmasi({ judul: 'Atur ulang password?', pesan: 'Password ' + h(nama) + ' diganti dengan 6 angka acak.', ya: 'Atur ulang' }).then(function (y) {
            if (!y) return;
            call('adminResetPassword', { akunId: akunId }).then(function (r) {
              var pesan = 'Assalamu\'alaikum ' + r.nama + '. Password KHOBAR Kelas Online Anda sekarang: ' + r.password + ' . Silakan masuk dengan nomor WA ini, lalu ganti password di menu Profil.';
              lembar({ judul: 'Password baru', isi: '<p>Password baru untuk <b>' + h(r.nama) + '</b>:</p><div class="nilai-besar" style="margin:10px 0;letter-spacing:4px">' + h(r.password) + '</div><p class="hint">Kirimkan ke peserta. Password ini hanya tampil sekali.</p>',
                kaki: '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + waLink(r.wa, pesan) + '">' + ik('pesan') + 'Kirim lewat WA</a><button class="btn btn-utama" data-batal>Tutup</button>' });
            }, function (e) { toast(e.message, 'galat'); });
          });
}
