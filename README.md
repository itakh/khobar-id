# KHOBAR Kelas Online

Aplikasi kelas online mandiri KHOBAR (Kelas Halaqoh Bahasa Arab). Tema dan komponennya sama dengan aplikasi KHOBAR. Bedanya ada di aturan: kelas berbasis angkatan, materi terbuka bertahap, tidak ada absensi, dan kelulusan dihitung otomatis.

- **Tampilan**: `index.html` di GitHub Pages.
- **Server**: `apps-script/Kode.gs` (Google Apps Script yang menempel di satu Google Sheet).
- **Waktu**: semua buka/kunci memakai jam server WIB, bukan jam HP peserta.
- **Keamanan**: Sheet tidak dibuka untuk publik. Kunci jawaban tidak dikirim ke browser karena penilaian dilakukan di server. Password disimpan sebagai hash.

## Memasang (sekali saja)

1. Buat Google Sheet baru, misalnya "KHOBAR Kelas Online – Data". **Jangan dibagikan ke publik.**
2. Di Sheet: **Ekstensi → Apps Script**. Hapus isi `Code.gs`, tempel isi `apps-script/Kode.gs`.
   Buka ⚙ Setelan proyek, centang "Tampilkan file manifes appsscript.json", lalu tempel isi `apps-script/appsscript.json`.
3. Di editor Apps Script, pilih fungsi `siapkanSheet` lalu klik **Jalankan**, dan izinkan aksesnya.
   Tab yang dibuat: Akun, Kelas, Unit, Soal, Angkatan, (tersembunyi:) Pendaftaran, Progres, Percobaan, Sesi.
   Kelas **Pengantar Ilmu Sharaf** (49 unit) dan **Angkatan 1** (status `draf`) langsung terisi.
4. **Terapkan → Deployment baru → Aplikasi web**. Jalankan sebagai: *Saya*. Akses: *Siapa saja*. Salin alamat `/exec`.
5. Di `index.html` baris 4, ganti `ISI_ALAMAT_EXEC_APPS_SCRIPT` dengan alamat `/exec` tadi.
6. Aktifkan GitHub Pages di repo ini (Settings → Pages → branch `main`, folder `/`).
7. Buka aplikasinya. Layar pertama meminta pembuatan **akun admin**. Admin masuk dengan nomor WA + password.

Saat mengubah `Kode.gs` di kemudian hari, pakai **Kelola deployment → Edit → Versi baru**, bukan "Deployment baru", supaya alamat `/exec` tidak berubah.

## Mengelola kelas dari aplikasi (Fase 2)

Masuk dengan akun admin. Menunya ada tiga:

- **Angkatan**: buat atau ubah angkatan (tanggal mulai, grup WA, buka/tutup pendaftaran). Tombol **Dashboard** menampilkan tabel peserta (bab, tes, nilai, status), filter *tertinggal > 3 hari* dan *tinggal ujian*, serta tombol **Unduh rekap** (CSV). Ketuk satu peserta untuk tindakan berikut: chat WA, pindahkan ke angkatan lain, perpanjang batas waktu, atur ulang password, batalkan pendaftaran, dan reset percobaan tes terakhir.
- **Kelas & Materi**: aturan kelas (hari aktif, jam rilis, masa normal/toleransi, batas lulus, bobot, kesempatan), lalu tiap unit: judul, audio, dan ringkasan (dengan pratinjau). Unit tes punya tombol **Soal** untuk impor TSV, dengan format sama seperti menu Impor Soal KHOBAR.
- **Sertifikat**: nama lembaga, kota, tampilan nilai (predikat / predikat + nilai / tanpa nilai), nama pengajar dan pimpinan, serta unggah tanda tangan dan stempel (latar putih dihapus otomatis). Ada tombol **Lihat contoh**.
- **Akun Saya**.

Sheet tetap bisa diedit langsung sebagai cadangan. Bila perubahan belum terlihat, pakai menu **KHOBAR → Terapkan perubahan sekarang**.

Isi kolom di Sheet (bila mengedit langsung):

| Tab | Yang diisi |
|---|---|
| **Angkatan** | `tanggal_mulai` (sebaiknya hari Senin), tautan grup WA ikhwan/akhawat, lalu ubah `status` menjadi `buka`. `batas_normal` dan `batas_toleransi` boleh dikosongkan: otomatis 1 bulan + 1 bulan. |
| **Unit** | `judul` (judul bab), `konten` (ringkasan, dengan format sama seperti menu Materi KHOBAR: `# judul`, `- butir`, `**tebal**`), dan `audio_url`. |
| **Soal** | Kolom pertama `paket_soal_id` (mis. `PIS-TH01`, `PIS-TP1`, `PIS-UA`), lalu kolom TSV bank soal KHOBAR apa adanya: Tipe, Bab, Soal, A–F, Kunci, Pembahasan, Poin. Hasil impor TSV lama bisa langsung ditempel setelah kolom paket. |
| **Kelas** | `aturan_json` mengatur hari aktif, jam rilis, masa normal/toleransi, batas lulus, bobot, dan jumlah kesempatan. Semua bisa diubah per kelas. |

**Audio**: unggah MP3 ke folder Google Drive milik akun yang men-deploy (tidak perlu dibagikan), lalu tempel tautan berbagi atau ID filenya di `audio_url`. Server hanya mengirim audio ke peserta yang kuncinya sudah terbuka. Agar cepat dimuat dari HP, simpan audio dalam **MP3 mono 48–64 kbps** (±4–5 MB untuk 10 menit).

**Soal uraian** tidak dinilai otomatis, jadi jangan dipakai di tes kelas ini.

**Lupa password**: menu **KHOBAR → Atur ulang password peserta…**, masukkan nomor WA. Password baru 6 angka akan tampil dan bisa dikirim ke peserta.

## Landing page, flyer, biaya, testimoni (versi 1.3)

- **Landing page** per kelas: `…/khobar-id/?info=PIS`. Isinya terdiri dari pembuka, harga (Gratis/Rp), keunggulan, jadwal angkatan (otomatis), alur belajar (otomatis dari aturan kelas), cocok untuk siapa, pengajar, testimoni pilihan, dan tanya-jawab. Tombol **Daftar sekarang** menempel di bawah layar dan langsung membuka formulir pendaftaran kelas itu. Teksnya diubah di **Kelas & Materi → Landing page**, dan bisa dikembalikan ke isi bawaan.
- **Flyer**: **Kelas & Materi → Flyer**, ukuran Feed IG 4:5 (1080×1350) atau Status WA 9:16 (1080×1920), diunduh sebagai PNG. Nama kelas, angkatan yang dibuka, tanggal mulai, harga, 4 poin (diatur di editor landing page), dan QR ke landing page terisi otomatis, jadi tinggal diunduh ulang setiap ada angkatan baru.
- **Biaya kelas**: di Aturan kelas (0 = gratis). Peserta kelas berbayar melihat info rekening/QRIS dan formulir bukti transfer di Beranda. Materi tetap terkunci sampai admin menekan **Verifikasi** di lembar peserta (Dashboard → filter *Menunggu verifikasi*). Bila ditolak, alasannya tampil ke peserta dan peserta bisa mengirim ulang.
- **Sebelum unduh sertifikat**: peserta wajib memberi rating 1–5 dan testimoni, sedangkan saran opsional. Peserta juga bisa mencentang izin agar testimoninya ditampilkan. Untuk kelas gratis, setelah itu muncul halaman donasi yang **boleh dilewati**.
- **Testimoni** (menu admin): rata-rata rating, semua testimoni dan saran, tombol *Tampilkan di landing page* (hanya untuk yang mengizinkan), serta daftar konfirmasi donasi.
- **Pengaturan**: rekening, QRIS, pesan donasi, akun media sosial, dan WA admin.

## Batas waktu, peringkat, kuis latihan (versi 1.4)

- **Batas waktu tes** diatur per kelas (Aturan → Batas waktu, dalam menit; bawaan: harian 15, pekanan 30, ujian 60; 0 = tanpa batas). Waktu dihitung di server sejak peserta menekan Mulai dan tetap berjalan walau aplikasi ditutup. Saat habis, jawaban terkirim otomatis. Jawaban yang terlambat karena sinyal masih diterima sampai 5 menit. Pengerjaan yang ditinggal melewati batas itu dinilai 0 dan kesempatannya terpakai. Lama pengerjaan setiap tes dicatat.
- **Peringkat angkatan** (menu Peringkat untuk peserta, tombol Peringkat di Dashboard admin) tampil sejak hari pertama. Urutannya: (1) nilai sementara tertinggi, (2) bila sama, total pengerjaan tes wajib paling sedikit (yang lebih sering memakai kesempatan kedua berada di bawah), (3) bila masih sama, total durasi paling singkat. Nilai sementara memakai bobot nilai akhir atas tes yang sudah dibuka (terlewat = 0). Peringkat terus diperbarui dan menjadi final setelah masa toleransi angkatan berakhir.
- **Kuis latihan** memakai layar permainan KHOBAR: ubin berwarna, hitung mundur per soal (diatur di Aturan, bawaan 20 detik), skor 600–1000 per soal (makin cepat makin besar), umpan balik dan pembahasan, serta papan peringkat angkatan (skor terbaik dan jumlah main). Skor dihitung ulang di server. Kunci kuis latihan dikirim ke HP agar umpan balik langsung tampil (kuis ini tidak dinilai); kunci tes yang dinilai tetap tidak pernah dikirim.

## Beberapa kelas sekaligus, kelas ditutup, alumni (versi 1.5)

- Kelas yang berbeda boleh berjalan dalam periode yang sama. Satu akun bisa ikut beberapa kelas. Beranda, Materi, dan Peringkat punya tombol pemilih kelas, dan setiap kelas punya jadwal, peringkat, nomor sertifikat (`KHOBAR/PIS/…`, `KHOBAR/PIN/…`), landing page, dan flyer sendiri. Peserta yang sedang belajar tetap melihat "Kelas lain yang dibuka" di Beranda. Tautan `?daftar=KODE` juga bisa dipakai peserta yang sudah punya akun.
- Setelah masa toleransi berakhir, angkatan berlabel "Selesai". Semua data tetap tersimpan, dan Dashboard, Peringkat (final), rekap, serta sertifikat tetap bisa dibuka admin. Peserta tetap bisa masuk, melihat riwayat, dan mengunduh sertifikat, tetapi materi dan tes angkatan itu terkunci.
- Menu **Peserta & Alumni** (admin): semua akun lintas kelas dan angkatan, dengan badge *Alumni ×n*, *Ikut n kelas*, dan *Sedang belajar*. Ada filter (alumni, ikut > 1 kelas, per kelas), pencarian, detail riwayat tiap orang (beserta tautan ke dashboard angkatan dan sertifikat), dan unduh CSV. Peserta juga melihat badge alumninya di Profil.
- "Akun Saya" admin ada di menu Pengaturan dan di tombol avatar.

## Pengingat WA & format ringkasan (versi 1.6)

- **Dashboard angkatan → Pengingat (n)**: daftar peserta yang perlu diingatkan, disusun otomatis dari progres masing-masing. Jenis pesan dipilih otomatis (belum mulai, materi hari ini, tes harian belum dikerjakan, tertinggal, tes pekanan, ujian, masa toleransi, remedial, belum bayar, selamat lulus, ajak daftar lagi). Tombol WA membuka WhatsApp dengan pesan yang sudah terisi nama dan detailnya; Anda tinggal menekan kirim. Yang sudah dikirim hari ini ditandai. Dari lembar peserta juga ada tombol **Kirim WA** dengan pilihan template. Template bisa diubah di **Pengaturan → Template pesan WA**.
- **Format ringkasan materi**: `# Judul kecil`, `- butir`, `1. butir bernomor`, `> catatan` (kotak hijau), `**tebal**`, `*miring*` atau `_miring_`, dan baris kosong untuk jarak. Teks Arab otomatis memakai huruf Arab. Baris campuran (Indonesia + Arab) dibaca kiri-ke-kanan.

## Kuota angkatan, tombol kembali, tabel, salinan di HP (versi 1.7)
- **Kuota per angkatan** (bawaan 50, diubah di form angkatan; 0 = tanpa batas). Bila penuh, pendaftar berikutnya otomatis masuk angkatan berikutnya yang sudah dibuka; bila belum ada, masuk daftar tunggu dan otomatis ditempatkan begitu angkatan baru dibuat, urut tanggal daftar. Kursi yang kosong karena peserta dibatalkan/dipindah langsung diisi daftar tunggu.
- **Tombol kembali HP** menutup lembar atau kembali ke halaman sebelumnya; aplikasi baru tertutup setelah dua kali kembali di Beranda. (Chrome Android melewati entri riwayat yang dibuat tanpa sentuhan, jadi entri baru dibuat setelah sentuhan pertama.)
- **Tabel di ringkasan**: `| Bentuk | Kata | Arti |`, lalu baris `|---|---|---|` agar baris pertama menjadi judul kolom. Tabel yang judulnya Arab semua dibaca kanan-ke-kiri. Tabel lebar bisa digeser di HP.
- **Salinan di HP**: ringkasan bab yang pernah dibuka langsung tampil; audio yang pernah diputar disimpan di HP sehingga tidak diunduh ulang (diunduh ulang otomatis bila file audio diganti; dihapus saat keluar akun).

## Editor soal (versi 1.8)
- Menu **Soal** di tiap unit tes: ketuk soal untuk mengubahnya (tipe, teks, pilihan, kunci, pembahasan, bab, poin, nomor urut), **Soal baru** untuk mengisi satu per satu, **Hapus**, dan pratinjau tampilan peserta dengan kunci ditandai. Ada keyboard Arab yang mengetik di kolom terakhir yang diketuk. Tempel TSV tetap tersedia.
- **Kunci paket:** selama ada peserta di angkatan yang masa belajarnya (termasuk toleransi/perpanjangan) belum berakhir yang sudah mengerjakan paket itu, soal hanya bisa direvisi isinya: tidak bisa ditambah, dihapus, digeser, diganti tipe, atau diganti lewat impor. Begitu masa angkatan itu berakhir, paket bebas diubah untuk angkatan berikutnya. Nilai angkatan lama tidak berubah karena nilai disimpan saat tes dikirim.

## Mode peserta untuk admin (versi 1.9)
- Menu **Kelas & Materi → Lihat sebagai peserta**. **Pratinjau**: semua bab dan tes terbuka, kesempatan tes tak terbatas, untuk mengecek audio, ringkasan, dan soal. **Ikut angkatan**: admin terdaftar di angkatan dan melihat persis seperti peserta (terkunci sesuai jadwal).
- Pendaftaran admin ditandai kolom `uji` di tab Pendaftaran dan tidak dihitung di dashboard, peringkat, kuota, pengingat, alumni, papan kuis peserta, kunci paket soal, maupun nomor sertifikat (nomornya `KHOBAR/PIS/CONTOH`). Penilaian kelas dari mode ini tidak disimpan.
- Label **Pratinjau / Ikut angkatan** di bagian atas: ketuk untuk **Mulai ulang** (hapus progres uji) atau **Kembali ke admin**.

## Pemilih kelas & susun otomatis (versi 1.10)
- Ganti kelas lewat tombol dropdown di atas halaman (admin: Kelas & Materi; peserta: Beranda, Materi, Peringkat). Pilihannya muncul sebagai lembar dari bawah di HP.
- **Susun otomatis**: saat membuat kelas baru (atau tombol di kelas yang masih kosong), isi jumlah bab dan bab per pekan; semua unit dibuat sekaligus: materi + tes harian per hari aktif, kuis latihan + tes pekanan di hari aktif terakhir tiap pekan, ujian akhir di hari aktif pertama sesudah pekan terakhir. ID: KODE-M01, KODE-TH01, KODE-KL1, KODE-TP1, KODE-UA.

## Daftar tunggu, tahan pendaftaran, hapus akun (versi 1.11–1.12)
- **Daftar tunggu**: ketuk kotak "daftar tunggu" di Beranda admin. Urut sesuai waktu daftar; tombol chat WA dan **Tempatkan** (boleh melewati kuota).
- **Tahan pendaftaran** (Peserta & Alumni → akun → Tahan pendaftaran): per kelas, untuk 1/2/3 angkatan (dihitung dari angkatan yang dimulai sesudah hari itu) atau sampai dicabut; opsional sekaligus membatalkan pendaftaran yang sedang berjalan. Disimpan di kolom `Akun.tahan_json`.
- **Hapus akun**: menghapus permanen akun dan seluruh datanya (pendaftaran, progres, nilai, skor kuis, ulasan, donasi, sesi); kursinya diberikan ke daftar tunggu. Akun dengan nama sama diberi tanda "Nama sama ×n" untuk membantu menemukan pendaftaran dobel.

## Lencana pencapaian (versi 1.14)
Semua peserta bisa meraihnya (tidak bersaing); tampil di Beranda (kartu Pencapaian dengan progres) dan di samping nama di Peringkat. Dihitung otomatis dari data yang ada:
- **Mubakkir** (مُبَكِّر, bersegera): 5 bab disimak ≤ 3 jam setelah rilis.
- **Istiqamah** (اِسْتِقَامَة): 5 bab berturut-turut selesai di hari rilisnya.
- **Tamam** (تَمَام, pekan tuntas): semua materi & tes wajib satu pekan selesai sebelum hari terakhir pekan itu berakhir (bisa ×n).
- **Kamil** (كَامِل, nilai sempurna): nilai 100 di tes harian/pekanan/ujian (bisa ×n).
- **Khatam** (خَتْم): seluruh materi disimak.
- **Najih** (نَاجِح): lulus.
Definisi ada di konstanta `LENCANA` di Kode.gs.

## Saat server lambat (versi 1.23.1, tampilan saja)
- Tombol yang sedang diproses menampilkan putaran + tulisan **"Memproses…"** (setelah 10 detik: "Masih memproses…") dan tetap terkunci sampai selesai, jadi tidak bisa terkirim dua kali.
- Bila tindakan peserta (lewat tombol, atau kirim otomatis saat waktu tes habis) belum selesai setelah ±6 detik, muncul kartu di atas layar: "Server sedang ramai — mohon tunggu, jangan ketuk ulang atau menutup halaman ini". Setelah ±25 detik: "Masih diproses…". Hilang sendiri setelah selesai.
- Layar "Memuat…" yang lebih dari ±6 detik diberi keterangan agar peserta tidak memuat ulang halaman.
- **Materi langsung terbuka (1.23.2)**: lembar materi terbuka seketika. Bila materi itu pernah dibuka di HP yang sama, isinya tampil dari salinan di HP lalu diperbarui diam-diam dari server; bila belum, tampil tanda "Membuka materi…". Beranda, riwayat, dan peringkat sejak dulu sudah memakai salinan di HP.
- **Pemanas server (1.24.0, Kode.gs)**: fungsi `panaskanServer` dijalankan pemicu waktu tiap 5 menit. Ia menjaga salinan tabel tetap (Kelas, Unit, Soal, Angkatan, Pengaturan) selalu ada di cache (umur cache 10 menit), sehingga permintaan peserta jarang membaca Sheet dari awal. Tidak menulis ke Sheet; pukul 00.00–03.59 WIB dilewati. Pemicu dipasang sekali secara manual: editor Apps Script → ikon jam **Pemicu** → **Tambahkan Pemicu** → fungsi `panaskanServer`, deployment *Head*, sumber *Berbasis waktu*, jenis *Pewaktu menit*, *Setiap 5 menit* → Simpan. Tidak perlu izin tambahan.
- **Rampingkan data (1.25.0, Kode.gs)**: menu Sheet **KHOBAR → Rampingkan data…** menampilkan jumlah baris lalu meminta persetujuan: sesi login yang sudah keluar/kedaluwarsa (>60 hari) dihapus; catatan Log >14 hari dipindah ke tab tersembunyi "Arsip Log"; data uji mode peserta admin (Pendaftaran, Progres, Percobaan, KuisSkor yang `uji`) dipindah ke tab "Arsip …" hanya bila disetujui pada pertanyaan kedua. Data peserta asli tidak disentuh. Bisa dijalankan kapan saja, misalnya sepekan sekali.
- **Kecepatan audio & larangan melompat (1.25.0, tampilan)**: tombol 1× / 1,5× / 2× di bawah pemutar (pilihan diingat di HP). Selama materi belum selesai, peserta boleh mundur tetapi tidak bisa melompat melewati bagian terjauh yang sudah didengar (diingat di HP); setelah selesai, bebas digeser.
- Kode: `sumber/lambat.js`, `bukaMateri` di `sumber/app.js`, `panaskanServer` & `rampingkan_` di Kode.gs. Uji Node: `uji/uji14.js`, `uji/uji15.js`; e2e `uji/e2e33.js`. Uji: `uji/e2e30.js`, `uji/e2e31.js`, `uji/e2e32.js` (server tiruan bisa diperlambat lewat `/jeda?ms=`).

## Buku panduan peserta (versi 1.22)
- `panduan-peserta.pdf` (versi ringan ±2,5 MB, gambar JPEG) disimpan di repo; tautan bawaan `…/khobar-id/panduan-peserta.pdf`.
- Pengaturan → **Tautan buku panduan peserta** (`linkPanduan`): bila diisi (mis. tautan Google Drive), dipakai menggantikan tautan bawaan.
- Peserta melihat baris **Buku panduan peserta** di Profil (selalu) dan di Beranda selama menunggu kelas dimulai / di daftar tunggu.

## Nomor WA tidak aktif, email wajib, konfirmasi nomor (versi 1.21)
- **Email wajib** saat mendaftar (dicek di klien dan server), sebagai jalur cadangan bila nomor WA tidak bisa dihubungi. Akun lama tanpa email tidak terpengaruh.
- **Konfirmasi nomor sebelum mendaftar:** lembar "Periksa nomor WhatsApp" menampilkan nomor dalam format rapi (+62 812-3456-7890) dengan tombol Perbaiki / Benar, daftar.
- **Tandai WA tidak aktif** (admin, di detail peserta Dashboard angkatan dan Peserta & Alumni): kolom `Akun.wa_tidak_aktif`; badge "WA tidak aktif"; Beranda peserta menampilkan peringatan + tombol chat WA admin (`kontakWa` di Pengaturan). Tanda lepas otomatis bila nomornya diganti lewat Ubah data.
- **1.21.1, lembar Presensi grup:** **Ekspor kontak** (.vcf; semua atau yang belum tercatat; ikhwan/akhawat), nama kontak diawali kode kelas + nomor angkatan + I/A, mis. `PIS01I Ahmad Fauzi` / `PIS01A Siti Aisyah`; akun bertanda WA tidak aktif tidak ikut. **Email ke yang belum** tercatat: satu email per grup (ikhwan/akhawat) dengan semua alamat di BCC, tanpa nama; tombol buka aplikasi email (`mailto:?bcc=`) bila daftar tidak terlalu panjang, plus salin daftar email & isi email.
- **Kirim email** (bila peserta mengisi email): membuka aplikasi email admin (`mailto:`) dengan pesan meminta nomor WA yang benar.

## Nomor WA disimpan sebagai teks + ubah data akun (versi 1.20)
- Perbaikan bug: `tulisNilai_` mengubah angka 1e12–1e13 menjadi tanggal (untuk kolom waktu), sehingga nomor WA 13 digit (62812…) yang terbaca sebagai angka lalu ditulis ulang (mis. saat login memperbarui `terakhir_masuk`) tersimpan sebagai tanggal tahun 2169. Login tetap berjalan karena nilainya dibaca kembali sebagai milidetik, tetapi Sheet sulit dibaca/diedit.
- Kini kolom di `KOLOM_TEKS` (`no_wa`) selalu ditulis sebagai teks dan berformat teks biasa (`@`). `perbaikiNoWa_()` berjalan sekali otomatis pada permintaan pertama setelah versi ini dipasang (penanda `perbaikan_no_wa_1` di Script Properties) dan mengembalikan nilai tanggal/angka menjadi teks nomor aslinya. Bisa dijalankan ulang dari menu Sheet KHOBAR → Periksa & perbaiki format nomor WA (menampilkan nomor yang perlu dicek manual).
- **1.20.1 (perbaikan atas 1.20.0):** v1.20.0 mengubah format kolom ke teks *sebelum* membaca nilainya, sehingga sel tanggal terbaca sebagai nomor seri hari (mis. 98268) dan tertulis begitu. Kini nilai dibaca dulu baru format diubah, format kolom tidak lagi diubah di `lembar_`, penanda baru `perbaikan_no_wa_2`. Untuk nomor yang telanjur rusak: menu Sheet **KHOBAR → Pulihkan nomor WA dari salinan versi lama…** (salinan dari File → Histori versi), dicocokkan per id akun; hanya nomor yang tidak wajar yang diganti.
- Admin: Peserta & Alumni → akun → **Ubah data** (nama, nama sertifikat, jenis kelamin, nomor WA, kota, email); nomor dicek tidak kembar. Peserta tetap tidak bisa mengubah nomornya sendiri.

## Tutup pendaftaran bila kuota penuh (versi 1.19)
Pilihan per kelas (form Kelas → "Bila kuota penuh atau angkatan sudah berjalan"): **Masuk daftar tunggu** (bawaan, seperti sebelumnya) atau **Tutup pendaftaran** (`aturan.saat_penuh = 'tutup'`).
- Mode tutup: bila tidak ada angkatan yang menerima pendaftar (kuota penuh, atau angkatan sudah berjalan), pendaftaran baru ditolak (`TUTUP`) sebelum akun dibuat. Formulir daftar menyembunyikan isian dan menampilkan tombol saluran WhatsApp (`linkInfo`) dan Instagram (`sosmed`); landing page menyembunyikan tombol daftar dan menampilkan kedua tombol itu. Pada kuota dipisah, penutupan berlaku per jenis kelamin.
- Daftar tunggu yang sudah ada tetap ditempatkan otomatis bila kuota ditambah; admin tetap bisa menempatkan manual.

## Coba ulang otomatis saat server ramai (versi 1.18)
Apps Script membatasi 30 eksekusi bersamaan per akun pemilik (semua peserta dihitung bersama). Saat batas itu tercapai, atau antrean tulis penuh (`kunciTulis_` gagal dalam 25 detik → kode `SIBUK`), aplikasi mencoba ulang otomatis sampai 3 kali dengan jeda bertambah + acak (±1–2, 3–4, 5–6 detik) dan menampilkan toast "Server sedang ramai. Mencoba lagi otomatis…".
- 1.18.1: tes yang sudah dimulai sebelum masa angkatan berakhir (24.00 hari terakhir toleransi) tetap bisa dikirim lewat tengah malam selama waktunya belum habis; sebelumnya ditolak "Masa angkatan sudah berakhir".
- Permintaan baca diulang untuk semua galat sementara.
- Permintaan tulis (kirim tes, tandai selesai, dll.) hanya diulang bila jelas belum diproses: ditolak sebelum dijalankan (HTTP galat / halaman galat Google) atau `SIBUK`. Putus sinyal/waktu habis pada permintaan tulis tidak diulang agar tidak tercatat dua kali.

## Pesan harian grup WhatsApp (versi 1.17)
Pesan yang sudah disiapkan untuk dikirim admin secara manual ke grup (tanpa WhatsApp API berbayar).
- Beranda admin → kartu **Pesan grup hari ini** per angkatan: pratinjau, **Kirim ke grup** (satu pesan untuk kedua grup; membuka `wa.me/?text=` dengan pesan terisi, admin memilih grup ikhwan & akhawat lalu kirim; otomatis ditandai terkirim, ✓ untuk membatalkan), tombol salin sebagai cadangan, **Semua pesan** (daftar per tanggal; pesan hari lain bisa dikirim kapan saja).
- Jadwal dibentuk otomatis dari jadwal unit: `pra` (sehari sebelum mulai), `bab<N>`, `pekan<N>` (tes pekanan), `ujian`, `ahad<k>`, kunci posisi `babTengah`/`babAkhir`/`pekanAkhir`/`ahadUjian` (tetap tepat untuk kelas dengan jumlah bab/pekan berbeda; bab/pekan/ahad tanpa teks khusus memakai `babUmum`/`pekanUmum`/`ahadUmum`), `jeda<k>`, `normalAkhir`, lalu masa toleransi tiap Senin & Kamis (`t<k>`) dan `akhir`. Teks bawaan di `PESAN_BAWAAN` (Kode.gs); perubahan admin per kelas di tabel `PesanGrup`; tanda terkirim di `PesanKirim`.
- Placeholder: {sapaan} (Pengaturan `sapaan`, bawaan "Ikhwah wa akhawat fillah"), {bab_judul}, {link_unit} (tautan langsung `?u=<unitId>` yang membuka bab/tes itu setelah masuk), {link}, {cakupan}, {tgl_ujian}, {akhir_normal}, {akhir_toleransi}, {sisa_toleransi}, dll. Baris yang placeholder-nya kosong dibuang.

## Kuota dipisah ikhwan & akhawat (versi 1.16)
- Form angkatan → **Kuota peserta**: *Gabungan* (satu angka, seperti sebelumnya) atau *Dipisah ikhwan & akhawat* (kursi ikhwan dan kursi akhawat). Kolom `Angkatan.kuota_jk` = Y, `kuota_l`, `kuota_p`; kosong = 50, 0 = tanpa batas.
- Kuota dipisah dihitung sendiri-sendiri: bila kursi ikhwan penuh, pendaftar ikhwan masuk angkatan berikutnya/daftar tunggu, sedangkan akhawat tetap masuk (dan sebaliknya). Daftar tunggu ditempatkan otomatis urut waktu daftar, per jenis kelamin.
- Kartu angkatan admin: "Ikhwan 25/50 · Akhawat 25/50" + label "Kursi ikhwan penuh"/"Kursi akhawat penuh"/"Penuh". Landing page: catatan kursi per jenis kelamin dan kotak Kuota "Ikhwan 50 kursi · Akhawat tersisa 4". Pesan setelah daftar: "Kuota ikhwan Angkatan 2 sudah penuh…".

## Presensi grup WhatsApp (versi 1.15)
Memastikan setiap peserta angkatan sudah masuk grup WA sebelum info pra-belajar dibagikan. (Sengaja tidak memakai kata "absen", yang berarti tidak hadir.)
- Setiap angkatan punya kode acak (kolom `Angkatan.kode_hadir`, dibuat otomatis). Tautan presensi grup ikhwan `?hadir=<kode>L`, grup akhawat `?hadir=<kode>P`; tautan ikhwan hanya menerima akun ikhwan, begitu pula akhawat.
- Peserta mengetuk tautan yang disematkan di grup → aplikasi terbuka (bila belum masuk, diminta masuk dulu) → waktu kehadiran tersimpan di `Pendaftaran.grup_pada`.
- Beranda peserta yang belum tercatat menampilkan kartu "Konfirmasi kehadiran di grup" beserta tombol buka grup; kartu hilang setelah tercatat.
- Admin: Dashboard angkatan → **Presensi grup x/y**: salin pesan berisi tautan presensi per grup, daftar Belum/Sudah tercatat per ikhwan/akhawat, tombol WA (template "Belum tercatat di grup WA"), tandai manual, dan Ganti tautan (kehadiran yang sudah tercatat tetap tersimpan). Kartu angkatan di Beranda admin menampilkan "x/y hadir di grup". Selama kelas belum dimulai, peserta yang belum tercatat otomatis masuk daftar Pengingat dengan saran pesan ini.

## Sertifikat & transkrip

- Nomor diberikan otomatis saat peserta lulus, dengan urutan per angkatan: `KHOBAR/[kode kelas]/A[angkatan]/[urut]`.
- Peserta mengunduh sertifikat dari Beranda atau Riwayat, lalu memilih Simpan PDF di dialog cetak (A4 mendatar, margin Tidak ada, centang Grafis latar). Pilihan "Keduanya" menghasilkan halaman depan sertifikat dan halaman belakang transkrip.
- Admin bisa mencetak semua sertifikat satu angkatan dari Dashboard, atau milik satu peserta dari lembar peserta.
- QR di sertifikat dan transkrip membuka halaman `?kode=…` yang menampilkan status: asli, tidak berlaku (pendaftaran dibatalkan), atau tidak terdaftar. Halaman ini juga bisa dibuka dari tautan "Cek keaslian sertifikat" di layar masuk.
- Predikat: 100 Mumtaz Murtafi', 90–99 Mumtaz, 80–89 Jayyid Jiddan, 70–79 Jayyid, 60–69 Maqbul.

## Keamanan kode yang publik

Repo ini publik karena GitHub Pages gratis memerlukannya. Itu aman, sebab `Kode.gs` tidak berisi rahasia apa pun: tidak ada password, kunci API, ID Sheet, atau data peserta. Semua data ada di Sheet yang tidak dibagikan, dan setiap permintaan diperiksa di server (token sesi, hak admin, kepemilikan data, kunci waktu). **Jangan pernah menulis password atau kunci rahasia di file repo.** Bila suatu saat perlu, simpan di Apps Script → Setelan proyek → *Properti skrip*.

Setelah mengganti `Kode.gs`, terapkan dengan **Kelola deployment → Edit → Versi baru**.

## Aturan yang berjalan (Pengantar Ilmu Sharaf)

- Rilis setiap hari aktif (Senin–Sabtu) pukul 08.00 WIB. Bab 1–5 di pekan 1 (Senin–Jumat), tes pekanan di hari Sabtu, dan ujian akhir di Senin pekan 5.
- Dua kunci: waktu rilis sudah lewat **dan** urutannya diikuti (materi N butuh materi N−1 dan tes harian N−1; tes harian butuh materinya; tes pekanan butuh lima tes harian pekan itu; ujian butuh keempat tes pekanan).
- Tombol "Selesai mendengar" aktif setelah audio diputar ≥95%, dan posisi terakhir disimpan. "Selesai membaca" aktif setelah teks digulir sampai bawah.
- Kuis latihan (Sabtu): opsional, tidak dinilai, boleh diulang. Kunci dan pembahasan tampil setelah dikirim.
- Tes: 2 kesempatan, nilai tertinggi yang dipakai. Nilai akhir = harian 20% + pekanan 30% + ujian 50%. Lulus bila semua tes wajib dikerjakan dan nilai akhir ≥ 60.
- Pendaftar setelah angkatan dimulai masuk daftar tunggu, lalu otomatis ditempatkan begitu ada angkatan berikutnya yang berstatus `buka`.
- Setelah masa toleransi berakhir, materi dan tes angkatan itu tertutup. Riwayatnya tetap ada.

## Fase

- [x] Fase 1: repo + tema, Sheet + Apps Script, daftar/masuk/beranda, materi dua kunci, tes dengan penilaian di server, status otomatis.
- [x] Fase 2 (bagian 7–8): dashboard admin, kelola angkatan/kelas/unit/soal dari aplikasi, tindakan manual, kuis latihan.
- [x] Fase 2 (bagian 9): sertifikat (desain sertifikat KHOBAR) + transkrip nilai, keduanya A4 mendatar untuk cetak bolak-balik, nomor `KHOBAR/PIS/A01/007`, QR dan halaman cek keaslian `?kode=`.
- [ ] Fase 3: riwayat lintas angkatan, ekspor, penyempurnaan.

## Periksa jawaban isian (versi 1.32.0 server, tampilan 1.39.0)
Dashboard angkatan → Lainnya → **Periksa jawaban isian**. Pilih tes, lalu tiap soal isian menampilkan jawaban berbeda yang dinilai salah beserta jumlah pesertanya (jawaban yang sama setelah harakat, spasi, dan tanda baca diabaikan dikelompokkan). **Terima** menambahkan jawaban itu ke kolom Kunci di Sheet (dipisah `|`) dan menilai ulang semua pengerjaan yang memakai paket soal itu, termasuk peserta yang mengerjakan nanti. Status lulus dan nilai akhir ikut diperbarui; peringkat menyusul paling lambat 5 menit. Jawaban tambahan bisa dibatalkan (× di chip); kunci utama tidak bisa dihapus dari sini.

## Progres per bab (versi 1.33.0 server, tampilan 1.40.0)
Dashboard angkatan → pil **Progres bab**. Satu baris per bab: jumlah peserta yang sudah menyimak materi, yang sudah mengerjakan tes harian, dan rata-rata nilai (nilai tertinggi tiap peserta); tes pekanan dan ujian akhir tampil sebagai baris sendiri. Unit yang belum terbuka menampilkan jadwal bukanya. Ketuk baris untuk melihat siapa yang belum menyimak dan siapa yang sudah menyimak tetapi belum tes, masing-masing dengan tombol WA (memakai template pengingat).

## Lihat jawaban peserta & pengerjaan lama (versi 1.34.0 server, tampilan 1.41.0)
- Admin: detail peserta → Nilai tes → ketuk nama tes untuk melihat jawaban peserta per soal, lengkap dengan kunci, untuk setiap pengerjaan (pilih "Ke-1 · 75", "Ke-2 · 100", dst.), waktu kirim, dan durasi.
- Peserta: di halaman Pembahasan, bila sudah mengerjakan lebih dari sekali, ada pilihan pengerjaan untuk melihat jawaban pengerjaan sebelumnya (pembahasan tetap hanya terbuka bila kesempatan habis, pernah bernilai 100, atau Pemanasan).
