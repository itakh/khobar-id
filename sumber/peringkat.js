
/* ================= kuis latihan (layar permainan dari KHOBAR) & peringkat ================= */
function htmlGambarSoal() { return ''; }
function lembarKuis(u) {
  var id = S.pid + '|' + u.id;
  call('kuisInfo', { id: id }).then(function (x) {
    lembar({ judul: x.judul, tanpaFokus: true, isi: '<div style="display:flex;gap:12px;align-items:center"><span class="kz-ikon">' + ik('kilat') + '</span><div><b>Kuis latihan</b><div class="hint">' + x.jumlahSoal + ' soal · ' + labelWaktuSoal(x.waktuSoal) + '</div></div></div>' +
      '<p class="hint" style="margin:12px 0">Opsional dan tidak memengaruhi nilai. Jawab benar dan cepat untuk skor tertinggi (600–1000 poin per soal). Boleh diulang sesering mungkin.</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' + (x.rekor !== null ? '<span class="chip aksen">' + ik('piala', 'mini') + 'Rekor ' + angkaRibu(x.rekor) + '</span><span class="chip">Peringkat ' + x.peringkat + ' dari ' + x.pemain + '</span><span class="chip">' + x.percobaan + '× main</span>' :
        '<span class="hint">' + (x.pemain ? x.pemain + ' teman sudah mencoba' : 'Jadilah yang pertama mencoba') + '</span>') + '</div>',
      kaki: (x.pemain ? '<button class="btn btn-garis" data-papan>' + ik('piala') + 'Papan peringkat</button>' : '') + '<button class="btn btn-aksen" data-main>' + ik('kilat') + (x.percobaan ? 'Main lagi' : 'Main') + '</button>',
      pasang: function (l) {
        if (l.$('[data-papan]')) l.$('[data-papan]').onclick = function () { lihatPapan(id); };
        l.$('[data-main]').onclick = function () { l.tutup(true); mainKuis(id, function () { hapusLokal(); render(); }); };
      } });
  }, function (e) { toast(e.message, 'galat'); });
}
function htmlPeringkat(r, admin) {
  simpanDefLencana(r.lencanaDef);
  if (!r.daftar.length) return kosongHtml('piala', r.mulai ? 'Belum ada peserta' : 'Peringkat belum dibuka', r.mulai ? '' : 'Peringkat tampil mulai ' + r.mulaiLabel + ', saat tes harian pertama dibuka.');
  return '<div class="daftar">' + r.daftar.map(function (p) {
    return '<div class="baris' + (p.saya ? ' saya' : '') + '"' + (admin ? ' data-p="' + p.pid + '" style="cursor:pointer;box-shadow:none;border:1.5px solid var(--garis)"' : ' style="box-shadow:none;border:1.5px solid ' + (p.saya ? 'var(--aksen);background:var(--aksen-muda)' : 'var(--garis)') + '"') + '>' +
      '<span class="peringkat ' + (p.peringkat <= 3 ? 'p' + p.peringkat : '') + '">' + p.peringkat + '</span><span class="isi"><b>' + h(p.nama) + (p.saya ? ' (Anda)' : '') + (p.lulus || p.status === 'lulus' ? ' <span class="chip hijau" style="vertical-align:1px">Lulus</span>' : '') + '</b>' + htmlLencanaMini(p.lencana) +
      '<span>' + p.tesSelesai + '/' + p.totalTes + ' tes · ' + p.percobaan + '× mengerjakan · ' + fDurasi2(p.durasi) + '</span></span><b class="persen">' + fNilai(p.nilai) + '</b></div>';
  }).join('') + '</div><p class="hint" style="margin:10px 2px;line-height:1.6">Nilai sementara = nilai akhir yang dihitung dari tes yang sudah dibuka sejauh ini (tes yang terlewat dihitung 0), dan saat kelas selesai sama dengan nilai akhir. Urutan: nilai sementara tertinggi. Bila sama, yang lebih sedikit memakai kesempatan mengerjakan di atas. Bila masih sama, yang total waktu pengerjaannya lebih singkat. ' +
    (r.final ? '<b>Peringkat ini final</b> karena angkatan sudah ditutup.' : 'Peringkat diperbarui setiap ada tes yang dikirim, dan menjadi final saat angkatan ditutup (' + h(r.tutupLabel) + ').') + '</p>';
}
VIEW.peringkat = function (el) {
  if (!S.boot.pendaftaran.length) { el.innerHTML = kosongHtml('piala', 'Belum ikut kelas', 'Peringkat tampil setelah Anda terdaftar di angkatan.'); return; }
  pilihPendaftaran(el, function (d) {
    var box = document.createElement('div');
    el.innerHTML = pemilihKelas(); el.appendChild(box);
    pasangPemilihKelas(el, function () { VIEW.peringkat(el); });
    if (!d.angkatan) { box.innerHTML = kosongHtml('piala', 'Menunggu angkatan', 'Peringkat tampil setelah Anda masuk angkatan.'); return; }
    muatSegar(box, 'peringkat', { pid: d.id }, function (r) {
      var saya = r.daftar.filter(function (x) { return x.saya; })[0];
      box.innerHTML = '<div class="kartu" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b style="font-size:15px">' + h(d.kelas.nama) + ' · ' + h(r.angkatan) + '</b><div class="hint">' + r.daftar.length + ' peserta</div></div>' +
        '<span class="chip ' + (r.final ? 'hijau' : 'aksen') + '">' + (r.final ? 'Final' : 'Sementara') + '</span></div>' +
        (saya ? '<div style="display:flex;gap:14px;align-items:center;margin-top:12px"><span class="peringkat ' + (saya.peringkat <= 3 ? 'p' + saya.peringkat : '') + '" style="width:48px;height:48px;font-size:18px">' + saya.peringkat + '</span><div><b>Peringkat Anda</b><div class="hint">Nilai sementara ' + fNilai(saya.nilai) + ' · ' + saya.tesSelesai + '/' + saya.totalTes + ' tes</div></div></div>' : '') + '</div>' +
        htmlPeringkat(r, false);
      pasangLencana(box);
    });
  });
};
function lembarPeringkatAdmin(a, dash, segarkan) {
  call('adminPeringkat', { id: a.id }).then(function (r) {
    lembar({ judul: 'Peringkat ' + a.nama, lebar: true, tanpaFokus: true, isi: '<div style="margin-bottom:10px"><span class="chip ' + (r.final ? 'hijau' : 'aksen') + '">' + (r.final ? 'Final' : 'Sementara') + '</span></div>' + htmlPeringkat(r, true),
      kaki: '<button class="btn btn-garis" data-csv>' + ik('unduh') + 'Unduh</button><button class="btn btn-utama" data-batal>Tutup</button>',
      pasang: function (l) {
        l.$$('[data-p]').forEach(function (b) { b.onclick = function () { l.tutup(true); lembarPeserta(b.dataset.p, dash, segarkan); }; });
        l.$('[data-csv]').onclick = function () {
          var csv = '﻿' + ['Peringkat;Nama;Kota;Nilai akhir;Tes selesai;Jumlah mengerjakan;Total durasi (detik);Status'].concat(r.daftar.map(function (p) { return [p.peringkat, p.nama, p.kota, String(p.nilai).replace('.', ','), p.tesSelesai + '/' + p.totalTes, p.percobaan, p.durasi, (LABEL_STATUS[p.status] || [p.status])[0]].map(function (v) { v = String(v === undefined ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); })).join('\n');
          var x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); x.download = 'Peringkat ' + a.kelas + ' ' + a.nama + '.csv'; document.body.appendChild(x); x.click(); x.remove();
        };
      } });
  }, function (e) { toast(e.message, 'galat'); });
}
