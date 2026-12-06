
/* ================= usulan nama Arab & konfirmasi sebelum cetak sertifikat ================= */
var KAMUS_NAMA_FRASA = {
  'abdul rahman': 'عبد الرحمن', 'abdur rahman': 'عبد الرحمن', 'abdurrahman': 'عبد الرحمن',
  'abdul rahim': 'عبد الرحيم', 'abdur rahim': 'عبد الرحيم', 'abdurrahim': 'عبد الرحيم', 'abdul rohim': 'عبد الرحيم', 'abdurrohim': 'عبد الرحيم',
  'abdul aziz': 'عبد العزيز', 'abdulaziz': 'عبد العزيز', 'abdul azis': 'عبد العزيز',
  'abdul karim': 'عبد الكريم', 'abdulkarim': 'عبد الكريم',
  'abdul hakim': 'عبد الحكيم', 'abdulhakim': 'عبد الحكيم',
  'abdul malik': 'عبد الملك', 'abdulmalik': 'عبد الملك',
  'abdul majid': 'عبد المجيد', 'abdulmajid': 'عبد المجيد',
  'abdul qadir': 'عبد القادر', 'abdul qodir': 'عبد القادر', 'abdulqadir': 'عبد القادر',
  'abdul wahab': 'عبد الوهاب', 'abdul wahhab': 'عبد الوهاب', 'abdulwahab': 'عبد الوهاب',
  'abdul latif': 'عبد اللطيف', 'abdul lathif': 'عبد اللطيف', 'abdullatif': 'عبد اللطيف',
  'abdul ghafur': 'عبد الغفور', 'abdul gofur': 'عبد الغفور', 'abdul ghofur': 'عبد الغفور',
  'abdul halim': 'عبد الحليم', 'abdulhalim': 'عبد الحليم',
  'abdul hamid': 'عبد الحميد', 'abdulhamid': 'عبد الحميد',
  'abdul jalil': 'عبد الجليل', 'abduljalil': 'عبد الجليل',
  'abdul khalik': 'عبد الخالق', 'abdul kholiq': 'عبد الخالق', 'abdul khaliq': 'عبد الخالق',
  'abdul muhaimin': 'عبد المهيمن', 'abdul muiz': 'عبد المعز',
  'abdul rozak': 'عبد الرزاق', 'abdul razak': 'عبد الرزاق', 'abdul razzaq': 'عبد الرزاق', 'abdurrazaq': 'عبد الرزاق', 'abdurrozaq': 'عبد الرزاق',
  'abdul salam': 'عبد السلام', 'abdus salam': 'عبد السلام', 'abdussalam': 'عبد السلام',
  'abdul somad': 'عبد الصمد', 'abdul shamad': 'عبد الصمد', 'abdusshomad': 'عبد الصمد',
  'abdul syukur': 'عبد الشكور', 'abdul shakur': 'عبد الشكور',
  'abdul fattah': 'عبد الفتاح', 'abdul fatah': 'عبد الفتاح', 'abdulfattah': 'عبد الفتاح',
  'abdul basith': 'عبد الباسط', 'abdul basit': 'عبد الباسط',
  'abdul rasyid': 'عبد الرشيد', 'abdur rasyid': 'عبد الرشيد', 'abdurrasyid': 'عبد الرشيد', 'abdul rosyid': 'عبد الرشيد',
  'abdul ghani': 'عبد الغني', 'abdul gani': 'عبد الغني',
  'abdul muin': 'عبد المعين', 'abdul qoyyum': 'عبد القيوم', 'abdul qayyum': 'عبد القيوم',
  'abdul muntolib': 'عبد المطلب', 'abdul muthalib': 'عبد المطلب',
  'abdullah': 'عبد الله', 'abdul lah': 'عبد الله', 'abdulah': 'عبد الله',
  'abu bakar': 'أبو بكر', 'abu bakr': 'أبو بكر',
  'nurul huda': 'نور الهدى', 'miftahul jannah': 'مفتاح الجنة', 'khoirul anam': 'خير الأنام', 'khairul anam': 'خير الأنام'
};

var KAMUS_NAMA_KATA = {
  // Nama laki-laki & Islami umum
  m: 'محمد', muh: 'محمد', muhammad: 'محمد', mohammad: 'محمد', mohamad: 'محمد', muhamad: 'محمد', moh: 'محمد',
  ahmad: 'أحمد', achmad: 'أحمد', ahmed: 'أحمد', akhmad: 'أحمد',
  ali: 'علي', umar: 'عمر', omar: 'عمر', utsman: 'عثمان', usman: 'عثمان', osman: 'عثمان',
  zaid: 'زيد', zayd: 'زيد', bilal: 'بلال', salman: 'سلمان', ammar: 'عمار', amar: 'عمار',
  khalid: 'خالد', kholid: 'خالد', thariq: 'طارق', tariq: 'طارق', thoriq: 'طارق',
  hamzah: 'حمزة', hamza: 'حمزة', abbas: 'عباس', abas: 'عباس', anas: 'أنس',
  muadz: 'معاذ', muad: 'معاذ', zubair: 'زبير', zuber: 'زبير', talhah: 'طلحة', tholhah: 'طلحة',
  saad: 'سعد', said: 'سعيد', saeed: 'سعيد',
  ibrahim: 'إبراهيم', ismail: 'إسماعيل', ishaq: 'إسحاق', ishak: 'إسحاق',
  yaqub: 'يعقوب', yakub: 'يعقوب', yusuf: 'يوسف', yusup: 'يوسف', yusof: 'يوسف',
  musa: 'موسى', harun: 'هارون', daud: 'داود', dawud: 'داود',
  sulaiman: 'سليمان', sulaeman: 'سليمان', ayyub: 'أيوب', ayub: 'أيوب',
  yunus: 'يونس', zakaria: 'زكريا', zakariya: 'زكريا', yahya: 'يحيى',
  isa: 'عيسى', adam: 'آدم', nuh: 'نوح', idris: 'إدريس',
  sholeh: 'صالح', saleh: 'صالح', shalih: 'صالح', soleh: 'صالح',
  iqbal: 'إقبال', ikbal: 'إقبال', tawakal: 'توكل', tawakkal: 'توكل',
  fauzi: 'فوزي', fauzy: 'فوزي', fauzan: 'فوزان',
  rizki: 'رزقي', rizky: 'رزقي', rizqi: 'رزقي', reza: 'رضا', ridho: 'رضا', rido: 'رضا', ridha: 'رضا', ridwan: 'رضوان',
  taufik: 'توفيق', taufiq: 'توفيق', hidayat: 'هداية', rahmat: 'رحمة', rohmat: 'رحمة', rahman: 'رحمن', rohman: 'رحمن', rahim: 'رحيم', rohim: 'رحيم',
  hasan: 'حسن', husain: 'حسين', husein: 'حسين', husen: 'حسين', husni: 'حسني',
  fajar: 'فجر', farhan: 'فرحان', farid: 'فريد', fadhil: 'فاضل', fadil: 'فاضل', fadli: 'فضلي', fadhli: 'فضلي',
  hafiz: 'حافظ', hafizh: 'حافظ', hafidz: 'حافظ', hanif: 'حنيف',
  ikhwan: 'إخوان', irfan: 'عرفان', ilham: 'إلهام', ikhsan: 'إحسان', ihsan: 'إحسان',
  imam: 'إمام', imran: 'عمران', imron: 'عمران', arif: 'عارف', arief: 'عارف', arifin: 'عارفين',
  azhar: 'أزهر', aziz: 'عزيز', azis: 'عزيز', akbar: 'أكبر', akmal: 'أكمل',
  amin: 'أمين', amir: 'أمير', anis: 'أنيس', badrul: 'بدر',
  ghazi: 'غازي', habib: 'حبيب', hadi: 'هادي', haidar: 'حيدر', hakim: 'حكيم',
  hamdan: 'حمدان', hamid: 'حميد', hilmi: 'حلمي', hilmy: 'حلمي',
  ikhlas: 'إخلاص', izzat: 'عزة', jafar: 'جعفر', jamal: 'جمال', jamil: 'جميل',
  karim: 'كريم', khairul: 'خير', khoirul: 'خير', khalil: 'خليل', khalifah: 'خليفة',
  latif: 'لطيف', lathif: 'لطيف', luqman: 'لقمان', lukman: 'لقمان',
  lutfi: 'لطفي', luthfi: 'لطفي', lutfy: 'لطفي', mahmud: 'محمود', malik: 'مالك', mansur: 'منصور',
  maulana: 'مولانا', miftah: 'مفتاح', miftahul: 'مفتاح', muflih: 'مفلح', muhsin: 'محسن',
  mujahid: 'مجاهد', mukhlis: 'مخلص', munawar: 'منور', munir: 'منير', muslim: 'مسلم',
  mustafa: 'مصطفى', mustofa: 'مصطفى', nabil: 'نبيل', nashir: 'ناصر', nasir: 'ناصر', naufal: 'نوفل',
  qori: 'قارئ', rafi: 'رفيع', rafii: 'رفيع', rafiq: 'رفيق', rofiq: 'رفيق',
  raihan: 'ريحان', rayhan: 'ريحان', ramadan: 'رمضان', ramadhan: 'رمضان', ramadhani: 'رمضاني',
  rasyid: 'رشيد', rashid: 'رشيد', rosyid: 'رشيد', rifai: 'رفاعي', rifqi: 'رفقي', rifki: 'رفقي',
  rozi: 'رازي', rusdi: 'رشدي', salam: 'سلام', siddiq: 'صديق', shiddiq: 'صديق', siraj: 'سراج',
  sofyan: 'سفيان', sofian: 'سفيان', sultan: 'سلطان', sulthan: 'سلطان',
  syaban: 'شعبان', syafi: 'شافعي', syafii: 'شافعي', syafiq: 'شفيق', syahid: 'شهيد',
  syahrul: 'شهر', syakir: 'شاكر', syamsul: 'شمس', syarif: 'شريف', syukur: 'شكور',
  tahir: 'طاهر', thohir: 'طاهر', taqwa: 'تقوى', tsabit: 'ثابت', tsaqif: 'ثقيف',
  wahid: 'واحد', wahyu: 'وحي', wali: 'ولي', yasin: 'ياسين',
  zahid: 'زاهد', zain: 'زين', zaen: 'زين', zainal: 'زين', zainuddin: 'زين الدين',
  zaki: 'زكي', zaky: 'زكي', zikri: 'ذكري', dzikri: 'ذكري', zulfikar: 'ذو الفقار', zulkarnain: 'ذو القرنين', zulkifli: 'ذو الكفل',

  // Nama perempuan & Islami umum
  siti: 'سيتي', siti_alt: 'سيتي', aisyah: 'عائشة', aisah: 'عائشة', aisha: 'عائشة',
  fatimah: 'فاطمة', fatima: 'فاطمة', khadijah: 'خديجة', khodijah: 'خديجة',
  zainab: 'زينب', zaenab: 'زينب', maryam: 'مريم', mariam: 'مريم',
  hafshah: 'حفصة', hafsah: 'حفصة', ruqayyah: 'رقية', ruqoyyah: 'رقية',
  asma: 'أسماء', salma: 'سلمى', zahra: 'زهراء', zahro: 'زهراء', azzahra: 'الزهراء',
  nabila: 'نبيلة', nabilah: 'نبيلة', nadia: 'نادية', nadya: 'نادية', nadira: 'نادرة',
  rahma: 'رحمة', rahmah: 'رحمة', rohmah: 'رحمة', hidayah: 'هداية',
  fauziah: 'فوزية', fauziyah: 'فوزية', farida: 'فريدة', faridah: 'فريدة',
  fadhilah: 'فضيلة', fadilah: 'فضيلة', hanifah: 'حنيفة', hasanah: 'حسنة',
  sholihah: 'صالحة', salehah: 'صالحة', shalihah: 'صالحة', sholehah: 'صالحة',
  aminah: 'آمنة', amirah: 'أميرة', amira: 'أميرة', anisa: 'أنيسة', annisa: 'النساء', nisa: 'نساء',
  aulia: 'أولياء', aulya: 'أولياء', azizah: 'عزيزة',
  fitri: 'فطري', fitria: 'فطرية', fitriah: 'فطرية', fitriyah: 'فطرية', safitri: 'سافطري',
  ghina: 'غنى', habibah: 'حبيبة', halimah: 'حليمة', hamidah: 'حميدة',
  hana: 'هناء', hannah: 'حنة', hasna: 'حسناء', humaira: 'حميراء', husna: 'حسنى',
  istiqomah: 'استقامة', istiqamah: 'استقامة', izzah: 'عزة', jamilah: 'جميلة', jannah: 'جنة',
  karimah: 'كريمة', khairunnisa: 'خير النساء', khoirunnisa: 'خير النساء', khansa: 'خنساء',
  latifah: 'لطيفة', lathifah: 'لطيفة', laila: 'ليلى', layla: 'ليلى', lutfiah: 'لطفية', luthfiyah: 'لطفية',
  maimunah: 'ميمونة', maulida: 'مولدة', maulidya: 'مولدية', muna: 'منى', muslimah: 'مسلمة',
  mutia: 'مطيعة', muthia: 'مطيعة', mutmainnah: 'مطمئنة', muthmainnah: 'مطمئنة',
  nada: 'ندى', nafisah: 'نفيسة', naila: 'نائلة', nailah: 'نائلة', najma: 'نجمة', najwa: 'نجوى',
  nazira: 'نظيرة', nida: 'نداء', nikmah: 'نعمة', nur: 'نور', nurul: 'نور', nuraini: 'نور عيني', nurhidayah: 'نور هداية',
  qonita: 'قانتة', qanita: 'قانتة', qurrota: 'قرة',
  raudhah: 'روضة', saadah: 'سعادة', sabrina: 'صبرينة', safira: 'سفيرة', sakinah: 'سكينة',
  salamah: 'سلامة', salsa: 'سلسبيل', salsabila: 'سلسبيل', samira: 'سميرة',
  sara: 'سارة', sarah: 'سارة', saudah: 'سودة', shafa: 'صفا', safa: 'صفا', shafira: 'سفيرة', shafiyah: 'صفية',
  sofi: 'صوفي', shofi: 'صوفي', sofia: 'صوفية', shofia: 'صوفية', sumayyah: 'سمية',
  syafa: 'شفا', syafaat: 'شفاعة', syafira: 'سفيرة', syahidah: 'شهيدة', syakira: 'شاكرة', syarifah: 'شريفة', syifa: 'شفاء',
  ulfa: 'ألفة', ulfah: 'ألفة', ulya: 'عليا', umi: 'أم', ummi: 'أم', ummu: 'أم',
  wardah: 'وردة', yasmin: 'ياسمين', yasmine: 'ياسمين', yusra: 'يسرى',
  zahidah: 'زاهدة', zahira: 'زاهرة', zakiah: 'زكية', zakiyah: 'زكية', zalfa: 'زلفى', zamzam: 'زمزم', zhafirah: 'ظفيرة', zulfa: 'زلفى',

  // Kata sambung & nama umum Indonesia
  bin: 'بن', binti: 'بنت', bt: 'بنت', abu: 'أبو', abdul: 'عبد', al: 'ال', el: 'ال',
  putri: 'بوتري', putra: 'بوترا', dewi: 'ديوي', sri: 'سري', sari: 'ساري', wati: 'واتي',
  budi: 'بودي', agus: 'أغوس', andi: 'أندي', arya: 'أريا', bagus: 'باغوس', cahya: 'تشاهيا', cahyo: 'تشاهيو',
  dwi: 'دوي', eka: 'إيكا', tri: 'تري', indah: 'إنداه', intan: 'إنتان',
  kurniawan: 'كورنياوان', nugroho: 'نوغروهو', pratama: 'براتاما', pratiwi: 'براتيوي',
  saputra: 'سابوترا', saputri: 'سابوتري', setiawan: 'سيتياوان', setiawati: 'سيتياواتي',
  surya: 'سوريا', suryani: 'سورياني', utami: 'أوتامي', utomo: 'أوتومو', wijaya: 'ويجايا', wulan: 'وولان'
};

var GELAR_ABAI = {
  dr: 1, drg: 1, prof: 1, ir: 1, h: 1, hj: 1, kh: 1, ust: 1, ustadz: 1, ustadzah: 1,
  spd: 1, spdi: 1, sag: 1, ssi: 1, skom: 1, st: 1, sh: 1, se: 1, ssos: 1, spsi: 1,
  sked: 1, skep: 1, sfarm: 1, shum: 1, sikom: 1, sthi: 1, shi: 1, ssy: 1,
  mpd: 1, mpdi: 1, mag: 1, msi: 1, mkom: 1, mt: 1, mh: 1, me: 1, mm: 1, ma: 1, msc: 1, mhum: 1, mpsi: 1,
  ba: 1, lc: 1, phd: 1, amd: 1, apt: 1, ns: 1, s: 1
};

function transliterasiKataArab(kata) {
  var s = String(kata || '').toLowerCase().replace(/[^a-z']/g, '');
  if (!s) return '';
  if (KAMUS_NAMA_KATA[s]) return KAMUS_NAMA_KATA[s];
  var out = '', i = 0, n = s.length;
  var peta2 = { sy: 'ش', sh: 'ش', kh: 'خ', gh: 'غ', ng: 'نغ', ny: 'ني', dh: 'ض', dz: 'ذ', th: 'ث', ts: 'ث', ch: 'تش', ai: 'اي', ay: 'اي', au: 'او', aw: 'او', ou: 'و', oo: 'و', ee: 'ي' };
  var peta1 = { b: 'ب', c: 'تش', d: 'د', f: 'ف', g: 'غ', h: 'ه', j: 'ج', k: 'ك', l: 'ل', m: 'م', n: 'ن', p: 'ب', q: 'ق', r: 'ر', s: 'س', t: 'ت', v: 'ف', w: 'و', x: 'كس', y: 'ي', z: 'ز', "'": 'ع' };
  while (i < n) {
    var d2 = s.slice(i, i + 2);
    if (i === 0 && 'aiueo'.indexOf(s[0]) >= 0) {
      if (d2 === 'ai' || d2 === 'ay') { out += 'أي'; i += 2; continue; }
      if (d2 === 'au' || d2 === 'aw') { out += 'أو'; i += 2; continue; }
      out += s[0] === 'i' || s[0] === 'e' ? 'إي' : (s[0] === 'u' || s[0] === 'o' ? 'أو' : 'أ');
      i++; continue;
    }
    if (peta2[d2]) { out += peta2[d2]; i += 2; continue; }
    var c = s[i];
    if (peta1[c]) { out += peta1[c]; i++; continue; }
    if (c === 'a') out += 'ا';
    else if (c === 'i' || c === 'e') out += (i === n - 1 || s[i + 1] !== 'i') ? 'ي' : '';
    else if (c === 'u' || c === 'o') out += 'و';
    i++;
  }
  return out;
}

/** Membuat usulan nama Arab tanpa harakat dari nama Latin Indonesia. */
function usulkanNamaArab(namaLatin) {
  var bersih = String(namaLatin || '').trim();
  if (!bersih) return '';
  /* buang gelar setelah koma (mis. ", S.Pd., M.Pd.") */
  bersih = bersih.split(',')[0].trim();
  var mentah = bersih.split(/\s+/).filter(Boolean);
  var kata = [];
  mentah.forEach(function (w) {
    var polos = w.toLowerCase().replace(/[^a-z']/g, '');
    if (!polos) return;
    /* lewati gelar akademik/kehormatan, kecuali "M." di awal (sering singkatan Muhammad) */
    if (GELAR_ABAI[polos] && !(polos === 'm' && kata.length === 0)) return;
    kata.push(polos);
  });
  if (!kata.length) return '';
  var hasil = [], i = 0;
  while (i < kata.length) {
    var dua = i + 1 < kata.length ? kata[i] + ' ' + kata[i + 1] : '';
    if (dua && KAMUS_NAMA_FRASA[dua]) { hasil.push(KAMUS_NAMA_FRASA[dua]); i += 2; continue; }
    if (KAMUS_NAMA_FRASA[kata[i]]) { hasil.push(KAMUS_NAMA_FRASA[kata[i]]); i++; continue; }
    var t = transliterasiKataArab(kata[i]);
    if (t) hasil.push(t);
    i++;
  }
  return hasil.join(' ').trim();
}

/** Lembar konfirmasi nama Latin & usulan nama Arab sebelum peserta mencetak sertifikat. */
function lembarCekNamaSertifikat(pid, d, judul) {
  var saya = S.boot.saya;
  var sert = (d.sertifikat && d.sertifikat[0]) || {};
  var namaAwal = rapikanNama(saya.namaSertifikat || sert.nama || saya.nama || '');
  var arabTersimpan = (saya.namaArab || sert.namaArab || '').trim();
  var dariUsulan = !arabTersimpan;
  var arabAwal = arabTersimpan || usulkanNamaArab(namaAwal);

  lembar({
    judul: 'Periksa nama di sertifikat',
    isi: '<div class="pratinjau-nama-sert"><small>Tampilan nama di sertifikat</small><b id="pn-latin">' + h(namaAwal) + '</b><div class="ar pn-arab" id="pn-arab">' + (arabAwal ? h(arabAwal) : '<span class="pn-kosong">Tanpa nama Arab</span>') + '</div></div>' +
      '<form id="f-cek-nama">' +
      fld('Nama di sertifikat', 'namaSertifikat', namaAwal, { wajib: 1, hint: 'Periksa ejaan dan huruf besar-kecilnya.' }) +
      '<div class="field"><label>Nama dalam huruf Arab (opsional)</label>' +
      '<input class="input ar" name="namaArab" dir="rtl" data-kbt="sert-ar" value="' + h(arabAwal) + '" placeholder="kosongkan bila tidak ingin tampil">' +
      '<span class="hint">' + (dariUsulan ? 'Usulan otomatis dari nama Anda. Periksa ejaannya, ubah bila perlu, atau ketuk <b>Hapus nama Arab</b> bila tidak ingin ditampilkan.' : 'Anda masih bisa mengubah atau menghapus nama Arab sebelum mencetak.') + '</span></div>' +
      '<div class="baris-kb">' + tombolKb('sert-ar') +
      '<button type="button" class="btn btn-garis btn-kecil" id="b-usul-ar">' + ik('ulang', 'mini') + 'Usulkan ulang</button>' +
      '<button type="button" class="btn btn-garis btn-kecil" id="b-hapus-ar" style="color:var(--merah)">' + ik('x', 'mini') + 'Hapus nama Arab</button></div>' +
      panelKb('sert-ar', false) +
      '</form>',
    kaki: '<button class="btn btn-garis" data-batal>Batal</button><button class="btn btn-utama" data-ok>' + ik('centang') + 'Sesuai, lanjutkan cetak</button>',
    pasang: function (l) {
      var inLatin = l.$('[name=namaSertifikat]'), inArab = l.$('[name=namaArab]');
      var pnLatin = l.$('#pn-latin'), pnArab = l.$('#pn-arab');
      var perbarui = function () {
        pnLatin.textContent = inLatin.value.trim() || '-';
        var ar = inArab.value.trim();
        pnArab.innerHTML = ar ? h(ar) : '<span class="pn-kosong">Tanpa nama Arab</span>';
      };
      inLatin.oninput = perbarui;
      inArab.oninput = perbarui;
      pasangKb(l.el, perbarui);
      l.$('#b-usul-ar').onclick = function () {
        var u = usulkanNamaArab(inLatin.value);
        inArab.value = u;
        perbarui();
        toast(u ? 'Usulan nama Arab diperbarui' : 'Isi nama Latin dulu', u ? 'sukses' : 'galat');
      };
      l.$('#b-hapus-ar').onclick = function () {
        inArab.value = '';
        perbarui();
        toast('Nama Arab dihapus dari sertifikat');
      };
      l.$('[data-ok]').onclick = function () {
        var x = nilaiForm(l.$('#f-cek-nama'));
        var nm = rapikanNama(x.namaSertifikat), ar = String(x.namaArab || '').trim();
        if (!nm) return toast('Nama di sertifikat wajib diisi.', 'galat');
        var berubah = nm !== (saya.namaSertifikat || '') || ar !== (saya.namaArab || '');
        var lanjut = function () {
          if (d.sertifikat && d.sertifikat[0]) { d.sertifikat[0].nama = nm; d.sertifikat[0].namaArab = ar; }
          l.tutup(true);
          lembarPilihCetak(function () { return Promise.resolve(d); }, 'Sertifikat ' + nm);
        };
        if (!berubah) return lanjut();
        proses(this, function () {
          return call('profilSimpan', { nama: saya.nama, namaSertifikat: nm, namaArab: ar, kota: saya.kota || '', email: saya.email || '' });
        }).then(function (baru) {
          S.boot.saya = baru;
          hapusLokal();
          lanjut();
        }, function () {});
      };
    }
  });
}

/* Bungkus cetakSertifikatSaya: untuk peserta (bukan admin), selalu tampilkan konfirmasi nama & nama Arab dulu. */
cetakSertifikatSaya = (function (asli) {
  return function (pid, nama) {
    if (isAdmin()) return asli(pid, nama);
    var judul = 'Sertifikat ' + nama;
    call('sertifikatSaya', { pid: pid }).then(function (d) {
      lembarCekNamaSertifikat(pid, d, judul);
    }, function (e) {
      if (e.kode === 'ULASAN') lembarUlasan(pid, nama);
      else toast(e.message, 'galat');
    });
  };
})(cetakSertifikatSaya);
