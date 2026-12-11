/* ================= peserta online =================
   Satu baris kecil di Beranda peserta (di atas kartu Hari ini) dan Beranda admin.
   Peserta: angka + tingkat (Sepi / Sedang ramai / Ramai). Admin: bisa diketuk → daftar nama.
   Data dari aksi `online` (Kode.gs), diambil paling sering sekali per menit. */
var ONLINE_TEKS = { sepi: 'Sepi', sedang: 'Sedang ramai', ramai: 'Ramai, coba lagi nanti' };
function barOnline() { return '<div id="online-bar"></div>'; }
function isiOnline(el) {
  var box = $('#online-bar', el); if (!box) return;
  var gambar = function (o) {
    if (!document.body.contains(box)) return;
    var admin = isAdmin(), isi = '<span class="on-titik on-' + o.tingkat + '"></span><span><b>' + o.n + '</b> peserta online · ' + h(ONLINE_TEKS[o.tingkat] || '') + '</span>';
    box.innerHTML = admin ? '<button class="on-bar ketuk" id="b-online">' + isi + ik('kanan', 'mini') + '</button>' : '<div class="on-bar">' + isi + '</div>';
    if (admin) $('#b-online', box).onclick = function () { lembarOnline(); };
  };
  if (S.online && Date.now() - S.online.t < 60000) return gambar(S.online.o);
  call('online', {}).then(function (o) { S.online = { t: Date.now(), o: o }; gambar(o); }, function () {});
}
function lembarOnline() {
  var gambar = function (l, o) {
    var list = o.list || [], nP = list.filter(function (p) { return p.jk === 'P'; }).length;
    l.$('.lembar-kepala h3').textContent = o.n + ' peserta online';
    l.$('.lembar-isi').innerHTML = '<p class="hint" style="margin:0 2px 12px">Membuka aplikasi dalam 5 menit terakhir · ' + (list.length - nP) + ' ikhwan · ' + nP + ' akhawat. Sepi di bawah 50, ramai mulai 100.</p>' +
      (list.length ? '<div class="kartu adm-grup">' + list.map(function (p) {
        var m = Math.max(0, Math.floor((Date.now() - p.waktu) / 60000));
        return '<div class="pg-orang"><span><b>' + h(p.nama) + '</b><small>' + (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') + '</small></span><span class="hint">' + (m ? m + ' mnt lalu' : 'baru saja') + '</span></div>';
      }).join('') + '</div>' : '<p class="hint" style="margin:6px 2px">Belum ada peserta yang online.</p>');
  };
  lembar({ judul: 'Peserta online', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:20vh"><div><div class="spin"></div>Memuat…</div></div>',
    kaki: '<button class="btn btn-utama btn-blok" data-batal>Tutup</button>',
    pasang: function (l) {
      call('online', {}).then(function (o) { S.online = { t: Date.now(), o: o }; gambar(l, o); }, function (e) { l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '#online-bar:empty{display:none}#online-bar{margin:0 0 10px}' +
    '.on-bar{display:flex;align-items:center;gap:8px;width:100%;padding:2px 4px;background:none;border:0;font:inherit;font-size:13px;color:var(--muted);text-align:left}' +
    '.on-bar b{color:var(--teks,#1F2937);font-weight:600}button.on-bar{cursor:pointer}button.on-bar .i{margin-left:auto}' +
    '.on-titik{width:8px;height:8px;border-radius:50%;flex:none}.on-sepi{background:#2E9E6A}.on-sedang{background:#E39B2D}.on-ramai{background:#D2463C}';
  document.head.appendChild(st);
})();
