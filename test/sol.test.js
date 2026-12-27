import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
test('the SOL feed reads candles in the right order, shares one fetch, and never invents a price', async () => {
  let hits = 0, fail = false; const g = 300, now = Math.floor(Date.now() / 1000 / g) * g, h = http.createServer((q, r) => { hits++; if (fail) { r.statusCode = 500; return r.end('{}'); } r.setHeader('content-type', 'application/json'); r.end(q.url.includes('ticker') ? '{"price":"61.5"}' : JSON.stringify([[now, 58, 63, 60, 61, 9], [now - g, 57, 62, 59, 60, 9]])); }); await new Promise((r) => h.listen(0, r)); // [time, low, high, open, close, volume], newest first
  process.env.SOL_API = `http://localhost:${h.address().port}`; const { Sol } = await import('../server/sol.js'), s = new Sol(), many = await Promise.all(Array.from({ length: 50 }, () => s.get('d'))), d = many[0];
  assert.equal(hits, 2); assert.equal(d.price, 61.5); assert.equal(d.first, 59); assert.equal(d.low, 57); assert.equal(d.high, 63); assert.deepEqual(d.points.slice(0, 2).map((p) => p[1]), [60, 61]); assert.equal((await s.get('constructor')).range, 'd');
  fail = true; assert.equal(await s.get('w'), null); s.cache.get('d').at -= 5 * 60e3; assert.equal((await s.get('d')).stale, true); s.cache.get('d').at -= 60 * 60e3; assert.equal(await s.get('d'), null); h.close(); h.closeAllConnections();
});
