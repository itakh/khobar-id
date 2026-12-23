// Uji admin v3 tahap 1-2: saringan tanpa server, isian belum disimpan, tabel laptop, reset password memutus sesi. Restart server-ramai.js dulu (bukan server2). Jalankan: node uji/e2e49.js
const {chromium}=require('/opt/npm-tools/node_modules/playwright');const fs=require('fs');const API='http://localhost:8800/exec';
const css='';
const ok=(c,m)=>{console.log((c?'OK   ':'SALAH')+' '+m);if(!c)process.exitCode=1};
(async()=>{const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-proxy-server']});const err=[];
const masuk=async(w,h,wa,pw)=>{const c=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:1.5});await c.route(/fonts.googleapis/,r=>r.fulfill({contentType:'text/css',body:css}));const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.q=[];p.on('request',r=>{if(r.url()==API)p.q.push(JSON.parse(r.postData()).aksi)});await p.goto('http://localhost:8800/');await p.waitForSelector('#f-masuk');await p.fill('[name=wa]',wa);await p.fill('[name=password]',pw);await p.click('#f-masuk button[type=submit]');await p.waitForTimeout(4000);return p};
const p=await masuk(390,844,'0811111111','rahasia');const W=ms=>p.waitForTimeout(ms);const tum=()=>p.evaluate(()=>tumpukan.length);
const h=async(f)=>{p.q=[];await f();await W(700);return p.q.filter(x=>x!=='online').join(',')};
await p.screenshot({path:'/tmp/n-beranda.png',fullPage:true});ok(/tertinggal > 3 bab/.test(await p.innerText('#konten')),'Beranda: tertinggal > 3 bab');
await p.evaluate(()=>{S.akId='PIS-A01';S.tabAk='peserta';buka('angkatan')});await W(2500);
ok(await h(()=>p.evaluate(()=>{document.querySelector('#b-keadaan').click();document.querySelector('.latar [data-id=tertinggal]').click()}))==='','chip saringan tanpa server');const n1=await p.innerText('.judul-bag h2');ok(/^\d+ dari 108/.test(n1),'jumlah: '+n1);await h(()=>p.evaluate(()=>{document.querySelector('#b-keadaan').click();document.querySelector('.latar [data-id=semua]').click()}));
ok(await h(async()=>{await p.type('#cari-peserta','ahmad',{delay:450})})==='','mencari tanpa server');ok(await p.evaluate(()=>document.activeElement.id==='cari-peserta'&&document.activeElement.value==='ahmad'),'kursor tetap di kotak cari');ok(await p.evaluate(()=>[...document.querySelectorAll('.adm-daftar-p b')].filter(b=>/Ahmad/.test(b.textContent)).length)>3,'hasil cari benar');
ok(await h(()=>p.click('#b-filter-ak'))==='','panel filter tanpa server');await p.selectOption('#fa-jk','L');await W(200);await p.click('#fa-reset');await W(300);ok(await p.inputValue('#cari-peserta')===''&&/^108/.test(await p.innerText('.judul-bag h2')),'reset mengosongkan semua');await p.click('#b-filter-ak');
await p.screenshot({path:'/tmp/n-ak.png'});
ok(await h(()=>p.click('[data-tab-ak=tindak]'))==='','tab Tindak lanjut tanpa server');await p.screenshot({path:'/tmp/n-tindak.png'});
ok(await p.evaluate(()=>{const b=document.querySelector('.ak-badge').getBoundingClientRect(),t=document.querySelector('[data-tab-ak=tindak]').getBoundingClientRect();return b.right<=t.right&&b.left>=t.left}),'titik tidak terpotong');
ok(await h(()=>p.click('[data-tab-ak=progres]'))==='adminProgresBab','tab Progres hanya mengambil progres');
await p.click('[data-tab-ak=tindak]');const angka=await p.innerText('[data-alat=mention] .ak-angka');ok(n1.startsWith(angka+' '),'angka Mention = saringan ('+angka+')');
await p.click('[data-alat=mention]');await W(500);const m=await p.innerText('.lembar-isi');ok((+m.match(/ikhwan \((\d+)\)/)[1])+(+m.match(/akhawat \((\d+)\)/)[1])==+angka,'lembar Mention jumlahnya sama');await p.click('.lembar [data-tutup]');await W(300);ok(await tum()===0,'lembar tanpa isian langsung tertutup');
// peserta & alumni
await p.evaluate(()=>buka('peserta'));await W(2000);ok(await h(()=>p.click('[data-ff=antre]'))==='','Peserta: saringan tanpa server');await p.click('[data-ff=semua]');ok(await h(()=>p.type('#fp-cari','calon',{delay:60}))==='','Peserta: cari tanpa server');
await p.evaluate(()=>{const r=[...document.querySelectorAll('.adm-daftar-akun .baris')];r[0].querySelector('.isi > b').textContent});ok(await p.evaluate(()=>[...document.querySelectorAll('.adm-daftar-akun .isi>b')].every(x=>x.getBoundingClientRect().width>=120)),'nama selalu terbaca');await p.screenshot({path:'/tmp/n-peserta.png'});
// isian belum disimpan
await p.evaluate(()=>buka('kelas'));await W(1800);await p.click('.adm-st');await W(900);await p.fill('[name=judul]','UBAH');await p.click('.lembar [data-tutup]');await W(300);ok(await tum()===2,'tutup editor unit → ditanya');await p.screenshot({path:'/tmp/n-tanya.png'});await p.click('.latar:last-child [data-batal]');await W(300);ok(await tum()===1&&await p.inputValue('[name=judul]')==='UBAH','Batal → isian masih ada');
await p.goBack();await W(500);ok(await tum()===2,'tombol kembali HP → ditanya');await p.click('.latar:last-child [data-ya]');await W(300);ok(await tum()===0,'Tutup saja → tertutup');
await p.click('.adm-st');await W(900);await p.click('.lembar [data-tutup]');await W(300);ok(await tum()===0,'tanpa perubahan → tidak ditanya');
await p.click('.adm-st');await W(900);const j=await p.inputValue('[name=judul]');await p.fill('[name=judul]',j+' x');await p.click('.lembar-kaki .btn-utama');await W(1500);ok(await tum()===0,'simpan → tertutup tanpa ditanya');
await p.evaluate(()=>{S.tabAtur='wa';buka('sertifikat')});await W(1200);await p.click('.adm-tpl summary');await p.fill('[name^=tpl_]','coba teks');await p.click('.botnav [data-v=beranda]');await W(400);ok(await tum()===1&&await p.evaluate(()=>S.view)==='sertifikat','pindah menu dari template → ditanya');await p.click('.latar:last-child [data-batal]');await W(200);
await p.click('[data-tab-atur=sert]');await W(300);ok(await tum()===1,'pindah tab → ditanya');await p.click('.latar:last-child [data-batal]');await W(200);ok(await p.inputValue('[name^=tpl_]')==='coba teks','isian template masih ada');
await p.click('#b-simpan-tpl');await W(1200);await p.click('.botnav [data-v=beranda]');await W(500);ok(await tum()===0&&await p.evaluate(()=>S.view)==='beranda','setelah disimpan → tidak ditanya');
ok(await p.evaluate(()=>VERSI_TAMPILAN)===fs.readFileSync(__dirname+'/../../sw.js','utf8').match(/khobar-online-([\d.]+)/)[1],'versi di log = versi sw.js');
// laptop
const l=await masuk(1366,768,'0811111111','rahasia');await l.evaluate(()=>{S.akId='PIS-A01';S.tabAk='peserta';buka('angkatan')});await l.waitForTimeout(2500);
ok(await l.evaluate(()=>document.querySelector('.adm-tabel-p').clientHeight)>1500,'laptop: tabel tidak terkurung');await l.screenshot({path:'/tmp/n-lap.png'});
// peserta tidak terpengaruh + reset password
const x=await l.evaluate(()=>call('adminAngkatan',{id:'PIS-A01'}).then(d=>d.peserta.slice(5,6)[0]));
const u=await masuk(390,844,x.wa,'abcdef');const sebelum=await u.evaluate(()=>!!(S.boot&&S.boot.saya));if(sebelum){await u.click('.botnav button:last-child');await u.waitForTimeout(900);
await l.evaluate(id=>call('adminResetPassword',{akunId:id}),x.akunId);await u.reload();await u.waitForTimeout(3500);ok(await u.evaluate(()=>!!document.querySelector('#f-masuk')),'HP peserta kembali ke layar masuk setelah password diatur ulang');}else ok(false,'peserta tidak bisa masuk '+x.wa);
ok(!err.length,'tanpa galat skrip '+err.join('|'));await br.close()})().catch(e=>{console.error(e);process.exit(1)});
