
/* ================= kuis latihan (layar permainan dari KHOBAR) & peringkat ================= */
function htmlGambarSoal() { return ''; }
function lembarKuis(u) {
  var id = S.pid + '|' + u.id, tutupMuat = lembarMemuat('Membuka kuis latihan…');
  call('kuisInfo', { id: id }).then(function (x) {
    tutupMuat();
    lembar({ judul: x.judul, tanpaFokus: true, isi: '<div style="display:flex;gap:12px;align-items:center"><span class="kz-ikon">' + ik('kilat') + '</span><div><b>Kuis latihan</b><div class="hint">' + x.jumlahSoal + ' soal · ' + labelWaktuSoal(x.waktuSoal) + '</div></div></div>' +
      '<p class="hint" style="margin:12px 0">Opsional dan tidak memengaruhi nilai. Jawab benar dan cepat untuk skor tertinggi (600–1000 poin per soal). Boleh diulang sesering mungkin.</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' + (x.rekor !== null ? '<span class="chip aksen">' + ik('piala', 'mini') + 'Rekor ' + angkaRibu(x.rekor) + '</span><span class="chip">Peringkat ' + x.peringkat + ' dari ' + x.pemain + '</span><span class="chip">' + x.percobaan + '× main</span>' :
        '<span class="hint">' + (x.pemain ? x.pemain + ' teman sudah mencoba' : 'Jadilah yang pertama mencoba') + '</span>') + '</div>',
      kaki: (x.pemain ? '<button class="btn btn-garis" data-papan>' + ik('piala') + 'Papan peringkat</button>' : '') + '<button class="btn btn-aksen" data-main>' + ik('kilat') + (x.percobaan ? 'Main lagi' : 'Main') + '</button>',
      pasang: function (l) {
        if (l.$('[data-papan]')) l.$('[data-papan]').onclick = function () { lihatPapan(id); };
        l.$('[data-main]').onclick = function () { l.tutup(true); mainKuis(id, function () { hapusLokal(); render(); }); };
      } });
  }, function (e) { tutupMuat(); toast(e.message, 'galat'); });
}
/* papan peringkat kuis: tampilkan "memuat" lebih dulu (versi dasar tanpa tanda) */
lihatPapan = function (id) {
  var tutupMuat = lembarMemuat('Memuat papan peringkat…');
  call('kuisPapan', { id: id }).then(function (r) {
    tutupMuat();
    lembar({ judul: 'Papan peringkat', tanpaFokus: true, isi: '<p class="hint" style="margin:-6px 0 10px">' + h(r.judul) + ' · skor terbaik tiap peserta; bila sama, yang lebih dulu mencapainya di atas.</p>' + htmlPapan(r.papan), kaki: '<button class="btn btn-utama" data-batal>Tutup</button>' });
  }, function (e) { tutupMuat(); toast(e.message, 'galat'); });
};
function htmlPeringkat(r, admin) {
  simpanDefLencana(r.lencanaDef);
  if (!r.daftar.length) return kosongHtml('piala', r.mulai ? 'Belum ada peserta' : 'Peringkat belum dibuka', r.mulai ? '' : 'Peringkat tampil mulai ' + r.mulaiLabel + ', saat tes harian pertama dibuka.');
  var adaJk = r.daftar.some(function (p) { return p.jk; });
  var daftar = function (jk) {
    var list = r.daftar.filter(function (p) { return !jk || p.jk === jk; });
    if (!list.length) return '<div class="kartu hint" style="text-align:center">Belum ada peserta.</div>';
    var noSblm = 0, pSblm = null;
    return '<div class="kartu rk-daftar">' + list.map(function (p, i) {
      var no = !jk ? p.peringkat : (pSblm !== null && p.peringkat === pSblm ? noSblm : i + 1);
      noSblm = no; pSblm = p.peringkat;
      return '<div class="rk-baris' + (p.saya ? ' saya' : '') + '"' + (admin ? ' data-p="' + p.pid + '" style="cursor:pointer"' : '') + '>' +
        '<span class="rk-no' + (no <= 3 ? ' rk-' + no : '') + '">' + no + '</span>' +
        '<span class="rk-isi"><b>' + h(p.nama) + (p.saya ? ' <span class="rk-anda">Anda</span>' : '') + (p.lulus || p.status === 'lulus' ? ' <span class="chip hijau" style="vertical-align:1px">Lulus</span>' : '') + '</b>' + htmlLencanaMini(p.lencana) +
        '<small>' + (p.kota ? h(p.kota) + ' · ' : '') + p.tesSelesai + '/' + p.totalTes + ' tes · ' + p.percobaan + ' percobaan · ' + fDurasi2(p.durasi) + '</small></span>' +
        '<b class="rk-nilai">' + fNilai(p.nilai) + '</b></div>';
    }).join('') + '</div>';
  };
  return (adaJk ? '<div class="rk-seg" role="tablist"><button class="on" data-rkjk="">Semua</button><button data-rkjk="L">Ikhwan</button><button data-rkjk="P">Akhawat</button></div>' : '') +
    '<div class="rk-panel" data-rkpanel="">' + daftar('') + '</div>' +
    (adaJk ? '<div class="rk-panel" data-rkpanel="L" hidden>' + daftar('L') + '</div><div class="rk-panel" data-rkpanel="P" hidden>' + daftar('P') + '</div>' : '') + '<p class="hint" style="margin:10px 2px;line-height:1.6">Nilai sementara = nilai akhir yang dihitung dari tes yang sudah dibuka sejauh ini (tes yang terlewat dihitung 0), dan saat kelas selesai sama dengan nilai akhir. Urutan: nilai sementara tertinggi. Bila sama, yang lebih sedikit memakai kesempatan mengerjakan di atas. Bila masih sama, yang total waktu pengerjaannya lebih singkat. ' +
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

document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-rkjk]'); if (!b) return;
  var akar = b.closest('.lembar-isi') || b.closest('#konten') || document;
  $$('[data-rkjk]', akar).forEach(function (x) { x.classList.toggle('on', x === b); });
  $$('[data-rkpanel]', akar).forEach(function (x) { x.hidden = x.dataset.rkpanel !== b.dataset.rkjk; });
});
(function () {
  var st = document.createElement('style');
  st.textContent = '.rk-seg{display:flex;background:#EDF0F4;border-radius:12px;padding:3px;margin:0 0 12px}.rk-seg button{flex:1;border:0;background:none;font:inherit;font-size:13px;padding:8px 0;border-radius:9px;color:var(--muted);font-weight:500;cursor:pointer}' +
    '.rk-seg button.on{background:#fff;color:var(--ink);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.06)}' +
    '.rk-daftar{padding:0;overflow:hidden}.rk-baris{display:flex;align-items:center;gap:12px;padding:11px 14px}.rk-baris+.rk-baris{border-top:1px solid #EEF1F5}' +
    '.rk-baris.saya{background:var(--merek-muda)}.rk-no{width:28px;text-align:center;font-weight:700;font-size:14px;color:var(--muted);flex:none;font-variant-numeric:tabular-nums}' +
    '.rk-no.rk-1{color:#B8902F}.rk-no.rk-2{color:#8A949E}.rk-no.rk-3{color:#B07445}' +
    '.rk-isi{flex:1;min-width:0;display:flex;flex-direction:column}.rk-isi b{font-size:14px;font-weight:600;line-height:1.35}.rk-isi small{font-size:11.5px;color:var(--muted);line-height:1.4}' +
    '.rk-anda{font-size:10.5px;font-weight:600;background:var(--merek);color:#fff;border-radius:99px;padding:1px 7px;vertical-align:1px}.rk-nilai{font-size:15px;font-weight:600;flex:none;font-variant-numeric:tabular-nums}';
  document.head.appendChild(st);
})();
