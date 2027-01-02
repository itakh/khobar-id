import sys
import os
import re
SUMBER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(SUMBER)
L = open(os.path.join(SUMBER, 'khobar-lama.html'), encoding='utf-8').read().split('\n')
def r(a, b): return '\n'.join(L[a-1:b])
API = sys.argv[1] if len(sys.argv) > 1 else 'https://script.google.com/macros/s/AKfycbwh_vSq5Nq_M7Vu6DSsccxxdM6ow7V3NXmf_AUpLFc919io_JXWOwyaDGQSW1TF1sYsTA/exec'
head = '''<!DOCTYPE html>
<html lang="id">
<head>
<script>var KHOBAR_API = "%s";</script>
<meta name="theme-color" content="#095249"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="48x48" href="favicon-48.png"><link rel="icon" type="image/png" sizes="192x192" href="ikon-192.png"><link rel="apple-touch-icon" href="ikon-180.png">
<script>if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<title>KHOBAR Kelas Online</title>
<script>
/* Penjaga awal: bila aplikasi tidak juga tampil (mis. skrip gagal dimuat), tampilkan penjelasan, bukan "Memuat…" selamanya. */
(function () {
  var galat = window.__khGalat = [], mulai = Date.now();
  window.addEventListener('error', function (e) { galat.push((e.message || 'Galat skrip') + (e.lineno ? ' (baris ' + e.lineno + ')' : '')); });
  var t = setInterval(function () {
    var app = document.getElementById('app');
    if (!app || !app.querySelector('.memuat') || app.children.length !== 1) { if (app && !app.querySelector('.memuat')) clearInterval(t); return; }
    if (window.__khMinta > 0 || Date.now() - mulai < 20000) return;
    clearInterval(t);
    app.innerHTML = '<div style="max-width:420px;margin:15vh auto 0;padding:24px;text-align:center;font-family:system-ui,sans-serif;color:#1E2A44">' +
      '<b style="font-size:17px">Aplikasi belum bisa dibuka</b><p style="color:#64708A;margin:10px 0 16px;line-height:1.5">Halaman tidak termuat sempurna. Periksa sinyal internet lalu muat ulang.</p>' +
      (galat.length ? '<p style="font-size:12px;color:#D9435B;word-break:break-word;margin-bottom:12px">' + galat[0].replace(/</g, '&lt;') + '</p>' : '') +
      '<button onclick="location.reload()" style="padding:12px 18px;border-radius:12px;border:0;background:#095249;color:#fff;font-weight:600">Muat ulang</button></div>';
  }, 2000);
})();
</script>
<script src="qr.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Scheherazade+New:wght@400;700&display=swap" rel="stylesheet">
''' % API
tambahan = '''<style>
/* KHOBAR Kelas Online: huruf Arab Scheherazade New (tema lain tetap sama dengan KHOBAR). */
:root{--font-arab:'Scheherazade New','Traditional Arabic',serif;--skala-arab:1.45;--lh-arab:1.7}
.grid2 .input,.grid3 .input{min-width:0;width:100%}
/* daftar bernomor di ringkasan */
.ringkasan ol{margin:2px 0 8px 22px}.ringkasan ol li{margin:2px 0}
/* kartu hitung mundur sebelum kelas dimulai: hijau khas KHOBAR */
.kartu-mulai{text-align:center;background:radial-gradient(120% 140% at 50% 0%,#0C6B5F 0%,var(--merek-tua) 75%);border:0;color:#fff;box-shadow:0 10px 24px rgba(6,58,52,.22)}
.kartu-mulai .km-label{font-size:13px;font-weight:600;letter-spacing:.3px;color:#E8CC80}
.kartu-mulai .nilai-besar{color:#fff;font-size:28px;margin:6px 0}
.kartu-mulai .km-ket{font-size:13px;line-height:1.5;color:rgba(255,255,255,.82)}
/* lencana pencapaian: medali berwarna */
.grid-lencana{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 6px;margin-top:14px}
.lencana{display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;padding:2px;font-family:inherit;cursor:pointer}
.lencana small{font-size:11.5px;color:var(--muted);line-height:1.2}
.lencana .bar{display:block;width:40px;height:3px;border-radius:3px;background:#E4E9E7;overflow:hidden}.lencana .bar i{display:block;height:100%}
.medali{display:inline-grid;place-items:center;border-radius:50%;flex:none;color:#fff;box-shadow:inset 0 0 0 3px rgba(255,255,255,.28),0 0 0 2px #E8CC80,0 4px 10px rgba(0,0,0,.15)}
.medali.belum{background:#EEF1F0;color:#A9B3B0;box-shadow:inset 0 0 0 2px #DDE3E1}
.lencana-mini{display:inline-flex;flex-wrap:wrap;gap:4px;margin:3px 0 3px -2px}
.lencana-mini button{position:relative;border:0;background:none;padding:2px;cursor:pointer;display:inline-flex}
.lencana-mini .medali{box-shadow:inset 0 0 0 2px rgba(255,255,255,.25),0 0 0 1.5px #E8CC80}
.lencana-mini small{position:absolute;right:-5px;bottom:-4px;min-width:14px;height:14px;border-radius:7px;background:#fff;color:#1f2937;font-size:9px;font-weight:700;line-height:14px;text-align:center;box-shadow:0 0 0 1px #DDE3E1;padding:0 2px}
.lar{font-family:var(--font-arab);font-weight:400;direction:rtl;unicode-bidi:isolate}
.kartu-absen{margin-bottom:12px}
.kartu-hadir{margin-bottom:12px}
.kartu-wa-salah{margin-bottom:12px}
.nomor-cek{font-size:24px;font-weight:700;letter-spacing:.5px;text-align:center;padding:16px;margin:12px 0;border-radius:14px;background:var(--merek-muda,#E8F2EF);color:var(--merek)}
#info-kelas .chip{white-space:normal;height:auto;line-height:1.35;padding-top:4px;padding-bottom:4px;max-width:100%}
.kartu-pesan{margin-top:14px}
.pesan-kepala{display:flex;align-items:center;gap:6px;color:var(--merek);font-size:15px}
.pesan-sub{font-size:13px;color:var(--muted);margin:4px 0 8px}
.pratinjau-wa{background:#F3F6F4;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.55;color:var(--ink);overflow-wrap:anywhere}
.pratinjau-wa.pendek{max-height:9.5em;overflow:hidden;-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent)}
.pratinjau-wa .pw-ar{font-family:"Scheherazade New",serif;font-size:20px;line-height:1.7;text-align:right}
.pratinjau-wa .pw-link{color:#1E7BC6}
.baris-kirim{display:flex;gap:8px;margin-top:8px}
.baris-kirim .btn-wa{flex:1;min-width:0}
.baris-kirim .btn-wa span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tanda-kirim{background:#fff;border:1.5px solid var(--garis);color:#B7C0C3;width:44px;padding:0;flex:none;justify-content:center}
.tombol-salin{background:#fff;border:1.5px solid var(--garis);color:var(--muted);width:44px;padding:0;flex:none;justify-content:center}
.ket-kirim{margin-top:8px;font-size:12.5px}
.tanda-kirim.on{background:var(--hijau-muda);border-color:transparent;color:var(--hijau)}
.chip-ph{display:flex;flex-wrap:wrap;gap:6px}
.chip-ph .chip{cursor:pointer;border:0;font-family:inherit}
textarea.ta-pesan{min-height:300px;font-size:14px;line-height:1.5}
/* stat yang bisa diketuk */
.stat-ketuk{cursor:pointer;position:relative}.stat-ketuk>.i:last-child{position:absolute;right:10px;top:50%;transform:translateY(-50%);color:var(--muted);width:16px;height:16px}
.btn-teks-kecil{background:none;border:0;padding:0;font:inherit;font-weight:600;color:var(--aksen-tua);cursor:pointer;text-decoration:underline;text-underline-offset:2px}
/* pemilih kelas */
.pilih-kelas{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:#fff;border:1px solid var(--garis);border-radius:14px;padding:10px 14px;margin-bottom:12px;cursor:pointer;font-family:inherit}
.pilih-kelas .pk-isi{flex:1;min-width:0;display:flex;flex-direction:column}
.pilih-kelas small{font-size:11.5px;color:var(--muted)}
.pilih-kelas b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.daftar-pilihan{display:flex;flex-direction:column;gap:8px}
.opsi-pilihan{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:#fff;border:1px solid var(--garis);border-radius:14px;padding:12px 14px;cursor:pointer;font-family:inherit}
.opsi-pilihan span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.opsi-pilihan small{color:var(--muted);font-size:12.5px}
.opsi-pilihan.on{border-color:var(--merek);background:var(--merek-muda)}.opsi-pilihan.on .i{color:var(--merek)}
/* mode peserta (admin) */
.chip-mode{display:inline-flex;align-items:center;gap:6px;background:var(--aksen-muda);color:var(--aksen-tua);border:0;border-radius:999px;padding:6px 10px;font-weight:600;font-size:12px;font-family:inherit;white-space:nowrap;cursor:pointer;margin-left:auto;margin-right:8px}
.chip-mode .ik{width:14px;height:14px}
.sidebar .chip-mode{margin:0;width:100%;justify-content:center}
.topbar .chip-mode{flex:none}.topbar h1{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* editor soal */
.daftar-soal{display:flex;flex-direction:column;gap:8px}
.baris-soal{display:flex;gap:12px;align-items:center;text-align:left;width:100%;padding:12px;border:1px solid var(--garis);border-radius:14px;background:#fff}
.baris-soal .no{flex:none;width:28px;height:28px;border-radius:50%;background:var(--bg);display:grid;place-items:center;font-weight:700;font-size:13px}
.baris-soal .isi{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.baris-soal .isi small{color:var(--muted);font-size:12px}
.baris-soal .teks-soal{font-size:14px;line-height:1.5;overflow-wrap:anywhere}
.opsi-baris{display:flex;gap:8px;align-items:center;margin-bottom:8px}.opsi-baris span{flex:none;width:22px;font-weight:700;color:var(--muted);text-align:center}
.baris-kb{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:-4px 0 10px}
.pratinjau-soal{padding:14px;pointer-events:none}
/* tabel di ringkasan (tashrif, wazan, dll.): bisa digeser ke samping di HP */
.ringkasan .tabel-bungkus{overflow-x:auto;margin:8px 0 12px;-webkit-overflow-scrolling:touch}
.ringkasan table{border-collapse:collapse;min-width:100%;font-size:14px;line-height:1.5}
.ringkasan th,.ringkasan td{border:1px solid var(--garis);padding:6px 10px;text-align:start;vertical-align:middle}
.ringkasan th{background:var(--bg);font-weight:600;white-space:nowrap}
.ringkasan td.ar,.ringkasan th.ar{font-family:var(--font-arab);font-size:calc(14px * var(--skala-arab));line-height:1.6;text-align:center;white-space:nowrap;padding:4px 8px}.ringkasan th.ar{font-weight:700;font-size:calc(13px * var(--skala-arab))}
@media (max-width:420px){.lembar-kaki .btn{min-width:0;flex:1 1 auto;padding-left:12px;padding-right:12px}.lembar-kaki .btn-teks{flex:0 0 auto}}
/* tampilan admin rapi: ringkasan, bilah kuota, panel filter, tab pengaturan */
.adm-ringkas{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}
.adm-r-item{background:#fff;border:1px solid var(--garis);border-radius:12px;padding:10px 12px;text-align:left;font-family:inherit;display:flex;flex-direction:column;gap:2px}
.adm-r-item b{font-size:18px;line-height:1.2;color:var(--ink)}.adm-r-item small{font-size:11.5px;color:var(--muted);line-height:1.3}
.adm-r-item.ketuk{cursor:pointer}.adm-r-item.ketuk:hover{border-color:var(--merek)}
.adm-r-item.awas b{color:var(--oranye)}
@media (max-width:540px){.adm-ringkas{grid-template-columns:repeat(2,1fr)}}
.adm-aksi{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0 12px}
.adm-baris-cari{display:flex;gap:8px;align-items:stretch;margin-bottom:10px}
.adm-baris-cari .input{flex:1;min-width:0;margin:0}
.adm-btn-filter{flex:none;white-space:nowrap;gap:6px}.adm-btn-filter.on{border-color:var(--merek);background:var(--merek-muda);color:var(--merek)}
.adm-hitung{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--merek);color:#fff;font-size:11px;font-weight:700}
.adm-panel-filter{background:#fff;border:1px solid var(--garis);border-radius:14px;padding:12px 14px;margin-bottom:12px}
.adm-panel-filter .fld{margin-bottom:10px}.adm-panel-filter .fld:last-child{margin-bottom:0}
.adm-panel-kaki{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid var(--garis)}
.adm-chip-aktif{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.adm-chip-aktif .chip{display:inline-flex;align-items:center;gap:4px;border:0;cursor:pointer;font-family:inherit;background:var(--merek-muda);color:var(--merek)}
.adm-chip-aktif .chip .i{width:12px;height:12px}
.adm-bar-kuota{height:4px;border-radius:4px;background:#E8ECEA;overflow:hidden;margin-top:8px}
.adm-bar-kuota i{display:block;height:100%;background:var(--merek);border-radius:4px}.adm-bar-kuota.penuh i{background:var(--oranye)}
.adm-meta{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-top:8px;font-size:12.5px;color:var(--muted)}
.adm-meta .titik{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:5px;vertical-align:middle;background:var(--muted)}
.adm-meta .titik.hijau{background:var(--hijau)}.adm-meta .titik.oranye{background:var(--oranye)}
.adm-tab{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;margin-bottom:14px;border-bottom:1px solid var(--garis);-webkit-overflow-scrolling:touch}
.adm-tab button{flex:none;border:1px solid transparent;background:transparent;color:var(--muted);font:inherit;font-size:13.5px;font-weight:600;padding:7px 12px;border-radius:10px;cursor:pointer;white-space:nowrap}
.adm-tab button.on{background:var(--merek-muda);color:var(--merek);border-color:rgba(9,82,73,.15)}
/* pratinjau nama di sertifikat */
.pratinjau-nama-sert{text-align:center;background:#F7FAF9;border:1px solid var(--garis);border-radius:14px;padding:14px 16px;margin-bottom:14px}
.pratinjau-nama-sert small{display:block;font-size:11.5px;color:var(--muted);margin-bottom:4px}
.pratinjau-nama-sert b{display:block;font-size:18px;color:var(--merek-tua);line-height:1.3}
.pratinjau-nama-sert .pn-arab{font-size:26px;line-height:1.6;color:var(--ink);margin-top:2px}
.pratinjau-nama-sert .pn-kosong{font-family:inherit;font-size:12.5px;color:var(--muted);font-style:italic}
/* Bab 0 · Pemanasan & lembar kendala */
.kartu-pm,.kartu-pm-adm{margin-bottom:12px;border:1px solid rgba(9,82,73,.18);background:#FAFDFC}
.pm-langkah{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:8px;font-size:12.5px;color:var(--muted)}
.pm-langkah span{display:inline-flex;align-items:center;gap:4px}.pm-langkah span.ok{color:var(--hijau);font-weight:600}
.daftar-cek{display:flex;flex-direction:column;gap:8px}
.cek-baris{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--garis);border-radius:12px;background:#fff;cursor:pointer;font-size:14px}
.cek-baris input{width:18px;height:18px;accent-color:var(--merek);flex:none}
.pm-funnel{display:flex;flex-direction:column;gap:10px}
.pm-f-head{display:flex;justify-content:space-between;align-items:baseline;font-size:13.5px}
.pm-f-head b small{font-weight:500;color:var(--muted)}
/* saat server lambat */
.teks-proses{font-weight:600}
.laju-audio{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:12.5px;color:var(--muted)}
.laju-audio .chip-pilih button{min-height:32px;padding:2px 12px}
#lambat{position:fixed;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:90;display:none;align-items:center;gap:12px;width:calc(100% - 24px);max-width:420px;background:#fff;color:var(--ink);border:1px solid var(--garis);box-shadow:0 8px 24px rgba(20,28,46,.16);border-radius:14px;padding:11px 14px;pointer-events:none;animation:pudar .2s}
#lambat.on{display:flex}
#lambat .spin{width:18px;height:18px;flex:none;margin:0;border-color:rgba(9,82,73,.15);border-top-color:var(--merek)}
#lambat b{display:block;font-size:13.5px}
#lambat small{display:block;font-size:12px;color:var(--muted);line-height:1.4;margin-top:1px}
body.lambat-on #segar{display:none}
.memuat-ket{max-width:280px;margin:12px auto 0;font-size:12.5px;line-height:1.5;color:var(--muted)}
</style>'''
body = '''</head>
<body>
<div id="app"><div class="memuat"><div><div class="spin"></div>Memuat…</div></div></div>
<div id="toast"></div>
<div id="segar" aria-live="polite"><span class="spin"></span>Memperbarui…</div>
<div id="lambat" role="status" aria-live="polite"><span class="spin"></span><div><b></b><small></small></div></div>
<div id="lembar-akar"></div>
<script>'''
bagian = [
  r(709, 709),                     # LOGO & MARK
  r(710, 789),                     # util, store, ikon
  r(824, 917),                     # toast, lembar, konfirmasi, proses, form
  r(918, 971),                     # muat, salinan lokal, muatSegar
  r(1243, 1284),                   # tombol kembali HP
  r(2595, 2596), r(2598, 2628),    # tipe soal, teks Arab
  r(2629, 2633),                   # fDurasi
  r(2639, 2667),                   # keyboard Arab
  r(2825, 2831),                   # kolom & contoh impor soal
  r(2866, 2879),                   # htmlJawab
  r(4994, 5007),                   # fmtRingkasan
  r(1694, 1694), r(3935, 3935), r(4055, 4055),   # barisDetail, tutupCetak, fN
  r(4345, 4384),                   # olah gambar tanda tangan + kotak unggah
  r(4445, 4579),                   # modul sertifikat KHOBAR
  r(2934, 2949),                   # teks jawaban & kunci
  r(3568, 3606), r(3681, 3689), r(3740, 3874),   # kuis latihan ala permainan dari KHOBAR
]
bagian = [b.replace("'<div class=\"teks\">yang telah menyelesaikan kajian kitab <b>'", "'<div class=\"teks\">' + h(s.frasa || 'yang telah menyelesaikan kajian kitab') + ' <b>'")
  .replace("}).join('') + '</div></div>';\n  return '<div class=\"sert\">'", "}).join('') + (s.qr ? '<div class=\"qr\">' + s.qr + 'Pindai untuk cek keaslian</div>' : '') + '</div></div>';\n  return '<div class=\"sert\">'")
  .replace("var hal = list.map(function (s) { return htmlSertifikat(s, L, G); })", "var hal = list.map(function (s) { return s.__html || htmlSertifikat(s, L, G); })") for b in bagian]
js = '\n'.join(bagian) + '\n' + open(os.path.join(SUMBER, 'app.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'admin.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'sert.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'landing.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'alur.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'peringkat.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'alumni.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'wa.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'nav.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'soal.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'mode.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'lencana.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'hadir.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'pesan.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'kontak.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'nama-arab.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'log.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'lambat.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'admin-ui.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'pembahasan.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'isian.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'progres.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'mention.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'percobaan.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'testimoni.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'admin-v2.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'online.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'buku.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'pasang.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'beranda-a.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'notif.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'materi-b.js'), encoding='utf-8').read() + open(os.path.join(SUMBER, 'hemat.js'), encoding='utf-8').read() + '\n' + open(os.path.join(SUMBER, 'admin-v3.js'), encoding='utf-8').read() + '\n' + open(os.path.join(SUMBER, 'plus.js'), encoding='utf-8').read() + '\n' + open(os.path.join(SUMBER, 'tempat.js'), encoding='utf-8').read() + '\nmulai();\n'
versi = re.search(r"khobar-online-([\d.]+)", open(os.path.join(REPO, 'sw.js'), encoding='utf-8').read()).group(1)
assert js.count('__VERSI_TAMPILAN__') == 1
js = js.replace('__VERSI_TAMPILAN__', versi)
out = head + r(30, 701) + '\n' + tambahan + '\n' + body + '\n' + js + '\n</script>\n</body>\n</html>\n'
open(os.path.join(REPO, 'index.html'), 'w', encoding='utf-8').write(out)
print(len(out))
