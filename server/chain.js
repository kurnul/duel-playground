// Reads Solana and passes on transactions players signed in their own browser. The server never holds a key.
import { createPublicKey, verify } from 'node:crypto';
const AB = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', INCINERATOR = '1nc1nerator11111111111111111111111111111111';
export function b58dec(s) { if (typeof s !== 'string' || s.length > 100 || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(s)) return null; const o = [0]; for (const ch of s) { let c = AB.indexOf(ch); for (let i = 0; i < o.length; i++) { c += o[i] * 58; o[i] = c & 255; c >>= 8; } while (c) { o.push(c & 255); c >>= 8; } } let z = 0; while (s[z] === '1') z++; while (o.length && o.at(-1) === 0) o.pop(); return Buffer.from([...Array(z).fill(0), ...o.reverse()]); }
export const isKey = (s) => b58dec(s)?.length === 32;
export function signedBy(address, text, sig64) { try { const k = b58dec(address), sig = Buffer.from(String(sig64), 'base64'); if (k?.length !== 32 || sig.length !== 64) return false; return verify(null, Buffer.from(text), createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), k]), format: 'der', type: 'spki' }), sig); } catch { return false; } }
// The Duel Park coin. The address is public before launch; the Buy buttons already go to its page. Flip released to true on launch day to drop the not released note and start the burn score.
export const COIN = { mint: 'parkt3tyLFdYYCNVvAYQRJ8gBgpkoykVsEq1xBmWuco', buy: 'https://pump.fun/coin/parkt3tyLFdYYCNVvAYQRJ8gBgpkoykVsEq1xBmWuco', released: false };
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
}
