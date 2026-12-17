/* ================= hemat permintaan =================
   Saat aplikasi dibuka, bootstrap sudah membawa isi Beranda. Permintaan `beranda` yang menyusul dalam beberapa detik
   memakai hasil itu, jadi server tidak mengerjakan hal yang sama dua–tiga kali. Hasil itu dibuang begitu ada tindakan lain
   yang bisa mengubah data, sesudah 2,5 detik, atau bila akun/pendaftarannya berbeda. */
var BR_SEGAR = null;
call = (function (asli) {
  var AMAN = { bootstrap: 1, beranda: 1, online: 1, status: 1, peringkat: 1, riwayat: 1, materiBuka: 1, audioAmbil: 1, bukuInfo: 1 };
  return function (aksi, data) {
    if (!AMAN[aksi]) BR_SEGAR = null;
    if (aksi === 'bootstrap' && data && data.beranda) {
      var p = asli(aksi, data), x = { token: S.token, t: 0, teks: '' };
      x.janji = p.then(function (b) { x.t = Date.now(); x.teks = b && b.beranda ? JSON.stringify(b.beranda) : ''; }, function () { if (BR_SEGAR === x) BR_SEGAR = null; });
      BR_SEGAR = x;
      return p;
    }
    if (aksi === 'beranda' && BR_SEGAR && BR_SEGAR.token === S.token) {
      var y = BR_SEGAR;
      return y.janji.then(function () {
        if (BR_SEGAR === y && y.teks && Date.now() - y.t < 2500) { var d = JSON.parse(y.teks); if (d.id === data.pid) return d; }
        return asli(aksi, data);
      });
    }
    return asli(aksi, data);
  };
})(call);
