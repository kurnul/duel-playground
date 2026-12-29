// Finds a coin on pump.fun by itself, with no outside service: works out where its price account must be, then reads it.
import { createHash } from 'node:crypto';
const AB = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', P = 2n ** 255n - 19n, mod = (a) => ((a % P) + P) % P;
const pow = (b, e) => { let r = 1n; for (b = mod(b); e > 0n; e >>= 1n) { if (e & 1n) r = r * b % P; b = b * b % P; } return r; }, D = mod(-121665n * pow(121666n, P - 2n));
export function b58enc(b) { let n = BigInt(`0x${Buffer.from(b).toString('hex') || '0'}`), s = ''; while (n) { s = AB[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x) break; s = `1${s}`; } return s; }
// is this a real public key? Program accounts are always at addresses that are not
function onCurve(b) { const y = mod(BigInt(`0x${Buffer.from(b).reverse().toString('hex')}`) & (2n ** 255n - 1n)), yy = y * y % P, xx = mod(yy - 1n) * pow(D * yy + 1n, P - 2n) % P; return xx === 0n || pow(xx, (P - 1n) / 2n) === 1n; }
export function pda(seeds, program) { for (let n = 255; n >= 0; n--) { const h = createHash('sha256'); for (const s of [...seeds, Buffer.from([n]), program, Buffer.from('ProgramDerivedAddress')]) h.update(s); const a = h.digest(); if (!onCurve(a)) return b58enc(a); } return null; }
export const PUMP = '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P';
// what the price account says. cap is in SOL. done means the coin has moved on to a normal pool
export function readCurve(acc) {
  if (!acc || acc.owner !== PUMP) return null; const b = Buffer.from(acc.data[0], 'base64'); if (b.length < 49) return null;
  const coins = Number(b.readBigUInt64LE(8)), sol = Number(b.readBigUInt64LE(16)), supply = Number(b.readBigUInt64LE(40)) / 1e6; return { done: b[48] === 1, supply, price: coins && sol ? sol / 1e9 / (coins / 1e6) : 0 };
}
