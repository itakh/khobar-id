// Uji notifikasi HP (Kode.gs 1.49.0): notifDaftar/Hapus, pengingat pagi/malam, adminNotifKirim, token mati. Jalankan: node uji/uji18.js
const crypto = require('crypto');
const buat = require('./gas');
const W = (s, j) => Date.parse(s + 'T' + (j || '08:00') + ':00+07:00');
const ok = (c, m) => { console.log((c ? 'OK   ' : 'SALAH') + ' ' + m); if (!c) process.exitCode = 1; };
let tokenMati = 'tokenMati_000000000000000000';
const g = buat({ kini: W('2026-12-01', '10:00'), fetch: (u, p) => {
  if (/oauth2/.test(u)) return { kode: 200, isi: '{"access_token":"AKSES"}' };
  const m = JSON.parse(p.payload).message; return m.token === tokenMati ? { kode: 404, isi: '{"error":{"status":"NOT_FOUND","message":"Requested entity was not found."}}' } : { kode: 200, isi: '{"name":"x"}' };
} });
g.ctx.siapkanSheet();
g.api('setup', { nama: 'Admin', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' });
const TA = g.api('login', { wa: '0811111111', password: 'rahasia' }).data.token;
const A = (aksi, data) => g.api(aksi, data, TA);
A('adminAngkatanSimpan', { id: 'PIS-A01', kelasId: 'PIS', nama: 'Angkatan 1', mulai: '2026-12-07', status: 'buka', kuota: 250 });
const P = [];
for (let i = 0; i < 3; i++) { const r = g.api('daftar', { nama: 'Peserta ' + i, jk: 'L', wa: '08127000000' + i, password: 'abcdef', ulang: 'abcdef', kelasId: 'PIS', email: i + '@x.id' }); P.push(r.data.token); }
// notifDaftar tanpa FCM_SA
let r = g.api('notifDaftar', { token: 'tok0_aaaaaaaaaaaaaaaaaaaaaa', perangkat: 'Android', uji: true }, P[0]); ok(r.ok && r.data.baru && r.data.uji === null, 'daftar token tanpa FCM_SA: tersimpan, tanpa kirim uji');
r = g.api('notifDaftar', { token: 'tok0_aaaaaaaaaaaaaaaaaaaaaa' }, P[0]); ok(r.ok && !r.data.baru, 'token sama tidak dobel');
ok(!g.api('notifDaftar', { token: 'x' }, P[0]).ok, 'token pendek ditolak');
ok(!g.api('notifDaftar', { token: 'tok_bbbbbbbbbbbbbbbbbbbbbbbbbb' }).ok, 'tanpa login ditolak');
// pasang FCM_SA
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
g.ctx.PropertiesService.getScriptProperties().setProperty('FCM_SA', JSON.stringify({ project_id: 'khobar-online', client_email: 'sa@khobar-online.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }));
g.ctx.__fetch = [];
r = g.api('notifDaftar', { token: 'tok1_cccccccccccccccccccccc', perangkat: 'iPhone', uji: true }, P[1]); ok(r.ok && r.data.uji && r.data.uji.terkirim === 1, 'notifikasi uji terkirim');
const f = g.ctx.__fetch; ok(f.length === 2 && /oauth2/.test(f[0].url) && /projects\/khobar-online\/messages:send/.test(f[1].url) && f[1].prm.headers.Authorization === 'Bearer AKSES', 'OAuth lalu FCM v1 dengan token akses');
const jwt = f[0].prm.payload.assertion.split('.'); ok(jwt.length === 3 && JSON.parse(Buffer.from(jwt[1], 'base64').toString()).scope.includes('firebase.messaging'), 'JWT berisi scope firebase.messaging');
g.api('notifDaftar', { token: tokenMati }, P[2]);
// jam 08: kelas belum mulai → tidak ada pengingat pagi; H-1 malam
g.setJam(W('2026-12-06', '19:10')); g.ctx.MEMO = {}; g.ctx.__fetch = [];
r = g.ctx.pengingatOtomatis(); ok(r && r.peserta === 3 && r.terkirim === 2 && r.mati === 1, 'malam H-1: 3 peserta, 2 terkirim, 1 token mati ' + JSON.stringify(r));
const isi1 = JSON.parse(g.ctx.__fetch.filter(x => /messages:send/.test(x.url))[0].prm.payload).message.data; ok(isi1.judul === 'Kelas dimulai besok', 'isi: Kelas dimulai besok');
ok(g.sheetObj('Notif').filter(n => n.token === tokenMati)[0].aktif === 'N', 'token mati ditandai N');
ok(g.ctx.pengingatOtomatis() === null, 'slot yang sama tidak terkirim dua kali');
g.setJam(W('2026-12-07', '08:20')); g.ctx.MEMO = {}; g.ctx.__fetch = [];
r = g.ctx.pengingatOtomatis(); const isi2 = r && JSON.parse(g.ctx.__fetch.filter(x => /messages:send/.test(x.url))[0].prm.payload).message.data;
ok(r && r.terkirim === 2 && /^Bab 1/.test(isi2.judul) && /sudah terbuka/.test(isi2.judul), 'pagi hari 1: ' + (isi2 && isi2.judul));
g.setJam(W('2026-12-07', '13:00')); ok(g.ctx.pengingatOtomatis() === null, 'jam lain tidak mengirim');
g.setJam(W('2026-12-07', '19:05')); g.ctx.MEMO = {}; g.ctx.__fetch = [];
r = g.ctx.pengingatOtomatis(); const isi3 = r && JSON.parse(g.ctx.__fetch.filter(x => /messages:send/.test(x.url))[0].prm.payload).message.data;
ok(r && r.terkirim === 2 && /belum selesai/.test(isi3.judul), 'malam: ' + (isi3 && isi3.judul));
g.setJam(W('2026-12-10', '19:05')); g.ctx.MEMO = {}; g.ctx.__fetch = [];
r = g.ctx.pengingatOtomatis(); const isi4 = r && JSON.parse(g.ctx.__fetch.filter(x => /messages:send/.test(x.url))[0].prm.payload).message.data;
ok(r && /Masa percobaan/.test(isi4.judul), 'Kamis pekan 1: ' + (isi4 && isi4.judul));
// hapus
ok(g.api('notifHapus', { token: 'tok0_aaaaaaaaaaaaaaaaaaaaaa' }, P[0]).ok, 'nonaktifkan');
r = A('adminNotifInfo', { id: 'PIS-A01' }); ok(r.ok && r.data.siap && r.data.peserta === 3 && r.data.aktif === 1, 'info admin: 1 dari 3 aktif ' + JSON.stringify(r.data));
g.ctx.__fetch = []; r = A('adminNotifKirim', { id: 'PIS-A01', judul: 'Kajian malam ini', isi: 'Ba\'da Isya di grup' }); ok(r.ok && r.data.terkirim === 1 && r.data.peserta === 1, 'pengumuman admin terkirim ke 1 peserta');
ok(!g.api('adminNotifKirim', { id: 'PIS-A01', judul: 'x x x' }, P[1]).ok, 'peserta tidak bisa kirim pengumuman');
