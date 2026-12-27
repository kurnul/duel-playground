// Runs at build time. Makes the key that signs players' saved progress, and reuses the last one when the build cache still has it.
import { randomBytes } from 'node:crypto'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const cache = 'node_modules/.cache/duel-park'; let key; try { key = readFileSync(`${cache}/save-key`, 'utf8').trim(); } catch {}
if (!/^[0-9a-f]{64}$/.test(key ?? '')) { key = randomBytes(32).toString('hex'); console.log('new save key'); } else console.log('kept the save key');
mkdirSync(cache, { recursive: true }); mkdirSync('data', { recursive: true }); writeFileSync(`${cache}/save-key`, key); writeFileSync('data/save-key.txt', key);
