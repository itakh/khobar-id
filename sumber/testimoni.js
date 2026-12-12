/* ================= testimoni, poster, dan infak (peserta) =================
   Aturan (Ustadz, 11 Des 2026): testimoni & infak terbuka sejak Ahad pertama pembelajaran; testimoni boleh diubah
   kapan saja dan wajib sebelum unduh sertifikat. Peserta memilih nama yang tampil (lengkap / nama depan / inisial)
   dan boleh membagikan poster (desain A hijau atau B krem, ukuran 4:5 atau 9:16) dengan caption berisi tautan landing.
   Server: ulasanSaya, ulasanKirim, donasiKirim; Beranda: d.testimoni, d.infak. */
var NAMA_TAMPIL = [{ v: 'lengkap', t: 'Nama lengkap' }, { v: 'depan', t: 'Nama depan' }, { v: 'inisial', t: 'Inisial' }];
function namaTampil(nama, pilih) {
  var k = String(nama || 'Peserta').trim().split(/\s+/).filter(String);
  if (pilih === 'inisial') return k.map(function (x) { return x.charAt(0).toUpperCase() + '.'; }).join('');
  if (pilih === 'depan') return k[0] + (k[1] ? ' ' + k[1].charAt(0).toUpperCase() + '.' : '');
  return k.join(' ');
}
var KET_BINTANG = ['Ketuk bintang', 'Kurang', 'Cukup', 'Baik', 'Sangat baik', 'Luar biasa'];

function kartuTestimoni(d) {
  if (!d.testimoni) return '';
  var ada = d.testimoni.ada;
  return '<div class="kartu kartu-ajak"><div class="ajak-kepala"><span class="inisial kotak" style="background:var(--aksen-muda);color:var(--aksen-tua)">' + ik('bintang') + '</span><div>' +
    '<b>' + (ada ? 'Testimoni Anda ' + '<span style="color:#E0A526;letter-spacing:1px">' + '★★★★★'.slice(0, d.testimoni.rating) + '</span>' : 'Bagaimana pengalaman belajar Anda?') + '</b>' +
    '<p class="hint">' + (ada ? 'Boleh diubah kapan saja. Bagikan posternya untuk mengajak teman belajar gratis.' : 'Tulis testimoni kapan saja dan ubah kapan saja. Wajib diisi sebelum mengunduh sertifikat.') + '</p></div></div>' +
    '<button class="btn btn-garis btn-blok" data-testimoni>' + (ada ? ik('pensil', 'mini') + 'Ubah testimoni · bagikan poster' : 'Tulis testimoni') + '</button></div>';
}
function kartuInfak(d) {
  if (!d.infak) return '';
  return '<div class="kartu kartu-ajak"><div class="ajak-kepala"><span class="inisial kotak">' + ik('kartu') + '</span><div><b>Dukung KHOBAR</b>' +
    '<p class="hint">Kelas ini gratis. Infak terbaik Anda membantu sistem dan kelas berikutnya tetap berjalan. Sukarela.</p></div></div>' +
    '<button class="btn btn-garis btn-blok" data-infak>Lihat cara berinfak</button></div>';
}
function pasangKartuAjak(el, d, ulang) {
  var t = $('[data-testimoni]', el); if (t) t.onclick = function () { lembarTestimoni(d.id, { selesai: ulang }); };
  var i = $('[data-infak]', el); if (i) i.onclick = function () { lembarInfak(d); };
}

/* ---------- lembar testimoni ---------- */
function lembarTestimoni(pid, opsi) {
  opsi = opsi || {};
  var l0 = lembar({ judul: 'Testimoni Anda', lebar: true, tanpaFokus: true, isi: '<div class="memuat" style="min-height:160px"><div><div class="spin"></div>Memuat…</div></div>' });
  call('ulasanSaya', { pid: pid }).then(function (r) {
    l0.tutup(true);
    if (!r.buka) return toast('Testimoni dibuka mulai ' + (r.bukaLabel || 'Ahad pertama pembelajaran') + '.', 'galat');
    formTestimoni(pid, r, opsi);
  }, function (e) { l0.tutup(true); toast(e.message, 'galat'); });
}
function formTestimoni(pid, r, opsi) {
  var u = r.ulasan || { rating: 0, testimoni: '', saran: '', izin: true, namaTampil: 'lengkap' };
  var o = { rating: u.rating, nt: u.namaTampil || 'lengkap' };
  lembar({ judul: opsi.lanjut ? 'Satu langkah lagi' : 'Testimoni Anda', lebar: true, tanpaFokus: true, isi:
    '<p class="hint" style="margin:-4px 2px 12px;line-height:1.6">' + (opsi.lanjut ? 'Sebelum mengunduh sertifikat, mohon tulis testimoni yang <b>jujur</b>. ' : 'Ceritakan dengan jujur. ') + 'Boleh diubah kapan saja; versi terakhir yang dipakai.' + (opsi.lanjut ? '' : ' Wajib diisi sebelum mengunduh sertifikat.') + '</p>' +
    '<div class="field"><label>Penilaian Anda <b>*</b></label><div id="bintang-ul" style="display:flex;gap:6px">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-n="' + n + '" style="font-size:34px;line-height:1;color:' + (n <= o.rating ? '#E0A526' : '#D5DAE1') + ';background:none;border:0;padding:2px;cursor:pointer" aria-label="' + n + ' bintang">★</button>'; }).join('') + '</div><span class="hint" id="ket-bintang">' + KET_BINTANG[o.rating] + '</span></div>' +
    '<form>' + fld('Testimoni', 'testimoni', u.testimoni, { tipe: 'textarea', wajib: 1, ph: 'Bagaimana pengalaman Anda mengikuti kelas ini? Apa yang paling bermanfaat?' }) +
    '<p class="hint" id="hitung-testi" style="margin:-8px 2px 12px"></p>' +
    fld('Saran untuk admin (opsional, tidak ditampilkan)', 'saran', u.saran, { tipe: 'textarea', ph: 'Apa yang perlu kami perbaiki?' }) +
    '<div class="field"><label>Nama yang ditampilkan</label><div class="filter" id="pilih-nt">' + NAMA_TAMPIL.map(function (x) { return '<button type="button" data-nt="' + x.v + '" class="' + (o.nt === x.v ? 'on' : '') + '">' + h(namaTampil(r.poster.nama, x.v)) + '</button>'; }).join('') + '</div></div>' +
    '<label style="display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.5;margin-top:4px"><input type="checkbox" name="izin"' + (u.izin || !r.ulasan ? ' checked' : '') + ' style="width:18px;height:18px;margin-top:2px;accent-color:var(--merek)"> Boleh ditampilkan di halaman pendaftaran KHOBAR (dengan nama pilihan di atas dan kota saya).</label></form>',
    kaki: '<button class="btn btn-garis" data-batal>' + (opsi.lanjut ? 'Nanti' : 'Batal') + '</button><button class="btn btn-utama" data-ok>' + (opsi.lanjut ? 'Simpan & lanjutkan' : 'Simpan testimoni') + '</button>',
    pasang: function (l) {
      var ta = l.$('[name=testimoni]'), hit = function () { var n = ta.value.trim().length; l.$('#hitung-testi').textContent = n + ' huruf' + (n > 280 ? ' · di poster akan dipotong (maks. 280)' : ' · muat di poster'); };
      ta.oninput = hit; hit();
      l.$$('#bintang-ul button').forEach(function (b) {
        b.onclick = function () { o.rating = +b.dataset.n; l.$$('#bintang-ul button').forEach(function (x) { x.style.color = +x.dataset.n <= o.rating ? '#E0A526' : '#D5DAE1'; }); l.$('#ket-bintang').textContent = KET_BINTANG[o.rating]; };
      });
      l.$$('[data-nt]').forEach(function (b) { b.onclick = function () { o.nt = b.dataset.nt; l.$$('[data-nt]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form'));
        if (!o.rating) return toast('Pilih jumlah bintang dulu.', 'galat');
        if ((x.testimoni || '').trim().length < 15) return toast('Tulis testimoni minimal satu kalimat.', 'galat');
        proses(this, function () { return call('ulasanKirim', { pid: pid, rating: o.rating, testimoni: x.testimoni, saran: x.saran, izin: x.izin, namaTampil: o.nt }); }).then(function (res) {
          l.tutup(true); hapusLokal(); toast('Jazakumullahu khairan, testimoni tersimpan', 'sukses');
          if (S.beranda && S.beranda.id === pid && S.beranda.testimoni) { S.beranda.testimoni.ada = true; S.beranda.testimoni.rating = o.rating; }
          if (opsi.lanjut) return opsi.lanjut(res);
          r.ulasan = res.ulasan || { rating: o.rating, testimoni: x.testimoni, namaTampil: o.nt, izin: !!x.izin };
          lembarPoster(r);
          if (opsi.selesai) opsi.selesai();
        }, function () {});
      };
    } });
}

/* ---------- poster testimoni (canvas, dibuat di HP peserta) ---------- */
function urlLandingPoster(kode) { return location.origin + location.pathname + '?info=' + encodeURIComponent(kode || ''); }
function captionPoster(p) { return 'Alhamdulillah, saya belajar ' + p.kelas + ' secara gratis di KHOBAR Kelas Online. Yuk ikut angkatan berikutnya: ' + urlLandingPoster(p.kode); }
function potongTeks(t, maks) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > maks ? t.slice(0, maks).replace(/\s+\S*$/, '') + '…' : t; }
function bungkusBaris(ctx, teks, lebar) {
  var kata = teks.split(' '), baris = [], kini = '';
  kata.forEach(function (w) { var c = kini ? kini + ' ' + w : w; if (ctx.measureText(c).width > lebar && kini) { baris.push(kini); kini = w; } else kini = c; });
  if (kini) baris.push(kini); return baris;
}
function kotakBulat(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function gambarQR(ctx, teks, x, y, ukuran, warna) {
  var q = window.qrModul ? window.qrModul(teks) : null; if (!q) return;
  var sel = ukuran / (q.n + 2); ctx.fillStyle = '#fff'; kotakBulat(ctx, x, y, ukuran, ukuran, 14); ctx.fill(); ctx.fillStyle = warna;
  for (var r = 0; r < q.n; r++) for (var c = 0; c < q.n; c++) if (q.gelap(r, c)) ctx.fillRect(Math.floor(x + (c + 1) * sel), Math.floor(y + (r + 1) * sel), Math.ceil(sel), Math.ceil(sel));
}
function muatGambar(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
function buatPoster(data, desain, rasio) {
  var W = 1080, H = rasio === '916' ? 1920 : 1350;
  var fonts = ['500 48px Poppins', '600 48px Poppins', '700 48px Poppins', '400 120px "Scheherazade New"'];
  return Promise.all(fonts.map(function (f) { try { return document.fonts.load(f, desain === 'B' ? 'تجربتي' : 'A'); } catch (e) { return null; } }).concat([muatGambar('ikon-192.png')])).then(function (hasil) {
    var logo = hasil[hasil.length - 1], cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), u = data.ulasan, p = data.poster, M = 96;
    var teks = '“' + potongTeks(u.testimoni, 280) + '”', nama = namaTampil(p.nama, u.namaTampil), sub = [p.angkatan, p.kelas].filter(String).join(' · ');
    var bintang = '★★★★★'.slice(0, u.rating || 5), bandH = 300, url = urlLandingPoster(p.kode);
    var tile = function (x, y, s) { ctx.fillStyle = '#fff'; kotakBulat(ctx, x, y, s, s, 18); ctx.fill(); if (logo) ctx.drawImage(logo, x + 6, y + 6, s - 12, s - 12); };
    var tulisTeks = function (warna, atas, bawah) {
      var ukuran = rasio === '916' ? 60 : 54, baris;
      do { ctx.font = '500 ' + ukuran + 'px Poppins'; baris = bungkusBaris(ctx, teks, W - 2 * M); ukuran -= 2; } while (baris.length * ukuran * 1.5 > bawah - atas && ukuran > 32);
      ukuran += 2; var lh = Math.round(ukuran * 1.5); ctx.fillStyle = warna; ctx.textBaseline = 'top';
      baris.forEach(function (b, i) { ctx.fillText(b, M, atas + i * lh); });
      return atas + baris.length * lh;
    };
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    if (desain === 'B') {
      ctx.fillStyle = '#FBF7EC'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#7A5F1C'; ctx.font = '600 24px Poppins'; ctx.fillText('C E R I T A   P E S E R T A', M, M + 24);
      tile(W - M - 80, M, 80);
      var y0 = rasio === '916' ? 470 : 230;
      ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = '#095249'; ctx.font = '400 128px "Scheherazade New"'; ctx.fillText('تَجْرِبَتِي', W - M, y0 - 40); ctx.restore();
      ctx.fillStyle = '#E5D9B6'; ctx.fillRect(M, y0 + 170, W - 2 * M, 2);
      var akhir = tulisTeks('#063A34', y0 + 210, H - bandH - 230);
      var yN = akhir + 40; ctx.fillStyle = '#095249'; ctx.beginPath(); ctx.arc(M + 44, yN + 44, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '600 30px Poppins'; ctx.textAlign = 'center'; ctx.fillText(inisial(nama), M + 44, yN + 28); ctx.textAlign = 'left';
      ctx.fillStyle = '#1E2A44'; ctx.font = '600 32px Poppins'; ctx.fillText(nama, M + 112, yN + 6);
      ctx.fillStyle = '#C8A24A'; ctx.font = '600 30px Poppins'; ctx.fillText(bintang, M + 112 + ctx.measureText(nama).width * (32 / 30) + 18, yN + 8);
      ctx.fillStyle = '#5D6880'; ctx.font = '400 25px Poppins'; ctx.fillText(sub, M + 112, yN + 52);
      ctx.fillStyle = '#095249'; ctx.fillRect(0, H - bandH, W, bandH);
      gambarQR(ctx, url, M, H - bandH + 58, 184, '#063A34');
      ctx.fillStyle = '#fff'; ctx.font = '700 36px Poppins'; ctx.fillText('KHOBAR Kelas Online', M + 220, H - bandH + 78);
      ctx.fillStyle = '#F2DE9E'; ctx.font = '500 27px Poppins'; ctx.fillText('Gratis · pindai untuk daftar angkatan berikutnya', M + 220, H - bandH + 134);
      ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.font = '400 25px Poppins'; ctx.fillText(p.sosmed ? 'Instagram ' + p.sosmed + ' · Saluran WA KHOBAR' : 'Saluran WA KHOBAR', M + 220, H - bandH + 182);
    } else {
      ctx.fillStyle = '#095249'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(200,162,74,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W + 20, -20, 320, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,162,74,.22)'; ctx.beginPath(); ctx.arc(W + 20, -20, 220, 0, Math.PI * 2); ctx.stroke();
      tile(M, M, 84);
      ctx.fillStyle = '#fff'; ctx.font = '700 34px Poppins'; ctx.fillText('KHOBAR', M + 108, M + 8);
      ctx.fillStyle = '#F2DE9E'; ctx.font = '400 24px Poppins'; ctx.fillText('Kelas Halaqoh Bahasa Arab', M + 108, M + 52);
      var yq = rasio === '916' ? 560 : 300;
      ctx.fillStyle = '#C8A24A'; ctx.font = '700 220px Georgia, serif'; ctx.fillText('“', M - 12, yq - 60);
      teks = teks.replace(/^“/, '').replace(/”$/, '');
      var akhirA = tulisTeks('#fff', yq + 130, H - bandH - 220);
      ctx.fillStyle = '#C8A24A'; ctx.font = '600 46px Poppins'; ctx.fillText(bintang, M, akhirA + 40);
      ctx.fillStyle = '#fff'; ctx.font = '600 34px Poppins'; ctx.fillText(nama, M, akhirA + 104);
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '400 26px Poppins'; ctx.fillText(sub, M, akhirA + 152);
      ctx.fillStyle = '#063A34'; ctx.fillRect(0, H - bandH, W, bandH);
      ctx.fillStyle = '#F2DE9E'; ctx.font = '700 36px Poppins'; ctx.fillText('Belajar online, gratis', M, H - bandH + 86);
      ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = '400 26px Poppins'; ctx.fillText('Pindai untuk daftar angkatan berikutnya', M, H - bandH + 140);
      if (p.sosmed) ctx.fillText('Instagram ' + p.sosmed, M, H - bandH + 182);
      gambarQR(ctx, url, W - M - 184, H - bandH + 58, 184, '#063A34');
    }
    return cv;
  });
}
function lembarPoster(data) {
  var o = { d: 'A', r: '45' }, cv = null;
  lembar({ judul: 'Bagikan poster testimoni', lebar: true, tanpaFokus: true, isi:
    '<p class="hint" style="margin:-4px 2px 12px">Opsional. Ajak teman belajar gratis; poster memuat QR menuju halaman pendaftaran, dan caption berisi tautannya.</p>' +
    '<div class="poster-pilih"><div class="filter"><button data-ds="A" class="on">Desain A</button><button data-ds="B">Desain B</button></div><div class="filter"><button data-rs="45" class="on">Feed 4:5</button><button data-rs="916">Status 9:16</button></div></div>' +
    '<div class="poster-pratinjau"><div class="memuat"><div><div class="spin"></div>Membuat poster…</div></div></div>' +
    '<div class="field" style="margin-top:12px"><label>Caption</label><textarea class="input" rows="3" readonly style="font-size:13px">' + h(captionPoster(data.poster)) + '</textarea></div>',
    kaki: '<button class="btn btn-garis" data-unduh>' + ik('unduh', 'mini') + 'Unduh</button><button class="btn btn-utama" data-bagi>' + ik('tautan', 'mini') + 'Bagikan</button>',
    pasang: function (l) {
      var gambar = function () {
        l.$('.poster-pratinjau').innerHTML = '<div class="memuat"><div><div class="spin"></div>Membuat poster…</div></div>';
        buatPoster(data, o.d, o.r).then(function (c) { cv = c; var img = new Image(); img.alt = 'Pratinjau poster'; img.src = c.toDataURL('image/png'); var box = l.$('.poster-pratinjau'); box.innerHTML = ''; box.appendChild(img); },
          function () { l.$('.poster-pratinjau').innerHTML = '<p class="hint">Poster gagal dibuat di perangkat ini.</p>'; });
      };
      l.$$('[data-ds]').forEach(function (b) { b.onclick = function () { o.d = b.dataset.ds; l.$$('[data-ds]').forEach(function (x) { x.classList.toggle('on', x === b); }); gambar(); }; });
      l.$$('[data-rs]').forEach(function (b) { b.onclick = function () { o.r = b.dataset.rs; l.$$('[data-rs]').forEach(function (x) { x.classList.toggle('on', x === b); }); gambar(); }; });
      var berkas = function () { return new Promise(function (ok) { cv.toBlob(function (bl) { ok(new File([bl], 'testimoni-khobar-' + o.d + '-' + o.r + '.png', { type: 'image/png' })); }, 'image/png'); }); };
      l.$('[data-unduh]').onclick = function () {
        if (!cv) return; berkas().then(function (f) { var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Poster diunduh', 'sukses'); });
      };
      l.$('[data-bagi]').onclick = function () {
        if (!cv) return; var cap = captionPoster(data.poster);
        try { navigator.clipboard && navigator.clipboard.writeText(cap); } catch (e) {}
        berkas().then(function (f) {
          if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], text: cap }).then(function () { toast('Caption juga tersalin; tempel bila belum muncul.', 'sukses'); }, function () {});
          if (navigator.share) return navigator.share({ text: cap }).catch(function () {});
          l.$('[data-unduh]').click(); toast('Poster diunduh dan caption tersalin. Unggah ke media sosial Anda.', 'sukses');
        });
      };
      gambar();
    } });
}

/* ---------- infak ---------- */
function lembarInfak(d) {
  var dn = d.infak; if (!dn) return;
  lembar({ judul: 'Dukung KHOBAR', lebar: true, tanpaFokus: true, isi:
    '<div class="info" style="margin-bottom:12px">' + ik('kartu') + '<span>' + h(dn.pesan || 'Kelas ini gratis. Bila Anda ingin ikut menjaga sistem dan kelas berikutnya, infak terbaik Anda sangat berarti.') + ' <b>Sukarela</b>, tidak memengaruhi nilai, kelulusan, atau sertifikat.</span></div>' +
    htmlDonasiMetode(dn.rekening) + '<div class="sub-judul">Sudah berinfak? (opsional)</div><form><div class="grid2">' + fld('Nominal', 'nominal', '', { mode: 'numeric', ph: 'mis. 50000' }) + fld('Catatan', 'catatan', '', { ph: 'opsional' }) + '</div></form>',
    kaki: '<button class="btn btn-garis" data-batal>Tutup</button><button class="btn btn-utama" data-ok>' + ik('centang') + 'Kirim konfirmasi</button>',
    pasang: function (l) {
      pasangSalinRek(l.el);
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form'));
        if (!x.nominal) return toast('Isi nominal infak dulu.', 'galat');
        proses(this, function () { return call('donasiKirim', { pid: d.id, nominal: x.nominal, catatan: x.catatan }); }).then(function () { l.tutup(true); toast('Jazakumullahu khairan atas infaknya', 'sukses'); }, function () {});
      };
    } });
}

/* ---------- alur sertifikat: testimoni wajib (memakai lembar baru) → infak (opsional) → cetak ---------- */
function lembarUlasan(pid, nama) {
  var tutupMuat = lembarMemuat('Memuat…');
  call('ulasanSaya', { pid: pid }).then(function (r) {
    tutupMuat();
    formTestimoni(pid, r, { lanjut: function (res) {
      var dn = res && res.donasi;
      if (dn && dn.rekening && (dn.rekening.no || dn.rekening.qris || dn.rekening.danaNo)) lembarDonasi(pid, nama, dn); else cetakSertifikatSaya(pid, nama);
    } });
  }, function (e) { tutupMuat(); toast(e.message, 'galat'); });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.kartu-ajak{margin-top:12px}.ajak-kepala{display:flex;gap:12px;align-items:flex-start;margin-bottom:12px}.ajak-kepala>div{flex:1;min-width:0}.ajak-kepala b{display:block;font-size:15px}.ajak-kepala .hint{margin:4px 0 0;line-height:1.55}' +
    '.poster-pilih{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin-bottom:10px}.poster-pilih .filter{margin:0}' +
    '.poster-pratinjau{display:flex;justify-content:center;background:#F0F2F7;border-radius:14px;padding:12px;min-height:200px}.poster-pratinjau img{display:block;max-width:100%;max-height:52vh;border-radius:8px;box-shadow:0 2px 10px rgba(30,42,68,.15)}';
  document.head.appendChild(st);
})();
