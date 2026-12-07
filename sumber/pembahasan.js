
/* ================= kunci jawaban & pembahasan tes (peserta) =================
   Terbuka bila kesempatan habis, pernah bernilai 100, atau Pemanasan (dicek di server: tesPembahasan). */
function lembarPembahasan(pid, u) {
  lembar({ judul: 'Pembahasan', lebar: true, isi: '<div class="memuat" style="min-height:30vh"><div><div class="spin"></div>Memuat pembahasan…</div></div>',
    kaki: '<button class="btn btn-utama btn-blok" data-batal>Tutup</button>',
    pasang: function (l) {
      call('tesPembahasan', { pid: pid, unitId: u.id }).then(function (d) {
        var benar = d.soal.filter(function (s) { return s.skor !== null && s.skor >= 1; }).length, dinilai = d.soal.filter(function (s) { return s.skor !== null; }).length;
        var teks = function (t) { return String(t || '').split('\n').map(function (x) { return teksKaya(x); }).join('<br>'); };
        l.$('.lembar-kepala h3').textContent = 'Pembahasan · ' + d.nama;
        l.$('.lembar-isi').innerHTML =
          '<div class="pb-ringkas"><div><small>Pengerjaan ke-' + d.ke + '</small><b>' + fNilai(d.nilai) + '</b></div><div><small>Benar</small><b>' + benar + '<span>/' + dinilai + '</span></b></div>' +
            (d.terbaik !== null && d.terbaik !== undefined ? '<div><small>Nilai tertinggi</small><b>' + fNilai(d.terbaik) + '</b></div>' : '') + '</div>' +
          '<p class="hint" style="margin:10px 2px 14px">Yang ditampilkan adalah jawaban pada pengerjaan terakhir. Pakai untuk muraja\'ah, lalu ulangi bila masih ada kesempatan.</p>' +
          d.soal.map(function (s, i) {
            var st = s.skor === null ? 'pb-netral' : s.skor >= 1 ? 'pb-benar' : s.skor > 0 ? 'pb-sebagian' : 'pb-salah';
            var label = s.skor === null ? 'Tidak dinilai otomatis' : s.skor >= 1 ? 'Benar' : s.skor > 0 ? 'Sebagian benar' : (s.jawaban ? 'Salah' : 'Tidak dijawab');
            return '<div class="kartu pb-soal ' + st + '"><div class="pb-kepala"><span class="pb-no">' + (i + 1) + '</span><span class="pb-status">' + label + '</span></div>' +
              '<div class="pb-teks teks-soal">' + teks(s.teks) + '</div>' +
              '<div class="pb-baris"><small>Jawaban Anda</small><div>' + (s.jawaban ? teks(s.jawaban) : '<i class="hint">tidak dijawab</i>') + '</div></div>' +
              (s.kunci && !(s.skor >= 1) ? '<div class="pb-baris pb-kunci"><small>Kunci jawaban</small><div>' + teks(s.kunci) + '</div></div>' : '') +
              (s.pembahasan ? '<div class="pb-baris pb-bahas"><small>Pembahasan</small><div>' + teks(s.pembahasan) + '</div></div>' : '') + '</div>';
          }).join('');
      }, function (e) { l.$('.lembar-isi').innerHTML = '<div class="info">' + ik('awas') + '<span>' + h(e.message) + '</span></div>'; });
    } });
}
(function () {
  var st = document.createElement('style');
  st.textContent = '.pb-ringkas{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));background:#fff;border:1px solid var(--garis);border-radius:14px;overflow:hidden}' +
    '.pb-ringkas>div{padding:12px 14px;display:flex;flex-direction:column}.pb-ringkas>div+div{border-left:1px solid #EEF1F5}.pb-ringkas small{font-size:12px;color:var(--muted)}' +
    '.pb-ringkas b{font-size:22px;font-weight:600}.pb-ringkas b span{font-size:14px;color:var(--muted);font-weight:500}' +
    '.pb-soal{margin-bottom:10px;box-shadow:none;border:1px solid var(--garis)}.pb-kepala{display:flex;align-items:center;gap:10px;margin-bottom:8px}' +
    '.pb-no{width:26px;height:26px;border-radius:8px;background:#F1F4F8;display:grid;place-items:center;font-size:12.5px;font-weight:600;color:#4A5570}' +
    '.pb-status{font-size:12px;font-weight:600}.pb-benar .pb-status{color:#2F7A55}.pb-salah .pb-status{color:var(--merah)}.pb-sebagian .pb-status{color:#B85C00}.pb-netral .pb-status{color:var(--muted)}' +
    '.pb-teks{margin-bottom:10px}.pb-baris{padding:8px 0;border-top:1px solid #EEF1F5}.pb-baris small{display:block;font-size:11.5px;color:var(--muted);margin-bottom:2px}' +
    '.pb-kunci div{color:#2F7A55;font-weight:500}.pb-salah .pb-baris:not(.pb-kunci):not(.pb-bahas) div{color:var(--merah)}';
  document.head.appendChild(st);
})();
