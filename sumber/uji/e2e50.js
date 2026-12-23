// Uji admin v3 tahap 3: Beranda lintas angkatan + Cari. Nyalakan ulang server-ramai.js dulu. Jalankan: node uji/e2e50.js
const {chromium}=require('/opt/npm-tools/node_modules/playwright');const fs=require('fs');const API='http://localhost:8800/exec';
const F='/tmp/uji/f/node_modules/@fontsource/poppins/files/poppins-latin-';let css='';try{css=[400,500,600,700].map(w=>`@font-face{font-family:Poppins;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(F+w+'-normal.woff2').toString('base64')})}`).join('')}catch(e){}
const ok=(c,m)=>{console.log((c?'OK   ':'SALAH')+' '+m);if(!c)process.exitCode=1};const api=async(a,d,t)=>(await(await fetch(API,{method:'POST',body:JSON.stringify({aksi:a,data:d||{},token:t})})).json());
(async()=>{
const TA=(await api('login',{wa:'0811111111',password:'rahasia'})).data.token;
let r=await api('adminBukuAtur',{poBuka:'2026-12-22',poTutup:'2026-12-31'},TA);if(!r.ok)console.log(r.error);
for(let i=0;i<7;i++){r=await api('bukuPesan',{nama:['Fauzan','Nurul','Hasan','Maryam','Arif','Zainab','Ilham'][i]+' Pembeli',wa:'08123456789'+i,alamat:'Jl. Contoh No. '+i+' RT 01 RW 02, Batujajar, Bandung Barat 40561',jumlah:1,caraBayar:'Transfer BSI'});if(!r.ok)console.log(r.error)}
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-proxy-server']});const err=[];
const masuk=async(w,h,wa,pw)=>{const c=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:1.5});await c.route(/fonts.googleapis/,r=>r.fulfill({contentType:'text/css',body:css}));await c.route(/wa\.me/,r=>r.fulfill({body:'wa'}));const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.q=[];p.on('request',r=>{if(r.url()==API)p.q.push(JSON.parse(r.postData()).aksi)});await p.goto('http://localhost:8800/');await p.waitForSelector('#f-masuk');await p.fill('[name=wa]',wa);await p.fill('[name=password]',pw);await p.click('#f-masuk button[type=submit]');await p.waitForTimeout(5000);return p};
const p=await masuk(390,844,'0811111111','rahasia');const W=ms=>p.waitForTimeout(ms);
console.log('permintaan Beranda:',p.q.join(', '));
await p.screenshot({path:'/tmp/t3-beranda.png',fullPage:true});const t=await p.innerText('#konten');console.log(t.replace(/\n+/g,' | '));
ok(/Angkatan 1/.test(t)&&/hari ke-17 dari 31/.test(t)&&/Angkatan 2/.test(t)&&/pendaftaran s\.d\. 31 Des/.test(t),'semua angkatan tampil');
ok(/7\s*pesanan buku baru/.test(t),'pesanan buku tampil');ok(/27\s*peserta tertinggal > 3 bab/.test(t),'tertinggal tampil');
ok(p.q.filter(x=>x==='adminAngkatan').length===1,'rincian peserta hanya untuk angkatan berjalan');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'tidak meluber');
const ketuk=async(teks,v)=>{await p.click(`#tindak .adm-baris:has-text("${teks}")`);await W(1800);const s=await p.evaluate(()=>S.view);const x=await p.innerText('#konten');await p.goBack();await W(1200);return [s,x]};
await p.mouse.click(5,5);
let a=await ketuk('pesanan buku baru');ok(a[0]==='pesananBuku'&&/SHF/.test(a[1]),'pesanan buku → halaman pesanan');
a=await ketuk('peserta tertinggal');ok(a[0]==='angkatan'&&/27 dari 108/.test(a[1]),'tertinggal → daftar tersaring');
ok(await p.evaluate(()=>S.view)==='beranda','kembali → Beranda '+await p.evaluate(()=>S.view));
await p.evaluate(()=>buka('beranda'));await W(1500);
if(await p.$('#tindak .adm-baris:has-text("testimoni baru")')){a=await ketuk('testimoni baru');ok(a[0]==='testimoni','testimoni → halaman testimoni');await p.evaluate(()=>buka('beranda'));await W(1200)}
await p.click('[data-br-ak=PIS-A02]');await W(1800);ok(/Angkatan 2/.test(await p.innerText('#konten'))&&/40 peserta/.test(await p.innerText('#konten')),'ketuk Angkatan 2 → halamannya');await p.evaluate(()=>buka('beranda'));await W(500);
await p.evaluate(()=>buka('beranda'));await W(2500);
// pesan
const pop=p.waitForEvent('popup');await p.click('[data-pesan-kirim]');const pp=await pop;ok(/wa\.me|whatsapp/.test(pp.url()),'Kirim ke grup membuka WhatsApp');await pp.close();await W(1500);ok(/terkirim \d\d\.\d\d/.test(await p.innerText('#pesan-hari')),'tanda terkirim muncul');
await p.click('[data-pesan-buka]');await W(500);ok(/Ubah teks/.test(await p.innerText('.lembar')),'Baca / ubah');await p.click('[data-tandai-kirim]');await W(1000);await p.click('.lembar [data-tutup]');await W(400);ok(/belum dikirim/.test(await p.innerText('#pesan-hari')),'batal tanda → kartu ikut berubah');
await p.click('[data-pesan-semua]');await W(700);ok(await p.evaluate(()=>tumpukan.length)===1,'Semua pesan');await p.click('.lembar [data-tutup]');await W(300);
// cari
p.q=[];await p.click('#b-cari-adm');await W(2000);console.log('permintaan Cari:',p.q.join(', '));await p.type('#cari-semua','ahmad',{delay:30});await W(300);await p.screenshot({path:'/tmp/t3-cari.png'});ok(/Peserta \(\d+\)/i.test(await p.innerText('#cari-hasil')),'cari nama');
await p.fill('#cari-semua','0812-3456-7892');await W(300);ok(/Hasan Pembeli/.test(await p.innerText('#cari-hasil')),'cari nomor WA pembeli');await p.fill('#cari-semua','SHF-0003');await W(200);ok(/SHF-0003/.test(await p.innerText('#cari-hasil')),'cari nomor pesanan');await p.fill('#cari-semua','0003');await W(200);ok(/SHF-0003/.test(await p.innerText('#cari-hasil')),'cari angka nomor pesanan');
await p.click('[data-cb="0"]');await W(500);ok(await p.evaluate(()=>tumpukan.length)===2,'hasil → rincian pesanan');await p.goBack();await W(500);ok(await p.evaluate(()=>tumpukan.length)===1,'kembali → hasil pencarian tetap');
await p.fill('#cari-semua','zzzz');await W(200);ok(/Tidak ditemukan/.test(await p.innerText('#cari-hasil')),'tidak ditemukan');await p.fill('#cari-semua','calon 12');await W(200);await p.click('[data-ca="0"]');await W(500);ok(/Calon 12/.test(await p.innerText('.latar:last-child')),'hasil → akun peserta');await p.click('.latar:last-child [data-ke-ak]');await W(1500);ok(await p.evaluate(()=>S.view+tumpukan.length),'buka angkatan dari hasil: '+await p.evaluate(()=>S.view+' lembar '+tumpukan.length));
await p.evaluate(()=>tumpukan.slice().forEach(t=>t(true)));p.q=[];await p.click('#b-cari-adm');await W(800);ok(!p.q.some(x=>/admin/.test(x)),'cari lagi < 2 menit tanpa server');await p.click('.lembar [data-tutup]');
const l=await masuk(1366,768,'0811111111','rahasia');await l.screenshot({path:'/tmp/t3-lap.png'});ok(!!await l.$('#b-cari-adm'),'laptop: tombol Cari');
const u=await masuk(390,844,'081200010008','abcdef');ok(await u.evaluate(()=>!!S.boot&&!!S.boot.saya)&&!await u.$('#b-cari-adm'),'peserta: tidak ada tombol Cari');
ok(!err.length,'tanpa galat skrip '+err.join('|'));await br.close()})().catch(e=>{console.error(e);process.exit(1)});
