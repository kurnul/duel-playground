// A small, strict WebSocket server (RFC 6455): text frames only, 16 KB limit, masked clients only.
import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', MAX = 16 * 1024;

export class Socket extends EventEmitter {
  constructor(raw, head) {
    super(); this.raw = raw; this.buf = Buffer.alloc(0); this.parts = []; this.size = 0; this.open = true; this.alive = true;
    raw.setNoDelay(true); raw.setTimeout(0);
    raw.on('data', (d) => this.read(d)); raw.on('close', () => this.gone()); raw.on('error', () => this.gone()); raw.on('end', () => raw.destroy());
    if (head?.length) queueMicrotask(() => this.read(head));
  }
  gone() { if (this.open !== null) { this.open = null; this.emit('close'); } }
  read(d) {
    if (!this.open) return;
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    while (this.open && this.buf.length >= 2) {
      const b = this.buf, fin = b[0] & 128, op = b[0] & 15, masked = b[1] & 128; let n = b[1] & 127, o = 2;
      if (b[0] & 112 || !masked) return this.close(1002);
      if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); o = 4; } else if (n === 127) return this.close(1009);
      if (n > MAX || (op & 8 && (n > 125 || !fin))) return this.close(op & 8 ? 1002 : 1009);
      if (b.length < o + 4 + n) return;
      const mask = b.subarray(o, o + 4), data = Buffer.from(b.subarray(o + 4, o + 4 + n));
      for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
      this.buf = b.subarray(o + 4 + n); this.alive = true;
      if (op === 8) return this.close(1000);
      if (op === 9) { this.frame(10, data); continue; }
      if (op === 10) continue;
      if (op === 2) return this.close(1003);
      if (op === 1 ? this.parts.length : op !== 0 || !this.parts.length) return this.close(1002);
      this.parts.push(data); this.size += n;
      if (this.size > MAX) return this.close(1009);
      if (fin) { const text = Buffer.concat(this.parts).toString('utf8'); this.parts = []; this.size = 0; this.emit('message', text); }
    }
  }
  frame(op, data) {
    if (!this.open || this.raw.destroyed) return;
    const n = data.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 128 | op; x[1] = 127; x.writeBigUInt64BE(BigInt(n), 2); return x; })();
    this.raw.write(Buffer.concat([h, data]));
  }
  get backlog() { return this.raw.writableLength; }
  send(obj) { if (this.backlog > 1 << 20) return this.raw.destroy(); this.frame(1, Buffer.from(JSON.stringify(obj))); }
  close(code = 1000) { if (!this.open) return; const b = Buffer.alloc(2); b.writeUInt16BE(code); this.frame(8, b); this.open = false; this.raw.end(); setTimeout(() => this.raw.destroy(), 1000).unref(); }
  ping() { this.frame(9, Buffer.alloc(0)); }
}
export function accept(req, raw, head) {
  const key = req.headers['sec-websocket-key'];
  if (req.method !== 'GET' || !/websocket/i.test(req.headers.upgrade ?? '') || !key || req.headers['sec-websocket-version'] !== '13') { raw.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return null; }
  raw.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + GUID).digest('base64')}\r\n\r\n`);
  return new Socket(raw, head);
}
