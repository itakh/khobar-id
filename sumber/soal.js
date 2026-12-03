
/* ================= editor soal (admin) ================= */
/* Daftar soal per paket: ketuk soal untuk mengubah, "+ Soal baru" untuk menambah satu per satu.
   Selama paket dipakai angkatan yang masih berjalan, soal hanya bisa direvisi (server yang memutuskan). */
var TIPE_EDIT = [{ v: 'PG', t: 'Pilihan ganda' }, { v: 'PGB', t: 'Pilih beberapa' }, { v: 'BS', t: 'Benar/Salah' }, { v: 'ISIAN', t: 'Isian' }, { v: 'JODOH', t: 'Jodohkan' }];
function lembarSoal(u, selesai) {
  call('adminSoal', { paket: u.paket }).then(function (r) {
    var list = Array.isArray(r) ? r : r.soal, kunci = Array.isArray(r) ? '' : r.kunci;
    var segar = function () { if (selesai) selesai(); lembarSoal(Object.assign({}, u), selesai); };
    lembar({ judul: 'Soal ' + u.nama, lebar: true, isi:
      (kunci ? '<div class="peringatan">' + ik('awas') + '<span>Paket ini sedang dikerjakan peserta <b>' + h(kunci) + '</b>. Soal hanya bisa <b>direvisi</b> (tidak ditambah, dihapus, atau digeser) sampai masa angkatan itu berakhir. Nilai yang sudah masuk tidak berubah.</span></div>' : '') +
      (list.length ? '<div class="jumlah">' + list.length + ' soal · paket ' + h(u.paket) + ' · ketuk soal untuk mengubah</div><div class="daftar-soal">' +
        list.map(function (s, i) {
          return '<button type="button" class="baris-soal" data-no="' + (i + 1) + '"><span class="no">' + (i + 1) + '</span><span class="isi"><span class="teks-soal">' + teksKaya(String(s.Soal).slice(0, 160)) + '</span>' +
            '<small>' + h(s.Tipe) + ' · kunci ' + (s.Tipe === 'JODOH' ? 'pasangan' : (arahTeks(s.Kunci) === 'rtl' ? '<span class="ar" dir="rtl" style="font-size:15px">' + h(s.Kunci) + '</span>' : '<b>' + h(s.Kunci) + '</b>')) + (s.Bab ? ' · bab ' + h(s.Bab) : '') + '</small></span>' + ik('kanan', 'mini') + '</button>';
        }).join('') + '</div>' :
        kosongHtml('ujian', 'Belum ada soal', 'Isi satu per satu dengan <b>Soal baru</b>, atau tempel banyak sekaligus dari Google Sheet / bank soal KHOBAR (format TSV).')),
      kaki: '<button class="btn btn-garis" data-batal>Tutup</button>' +
        (kunci ? '' : '<button class="btn btn-garis" data-impor="' + (list.length ? 'tambah' : 'ganti') + '">' + ik('unggah') + 'Tempel TSV</button><button class="btn btn-utama" data-baru>' + ik('tambah') + 'Soal baru</button>'),
      pasang: function (l) {
        l.$$('[data-impor]').forEach(function (b) { b.onclick = function () { l.tutup(true); imporPaket(u, b.dataset.impor, segar); }; });
        if (l.$('[data-baru]')) l.$('[data-baru]').onclick = function () { lembarEditSoal(u, null, list.length, !!kunci, function () { l.tutup(true); segar(); }); };
        l.$$('[data-no]').forEach(function (b) { b.onclick = function () { var no = +b.dataset.no; lembarEditSoal(u, { no: no, s: list[no - 1] }, list.length, !!kunci, function () { l.tutup(true); segar(); }); }; });
        if (list.length && !kunci) {
          var kaki = l.$('.lembar-kaki'); if (kaki) kaki.insertAdjacentHTML('afterbegin', '<button class="btn btn-teks" data-gantisemua style="color:var(--merah);margin-right:auto">Ganti semua</button>');
          var g = l.$('[data-gantisemua]'); if (g) g.onclick = function () { l.tutup(true); imporPaket(u, 'ganti', segar); };
        }
      } });
  }, function (e) { toast(e.message, 'galat'); });
}
function lembarEditSoal(u, ada, jumlah, terkunci, selesai) {
  var s = ada ? ada.s : { Tipe: 'PG', Bab: u.bab || '', Soal: '', A: '', B: '', C: '', D: '', E: '', F: '', Kunci: '', Pembahasan: '', Poin: '1' };
  var tipe = String(s.Tipe || 'PG').toUpperCase();
  var opsiHtml = function () {
    return '<div class="field"><label id="lbl-opsi">' + (tipe === 'JODOH' ? 'Pasangan (tulis <b>kiri = kanan</b>)' : 'Pilihan jawaban') + '</label>' +
      'ABCDEF'.split('').map(function (hf) { return '<div class="opsi-baris"><span>' + hf + '</span><input class="input" name="' + hf + '" data-ed value="' + h(s[hf] || '') + '" dir="auto" placeholder="' + (tipe === 'JODOH' ? 'mis. نَصَرَ = menolong' : hf === 'A' || hf === 'B' ? 'wajib diisi' : 'opsional') + '"></div>'; }).join('') + '</div>';
  };
  lembar({ judul: ada ? 'Soal nomor ' + ada.no : 'Soal baru · ' + u.paket, lebar: true, isi:
    (terkunci ? '<div class="info">' + ik('infoi') + '<span>Revisi berlaku untuk pengerjaan berikutnya. Nilai yang sudah masuk tidak dihitung ulang. Tipe dan urutan soal tidak bisa diubah sekarang.</span></div>' : '') +
    '<form id="f-soal">' +
    (terkunci && ada ? '<div class="field"><label>Tipe</label><div class="hint">' + h((TIPE_EDIT.filter(function (t) { return t.v === tipe; })[0] || {}).t || tipe) + '</div></div>' : pilihChip('Tipe', 'tipe', tipe, TIPE_EDIT)) +
    '<div class="field"><label>Teks soal <b>*</b></label><textarea class="input" name="soal" data-ed dir="auto" rows="3">' + h(s.Soal || '') + '</textarea></div>' +
    '<div class="baris-kb">' + tombolKb('ed') + '<span class="hint">Keyboard Arab mengetik di kolom yang terakhir diketuk.</span></div>' + panelKb('ed', true) +
    '<div id="kotak-opsi">' + opsiHtml() + '</div>' +
    '<div id="kotak-kunci"></div>' +
    '<div class="field"><label>Pembahasan</label><textarea class="input" name="pembahasan" data-ed dir="auto" rows="2" placeholder="Tampil di kuis latihan setelah menjawab">' + h(s.Pembahasan || '') + '</textarea></div>' +
    '<div class="grid2">' + fld('Bab', 'bab', s.Bab || '', { tipe: 'number' }) + fld('Poin', 'poin', s.Poin || '1', { tipe: 'number' }) + '</div>' +
    (terkunci ? '' : fld('Nomor urut', 'ke', ada ? ada.no : jumlah + 1, { tipe: 'number', hint: 'Ubah untuk menggeser soal (1 sampai ' + (ada ? jumlah : jumlah + 1) + ').' })) +
    '</form><div class="field"><label>Pratinjau (kunci ditandai)</label><div class="kartu pratinjau-soal" id="pratinjau-soal"></div></div>',
    kaki: (ada && !terkunci ? '<button class="btn btn-teks" data-hapus style="color:var(--merah);margin-right:auto">Hapus</button>' : '') + '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-simpan>' + ik('centang') + 'Simpan</button>',
    pasang: function (l) {
      var f = l.$('#f-soal');
      // keyboard Arab mengikuti kolom terakhir yang disentuh
      var pindahKb = function (el) { l.$$('[data-kbt]').forEach(function (x) { x.removeAttribute('data-kbt'); }); el.setAttribute('data-kbt', 'ed'); };
      var pasangEd = function () { l.$$('[data-ed]').forEach(function (el) { el.addEventListener('focus', function () { pindahKb(el); }); el.addEventListener('input', gambar); }); };
      pindahKb(l.$('[name=soal]'));
      pasangKb(l.el, function () { gambar(); });
      var kunciSkrg = String(s.Kunci || '');
      var gambarKunci = function () {
        var k = l.$('#kotak-kunci'), terisi = 'ABCDEF'.split('').filter(function (hf) { var i = l.$('[name=' + hf + ']'); return i && i.value.trim(); });
        l.$('#kotak-opsi').style.display = /PG|PGB|JODOH/.test(tipe) ? '' : 'none';
        if (tipe === 'PG') k.innerHTML = pilihChip('Kunci jawaban *', 'kunci', kunciSkrg.toUpperCase().slice(0, 1), terisi.length ? terisi : ['A', 'B']);
        else if (tipe === 'PGB') k.innerHTML = pilihChip('Kunci jawaban (boleh lebih dari satu) *', 'kunci', kunciSkrg.toUpperCase().split(/[,;\s]+/).filter(Boolean), terisi.length ? terisi : ['A', 'B'], { multi: 1 });
        else if (tipe === 'BS') k.innerHTML = pilihChip('Kunci jawaban *', 'kunci', /^(b|benar)$/i.test(kunciSkrg) ? 'B' : /^(s|salah)$/i.test(kunciSkrg) ? 'S' : '', [{ v: 'B', t: 'Benar' }, { v: 'S', t: 'Salah' }], { seg: 1 });
        else if (tipe === 'ISIAN') k.innerHTML = '<div class="field"><label>Kunci jawaban <b>*</b></label><input class="input" name="kunci" data-ed dir="auto" value="' + h(kunciSkrg) + '"><span class="hint">Beberapa jawaban yang diterima dipisah tanda <b>|</b>, mis. <span class="ar">فَعَلَ</span>|fa\'ala. Harakat dan tanda baca diabaikan saat menilai.</span></div>';
        else k.innerHTML = '<div class="hint" style="margin-bottom:12px">Kunci menjodohkan diambil dari pasangan di atas; urutan kanan diacak saat tes.</div>';
        pasangPilih(k, function () { kunciSkrg = bacaKunci(); gambar(); });
        l.$$('#kotak-kunci [data-ed]').forEach(function (el) { el.addEventListener('focus', function () { pindahKb(el); }); el.addEventListener('input', function () { kunciSkrg = el.value; gambar(); }); });
      };
      var bacaKunci = function () { var x = nilaiForm(l.$('#kotak-kunci')).kunci; return Array.isArray(x) ? x.join(',') : (x || ''); };
      var data = function () {
        var x = nilaiForm(f); x.tipe = tipe; x.kunci = tipe === 'JODOH' ? '' : bacaKunci();
        if (!/PG|PGB|JODOH/.test(tipe)) 'ABCDEF'.split('').forEach(function (hf) { x[hf] = ''; });
        return x;
      };
      function gambar() {
        var x = data(), st = { teks: x.soal, tipe: tipe.toLowerCase(), poin: +x.poin || 1 }, jw;
        var opsi = 'ABCDEF'.split('').map(function (hf) { return { id: hf, teks: x[hf] || '' }; }).filter(function (o) { return o.teks; });
        if (tipe === 'PG') { st.opsi = opsi; jw = x.kunci; }
        else if (tipe === 'PGB') { st.opsi = opsi; jw = x.kunci.split(',').filter(Boolean); }
        else if (tipe === 'BS') jw = x.kunci;
        else if (tipe === 'ISIAN') jw = x.kunci.split('|')[0];
        else { var kiri = [], kanan = []; jw = {}; opsi.forEach(function (o, i) { var b = o.teks.split('='); if (b.length < 2) return; kiri.push({ id: 'L' + i, teks: b[0].trim() }); kanan.push({ id: 'R' + i, teks: b.slice(1).join('=').trim() }); jw['L' + i] = 'R' + i; }); st.opsi = { kiri: kiri, kanan: kanan }; }
        var p = l.$('#pratinjau-soal');
        try { p.innerHTML = x.soal ? '<div class="uj-nomor">' + TIPE_SOAL[st.tipe] + (st.poin !== 1 ? ' · ' + st.poin + ' poin' : '') + '</div><div class="teks-soal">' + teksKaya(x.soal) + '</div>' + htmlJawab(st, jw, true) : '<span class="hint">Tulis teks soal untuk melihat pratinjau.</span>'; }
        catch (e) { p.innerHTML = '<span class="hint">Pratinjau belum bisa ditampilkan.</span>'; }
      }
      pasangPilih(f, function (nama) {
        if (nama !== 'tipe') return;
        var baru = nilaiForm(f).tipe || 'PG'; if (baru === tipe) return;
        'ABCDEF'.split('').forEach(function (hf) { var i = l.$('[name=' + hf + ']'); if (i) s[hf] = i.value; });
        s.Soal = l.$('[name=soal]').value;
        tipe = baru; kunciSkrg = '';
        l.$('#kotak-opsi').innerHTML = opsiHtml(); pasangEd(); gambarKunci(); gambar();
      });
      pasangEd(); gambarKunci(); gambar();
      l.$('[data-simpan]').onclick = function () {
        var x = data(), kirim = { paket: u.paket, soal: x };
        if (ada) kirim.no = ada.no;
        if (!terkunci && x.ke) kirim.ke = +x.ke;
        proses(this, function () { return call('adminSoalSimpan', kirim); }).then(function (r) { l.tutup(true); toast(ada ? 'Soal nomor ' + r.no + ' tersimpan' : 'Soal baru tersimpan sebagai nomor ' + r.no, 'sukses'); selesai(); }, function (e) { toast(e.message, 'galat'); });
      };
      if (l.$('[data-hapus]')) l.$('[data-hapus]').onclick = function () {
        konfirmasi({ judul: 'Hapus soal nomor ' + ada.no + '?', pesan: 'Nomor soal sesudahnya akan bergeser naik.', ya: 'Hapus', bahaya: true }).then(function (y) {
          if (y) call('adminSoalHapus', { paket: u.paket, no: ada.no }).then(function () { l.tutup(true); toast('Soal dihapus', 'sukses'); selesai(); }, function (e) { toast(e.message, 'galat'); });
        });
      };
    } });
}
