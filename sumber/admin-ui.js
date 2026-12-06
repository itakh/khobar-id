
/* ================= tampilan admin baru · tahap 1 (usulan desain 6 Des 2026, docs/desain-admin) =================
   Menu admin: Beranda · Kelas · Peserta · Lainnya. Testimoni dan Pengaturan pindah ke dalam "Lainnya".
   Tahap berikut (lihat docs/desain-admin/README.md): menu Angkatan terpisah + Beranda "hari ini". */
IK.grup = IK.grup || '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.6-3 3-5 6-5s5.4 2 6 5"/><path d="M15.5 5.5a3.2 3.2 0 0 1 0 6.2M17.5 14.6c1.8.7 3 2.4 3.5 4.9"/>';
IK.luar = IK.luar || '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>';
IK.kanan = IK.kanan || '<path d="m9 6 6 6-6 6"/>';
var SUB_LAINNYA = { sertifikat: 'Pengaturan', testimoni: 'Testimoni & donasi' };
menuSaya = (function (asli) {
  return function () {
    if (!isAdmin()) return asli();
    return [{ id: 'beranda', t: 'Angkatan', i: 'home', pendek: 'Beranda' }, { id: 'kelas', t: 'Kelas & Materi', i: 'buku', pendek: 'Kelas' },
      { id: 'peserta', t: 'Peserta & Alumni', i: 'grup', pendek: 'Peserta' }, { id: 'lainnya', t: 'Lainnya', i: 'lain' }];
  };
})(menuSaya);
render = (function (asli) {
  return function () {
    asli();
    if (!isAdmin() || !SUB_LAINNYA[S.view]) return;
    $$('[data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === 'lainnya'); });
    var h1 = $('.topbar h1'); if (h1) h1.textContent = SUB_LAINNYA[S.view];
  };
})(render);
/* Pengaturan & Testimoni dibuka dari Lainnya: diberi tombol kembali. */
['sertifikat', 'testimoni'].forEach(function (v) {
  var asli = VIEW[v];
  VIEW[v] = function (el) {
    if (!isAdmin() || el.id === 'isi-sub') return asli(el);
    el.innerHTML = '<button class="btn btn-teks btn-kecil" id="b-ke-lainnya" style="margin:-4px 0 6px -8px">' + ik('kiri', 'mini') + 'Lainnya</button><div id="isi-sub"></div>';
    $('#b-ke-lainnya', el).onclick = function () { buka('lainnya'); };
    asli($('#isi-sub', el));
  };
});
VIEW.lainnya = function (el) {
  var saya = S.boot.saya, url = (S.adminRingkas || {}).urlSheet;
  var baris = function (id, ikon, judul, sub, kanan) {
    return '<button class="adm-baris" data-ln="' + id + '"><span class="adm-kotak">' + ik(ikon) + '</span><span class="adm-baris-isi"><b>' + judul + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (kanan || ik('kanan', 'mini')) + '</button>';
  };
  el.innerHTML =
    '<button class="kartu adm-profil" data-ln="akun"><div class="avatar ' + (saya.jk === 'P' ? '' : 'm') + '" style="width:46px;height:46px">' + h(inisial(saya.nama)) + '</div>' +
      '<span class="adm-baris-isi"><b style="font-size:16px">' + h(saya.nama) + '</b><small>Admin · ' + h(fWa(saya.wa || '')) + '</small></span><span class="hint">Akun saya</span>' + ik('kanan', 'mini') + '</button>' +
    '<p class="adm-label">Umpan balik</p><div class="kartu adm-grup">' + baris('testimoni', 'bintang', 'Testimoni &amp; donasi', 'Penilaian, testimoni, saran, donasi') + '</div>' +
    '<p class="adm-label">Pengaturan</p><div class="kartu adm-grup">' +
      baris('sert', 'piagam', 'Sertifikat', 'Lembaga, tanda tangan, stempel') +
      baris('bayar', 'kartu', 'Pembayaran &amp; kontak', 'Rekening, QRIS, donasi, media sosial, saluran, panduan') +
      baris('wa', 'pesan', 'Template pesan WA', 'Teks tombol pengingat WA') + '</div>' +
    (url ? '<p class="adm-label">Data</p><div class="kartu adm-grup"><a class="adm-baris" href="' + h(url) + '" target="_blank" rel="noopener"><span class="adm-kotak">' + ik('tabel') + '</span><span class="adm-baris-isi"><b>Google Sheet data</b><small>Cadangan; semua pengaturan sudah bisa dari aplikasi</small></span>' + ik('luar', 'mini') + '</a></div>' : '') +
    '<div class="kartu adm-grup" style="margin-top:14px"><button class="adm-baris" data-ln="keluar"><span class="adm-kotak" style="background:var(--merah-muda);color:var(--merah)">' + ik('keluar') + '</span><span class="adm-baris-isi"><b style="color:var(--merah)">Keluar</b></span></button></div>' +
    '<p class="hint" style="text-align:center;margin-top:14px">' + h(S.boot.aplikasi) + ' · versi ' + h(S.boot.versi) + '</p>';
  $$('[data-ln]', el).forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.ln;
      if (id === 'keluar') return tanyaKeluar();
      if (id === 'testimoni') return buka('testimoni');
      S.tabAtur = id; buka('sertifikat');
    };
  });
};
(function () {
  var st = document.createElement('style');
  st.textContent = '.adm-label{font-size:11px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin:16px 4px 6px}' +
    '.adm-grup{padding:0;overflow:hidden}.adm-baris{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:12px 16px;background:none;border:0;text-align:left;font-family:inherit;color:var(--ink);cursor:pointer}' +
    '.adm-baris+.adm-baris{border-top:1px solid #EEF1F5}.adm-baris>.i:last-child{color:var(--muted)}.adm-baris:hover{background:#FAFBFD}' +
    '.adm-kotak{width:36px;height:36px;border-radius:10px;background:#F1F4F8;display:grid;place-items:center;flex:none}' +
    '.adm-baris-isi{flex:1;min-width:0;display:flex;flex-direction:column}.adm-baris-isi b{font-weight:500;font-size:14px;line-height:1.35}.adm-baris-isi small{font-size:12px;color:var(--muted);line-height:1.4}' +
    '.adm-profil{display:flex;align-items:center;gap:14px;width:100%;text-align:left;font-family:inherit;color:var(--ink);cursor:pointer}';
  document.head.appendChild(st);
})();
