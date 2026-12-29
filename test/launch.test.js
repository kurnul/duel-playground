// The site has to find the coin by itself the moment it is on pump.fun, and not call it live before that.
import test from 'node:test'; import assert from 'node:assert/strict'; import { randomBytes } from 'node:crypto'; import { Chain, b58dec } from '../server/chain.js'; import { pda, b58enc, PUMP, readCurve } from '../server/pump.js';
const account = (done = 0, owner = PUMP) => { const b = Buffer.alloc(151); b.writeBigUInt64LE(1_073_000_000_000_000n, 8); b.writeBigUInt64LE(30_000_000_000n, 16); b.writeBigUInt64LE(1_000_000_000_000_000n, 40); b[48] = done; return { owner, data: [b.toString('base64'), 'base64'] }; };
test('program addresses match known ones on Solana', () => { const own = b58dec(PUMP); assert.equal(pda([Buffer.from('global')], own), '4wTV1YmiEkRvAtNtsSGPtUrqRYQMe5SKy2uB4Jjaxnjf'); assert.equal(b58enc(own), PUMP); });
test('the coin turns on by itself, with a price before any price site lists it, and an outage never turns it on or off', async () => {
  const old = globalThis.fetch, mint = b58enc(randomBytes(32)); let live = false, dead = false, asked = [], owner = PUMP;
  globalThis.fetch = async (u, o) => { if (dead) throw new Error('down'); if (String(u).includes('gecko')) return new Response('{}', { status: 404 }); const { method, params } = JSON.parse(o.body); if (method === 'getAccountInfo') { asked.push(params[0]); return new Response(JSON.stringify({ result: { value: live ? account(0, owner) : null } })); } if (method === 'getTokenSupply') return new Response(JSON.stringify({ result: { value: { uiAmountString: '1000000000' } } })); return new Response(JSON.stringify({ result: { value: [] } })); };
  try {
    const c = new Chain({ TOKEN_MINT: mint }); c.price = async () => 100; const later = () => { c.looked = 0; };
    const a = await c.token(); assert.equal(a.out, false); assert.equal(a.soon, true); assert.equal(a.mint, mint); assert.ok(a.buy.endsWith(mint)); assert.equal(a.live, false); assert.equal((await c.arena()).out, false); assert.equal(await c.holding(mint), 0);
    await Promise.all(Array.from({ length: 50 }, () => c.token())); assert.equal(asked.length, 1, 'everyone shares one look'); assert.equal(asked[0], pda([Buffer.from('bonding-curve'), b58dec(mint)], b58dec(PUMP)));
    live = true; owner = '11111111111111111111111111111111'; later(); assert.equal((await c.token()).out, false, 'an account that is not from pump.fun does not count'); owner = PUMP;
    dead = true; later(); assert.equal((await c.token()).out, false); dead = false; later(); const t = await c.token(); assert.equal(t.out, true); assert.equal(t.mint, mint); assert.equal(t.buy, `https://pump.fun/coin/${mint}`); assert.equal(t.burned, 0);
    const s = await c.arena(); assert.ok(Math.abs(s.cap - 2796) < 1, `cap ${s.cap}`); assert.equal(s.candles.length, 1); dead = true; c.cache.at = 0; assert.equal((await c.token()).out, true);
    assert.equal(new Chain({ TOKEN_MINT: mint, TOKEN_RELEASED: '0' }).out, false); assert.equal(readCurve(account(1)).done, true);
  } finally { globalThis.fetch = old; }
});
