
/* ================= kunci jawaban & pembahasan tes (peserta) =================
   Terbuka bila kesempatan habis, pernah bernilai 100, atau Pemanasan (dicek di server: tesPembahasan). */
/** Skor sebagian (0–1) sebagai pecahan sederhana: 0,333… → "1/3". Penyebut = jumlah kunci/pasangan, paling banyak 6. */
function pecahanSkor(f) {
  for (var b = 2; b <= 12; b++) { var a = Math.round(f * b); if (a > 0 && a < b && Math.abs(f - a / b) < 0.001) return a + '/' + b; }
  return Math.round(f * 100) + '%';
}
/** Kartu-kartu soal (dipakai peserta dan admin). label = "Jawaban Anda" / "Jawaban peserta". */
function htmlSoalBahas(soal, label) {
  var teks = function (t) { return String(t || '').split('\n').map(function (x) { return teksKaya(x); }).join('<br>'); };
  return soal.map(function (s, i) {
    var st = s.skor === null ? 'pb-netral' : s.skor >= 1 ? 'pb-benar' : s.skor > 0 ? 'pb-sebagian' : 'pb-salah';
    var lbl = s.skor === null ? 'Tidak dinilai otomatis' : s.skor >= 1 ? 'Benar' : s.skor > 0 ? 'Sebagian benar · ' + pecahanSkor(s.skor) + ' dari poin soal' : (s.jawaban ? 'Salah' : 'Tidak dijawab');
    return '<div class="kartu pb-soal ' + st + '"><div class="pb-kepala"><span class="pb-no">' + (i + 1) + '</span><span class="pb-status">' + lbl + '</span></div>' +
      '<div class="pb-teks teks-soal">' + teks(s.teks) + '</div>' +
      '<div class="pb-baris"><small>' + label + '</small><div>' + (s.jawaban ? teks(s.jawaban) : '<i class="hint">tidak dijawab</i>') + '</div></div>' +
      (s.kunci && !(s.skor >= 1) ? '<div class="pb-baris pb-kunci"><small>Kunci jawaban</small><div>' + teks(s.kunci) + '</div></div>' : '') +
      (s.pembahasan ? '<div class="pb-baris pb-bahas"><small>Pembahasan</small><div>' + teks(s.pembahasan) + '</div></div>' : '') + '</div>';
  }).join('');
}
/** Pilihan pengerjaan: "Ke-1 · 75" "Ke-2 · 100". */
function htmlPilihKe(list, aktif) {
  if (!list || list.length < 2) return '';
  return '<div class="pb-pilih">' + list.map(function (c) { return '<button data-ke="' + c.ke + '" class="' + (+c.ke === +aktif ? 'on' : '') + '">Ke-' + c.ke + ' · ' + fNilai(c.nilai) + '</button>'; }).join('') + '</div>';
}
function lembarPembahasan(pid, u) {
  lembar({ judul: 'Pembahasan', lebar: true, isi: '<div class="memuat" style="min-height:30vh"><div><div class="spin"></div>Memuat pembahasan…</div></div>',
    kaki: '<button class="btn btn-utama btn-blok" data-batal>Tutup</button>',
    pasang: function (l) {
      var muat = function (ke) {
        call('tesPembahasan', { pid: pid, unitId: u.id, ke: ke }).then(function (d) {
          var benar = d.soal.filter(function (s) { return s.skor !== null && s.skor >= 1; }).length, dinilai = d.soal.filter(function (s) { return s.skor !== null; }).length;
          var akhir = !d.percobaan || !d.percobaan.length || +d.percobaan[d.percobaan.length - 1].ke === +d.ke;
          l.$('.lembar-kepala h3').textContent = 'Pembahasan · ' + d.nama;
          l.$('.lembar-isi').innerHTML = htmlPilihKe(d.percobaan, d.ke) +
            '<div class="pb-ringkas"><div><small>Pengerjaan ke-' + d.ke + '</small><b>' + fNilai(d.nilai) + '</b></div><div><small>Benar</small><b>' + benar + '<span>/' + dinilai + '</span></b></div>' +
              (d.terbaik !== null && d.terbaik !== undefined ? '<div><small>Nilai tertinggi</small><b>' + fNilai(d.terbaik) + '</b></div>' : '') + '</div>' +
            '<p class="hint" style="margin:10px 2px 14px">' + (d.habisWaktu ? 'Waktu pengerjaan ini habis sebelum jawaban terkirim. ' : '') + (akhir ? 'Yang ditampilkan adalah jawaban pada pengerjaan terakhir' + (d.percobaan && d.percobaan.length > 1 ? '; ketuk pengerjaan lain di atas untuk melihatnya' : '') + '. ' : 'Ini jawaban pengerjaan ke-' + d.ke + '. ') + 'Pakai untuk muraja\'ah' + (d.sisa ? ', lalu ulangi bila masih ada kesempatan' : '') + '.</p>' +
            htmlSoalBahas(d.soal, 'Jawaban Anda');
          l.$$('[data-ke]').forEach(function (b) { b.onclick = function () { l.$('.lembar-isi').style.opacity = '.5'; muat(+b.dataset.ke); }; });
          l.$('.lembar-isi').style.opacity = ''; l.$('.lembar-isi').scrollTop = 0;
        }, function (e) { l.$('.lembar-isi').style.opacity = ''; l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
      };
      muat();
    } });
}
/** Admin: jawaban satu peserta untuk satu tes, semua pengerjaan (dari detail peserta → Nilai tes). */
/** saatReset (opsional): tampilkan tombol hapus pengerjaan terakhir; dipanggil setelah berhasil. */
function lembarJawabanPeserta(pid, unitId, namaPeserta, saatReset) {
  lembar({ judul: 'Jawaban peserta', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:30vh"><div><div class="spin"></div>Memuat jawaban…</div></div>',
    kaki: (saatReset ? '<button class="btn btn-garis" data-reset disabled>' + ik('ulang', 'mini') + 'Reset</button>' : '') + '<button class="btn btn-utama" data-batal>Tutup</button>',
    pasang: function (l) {
      call('adminJawabanPeserta', { pid: pid, unitId: unitId }).then(function (d) {
        var gambar = function (ke) {
          var c = d.percobaan.filter(function (x) { return x.ke === ke; })[0] || d.percobaan[d.percobaan.length - 1];
          var benar = c.soal.filter(function (s) { return s.skor !== null && s.skor >= 1; }).length, dinilai = c.soal.filter(function (s) { return s.skor !== null; }).length;
          l.$('.lembar-kepala h3').textContent = d.nama + ' · ' + namaPeserta;
          l.$('.lembar-isi').innerHTML = htmlPilihKe(d.percobaan, c.ke) +
            '<div class="pb-ringkas"><div><small>Pengerjaan ke-' + c.ke + '</small><b>' + fNilai(c.nilai) + '</b></div><div><small>Benar</small><b>' + benar + '<span>/' + dinilai + '</span></b></div>' +
              (c.durasi ? '<div><small>Durasi</small><b>' + fDurasi(c.durasi * 1000) + '</b></div>' : '') + '</div>' +
            '<p class="hint" style="margin:10px 2px 14px">' + (c.waktu ? 'Dikirim ' + h(fTglJam(c.waktu)) + '. ' : '') + (c.habisWaktu ? 'Waktu habis sebelum jawaban terkirim, nilai 0. ' : '') + 'Jawaban isian yang bisa ditoleransi diterima lewat tab Alat → Periksa jawaban isian.</p>' +
            htmlSoalBahas(c.soal, 'Jawaban peserta');
          l.$$('[data-ke]').forEach(function (b) { b.onclick = function () { gambar(+b.dataset.ke); l.$('.lembar-isi').scrollTop = 0; }; });
        };
        var akhir = d.percobaan[d.percobaan.length - 1], br = l.$('[data-reset]');
        gambar(akhir.ke);
        if (br) { br.disabled = false; br.onclick = function () {
          konfirmasi({ judul: 'Reset ' + h(d.nama) + '?', pesan: 'Pengerjaan terakhir (nilai ' + fNilai(akhir.nilai) + ') dihapus. Peserta mendapat satu kesempatan lagi.', ya: 'Reset', bahaya: true }).then(function (y) {
            if (y) proses(br, function () { return call('adminResetTes', { pid: pid, unitId: unitId }); }).then(function () { l.tutup(true); saatReset('Pengerjaan terakhir dihapus'); }, function () {});
          });
        }; }
      }, function (e) { l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.pb-ringkas{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));background:#fff;border:1px solid var(--garis);border-radius:14px;overflow:hidden}' +
    '.pb-ringkas>div{padding:12px 14px;display:flex;flex-direction:column}.pb-ringkas>div+div{border-left:1px solid #EEF1F5}.pb-ringkas small{font-size:12px;color:var(--muted)}' +
    '.pb-ringkas b{font-size:22px;font-weight:600}.pb-ringkas b span{font-size:14px;color:var(--muted);font-weight:500}' +
    '.pb-soal{margin-bottom:10px;box-shadow:none;border:1px solid var(--garis)}.pb-kepala{display:flex;align-items:center;gap:10px;margin-bottom:8px}' +
    '.pb-no{width:26px;height:26px;border-radius:8px;background:#F1F4F8;display:grid;place-items:center;font-size:12.5px;font-weight:600;color:#4A5570}' +
    '.pb-status{font-size:12px;font-weight:600}.pb-benar .pb-status{color:#2F7A55}.pb-salah .pb-status{color:var(--merah)}.pb-sebagian .pb-status{color:#B85C00}.pb-netral .pb-status{color:var(--muted)}' +
    '.pb-teks{margin-bottom:10px}.pb-baris{padding:8px 0;border-top:1px solid #EEF1F5}.pb-baris small{display:block;font-size:11.5px;color:var(--muted);margin-bottom:2px}' +
    '.pb-pilih{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.pb-pilih button{border:1px solid var(--garis);background:#fff;border-radius:99px;padding:6px 12px;font:inherit;font-size:13px;font-weight:500;color:var(--ink);cursor:pointer}' +
    '.pb-pilih button.on{background:var(--hijau);border-color:var(--hijau);color:#fff}' +
    '.pb-kunci div{color:#2F7A55;font-weight:500}.pb-salah .pb-baris:not(.pb-kunci):not(.pb-bahas) div{color:var(--merah)}';
  document.head.appendChild(st);
})();
