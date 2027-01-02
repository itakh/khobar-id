// Tiruan layanan Apps Script secukupnya untuk menguji Kode.gs di Node.
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
function buat(opsi = {}) {
  const sheets = {};
  let jam = opsi.kini || Date.now();
  const RealDate = Date;
  class FDate extends RealDate { constructor(...a) { if (!a.length) super(jam); else super(...a); } static now() { return jam; } }
  function Sheet(name) {
    this.name = name; this.rows = []; this.hidden = false; this.fmt = {};
    /* seperti Sheet asli: teks berisi angka saja otomatis jadi angka, kecuali kolom berformat teks '@' */
    const ubahOto = (v, kol) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v) && this.fmt[kol] !== '@' ? Number(v) : v);
    this.getMaxRows = () => Math.max(1000, this.rows.length);
    this.getName = () => name;
    this.getLastRow = () => this.rows.length;
    this.getLastColumn = () => Math.max(0, ...this.rows.map(r => r.length));
    this.getDataRange = () => this.getRange(1, 1, Math.max(1, this.rows.length), Math.max(1, this.getLastColumn()));
    this.appendRow = r => { this.rows.push(r.map((v, j) => ubahOto(v, j + 1))); };
    this.deleteRow = r => { this.rows.splice(r - 1, 1); }; this.deleteRows = (r, n) => { this.rows.splice(r - 1, n); }; this.setFrozenRows = () => {}; this.hideSheet = () => { this.hidden = true; };
    this.getRange = (r, c, nr, nc) => {
      if (typeof r === 'string') return { setNumberFormat() { return this; } };
      nr = nr || 1; nc = nc || 1; const sh = this;
      const rg = {
        getValues() { const out = []; for (let i = 0; i < nr; i++) { const row = sh.rows[r - 1 + i] || []; const o = []; for (let j = 0; j < nc; j++) { let v = row[c - 1 + j] === undefined ? '' : row[c - 1 + j]; if (v instanceof RealDate && sh.fmt[c + j] === '@') v = v.getTime() / 864e5 + 25569 + 7 / 24; o.push(v); } out.push(o); } return out; },
        setValues(v) { for (let i = 0; i < nr; i++) { while (sh.rows.length < r + i) sh.rows.push([]); for (let j = 0; j < nc; j++) sh.rows[r - 1 + i][c - 1 + j] = ubahOto(v[i][j], c + j); } return rg; },
        setValue(v) { return rg.setValues([[v]]); }, getValue() { return rg.getValues()[0][0]; }, setFontWeight() { return rg; }, setNumberFormat(f) { for (let j = 0; j < nc; j++) sh.fmt[c + j] = f; return rg; }
      };
      return rg;
    };
  }
  const ss = {
    getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new Sheet(n)), getSheets: () => Object.values(sheets),
    deleteSheet: s => { delete sheets[s.name]; }, setSpreadsheetTimeZone() {}, getUrl: () => 'https://docs.google.com/spreadsheets/d/UJI', toast() {}
  };
  const cache = {}, props = {};
  const C = { get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, putAll: m => Object.assign(cache, m), getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, remove: k => { delete cache[k]; } };
  const fmt = (d, tz, f) => { const x = new RealDate(d.getTime() + 7 * 3600e3); const p = n => ('0' + n).slice(-2); return f.replace('yyyy', x.getUTCFullYear()).replace('MM', p(x.getUTCMonth() + 1)).replace('dd', p(x.getUTCDate())); };
  const ctx = {
    console, JSON, Math, Object, String, Number, Array, Error, RegExp, isNaN, parseInt, parseFloat, Date: FDate,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: id => (opsi.salinan && id === 'SALINAN_UJI_1234567890123456789' ? opsi.salinan : ss), flush() {}, getActive: () => ss, getUi() { throw new Error('ui'); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (props[k] === undefined ? null : props[k]), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => C },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    DriveApp: { getFileById: id => ({ getBlob: () => ({ getBytes: () => Buffer.from(String(id).startsWith('PLUS:') ? 'PDF' + '%KHOBARSLOTA'.padEnd(180) + 'AKHIR' + id : 'AUDIO-' + id), getContentType: () => 'audio/mpeg' }) }),
      /* tiruan folder PDF Plus: opsi.folder = ['PIS-01-rangkuman.pdf', …]; isinya PDF palsu bercelah tanda nama */
      getFolderById: id => { if (id !== 'FOLDERPLUS1234567') throw new Error('tidak ada'); const fs = (opsi.folder || []).slice(); return { getFiles: () => ({ hasNext: () => fs.length > 0, next: () => { const n = fs.shift(); return { getName: () => n, getId: () => 'PLUS:' + n }; } }) }; } },
    Utilities: {
      getUuid: () => crypto.randomUUID(), formatDate: fmt,
      computeDigest: (alg, t) => Array.from(crypto.createHash('sha256').update(t, 'utf8').digest()),
      base64Encode: b => Buffer.from(Array.isArray(b) ? b.map(x => x & 255) : b).toString('base64'),
      DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
      base64EncodeWebSafe: b => Buffer.from(typeof b === 'string' ? Buffer.from(b, 'utf8') : (Array.isArray(b) ? b.map(x => x & 255) : b)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      computeRsaSha256Signature: (t, key) => Array.from(crypto.createSign('RSA-SHA256').update(t).sign(key))
    },
    /* tiruan jaringan: opsi.fetch(url, params) → { kode, isi } (bawaan: token OAuth + FCM sukses) */
    UrlFetchApp: (function () {
      const jawab = (url, prm) => {
        const r = (opsi.fetch || (u => /oauth2/.test(u) ? { kode: 200, isi: '{"access_token":"AKSES"}' } : { kode: 200, isi: '{"name":"ok"}' }))(url, prm || {});
        (ctx.__fetch = ctx.__fetch || []).push({ url, prm });
        return { getResponseCode: () => r.kode, getContentText: () => r.isi };
      };
      return { fetch: jawab, fetchAll: reqs => reqs.map(q => jawab(q.url, q)) };
    })(),
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ everyHours: () => ({ create() {} }) }) }) }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../../apps-script/Kode.gs', 'utf8'), ctx);
  return {
    ctx, sheets, setJam: t => { jam = t; }, getJam: () => jam,
    api(aksi, data, token) { ctx.MEMO = {}; if (aksi === 'daftar' && data && data.email === undefined) data = Object.assign({ email: 'uji@contoh.id' }, data); const r = JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ aksi, data, token }) } }).t); return r; },
    sheetObj(n) { const r = sheets[n].rows; return r.slice(1).map(x => Object.fromEntries(r[0].map((h, i) => [h, x[i]]))); }
  };
}
module.exports = buat;
