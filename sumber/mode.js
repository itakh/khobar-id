
/* ================= mode peserta (khusus admin) ================= */
/* Admin melihat aplikasi persis seperti peserta, memakai pendaftaran uji yang tidak dihitung di mana pun.
   Pratinjau: semua bab dan tes terbuka. Ikut angkatan: terkunci mengikuti jadwal seperti peserta biasa. */
S.mode = (function () { try { return JSON.parse(store.get('kho_mode') || 'null'); } catch (e) { return null; } })();
var isAdminAsli = isAdmin;
isAdmin = function () { return isAdminAsli() && !S.mode; };
var kunciSalinanAsli = kunciSalinan;
kunciSalinan = function () { return kunciSalinanAsli() + (S.mode ? '_m' + S.mode.pid : ''); };
var callMode = call;
call = function (aksi, data) {
  if (S.mode && (aksi === 'bootstrap' || aksi === 'riwayat')) data = Object.assign({}, data || {}, { mode: S.mode.pid });
  return callMode(aksi, data);
};
function gantiMode(m) {
  S.mode = m;
  try { if (m) store.set('kho_mode', JSON.stringify(m)); else store.del('kho_mode'); } catch (e) {}
  tumpukan.slice().forEach(function (t) { t(true); });
  S.cache = {}; S.pid = null; S.beranda = null; S.view = 'beranda'; RW.view = [];
  hapusLokal(true);
  muatBoot();
}
var renderMode = render;
render = function () {
  renderMode();
  if (!S.mode || !S.boot) return;
  var label = S.mode.jenis === 'ikut' ? 'Ikut ' + (S.mode.angkatan || 'angkatan') : 'Pratinjau';
  var top = $('.topbar h1'); if (top) top.insertAdjacentHTML('afterend', '<button class="chip-mode" data-mode-info>' + ik('mata', 'mini') + '<span>' + (S.mode.jenis === 'ikut' ? 'Ikut angkatan' : 'Pratinjau') + '</span></button>');
  var prof = $('.sidebar .profil'); if (prof) prof.insertAdjacentHTML('beforebegin', '<div style="padding:0 12px 10px"><button class="chip-mode" data-mode-info>' + ik('mata', 'mini') + '<span>Mode peserta · ' + h(label) + '</span></button></div>');
  $$('[data-mode-info]').forEach(function (b) { b.onclick = lembarInfoMode; });
};
var keluarLokalMode = keluarLokal;
keluarLokal = function () { S.mode = null; try { store.del('kho_mode'); } catch (e) {} keluarLokalMode(); };

function lembarInfoMode() {
  var m = S.mode, pr = m.jenis !== 'ikut';
  lembar({ judul: 'Mode peserta', isi:
    '<p style="margin-bottom:10px">Anda sedang melihat <b>' + h(m.kelas || 'kelas') + '</b> ' + (pr ? 'dalam <b>pratinjau</b>: semua bab dan tes terbuka, kesempatan tes tidak dibatasi.' : 'sebagai peserta <b>' + h(m.angkatan || '') + '</b>: bab terbuka mengikuti jadwal, persis seperti peserta lain.') + '</p>' +
    '<div class="info">' + ik('infoi') + '<span>Progres, nilai, dan kuis di mode ini tidak dihitung di dashboard, peringkat, kuota, pengingat, maupun nomor sertifikat. Penilaian kelas yang dikirim tidak disimpan.</span></div>',
    kaki: '<button class="btn btn-teks" data-reset style="color:var(--merah);margin-right:auto">Mulai ulang</button><button class="btn btn-utama" data-keluar-mode>' + ik('kiri') + 'Kembali ke admin</button>',
    pasang: function (l) {
      l.$('[data-keluar-mode]').onclick = function () { l.tutup(true); gantiMode(null); toast('Kembali ke tampilan admin', 'sukses'); };
      l.$('[data-reset]').onclick = function () {
        konfirmasi({ judul: 'Mulai ulang dari nol?', pesan: 'Progres materi, nilai tes, dan skor kuis di mode peserta ini dihapus.', ya: 'Mulai ulang', bahaya: true }).then(function (y) {
          if (y) call('adminModePesertaReset', { pid: m.pid }).then(function () { l.tutup(true); gantiMode(m); toast('Dimulai ulang dari nol', 'sukses'); }, function (e) { toast(e.message, 'galat'); });
        });
      };
    } });
}
/** Dipanggil dari menu Kelas & Materi (admin). */
function lembarModePeserta(k) {
  call('adminRingkas', {}).then(function (r) {
    var aks = (r.angkatan || []).filter(function (a) { return a.kelasId === k.id && a.status !== 'draf'; });
    lembar({ judul: 'Lihat sebagai peserta', isi:
      '<p class="hint" style="margin-bottom:12px">Periksa tampilan dan kelancaran ' + h(k.nama) + ' dari sisi peserta: Beranda, materi, pemutar audio, tes, kuis, peringkat, sampai sertifikat.</p>' +
      pilihChip('Cara melihat', 'jenis', 'pratinjau', [{ v: 'pratinjau', t: 'Pratinjau' }, { v: 'ikut', t: 'Ikut angkatan' }], { seg: 1 }) +
      '<div id="ket-mode" class="hint" style="margin:-4px 0 12px"></div>' +
      '<div id="pilih-ak"' + (aks.length ? '' : ' data-kosong') + '>' + (aks.length ? pilihChip('Angkatan', 'ak', aks[aks.length - 1].id, aks.map(function (a) { return { v: a.id, t: a.nama }; })) : '<div class="peringatan">' + ik('awas') + '<span>Belum ada angkatan yang dibuka untuk kelas ini.</span></div>') + '</div>',
      kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>' + ik('mata') + 'Lihat</button>',
      pasang: function (l) {
        var jenis = 'pratinjau';
        var ket = function () {
          l.$('#ket-mode').innerHTML = jenis === 'pratinjau' ? 'Semua bab dan tes langsung terbuka, kesempatan tes tidak dibatasi. Cocok untuk mengecek audio dan soal.' : 'Anda terdaftar di angkatan dan melihat persis yang dilihat peserta, termasuk bab yang terkunci sesuai jadwal. Tidak masuk peringkat, kuota, rekap, atau pengingat.';
          l.$('#pilih-ak').style.display = jenis === 'ikut' ? '' : 'none';
        };
        pasangPilih(l.el, function (nama) { if (nama === 'jenis') { jenis = nilaiForm(l.el).jenis || 'pratinjau'; ket(); } });
        ket();
        l.$('[data-ok]').onclick = function () {
          var akId = jenis === 'ikut' ? nilaiForm(l.$('#pilih-ak')).ak : '';
          if (jenis === 'ikut' && !akId) { toast('Pilih angkatan dulu', 'galat'); return; }
          var ak = aks.filter(function (a) { return a.id === akId; })[0];
          proses(this, function () { return call('adminModePeserta', { kelasId: k.id, jenis: jenis, angkatanId: akId }); }).then(function (x) {
            l.tutup(true);
            gantiMode({ pid: x.pid, jenis: jenis, kelas: k.nama, angkatan: ak ? ak.nama : '' });
            toast('Mode peserta aktif. Ketuk label di atas untuk kembali.', 'sukses');
          }, function (e) { toast(e.message, 'galat'); });
        };
      } });
  }, function (e) { toast(e.message, 'galat'); });
}

/* ================= pemilih kelas berbentuk dropdown (lembar dari bawah di HP) ================= */
function tombolPilihKelas(nama, n) {
  return '<button class="pilih-kelas" data-pilih-kelas><span class="pk-isi"><small>Kelas · ' + n + ' kelas</small><b>' + h(nama) + '</b></span>' + ik('turun') + '</button>';
}
function pilihanBawah(judul, items, aktif, pilih) {
  lembar({ judul: judul, isi: '<div class="daftar-pilihan">' + items.map(function (x) {
      return '<button class="opsi-pilihan' + (x.id === aktif ? ' on' : '') + '" data-id="' + h(x.id) + '"><span><b>' + h(x.t) + '</b>' + (x.sub ? '<small>' + h(x.sub) + '</small>' : '') + '</span>' + (x.id === aktif ? ik('centang') : '') + '</button>';
    }).join('') + '</div>',
    pasang: function (l) { l.$$('[data-id]').forEach(function (b) { b.onclick = function () { l.tutup(true); if (b.dataset.id !== aktif) pilih(b.dataset.id); }; }); } });
}
pemilihKelas = function () {
  var ikut = pendaftaranIkut();
  if (ikut.length < 2) return '';
  var p = ikut.filter(function (x) { return x.id === S.pid; })[0] || ikut[0];
  return tombolPilihKelas(p.kelas, ikut.length);
};
pasangPemilihKelas = function (el, ulang) {
  var b = $('[data-pilih-kelas]', el); if (!b) return;
  b.onclick = function () {
    var ikut = pendaftaranIkut();
    pilihanBawah('Pilih kelas', ikut.map(function (p) { return { id: p.id, t: p.kelas, sub: p.angkatan || '' }; }), S.pid, function (id) { S.pid = id; store.set('kho_pid', S.pid); ulang(); });
  };
};
