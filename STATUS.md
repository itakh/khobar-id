# Jurnal KHOBAR Kelas Online

Dibaca di awal setiap sesi, ditulis di akhir setiap sesi (aturannya di `AGENTS.md`).
Riwayat fitur lengkap per versi ada di `README.md`.

## Keadaan sekarang
- Versi terakhir: **Kode.gs 1.25.0**, tampilan `khobar-online-1.30.0` (6 Des 2026). Pemicu `panaskanServer` tiap 5 menit sudah dipasang Ustadz (5 Des).
- Kelas berjalan: **Pengantar Ilmu Sharaf (PIS), Angkatan 1**, mulai **Senin 7 Des 2026**, ±205 peserta, kuota 250 gabungan, dua grup WA (ikhwan & akhawat). Pendaftaran PIS ditutup bila kuota penuh.
- Nomor WA admin sedang dibatasi WhatsApp sementara; peserta dijangkau lewat email BCC, saluran WA, IG, dan tombol grup di aplikasi.

## Belum dikerjakan / gagasan
- **Desain baru tampilan admin** (disetujui Ustadz 6 Des): tahap 1–4 selesai (1.26.0–1.30.0); tahap 5 belum. Rencana + mockup: `docs/desain-admin/README.md`. Kerjakan berurutan, rilis per tahap.
- Arsip data angkatan yang sudah ditutup (perlu sebelum Angkatan 2 berjalan bersamaan; batas aman Apps Script ±200 peserta aktif bersamaan).
- Keluhan aplikasi lambat (5 Des): langkah 1–5 sudah (tombol "Memproses…" + pesan tunggu, v1.23.1; materi langsung terbuka dari salinan di HP, v1.23.2; pemanas server `panaskanServer`, Kode.gs 1.24.0, pemicu sudah dipasang Ustadz; menu Rampingkan data, Kode.gs 1.25.0). Kelima langkah selesai. Pindah ke database sungguhan (mis. Neon + server baru) dipertimbangkan untuk Angkatan 2, bukan sekarang.
- Penghitung japri di aplikasi (peringatan bila terlalu banyak chat baru per jam): sudah ditawarkan, belum diminta.
- Uji coba nyata di deployment asli tetap disarankan (termasuk mencoba Bab 0 · Pemanasan dengan akun admin).

## Catatan sesi
Tulis yang terbaru di paling atas. Format:
`- [tanggal] [siapa: Claude/Antigravity] — apa yang dikerjakan; versi; Kode.gs perlu dipasang ulang? (ya/tidak); yang belum selesai.`

- 6 Des 2026, Claude (claude.ai) — desain admin tahap 4: Kelas & Materi. Bilah "Konten siap x dari n" menggantikan kotak peringatan merah; tombol Landing page tidak lagi hijau penuh; unit dikelompokkan per pekan dalam kartu yang bisa dilipat (`grupUnitAdm`, admin-ui.js; bawaan: hanya pekan pertama yang belum lengkap yang terbuka), satu baris per bab dengan tombol status Materi/Tes (`data-u`, penangan lama tetap). Tab Aturan/Promosi belum dibuat. Tampilan `khobar-online-1.30.0`; **Kode.gs perlu dipasang ulang? tidak**. Berikutnya tahap 5 (Template WA berupa daftar + Peserta & Alumni baris ringkas).

- 6 Des 2026, Claude (claude.ai) — desain admin tahap 3: isi `lembarPeserta` diganti `isiDetailPeserta` (admin-ui.js): kepala + chip, Kirim WA (utama)/email/sertifikat, 4 angka, Nilai tes (hanya yang sudah dikerjakan, tombol Reset), Data peserta, daftar Kelola, Batalkan terpisah. Atribut `data-aksi`/`data-reset`/`data-wa-tandai` dipertahankan, jadi semua penangan lama tetap jalan. Masih berupa lembar bawah (bukan halaman penuh). Tampilan `khobar-online-1.29.0`; **Kode.gs perlu dipasang ulang? tidak**. Berikutnya tahap 4 (Kelas & Materi).

- 6 Des 2026, Claude (claude.ai) — desain admin tahap 2b: Dashboard angkatan pakai baris pil (Presensi grup, Pengingat WA, Peringkat, Pemanasan, Lainnya: Ubah angkatan / Sertifikat / Unduh rekap); kartu Pemanasan hanya tampil sebelum kelas mulai; di HP (≤700 px) tabel diganti daftar ringkas `daftarRingkasPeserta` (admin-ui.js), tabel tetap di laptop. Edit kecil di `admin.js` (VIEW.angkatan). Tampilan `khobar-online-1.28.0`; **Kode.gs perlu dipasang ulang? tidak**. Berikutnya tahap 3 (detail peserta halaman penuh).

- 6 Des 2026, Claude (claude.ai) — desain admin tahap 2a: menu admin Beranda · Angkatan · Kelas · Peserta · Lainnya. `VIEW.daftarAk` (daftar kartu angkatan + Angkatan baru + Daftar tunggu); `berandaAdmin` ditulis ulang jadi "hari ini" (sapaan + hijriah, angkatan berjalan + Ganti, 4 angka, pesan grup, "Perlu ditindaklanjuti" dari `adminAngkatan` yang membuka Dashboard dengan filter terpasang). Tombol kembali Dashboard → menu Angkatan. Semua di `sumber/admin-ui.js`. Tampilan `khobar-online-1.27.0`; **Kode.gs perlu dipasang ulang? tidak**. Berikutnya 2b: tab di Dashboard angkatan + daftar peserta ringkas di HP.

- 6 Des 2026, Claude (claude.ai) — audit tampilan admin + usulan desain baru (mockup di `docs/desain-admin/`, disetujui Ustadz). Tahap 1: menu admin Beranda · Kelas · Peserta · Lainnya; layar Lainnya (Akun, Testimoni, Sertifikat, Pembayaran & kontak, Template WA, Google Sheet, Keluar); Pengaturan & Testimoni dibuka dari Lainnya dengan tombol kembali. File baru `sumber/admin-ui.js` (dirangkai terakhir). Tampilan `khobar-online-1.26.0`; **Kode.gs perlu dipasang ulang? tidak**. Tahap 2–5 belum (lihat README desain).

- 6 Des 2026, Claude (claude.ai) — nama di sertifikat & transkrip dirapikan otomatis sebelum PDF dibuat: fungsi `rapikanNama` (sert.js). Kata KAPITAL SEMUA / kecil semua → Kapital Di Awal Kata; kata campuran (S.Pd) dibiarkan; setelah titik/tanda hubung ikut kapital, setelah apostrof tidak. Dipakai di `bukaSertifikat` (semua cetak, termasuk massal admin) dan lembar "Periksa nama di sertifikat" (isian awal tampil rapi, yang disimpan juga rapi). Revisi 1.25.2 atas permintaan Ustadz: bin/binti/boru/van selalu huruf kecil (kecuali di awal nama), sesuai EYD. Tampilan `khobar-online-1.25.2` (Kode.gs tetap 1.25.0); **Kode.gs perlu dipasang ulang? tidak**.

- 5 Des 2026, Claude (claude.ai) — langkah 5: menu Sheet "Rampingkan data…" (`rencanaRamping_`, `pindahArsip_`, `rampingkan_`; hapus sesi keluar/kedaluwarsa, Log >14 hari ke "Arsip Log", data uji admin ke arsip bila disetujui). Plus permintaan Ustadz: kecepatan audio 1×/1,5×/2× dan larangan melompat maju sebelum materi selesai (`bukaMateri`). `gas.js` kini punya `deleteRows`. Uji `uji15`, `e2e33`. **Kode.gs 1.25.0**, tampilan `khobar-online-1.25.0`; **Kode.gs perlu dipasang ulang? YA** (pemicu panaskanServer tetap, tidak perlu dipasang lagi).

- 5 Des 2026, Claude (claude.ai) — langkah 4 keluhan lambat: fungsi `panaskanServer` di Kode.gs (mengisi cache tabel tetap tiap 5 menit lewat pemicu waktu yang dipasang manual; tanpa izin/scope baru; lewati 00–03 WIB). Uji `uji14`. **Kode.gs 1.24.0**, tampilan `khobar-online-1.24.0`; **Kode.gs perlu dipasang ulang? YA**, lalu pasang pemicunya; langkah 5 belum.

- 5 Des 2026, Claude (claude.ai) — langkah 3 keluhan lambat: `bukaMateri` ditulis ulang supaya lembar materi terbuka seketika (salinan `materiBuka` disimpan di HP lewat `kunciLokal`/`taruhLokal`, diperbarui diam-diam; tanpa salinan tampil "Membuka materi…"). Sebelumnya mengetuk materi tidak memberi tanda apa pun sampai server menjawab. Uji `e2e32` (juga audio & tandai selesai). Tampilan `khobar-online-1.23.2` (Kode.gs tetap `1.23.0`); **Kode.gs perlu dipasang ulang? tidak**; langkah 4–5 belum.

- 5 Des 2026, Claude (claude.ai) — menangani keluhan lambat dari sisi tampilan: tombol yang diproses menampilkan "Memproses…" dan terkunci; kartu "Server sedang ramai, mohon tunggu" muncul bila tindakan peserta belum selesai setelah ±6 detik (termasuk kirim otomatis saat waktu tes habis); keterangan di layar "Memuat…" yang lama. File baru `sumber/lambat.js`; `uji/server2.js` kini punya `/jeda?ms=`; uji `e2e30`, `e2e31`. Tampilan `khobar-online-1.23.1` (Kode.gs tetap `1.23.0`); **Kode.gs perlu dipasang ulang? tidak**; langkah 3–5 belum.

- 4 Des 2026, Antigravity — menambahkan Bab 0 · Pemanasan (`hari_ke 0`, jadwal buka/tutup per angkatan bawaan Sabtu 08.00 – Ahad 23.59 WIB, dikecualikan dari nilai/peringkat/lencana/sertifikat), catatan otomatis berkelompok (`Log`, ditampung di HP lalu dikirim berkelompok), lembar kendala opsional (`Kendala`), dan laporan Pemanasan di Dashboard Angkatan (tahapan, belum login + Email BCC/.vcf/WA, ringkasan galat, kendala, ekspor CSV); versi **Kode.gs 1.23.0** & tampilan `khobar-online-1.23.0`; **Kode.gs perlu dipasang ulang? YA**; selesai.
- 4 Des 2026, Antigravity — menambahkan usulan nama Arab otomatis tanpa harakat dan lembar konfirmasi "Periksa nama di sertifikat" setiap kali peserta hendak mencetak (bisa diedit pakai Keyboard Arab atau dihapus), plus tombol usulan/hapus di Ubah profil; tampilan `khobar-online-1.22.2` (Kode.gs tetap `1.22.0`); Kode.gs perlu dipasang ulang? tidak; selesai.
- 4 Des 2026, Antigravity — merapikan tampilan admin (kartu angkatan dengan bilah kuota, ringkasan 4 angka & tombol aksi tertata di Dashboard Angkatan, tab Pengaturan 4 bagian) serta menambahkan filter peserta lengkap (gender, kota, presensi grup, pengalaman, WA tidak aktif, nama sama, ditahan, urutan, dan unduh CSV sesuai filter); tampilan `khobar-online-1.22.1` (Kode.gs tetap `1.22.0`); Kode.gs perlu dipasang ulang? tidak; selesai.
- 4 Des 2026, Claude (claude.ai): membuat `AGENTS.md`, `STATUS.md`, `CLAUDE.md`, dan folder `.agents/` supaya bisa bekerja bergantian dengan Antigravity. Tidak ada perubahan aplikasi; Kode.gs tidak perlu dipasang ulang.
