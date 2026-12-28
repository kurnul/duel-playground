// Reads Solana and passes on transactions players signed in their own browser. The server never holds a key.
import { createPublicKey, verify } from 'node:crypto';
const AB = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', INCINERATOR = '1nc1nerator11111111111111111111111111111111';
export function b58dec(s) { if (typeof s !== 'string' || s.length > 100 || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(s)) return null; const o = [0]; for (const ch of s) { let c = AB.indexOf(ch); for (let i = 0; i < o.length; i++) { c += o[i] * 58; o[i] = c & 255; c >>= 8; } while (c) { o.push(c & 255); c >>= 8; } } let z = 0; while (s[z] === '1') z++; while (o.length && o.at(-1) === 0) o.pop(); return Buffer.from([...Array(z).fill(0), ...o.reverse()]); }
export const isKey = (s) => b58dec(s)?.length === 32;
export function signedBy(address, text, sig64) { try { const k = b58dec(address), sig = Buffer.from(String(sig64), 'base64'); if (k?.length !== 32 || sig.length !== 64) return false; return verify(null, Buffer.from(text), createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), k]), format: 'der', type: 'spki' }), sig); } catch { return false; } }
// The Duel Park coin. The address is public before launch; the Buy buttons already go to its page. Flip released to true on launch day to drop the not released note and start the burn score.
export const COIN = { mint: 'parkt3tyLFdYYCNVvAYQRJ8gBgpkoykVsEq1xBmWuco', buy: 'https://pump.fun/coin/parkt3tyLFdYYCNVvAYQRJ8gBgpkoykVsEq1xBmWuco', released: true };
const GT = 'https://api.geckoterminal.com/api/v2/networks/solana', SPARE = 'https://solana-rpc.publicnode.com';
export class Chain {
  constructor(env = process.env) { this.url = env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'; const own = isKey(env.TOKEN_MINT); this.mint = own ? env.TOKEN_MINT : COIN.mint; this.out = env.TOKEN_RELEASED ? env.TOKEN_RELEASED === '1' : own || COIN.released; this.start = Number(env.TOKEN_START_SUPPLY) || 1e9; this.symbol = (env.TOKEN_SYMBOL || 'DUEL').slice(0, 12); this.buy = /^https:\/\/[^\s"'<>]+$/.test(env.TOKEN_BUY_URL ?? '') ? env.TOKEN_BUY_URL : own ? `https://pump.fun/coin/${this.mint}` : COIN.buy; this.cache = null; }
  async rpc(method, params) { const r = await fetch(this.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(9000) }); const d = await r.json().catch(() => null); if (!d || d.error || !r.ok) throw new Error(d?.error?.message ?? `Solana answered ${r.status}`); return d.result; }
  async token() {
    const base = { mint: this.mint, symbol: this.symbol, start: this.start, buy: this.buy, out: this.out }; if (!this.out) return { ...base, live: false };
    if (this.cache && Date.now() - this.cache.at < 30e3) return this.cache;
    try { // burned = supply destroyed on chain, plus anything sent to Solana's incinerator address
      const [s, inc] = await Promise.all([this.rpc('getTokenSupply', [this.mint]), this.rpc('getTokenAccountsByOwner', [INCINERATOR, { mint: this.mint }, { encoding: 'jsonParsed' }])]), supply = Number(s.value.uiAmountString), sent = inc.value.reduce((n, a) => n + Number(a.account.data.parsed.info.tokenAmount.uiAmountString), 0);
      return (this.cache = { ...base, live: true, supply, burned: Math.max(0, this.start - supply) + sent, at: Date.now() });
    } catch (e) { console.error('[token]', e.message); return { ...base, live: false, down: true }; }
  }
  async any(method, params) { try { return await this.rpc(method, params); } catch (e) { const r = await fetch(SPARE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(9000) }), d = await r.json().catch(() => null); if (!d?.result) throw e; return d.result; } }
  // how much of the coin one wallet holds. Kept for a minute
  held = new Map();
  async holding(a) { const h = this.held.get(a); if (h && Date.now() - h.at < 60e3) return h.n; const r = await this.any('getTokenAccountsByOwner', [a, { mint: this.mint }, { encoding: 'jsonParsed' }]), n = r.value.reduce((t, x) => t + Number(x.account.data.parsed.info.tokenAmount.uiAmountString), 0); if (this.held.size > 5000) this.held.clear(); this.held.set(a, { n, at: Date.now() }); return n; }

  // ---- the arena: who holds, what they just did, and the price chart. Each part can fail without taking the others down ----
  async gt(path) { const r = await fetch(GT + path, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`GeckoTerminal answered ${r.status}`); return (await r.json()).data; }
  async market() {
    const pools = await this.gt(`/tokens/${this.mint}/pools`), p = pools.map((x) => x.attributes).sort((a, b) => Number(b.reserve_in_usd) - Number(a.reserve_in_usd))[0]; if (!p) return null; // not trading yet
    const [k, t] = await Promise.all([this.gt(`/pools/${p.address}/ohlcv/minute?aggregate=1&limit=150&currency=usd&token=${this.mint}`).catch(() => null), this.gt(`/pools/${p.address}/trades`).catch(() => null)]);
    return { pools: pools.map((x) => x.attributes.address), cap: Number(p.fdv_usd) || null, day: Number(p.price_change_percentage?.h24) || 0, candles: (k?.attributes.ohlcv_list ?? []).map((c) => c.slice(0, 5).map(Number)).reverse(),
      trades: (t ?? []).slice(0, 120).map(({ attributes: a }) => ({ w: a.tx_from_address, buy: a.kind === 'buy', n: Number(a.kind === 'buy' ? a.to_token_amount : a.from_token_amount), usd: Number(a.volume_in_usd), price: Number(a.kind === 'buy' ? a.price_to_in_usd : a.price_from_in_usd), at: Date.parse(a.block_timestamp), tx: a.tx_hash })).reverse() };
  }
  async holders(skip) {
    const by = new Map(), add = (w, n) => { if (w && n >= 1 && !skip.has(w)) by.set(w, (by.get(w) ?? 0) + n); }; let all = true;
    try { let cursor; for (let i = 0; i < 5; i++) { const r = await this.rpc('getTokenAccounts', { mint: this.mint, limit: 1000, ...(cursor ? { cursor } : {}) }), l = r.token_accounts ?? []; l.forEach((a) => add(a.owner, a.amount / 1e6)); cursor = r.cursor; if (!cursor || l.length < 1000) break; } }
    catch { all = false; by.clear(); // only Helius can list everyone. Any other provider still gives the 20 biggest
      const top = (await this.any('getTokenLargestAccounts', [this.mint])).value, info = (await this.any('getMultipleAccounts', [top.map((a) => a.address), { encoding: 'jsonParsed' }])).value; top.forEach((a, i) => add(info[i]?.data?.parsed?.info?.owner, Number(a.uiAmountString))); }
    const l = [...by].map(([w, n]) => ({ w, n: Math.round(n) })).sort((a, b) => b.n - a.n); return { count: all ? l.length : null, holders: l.slice(0, 80) };
  }
  async arena() {
    if (!this.out) return { out: false, supply: this.start, holders: [], trades: [], candles: [] };
    const c = this.show; if (c && Date.now() - c.at < (c.ok ? 25e3 : 8e3)) return c; if (this.loading) return c ?? this.loading;
    this.loading = (async () => {
      const m = await this.market().catch((e) => { console.error('[arena]', e.message); return undefined; }), pools = m?.pools ?? c?.pools ?? [];
      const h = await this.holders(new Set([...pools, INCINERATOR])).catch((e) => { console.error('[holders]', e.message); return null; }), supply = this.cache?.supply ?? this.start;
      return (this.show = { out: true, mint: this.mint, supply, pools, ok: !!(m && h), at: Date.now(), cap: m?.cap ?? c?.cap ?? null, day: m?.day ?? c?.day ?? 0, candles: m?.candles.length ? m.candles : c?.candles ?? [], trades: m?.trades.length ? m.trades : c?.trades ?? [], holders: h?.holders ?? c?.holders ?? [], count: h ? h.count : c?.count ?? null, down: !h && !c?.holders?.length });
    })().finally(() => { this.loading = null; }); return this.loading;
  }
}
