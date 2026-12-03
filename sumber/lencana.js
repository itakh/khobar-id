
/* ================= lencana pencapaian (gaya medali, pilihan Ustadz: A) ================= */
/* Semua peserta bisa meraihnya; terlihat di Peringkat agar saling menyemangati.
   Yang tampil hanya ikon berwarna; nama Arab, nama Latin, dan cara meraih muncul saat diketuk. */
var LENCANA_DEF = [];
var LENCANA_GAYA = {
  mubakkir: { w: '#C8962E', ik: '<path d="M3 18h18"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v3M5.2 9.2l2 2M18.8 9.2l-2 2M2 14h2M20 14h2"/>' },
  istiqamah: { w: '#B4573A', ik: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.4-4.6.3 1.6 1.1 2.6 2.1 3.1C11 9.3 11.2 5.8 12 3z"/>' },
  tamam: { w: '#1C7C8C', ik: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="m9 15 2 2 4-4"/>' },
  kamil: { w: '#8A4F7D', ik: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>' },
  khatam: { w: '#2F5487', ik: '<path d="M3 6.5C5.5 5 8.5 5 12 7c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 7v12.5"/>' },
  najih: { w: '#0B5A4E', ik: '<path d="m12 4 10 5-10 5L2 9z"/><path d="M6 11v4.5c3.5 2.5 8.5 2.5 12 0V11"/><path d="M22 9v6"/>' }
};
function simpanDefLencana(def) { if (def && def.length) LENCANA_DEF = def; }
function defLencana(id) { return LENCANA_DEF.filter(function (x) { return x.id === id; })[0] || { id: id, ar: '', nama: id, arti: '', syarat: '' }; }
function medali(id, ukuran, raih) {
  var g = LENCANA_GAYA[id] || { w: '#0B5A4E', ik: '' };
  return '<span class="medali' + (raih ? '' : ' belum') + '" style="width:' + ukuran + 'px;height:' + ukuran + 'px' + (raih ? ';background:' + g.w : '') + '">' +
    '<svg viewBox="0 0 24 24" width="' + Math.round(ukuran * 0.48) + '" height="' + Math.round(ukuran * 0.48) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + g.ik + '</svg></span>';
}
function htmlLencanaMini(daftar) {
  if (!daftar || !daftar.length) return '';
  return '<span class="lencana-mini">' + daftar.map(function (t) {
    var b = String(t).split(':');
    return '<button type="button" data-lencana="' + h(b[0]) + '" data-kali="' + (b[1] || '') + '" aria-label="Lencana">' + medali(b[0], 24, true) + (b[1] ? '<small>' + b[1] + '</small>' : '') + '</button>';
  }).join('') + '</span>';
}
function lembarInfoLencana(id, info) {
  var d = defLencana(id), g = LENCANA_GAYA[id] || { w: '#0B5A4E' }, raih = !info || info.raih !== false;
  var status = !info ? '' : info.orang ? (info.kali > 1 ? 'Diraih ' + info.kali + ' kali' : '') : info.raih ? '✓ Sudah Anda raih' + (info.kali > 1 ? ' ×' + info.kali : '') : info.target > 1 ? 'Progres Anda: ' + Math.min(info.n, info.target) + ' dari ' + info.target : 'Belum diraih';
  lembar({ judul: 'Lencana', isi: '<div style="text-align:center;padding:4px 0">' + medali(id, 84, raih) +
    '<div class="lar" dir="rtl" style="font-size:30px;line-height:1.4;margin-top:10px">' + h(d.ar) + '</div><b style="display:block;font-size:18px">' + h(d.nama) + '</b><div class="hint">' + h(d.arti) + '</div></div>' +
    '<div class="info" style="margin-top:14px">' + ik('infoi') + '<span><b>Cara meraih:</b> ' + h(d.syarat) + '.</span></div>' +
    (status ? '<p style="text-align:center;font-weight:700;margin-top:12px;color:' + (info.raih ? g.w : 'var(--muted)') + '">' + h(status) + '</p>' : '') +
    '<p class="hint" style="margin-top:10px;text-align:center">Lencana bisa diraih semua peserta dan tidak saling menggeser.</p>',
    kaki: '<button class="btn btn-utama" data-batal>Tutup</button>' });
}
function pasangLencana(el, milik) {
  $$('[data-lencana]', el).forEach(function (b) {
    b.onclick = function (e) {
      e.stopPropagation();
      var info = milik ? milik.filter(function (x) { return x.id === b.dataset.lencana; })[0] : null;
      lembarInfoLencana(b.dataset.lencana, info || (b.dataset.kali !== undefined ? { raih: true, kali: +b.dataset.kali || 1, orang: true } : null));
    };
  });
}
function kartuLencana(d) {
  if (!d.lencana || !d.lencana.length) return '';
  simpanDefLencana(d.lencanaDef);
  var raih = d.lencana.filter(function (x) { return x.raih; }).length;
  return '<div class="kartu" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:15px">Pencapaian</b><span class="hint">' + raih + ' dari ' + d.lencana.length + ' lencana</span></div>' +
    '<div class="grid-lencana">' + d.lencana.map(function (x) {
      var g = LENCANA_GAYA[x.id] || { w: '#0B5A4E' }, ket = x.raih ? (x.kali > 1 ? '×' + x.kali : '') : (x.target > 1 ? Math.min(x.n, x.target) + '/' + x.target : '');
      return '<button type="button" class="lencana" data-lencana="' + x.id + '">' + medali(x.id, 52, x.raih) + '<small>' + (ket || '&nbsp;') + '</small>' +
        (!x.raih && x.target > 1 ? '<i class="bar"><i style="width:' + Math.min(100, x.n / x.target * 100) + '%;background:' + g.w + '"></i></i>' : '') + '</button>';
    }).join('') + '</div><p class="hint" style="text-align:center;margin-top:8px">Ketuk lencana untuk melihat nama dan cara meraihnya.</p></div>';
}
