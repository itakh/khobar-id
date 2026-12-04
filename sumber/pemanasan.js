
/* ================= Bab 0 · Pemanasan, lembar kendala, dan laporan admin ================= */
var PILIHAN_KENDALA = [
  'Lancar semua',
  'Susah login',
  'Audio tidak bunyi/putus',
  'Kuis macet/gagal kirim',
  'Tampilan berantakan',
  'Lainnya'
];

/** Kartu Bab 0 · Pemanasan di Beranda peserta. */
function kartuPemanasan(d) {
  var pm = d && d.pemanasan;
  if (!pm) return '';
  /* Bila pemanasan sudah ditutup dan kelas sudah berjalan, tidak perlu memenuhi Beranda lagi. */
  if (pm.status === 'tutup' && d.fase !== 'menunggu') return '';
  var uM = pm.materiId ? d.units.filter(function (x) { return x.id === pm.materiId; })[0] : null;
  var uT = pm.tesId ? d.units.filter(function (x) { return x.id === pm.tesId; })[0] : null;
  var chip = pm.status === 'buka' ? '<span class="chip merek">Dibuka</span>'
    : pm.status === 'belum' ? '<span class="chip aksen">Segera dibuka</span>'
    : '<span class="chip">Ditutup</span>';
  var ketWaktu = pm.status === 'belum'
    ? 'Dibuka ' + h(pm.bukaLabel) + ' s.d. ' + h(pm.tutupLabel)
    : pm.status === 'buka'
    ? 'Terbuka sampai ' + h(pm.tutupLabel)
    : 'Masa pemanasan sudah ditutup (' + h(pm.tutupLabel) + ').';

  var tombolUtama = '';
  if (pm.status === 'buka') {
    if (uM && !pm.materiSelesai) tombolUtama = '<button class="btn btn-utama btn-kecil" data-unit="' + uM.id + '">' + ik('audio', 'mini') + 'Mulai Pemanasan</button>';
    else if (uT && !pm.tesSelesai) tombolUtama = '<button class="btn btn-utama btn-kecil" data-unit="' + uT.id + '">' + ik('ujian', 'mini') + 'Kerjakan Kuis Pemanasan</button>';
    else if (uM) tombolUtama = '<button class="btn btn-garis btn-kecil" data-unit="' + uM.id + '">' + ik('buku', 'mini') + 'Buka Materi</button>' + (uT ? '<button class="btn btn-garis btn-kecil" data-unit="' + uT.id + '">' + ik('ujian', 'mini') + 'Kuis (' + (uT.dikerjakan || 0) + '×)</button>' : '');
  }
  var tombolKendala = pm.status === 'buka'
    ? '<button class="btn btn-garis btn-kecil" id="b-kendala-pm">' + ik('catatan', 'mini') + (pm.kendala ? 'Ubah laporan kendala' : 'Laporkan kendala') + '</button>'
    : '';
  var langkah = '<div class="pm-langkah">' +
    (uM ? '<span class="' + (pm.materiSelesai ? 'ok' : '') + '">' + ik(pm.materiSelesai ? 'centang' : 'audio', 'mini') + 'Materi & audio</span>' : '') +
    (uT ? '<span class="' + (pm.tesSelesai ? 'ok' : '') + '">' + ik(pm.tesSelesai ? 'centang' : 'ujian', 'mini') + 'Kuis 5 soal</span>' : '') +
    (pm.kendala ? '<span class="ok">' + ik('centang', 'mini') + 'Kendala terkirim</span>' : '') + '</div>';

  return '<div class="kartu kartu-pm"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b style="font-size:15.5px">Bab 0 · Pemanasan</b><div class="hint">Tidak dinilai, untuk mencoba aplikasi</div></div>' + chip + '</div>' +
    '<div class="hint" style="margin-top:6px">' + ketWaktu + '</div>' + langkah +
    (tombolUtama || tombolKendala ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' + tombolUtama + tombolKendala + '</div>' : '') + '</div>';
}

/** Lembar kendala opsional (muncul setelah kuis Pemanasan terkirim, dan bisa dibuka dari Beranda). */
function lembarKendala(d, setelah) {
  var pm = d && d.pemanasan, lama = (pm && pm.kendala) || { pilihan: '', isian: '' };
  var terpilih = String(lama.pilihan || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var akId = d && d.angkatan ? d.angkatan.id : '';
  lembar({
    judul: 'Bagaimana pengalaman mencoba aplikasi?',
    isi: '<p class="hint" style="margin:-4px 0 12px;line-height:1.5">Opsional — masukan Anda membantu kami menyiapkan kelas hari Senin agar berjalan lancar. Boleh pilih lebih dari satu.</p>' +
      '<form id="f-kendala"><div class="daftar-cek">' + PILIHAN_KENDALA.map(function (p, i) {
        var on = terpilih.indexOf(p) >= 0;
        return '<label class="cek-baris"><input type="checkbox" name="pilihan" value="' + h(p) + '"' + (on ? ' checked' : '') + '><span>' + h(p) + '</span></label>';
      }).join('') + '</div>' +
      '<div class="field" style="margin-top:12px"><label>Ceritakan kendala atau masukan (opsional)</label>' +
      '<textarea class="input" name="isian" maxlength="500" rows="3" placeholder="mis. audio agak lama dimuat, atau alhamdulillah lancar semua">' + h(lama.isian || '') + '</textarea>' +
      '<span class="hint"><span id="kn-hitung">' + String(lama.isian || '').length + '</span>/500 karakter</span></div></form>',
    kaki: '<button class="btn btn-garis" data-lewati>Lewati</button><button class="btn btn-utama" data-ok>' + ik('centang') + 'Kirim</button>',
    pasang: function (l) {
      var ta = l.$('textarea[name=isian]'), ct = l.$('#kn-hitung');
      ta.oninput = function () { ct.textContent = ta.value.length; };
      l.$('[data-lewati]').onclick = function () { l.tutup(true); if (setelah) setelah(); };
      l.$('[data-ok]').onclick = function () {
        var pil = l.$$('input[name=pilihan]:checked').map(function (c) { return c.value; });
        var isi = ta.value.trim().slice(0, 500);
        if (!pil.length && !isi) return toast('Pilih salah satu atau ketuk Lewati.', 'galat');
        proses(this, function () {
          return call('kendalaKirim', { pid: S.pid, angkatanId: akId, pilihan: pil, isian: isi, perangkat: perangkatRingkas() });
        }).then(function (r) {
          if (S.beranda && S.beranda.pemanasan) S.beranda.pemanasan.kendala = r;
          hapusLokal();
          l.tutup(true);
          toast('Jazakumullahu khairan atas masukannya', 'sukses');
          if (setelah) setelah();
        }, function () {});
      };
    }
  });
}

/* ================= Admin: jadwal, kartu, dan laporan Pemanasan ================= */
function kartuPemanasanAdmin(a, d) {
  return '<div class="kartu kartu-pm-adm"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">' +
    '<div><b style="font-size:15px">Bab 0 · Pemanasan</b><div class="hint">' + (d.adaPemanasan ? 'Buka ' + h(a.pemanasanBukaLabel) + ' · tutup ' + h(a.pemanasanTutupLabel) : 'Unit Pemanasan belum dibuat (buat di menu Kelas & Materi → Unit baru).') + '</div></div>' +
    '<span class="chip ' + (d.adaPemanasan ? 'merek' : '') + '">' + (d.adaPemanasan ? 'Siap' : 'Belum ada unit') + '</span></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
    '<button class="btn btn-utama btn-kecil" id="b-lap-pm">' + ik('grafik', 'mini') + 'Laporan Pemanasan</button>' +
    '<button class="btn btn-garis btn-kecil" id="b-jdw-pm">' + ik('jam', 'mini') + 'Atur jadwal</button></div></div>';
}

function lembarJadwalPemanasan(a, segar) {
  lembar({
    judul: 'Jadwal Pemanasan · ' + a.nama,
    isi: '<p class="hint" style="margin:-4px 0 12px">Waktu memakai zona WIB. Bawaan: Sabtu 08.00 WIB s.d. Ahad 23.59 WIB sebelum hari Senin kelas dimulai.</p><form>' +
      fld('Waktu buka (WIB)', 'buka', a.pemanasanBuka || '', { tipe: 'datetime-local', wajib: 1 }) +
      fld('Waktu tutup (WIB)', 'tutup', a.pemanasanTutup || '', { tipe: 'datetime-local', wajib: 1 }) + '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>Simpan</button>',
    pasang: function (l) {
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('form'));
        proses(this, function () { return call('adminPemanasanJadwal', { id: a.id, buka: x.buka, tutup: x.tutup }); }).then(function () {
          l.tutup(true); delete S.cache; hapusLokal(); toast('Jadwal pemanasan tersimpan', 'sukses');
          if (segar) segar();
        }, function () {});
      };
    }
  });
}

function unduhCsvBaris(namaFile, kepala, rows) {
  var sel = function (v) { v = v === undefined || v === null ? '' : String(v); return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var csv = '\uFEFF' + [kepala.map(sel).join(';')].concat(rows.map(function (r) { return r.map(sel).join(';'); })).join('\n');
  unduhTeks(namaFile, csv, 'text/csv;charset=utf-8');
}

function lembarEmailBelumLogin(a, list) {
  var subj = a.kelas + ' ' + a.nama + ': coba login & Bab 0 Pemanasan';
  var isi = 'Assalamu\'alaikum warahmatullah.\n\nAnda terdaftar di ' + a.kelas + ' KHOBAR (' + a.nama + '). Sebelum kelas dimulai ' + (a.mulaiLabel || '') + ', silakan coba masuk ke aplikasi dan ikuti Bab 0 · Pemanasan (' + (a.pemanasanBukaLabel || '') + ' s.d. ' + (a.pemanasanTutupLabel || '') + ').\n\nPemanasan tidak dinilai, hanya untuk memastikan login, audio, ringkasan, dan kuis berjalan lancar di HP Anda.\n\nBuka aplikasi: ' + urlApp() + '\n\nJazakumullahu khairan.\nAdmin KHOBAR';
  var ada = list.filter(function (p) { return p.email; });
  var bcc = ada.map(function (p) { return String(p.email).trim(); }).join(',');
  var mail = 'mailto:?bcc=' + encodeURIComponent(bcc) + '&subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(isi);
  lembar({
    judul: 'Email ke yang belum login',
    isi: '<p class="hint" style="margin-bottom:12px"><b>' + list.length + ' peserta</b> belum pernah login · <b>' + ada.length + '</b> punya alamat email. Semua alamat dimasukkan ke <b>BCC</b> agar peserta tidak saling melihat.</p>' +
      (ada.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (mail.length < 1900 ? '<a class="btn btn-utama btn-kecil" href="' + h(mail) + '">' + ik('surat', 'mini') + 'Buka aplikasi email</a>' : '') +
        '<button class="btn btn-garis btn-kecil" id="pm-salin-bcc">' + ik('salin', 'mini') + 'Salin email (BCC)</button>' +
        '<button class="btn btn-garis btn-kecil" id="pm-salin-isi">' + ik('salin', 'mini') + 'Salin isi email</button></div>' : '<p class="hint">Belum ada alamat email pada daftar ini.</p>'),
    kaki: '<button class="btn btn-utama" data-batal>Selesai</button>',
    pasang: function (l) {
      if (l.$('#pm-salin-bcc')) l.$('#pm-salin-bcc').onclick = function () { salin(ada.map(function (p) { return String(p.email).trim(); }).join(', ')); };
      if (l.$('#pm-salin-isi')) l.$('#pm-salin-isi').onclick = function () { salin(isi); };
    }
  });
}

function eksporVcfBelumLogin(a, list) {
  var aktif = list.filter(function (p) { return !p.waTidakAktif && wa62(p.wa).length >= 10; });
  if (!aktif.length) return toast('Tidak ada nomor aktif untuk diunduh.', 'galat');
  var vcard = function (p) {
    var nm = awalanKontak(a, p.jk) + ' ' + String(p.nama || '').trim();
    return 'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:' + nm + '\r\nN:;' + nm + ';;;\r\nTEL;TYPE=CELL:+' + wa62(p.wa) + '\r\nEND:VCARD\r\n';
  };
  unduhTeks('Belum login ' + a.kelas + ' ' + a.nama + '.vcf', aktif.map(vcard).join(''), 'text/vcard');
  toast(aktif.length + ' kontak diunduh (.vcf)', 'sukses');
}

function lembarPemanasanAdmin(a, dash, segar) {
  var tab = 'tahap';
  call('adminPemanasan', { id: a.id }).then(function (r) {
    lembar({
      judul: 'Pemanasan · ' + a.nama,
      lebar: true,
      tanpaFokus: true,
      isi: '<div id="pm-adm-isi"></div>',
      kaki: '<button class="btn btn-garis" id="pm-segar">' + ik('ulang', 'mini') + 'Perbarui</button><button class="btn btn-utama" data-batal>Tutup</button>',
      pasang: function (l) {
        var gambar = function () {
          var box = l.$('#pm-adm-isi');
          var tabs = [
            ['tahap', 'Tahapan'],
            ['belum', 'Belum login (' + r.belumLogin.length + ')'],
            ['galat', 'Galat (' + r.galat.length + ')'],
            ['kendala', 'Kendala (' + r.kendala.length + ')']
          ];
          var isi = '';
          if (tab === 'tahap') {
            isi = '<div class="hint" style="margin-bottom:10px">Jadwal: <b>' + h(r.jadwal.bukaLabel) + '</b> s.d. <b>' + h(r.jadwal.tutupLabel) + '</b> · ' + (r.jadwal.status === 'buka' ? 'sedang dibuka' : r.jadwal.status === 'belum' ? 'belum dibuka' : 'sudah ditutup') + '</div>' +
              '<div class="pm-funnel">' + r.tahapan.map(function (t) {
                return '<div class="pm-f-row"><div class="pm-f-head"><span>' + h(t.label) + '</span><b>' + t.n + ' <small>(' + t.pct + '%)</small></b></div>' +
                  '<div class="adm-bar-kuota"><i style="width:' + t.pct + '%"></i></div></div>';
              }).join('') + '</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
              '<button class="btn btn-garis btn-kecil" id="pm-csv-log">' + ik('unduh', 'mini') + 'Ekspor CSV Log (' + r.logRows.length + ')</button>' +
              '<button class="btn btn-garis btn-kecil" id="pm-csv-knd">' + ik('unduh', 'mini') + 'Ekspor CSV Kendala (' + r.kendala.length + ')</button></div>';
          } else if (tab === 'belum') {
            isi = (r.belumLogin.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
              '<button class="btn btn-utama btn-kecil" id="pm-email-blm">' + ik('surat', 'mini') + 'Email BCC</button>' +
              '<button class="btn btn-garis btn-kecil" id="pm-vcf-blm">' + ik('unduh', 'mini') + 'Ekspor .vcf</button></div>' +
              '<div class="daftar">' + r.belumLogin.map(function (p) {
                var teksWa = 'Assalamu\'alaikum ' + p.nama + ', silakan coba masuk ke aplikasi KHOBAR (' + urlApp() + ') untuk mengikuti Bab 0 · Pemanasan sebelum kelas dimulai ' + (a.mulaiLabel || '') + '.';
                return '<div class="baris" style="cursor:default"><span class="avatar ' + (p.jk === 'P' ? '' : 'm') + '">' + h(inisial(p.nama)) + '</span>' +
                  '<span class="isi"><b>' + h(p.nama) + '</b><span>' + (p.jk === 'P' ? 'Akhawat' : 'Ikhwan') + (p.kota ? ' · ' + h(p.kota) : '') + ' · ' + h(fWa(p.wa)) + '</span></span>' +
                  '<a class="btn btn-wa btn-kecil" href="' + h(waLink(p.wa, teksWa)) + '" target="_blank" rel="noopener">' + ik('pesan', 'mini') + 'WA</a></div>';
              }).join('') + '</div>' : kosongHtml('centang', 'Semua sudah login', 'Seluruh peserta aktif di angkatan ini sudah pernah masuk ke aplikasi.'));
          } else if (tab === 'galat') {
            isi = r.galat.length ? '<div class="gulir-x"><table class="tabel-mini"><thead><tr><th>Galat</th><th>Kejadian</th><th>Akun</th><th>Perangkat terbanyak</th></tr></thead><tbody>' +
              r.galat.map(function (g) {
                return '<tr><td style="white-space:normal;min-width:150px"><b>' + h(g.langkah) + '</b><br><span class="hint">' + h(g.pesan) + '</span></td><td>' + g.kejadian + '</td><td>' + g.akun + '</td><td>' + h(g.perangkat) + '</td></tr>';
              }).join('') + '</tbody></table></div>' : kosongHtml('centang', 'Belum ada galat tercatat', 'Belum ada kegagalan yang terekam di log.');
          } else {
            isi = r.kendala.length ? '<div class="daftar">' + r.kendala.map(function (k) {
              var chips = k.pilihan ? k.pilihan.split(',').map(function (c) { return '<span class="chip">' + h(c.trim()) + '</span>'; }).join('') : '';
              return '<div class="kartu" style="box-shadow:none;border:1px solid var(--garis);padding:12px"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + h(k.nama) + '</b><span class="hint">' + fTglJam(k.waktu) + '</span></div>' +
                (chips ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">' + chips + '</div>' : '') +
                (k.isian ? '<p style="margin:6px 0 0;font-size:13.5px;line-height:1.5">' + h(k.isian) + '</p>' : '') +
                (k.perangkat ? '<div class="hint" style="margin-top:6px">' + h(k.perangkat) + '</div>' : '') + '</div>';
            }).join('') + '</div>' : kosongHtml('catatan', 'Belum ada isian kendala', 'Isian lembar kendala peserta akan tampil di sini.');
          }
          box.innerHTML = '<div class="adm-tab" role="tablist">' + tabs.map(function (t) {
            return '<button type="button" role="tab" data-pm-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + h(t[1]) + '</button>';
          }).join('') + '</div>' + isi;

          l.$$('[data-pm-tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.pmTab; gambar(); }; });
          if (l.$('#pm-csv-log')) l.$('#pm-csv-log').onclick = function () {
            unduhCsvBaris('Log ' + a.kelas + ' ' + a.nama + '.csv', ['waktu', 'id_akun', 'angkatan', 'unit', 'langkah', 'status', 'pesan', 'perangkat', 'versi_tampilan'], r.logRows);
            toast('CSV Log diunduh', 'sukses');
          };
          if (l.$('#pm-csv-knd')) l.$('#pm-csv-knd').onclick = function () {
            unduhCsvBaris('Kendala ' + a.kelas + ' ' + a.nama + '.csv', ['waktu', 'id_akun', 'nama', 'pilihan', 'isian', 'perangkat'],
              r.kendala.map(function (k) { return [fTglJam(k.waktu), k.idAkun, k.nama, k.pilihan, k.isian, k.perangkat]; }));
            toast('CSV Kendala diunduh', 'sukses');
          };
          if (l.$('#pm-email-blm')) l.$('#pm-email-blm').onclick = function () { lembarEmailBelumLogin(a, r.belumLogin); };
          if (l.$('#pm-vcf-blm')) l.$('#pm-vcf-blm').onclick = function () { eksporVcfBelumLogin(a, r.belumLogin); };
        };
        gambar();
        l.$('#pm-segar').onclick = function () {
          proses(this, function () { return call('adminPemanasan', { id: a.id }); }).then(function (r2) { r = r2; gambar(); toast('Data diperbarui', 'sukses'); }, function () {});
        };
      }
    });
  }, function (e) { toast(e.message, 'galat'); });
}
