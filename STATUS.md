# Jurnal KHOBAR Kelas Online

Dibaca di awal setiap sesi, ditulis di akhir setiap sesi (aturannya di `AGENTS.md`).
Riwayat fitur lengkap per versi ada di `README.md`.

## Keadaan sekarang
- Versi terakhir: **Kode.gs 1.22.0**, tampilan `khobar-online-1.22.2` (4 Des 2026).
- Kelas berjalan: **Pengantar Ilmu Sharaf (PIS), Angkatan 1**, mulai **Senin 7 Des 2026**, ±205 peserta, kuota 250 gabungan, dua grup WA (ikhwan & akhawat). Pendaftaran PIS ditutup bila kuota penuh.
- Nomor WA admin sedang dibatasi WhatsApp sementara; peserta dijangkau lewat email BCC, saluran WA, IG, dan tombol grup di aplikasi.

## Belum dikerjakan / gagasan
- Arsip data angkatan yang sudah ditutup (perlu sebelum Angkatan 2 berjalan bersamaan; batas aman Apps Script ±200 peserta aktif bersamaan).
- Penghitung japri di aplikasi (peringatan bila terlalu banyak chat baru per jam): sudah ditawarkan, belum diminta.
- Uji coba nyata di deployment asli tetap disarankan.

## Catatan sesi
Tulis yang terbaru di paling atas. Format:
`- [tanggal] [siapa: Claude/Antigravity] — apa yang dikerjakan; versi; Kode.gs perlu dipasang ulang? (ya/tidak); yang belum selesai.`

- 4 Des 2026, Antigravity — menambahkan usulan nama Arab otomatis tanpa harakat dan lembar konfirmasi "Periksa nama di sertifikat" setiap kali peserta hendak mencetak (bisa diedit pakai Keyboard Arab atau dihapus), plus tombol usulan/hapus di Ubah profil; tampilan `khobar-online-1.22.2` (Kode.gs tetap `1.22.0`); Kode.gs perlu dipasang ulang? tidak; selesai.
- 4 Des 2026, Antigravity — merapikan tampilan admin (kartu angkatan dengan bilah kuota, ringkasan 4 angka & tombol aksi tertata di Dashboard Angkatan, tab Pengaturan 4 bagian) serta menambahkan filter peserta lengkap (gender, kota, presensi grup, pengalaman, WA tidak aktif, nama sama, ditahan, urutan, dan unduh CSV sesuai filter); tampilan `khobar-online-1.22.1` (Kode.gs tetap `1.22.0`); Kode.gs perlu dipasang ulang? tidak; selesai.
- 4 Des 2026, Claude (claude.ai): membuat `AGENTS.md`, `STATUS.md`, `CLAUDE.md`, dan folder `.agents/` supaya bisa bekerja bergantian dengan Antigravity. Tidak ada perubahan aplikasi; Kode.gs tidak perlu dipasang ulang.
