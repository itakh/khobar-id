
/* ================= tetap di halaman yang sama saat dimuat ulang ================= */
/* Saat halaman ditutup/dimuat ulang, tempat terakhir dicatat di sessionStorage (hanya tab ini): menu, tab, filter, posisi gulir,
   dan lembar yang sedang dibuka (materi, pembahasan, tes berjalan; detail peserta, akun, pesanan buku).
   Aplikasi yang dibuka baru, atau ditinggal lebih dari 6 jam, tetap mulai dari Beranda. */
var KUNCI_TEMPAT = 'kho_tempat', UMUR_TEMPAT = 6 * 3600e3, TUJUAN = null, TEMPAT_LAMA = null;
var ISI_TEMPAT = ['akId', 'tabAk', 'tabAtur', 'tabTesti', 'tabKelas', 'tabBuku', 'tabPlus', 'tabUnit', 'kelasId', 'filterPeserta', 'cariPeserta', 'fa', 'tampilAk', 'unitTutup'];
/* Tautan khusus (?u=, ?hadir=, ?daftar=, …) punya tujuan sendiri, jadi tempat lama diabaikan. */
if (!/[?&](u|hadir|ke|daftar|info|kode)(=|&|$)/.test(location.search)) {
  try { TEMPAT_LAMA = JSON.parse(sessionStorage.getItem(KUNCI_TEMPAT) || 'null'); } catch (e) {}
}
try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
function modeTempat() { return S.mode ? String(S.mode.pid) : ''; }
function lembarTempat() { var l = $$('#lembar-akar .latar[data-tempat]'); return l[l.length - 1] || null; }
function catatTempat() {
  if (!S.token || !S.boot || !S.boot.saya || TEMPAT_LAMA) return;
  var t = { sesi: tagSesi(), mode: modeTempat(), waktu: Date.now(), view: S.view, rw: RW.view.slice(), s: {}, fp: FP, gulir: Math.round(window.scrollY || 0) };
  ISI_TEMPAT.forEach(function (k) { if (S[k] !== undefined) t.s[k] = S[k]; });
  var l = lembarTempat();
  if (UJ && $('#uj-x')) t.buka = { j: 'tes', id: UJ.unit.id };
  else if (l) t.buka = { j: l.dataset.tempat, id: l.dataset.tempatId, gulir: Math.round((l.querySelector('.lembar-isi') || {}).scrollTop || 0) };
  if (TUJUAN) { t.gulir = TUJUAN.gulir; if (TUJUAN.buka && !t.buka) t.buka = TUJUAN.buka; } /* dimuat ulang lagi sebelum selesai dipulihkan */
  try { sessionStorage.setItem(KUNCI_TEMPAT, JSON.stringify(t)); } catch (e) {}
}
window.addEventListener('pagehide', catatTempat);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') catatTempat(); });

render = (function (asli) {
  return function () {
    var t = TEMPAT_LAMA;
    if (!t || !S.boot || !S.boot.saya) return asli();
    TEMPAT_LAMA = null;
    if (t.sesi !== tagSesi() || t.mode !== modeTempat() || !(Date.now() - t.waktu < UMUR_TEMPAT) || !VIEW[t.view] || S.sambut) return asli();
    ISI_TEMPAT.forEach(function (k) { if (t.s && t.s[k] !== undefined) S[k] = t.s[k]; });
    if (t.fp) FP = t.fp;
    S.view = t.view;
    if (isAdmin() && !S.adminRingkas) siapkanRingkas();
    TUJUAN = { gulir: t.gulir || 0, buka: t.buka || null, sampai: Date.now() + 20000 };
    asli();
    if (Array.isArray(t.rw) && t.rw.length) RW.view = t.rw;
    lanjutTempat();
  };
})(render);
/* Beberapa halaman admin memakai data ringkas yang biasanya sudah diambil oleh Beranda. */
function siapkanRingkas() {
  var k = kunciLokal('adminRingkas', {}); S.adminRingkas = ambilLokal(k) || undefined;
  if (S.adminRingkas || S.view === 'beranda' || S.view === 'daftarAk') return;
  call('adminRingkas', {}).then(function (d) { taruhLokal(k, d); if (!S.adminRingkas) S.adminRingkas = d; if (S.view === 'lainnya' && !tumpukan.length) render(); }, function () {});
}
/* Sentuhan pengguna menghentikan pemulihan, supaya layar tidak bergerak sendiri. */
['pointerdown', 'wheel', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { TUJUAN = null; }, { capture: true, passive: true }); });
function lanjutTempat() {
  var t = TUJUAN; if (!t) return;
  if (!S.token || Date.now() > t.sampai) { TUJUAN = null; return; }
  if (t.gulir && !t.sudahGulir && document.documentElement.scrollHeight >= t.gulir + window.innerHeight) { window.scrollTo(0, t.gulir); t.sudahGulir = true; }
  if (t.buka && !t.sudahBuka && bukaTempat(t.buka)) t.sudahBuka = true;
  if (t.sudahBuka && t.buka.gulir) {
    var l = lembarTempat(), isi = l && l.querySelector('.lembar-isi');
    if (isi && isi.scrollHeight >= t.buka.gulir + isi.clientHeight) { isi.scrollTop = t.buka.gulir; t.buka.gulir = 0; }
  }
  if ((!t.gulir || t.sudahGulir) && (!t.buka || (t.sudahBuka && !t.buka.gulir && (t.buka.j === 'tes' || lembarTempat())))) { TUJUAN = null; return; }
  setTimeout(lanjutTempat, 150);
}
/** Buka lagi lembar terakhir. Kembalikan false bila datanya belum siap (dicoba lagi). */
function bukaTempat(b) {
  if (tumpukan.length || UJ) return true;
  if (b.j === 'materi' || b.j === 'bahas' || b.j === 'tes') {
    var u = S.beranda && S.beranda.id === S.pid && (S.beranda.units || []).filter(function (x) { return x.id === b.id; })[0];
    if (!u) return false;
    if (!u.terbuka) return true;
    if (b.j === 'materi') bukaMateri(u); else if (b.j === 'bahas') lembarPembahasan(S.pid, u); else mulaiTes(u);
    return true;
  }
  var atr = { peserta: 'data-p', akun: 'data-akun', pesanan: 'data-pesanan' }[b.j];
  if (!atr) return true;
  var baris = $$('#konten [' + atr + ']').filter(function (x) { return x.getAttribute(atr) === b.id; })[0];
  if (baris) { baris.click(); return true; }
  /* Detail peserta yang dibuka dari tempat lain (mis. tab Alat) atau yang belum ditampilkan (daftar dibatasi 40): barisnya tidak ada di halaman. */
  var dash = b.j === 'peserta' && S.view === 'angkatan' && ((S.tabAk || 'peserta') !== 'peserta' || $('#konten [data-p]')) && ambilLokal(kunciLokal('adminAngkatan', { id: S.akId }));
  if (!dash) return false;
  lembarPeserta(b.id, dash, function () { hapusLokal(); render(); });
  return true;
}
function tandaiTempat(jenis, id) { var l = $('#lembar-akar').lastElementChild; if (l) { l.dataset.tempat = jenis; l.dataset.tempatId = id; } }
bukaMateri = (function (asli) { return function (u) { var r = asli(u); tandaiTempat('materi', u.id); return r; }; })(bukaMateri);
lembarPembahasan = (function (asli) { return function (pid, u) { var r = asli(pid, u); tandaiTempat('bahas', u.id); return r; }; })(lembarPembahasan);
lembarAkun = (function (asli) { return function (a, d, ulang) { var r = asli(a, d, ulang); tandaiTempat('akun', a.id); return r; }; })(lembarAkun);
lembarPesanan = (function (asli) { return function (x, d, ulang) { var r = asli(x, d, ulang); if (x) tandaiTempat('pesanan', x.id); return r; }; })(lembarPesanan);
/* (lembarPeserta dibuat setelah data datang, jadi ditandai di admin.js.) */
keluarLokal = (function (asli) {
  return function () { TEMPAT_LAMA = TUJUAN = null; try { sessionStorage.removeItem(KUNCI_TEMPAT); } catch (e) {} asli(); };
})(keluarLokal);
