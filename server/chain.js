// Reads Solana and passes on transactions players signed in their own browser. The server never holds a key.
import { createPublicKey, verify } from 'node:crypto';
const AB = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function b58dec(s) { if (typeof s !== 'string' || s.length > 100 || !/^[1-9A-HJ-NP-Za-km-z]+$/.test(s)) return null; const o = [0]; for (const ch of s) { let c = AB.indexOf(ch); for (let i = 0; i < o.length; i++) { c += o[i] * 58; o[i] = c & 255; c >>= 8; } while (c) { o.push(c & 255); c >>= 8; } } let z = 0; while (s[z] === '1') z++; while (o.length && o.at(-1) === 0) o.pop(); return Buffer.from([...Array(z).fill(0), ...o.reverse()]); }
export const isKey = (s) => b58dec(s)?.length === 32;
export function signedBy(address, text, sig64) { try { const k = b58dec(address), sig = Buffer.from(String(sig64), 'base64'); if (k?.length !== 32 || sig.length !== 64) return false; return verify(null, Buffer.from(text), createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), k]), format: 'der', type: 'spki' }), sig); } catch { return false; } }
export class Chain {
  constructor(env = process.env) { this.url = env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'; this.mint = isKey(env.TOKEN_MINT) ? env.TOKEN_MINT : null; this.symbol = (env.TOKEN_SYMBOL || 'DUEL').slice(0, 12); }
  async rpc(method, params) { const r = await fetch(this.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(9000) }); const d = await r.json().catch(() => null); if (!d || d.error || !r.ok) throw new Error(d?.error?.message ?? `Solana answered ${r.status}`); return d.result; }
  token() { return { mint: this.mint, symbol: this.symbol }; }
}
