// A bare test client: a guest account plus a socket. Used only by the tests.
export class Client {
  static async make(port) {
    const c = new Client(); c.port = port; c.base = `http://localhost:${port}`; c.log = []; c.wait = []; c.handlers = [];
    const r = await fetch(`${c.base}/api/guest`, { method: 'POST', headers: { origin: c.base } }); c.cookie = r.headers.get('set-cookie').split(';')[0]; c.user = (await r.json()).user; await c.connect(); return c;
  }
  connect() {
    return new Promise((ok, no) => {
      const ws = new WebSocket(`ws://localhost:${this.port}/ws`, { headers: { cookie: this.cookie, origin: this.base } }); this.ws = ws;
      ws.onmessage = (e) => { const m = JSON.parse(e.data); this.log.push(m); this.wait = this.wait.filter((w) => !(w.f(m) && (w.ok(m), true))); this.handlers.forEach((h) => h(m)); if (m.t === 'hello') ok(this); };
      ws.onerror = no; ws.onclose = (e) => { this.closed = e.code; };
    });
  }
  send(t, x = {}) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ t, ...x })); }
  g(k, x = {}) { this.send('g', { k, ...x }); }
  next(f, ms = 20000, what = '') { const g = typeof f === 'string' ? (m) => m.t === f : f; return new Promise((ok, no) => { const t = setTimeout(() => no(new Error(`timed out waiting for ${what || f}`)), ms); this.wait.push({ f: g, ok: (m) => { clearTimeout(t); ok(m); } }); }); }
  async api(path, body) { const r = await fetch(this.base + path, body ? { method: 'POST', headers: { origin: this.base, cookie: this.cookie, 'content-type': 'application/json' }, body: JSON.stringify(body) } : { headers: { cookie: this.cookie } }); return { status: r.status, body: await r.json() }; }
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function pair(port, game) {
  const [a, b] = await Promise.all([Client.make(port), Client.make(port)]);
  const fa = a.next('found'), fb = b.next('found'); a.send('queue', { games: [game] }); b.send('queue', { games: [game] });
  const [ma, mb] = await Promise.all([fa, fb]); a.seat = ma.m.seat; b.seat = mb.m.seat; a.mid = b.mid = ma.m.id; return [a, b];
}
export async function begin(two) { const s = two.map((c) => c.next('start')); two.forEach((c) => c.send('ready', { id: c.mid })); const got = await Promise.all(s); two.forEach((c, i) => { c.first = got[i].s; }); return got; }
