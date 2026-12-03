#!/usr/bin/env python3
"""Buku panduan peserta KHOBAR Kelas Online (A5, untuk HP) — gaya mengikuti Panduan Rapor Santri."""
import os
D = os.path.dirname(os.path.abspath(__file__))
SEKSI = {'A': 'A · Persiapan', 'B': 'B · Belajar harian', 'C': 'C · Nilai & sertifikat', 'D': 'D · Akun & tanya-jawab'}
hal = []
GAYA = {
  'Mubakkir': ('#C8962E', '<path d="M3 18h18"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v3M5.2 9.2l2 2M18.8 9.2l-2 2M2 14h2M20 14h2"/>', 'Bersegera', 'Menyimak 5 bab dalam 3 jam setelah materinya rilis.'),
  'Istiqamah': ('#B4573A', '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.4-4.6.3 1.6 1.1 2.6 2.1 3.1C11 9.3 11.2 5.8 12 3z"/>', 'Konsisten', 'Menyelesaikan bab tepat di hari rilisnya, 5 hari aktif berturut-turut.'),
  'Tamam': ('#1C7C8C', '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="m9 15 2 2 4-4"/>', 'Pekan tuntas', 'Semua materi dan tes satu pekan selesai sebelum pekan itu berakhir. Bisa diraih tiap pekan.'),
  'Kamil': ('#8A4F7D', '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>', 'Nilai sempurna', 'Meraih nilai 100 di tes harian, tes pekanan, atau ujian. Bisa diraih berkali-kali.'),
  'Khatam': ('#2F5487', '<path d="M3 6.5C5.5 5 8.5 5 12 7c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 7v12.5"/>', 'Semua bab disimak', 'Menyimak seluruh materi dari bab pertama sampai terakhir.'),
  'Najih': ('#0B5A4E', '<path d="m12 4 10 5-10 5L2 9z"/><path d="M6 11v4.5c3.5 2.5 8.5 2.5 12 0V11"/><path d="M22 9v6"/>', 'Lulus', 'Lulus kelas: semua tes dikerjakan dan nilai akhir mencapai 60.'),
}
def medali(w, ik_, mm=10):
    return f'<span class="medali" style="background:{w};width:{mm}mm;height:{mm}mm"><svg viewBox="0 0 24 24" width="{mm*0.5}mm" height="{mm*0.5}mm" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{ik_}</svg></span>'

import os
EXT = os.environ.get("EXT", "png"); PREFIX = "jpg/" if EXT == "jpg" else ""
def img(nama, cap='', lebar=54):
    return f'<figure style="width:{lebar}mm"><img src="{PREFIX}{nama}.{EXT}"><figcaption>{cap}</figcaption></figure>' if cap else f'<figure style="width:{lebar}mm"><img src="{PREFIX}{nama}.{EXT}"></figure>'

def langkah(items):
    out = '<ol class="lk">'
    for it in items:
        if isinstance(it, tuple):
            out += f'<li class="titik"><span class="dot"></span><div>{it[1]}</div></li>'
        else:
            out += f'<li><span class="no"></span><div>{it}</div></li>'
    return out + '</ol>'

def kotak(jenis, teks):
    label = {'tips': 'TIPS', 'penting': 'PENTING', 'catatan': 'CATATAN'}[jenis]
    return f'<div class="kotak {jenis}"><b>{label}</b><p>{teks}</p></div>'

def halaman(seksi, judul, isi):
    hal.append((seksi, judul, isi))

# ---------- A ----------
halaman('A', 'Membuka aplikasi', '''
<p class="lead">Kelas berlangsung di aplikasi <b>KHOBAR Kelas Online</b>, dibuka lewat tautan yang dibagikan admin di grup. Tidak perlu memasang apa pun dari Play Store.</p>
''' + langkah([
    'Ketuk tautan aplikasi dari admin: <b>itakh.github.io/khobar-id</b>. Sebaiknya dibuka di <b>Google Chrome</b>.',
    'Bila tautan terbuka di dalam WhatsApp atau Instagram, ketuk tombol <b>⋮</b> (titik tiga) → <b>Buka di Chrome</b>.',
    'Agar mudah dibuka lagi, pasang pintasan di layar HP: di Chrome ketuk <b>⋮</b> → <b>Tambahkan ke layar utama</b> → <b>Tambah</b>.',
]) + kotak('tips', 'Setelah pintasan dipasang, aplikasi bisa dibuka seperti aplikasi biasa dari ikon KHOBAR di layar HP, tanpa mencari tautan di grup lagi.') + '''
<div class="isi-panduan"><b>Isi panduan</b><ol>
<li>A · Persiapan: membuka aplikasi, masuk, mengenal Beranda, sebelum kelas dimulai, presensi grup</li>
<li>B · Belajar harian: materi, tes harian, kuis latihan, aturan nilai</li>
<li>C · Nilai &amp; sertifikat: peringkat, lencana pencapaian, sertifikat, mengulang kelas</li>
<li>D · Akun &amp; tanya-jawab</li></ol>
<p>Bagian A dan B sebaiknya dibaca sebelum kelas dimulai.</p></div>''')

halaman('A', 'Masuk ke aplikasi', '<div class="dua">' + img('01_masuk') + '<div class="kanan">' + langkah([
    '<b>Nomor WhatsApp</b> yang Anda pakai saat mendaftar.',
    '<b>Password</b> yang Anda buat saat mendaftar. Ketuk ikon mata untuk melihat ketikan.',
    'Ketuk <b>Masuk</b>.',
]) + kotak('tips', 'Lupa password? Hubungi admin lewat WhatsApp. Admin akan mengirim password baru (6 angka), lalu Anda bisa menggantinya sendiri di menu <b>Profil</b>.') +
    kotak('catatan', 'Setelah masuk, Anda tidak perlu masuk lagi setiap kali membuka aplikasi di HP yang sama.') + '</div></div>')

halaman('A', 'Mengenal Beranda', '<div class="sejajar">' + img('03_beranda', 'Beranda', 47) + img('03b_beranda_bawah', 'Beranda (digeser ke bawah)', 47) + '</div>' + langkah([
    'Kartu <b>Hari ini</b> menunjukkan bab yang perlu dikerjakan sekarang. Ketuk tombolnya untuk langsung belajar.',
    'Ringkasan <b>bab selesai</b> dan <b>nilai sementara</b> Anda.',
    'Tautan <b>grup WhatsApp angkatan</b>, untuk pengumuman dan tanya jawab.',
    'Menu bawah: <b>Beranda</b>, <b>Materi</b>, <b>Peringkat</b>, <b>Riwayat</b>, dan <b>Profil</b>.',
    ('t', 'Tombol <b>Kembali</b> bawaan HP membawa ke halaman sebelumnya. Di Beranda, tekan dua kali untuk keluar.'),
]))

halaman('A', 'Sebelum kelas dimulai', '<div class="sejajar">' + img('30_menunggu', 'Sudah masuk angkatan', 41) + img('31_antre', 'Di daftar tunggu', 41) + '</div>' + langkah([
    'Begitu terdaftar di angkatan, Beranda menampilkan <b>hitung mundur</b> sampai kelas dimulai. Bab 1 terbuka sendiri pada waktunya.',
    'Bergabunglah ke <b>grup WhatsApp angkatan</b> lewat tombol di kartu <b>Konfirmasi kehadiran di grup</b>, lalu lakukan presensi (lihat halaman berikutnya).',
    'Bila kuota angkatan sudah penuh, Anda masuk <b>daftar tunggu</b> dan otomatis terdaftar di angkatan berikutnya, tanpa perlu mendaftar ulang. Kuota ikhwan dan akhawat bisa dihitung terpisah.',
]) + kotak('tips', 'Di daftar tunggu? Ketuk <b>Ikuti saluran info</b> agar tahu kapan angkatan berikutnya dibuka.'))

halaman('A', 'Presensi di grup WhatsApp', '<p class="lead">Info penting sebelum kelas dimulai dibagikan di grup angkatan. Presensi ini memastikan tidak ada peserta yang tertinggal info.</p><div class="sejajar">' + img('37_presensi_masuk', 'Tautan diketuk sebelum masuk', 39) + img('38_presensi_tercatat', 'Kehadiran tercatat', 39) + '</div>' + langkah([
    'Di grup WhatsApp angkatan, ketuk <b>tautan presensi</b> yang disematkan admin.',
    'Aplikasi terbuka. Bila diminta, masuk dengan nomor WA dan password yang dipakai saat mendaftar.',
    'Muncul pesan <b>kehadiran Anda di grup tercatat</b>. Kartu pengingat di Beranda pun hilang.',
]) + kotak('penting', 'Gunakan tautan di grup Anda sendiri: tautan grup ikhwan hanya untuk akun ikhwan, tautan grup akhawat hanya untuk akun akhawat. Cukup sekali.'))

# ---------- B ----------
halaman('B', 'Jadwal dan alur belajar', '''
<p class="lead">Kelas berjalan 4 pekan, 20 bab. Materi dibuka bertahap mengikuti jadwal, jadi Anda belajar sedikit demi sedikit setiap hari.</p>
<div class="kartu-grid">
<div><b>Senin–Jumat</b><p>Satu bab baru terbuka setiap hari pukul <b>08.00 WIB</b>: audio ±10 menit dan ringkasan.</p></div>
<div><b>Sabtu</b><p><b>Kuis latihan</b> (opsional) dan <b>tes pekanan</b> untuk lima bab pekan itu.</p></div>
<div><b>Senin pekan ke-5</b><p><b>Ujian akhir</b> mencakup bab 1–20.</p></div>
<div><b>Masa belajar</b><p>1 bulan, ditambah <b>masa toleransi</b> 1 bulan untuk mengejar yang tertinggal.</p></div>
</div>
<p class="sub">Urutan yang harus diikuti</p>
<div class="alur"><span>Simak materi bab</span><i>→</i><span>Tes harian bab</span><i>→</i><span>Bab berikutnya</span></div>
''' + langkah([
    'Tes harian terbuka setelah materi bab itu selesai Anda simak.',
    'Bab berikutnya terbuka setelah waktunya tiba <b>dan</b> tes harian bab sebelumnya sudah dikerjakan.',
    'Tes pekanan terbuka setelah semua tes harian pekan itu dikerjakan; ujian akhir setelah semua tes pekanan.',
]) + kotak('tips', 'Tertinggal beberapa hari? Tidak apa-apa. Bab yang sudah terbuka tetap bisa dikejar kapan saja selama masa belajar dan masa toleransi.'))

halaman('B', 'Daftar materi dan tes', '<div class="dua">' + img('04_materi') + '<div class="kanan">' +
    '<p>Ketuk <b>Materi</b> di menu bawah. Semua bab dan tes tersusun per pekan.</p>' + langkah([
    'Bertanda <b>Terbuka</b>: siap dikerjakan. Ketuk untuk membukanya.',
    'Ikon gembok dengan keterangan <i>Simak dulu materi…</i>: selesaikan dulu langkah sebelumnya.',
    'Keterangan <i>Terbuka Sel, 8 Des, 08.00 WIB</i>: belum waktunya, tunggu jadwalnya.',
]) + kotak('catatan', 'Saat jam rilis tiba, daftar ini diperbarui sendiri. Bila belum berubah, tutup lalu buka lagi aplikasinya.') + '</div></div>')

halaman('B', 'Menyimak materi', '<div class="sejajar">' + img('05_materi_buka', 'Audio dan ringkasan', 43) + img('06b_ringkasan', 'Ringkasan (tabel dapat digeser)', 43) + '</div>' + langkah([
    'Ketuk <b>Putar audio</b>. Dengarkan sampai habis; posisi terakhir tersimpan bila Anda berhenti di tengah.',
    'Setelah audio selesai, tombol <b>Selesai mendengar</b> aktif. Ketuk untuk menandai bab selesai, lalu lanjut ke tes harian.',
    ('t', 'Ringkasan di bawah audio bisa dibaca kapan saja, juga setelah bab selesai, untuk mengulang.'),
]) + kotak('tips', 'Audio yang pernah diputar tersimpan di HP, jadi pemutaran berikutnya tidak menghabiskan kuota lagi.'))

halaman('B', 'Tes harian', '<div class="sejajar">' + img('08_tes_info', 'Sebelum mulai', 43) + img('09_tes_soal', 'Mengerjakan soal', 43) + '</div>' + langkah([
    'Baca keterangannya, lalu ketuk <b>Mulai</b>. Waktu (15 menit) mulai berjalan.',
    'Ketuk jawaban. Pilihan yang dipilih berwarna hijau.',
    'Ketuk <b>Berikutnya</b> untuk ke soal selanjutnya; tombol <b>‹</b> untuk kembali.',
    'Tombol kotak di kiri atas menampilkan daftar nomor: lompat ke soal mana pun dan lihat yang belum dijawab.',
]) + kotak('penting', 'Waktu <b>tetap berjalan</b> walaupun aplikasi ditutup. Saat waktu habis, jawaban terkirim otomatis.'))

halaman('B', 'Isian singkat dan mengirim jawaban', '<div class="sejajar">' + img('10_tes_isian', 'Soal isian', 47) + img('13_tes_hasil', 'Setelah dikirim', 47) + '</div>' + langkah([
    'Soal isian: ketik jawaban di kotak. Harakat dan tanda baca tidak dinilai, jadi <span class="ar">نصر</span> dan <span class="ar">نَصَرَ</span> sama-sama benar.',
    'Belum punya keyboard Arab di HP? Ketuk <b>Keyboard Arab</b> untuk memakai keyboard di layar.',
]) + '<p>Di soal terakhir, ketuk <b>Kirim jawaban</b> lalu <b>Kirim</b>. Nilai langsung tampil. Ketuk <b>Kerjakan lagi</b> bila ingin memakai kesempatan kedua; yang dipakai nilai tertinggi.</p>')

halaman('B', 'Kuis latihan (Sabtu)', '<div class="sejajar">' + img('18_kuis_awal', 'Kuis latihan', 47) + img('19c_kuis_jawab', 'Saat bermain', 47) + '</div>' + langkah([
    'Buka <b>Kuis latihan</b> dari menu Materi, lalu ketuk <b>Main</b> dan <b>Mulai</b>.',
    'Setiap soal punya waktu 20 detik. Jawab benar dan cepat untuk skor tertinggi (600–1000 poin per soal).',
    ('t', 'Kuis ini <b>opsional dan tidak memengaruhi nilai</b>. Boleh diulang sesering mungkin; skor terbaik masuk papan peringkat kuis.'),
]))

halaman('B', 'Aturan nilai yang perlu diketahui', '''
<div class="kartu-grid">
<div><b>Nilai akhir</b><p>20% rata-rata tes harian + 30% tes pekanan + 50% ujian akhir.</p></div>
<div><b>Syarat lulus</b><p>Semua tes wajib dikerjakan dan nilai akhir minimal <b>60</b>. Sertifikat langsung bisa diunduh.</p></div>
<div><b>Dua kesempatan</b><p>Setiap tes boleh dikerjakan 2 kali. Yang dipakai <b>nilai tertinggi</b>.</p></div>
<div><b>Batas waktu</b><p>Tes harian 15 menit, tes pekanan 30 menit, ujian akhir 60 menit.</p></div>
<div><b>Tes terlewat</b><p>Tes yang tidak dikerjakan sampai masa toleransi berakhir bernilai 0.</p></div>
<div><b>Kunci jawaban</b><p>Tidak ditampilkan, supaya kesempatan kedua tetap menguji pemahaman.</p></div>
</div>''' + kotak('tips', 'Gunakan kesempatan pertama dengan sungguh-sungguh. Bila nilainya kurang memuaskan, ulangi materinya dulu sebelum memakai kesempatan kedua.'))

# ---------- C ----------
halaman('C', 'Peringkat dan riwayat nilai', '<div class="sejajar">' + img('14_peringkat', 'Peringkat', 47) + img('15_riwayat', 'Riwayat & Nilai', 47) + '</div>' + langkah([
    '<b>Peringkat</b> menampilkan posisi Anda dan seluruh peserta seangkatan sejak hari pertama. Baris Anda berwarna kuning.',
    ('t', 'Urutannya: nilai sementara, lalu yang lebih sedikit mengulang tes, lalu yang lebih cepat selesai. Peringkat menjadi final saat angkatan ditutup.'),
    ('t', '<b>Riwayat</b> berisi nilai sementara dan jumlah tes yang sudah dikerjakan per jenis.'),
]))

halaman('C', 'Lencana pencapaian', '<div class="sejajar">' + img('32_lencana_beranda', 'Pencapaian di Beranda', 47) + img('34_lencana_peringkat', 'Lencana di Peringkat', 47) + '</div>' + langkah([
    'Kartu <b>Pencapaian</b> di Beranda berisi enam lencana. Yang sudah diraih berwarna; yang belum masih abu-abu, lengkap dengan progresnya (mis. 3/5).',
    'Lencana yang sudah diraih tampil di bawah nama Anda di <b>Peringkat</b>, dan bisa dilihat peserta lain.',
    'Ketuk lencana mana pun untuk melihat nama dan cara meraihnya.',
]) + kotak('catatan', 'Lencana bisa diraih <b>semua peserta</b>, tidak saling menggeser, dan tidak memengaruhi nilai maupun peringkat. Sekali diraih, tidak hilang.'))

halaman('C', 'Enam lencana dan cara meraihnya', '<p class="lead">Setiap lencana menghargai kebiasaan belajar yang baik, bukan siapa yang paling cepat.</p><div class="daftar-lencana">' + ''.join(
    f'<div>{medali(w, ik_)}<p><b>{nama}</b> <span class="arti">· {arti}</span><br>{syarat}</p></div>' for nama, (w, ik_, arti, syarat) in GAYA.items()) + '</div>' +
    kotak('tips', 'Cara termudah mengumpulkan lencana: buka aplikasi setiap pagi, simak bab hari itu, lalu langsung kerjakan tes hariannya.'))

halaman('C', 'Mengunduh sertifikat', '<div class="sejajar">' + img('17_beranda_sabtu', 'Setelah lulus', 43) + img('21b_ulasan_isi', 'Penilaian kelas', 43) + '</div>' + langkah([
    'Begitu lulus, Beranda menampilkan <b>Alhamdulillah, Anda lulus</b>. Ketuk <b>Unduh</b>.',
    'Beri bintang dan tulis testimoni singkat (wajib), saran (opsional), lalu ketuk <b>Kirim &amp; lanjutkan</b>.',
    'Bila muncul halaman donasi: sifatnya <b>opsional</b>. Ketuk <b>Lewati, unduh sertifikat</b> bila tidak berdonasi.',
]) + kotak('catatan', 'Periksa dulu <b>Nama untuk sertifikat</b> di menu Profil sebelum mengunduh, karena nama itulah yang dicetak.'))

halaman('C', 'Menyimpan sertifikat sebagai PDF', '<div class="dua">' + img('24_pratinjau') + '<div class="kanan">' + langkah([
    'Pilih yang dicetak: <b>Keduanya</b> (sertifikat dan transkrip), <b>Sertifikat saja</b>, atau <b>Transkrip saja</b>. Ketuk <b>Buka</b>.',
    'Ketuk <b>Simpan PDF</b>.',
    'Di layar cetak, pilih <b>Simpan sebagai PDF</b>, ukuran <b>A4</b>, orientasi <b>mendatar</b> (ikuti petunjuk di bawah pratinjau), lalu ketuk tombol unduh <b>PDF</b>.',
]) + kotak('penting', 'Lakukan di <b>Google Chrome</b>. Di dalam WhatsApp atau Instagram, tombol simpan sering tidak berfungsi.') +
    kotak('tips', 'Sertifikat dan transkrip punya kode QR. Siapa pun bisa memindainya untuk memastikan sertifikat itu asli.') + '</div></div>')

halaman('C', 'Belum lulus? Mengulang di angkatan berikutnya', '<div class="sejajar">' + img('35_ulang', 'Kartu status di Beranda', 42) + img('36_ulang_setelah', 'Setelah daftar ulang', 42) + '</div>' + langkah([
    'Bila masa angkatan berakhir dan Anda <b>belum lulus</b> atau <b>tidak selesai</b>, Beranda menampilkan kartu status beserta jadwal angkatan berikutnya.',
    'Ketuk <b>Daftar ulang</b>. Anda masuk angkatan baru dan mulai lagi dari Bab 1 dengan kesempatan tes yang penuh.',
    ('t', 'Nilai dan riwayat angkatan sebelumnya tetap tersimpan di menu <b>Riwayat</b>.'),
]) + kotak('tips', 'Masih sedikit lagi dan waktunya habis karena uzur? Hubungi admin; tenggatnya bisa diperpanjang tanpa mengulang dari awal.'))

# ---------- D ----------
halaman('D', 'Profil dan akun', '<div class="sejajar">' + img('16_profil', 'Profil & Akun', 47) + img('16b_ubah_profil', 'Ubah profil', 47) + '</div>' + langkah([
    '<b>Ubah profil</b>: perbaiki nama untuk sertifikat, isi nama dalam huruf Arab (opsional, ikut tercetak di sertifikat), kota, dan email.',
    '<b>Ganti password</b>: ketik password lama, lalu password baru dua kali.',
    ('t', '<b>Keluar</b> hanya perlu bila HP dipakai bergantian. Keluar juga menghapus audio yang tersimpan di HP.'),
]))

halaman('D', 'Tanya-jawab singkat', '''<div class="tj">
<p><b>Tombol “Selesai mendengar” tidak bisa diketuk.</b><br>Dengarkan audio sampai habis. Tombol aktif setelah audio diputar sampai akhir.</p>
<p><b>Bab hari ini belum terbuka, padahal sudah lewat pukul 08.00.</b><br>Pastikan materi dan tes harian bab sebelumnya sudah selesai. Bila sudah, tutup lalu buka lagi aplikasinya.</p>
<p><b>Audio lama dimuat.</b><br>Tunggu beberapa detik, terutama di sinyal lemah. Setelah sekali diputar, audio tersimpan di HP.</p>
<p><b>Aplikasi tertutup saat mengerjakan tes.</b><br>Buka lagi dan ketuk <b>Lanjutkan</b>. Jawaban yang sudah dipilih tersimpan, tetapi waktu tetap berjalan.</p>
<p><b>Salah menulis nama.</b><br>Perbaiki sendiri di <b>Profil → Ubah profil</b>, sebelum mengunduh sertifikat.</p>
<p><b>Lupa password.</b><br>Hubungi admin lewat WhatsApp. Admin akan mengirim password baru, lalu ganti sendiri di menu <b>Profil</b>.</p>
<p><b>Sudah di grup, tetapi kartu Konfirmasi kehadiran masih muncul.</b><br>Ketuk tautan presensi yang disematkan di grup, dan pastikan masuk dengan akun yang dipakai saat mendaftar.</p>
<p><b>Saya di daftar tunggu. Kapan bisa mulai?</b><br>Begitu angkatan berikutnya dibuka, Anda otomatis terdaftar dan jadwalnya tampil di Beranda.</p>
</div>''' + kotak('tips', 'Ada kendala lain? Kirim tangkapan layar (screenshot) ke admin atau tanyakan di grup, beserta keterangan singkat.'))

# ---------- render ----------
CSS = open(os.path.join(D, 'gaya.css'), encoding='utf-8').read()
total = len(hal) + 1
body = f'''<section class="hal sampul"><div class="busur"></div>
<div class="sampul-isi"><div class="logo"><img src="ikon-512.png"></div>
<div class="label">BUKU PANDUAN PESERTA</div>
<h1>Kelas Online<br>Pengantar Ilmu Sharaf</h1>
<p>Cara belajar, mengerjakan tes, dan mengunduh sertifikat di aplikasi KHOBAR Kelas Online, khusus pengguna HP.</p>
<div class="merek"><b>KHOBAR</b><span>Kelas Halaqoh Bahasa Arab</span></div>
<div class="chip">Angkatan 1 · Desember 2026</div></div></section>'''
for i, (sk, judul, isi) in enumerate(hal, start=2):
    body += f'''<section class="hal"><header><span class="seksi">{SEKSI[sk]}</span><span class="nohal">{i}</span></header>
<h2>{judul}</h2>{isi}<footer>Panduan Peserta Kelas Online · KHOBAR</footer></section>'''
open(os.path.join(D, 'panduan.html'), 'w', encoding='utf-8').write(f'<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>')
print('halaman:', total)
