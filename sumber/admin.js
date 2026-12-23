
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
        var teksDaftar = teksStatusDaftar(a);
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

    pilihChip('Pendaftaran', 'status', a.status, [{ v: 'draf', t: 'Draf' }, { v: 'buka', t: 'Dibuka' }, { v: 'tutup', t: 'Ditutup' }], { seg: 1, hint: '"Dibuka": calon peserta bisa mendaftar sampai tanggal mulai, atau sesuai masa pendaftaran di bawah bila diisi.' }) +
    '<div class="grid2">' + fld('Pendaftaran dibuka', 'daftarBuka', a.daftarBuka || '', { tipe: 'date', hint: 'Mulai 00.00 WIB. Kosongkan: langsung saat status "Dibuka".' }) +
    fld('Pendaftaran ditutup', 'daftarTutup', a.daftarTutup || '', { tipe: 'date', hint: 'Sampai 23.59 WIB. Kosongkan: saat kelas dimulai.' }) + '</div>' +
    '<p class="hint" style="margin:-6px 0 14px">Masa pendaftaran hanya berlaku bila status "Dibuka". Pendaftaran juga otomatis tutup saat kuota penuh.</p></form>',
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
/** Label status pendaftaran angkatan di admin, memperhitungkan masa pendaftaran (Kode.gs ≥ 1.47.0). */
function teksStatusDaftar(a) {
  if (a.fase === 'selesai') return 'Angkatan ditutup';
  if (a.status === 'buka') {
    if (a.masaDaftar === 'belum') return 'Pendaftaran dibuka ' + tglPendek(a.daftarBuka);
    if (a.masaDaftar === 'lewat') return 'Pendaftaran ditutup (masa daftar lewat)';
    return a.fase === 'menunggu' || a.fase === 'draf' ? 'Pendaftaran dibuka' + (a.daftarTutup ? ' s.d. ' + tglPendek(a.daftarTutup) : '') : 'Pendaftar baru → antre';
  }
  return a.status === 'tutup' ? 'Pendaftaran ditutup' : 'Draf';
}
function tglPendek(t) { var b = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], x = String(t || '').split('-'); return x.length === 3 ? +x[2] + ' ' + b[+x[1] - 1] : ''; }
var BATAS_TERTINGGAL = 3; /* 'tertinggal' yang perlu ditindaklanjuti = LEBIH DARI 3 bab; dipakai sama di Beranda, daftar, dan Mention */
var FILTER_PESERTA = [{ v: 'semua', t: 'Semua' }, { v: 'bayar', t: 'Menunggu verifikasi' }, { v: 'tertinggal', t: 'Tertinggal > ' + BATAS_TERTINGGAL + ' bab' }, { v: 'ujian', t: 'Tinggal ujian' }, { v: 'lulus', t: 'Lulus' }, { v: 'belum', t: 'Belum lulus / tidak selesai' }];
VIEW.angkatan = function (el) {
  if (!S.akId) return buka('beranda');
  if (!S.fa) S.fa = { jk: '', kota: '', grup: '', pengalaman: '', wa: '', urut: 'nama', buka: false };
  S.filterPeserta = S.filterPeserta || 'semua';
  muatSegar(el, 'adminAngkatan', { id: S.akId }, function gambar(d) {
    /* Menyaring, mencari, dan berpindah tab memakai data yang sudah ada di HP (tanpa meminta ke server lagi). */
    var saring = el._saring = function () { gambar(d); };
    var fokus = fokusCari('cari-peserta'); if (fokus) S.cariPeserta = fokus.nilai;
    var a = d.angkatan, fa = S.fa, cari = S.cariPeserta || '';
    var adaGrup = !!(a.grupIkhwan || a.grupAkhawat), adaBayar = d.peserta.some(function (p) { return !!p.bayar; });
    var adaLulus = d.peserta.some(function (p) { return p.status === 'lulus'; });
    var sudahMulai = a.fase !== 'menunggu' && a.fase !== 'draf';
    var nL = d.peserta.filter(function (p) { return p.jk !== 'P'; }).length;
    var nP = d.peserta.length - nL;
    var nGrup = d.peserta.filter(function (p) { return p.grupPada; }).length;
    var nLulus = d.peserta.filter(function (p) { return p.status === 'lulus'; }).length;
    var nPerhatian = d.peserta.filter(function (p) { return p.tertinggal > BATAS_TERTINGGAL || p.bayar === 'menunggu' || p.waTidakAktif; }).length;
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
      if (f === 'tertinggal') return p.tertinggal > BATAS_TERTINGGAL;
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

    var tab = S.tabAk || 'peserta';
    el.innerHTML = kepalaAngkatanV2(a, d) +
      (tab !== 'peserta' ? '<div id="tab-ak-isi"></div>' : '') + (tab !== 'peserta' ? '' : '<div class="hint" style="margin:-2px 2px 10px">' + d.peserta.length + ' peserta · ' + nL + ' ikhwan · ' + nP + ' akhawat' + (adaGrup ? ' · ' + nGrup + ' hadir di grup' : '') + '</div>' +
      (filterTampil.length > 1 ? '<div class="filter" style="margin-bottom:10px">' + filterTampil.map(function (f) { return '<button data-fp="' + f.v + '" class="' + (S.filterPeserta === f.v ? 'on' : '') + '">' + h(f.t) + ' (' + hitung(f.v) + ')</button>'; }).join('') + '</div>' : '') +
      '<div class="adm-baris-cari"><input class="input" id="cari-peserta" placeholder="Cari nama, WA, atau kota" value="' + h(cari) + '">' +
        '<button class="btn btn-garis btn-kecil adm-btn-filter' + (fa.buka || aktif.length ? ' on' : '') + '" id="b-filter-ak">' + ik('saring') + '<span class="adm-sr">Filter</span>' + (aktif.length ? '<span class="adm-hitung">' + aktif.length + '</span>' : '') + '</button></div>' +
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
          '<td>' + p.babSelesai + '/' + p.totalBab + (p.tertinggal ? '<br><span style="color:var(--' + (p.tertinggal > BATAS_TERTINGGAL ? 'merah' : 'oranye') + ');font-size:12px">tertinggal ' + p.tertinggal + '</span>' : '') + '</td>' +
          '<td>' + p.tesSelesai + '/' + p.totalTes + '</td><td>' + fNilai(p.nilaiAkhir) + '</td><td>' + (p.bayar && p.bayar !== 'terverifikasi' ? chipBayar(p.bayar) : chipStatus(p.status)) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="hint" style="margin-top:8px">"Tertinggal" = jumlah bab yang sudah terbuka tetapi belum disimak (satu bab per hari aktif). Ketuk baris untuk tindakan.</p>' :
        kosongHtml('kartu', d.peserta.length ? 'Tidak ada yang cocok' : 'Belum ada peserta', d.peserta.length ? 'Ubah filter atau kata pencarian.' : 'Peserta yang mendaftar akan tampil di sini.')));

    var ulang = function () { VIEW.angkatan(el); };
    pasangKepalaAngkatanV2(el, a, d, ulang, { saring: saring, adaLulus: adaLulus, list: list, terfilter: terfilter });
    if (tab !== 'peserta') return;
    var resetSemua = function () { S.filterPeserta = 'semua'; S.cariPeserta = ''; S.fa = { jk: '', kota: '', grup: '', pengalaman: '', wa: '', urut: 'nama', buka: S.fa.buka }; lepasFokus(); saring(); };
    $$('[data-fp]', el).forEach(function (b) { b.onclick = function () { S.filterPeserta = b.dataset.fp; saring(); }; });
    if ($('#b-filter-ak', el)) $('#b-filter-ak', el).onclick = function () { fa.buka = !fa.buka; saring(); };
    if ($('#fa-jk', el)) $('#fa-jk', el).onchange = function () { fa.jk = this.value; saring(); };
    if ($('#fa-kota', el)) $('#fa-kota', el).onchange = function () { fa.kota = this.value; saring(); };
    if ($('#fa-grup', el)) $('#fa-grup', el).onchange = function () { fa.grup = this.value; saring(); };
    if ($('#fa-peng', el)) $('#fa-peng', el).onchange = function () { fa.pengalaman = this.value; saring(); };
    if ($('#fa-wa', el)) $('#fa-wa', el).onchange = function () { fa.wa = this.value; saring(); };
    if ($('#fa-urut', el)) $('#fa-urut', el).onchange = function () { fa.urut = this.value; saring(); };
    if ($('#fa-reset', el)) $('#fa-reset', el).onclick = resetSemua;
    if ($('#fa-reset-chip', el)) $('#fa-reset-chip', el).onclick = resetSemua;
    $$('[data-hapus-fa]', el).forEach(function (b) {
      b.onclick = function () { var k = b.dataset.hapusFa; fa[k] = k === 'urut' ? 'nama' : ''; saring(); };
    });
    if ($('#r-hadir', el)) $('#r-hadir', el).onclick = function () { fa.grup = fa.grup === 'belum' ? '' : 'belum'; saring(); };
    if ($('#r-perhatian', el)) $('#r-perhatian', el).onclick = function () {
      if (adaBayar && d.peserta.some(function (p) { return p.bayar === 'menunggu'; })) S.filterPeserta = 'bayar';
      else if (d.peserta.some(function (p) { return p.tertinggal > BATAS_TERTINGGAL; })) S.filterPeserta = 'tertinggal';
      else if (d.peserta.some(function (p) { return p.waTidakAktif; })) fa.wa = 'tidak_aktif';
      else return toast('Semua peserta aman, belum ada yang perlu perhatian.', 'sukses');
      saring();
    };
    var ci = $('#cari-peserta', el), tmr;
    if (ci) ci.oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { el._saring(); }, 350); };
    if ($('#b-csv', el)) $('#b-csv', el).onclick = function () { unduhRekap(a, list, terfilter); };
    fokusLagi('cari-peserta', fokus);
    a.kelasKode = (S.adminRingkas && (S.adminRingkas.kelas.filter(function (k) { return k.id === a.kelasId; })[0] || {}).kode) || a.kelasId;
    if ($('#b-hadir', el)) $('#b-hadir', el).onclick = function () { lembarHadir(a, d, function () { delete S.cache; hapusLokal(); ulang(); }); };
    if ($('#b-pengingat', el)) $('#b-pengingat', el).onclick = function () { lembarPengingat(a, d, ulang); };
    if ($('#b-progres', el)) $('#b-progres', el).onclick = function () { lembarProgresBab(a, d); };
    if ($('#b-lainnya', el)) $('#b-lainnya', el).onclick = function () {
      var opsi = S.adminRingkas ? [{ id: 'ubah', t: 'Ubah angkatan', sub: 'Nama, tanggal mulai, kuota, tautan grup' }] : [];
      if (adaLulus) opsi.push({ id: 'sert', t: 'Sertifikat angkatan', sub: 'Cetak sertifikat peserta yang lulus' });
      if (sudahMulai) opsi.push({ id: 'mention', t: 'Mention peserta tertinggal', sub: 'Teks @nomor per grup ikhwan/akhawat, untuk ditempel di grup WA' });
      if (sudahMulai && a.percobaan) opsi.push({ id: 'percobaan', t: 'Masa percobaan pekan pertama', sub: calonPercobaan(d).length + ' peserta belum mengerjakan tes harian · batas ' + a.percobaan.batasLabel });
      if ((d.dikeluarkan || []).length) opsi.push({ id: 'ceklis', t: 'Ceklis keluar grup WA', sub: (d.dikeluarkan.filter(function (p) { return !p.keluarGrup; }).length) + ' belum dicentang dari ' + d.dikeluarkan.length + ' yang dikeluarkan' });
      opsi.push({ id: 'isian', t: 'Periksa jawaban isian', sub: 'Terima jawaban yang bisa ditoleransi, nilai dihitung ulang' });
      if (d.peserta.length) opsi.push({ id: 'csv', t: terfilter ? 'Unduh rekap sesuai filter (' + list.length + ')' : 'Unduh rekap semua peserta (' + d.peserta.length + ')', sub: 'Format CSV untuk Excel / Google Sheet' });
      pilihanBawah('Tindakan angkatan', opsi, '', function (id) {
        if (id === 'ubah') formAngkatan(S.adminRingkas.angkatan.filter(function (x) { return x.id === a.id; })[0] || a, S.adminRingkas, ulang);
        else if (id === 'sert') lembarPilihCetak(function () { return call('adminSertifikatAngkatan', { id: a.id }); }, 'Sertifikat ' + a.kelas + ' ' + a.nama);
        else if (id === 'csv') unduhRekap(a, list, terfilter);
        else if (id === 'mention') lembarMention(a, d);
        else if (id === 'percobaan') lembarPercobaan(a, d, function () { delete S.cache; hapusLokal(); ulang(); });
        else if (id === 'ceklis') lembarCeklisGrup(a, d, function () { delete S.cache; hapusLokal(); ulang(); });
        else if (id === 'isian') lembarIsianDaftar(a, function () { delete S.cache; hapusLokal(); ulang(); });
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
        isiDetailPeserta(p, d, tesList),
      saatTutup: function () { if (berubah && segarkan) segarkan(); },
      pasang: function (l) {
        l.el.classList.add('detail-penuh'); l.el.dataset.tempat = 'peserta'; l.el.dataset.tempatId = pid; /* tampilan admin v2: halaman penuh */
        var ulang = function (pesan) { berubah = true; l.tutup(true); toast(pesan, 'sukses'); lembarPeserta(pid, dash, segarkan); };
        l.$$('[data-jawab]').forEach(function (r) { r.onclick = function (e) { if (e.target.closest('[data-reset]')) return; lembarJawabanPeserta(pid, r.dataset.jawab, p.nama); }; });
        l.$$('[data-reset]').forEach(function (b) {
          b.onclick = function (e) { e.stopPropagation();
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
              if (y) call('adminBayar', { pid: pid, terima: true }).then(function () { berubah = true; l.tutup(true); lembarKirimGrup(p, dash, function () { lembarPeserta(pid, dash, segarkan); }); }, function (e) { toast(e.message, 'galat'); });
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
    var tabK = S.tabKelas || 'unit', siap = k.units.length - kurang.length;
    var barisAt = function (lbl, isi) { return '<div class="kl-at"><span>' + lbl + '</span><b>' + isi + '</b></div>'; };
    var barisPr = function (id, ikon, judul, sub) { return '<button class="adm-baris" id="' + id + '"><span class="adm-kotak">' + ik(ikon) + '</span><span class="adm-baris-isi"><b>' + judul + '</b><small>' + sub + '</small></span>' + ik('kanan', 'mini') + '</button>'; };
    el.innerHTML = '<div class="kartu kl-kepala"><div style="flex:1;min-width:0"><b style="font-size:16px;display:block">' + h(k.nama) + '</b><div class="hint">Kode ' + h(k.kode) + ' · ' + labelBiaya(k.biaya) + (k.aktif ? '' : ' · nonaktif') + ' · konten siap ' + siap + '/' + k.units.length + '</div></div>' +
        (list.length > 1 ? '<button class="btn btn-garis btn-kecil" data-pilih-kelas>Ganti</button>' : '') + '<button class="btn btn-garis btn-kecil" id="b-kelas-baru">' + ik('tambah', 'mini') + 'Kelas baru</button></div>' +
      '<div class="tab-seg" style="margin:12px 0 14px">' + [['unit', 'Unit &amp; soal'], ['aturan', 'Aturan'], ['promosi', 'Promosi']].map(function (x) { return '<button data-tab-k="' + x[0] + '" class="' + (tabK === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (tabK === 'aturan' ? '<div class="kartu kl-aturan">' +
          barisAt('Rilis', h(at.jam_rilis.replace(':', '.')) + ' WIB · ' + at.hari_aktif.map(function (x) { return HARI_PENDEK[x]; }).join(', ')) +
          barisAt('Masa belajar', at.masa_normal_bulan + ' bulan + toleransi ' + at.masa_toleransi_bulan + ' bulan') +
          barisAt('Lulus', 'nilai akhir ≥ ' + at.batas_lulus) +
          barisAt('Bobot', 'harian ' + at.bobot.tes_harian + '% · pekanan ' + at.bobot.tes_pekanan + '% · ujian ' + at.bobot.ujian + '%') +
          barisAt('Kesempatan', 'harian ' + at.kesempatan.tes_harian + '× · pekanan ' + at.kesempatan.tes_pekanan + '× · ujian ' + at.kesempatan.ujian + '×') +
          barisAt('Batas waktu', 'harian ' + (at.durasi.tes_harian || '∞') + ' mnt · pekanan ' + (at.durasi.tes_pekanan || '∞') + ' mnt · ujian ' + (at.durasi.ujian || '∞') + ' mnt · kuis ' + (at.detik_kuis || '∞') + ' dtk/soal') +
          barisAt('Bila penuh', at.saat_penuh === 'tutup' ? 'pendaftaran ditutup' : 'masuk daftar tunggu') +
          barisAt('Masa percobaan', 'tanpa tes harian sampai Sabtu pekan 1 → boleh dikeluarkan') + '</div>' +
          '<button class="btn btn-utama btn-blok" id="b-ubah-kelas" style="margin-top:12px">' + ik('pensil', 'mini') + 'Ubah aturan</button>' :
       tabK === 'promosi' ? '<p class="adm-label" style="margin:0 2px 8px">Halaman pendaftaran</p><div class="kartu adm-grup">' +
          barisPr('b-landing', 'layar', 'Landing page', 'Judul, keunggulan, pertanyaan umum') +
          barisPr('b-testi-lp', 'bintang', 'Testimoni di landing', 'Pilih testimoni peserta yang ditampilkan') +
          barisPr('b-bagikan', 'tautan', 'Tautan &amp; QR', 'Alamat landing page dan kode QR') + '</div>' +
          '<p class="adm-label" style="margin:16px 2px 8px">Bahan sebar</p><div class="kartu adm-grup">' +
          barisPr('b-flyer', 'gambar', 'Flyer angkatan', 'Instagram 4:5 · status WA 9:16') +
          barisPr('b-sosmed', 'grup', 'Tautan "Ikuti KHOBAR"', 'Instagram, Saluran WA, Facebook, YouTube (tampil di landing &amp; poster)') + '</div>' +
          '<p class="hint" style="margin:10px 2px 0">Peserta membagikan poster testimoni sendiri (desain A atau B) dari Berandanya, lengkap dengan QR dan tautan landing page.</p>' :
       barSiapKelas(k.units.length, kurang.length) +
        (k.units.length ? '' : '<div class="kartu" style="margin-top:12px;text-align:center"><b>Kelas ini belum punya unit</b><p class="hint" style="margin:6px 0 12px">Buat semua bab, tes harian, kuis latihan, tes pekanan, dan ujian akhir sekaligus.</p><button class="btn btn-utama" id="b-susun">' + ik('kilat') + 'Susun otomatis</button></div>') +
        urut.map(function (g) { return grupUnitAdm(g, grup[g], urut, grup); }).join('') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button class="btn btn-garis btn-kecil" id="b-unit-baru">' + ik('tambah', 'mini') + 'Unit baru</button></div>');
    var segar = function () { VIEW.kelas(el); };
    var pk = $('[data-pilih-kelas]', el); if (pk) pk.onclick = function () { pilihanBawah('Pilih kelas', list.map(function (x) { return { id: x.id, t: x.nama, sub: 'Kode ' + x.kode + (x.biaya ? ' · berbayar' : ' · gratis') + (x.aktif === false ? ' · nonaktif' : '') + ' · ' + x.units.length + ' unit' }; }), k.id, function (id) { S.kelasId = id; segar(); }); };
    $$('[data-tab-k]', el).forEach(function (b) { b.onclick = function () { S.tabKelas = b.dataset.tabK; segar(); }; });
    if ($('#b-ubah-kelas', el)) $('#b-ubah-kelas', el).onclick = function () { formKelas(k, segar); };
    if ($('#b-landing', el)) $('#b-landing', el).onclick = function () { editorLanding(k); };
    if ($('#b-testi-lp', el)) $('#b-testi-lp', el).onclick = function () { buka('testimoni'); };
    if ($('#b-sosmed', el)) $('#b-sosmed', el).onclick = function () { S.tabAtur = 'bayar'; buka('sertifikat'); };
    if ($('#b-susun', el)) $('#b-susun', el).onclick = function () { lembarSusun(k, segar); };
    if ($('#b-sbg', el)) $('#b-sbg', el).onclick = function () { lembarModePeserta(k); };
    if ($('#b-bagikan', el)) $('#b-bagikan', el).onclick = function () { lembarBagikan(k); };
    if ($('#b-flyer', el)) $('#b-flyer', el).onclick = function () { lembarFlyer(k); };
    $('#b-kelas-baru', el).onclick = function () { formKelas(null, segar); };
    if ($('#b-unit-baru', el)) $('#b-unit-baru', el).onclick = function () { formUnit(null, k, segar); };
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
    '<input type="hidden" name="pemanasan" value="N">' +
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
        var pm = false; /* Bab 0 · Pemanasan dihapus (11 Des 2026) */
        l.$('[data-hanya=materi]').style.display = t === 'materi' ? '' : 'none';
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
  konfirmasi({ judul: 'Atur ulang password?', pesan: 'Password ' + h(nama) + ' diganti dengan 6 angka acak. Semua HP yang sedang masuk dengan akun ini harus masuk ulang.', ya: 'Atur ulang' }).then(function (y) {
            if (!y) return;
            call('adminResetPassword', { akunId: akunId }).then(function (r) {
              var pesan = 'Assalamu\'alaikum ' + r.nama + '. Password KHOBAR Kelas Online Anda sekarang: ' + r.password + ' . Silakan masuk dengan nomor WA ini, lalu ganti password di menu Profil.';
              lembar({ judul: 'Password baru', isi: '<p>Password baru untuk <b>' + h(r.nama) + '</b>:</p><div class="nilai-besar" style="margin:10px 0;letter-spacing:4px">' + h(r.password) + '</div><p class="hint">Kirimkan ke peserta. Password ini hanya tampil sekali.</p>',
                kaki: '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + waLink(r.wa, pesan) + '">' + ik('pesan') + 'Kirim lewat WA</a><button class="btn btn-utama" data-batal>Tutup</button>' });
            }, function (e) { toast(e.message, 'galat'); });
          });
}

/** Setelah pembayaran diverifikasi: admin mengirim tautan halaman grup (?ke=grup) lewat WA, atau email bila WA tidak aktif. */
function urlKeGrup() { return location.origin + location.pathname + '?ke=grup'; }
function lembarKirimGrup(p, dash, lanjut) {
  var ak = (dash && dash.angkatan) || {}, url = urlKeGrup();
  var teks = 'Assalamu\'alaikum ' + p.nama + ',\n\nAlhamdulillah, pembayaran Anda untuk ' + (ak.nama || 'kelas') + ' sudah kami terima dan terverifikasi. Jazakumullahu khairan.\n\n' +
    'Langkah berikutnya, wajib:\n1. Buka tautan ini lalu masuk dengan akun Anda. Tombol grup WhatsApp ' + (p.jk === 'P' ? 'akhawat' : 'ikhwan') + ' akan muncul:\n' + url + '\n\n2. Setelah masuk grup, buka deskripsi grup dan ketuk tautan presensi agar kehadiran Anda tercatat.\n\nAdmin KHOBAR';
  var mail = p.email ? 'mailto:' + encodeURIComponent(p.email) + '?subject=' + encodeURIComponent('Pembayaran terverifikasi: tautan grup ' + (ak.nama || 'KHOBAR')) + '&body=' + encodeURIComponent(teks) : '';
  var viaWa = !p.waTidakAktif && p.wa;
  lembar({ judul: 'Kirim tautan grup', tanpaFokus: true, isi: '<p style="color:var(--muted);margin-bottom:10px">Pembayaran <b>' + h(p.nama) + '</b> terverifikasi. Kirim pesan berikut agar peserta masuk ke grup ' + (p.jk === 'P' ? 'akhawat' : 'ikhwan') + '.' + (viaWa ? '' : ' Nomor WA peserta ditandai tidak aktif, jadi dikirim lewat email.') + '</p>' +
      '<div class="kartu" style="box-shadow:none;border:1.5px solid var(--garis);white-space:pre-wrap;font-size:13px;line-height:1.55">' + h(teks) + '</div>',
    kaki: '<button class="btn btn-garis" data-batal>Nanti</button>' + (viaWa ? (mail ? '<a class="btn btn-garis" href="' + h(mail) + '">' + ik('surat', 'mini') + 'Email</a>' : '') + '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + h(waLink(wa62(p.wa), teks)) + '">' + ik('pesan') + 'Kirim WA</a>' :
      (mail ? '<a class="btn btn-utama" href="' + h(mail) + '">' + ik('surat') + 'Kirim email</a>' : '<span class="hint">Peserta tidak punya email.</span>')),
    saatTutup: lanjut });
}
