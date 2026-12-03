# Sumber KHOBAR Kelas Online

`index.html` di akar repo **dirakit** dari folder ini. Jangan mengedit `index.html` langsung.

## Merakit
```
cd sumber
python3 bangun.py                              # untuk rilis: memakai URL Apps Script asli
python3 bangun.py http://localhost:8800/exec   # untuk uji lokal (server tiruan)
```
Selalu jalankan `python3 bangun.py` tanpa argumen sebelum commit/push.
Setiap rilis: naikkan `CACHE` di `../sw.js`; bila Kode.gs berubah, naikkan `VERSI` di `../apps-script/Kode.gs`.

## Isi
- `khobar-lama.html`: salinan index.html aplikasi KHOBAR lama (repo itakh/khobar, hanya dibaca). `bangun.py` mengambil bagian CSS/JS dasar darinya per nomor baris, jadi file ini jangan diganti.
- `app.js … kontak.js`: kode aplikasi, dirangkai berurutan oleh `bangun.py`. Fungsi di file yang lebih akhir menimpa yang lebih awal (deklarasi ulang, atau `nama = (function (asli) {…})(nama)`).
- `uji/`: `gas.js` (tiruan Apps Script yang menjalankan `../apps-script/Kode.gs` di Node), `server2.js` (server tiruan di :8800 → `/exec`, `/jam?t=&j=`, `/isi?pid=&n=`), `uji*.js` (uji Node), `e2e2*.js` (uji Playwright + Chrome; restart `server2.js` sebelum tiap e2e).
- `panduan/`: pembuat PDF buku panduan peserta (`buat.py` → `panduan.html` → `pdf.js` / `pdf2.js` untuk versi ringan). Tangkapan layar tidak ikut disimpan; ambil ulang dari aplikasi bila perlu.
