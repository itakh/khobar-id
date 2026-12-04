# Aturan kerja untuk agen AI (Claude di claude.ai, Opus di Antigravity, dll.)

Repo ini dikerjakan bergantian oleh lebih dari satu agen AI untuk **Ustadz Iqbal** (pemilik, KHOBAR).
Tidak ada agen yang membawa ingatan dari agen lain. Satu-satunya catatan bersama ada di repo ini.

## Wajib di awal dan akhir setiap sesi
1. **Awal:** `git pull`, lalu baca `STATUS.md` (jurnal) dan file ini sampai habis.
2. **Akhir:** tulis catatan sesi di bagian paling atas "Catatan sesi" di `STATUS.md`, lalu commit dan push.
   Bila belum boleh push, katakan dengan jelas kepada Ustadz bahwa perubahan belum dikirim.
3. Jangan mengerjakan file yang sama dengan agen lain pada waktu bersamaan. Bila `git pull` bentrok, berhenti dan laporkan; jangan menimpa pekerjaan orang lain.

## Cara kerja teknis
- Repo ini: `itakh/khobar-id` (branch `main`, tayang lewat GitHub Pages). Repo lama `itakh/khobar` **hanya dibaca**, jangan diubah.
- `index.html` di akar **dirakit**, jangan diedit langsung. Sumbernya di `sumber/` (lihat `sumber/README.md`).
  - Rakit untuk rilis: `cd sumber && python3 bangun.py` (tanpa argumen). **Wajib sebelum commit/push.**
  - Uji lokal: `python3 bangun.py http://localhost:8800/exec` lalu `node uji/server2.js` (restart server sebelum tiap uji e2e).
- Server: `apps-script/Kode.gs`. Agen tidak bisa memasangnya; Ustadz menempel manual ke Apps Script lalu **Kelola deployment → Edit → Versi baru** (bukan Deployment baru).
- Setiap rilis: naikkan `CACHE` di `sw.js`. Bila Kode.gs berubah, naikkan juga `VERSI` di Kode.gs.
- Saat melapor, **selalu sebutkan dengan jelas**: apakah Kode.gs perlu dipasang ulang, atau hanya tampilan (cukup push).

## Prinsip yang tidak boleh dilanggar
- Kunci jawaban tes yang dinilai **tidak pernah** dikirim ke browser. Penilaian di server.
- Sheet data **tidak publik**. Repo ini publik: jangan menulis password, token, ID Sheet, atau data peserta di file mana pun.
- Jangan pernah mengubah format kolom Sheet (mis. ke teks) **sebelum** membaca nilainya. Pernah terjadi: sel tanggal berubah jadi angka dan nomor WA rusak.
- Jangan membuat fitur yang menyuruh admin japri atau menambah anggota grup WhatsApp secara massal (nomor bisa dibatasi WhatsApp). Utamakan jalur "peserta datang sendiri": tombol grup di aplikasi, email BCC, saluran WA, Instagram.
- Uji coba agen memakai server tiruan. Jangan menjalankan apa pun terhadap Sheet/deployment asli tanpa izin Ustadz.

## Selera dan bahasa
- Berkomunikasi dalam **bahasa Indonesia yang sederhana**. Ustadz bukan programmer; jelaskan langkah dengan bahasa awam, singkat, bernomor.
- **Tanya dulu** sebelum keputusan desain/UX besar atau hal yang tidak diminta.
- Font Arab: **Scheherazade New**. Jangan Amiri atau Lateef.
- Istilah: **presensi**, bukan "absen". Sapaan grup: "Ikhwah wa akhawat fillah".
- Tampilan elegan dan modern, tidak "kelihatan buatan AI"; hemat warna dan garis.
- Kutipan perkataan ulama di teks bawaan perlu ditinjau Ustadz sebelum dianggap final.
