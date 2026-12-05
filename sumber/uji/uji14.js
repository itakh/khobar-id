// Uji pemanas server: mengisi cache tabel tetap, tidak menulis ke Sheet, dilewati pukul 00–03 WIB
const buat = require('./gas'); const assert = require('assert');
const W = (s, j = '08:00') => Date.parse(s + 'T' + j + ':00+07:00');
const g = buat({ kini: W('2026-12-07', '10:00') }); g.ctx.siapkanSheet();
const sebelum = JSON.stringify(Object.keys(g.sheets).map(n => g.sheets[n].rows.length));
assert.strictEqual(g.ctx.panaskanServer(), 'ok'); console.log('OK    pukul 10.00: dijalankan');
const sesudah = JSON.stringify(Object.keys(g.sheets).map(n => g.sheets[n].rows.length));
assert.strictEqual(sebelum, sesudah); console.log('OK    tidak menambah baris di Sheet');
const v = g.ctx.versiCache_(); const c = g.ctx.cacheAmbil_('tb_Unit_' + v); assert(c && c.length > 0); console.log('OK    cache Unit terisi (' + c.length + ' baris)');
g.setJam(W('2026-12-08', '02:30')); assert.strictEqual(g.ctx.panaskanServer(), 'lewat'); console.log('OK    pukul 02.30: dilewati');
