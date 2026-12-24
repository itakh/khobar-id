/* ================= tampilan admin v2 (disetujui Ustadz 11 Des 2026) =================
   Rencana: dokumen proyek "rencana-admin-v2-dan-aturan-baru", kanvas https://claude.ai/artifact/6GpkLGfJ5H14W8KBnkVnZB
   - Halaman angkatan: 4 tab tetap Peserta · Progres · Peringkat · Tindak lanjut; tombol ⋯ (Ubah, Sertifikat, Unduh).
   - Tindak lanjut mengumpulkan alat susulan: masa percobaan, mention, pengingat WA, progres, presensi grup,
     nomor di grup, ceklis keluar grup, periksa isian.
   - Detail peserta tampil sebagai halaman penuh (lembar layar penuh). */
var TAB_AK = [{ id: 'peserta', t: 'Peserta' }, { id: 'progres', t: 'Progres' }, { id: 'peringkat', t: 'Peringkat' }, { id: 'tindak', t: 'Alat' }];
function hitungTindakAk(a, d) {
  var jp = a.percobaan, n = 0;
  if (jp && a.fase === 'aktif' && kini() < jp.batasMs + 9 * 864e5 && calonPercobaan(d).length) n++;
  if ((d.dikeluarkan || []).some(function (p) { return !p.keluarGrup; })) n++;
  if ((a.grupIkhwan || a.grupAkhawat) && d.peserta.some(function (p) { return !p.grupPada; })) n++;
  if (d.peserta.some(function (p) { return (p.tertinggal || 0) > BATAS_TERTINGGAL; })) n++;
  return n;
}
function isiPeringkatAdm(box, a, d, segar) {
  box.innerHTML = '<div class="memuat" style="min-height:24vh"><div><div class="spin"></div>Menyusun peringkat…</div></div>';
  call('adminPeringkat', { id: a.id }).then(function (r) {
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><span class="chip ' + (r.final ? 'hijau' : 'aksen') + '">' + (r.final ? 'Final' : 'Sementara') + '</span><button class="btn btn-teks btn-kecil" data-csv-rk>' + ik('unduh', 'mini') + 'Unduh</button></div>' + htmlPeringkat(r, true);
    $$('.rk-panel', box).forEach(function (pn) {
      var br = $$('[data-p]', pn), deret = br.map(function (b) { return b.dataset.p; });
      br.forEach(function (b) { b.onclick = function () { lembarPeserta(b.dataset.p, d, segar, deret); }; });
      batasiBaris(br);
    });
    $('[data-csv-rk]', box).onclick = function () {
      var csv = '﻿' + ['Peringkat;Nama;Kota;Nilai akhir;Tes selesai;Jumlah mengerjakan;Total durasi (detik);Status'].concat(r.daftar.map(function (p) { return [p.peringkat, p.nama, p.kota, String(p.nilai).replace('.', ','), p.tesSelesai + '/' + p.totalTes, p.percobaan, p.durasi, (LABEL_STATUS[p.status] || [p.status])[0]].map(function (v) { v = String(v === undefined ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); })).join('\n');
      var x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); x.download = 'Peringkat ' + a.kelas + ' ' + a.nama + '.csv'; document.body.appendChild(x); x.click(); x.remove();
    };
  }, function (e) { box.innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
}
function barisAlat(id, ikon, warna, judul, sub, angka) {
  return '<button class="adm-baris" data-alat="' + id + '"><span class="adm-kotak' + (warna ? ' adm-' + warna : '') + '">' + ik(ikon) + '</span><span class="adm-baris-isi"><b>' + judul + '</b><small>' + sub + '</small></span>' +
    (angka ? '<span class="ak-angka' + (warna ? ' ' + warna : '') + '">' + angka + '</span>' : '') + ik('kanan', 'mini') + '</button>';
}
function isiTindakLanjut(box, a, d, segar, saring) {
  var jp = a.percobaan, calon = calonPercobaan(d), sudahMulai = a.fase !== 'menunggu' && a.fase !== 'draf';
  var tampilKartu = jp && a.fase === 'aktif' && kini() < jp.batasMs + 9 * 864e5;
  var adaGrup = !!(a.grupIkhwan || a.grupAkhawat), belumGrup = d.peserta.filter(function (p) { return !p.grupPada; }).length;
  var tert = d.peserta.filter(function (p) { return (p.tertinggal || 0) > BATAS_TERTINGGAL; }).length, nSaran = d.peserta.filter(function (p) { return p.saran; }).length;
  var nNomor = d.peserta.filter(function (p) { return p.waGrup; }).length, kel = d.dikeluarkan || [], nCek = kel.filter(function (p) { return !p.keluarGrup; }).length;
  box.innerHTML =
    (tampilKartu ? '<div class="kartu ak-percobaan' + (jp.lewat ? ' lewat' : '') + '"><p class="adm-label" style="margin:0;display:flex;gap:6px;align-items:center;color:' + (jp.lewat ? 'var(--merah)' : '#9A4D00') + '">' + ik('jam', 'mini') + 'Masa percobaan · pekan 1</p>' +
      '<b style="display:block;font-size:16px;margin:6px 0 2px">' + (calon.length ? calon.length + ' peserta belum mengerjakan tes harian' : 'Semua peserta sudah mengerjakan tes harian') + '</b>' +
      '<p class="hint" style="margin:0">' + (jp.lewat ? 'Sudah berakhir ' + h(jp.batasLabel) + '. Tinjau lalu keluarkan; pilih tahan 1 atau 2 angkatan.' : 'Dinilai setelah ' + h(jp.batasLabel) + '. Sebelum itu hanya pantauan; peserta melihat peringatan di Berandanya sejak Kamis.') + '</p>' +
      (calon.length ? '<button class="btn btn-utama btn-blok" style="margin-top:12px" data-alat="percobaan">' + (jp.lewat ? 'Tinjau & keluarkan' : 'Lihat ' + calon.length + ' peserta') + '</button>' : '') + '</div>' : '') +
    (sudahMulai ? '<p class="adm-label">Ingatkan</p><div class="kartu adm-grup">' +
      barisAlat('mention', 'pesan', tert ? 'oranye' : '', 'Mention di grup', 'Teks @' + h(awalanMention(a, 'L')) + ' / @' + h(awalanMention(a, 'P')) + ' + nama, pilih ambang tertinggal', tert) +
      barisAlat('pengingat', 'pesan', '', 'Pengingat WA pribadi', 'Sesuai progres; kirim seperlunya agar nomor tidak dibatasi', nSaran) +
      barisAlat('progres', 'daftar', '', 'Progres per bab', 'Siapa yang belum menyimak / belum tes tiap bab', 0) + '</div>' : '') +
    (adaGrup ? '<p class="adm-label">Grup WhatsApp</p><div class="kartu adm-grup">' +
      barisAlat('hadir', 'grup', belumGrup ? 'oranye' : '', 'Presensi grup', belumGrup ? belumGrup + ' belum hadir · email BCC, kontak .vcf' : 'Semua peserta sudah hadir di grup', belumGrup) +
      barisAlat('nomor', 'awas', nNomor ? 'merah' : '', 'Nomor beda dengan di grup', 'Peserta yang melapor masuk grup dengan nomor lain', nNomor) + '</div>' : '') +
    '<p class="adm-label">Keluarkan</p><div class="kartu adm-grup">' +
      (tampilKartu ? '' : jp && sudahMulai ? barisAlat('percobaan', 'jam', '', 'Masa percobaan pekan 1', calon.length + ' peserta tanpa tes harian', 0) : '') +
      barisAlat('ceklis', 'keluar', nCek ? 'merah' : '', 'Ceklis keluar grup WA', kel.length ? (kel.length - nCek) + ' dari ' + kel.length + ' sudah dicentang' : 'Belum ada peserta yang dikeluarkan', nCek) + '</div>' +
    '<p class="adm-label">Penilaian</p><div class="kartu adm-grup">' + barisAlat('isian', 'centang', '', 'Periksa jawaban isian', 'Hanya perlu bila paket soal masih berisi soal isian', 0) + '</div>';
  $$('[data-alat]', box).forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.alat;
      if (id === 'percobaan') lembarPercobaan(a, d, segar);
      else if (id === 'mention') lembarMention(a, d);
      else if (id === 'pengingat') lembarPengingat(a, d, segar);
      else if (id === 'progres') { S.tabAk = 'progres'; saring(); }
      else if (id === 'hadir') lembarHadir(a, d, segar);
      else if (id === 'nomor') lembarNomorGrup(a, d, segar);
      else if (id === 'ceklis') lembarCeklisGrup(a, d, segar);
      else if (id === 'isian') lembarIsianDaftar(a, segar);
    };
  });
}
/** Peserta yang melapor masuk grup dengan nomor lain. Tiga langkah per orang: minta nomor itu keluar grup (WA ke nomor di grup),
    kirim tautan grup ke nomor terdaftar (WA; lewat email bila nomornya tidak aktif), lalu tandai selesai (server: adminWaGrupSelesai).
    Tanda "sudah dibuka" hanya disimpan di HP ini. */
function lembarNomorGrup(a, d, segar) {
  var berubah = false, awalan = function (p) { return 'Assalamu\'alaikum ' + p.nama + ',\n\n'; }, penutup = '\n\nJazakumullahu khairan.\nAdmin KHOBAR';
  var kunci = function (p, x) { return 'kho_nb_' + p.pid + '_' + p.waGrup + '_' + x; }, sudah = function (p, x) { try { return !!store.get(kunci(p, x)); } catch (e) { return false; } };
  var link = function (p) { return p.jk === 'P' ? a.grupAkhawat : a.grupIkhwan; }, kelas = a.kelas + ' ' + a.nama, sisi = function (p) { return p.jk === 'P' ? 'akhawat' : 'ikhwan'; };
  var teksKeluar = function (p) { return awalan(p) + 'Anda tercatat masuk grup ' + sisi(p) + ' ' + kelas + ' dengan nomor ini (' + fWa(p.waGrup) + '), sedangkan nomor yang terdaftar di aplikasi adalah ' + fWa(p.wa) + '.\n\nSupaya data dan panggilan (mention) di grup sesuai, mohon keluar dari grup dengan nomor ini. Tautan grupnya kami kirim ke nomor terdaftar Anda, silakan masuk lagi dengan nomor tersebut.' + penutup; };
  var teksLink = function (p) { return awalan(p) + 'Berikut tautan grup ' + sisi(p) + ' ' + kelas + '. Mohon masuk dengan nomor terdaftar Anda (' + fWa(p.wa) + '):\n' + link(p) + '\n\n' + (p.grupPada ? '' : 'Setelah masuk, buka deskripsi grup dan ketuk tautan presensi agar kehadiran Anda tercatat.\n\n') + 'Nomor ' + fWa(p.waGrup) + ' yang sebelumnya dipakai mohon dikeluarkan dari grup.' + penutup; };
  lembar({ judul: 'Nomor beda dengan di grup', lebar: true, tanpaFokus: true, isi: '<div id="nb-isi"></div>', kaki: '<button class="btn btn-garis btn-blok" data-batal>Tutup</button>',
    saatTutup: function () { if (berubah && segar) segar(); },
    pasang: function (l) {
      var gambar = function () {
        var list = d.peserta.filter(function (p) { return p.waGrup; }).sort(function (x, y) { return x.nama < y.nama ? -1 : 1; });
        var tombol = function (p, x, teks, url, ikon) { var ok = sudah(p, x); return '<a class="btn btn-garis nb-tbl' + (ok ? ' sudah' : '') + '" target="_blank" rel="noopener" href="' + h(url) + '" data-nb="' + x + '" data-pid="' + p.pid + '">' + ik(ok ? 'centang' : ikon, 'mini') + '<span>' + teks + (ok ? '<small>sudah dibuka</small>' : '') + '</span></a>'; };
        l.$('#nb-isi').innerHTML = list.length ? '<p class="hint" style="margin:0 2px 12px">Peserta ini masuk grup dengan nomor selain yang didaftarkan. Sampai ditandai selesai, mention memakai nomor di grup.</p>' + list.map(function (p) {
          var surat = p.waTidakAktif && p.email ? 'mailto:' + encodeURIComponent(p.email) + '?subject=' + encodeURIComponent('Tautan grup ' + kelas) + '&body=' + encodeURIComponent(teksLink(p)) : '';
          return '<div class="kartu nb-kartu"><b>' + h(p.nama) + '</b><div class="nb-no"><span>Di grup</span><b>' + h(fWa(p.waGrup)) + '</b><button class="btn-ikon" data-salin-no="' + h(p.waGrup) + '" aria-label="Salin nomor di grup">' + ik('salin', 'mini') + '</button></div>' +
            '<div class="nb-no"><span>Terdaftar</span><b>' + h(fWa(p.wa)) + (p.waTidakAktif ? ' <small style="color:var(--merah)">tidak aktif</small>' : '') + '</b><button class="btn-ikon" data-salin-no="' + h(p.wa) + '" aria-label="Salin nomor terdaftar">' + ik('salin', 'mini') + '</button></div>' +
            tombol(p, 'keluar', '1. Minta nomor ini keluar grup', waLink(p.waGrup, teksKeluar(p)), 'pesan') +
            (!link(p) ? '<p class="hint" style="margin:0">Tautan grup ' + sisi(p) + ' belum diisi. Isi dulu di menu ⋮ → Ubah angkatan.</p>' : p.waTidakAktif && !surat ? '<p class="hint" style="margin:0">Nomor terdaftar tidak aktif dan tidak ada email, jadi tautan grup belum bisa dikirim.</p>' :
              tombol(p, 'link', '2. Kirim link grup ' + (surat ? 'lewat email' : 'ke no. terdaftar'), surat || waLink(p.wa, teksLink(p)), surat ? 'surat' : 'pesan')) +
            '<button class="btn btn-utama" data-nb-selesai="' + p.pid + '">' + ik('centang', 'mini') + 'Tandai selesai</button></div>';
        }).join('') : '<div class="kartu" style="display:flex;gap:10px;align-items:center">' + ik('centang') + '<span>Tidak ada nomor yang berbeda.</span></div>';
        var cari = function (id) { return list.filter(function (p) { return p.pid === id; })[0]; };
        l.$$('[data-salin-no]').forEach(function (b) { b.onclick = function () { salin(fWa(b.dataset.salinNo)); }; });
        l.$$('[data-nb]').forEach(function (b) { b.onclick = function () { try { store.set(kunci(cari(b.dataset.pid), b.dataset.nb), '1'); } catch (e) {} setTimeout(function () { if (document.body.contains(l.el)) gambar(); }, 400); }; });
        l.$$('[data-nb-selesai]').forEach(function (b) { b.onclick = function () {
          var p = cari(b.dataset.nbSelesai);
          konfirmasi({ judul: 'Tandai selesai?', pesan: 'Pastikan ' + h(p.nama) + ' sudah masuk grup dengan nomor terdaftar dan nomor ' + h(fWa(p.waGrup)) + ' sudah keluar. Setelah ini mention memakai nomor terdaftar.', ya: 'Selesai' }).then(function (y) {
            if (!y) return;
            proses(b, function () { return call('adminWaGrupSelesai', { pid: p.pid, wa: p.waGrup }).catch(function (e) { throw /tidak dikenal/i.test(e.message) ? new Error('Tombol ini perlu Kode.gs 1.59.0. Pasang dulu di Apps Script.') : e; }); }).then(function () { p.waGrup = ''; berubah = true; toast('Selesai. Mention memakai nomor terdaftar.', 'sukses'); gambar(); }, function () {});
          });
        }; });
      };
      gambar();
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.nb-kartu{display:flex;flex-direction:column;gap:8px}.nb-kartu+.nb-kartu{margin-top:12px}.nb-kartu>b{font-size:15px;font-weight:600}.nb-no{display:flex;align-items:center;gap:8px;font-size:13.5px;margin:-4px 0}.nb-no>span{width:74px;color:var(--muted);flex:none}.nb-no>b{flex:1;font-weight:600}.nb-no .btn-ikon{width:40px;height:40px;flex:none}.nb-tbl{justify-content:flex-start;text-align:left;height:auto;min-height:48px;padding:8px 14px;white-space:normal;font-size:13.5px}.nb-tbl small{display:block;font-size:12px;font-weight:400;color:var(--muted)}.nb-tbl.sudah{color:var(--hijau)}' +
    '.ak-kepala{display:flex;align-items:flex-start;gap:10px;margin:2px 0 12px}.ak-kepala h2{font-size:20px;line-height:1.35;margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px}.ak-kepala .hint{margin-top:2px}' +
    '.ak-menu{width:40px;height:40px;padding:0;flex:none}.ak-tab{margin:0 0 14px}.ak-tab button{font-size:11.5px;padding:0 4px;text-overflow:clip}.ak-tab button{position:relative}.ak-badge{position:absolute;top:5px;right:5px;width:7px;height:7px;background:var(--oranye);border-radius:50%}@media(min-width:700px){.ak-badge{position:static;display:inline-block;margin-left:6px;vertical-align:2px}}' +
    '.ak-angka{flex:none;font-size:12px;font-weight:700;border-radius:99px;padding:1px 9px;background:var(--merek-muda);color:var(--merek)}.ak-angka.oranye{background:var(--oranye-muda);color:#9A4D00}.ak-angka.merah{background:var(--merah-muda);color:var(--merah)}' +
    '.ak-percobaan{border-color:#F5C89A;background:#FFFBF6;margin-bottom:6px}.ak-percobaan.lewat{border-color:#F3B9C3;background:#FFF8F9}' +
    '#tab-ak-isi .adm-label{margin:16px 2px 8px}' +
    '.kl-kepala{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.kl-aturan{padding:4px 0}.kl-at{display:flex;gap:12px;padding:10px 16px;font-size:13px}.kl-at+.kl-at{border-top:1px solid #EEF1F5}.kl-at span{flex:none;width:112px;color:var(--muted)}.kl-at b{font-weight:500;flex:1;min-width:0}' +
    '.detail-penuh{align-items:stretch!important}.detail-penuh .lembar{max-height:none;height:100%;border-radius:0;animation:none}.detail-penuh .pegangan{display:none}.detail-penuh .lembar-kepala{padding-top:16px;border-bottom:1px solid #EEF1F5;margin-bottom:8px}' +
    '@media(min-width:700px){.detail-penuh{justify-content:flex-end!important}.detail-penuh .lembar{width:640px!important;border-radius:0}}';
  document.head.appendChild(st);
})();
