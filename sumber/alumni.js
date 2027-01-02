
/* ================= admin: peserta & alumni ================= */
var FP = { f: 'semua', kelas: '', jk: '', kota: '', khusus: '', urut: 'bawaan', cari: '', buka: false };
function badgeAlumni(a) {
  var n = a.kelasLulus.length;
  return (a.waTidakAktif ? '<span class="chip merah">WA tidak aktif</span>' : '') + (a.tahan && a.tahan.some(function (t) { return !t.berakhir; }) ? '<span class="chip merah">' + ik('kunci', 'mini') + ' Ditahan</span>' : '') + (a.kembar ? '<span class="chip oranye">Nama sama ×' + a.kembar + '</span>' : '') + (n ? '<span class="chip aksen">' + ik('piagam', 'mini') + ' Alumni' + (n > 1 ? ' ×' + n : '') + '</span>' : '') + (a.jumlahKelas > 1 ? '<span class="chip merek">Ikut ' + a.jumlahKelas + ' kelas</span>' : '') + chipKeadaan(a);
}
VIEW.peserta = function (el) {
  muatSegar(el, 'adminAkun', {}, function gambar(d) {
    var saring = el._saring = function () { gambar(d); }; /* tanpa meminta ke server lagi */
    var fokus = fokusCari('fp-cari'); if (fokus) FP.cari = fokus.nilai;
    /* tanda akun dengan nama sama (kemungkinan daftar dobel) */
    var nm = {}, kunciNama = function (a) { return String(a.nama).toLowerCase().replace(/[^a-z]/g, ''); };
    d.akun.forEach(function (a) { var k = kunciNama(a); nm[k] = (nm[k] || 0) + 1; });
    d.akun.forEach(function (a) { var n = nm[kunciNama(a)]; a.kembar = n > 1 ? n : 0; });

    var nL = d.akun.filter(function (a) { return a.jk !== 'P'; }).length, nP = d.akun.length - nL;
    var nWa = d.akun.filter(function (a) { return a.waTidakAktif; }).length;
    var nKembar = d.akun.filter(function (a) { return a.kembar; }).length;
    var nTahan = d.akun.filter(function (a) { return a.tahan && a.tahan.some(function (t) { return !t.berakhir; }); }).length;

    var cocok = function (a) {
      if (FP.f === 'alumni' && !a.kelasLulus.length) return false;
      if (FP.f === 'banyak' && a.jumlahKelas < 2) return false;
      if (FP.f === 'ikut' && !(a.keadaan ? a.keadaan === 'belajar' : a.sedangIkut)) return false;
      if (FP.f === 'antre' && a.keadaan !== 'antre') return false;
      if (FP.kelas && !a.riwayat.some(function (r) { return r.kelasId === FP.kelas && (FP.f !== 'alumni' || r.status === 'lulus'); })) return false;
      if (FP.jk === 'L' && a.jk === 'P') return false;
      if (FP.jk === 'P' && a.jk !== 'P') return false;
      if (!cocokKota(a.kota, FP.kota)) return false;
      if (FP.khusus === 'wa' && !a.waTidakAktif) return false;
      if (FP.khusus === 'kembar' && !a.kembar) return false;
      if (FP.khusus === 'tahan' && !(a.tahan && a.tahan.some(function (t) { return !t.berakhir; }))) return false;
      return !FP.cari || (a.nama + ' ' + a.wa + ' ' + a.kota).toLowerCase().indexOf(FP.cari.toLowerCase()) >= 0;
    };
    var list = d.akun.filter(cocok).slice();
    if (FP.urut === 'nama') list.sort(function (x, y) { return x.nama.toLowerCase() < y.nama.toLowerCase() ? -1 : 1; });
    else if (FP.urut === 'terbaru') list.sort(function (x, y) { return (y.dibuat || 0) - (x.dibuat || 0); });
    else if (FP.urut === 'kelas') list.sort(function (x, y) { return y.jumlahKelas - x.jumlahKelas || (x.nama < y.nama ? -1 : 1); });

    var alumni = d.akun.filter(function (a) { return a.kelasLulus.length; }).length;
    var banyak = d.akun.filter(function (a) { return a.jumlahKelas > 1; }).length;
    var aktif = [];
    if (FP.kelas) { var kn = (d.kelas.filter(function (k) { return k.id === FP.kelas; })[0] || {}).nama || FP.kelas; aktif.push({ k: 'kelas', t: 'Kelas: ' + kn }); }
    if (FP.jk) aktif.push({ k: 'jk', t: FP.jk === 'P' ? 'Akhawat' : 'Ikhwan' });
    if (FP.kota) aktif.push({ k: 'kota', t: labelKotaTerpilih(d.akun, FP.kota) });
    if (FP.khusus) aktif.push({ k: 'khusus', t: { wa: 'WA tidak aktif', kembar: 'Nama sama', tahan: 'Sedang ditahan' }[FP.khusus] });
    if (FP.urut && FP.urut !== 'bawaan') aktif.push({ k: 'urut', t: 'Urut: ' + { nama: 'Nama A–Z', terbaru: 'Terbaru daftar', kelas: 'Terbanyak kelas' }[FP.urut] });
    var terfilter = FP.f !== 'semua' || aktif.length > 0 || !!FP.cari;

    el.innerHTML = '<div class="kartu adm-angka-grid adm-angka-2" style="margin:0 0 14px"><div class="adm-angka"><small>Akun peserta</small><b>' + d.akun.length + '</b><span>' + nL + ' ikhwan · ' + nP + ' akhawat</span></div>' +
      '<div class="adm-angka"><small>Alumni</small><b>' + alumni + '</b><span>lulus minimal 1 kelas</span></div></div>' +
      '<div class="filter" style="margin:14px 0 10px">' + [['semua', 'Semua'], ['alumni', 'Alumni'], ['banyak', 'Ikut > 1 kelas (' + banyak + ')'], ['ikut', 'Sedang belajar'], ['antre', 'Daftar tunggu']].map(function (x) { return '<button data-ff="' + x[0] + '" class="' + (FP.f === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="adm-baris-cari"><input class="input" id="fp-cari" placeholder="Cari nama, WA, atau kota" value="' + h(FP.cari) + '">' +
        '<button class="btn btn-garis btn-kecil adm-btn-filter' + (FP.buka || aktif.length ? ' on' : '') + '" id="fp-buka-filter">' + ik('saring') + '<span class="adm-sr">Filter</span>' + (aktif.length ? '<span class="adm-hitung">' + aktif.length + '</span>' : '') + '</button></div>' +
      (FP.buka ? '<div class="adm-panel-filter"><div class="grid2">' +
        '<div class="fld"><label>Gender</label><select class="input" id="fp-jk"><option value="">Semua (' + d.akun.length + ')</option><option value="L"' + (FP.jk === 'L' ? ' selected' : '') + '>Ikhwan (' + nL + ')</option><option value="P"' + (FP.jk === 'P' ? ' selected' : '') + '>Akhawat (' + nP + ')</option></select></div>' +
        '<div class="fld"><label>Kota</label><select class="input" id="fp-kota">' + opsiKotaHtml(d.akun, FP.kota) + '</select></div>' +
        '<div class="fld"><label>Kelas</label><select class="input" id="fp-kelas"><option value="">Semua kelas</option>' + d.kelas.map(function (k) { return '<option value="' + h(k.id) + '"' + (FP.kelas === k.id ? ' selected' : '') + '>' + h(k.nama) + '</option>'; }).join('') + '</select></div>' +
        '<div class="fld"><label>Kondisi khusus</label><select class="input" id="fp-khusus"><option value="">Semua</option><option value="wa"' + (FP.khusus === 'wa' ? ' selected' : '') + '>WA tidak aktif (' + nWa + ')</option><option value="kembar"' + (FP.khusus === 'kembar' ? ' selected' : '') + '>Nama sama / potensi dobel (' + nKembar + ')</option><option value="tahan"' + (FP.khusus === 'tahan' ? ' selected' : '') + '>Sedang ditahan (' + nTahan + ')</option></select></div>' +
        '<div class="fld" style="grid-column:1/-1"><label>Urutkan</label><select class="input" id="fp-urut"><option value="bawaan"' + (FP.urut === 'bawaan' ? ' selected' : '') + '>Bawaan (alumni dulu)</option><option value="nama"' + (FP.urut === 'nama' ? ' selected' : '') + '>Nama (A–Z)</option><option value="terbaru"' + (FP.urut === 'terbaru' ? ' selected' : '') + '>Terbaru daftar</option><option value="kelas"' + (FP.urut === 'kelas' ? ' selected' : '') + '>Terbanyak ikut kelas</option></select></div>' +
        '</div><div class="adm-panel-kaki"><span class="hint">Menampilkan ' + list.length + ' dari ' + d.akun.length + ' orang</span>' + (terfilter ? '<button class="btn btn-teks btn-kecil" id="fp-reset">Reset filter</button>' : '') + '</div></div>' : '') +
      (aktif.length ? '<div class="adm-chip-aktif">' + aktif.map(function (c) { return '<button class="chip" data-hapus-fp="' + c.k + '">' + h(c.t) + ik('x', 'mini') + '</button>'; }).join('') + '<button class="btn-teks-kecil" id="fp-reset-chip" style="color:var(--muted)">Reset</button></div>' : '') +
      '<div class="judul-bag"><h2>' + (terfilter ? list.length + ' dari ' + d.akun.length + ' orang' : list.length + ' orang') + '</h2><button class="btn btn-garis btn-kecil" id="fp-csv"' + (list.length ? '' : ' disabled') + '>' + ik('unduh', 'mini') + (terfilter ? 'Unduh hasil filter' : 'Unduh CSV') + '</button></div>' +
      (list.length ? '<div class="daftar adm-daftar-akun">' + list.map(function (a) {
        return '<button class="baris' + ((badgeAlumni(a).match(/class="chip/g) || []).length > 1 ? ' banyak-label' : '') + '" data-akun="' + a.id + '"><span class="avatar ' + (a.jk === 'P' ? '' : 'm') + '">' + h(inisial(a.nama)) + '</span><span class="isi"><b>' + h(a.nama) + '</b><span>' + (a.jk === 'P' ? 'Akhawat' : 'Ikhwan') + ' · ' + h(a.kota || '-') + ' · ' + a.riwayat.length + ' pendaftaran</span>' +
          (badgeAlumni(a) ? '<span style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">' + badgeAlumni(a) + '</span>' : '') + '</span><span class="kanan">' + ik('kanan') + '</span></button>';
      }).join('') + '</div>' : kosongHtml('kartu', 'Tidak ada yang cocok', 'Ubah filter atau kata pencarian.'));

    var ulang = function () { VIEW.peserta(el); };
    var resetSemua = function () { FP = { f: 'semua', kelas: '', jk: '', kota: '', khusus: '', urut: 'bawaan', cari: '', buka: FP.buka }; lepasFokus(); saring(); };
    $$('[data-ff]', el).forEach(function (b) { b.onclick = function () { FP.f = b.dataset.ff; saring(); }; });
    $('#fp-buka-filter', el).onclick = function () { FP.buka = !FP.buka; saring(); };
    if ($('#fp-kelas', el)) $('#fp-kelas', el).onchange = function () { FP.kelas = this.value; saring(); };
    if ($('#fp-jk', el)) $('#fp-jk', el).onchange = function () { FP.jk = this.value; saring(); };
    if ($('#fp-kota', el)) $('#fp-kota', el).onchange = function () { FP.kota = this.value; saring(); };
    if ($('#fp-khusus', el)) $('#fp-khusus', el).onchange = function () { FP.khusus = this.value; saring(); };
    if ($('#fp-urut', el)) $('#fp-urut', el).onchange = function () { FP.urut = this.value; saring(); };
    if ($('#fp-reset', el)) $('#fp-reset', el).onclick = resetSemua;
    if ($('#fp-reset-chip', el)) $('#fp-reset-chip', el).onclick = resetSemua;
    $$('[data-hapus-fp]', el).forEach(function (b) {
      b.onclick = function () { var k = b.dataset.hapusFp; FP[k] = k === 'urut' ? 'bawaan' : ''; saring(); };
    });
    var tmr, ci = $('#fp-cari', el); ci.oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { el._saring(); }, 350); };
    fokusLagi('fp-cari', fokus);
    $$('[data-akun]', el).forEach(function (b) { b.onclick = function () { lembarAkun(d.akun.filter(function (a) { return a.id === b.dataset.akun; })[0], d, ulang); }; });
    $('#fp-csv', el).onclick = function () {
      var sel = function (v) { v = String(v === undefined || v === null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var csv = '﻿' + ['Nama;L/P;WA;Kota;Jumlah kelas;Kelas lulus;Riwayat'].concat(list.map(function (a) {
        return [a.nama, a.jk, fWa(a.wa), a.kota, a.jumlahKelas, a.kelasLulus.join(', '), a.riwayat.map(function (r) { return r.kelas + ' ' + r.angkatan + ': ' + (LABEL_STATUS[r.status] || [r.status])[0] + (r.nomor ? ' (' + r.nomor + ')' : ''); }).join(' | ')].map(sel).join(';');
      })).join('\n');
      var x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); x.download = 'Peserta & alumni KHOBAR' + (terfilter ? ' (terfilter)' : '') + '.csv'; document.body.appendChild(x); x.click(); x.remove();
      toast('Data diunduh (' + list.length + ' orang)', 'sukses');
    };
  });
};
function lembarAkun(a, d, ulang) {
  lembar({ judul: a.nama, lebar: true, tanpaFokus: true, isi: '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px">' + badgeAlumni(a) + '</div>' +
    [['WhatsApp', fWa(a.wa)], ['Kota', a.kota], ['Kelas yang diikuti', a.jumlahKelas + ' kelas'], ['Lulus', a.kelasLulus.join(', ') || '-']].map(function (r) { return '<div class="detail-row"><span>' + r[0] + '</span><b>' + h(r[1] || '-') + '</b></div>'; }).join('') +
    '<div class="sub-judul">Riwayat kelas</div><div class="daftar">' + a.riwayat.map(function (r) {
      return '<div class="kartu" style="box-shadow:none;border:1.5px solid var(--garis)"><div style="display:flex;justify-content:space-between;gap:8px"><div><b>' + h(r.kelas) + '</b><div class="hint">' + h(r.angkatan) + ' · percobaan ke-' + r.percobaanKe + '</div></div>' + chipStatus(r.status) + '</div>' +
        '<div class="hint" style="margin-top:6px">Nilai akhir ' + fNilai(r.nilai) + (r.nomor ? ' · ' + h(r.nomor) : '') + '</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
        (r.angkatanId ? '<button class="btn btn-garis btn-kecil" data-ke-ak="' + r.angkatanId + '">' + ik('angkatan', 'mini') + 'Buka angkatan</button>' : '') + (r.status === 'lulus' ? '<button class="btn btn-aksen btn-kecil" data-sert-a="' + r.pid + '">' + ik('piagam', 'mini') + 'Sertifikat</button>' : '') + '</div></div>';
    }).join('') + '</div>' +
    (a.tahan && a.tahan.length ? '<div class="sub-judul">Pendaftaran ditahan</div>' + a.tahan.map(function (t) {
      return '<div class="peringatan" style="align-items:flex-start">' + ik('kunci') + '<span style="flex:1"><b>' + h(t.kelas) + '</b>: ' + (t.n ? t.n + ' angkatan berikutnya' + (t.tertahan.length ? ' (' + h(t.tertahan.join(', ')) + (t.tertahan.length < t.n ? ', …' : '') + ')' : '') : 'sampai dicabut') + ' · sejak ' + fTglJam(t.sejak) + (t.berakhir ? ' · <b>sudah berakhir</b>' : '') + (t.alasan ? '<br><span class="hint">' + h(t.alasan) + '</span>' : '') + '</span><button class="btn btn-garis btn-kecil" data-cabut="' + h(t.kelasId) + '">Cabut</button></div>';
    }).join('') : '') +
    tindakanAkunAdm(a),
    kaki: '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + waLink(a.wa, 'Assalamu\'alaikum ' + a.nama + ', ') + '">' + ik('pesan') + 'Chat WA</a><button class="btn btn-utama" data-batal>Tutup</button>',
    pasang: function (l) {
      l.$$('[data-ke-ak]').forEach(function (b) { b.onclick = function () { l.tutup(true); S.akId = b.dataset.keAk; buka('angkatan'); }; });
      l.$$('[data-sert-a]').forEach(function (b) { b.onclick = function () { cetakSertifikatSaya(b.dataset.sertA, a.nama); }; });
      var selesai = function (pesan) { l.tutup(true); toast(pesan, 'sukses'); delete S.cache.adminAkun; if (ulang) ulang(); };
      l.$$('[data-cabut]').forEach(function (b) { b.onclick = function () { proses(b, function () { return call('adminTahan', { akunId: a.id, kelasId: b.dataset.cabut, cabut: true }); }).then(function () { selesai('Penahanan dicabut'); }, function (e) { toast(e.message, 'galat'); }); }; });
      l.$('[data-tahan]').onclick = function () { lembarTahan(a, d ? d.kelas : [], selesai); };
      l.$('[data-pw-akun]').onclick = function () { aturUlangPassword(a.id, a.nama); };
      l.$('[data-ubah-akun]').onclick = function () { lembarUbahAkun(a, selesai); };
      pasangTandaWa(l, a.id, a, function () { selesai(a.waTidakAktif ? 'Ditandai WA tidak aktif. Peserta melihat peringatan di Beranda aplikasinya.' : 'Tanda dilepas'); });
      l.$('[data-hapus-akun]').onclick = function () {
        var nPel = a.riwayat.length;
        konfirmasi({ judul: 'Hapus akun ' + a.nama + '?', pesan: 'Akun ' + fWa(a.wa) + ' dihapus permanen beserta ' + (nPel ? nPel + ' pendaftaran, progres, nilai, skor kuis, ulasan, dan donasinya' : 'seluruh datanya') + '. Kursi yang ditempatinya diberikan ke daftar tunggu. Tindakan ini tidak bisa dibatalkan.' + (a.kelasLulus.length ? ' Akun ini sudah lulus, jadi sertifikatnya tidak bisa dicek keasliannya lagi.' : ''), ya: 'Hapus permanen', bahaya: true }).then(function (y) {
          if (y) call('adminAkunHapus', { akunId: a.id }).then(function () { selesai('Akun ' + a.nama + ' dihapus'); }, function (e) { toast(e.message, 'galat'); });
        });
      };
    } });
}
function lembarTahan(a, kelas, selesai) {
  var ikut = {}; a.riwayat.forEach(function (r) { ikut[r.kelasId] = 1; });
  var pil = kelas.slice().sort(function (x, y) { return (ikut[y.id] ? 1 : 0) - (ikut[x.id] ? 1 : 0); });
  lembar({ judul: 'Tahan pendaftaran · ' + a.nama, isi: '<form>' +
      '<p class="hint" style="margin-bottom:12px">Peserta tidak bisa mendaftar ke kelas ini selama ditahan. Akunnya tetap ada; kelas lain tidak terpengaruh.</p>' +
      pilihChip('Kelas', 'kelasId', pil.length ? pil[0].id : '', pil.map(function (k) { return { v: k.id, t: k.nama }; })) +
      pilihChip('Lama penahanan', 'n', '2', [{ v: '1', t: '1 angkatan' }, { v: '2', t: '2 angkatan' }, { v: '3', t: '3 angkatan' }, { v: '0', t: 'Sampai dicabut' }]) +
      '<div class="hint" style="margin:-4px 0 12px">Dihitung dari angkatan yang dimulai sesudah hari ini, termasuk angkatan yang sudah dibuat tetapi belum mulai.</div>' +
      fld('Alasan (catatan admin, tidak ditampilkan ke peserta)', 'alasan', '', { tipe: 'textarea', ph: 'mis. dua kali ikut, tidak aktif sejak pekan pertama' }) +
      pilihChip('Pendaftaran yang sedang berjalan di kelas ini', 'batalkan', 'N', [{ v: 'N', t: 'Biarkan' }, { v: 'Y', t: 'Batalkan juga' }], { seg: 1 }) + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>' + ik('kunci') + 'Tahan</button>',
    pasang: function (l) {
      pasangPilih(l.el);
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form'));
        if (!x.kelasId) { toast('Pilih kelasnya', 'galat'); return; }
        proses(this, function () { return call('adminTahan', { akunId: a.id, kelasId: x.kelasId, n: +x.n, alasan: x.alasan, batalkan: x.batalkan === 'Y' }); }).then(function (r) { l.tutup(true); selesai('Pendaftaran ditahan' + (r.batal ? ' · ' + r.batal + ' pendaftaran dibatalkan' : '')); }, function (e) { toast(e.message, 'galat'); });
      };
    } });
}

/** Admin mengubah data akun (termasuk nomor WA yang salah ketik). Peserta sendiri tidak bisa mengubah nomornya. */
function lembarUbahAkun(a, selesai) {
  lembar({ judul: 'Ubah data · ' + a.nama, isi: '<form>' + fld('Nama', 'nama', a.nama, { wajib: 1 }) + fld('Nama di sertifikat', 'namaSertifikat', a.namaSertifikat || a.nama) +
      pilihChip('Jenis kelamin', 'jk', a.jk === 'P' ? 'P' : 'L', [{ v: 'L', t: 'Ikhwan' }, { v: 'P', t: 'Akhawat' }], { seg: 1 }) +
      fld('Nomor WhatsApp', 'wa', a.wa, { tipe: 'tel', wajib: 1, hint: 'Peserta masuk dengan nomor ini. Kabari peserta bila nomornya diganti.' }) + fld('Kota', 'kota', a.kota) + fld('Email', 'email', a.email, { tipe: 'email' }) + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) {
      pasangPilih(l.el);
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form')); x.id = a.id;
        proses(this, function () { return call('adminAkunUbah', x); }).then(function () { l.tutup(true); selesai('Data akun tersimpan'); }, function () {});
      };
    } });
}

/* Keadaan akun saat ini (Kode.gs ≥ 1.41.0): belajar / menunggu mulai / belum bayar / daftar tunggu. Dulu semua disebut "Sedang belajar". */
var LABEL_KEADAAN = { belajar: ['Sedang belajar', 'hijau'], menunggu: ['Menunggu kelas mulai', ''], bayar: ['Belum bayar', 'oranye'], antre: ['Daftar tunggu', 'oranye'] };
function chipKeadaan(a) {
  var k = a.keadaan ? LABEL_KEADAAN[a.keadaan] : (a.sedangIkut ? ['Terdaftar', ''] : null);
  return k ? '<span class="chip' + (k[1] ? ' ' + k[1] : '') + '">' + k[0] + '</span>' : '';
}
