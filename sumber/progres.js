/* ================= progres per bab (admin) =================
   Dashboard angkatan → pil "Progres bab". Satu baris per bab (simak, tes, rata-rata nilai);
   ketuk baris → daftar yang belum, dengan tombol WA (lembarIngatkan, wa.js). Data: adminProgresBab. */
function lembarProgresBab(a, d) {
  lembar({ judul: 'Progres per bab', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:24vh"><div><div class="spin"></div>Menghitung progres…</div></div>',
    kaki: '<button class="btn btn-utama btn-blok" data-batal>Tutup</button>',
    pasang: function (l) { isiProgresBab(l.$('.lembar-isi'), a, d, function (N) { l.$('.lembar-kepala h3').textContent = 'Progres per bab · ' + N + ' peserta'; }); } });
}
/** Isi progres per bab ke sebuah wadah (dipakai lembar lama dan tab "Progres" di halaman angkatan). */
function isiProgresBab(box, a, d, judul) {
      call('adminProgresBab', { id: a.id }).then(function (r) {
        var N = r.jumlah || 0, pct = function (n) { return N ? Math.round(n * 100 / N) : 0; };
        var angka = function (lbl, n) { return '<span class="pg-a"><small>' + lbl + '</small><b>' + n + '</b></span>'; };
        if (judul) judul(N);
        box.innerHTML = '<p class="hint" style="margin:0 2px 12px">Simak = materi ditandai selesai. Tes = tes sudah dikerjakan minimal sekali. Rata-rata memakai nilai tertinggi tiap peserta. Ketuk baris untuk melihat siapa yang belum.</p>' +
          '<div class="pg-daftar">' + r.baris.map(function (b, i) {
            var tes = b.tes || { n: 0, rata: null, belum: [] }, mat = b.materi;
            if (!b.terbuka) return '<div class="pg-baris pg-tutup"><div class="pg-kepala"><b>' + h(b.nama) + '</b><span class="hint">' + (b.buka ? 'terbuka ' + h(b.buka.replace(/ WIB$/, '')) : 'belum terbuka') + '</span></div></div>';
            return '<button class="pg-baris" data-i="' + i + '"><div class="pg-kepala"><b>' + h(b.nama) + '</b>' + ik('kanan', 'mini') + '</div>' +
              (b.judul && b.judul !== b.nama ? '<div class="pg-judul">' + teksKaya(b.judul) + '</div>' : '') +
              '<div class="pg-angka">' + (mat ? angka('Simak', mat.n) : '') + angka('Tes', tes.n) + angka('Rata-rata', tes.rata === null ? '–' : fNilai(tes.rata)) + '</div>' +
              '<div class="pg-bar">' + (mat ? '<i class="s" style="width:' + pct(mat.n) + '%"></i>' : '') + '<i class="t" style="width:' + pct(tes.n) + '%"></i></div></button>';
          }).join('') + '</div>' +
          '<div class="pg-ket"><span><i class="s"></i>simak</span><span><i class="t"></i>tes</span></div>';
        $$('[data-i]', box).forEach(function (btn) { btn.onclick = function () { lembarBelumBab(a, d, r.baris[+btn.dataset.i]); }; });
      }, function (e) { box.innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
}
function lembarBelumBab(a, d, b) {
  var peta = {}; d.peserta.forEach(function (p) { peta[p.pid] = p; });
  var kelompok = [];
  if (b.materi) kelompok.push({ judul: 'Belum menyimak materi', jenis: 'tertinggal', ids: b.materi.belum });
  if (b.tes) kelompok.push({ judul: b.materi ? 'Sudah menyimak, belum tes' : 'Belum mengerjakan', jenis: b.jenis === 'bab' ? 'tes_harian' : b.jenis, ids: b.tes.belum });
  var gambar = function (l) {
    l.$('.lembar-isi').innerHTML = kelompok.map(function (k) {
      var list = k.ids.map(function (id) { return peta[id]; }).filter(Boolean).sort(function (x, y) { return x.nama < y.nama ? -1 : 1; });
      return '<p class="adm-label" style="margin:4px 2px 6px">' + h(k.judul) + ' · ' + list.length + '</p>' +
        (list.length ? '<div class="kartu adm-grup" style="margin-bottom:14px">' + list.map(function (p) {
          var sudah = store.get(kunciKirim(p.pid, k.jenis));
          return '<div class="pg-orang' + (sudah ? ' sudah' : '') + '"><span><b>' + h(p.nama) + '</b><small>' + (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') + (p.babTerakhir ? ' · sampai Bab ' + p.babTerakhir : ' · belum mulai') + (sudah ? ' · sudah di-WA hari ini' : '') + '</small></span>' +
            (p.waTidakAktif ? '<span class="hint">WA nonaktif</span>' : '<button class="btn btn-wa btn-kecil" data-wa="' + p.pid + '" data-j="' + k.jenis + '">' + ik('pesan', 'mini') + (sudah ? 'Lagi' : 'WA') + '</button>') + '</div>';
        }).join('') + '</div>' : '<p class="hint" style="margin:0 2px 14px">Tidak ada. Alhamdulillah.</p>');
    }).join('') + '<p class="hint" style="margin:0 2px">Kirim seperlunya, jangan terlalu banyak dalam satu jam agar nomor tidak dibatasi WhatsApp.</p>';
    l.$$('[data-wa]').forEach(function (btn) { btn.onclick = function () { lembarIngatkan(peta[btn.dataset.wa], a, d.template, btn.dataset.j, function () { gambar(l); }); }; });
  };
  lembar({ judul: b.nama + ' · belum', lebar: true, tanpaFokus: true, isi: '', kaki: '<button class="btn btn-utama btn-blok" data-batal>Kembali</button>', pasang: gambar });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.pg-daftar{background:#fff;border:1px solid var(--garis);border-radius:14px;overflow:hidden}' +
    '.pg-baris{display:block;width:100%;padding:12px 14px;background:none;border:0;text-align:left;font:inherit;color:inherit;cursor:pointer}.pg-baris+.pg-baris{border-top:1px solid #EEF1F5}' +
    'button.pg-baris:hover{background:#FAFBFD}.pg-kepala{display:flex;justify-content:space-between;align-items:center;gap:8px}.pg-kepala b{font-weight:600;white-space:nowrap}.pg-kepala .hint{text-align:right}.pg-kepala .i{color:var(--muted)}' +
    '.pg-tutup{padding:10px 14px}.pg-tutup b{color:var(--muted);font-weight:500}.pg-judul{font-size:12.5px;color:var(--muted);margin-top:1px}' +
    '.pg-judul .ar-i{font-family:var(--font-arab);font-size:calc(var(--skala-arab) * 1em)}' +
    '.pg-angka{display:flex;gap:18px;margin:8px 0 8px}.pg-a small{display:block;font-size:11px;color:var(--muted)}.pg-a b{font-size:16px;font-weight:600}' +
    '.pg-bar{position:relative;height:6px;border-radius:99px;background:#EEF1F5;overflow:hidden}.pg-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:99px}' +
    '.pg-bar i.s,.pg-ket i.s{background:var(--hijau-muda);box-shadow:inset 0 0 0 1px #BFE3D2}.pg-bar i.t,.pg-ket i.t{background:var(--hijau)}' +
    '.pg-ket{display:flex;gap:14px;justify-content:flex-end;margin:8px 2px 0;font-size:11.5px;color:var(--muted)}.pg-ket i{display:inline-block;width:14px;height:6px;border-radius:99px;margin-right:5px;vertical-align:middle}' +
    '.pg-orang{display:flex;align-items:center;gap:10px;padding:10px 14px}.pg-orang+.pg-orang{border-top:1px solid #EEF1F5}.pg-orang>span:first-child{flex:1;min-width:0}' +
    '.pg-orang b{display:block;font-weight:600}.pg-orang small{display:block;font-size:12px;color:var(--muted)}.pg-orang.sudah{opacity:.55}';
  document.head.appendChild(st);
})();
