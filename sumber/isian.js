/* ================= periksa jawaban isian (admin) =================
   Dibuka dari Dashboard angkatan → Lainnya. Per tes → per soal: daftar jawaban berbeda yang dinilai salah.
   "Terima" menambahkan jawaban itu ke kunci; server menilai ulang semua peserta (adminIsianTerima). */
function lembarIsianDaftar(a, segarkan) {
  var berubah = false;
  lembar({ judul: 'Periksa jawaban isian', lebar: true, isi: '<div class="memuat" style="min-height:24vh"><div><div class="spin"></div>Mengumpulkan jawaban peserta…</div></div>',
    kaki: '<button class="btn btn-utama btn-blok" data-batal>Tutup</button>',
    saatTutup: function () { if (berubah && segarkan) segarkan(); },
    pasang: function (l) {
      var muat = function () {
        call('adminIsianDaftar', { kelasId: a.kelasId }).then(function (list) {
          l.$('.lembar-isi').innerHTML = '<p class="hint" style="margin:0 2px 12px">Hanya soal isian yang bisa ditoleransi. Jawaban yang Ustadz terima masuk ke kunci, lalu nilai semua peserta yang menjawab sama dihitung ulang.</p>' +
            (list.length ? '<div class="isn-daftar">' + list.map(function (t) {
              return '<button class="isn-tes" data-u="' + h(t.unitId) + '"><span><b>' + h(t.nama) + '</b><small>' + (t.judul && t.judul !== t.nama ? h(t.judul) + ' · ' : '') + t.soal + ' soal isian</small></span>' +
                (t.perlu ? '<span class="isn-angka">' + t.perlu + '<small>perlu dicek</small></span>' : '<span class="isn-bersih">' + ik('centang', 'mini') + '</span>') + '</button>';
            }).join('') + '</div>' : kosongHtml('kartu', 'Belum ada soal isian', 'Tes di kelas ini belum memakai soal isian.'));
          l.$$('[data-u]').forEach(function (b) { b.onclick = function () { lembarIsianTes(b.dataset.u, function () { berubah = true; muat(); }); }; });
        }, function (e) { l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
      };
      muat();
    } });
}
function lembarIsianTes(unitId, saatBerubah) {
  var berubah = false;
  lembar({ judul: 'Jawaban isian', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:24vh"><div><div class="spin"></div>Memuat…</div></div>',
    kaki: '<button class="btn btn-utama btn-blok" data-batal>Selesai</button>',
    saatTutup: function () { if (berubah && saatBerubah) saatBerubah(); },
    pasang: function (l) {
      var gambar = function (d) {
        l.$('.lembar-kepala h3').textContent = d.nama;
        l.$('.lembar-isi').innerHTML = d.soal.map(function (s) {
          return '<div class="kartu isn-soal"><div class="isn-kepala"><span class="pb-no">' + s.no + '</span><div class="teks-soal">' + teksKaya(s.teks) + '</div></div>' +
            '<small class="isn-lbl">Jawaban yang diterima</small><div class="isn-kunci">' + s.kunci.map(function (k, i) {
              return '<span class="isn-chip">' + teksKaya(k) + (i ? '<button data-batal-k="' + h(s.id) + '" data-j="' + h(k) + '" aria-label="Batalkan">' + ik('x', 'mini') + '</button>' : '') + '</span>';
            }).join('') + '</div>' +
            (s.salah.length ? '<small class="isn-lbl">Dinilai salah</small>' + s.salah.map(function (x, i) {
              return '<div class="isn-baris"><div class="isn-j">' + teksKaya(x.jawaban) + (x.variasi ? '<small>+' + x.variasi + ' variasi penulisan</small>' : '') + '</div>' +
                '<span class="isn-n">' + x.peserta + ' peserta</span><button class="btn btn-garis btn-kecil" data-terima="' + h(s.id) + '" data-i="' + i + '">' + ik('centang', 'mini') + 'Terima</button></div>';
            }).join('') : '<p class="hint" style="margin-top:8px">Tidak ada jawaban salah untuk soal ini.</p>') + '</div>';
        }).join('') || kosongHtml('kartu', 'Tidak ada soal isian', '');
        var cari = function (id) { return d.soal.filter(function (s) { return s.id === id; })[0]; };
        var kirim = function (btn, data, pesanOk) {
          proses(btn, function () { return call('adminIsianTerima', data); }).then(function (r) {
            berubah = true; d.soal = r.soal; gambar(d);
            toast(pesanOk + (r.percobaan ? ' ' + r.percobaan + ' nilai diperbarui (' + r.peserta + ' peserta).' : ''), 'sukses');
          }, function () {});
        };
        l.$$('[data-terima]').forEach(function (b) {
          b.onclick = function () {
            var s = cari(b.dataset.terima), x = s.salah[+b.dataset.i];
            konfirmasi({ judul: 'Terima sebagai benar?', pesan: '<span class="isn-konf">' + teksKaya(x.jawaban) + '</span>Jawaban ini masuk ke kunci soal ' + s.no + '. Nilai ' + x.peserta + ' peserta yang menjawab sama dihitung ulang, begitu juga peserta yang mengerjakan nanti.', ya: 'Terima' }).then(function (y) {
              if (y) kirim(b, { unitId: unitId, soalId: s.id, jawaban: x.jawaban }, 'Jawaban diterima.');
            });
          };
        });
        l.$$('[data-batal-k]').forEach(function (b) {
          b.onclick = function () {
            var s = cari(b.dataset.batalK);
            konfirmasi({ judul: 'Batalkan jawaban ini?', pesan: '<span class="isn-konf">' + teksKaya(b.dataset.j) + '</span>Jawaban ini dikeluarkan dari kunci soal ' + s.no + ' dan nilai peserta yang menjawabnya dihitung ulang.', ya: 'Batalkan', bahaya: true }).then(function (y) {
              if (y) kirim(b, { unitId: unitId, soalId: s.id, jawaban: b.dataset.j, batal: true }, 'Jawaban dibatalkan.');
            });
          };
        });
      };
      call('adminIsianSoal', { unitId: unitId }).then(gambar, function (e) { l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.isn-daftar{background:#fff;border:1px solid var(--garis);border-radius:14px;overflow:hidden}' +
    '.isn-tes{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:none;border:0;text-align:left;font:inherit;color:inherit;cursor:pointer}' +
    '.isn-tes+.isn-tes{border-top:1px solid #EEF1F5}.isn-tes b{display:block;font-weight:600}.isn-tes small{display:block;font-size:12px;color:var(--muted)}' +
    '.isn-angka{font-weight:600;font-size:18px;text-align:right;line-height:1.1}.isn-angka small{display:block;font-size:11px;font-weight:500;color:var(--muted)}.isn-bersih{color:#2F7A55}' +
    '.isn-soal{margin-bottom:10px;box-shadow:none;border:1px solid var(--garis)}.isn-kepala{display:flex;gap:10px;align-items:flex-start;margin-bottom:10px}.isn-kepala .pb-no{flex:none}' +
    '.isn-lbl{display:block;font-size:11.5px;color:var(--muted);margin:10px 0 4px}.isn-kunci{display:flex;flex-wrap:wrap;gap:6px}' +
    '.isn-chip{display:inline-flex;align-items:center;gap:2px;padding:3px 10px;border-radius:999px;background:#F1F4F8;font-weight:500}' +
    '.isn-chip button{border:0;background:none;padding:2px;margin-right:-6px;color:var(--muted);cursor:pointer;display:grid;place-items:center}' +
    '.isn-baris{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #EEF1F5}.isn-j{flex:1;min-width:0;word-break:break-word}.isn-j small{display:block;font-size:11.5px;color:var(--muted)}' +
    '.isn-j .ar-i,.isn-chip .ar-i,.isn-konf .ar-i{font-family:var(--font-arab);font-size:calc(var(--skala-arab) * 1em);line-height:1.5}.isn-j span[dir]{text-align:left}' +
    '.isn-n{font-size:12px;color:var(--muted);white-space:nowrap}.isn-konf{display:block;font-size:17px;font-weight:600;color:var(--teks,#1E2A44);margin-bottom:8px}';
  document.head.appendChild(st);
})();
