
/* ================= pembayaran, ulasan, donasi, testimoni ================= */
/** Perkecil foto (bukti transfer / QRIS) di HP sebelum dikirim. */
function gambarKecil(file, maks, mime, mutu) {
  return new Promise(function (ok, gagal) {
    if (!/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (foto atau tangkapan layar).'));
    var rd = new FileReader(); rd.onerror = function () { gagal(new Error('Gambar tidak bisa dibaca.')); };
    rd.onload = function () {
      var img = new Image(); img.onerror = function () { gagal(new Error('Gambar tidak bisa dibuka.')); };
      img.onload = function () {
        var sk = Math.min(1, maks / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * sk); cv.height = Math.round(img.height * sk);
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
        ok(cv.toDataURL(mime || 'image/jpeg', mutu || .72));
      };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  });
}
function htmlRekening(r) {
  if (!r || (!r.no && !r.qris)) return '<p class="hint">Info rekening belum diisi admin. Silakan hubungi admin KHOBAR.</p>';
  return (r.no ? '<div class="detail-row"><span>Bank</span><b>' + h(r.bank || '-') + '</b></div><div class="detail-row"><span>No. rekening</span><b>' + h(r.no) + ' <button type="button" class="btn btn-teks btn-kecil" data-salin-rek="' + h(r.no) + '">' + ik('salin', 'mini') + 'Salin</button></b></div>' +
    '<div class="detail-row"><span>Atas nama</span><b>' + h(r.nama || '-') + '</b></div>' : '') +
    (r.qris ? '<div style="text-align:center;margin-top:10px"><img src="' + r.qris + '" alt="QRIS" style="max-width:240px;width:100%;border-radius:12px;border:1px solid var(--garis)"><div class="hint">Atau pindai QRIS</div></div>' : '');
}
/** Halaman donasi & pembayaran kelas berbayar: dua metode, transfer BSI dan DANA. */
function htmlDonasiMetode(r) {
  r = r || {};
  var bsi = r.no || r.qris, dana = r.danaNo;
  if (!bsi && !dana) return htmlRekening(r);
  return (bsi ? '<div class="sub-judul">Transfer ' + h(r.bank || 'bank') + '</div>' + htmlRekening(r) : '') +
    (dana ? '<div class="sub-judul">DANA</div><div class="detail-row"><span>No. DANA</span><b>' + h(r.danaNo) + ' <button type="button" class="btn btn-teks btn-kecil" data-salin-rek="' + h(r.danaNo) + '">' + ik('salin', 'mini') + 'Salin</button></b></div>' +
      '<div class="detail-row"><span>Atas nama</span><b>' + h(r.danaNama || r.nama || '-') + '</b></div>' : '');
}
function pasangSalinRek(akar) { $$('[data-salin-rek]', akar).forEach(function (b) { b.onclick = function () { salin(b.dataset.salinRek); }; }); }
var LABEL_BAYAR = { belum: ['Belum bayar', 'oranye'], menunggu: ['Menunggu verifikasi', 'aksen'], ditolak: ['Bukti ditolak', 'merah'], terverifikasi: ['Lunas', 'hijau'] };
function chipBayar(s) { var x = LABEL_BAYAR[s] || [s, '']; return '<span class="chip ' + x[1] + '">' + h(x[0]) + '</span>'; }
function kartuBayar(d) {
  var b = d.bayar; if (!b || d.fase !== 'bayar') return '';
  var judul = b.status === 'menunggu' ? 'Bukti transfer sedang diperiksa' : b.status === 'ditolak' ? 'Bukti transfer perlu dikirim ulang' : 'Selesaikan pembayaran';
  return '<div class="kartu" id="kartu-bayar"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b style="font-size:15.5px">' + judul + '</b><div class="hint">Biaya kelas ' + rupiah(b.biaya) + '</div></div>' + chipBayar(b.status) + '</div>' +
    (b.status === 'ditolak' && b.catatan ? '<div class="peringatan" style="margin-top:10px">' + ik('awas') + '<span>' + h(b.catatan) + '</span></div>' : '') +
    (b.status === 'menunggu' ? '<p class="hint" style="margin-top:8px">Admin sedang mengecek pembayaran Anda. Setelah terverifikasi, materi terbuka dan <b>tautan grup WhatsApp dikirim ke WhatsApp Anda</b> (atau email bila WhatsApp tidak bisa dihubungi). Bila salah kirim, Anda bisa mengirim ulang di bawah.</p>' : '<p class="hint" style="margin-top:8px">Transfer sesuai biaya, lalu kirim foto/tangkapan layar bukti transfer. Materi terbuka setelah diverifikasi admin.</p>') +
    '<div style="margin-top:10px">' + htmlDonasiMetode(b.rekening) + '</div>' +
    '<div class="field" style="margin-top:12px"><label>Bukti transfer</label><input type="file" accept="image/*" id="in-bukti" class="input"></div>' +
    fld('Catatan (opsional)', 'catatanBayar', '', { ph: 'mis. transfer dari rekening a.n. …' }) +
    '<button class="btn btn-utama btn-blok" id="b-kirim-bukti">' + ik('unggah') + (b.status === 'belum' ? 'Kirim bukti transfer' : 'Kirim ulang bukti') + '</button></div>';
}
function pasangKartuBayar(el, d, ulang) {
  var k = $('#kartu-bayar', el); if (!k) return;
  pasangSalinRek(k);
  $('#b-kirim-bukti', k).onclick = function () {
    var f = $('#in-bukti', k).files[0]; if (!f) return toast('Pilih foto bukti transfer dulu.', 'galat');
    var catatan = $('[name=catatanBayar]', k).value;
    proses(this, function () { return gambarKecil(f, 1400, 'image/jpeg', .72).then(function (data) { return call('bayarKirim', { pid: d.id, data: data, catatan: catatan }); }); })
      .then(function () { toast('Bukti terkirim. Mohon tunggu verifikasi admin.', 'sukses'); hapusLokal(); ulang(); }, function () {});
  };
}

/* ---------- unduh sertifikat: penilaian (wajib) → donasi (opsional) → cetak ---------- */
function cetakSertifikatSaya(pid, nama) {
  var judul = 'Sertifikat ' + nama;
  call('sertifikatSaya', { pid: pid }).then(function (d) { lembarPilihCetak(function () { return Promise.resolve(d); }, judul); },
    function (e) { if (e.kode === 'ULASAN') lembarUlasan(pid, nama); else toast(e.message, 'galat'); });
}
function lembarUlasan(pid, nama) {
  var rating = 0;
  lembar({ judul: 'Satu langkah lagi', isi: '<p style="margin:-4px 0 12px;line-height:1.6">Alhamdulillah, Anda telah menyelesaikan kelas ini. Sebelum mengunduh sertifikat, mohon berikan penilaian yang <b>jujur</b>. Masukan Anda membantu kami memperbaiki program.</p>' +
    '<div class="field"><label>Penilaian Anda <b>*</b></label><div id="bintang-ul" style="display:flex;gap:6px">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-n="' + n + '" style="font-size:34px;line-height:1;color:#D5DAE1;background:none;border:0;padding:2px;cursor:pointer" aria-label="' + n + ' bintang">★</button>'; }).join('') + '</div><span class="hint" id="ket-bintang">Ketuk bintang</span></div>' +
    '<form>' + fld('Testimoni', 'testimoni', '', { tipe: 'textarea', wajib: 1, ph: 'Bagaimana pengalaman Anda mengikuti kelas ini? Apa yang paling bermanfaat?' }) +
    fld('Saran (opsional)', 'saran', '', { tipe: 'textarea', ph: 'Apa yang perlu kami perbaiki?' }) +
    '<label style="display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.5;margin-top:4px"><input type="checkbox" name="izin" style="width:18px;height:18px;margin-top:2px;accent-color:var(--merek)"> Saya mengizinkan testimoni ini (dengan nama dan kota saya) ditampilkan di halaman informasi kelas.</label></form>',
    kaki: '<button class="btn btn-garis" data-batal>Nanti</button><button class="btn btn-utama" data-ok>Kirim & lanjutkan</button>',
    pasang: function (l) {
      var KET = ['', 'Kurang', 'Cukup', 'Baik', 'Sangat baik', 'Luar biasa'];
      l.$$('#bintang-ul button').forEach(function (b) {
        b.onclick = function () { rating = +b.dataset.n; l.$$('#bintang-ul button').forEach(function (x) { x.style.color = +x.dataset.n <= rating ? '#E0A526' : '#D5DAE1'; }); l.$('#ket-bintang').textContent = KET[rating]; };
      });
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form'));
        if (!rating) return toast('Pilih jumlah bintang dulu.', 'galat');
        if ((x.testimoni || '').length < 15) return toast('Tulis testimoni minimal satu kalimat.', 'galat');
        proses(this, function () { return call('ulasanKirim', { pid: pid, rating: rating, testimoni: x.testimoni, saran: x.saran, izin: x.izin }); }).then(function (r) {
          l.tutup(true); toast('Jazakumullahu khairan atas penilaiannya', 'sukses');
          var dn = r.donasi;
          if (dn && dn.rekening && (dn.rekening.no || dn.rekening.qris || dn.rekening.danaNo)) lembarDonasi(pid, nama, dn); else cetakSertifikatSaya(pid, nama);
        }, function () {});
      };
    } });
}
function lembarDonasi(pid, nama, dn) {
  lembar({ judul: 'Dukung program ini (opsional)', isi: '<p style="margin:-4px 0 12px;line-height:1.6">' + h(dn.pesan || 'Kelas ini gratis dan insyaallah akan tetap gratis. Bila Anda ingin ikut membantu terselenggaranya kelas-kelas berikutnya, donasi berapa pun kami terima dengan senang hati. Tidak berdonasi pun tidak apa-apa.') + '</p>' +
    htmlDonasiMetode(dn.rekening) + '<div class="sub-judul">Sudah berdonasi? (opsional)</div><form><div class="grid2">' + fld('Nominal', 'nominal', '', { mode: 'numeric', ph: 'mis. 50000' }) + fld('Catatan', 'catatan', '', { ph: 'opsional' }) + '</div></form>',
    kaki: '<button class="btn btn-garis" data-lewati>Lewati, unduh sertifikat</button><button class="btn btn-utama" data-ok>' + ik('centang') + 'Konfirmasi & unduh</button>',
    pasang: function (l) {
      pasangSalinRek(l.el);
      l.$('[data-lewati]').onclick = function () { l.tutup(true); cetakSertifikatSaya(pid, nama); };
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form'));
        if (!x.nominal) { l.tutup(true); return cetakSertifikatSaya(pid, nama); }
        proses(this, function () { return call('donasiKirim', { pid: pid, nominal: x.nominal, catatan: x.catatan }); }).then(function () { l.tutup(true); toast('Jazakumullahu khairan atas donasinya', 'sukses'); cetakSertifikatSaya(pid, nama); }, function () {});
      };
    } });
}

/* ---------- admin: testimoni & donasi ---------- */
VIEW.testimoni = function (el) {
  muatSegar(el, 'adminUlasan', {}, function (d) {
    var u = d.ulasan, rata = u.length ? Math.round(u.reduce(function (a, x) { return a + x.rating; }, 0) / u.length * 10) / 10 : 0;
    var total = d.donasi.reduce(function (a, x) { return a + x.nominal; }, 0);
    el.innerHTML = '<div class="stat-grid">' + stat('bintang', 'var(--aksen-muda)', 'var(--aksen-tua)', u.length ? String(rata).replace('.', ',') : '-', u.length + ' penilaian') + stat('piala', 'var(--merek-muda)', 'var(--merek)', rupiah(total), d.donasi.length + ' konfirmasi donasi') + '</div>' +
      '<div class="judul-bag"><h2>Testimoni & saran</h2></div>' +
      (u.length ? '<div class="daftar">' + u.map(function (x) {
        return '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px"><div><b>' + h(x.nama) + '</b><div class="hint">' + h(x.kelas) + ' · ' + h(x.angkatan) + (x.kota ? ' · ' + h(x.kota) : '') + '</div></div><span class="bintang-lp">' + '★★★★★'.slice(0, x.rating) + '<span style="color:#D5DAE1">' + '★★★★★'.slice(x.rating) + '</span></span></div>' +
          '<p style="margin:10px 0 0;line-height:1.6">“' + h(x.testimoni) + '”</p>' + (x.saran ? '<div class="info" style="margin-top:10px">' + ik('pesan') + '<span><b>Saran:</b> ' + h(x.saran) + '</span></div>' : '') +
          '<div style="margin-top:10px">' + (x.izin ? '<button class="btn btn-kecil ' + (x.tampil ? 'btn-utama' : 'btn-garis') + '" data-tampil="' + x.id + '" data-on="' + (x.tampil ? 1 : 0) + '">' + ik(x.tampil ? 'centang' : 'mata', 'mini') + (x.tampil ? 'Tampil di landing page' : 'Tampilkan di landing page') + '</button>' : '<span class="hint">Peserta tidak mengizinkan testimoni ini ditampilkan.</span>') + '</div></div>';
      }).join('') + '</div>' : kosongHtml('bintang', 'Belum ada testimoni', 'Penilaian peserta muncul di sini saat mereka mengunduh sertifikat.')) +
      (d.donasi.length ? '<div class="judul-bag"><h2>Konfirmasi donasi</h2></div><div class="gulir-x"><table class="tabel-mini"><thead><tr><th>Nama</th><th>Nominal</th><th>Catatan</th><th>Tanggal</th></tr></thead><tbody>' +
        d.donasi.map(function (x) { return '<tr><td>' + h(x.nama) + '</td><td>' + rupiah(x.nominal) + '</td><td>' + h(x.catatan || '') + '</td><td>' + h(tglKecil(x.waktu)) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="hint" style="margin-top:6px">Ini konfirmasi dari peserta. Cocokkan dengan mutasi rekening.</p>' : '');
    $$('[data-tampil]', el).forEach(function (b) {
      b.onclick = function () { proses(b, function () { return call('adminUlasanTampil', { id: b.dataset.tampil, tampil: b.dataset.on !== '1' }); }).then(function () { hapusLokal(); VIEW.testimoni(el); }, function () {}); };
    });
  });
};
