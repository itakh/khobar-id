// server uji Fase 2: Sheet baru (seperti punya Ustadz: admin sudah ada, kelas belum diisi)
const http = require('http'), fs = require('fs'), path = require('path'), buat = require('./gas');
const W = (s, j='08:00') => Date.parse(s + 'T' + j + ':00+07:00');
/* folder PDF Plus tiruan: Bab 1–5; env PLUSDIR = folder berisi PDF sungguhan */
const PLUSDIR = process.env.PLUSDIR, folder = PLUSDIR ? fs.readdirSync(PLUSDIR) : Array.from({ length: 20 }, (_, i) => String(i + 1).padStart(2, '0')).flatMap(n => ['rangkuman', 'worksheet', 'kunci'].map(j => 'PIS-' + n + '-' + j + '.pdf'));
const g = buat({ kini: W('2026-11-29', '10:00'), folder });
function wav(sec) { const sr = 8000, n = sr * sec, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); for (let i = 0; i < n; i++) b[44 + i] = 128 + Math.round(40 * Math.sin(i / 8)); return b; }
/* induk ebook tiruan (celah watermark); env INDUK = PDF sungguhan */
const INDUK = process.env.INDUK ? fs.readFileSync(process.env.INDUK) : Buffer.from('%PDF-1.4\n' + '%KHOBARSLOTA'.padEnd(180) + 'xyz' + 'KHOBARSLOTB_'.padEnd(24) + '\n%%EOF');
const berkasAsli = g.ctx.DriveApp.getFileById;
g.ctx.DriveApp.getFileById = id => /^PLUS:/.test(id) ? (PLUSDIR ? ({ getBlob: () => ({ getBytes: () => fs.readFileSync(path.join(PLUSDIR, id.slice(5))), getContentType: () => 'application/pdf' }) }) : berkasAsli(id)) : /^INDUKUJI/.test(id) ? ({ getBlob: () => ({ getBytes: () => INDUK, getContentType: () => 'application/pdf' }) }) : ({ getBlob: () => ({ getBytes: () => wav(2), getContentType: () => 'audio/wav' }) });
g.ctx.siapkanSheet();
g.api('setup', { nama: 'Iqbal', wa: '0811111111', password: 'rahasia', ulang: 'rahasia' });
let JEDA = 100;
const root = require('path').join(__dirname, '..', '..');
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/exec' && req.method === 'POST') { let b = ''; req.on('data', c => b += c); req.on('end', () => { g.ctx.MEMO = {}; try { const m = JSON.parse(b); if (m.aksi === 'daftar' && m.data && m.data.email === undefined && !m.data.__ui) { m.data.email = 'uji@contoh.id'; b = JSON.stringify(m); } } catch (e) {} const r = g.ctx.doPost({ postData: { contents: b } }).t; res.writeHead(200, { 'Content-Type': 'application/json' }); setTimeout(() => res.end(r), JEDA); }); return; }
  if (u.pathname === '/isi') { const pid = u.searchParams.get('pid'), n = +u.searchParams.get('n'); g.ctx.MEMO = {};
    g.ctx.unitKelas_(u.searchParams.get('k') || 'PIS').forEach(x => { if (x.tipe === 'materi') g.sheets.Progres.rows.push([pid, x.id, new Date(), 0]); else if (x.tipe !== 'kuis_latihan') g.sheets.Percobaan.rows.push(['C' + x.id + pid, pid, x.id, 1, n - (x.bab % 3) * 2, '{}', new Date()]); });
    g.ctx.bersihkanCache(); res.end('ok'); return; }
  if (u.pathname === '/jeda') { JEDA = +u.searchParams.get('ms') || 100; res.end('ok'); return; }
  if (u.pathname === '/jam') { g.setJam(W(u.searchParams.get('t'), u.searchParams.get('j') || '08:00')); g.ctx.bersihkanCache(); res.end('ok'); return; }
  let f = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname);
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.png') ? 'image/png' : 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(8800, () => console.log('siap'));
