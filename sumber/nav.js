
/* ================= tombol kembali HP ================= */
/* Chrome di Android melewati entri riwayat yang dibuat tanpa sentuhan pengguna, sehingga tombol kembali
   langsung menutup aplikasi. Karena itu entri baru hanya dibuat sesudah pengguna menyentuh layar:
   Lapisan yang belum punya entri dibuatkan pada sentuhan berikutnya. */
RW.sentuh = false;
['pointerup', 'touchend', 'mousedown', 'keydown'].forEach(function (ev) {
  document.addEventListener(ev, function () { RW.sentuh = true; setTimeout(rwPastikan, 400); }, true);
});
/* Tiap pembukaan aplikasi punya penanda sendiri, supaya entri riwayat dari sebelum muat ulang tidak terbaca sebagai "maju". */
RW.sesi = Math.random().toString(36).slice(2, 8);
try { history.replaceState({ kh: 0, s: RW.sesi }, '', location.pathname + location.search); } catch (e) {}
function rwPush() {
  RW.pos++; RW.sentuh = false;
  try { history.pushState({ kh: RW.pos, s: RW.sesi }, '', '#v' + RW.pos); } catch (e) {}
}
var rwUbahAsli = rwUbah;
rwUbah = function (st) { rwUbahAsli(st && st.s === RW.sesi ? st : { kh: 0 }); };
/* Entri paling bawah hanya dibuat sesudah sentuhan, jadi tidak pernah dilewati Chrome; entri di atasnya boleh
   menyusul sekaligus (kalaupun Chrome melompatinya, tetap mendarat di dalam aplikasi). */
function rwPastikan() { if (!RW.siap || !RW.sentuh) return; while (RW.pos < rwDalam()) rwPush(); }

/* ================= salinan materi & audio di HP ================= */
/* Ringkasan bab yang pernah dibuka langsung tampil dari HP (diperbarui diam-diam di belakang).
   Audio yang sudah pernah diputar disimpan di HP, jadi pemutaran berikutnya tidak mengunduh ulang. */
var callAsli = call, AUDIO_VER = {}, SEGAR_MATERI = {}, CACHE_AUDIO = 'khobar-audio-kelas-online';
function kunciMateri(d) { return 'kh_c_materi|' + d.pid + '|' + d.unitId; }
function kunciAudio(unitId) { return new URL('__audio/' + encodeURIComponent(unitId) + '?v=' + (AUDIO_VER[unitId] || ''), location.href).href; }
call = function (aksi, data) {
  if (aksi === 'materiBuka') {
    var k = kunciMateri(data), lokal = ambilLokal(k);
    var segar = callAsli(aksi, data).then(function (m) { taruhLokal(k, m); if (m.audioVer) AUDIO_VER[data.unitId] = m.audioVer; return m; });
    SEGAR_MATERI[data.unitId] = segar;
    if (lokal) { segar.catch(function () {}); if (lokal.audioVer) AUDIO_VER[data.unitId] = lokal.audioVer; return Promise.resolve(lokal); }
    return segar;
  }
  if (aksi === 'materiSelesai') return callAsli(aksi, data).then(function (r) {
    var k = kunciMateri(data), lokal = ambilLokal(k); if (lokal) { lokal.selesai = true; taruhLokal(k, lokal); } return r;
  });
  if (aksi === 'audioAmbil' && window.caches) {
    /* Tunggu versi audio terbaru dari server dulu: salinan materi di HP bisa membawa versi lama (audio sudah diganti admin). */
    var tunggu = SEGAR_MATERI[data.unitId] ? SEGAR_MATERI[data.unitId].catch(function () { return null; }) : Promise.resolve(null);
    return tunggu.then(function () {
    if (!AUDIO_VER[data.unitId]) return callAsli(aksi, data);
    var kunci = kunciAudio(data.unitId), wadah = null;
    var unduh = function () {
      return callAsli(aksi, data).then(function (a) {
        if (!a.b64) return a;
        var blob = b64Blob(a.b64, a.mime);
        if (wadah) wadah.put(kunci, new Response(blob, { headers: { 'Content-Type': a.mime || 'audio/mpeg' } })).catch(function () {});
        return { url: URL.createObjectURL(blob) };
      });
    };
    return caches.open(CACHE_AUDIO).then(function (c) { wadah = c; return c.match(kunci); }).catch(function () { return null; }).then(function (r) {
      if (!r) return unduh();
      return r.blob().then(function (b) { return b.size ? { url: URL.createObjectURL(b) } : unduh(); }, unduh);
    });
    });
  }
  return callAsli(aksi, data);
};
/* Saat keluar, audio dan salinan materi di HP ikut dihapus. */
var keluarLokalAsli = keluarLokal;
keluarLokal = function () { try { if (window.caches) caches.delete(CACHE_AUDIO); } catch (e) {} keluarLokalAsli(); };

/* ================= tanggal hijriah ================= */
/* Sebagian HP Android tidak punya nama bulan hijriah berbahasa Indonesia, sehingga tampil "30 Juli 1448 SM".
   Angkanya diambil dari kalender Ummul Qura, nama bulan dan "H" ditulis sendiri. */
var BULAN_HIJRI = ['Muharram', 'Shafar', 'Rabi’ul Awwal', 'Rabi’ul Akhir', 'Jumadal Ula', 'Jumadal Akhirah', 'Rajab', 'Sya’ban', 'Ramadhan', 'Syawwal', 'Dzulqa’dah', 'Dzulhijjah'];
function tglHijri(s) {
  if (!s) return '';
  var d = new Date(String(s).slice(0, 10) + 'T00:00:00Z');
  var kal = ['islamic-umalqura', 'islamic', 'islamic-civil'];
  for (var i = 0; i < kal.length; i++) {
    try {
      var f = new Intl.DateTimeFormat('en-u-ca-' + kal[i] + '-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
      if (String(f.resolvedOptions().calendar).indexOf('islamic') !== 0) continue;
      var b = {}; f.formatToParts(d).forEach(function (p) { b[p.type] = p.value; });
      var bl = parseInt(b.month, 10), th = parseInt(b.year || b.relatedYear, 10), hr = parseInt(b.day, 10);
      if (bl >= 1 && bl <= 12 && th > 1300) return hr + ' ' + BULAN_HIJRI[bl - 1] + ' ' + th + ' H';
    } catch (e) {}
  }
  return '';
}
