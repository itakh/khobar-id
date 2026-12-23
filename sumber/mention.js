/* ================= mention peserta tertinggal (admin) =================
   Halaman angkatan → Tindak lanjut → "Mention di grup". Menyusun teks @<awalan> <nama lengkap>
   per grup, mis. "@PIS1I Abdullah Hakim" (ikhwan) / "@PIS1A Siti Aminah" (akhawat) — keputusan Ustadz 11 Des 2026.
   @nomor yang ditempel tidak menjadi mention sungguhan di WhatsApp; admin mengecek satu per satu mentionnya.
   Data dari adminAngkatan (p.tertinggal = bab terbuka − bab yang materinya sudah disimak). */
function lembarMention(a, d) {
  var o = { jk: 'L', min: BATAS_TERTINGGAL + 1 };
  var daftar = function () {
    return d.peserta.filter(function (p) { return (o.jk === 'P' ? p.jk === 'P' : p.jk !== 'P') && (p.tertinggal || 0) >= o.min; })
      .sort(function (x, y) { return (y.tertinggal || 0) - (x.tertinggal || 0) || (x.nama < y.nama ? -1 : 1); });
  };
  var teks = function (list) { return list.map(function (p) { return teksMention(a, p); }).join('\n'); };
  var gambar = function (l) {
    var list = daftar(), nL = 0, nP = 0;
    d.peserta.forEach(function (p) { if ((p.tertinggal || 0) >= o.min) { if (p.jk === 'P') nP++; else nL++; } });
    l.$('.lembar-isi').innerHTML =
      '<p class="hint" style="margin:0 2px 10px">Salin, lalu tempel di grup WA setelah pesan peringatan. Cek satu per satu bahwa tiap nama sudah menjadi mention (biru). Tertinggal = jumlah bab yang sudah terbuka tetapi materinya belum disimak.</p>' +
      '<div class="filter" style="margin-bottom:8px">' +
        '<button data-jk="L" class="' + (o.jk === 'L' ? 'on' : '') + '">Grup ikhwan (' + nL + ')</button>' +
        '<button data-jk="P" class="' + (o.jk === 'P' ? 'on' : '') + '">Grup akhawat (' + nP + ')</button></div>' +
      '<div class="filter" style="margin-bottom:12px">' + [2, 3, 4, 5].map(function (n) { return '<button data-min="' + n + '" class="' + (o.min === n ? 'on' : '') + '">≥ ' + n + ' bab</button>'; }).join('') + '</div>' +
      (list.length ?
        '<textarea class="input" readonly rows="6" style="font-size:13px;margin-bottom:12px">' + h(teks(list)) + '</textarea>' +
        '<p class="adm-label" style="margin:0 2px 6px">' + list.length + ' peserta</p>' +
        '<div class="kartu adm-grup">' + list.map(function (p) {
          return '<div class="pg-orang"><span><b>' + h(p.nama) + '</b><small>tertinggal ' + p.tertinggal + ' bab · ' + (p.babTerakhir ? 'sampai Bab ' + p.babTerakhir : 'belum mulai') + (p.grupPada ? '' : ' · belum tercatat di grup') + '</small></span></div>';
        }).join('') + '</div>' +
        '<p class="hint" style="margin:10px 2px 0">Mention hanya sampai ke peserta yang ada di grup. Yang "belum tercatat di grup" mungkin tidak menerimanya.</p>'
        : '<p class="hint" style="margin:6px 2px">Tidak ada peserta ' + (o.jk === 'P' ? 'akhawat' : 'ikhwan') + ' yang tertinggal ' + o.min + ' bab atau lebih. Alhamdulillah.</p>');
    l.$('[data-salin]').disabled = !list.length;
    l.$$('[data-jk]').forEach(function (b) { b.onclick = function () { o.jk = b.dataset.jk; gambar(l); }; });
    l.$$('[data-min]').forEach(function (b) { b.onclick = function () { o.min = +b.dataset.min; gambar(l); }; });
  };
  lembar({ judul: 'Mention peserta tertinggal', lebar: true, tanpaFokus: true, isi: '',
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" data-salin>' + ik('salin', 'mini') + 'Salin mention</button>',
    pasang: function (l) {
      gambar(l);
      l.$('[data-salin]').onclick = function () {
        var t = teks(daftar());
        var ok = function () { toast('Disalin. Tempel di grup ' + (o.jk === 'P' ? 'akhawat' : 'ikhwan') + '.', 'sukses'); };
        try {
          if (navigator.clipboard) return navigator.clipboard.writeText(t).then(ok, function () { pilihTeks(l); });
        } catch (e) {}
        pilihTeks(l);
      };
    } });
  function pilihTeks(l) { var ta = l.$('textarea'); if (!ta) return; ta.removeAttribute('readonly'); ta.select(); try { document.execCommand('copy'); toast('Disalin', 'sukses'); } catch (e) { toast('Tekan lama teks di atas lalu Salin', 'galat'); } ta.setAttribute('readonly', ''); }
}

/** Awalan mention per grup: kode kelas + nomor angkatan + I (ikhwan) / A (akhawat), mis. PIS1I, PIS1A. */
function awalanMention(a, jk) {
  var n = (String(a.nama || '').match(/\d+/) || String(a.id || '').match(/A0*(\d+)\s*$/) || [])[0] || '';
  n = String(n).replace(/^A0*/, '').replace(/^0+(?=\d)/, '');
  return String(a.kelasKode || a.kelasId || '').toUpperCase() + n + (jk === 'P' ? 'A' : 'I');
}
function teksMention(a, p) { return '@' + awalanMention(a, p.jk) + ' ' + String(p.nama || '').trim(); }
