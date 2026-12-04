---
description: Tutup sesi kerja KHOBAR (rakit, catat di jurnal, kirim ke GitHub)
---

1. Bila ada perubahan di `sumber/`: jalankan `cd sumber && python3 bangun.py` (tanpa argumen).
2. Bila ada rilis: pastikan `CACHE` di `sw.js` sudah naik, dan `VERSI` di `apps-script/Kode.gs` bila Kode.gs berubah. Perbarui "Keadaan sekarang" di `STATUS.md`.
3. Tambahkan satu baris di paling atas "Catatan sesi" di `STATUS.md` sesuai formatnya.
4. Tunjukkan ringkasan perubahan kepada Ustadz dan minta izin, lalu `git add -A`, `git commit`, `git push`.
5. Laporkan dengan bahasa sederhana: apa yang berubah, dan **apakah Kode.gs perlu dipasang ulang** (bila ya, sebutkan langkahnya: buka Apps Script → tempel isi Kode.gs → Kelola deployment → Edit → Versi baru).
