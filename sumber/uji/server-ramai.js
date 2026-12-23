// Server tiruan berisi 108 peserta contoh di Angkatan 1 + 40 pendaftar Angkatan 2 (jam 23 Des 2026), untuk menguji tampilan admin. Jalankan: node uji/server-ramai.js
// Server tiruan berisi DATA CONTOH yang rapi, untuk mengambil tangkapan layar (landing page, buku panduan).
// Jalankan: node uji/server-contoh.js  (port 8800, sama seperti server2.js; rakit dulu: python3 bangun.py http://localhost:8800/exec)
// Nama peserta, kota, nilai, dan testimoni di sini FIKTIF. Judul bab dan isi materi mengikuti buku Pengantar Ilmu Sharaf.
const http = require('http'), fs = require('fs'), path = require('path'), buat = require('./gas');
const W = (s, j = '08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-12-01', '10:00') });
function wav(sec) { const sr = 2000, n = sr * sec, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); for (let i = 0; i < n; i++) b[44 + i] = 128 + Math.round(30 * Math.sin(i / 5) * Math.sin(i / 900)); return b; }
const AUDIO = wav(462);
// audio contoh 7:42 untuk pemutar materi (dibuat sekali dengan ffmpeg bila belum ada)
if (!fs.existsSync('/tmp/contoh.mp3')) { try { require('child_process').execSync('ffmpeg -loglevel error -y -f lavfi -i "sine=frequency=220:duration=462" -af volume=0.05 -ac 1 -b:a 24k /tmp/contoh.mp3'); } catch (e) { console.log('ffmpeg tidak ada: audio contoh tidak tersedia'); } }
g.ctx.DriveApp.getFileById = id => ({ getBlob: () => ({ getBytes: () => AUDIO, getContentType: () => 'audio/wav' }) });
g.ctx.siapkanSheet();
g.api('setup', { nama: 'Iqbal Tawakal', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' });
const TA = g.api('login', { wa: '0811111111', password: 'rahasia' }).data.token;
const A = (aksi, data, t) => { const r = g.api(aksi, data, t || TA); if (!r.ok) console.log('GAGAL', aksi, r.error); return r.data; };

const JUDUL = ['Definisi Ilmu Sharaf', 'Kalimah & Pembagiannya', 'Wazan & Mauzun', 'Wazan Fi’il Madhi', 'Wazan Fi’il Mudhari’', 'Mengenal Dhamir', 'Tashrif Fi’il Madhi', 'Tashrif Fi’il Mudhari’', 'Tashrif Fi’il Nahyi', 'Tashrif Fi’il Amr',
  'Tashrif Fi’il Majhul', 'Wazan Mashdar', 'Wazan Isim Fa’il', 'Wazan Isim Maf’ul', 'Mudzakkar & Muannats', 'Mufrad, Mutsanna & Jamak', 'Tashrif Ishthilahi', 'Tashrif Lughawi Fi’il', 'Tashrif Lughawi Isim', 'Bekal Ilmu Sharaf'];
const RINGKAS6 = `# Apa itu dhamir?
Dhamir adalah **kata ganti**. Ia menggantikan isim zhahir (nama orang atau benda), dan dhamir termasuk jenis **isim**.

> Dhamir ada yang **terpisah** (munfashil) dan ada yang **tersambung** (muttashil) dengan kata lain.

# Dhamir munfashil
| Dhamir | Makna |
|---|---|
| هُوَ | dia (lk) |
| هُمَا | mereka berdua |
| هُمْ | mereka (lk) |
| هِيَ | dia (pr) |
| هُنَّ | mereka (pr) |
| أَنْتَ | kamu (lk) |
| أَنْتِ | kamu (pr) |
| أَنْتُمْ | kalian (lk) |
| أَنَا | aku |
| نَحْنُ | kami |

# Dhamir muttashil
Contoh dengan fi'il سَمِعَ (mendengar):
- سَمِعْتُ = aku mendengar (ـتُ sebagai **pelaku**)
- سَمِعْنَا = kami mendengar
- سَمِعَهُ = dia mendengar**nya** (ـهُ sebagai **objek**)`;
const RINGKAS_UMUM = n => `# ${JUDUL[n - 1]}\nRingkasan Bab ${n} tampil di sini, lengkap dengan tabel dan contoh berharakat.`;

// unit: judul, audio, ringkasan
const units = A('adminKelas', {}).filter(k => k.id === 'PIS')[0].units;
units.forEach(u => {
  if (u.tipe === 'materi') A('adminUnitSimpan', { id: u.id, kelasId: 'PIS', tipe: 'materi', hariKe: u.hariKe, pekan: u.pekan, bab: u.bab, urutan: u.urutan, judul: JUDUL[u.bab - 1], audio: 'http://localhost:8800/contoh.mp3', konten: +u.bab === 6 ? RINGKAS6 : RINGKAS_UMUM(+u.bab) });
  if (u.tipe === 'tes_harian') A('adminUnitSimpan', { id: u.id, kelasId: 'PIS', tipe: 'tes_harian', hariKe: u.hariKe, pekan: u.pekan, bab: u.bab, urutan: u.urutan, judul: 'Tes harian · ' + JUDUL[u.bab - 1], paket: u.paket || ('PIS-TH' + ('0' + u.bab).slice(-2)) });
});
const S = (tipe, bab, soal, a, b, c, d, kunci, pemb) => ({ tipe, bab: String(bab), soal, A: a, B: b, C: c || '', D: d || '', kunci, pembahasan: pemb || '', poin: '1' });
const TH06 = [
  S('PG', 6, 'Dhamir dalam ilmu sharaf adalah …', 'kata kerja', 'kata ganti', 'kata sambung', 'kata sifat', 'B'),
  S('PG', 6, 'Arti dari أَنْتُمْ adalah …', 'kamu (lk)', 'kalian (lk)', 'mereka (lk)', 'kami', 'B'),
  S('PG', 6, 'Dhamir untuk “dia (perempuan)” adalah …', 'هُوَ', 'هُمْ', 'هِيَ', 'أَنْتِ', 'C'),
  S('PG', 6, 'نَحْنُ artinya …', 'aku', 'kamu', 'kami', 'mereka', 'C'),
  S('PG', 6, 'Pada kata سَمِعْتُ, akhiran ـتُ bermakna …', 'aku', 'dia (lk)', 'kalian', 'mereka (pr)', 'A'),
  S('PG', 6, 'أَنْتِ dipakai untuk …', 'kamu (lk)', 'kamu (pr)', 'kalian (pr)', 'dia (pr)', 'B'),
  S('PG', 6, 'Arti dari هُنَّ adalah …', 'mereka (lk)', 'mereka berdua', 'mereka (pr)', 'kalian (pr)', 'C'),
  S('PG', 6, 'Pada سَمِعَهُ, dhamir ـهُ berkedudukan sebagai …', 'pelaku (fa’il)', 'objek (maf’ul bih)', 'fi’il', 'huruf', 'B')
];
const KL1 = [
  S('PG', 1, 'Ilmu sharaf membahas …', 'perubahan bentuk kata', 'harakat akhir kata', 'makna ayat', 'cara menulis huruf', 'A', 'Sharaf membahas perubahan bentuk kata sehingga maknanya beragam.'),
  S('PG', 1, 'نَصَرَ artinya …', 'dia sedang menolong', 'dia telah menolong', 'tolonglah!', 'penolong', 'B', 'نَصَرَ adalah fi’il madhi: dia (lk) telah menolong.'),
  S('BS', 2, 'Salah satu ciri isim: bisa diawali alif–lam (ال).', 'Benar', 'Salah', '', '', 'B', 'Benar, misalnya الْقَلْبُ, السَّمَاءُ.'),
  S('PG', 2, 'Kata بَيْتٌ (rumah) termasuk …', 'isim', 'fi’il', 'harf', 'dhamir', 'A', 'Berakhiran tanwin: ciri isim.'),
  S('PG', 3, 'Huruf pertama pada wazan فَعَلَ disebut …', 'lam fi’il', '‘ain fi’il', 'fa’ fi’il', 'mauzun', 'C', 'ف = fa’ fi’il, ع = ‘ain fi’il, ل = lam fi’il.'),
  S('PG', 4, 'عَلِمَ mengikuti wazan …', 'فَعَلَ', 'فَعِلَ', 'فَعُلَ', 'يَفْعُلُ', 'B', '‘Ain fi’il-nya berharakat kasrah.'),
  S('PG', 5, 'Fi’il mudhari’ dari نَصَرَ adalah …', 'يَنْصِرُ', 'يَنْصَرُ', 'يَنْصُرُ', 'اُنْصُرْ', 'C', 'Bab فَعَلَ – يَفْعُلُ: نَصَرَ – يَنْصُرُ.'),
  S('PG', 5, 'Jumlah huruf mudhara’ah ada …', 'dua', 'tiga', 'empat', 'lima', 'C', 'أ ن ي ت (dirangkum: أَنَيْتُ).'),
  S('PG', 4, 'Fi’il madhi tsulatsi mujarrad punya berapa wazan?', 'satu', 'dua', 'tiga', 'enam', 'C', 'فَعَلَ، فَعِلَ، فَعُلَ: yang berbeda hanya harakat ‘ain fi’il.'),
  S('PG', 1, 'مَنْصُوْرٌ artinya …', 'penolong', 'pertolongan', 'yang ditolong', 'jangan menolong', 'C', 'Isim maf’ul: yang dikenai perbuatan.')
];
A('adminSoalImpor', { paket: 'PIS-TH06', baris: TH06, mode: 'ganti' });
A('adminSoalImpor', { paket: 'PIS-KL1', baris: KL1, mode: 'ganti' });
A('adminSoalImpor', { paket: 'PIS-KL2', baris: KL1, mode: 'ganti' });
for (let b = 1; b <= 20; b++) if (b !== 6) A('adminSoalImpor', { paket: 'PIS-TH' + ('0' + b).slice(-2), baris: TH06.slice(0, 5).map(x => Object.assign({}, x, { bab: String(b) })), mode: 'ganti' });

A('adminPengaturanSimpan', { pengajarNama: 'Abu Khalil Iqbal Tawakal', pengajarJabatan: 'Pengajar', kota: 'Bandung Barat', pimpinanNama: '', bankNama: 'BSI', rekeningNo: '7000000001', rekeningNama: 'KHOBAR', linkInfo: 'https://whatsapp.com/channel/CONTOH', kontakWa: '081100000000' });
A('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', kuota: 250, grupIkhwan: 'https://chat.whatsapp.com/I', grupAkhawat: 'https://chat.whatsapp.com/A' });

const ORANG = [['Abdullah Hakim', 'L', 'Bandung'], ['Siti Aminah', 'P', 'Cimahi'], ['Muhammad Rizki Pratama', 'L', 'Bekasi'], ['Nurul Hidayah', 'P', 'Garut'], ['Fauzan Ramadhan', 'L', 'Bogor'], ['Aisyah Nur Azizah', 'P', 'Surabaya'],
  ['Hafidz Maulana', 'L', 'Tasikmalaya'], ['Khadijah Salsabila', 'P', 'Depok'], ['Yusuf Habibi', 'L', 'Yogyakarta'], ['Fatimah Az-Zahra', 'P', 'Bandung Barat'], ['Ilham Saputra', 'L', 'Medan'], ['Ummu Hanifah', 'P', 'Makassar'],
  ['Rahmat Hidayat', 'L', 'Purwakarta'], ['Zainab Rahmawati', 'P', 'Semarang'], ['Arif Wibowo', 'L', 'Malang'], ['Maryam Qonita', 'P', 'Sukabumi'], ['Hasan Basri', 'L', 'Palembang'], ['Hana Mufidah', 'P', 'Cirebon']];
{ const nm=['Ahmad','Budi','Dani','Eko','Farhan','Galih','Hendra','Irfan','Joko','Lukman'],nf=['Ani','Dewi','Euis','Fitri','Gina','Heni','Intan','Lina','Mila','Nisa'],bl=['Santoso','Kurniawan','Permana','Nugraha','Setiawan','Wijaya','Maulana','Firmansyah','Suryana'],bf=['Lestari','Rahayu','Wulandari','Sartika','Handayani','Kusuma','Permata','Anggraeni','Safitri'];const ko=['Bandung','Cimahi','Bekasi','Garut','Bogor','Surabaya'];
for(let i=0;i<90;i++){const p=i%2;ORANG.push([(p?nf:nm)[i%10]+' '+(p?bf:bl)[Math.floor(i/10)%9],p?'P':'L',ko[i%6]]);} }
const P = [];
g.setJam(W('2026-12-03', '20:00'));
ORANG.forEach((o, i) => {
  const r = g.api('daftar', { nama: o[0], jk: o[1], wa: '0812000' + String(10000 + i), password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: 'p' + i + '@contoh.id', kota: o[2] });
  if (!r.ok) console.log('daftar gagal', r.error); else P.push({ nama: o[0], token: r.data.token, pid: r.data.pendaftaran.id });
});
// progres pekan 1 (bab 1–5 + tes pekanan 1); peserta pertama (Abdullah) sudah sampai bab 5
const unitKelas = g.ctx.unitKelas_('PIS');
const NILAI = [92, 100, 88, 96, 84, 100, 76, 90, 80, 94, 72, 86, 68, 98, 78, 82, 64, 90];
P.forEach((p, i) => {
  const sampai = i<18?12:[12,12,11,12,9,12,5,12,10,0][i%10];
  unitKelas.forEach(x => {
    const bab = +x.bab || 0, pek = +x.pekan || 0;
    const t = W('2026-12-0' + Math.min(9, 7 + (bab - 1) % 5 > 9 ? 9 : 7), '19:30');
    if (x.tipe === 'materi' && bab <= sampai) g.sheets.Progres.rows.push([p.pid, x.id, new Date(W('2026-12-' + String(6 + bab).padStart(2, '0'), '19:00')), 0]);
    else if (x.tipe === 'tes_harian' && bab <= sampai) g.sheets.Percobaan.rows.push(['C' + x.id + p.pid, p.pid, x.id, 1, Math.max(40, Math.min(100, NILAI[i%18] + ((bab * 7 + i) % 3 - 1) * 8)), '{}', new Date(W('2026-12-' + String(6 + bab).padStart(2, '0'), '19:20')), '', 300 + i * 20 + bab * 11]);
    else if (x.tipe === 'tes_pekanan' && pek*5 <= sampai) g.sheets.Percobaan.rows.push(['C' + x.id + p.pid, p.pid, x.id, 1, NILAI[i%18], '{}', new Date(W('2026-12-12', '20:00')), '', 900 + i * 30]);
  });
});
const KL1u = unitKelas.filter(x => x.tipe === 'kuis_latihan' && +x.pekan === 1)[0];
P.forEach((p, i) => { if (i % 4 !== 3) g.sheets.KuisSkor.rows.push(['K' + i, p.pid, KL1u.id, 9800 - i * 410 - (i % 3) * 95, 10 - Math.floor(i / 4), 10, new Date(W('2026-12-12', '15:' + String(10 + i).padStart(2, '0')))]); });
g.ctx.MEMO = {}; g.ctx.bersihkanCache();
module.exports = { g, P };

g.setJam(W('2026-12-16', '09:10'));
A('adminAngkatanSimpan', { kelasId: 'PIS', nama: 'Angkatan 2', mulai: '2027-01-04', status: 'buka', kuotaJk:true, kuotaL:200, kuotaP:200, kuota:0, daftarBuka:'2026-12-15', daftarTutup:'2026-12-31' });
for(let i=0;i<40;i++)g.api('daftar',{nama:'Calon '+(i+1),jk:i%3?'P':'L',wa:'0813000'+String(10000+i),password:'abcdef',ulang:'abcdef',kelasId:'PIS',email:'c'+i+'@contoh.id',kota:'Bandung'});
g.setJam(W('2026-12-23', '10:30'));g.ctx.MEMO={};g.ctx.bersihkanCache();
// notifikasi: kunci Firebase tiruan; peserta 0, 9, 18, … mengaktifkan pengingat (UrlFetchApp tiruan, tidak ada yang benar-benar terkirim)
g.ctx.PropertiesService.getScriptProperties().setProperty('FCM_SA', JSON.stringify({ project_id: 'contoh', client_email: 'a@b.c', private_key: require('crypto').generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }) }));
P.forEach((p, i) => { if (i % 9 === 0) g.api('notifDaftar', { token: 'contoh' + i + '_aaaaaaaaaaaaaaaaaaaa' }, p.token); });
let JEDA = 60;
const root = path.join(__dirname, '..', '..');
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/exec' && req.method === 'POST') { let b = ''; req.on('data', c => b += c); req.on('end', () => { g.ctx.MEMO = {}; const r = g.ctx.doPost({ postData: { contents: b } }).t; res.writeHead(200, { 'Content-Type': 'application/json' }); setTimeout(() => res.end(r), JEDA); }); return; }
  if (u.pathname === '/jam') { g.setJam(W(u.searchParams.get('t'), u.searchParams.get('j') || '08:00')); g.ctx.bersihkanCache(); res.end('ok'); return; }
  if (u.pathname === '/progres') { g.ctx.MEMO = {}; g.sheets.Progres.rows.push([u.searchParams.get('pid'), u.searchParams.get('unit'), new Date(), 0]); g.ctx.bersihkanCache(); res.end('ok'); return; }
  if (u.pathname === '/online') { P.forEach(p => g.api('bootstrap', { beranda: true }, p.token)); res.end('ok'); return; }
  if (u.pathname === '/contoh.mp3') { res.writeHead(200, { 'Content-Type': 'audio/mpeg' }); fs.createReadStream('/tmp/contoh.mp3').pipe(res); return; }
  if (u.pathname === '/peserta') { res.end(JSON.stringify(P)); return; }
  if (u.pathname === '/lulus') { // isi semua unit untuk pid → lulus
    const pid = u.searchParams.get('pid'), n = +u.searchParams.get('n') || 92; g.ctx.MEMO = {};
    unitKelas.forEach(x => { if (x.tipe === 'materi') g.sheets.Progres.rows.push([pid, x.id, new Date(), 0]); else if (x.tipe !== 'kuis_latihan') g.sheets.Percobaan.rows.push(['L' + x.id + pid, pid, x.id, 1, Math.min(100, n + (x.bab % 3) * 2), '{}', new Date(), '', 400]); });
    g.ctx.bersihkanCache(); res.end('ok'); return; }
  let f = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const tipe = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf' }[path.extname(f)] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': tipe }); fs.createReadStream(f).pipe(res);
}).listen(8800, () => console.log('siap'));
