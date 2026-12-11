# CATATAN 11 Des 2026: desain ini sudah DIGANTI oleh tampilan admin v2 (lihat STATUS.md dan kanvas https://claude.ai/artifact/6GpkLGfJ5H14W8KBnkVnZB).

# Desain baru tampilan admin (disetujui Ustadz, 6 Des 2026)

Hanya **tampilan**. Sistem, data, dan `apps-script/Kode.gs` tidak diubah. Kerjakan bertahap; setiap tahap boleh rilis sendiri.

- Mockup: file `*.html` di folder ini (buka di peramban; lebar 390 px untuk HP, `Laptop-Angkatan.html` untuk laptop).
  Kanvas desain di claude.ai: https://claude.ai/artifact/FZJ2mD8LQVqGnYmprKTbPv
- Kode tampilan baru ditaruh di `sumber/admin-ui.js` (dirangkai paling akhir oleh `bangun.py`, jadi menimpa fungsi lama).
- Tema tetap: hijau `--merek`, Poppins, kartu putih bergaris tipis; **satu tombol hijau penuh per layar**; status pakai titik kecil + teks
  (hijau sesuai jadwal, oranye tertinggal 1–3, merah > 3 / WA tidak aktif); daftar berupa baris ringkas, bukan kartu besar.

## Susunan menu akhir
Beranda · Angkatan · Kelas · Peserta · Lainnya (laptop: menu samping sama, dikelompokkan "Persiapan" dan "Lainnya").

## Tahap
- [x] **Tahap 1** (tampilan 1.26.0): menu admin Beranda · Kelas · Peserta · Lainnya. Layar **Lainnya** (`VIEW.lainnya`): Akun saya,
  Testimoni & donasi, Sertifikat, Pembayaran & kontak, Template pesan WA, Google Sheet, Keluar. Pengaturan & Testimoni dibuka dari
  Lainnya dengan tombol kembali (pembungkus `VIEW.sertifikat` / `VIEW.testimoni`).
- [x] **Tahap 2a** (1.27.0): menu Angkatan (`VIEW.daftarAk`) + Beranda "hari ini" (`berandaAdmin` baru di admin-ui.js). Hari ke-n belum ditampilkan (aturan hari aktif per kelas ada di server).
- [x] **Tahap 2b** (1.28.0): Dashboard angkatan pakai baris pil (belum tab sungguhan: Presensi/Pengingat/Peringkat/Pemanasan tetap membuka lembar), daftar ringkas di HP. Rincian tahap 2 semula:
- [x] **Tahap 2 · Angkatan + Beranda** (mockup `Main.html`, `Angkatan.html`, `Laptop-Angkatan.html`):
  - Menu **Angkatan** (`id: 'daftarAk'`): pindahkan daftar kartu angkatan + "Angkatan baru" dari `berandaAdmin` (admin.js).
  - **Beranda** jadi "hari ini": sapaan + tanggal hijriah, kartu angkatan berjalan (hari ke-n dari 24, bilah, tombol Ganti),
    4 angka dalam satu kartu (peserta, hadir grup, lulus, perlu perhatian), kartu pesan grup (pesan.js; tombol Kirim, ikon Ubah/Salin/Tandai),
    daftar "Perlu ditindaklanjuti" (tertinggal > 3 hari, belum di grup, WA tidak aktif, daftar tunggu) yang membuka daftar terfilter.
  - `VIEW.angkatan` (Dashboard): ganti tumpukan tombol dengan **tab** Peserta · Presensi grup (`lembarHadir`) · Pengingat WA (`lembarPengingat`)
    · Peringkat (`lembarPeringkatAdmin`) · Pemanasan (`kartuPemanasanAdmin`/`lembarPemanasanAdmin`). Ubah angkatan, Sertifikat angkatan,
    Unduh rekap pindah ke tombol ⋯ di kepala halaman. Kartu Pemanasan besar dihapus dari atas.
  - Daftar peserta di HP: baris ringkas (avatar, nama, L/P · kota, "Bab x/20" + bilah, keterangan bertitik), bukan tabel. Tabel tetap di laptop
    dengan kolom Nama, Kota, Bab, Tes, Nilai, Grup WA, Keterangan.
- [x] **Tahap 3 · Detail peserta** (1.29.0; isi ditata ulang, tetap lembar bawah, belum halaman penuh) (mockup `Detail-Peserta.html`): `lembarPeserta` jadi halaman penuh: kepala, Kirim WA (utama) + Kirim email,
  4 angka, Nilai tes + Reset per tes, Data peserta (+ Ubah), daftar "Kelola" (Pindahkan, Perpanjang, Atur ulang password, Tandai WA tidak aktif),
  Batalkan terpisah (merah). Bukti bayar & cetak sertifikat tetap bersyarat.
- [x] **Tahap 4 · Kelas & Materi** (1.30.0; unit per pekan + bilah siap; tab Aturan/Promosi belum) (mockup `Kelas.html`): pemilih kelas (+ Kelas baru), bilah "Konten siap x dari n", tab Unit & soal · Aturan · Promosi
  (Landing page, Tautan & QR, Flyer), tombol "Lihat sebagai peserta" di kepala. Unit dikelompokkan per pekan (bisa dilipat), satu baris per bab
  dengan status Materi / Tes.
- [x] **Tahap 5 · Pengaturan & Peserta** (1.31.0; template dibuka di tempat dengan `<details>`, bukan lembar) (mockup `Template-WA.html`): Template WA jadi daftar berkelompok (Sebelum/Selama/Akhir kelas/Lainnya),
  ketuk untuk mengubah satu template di lembar. Peserta & Alumni pakai baris ringkas seperti daftar peserta angkatan.

## Sisa kecil (opsional)
- Angka "hari ke-n dari 24" di Beranda (perlu dikirim server, karena aturan hari aktif per kelas).
- Tab Aturan / Promosi di Kelas & Materi; detail peserta sebagai halaman penuh; kartu Pesan grup bergaya mockup (tombol ikon Ubah/Salin/Tandai).

Uji setiap tahap dengan server tiruan (lihat `sumber/README.md`) di lebar 390 px dan 1366 px.
