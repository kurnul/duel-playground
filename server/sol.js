// Live SOL price from Coinbase Exchange's public market data (no key needed). Fetched once here and shared with everyone.
const BASE = process.env.SOL_API ?? 'https://api.exchange.coinbase.com', SPAN = { h: [60, 60], d: [300, 288], w: [3600, 168], m: [21600, 120] }, FRESH = { h: 30e3, d: 60e3, w: 3e5, m: 9e5 }, KEEP = 15 * 60e3;
export const RANGES = Object.keys(SPAN);
export class Sol {
  constructor() { this.cache = new Map(); this.going = new Map(); this.failAt = 0; }
  async pull(path) { const r = await fetch(BASE + path, { headers: { 'user-agent': 'duel-playground', accept: 'application/json' }, signal: AbortSignal.timeout(7000) }); if (!r.ok) throw new Error(`price source answered ${r.status}`); return r.json(); }
  async load(range) {
    const [sec, n] = SPAN[range], rows = await this.pull(`/products/SOL-USD/candles?granularity=${sec}`), t = await this.pull('/products/SOL-USD/ticker'); // rows: [time, low, high, open, close, volume], newest first
    const from = Date.now() / 1000 - sec * n, points = rows.filter((r) => Array.isArray(r) && r.length >= 5 && r.every(Number.isFinite) && r[0] >= from).slice(0, n).reverse(), price = Number(t.price); if (points.length < 2 || !(price > 0)) throw new Error('price source sent nothing usable');
    return { range, price, first: points[0][3], low: Math.min(price, ...points.map((r) => r[1])), high: Math.max(price, ...points.map((r) => r[2])), points: [...points.map((r) => [r[0] * 1000, r[4]]), [Date.now(), price]], at: Date.now(), source: 'Coinbase' };
  }
  async get(range) {
    if (!Object.hasOwn(SPAN, range)) range = 'd'; const have = this.cache.get(range), now = Date.now(); if (have && now - have.at < FRESH[range]) return have;
    if (now - this.failAt < 10e3 && !this.going.has(range)) return have && now - have.at < KEEP ? { ...have, stale: true } : null;
    if (!this.going.has(range)) this.going.set(range, this.load(range).then((d) => { this.cache.set(range, d); return d; }).catch((e) => { this.failAt = Date.now(); console.error('[sol]', e.message); return null; }).finally(() => this.going.delete(range)));
    return (await this.going.get(range)) ?? (have && now - have.at < KEEP ? { ...have, stale: true } : null); // never invents a price
  }
}
