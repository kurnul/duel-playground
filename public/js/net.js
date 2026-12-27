// The live connection: reconnects by itself and keeps a shared clock with the server.
const subs = new Set(); let ws, tries = 0, wanted = false, offset = 0, best = Infinity, beat, timer;
export const net = {
  up: false, rtt: 0,
  on(f) { subs.add(f); },
  now: () => Date.now() + offset,
  send(t, x = {}) { if (ws?.readyState === 1) { ws.send(JSON.stringify({ t, ...x })); return true; } return false; },
  start() { wanted = true; if (!ws || ws.readyState > 1) dial(); },
  // hosts may cut a connection after a few minutes, so each search starts on a fresh one
  fresh() { wanted = true; const o = ws; if (o) { o.onclose = o.onmessage = null; o.close(); } net.up = false; clearInterval(beat); dial(); },
  stop() { wanted = false; clearTimeout(timer); net.up = false; clearInterval(beat); if (ws) { ws.onmessage = ws.onclose = null; ws.close(); ws = null; } },
};
// progress signed by the server, carried along so any server can pick it up
const keep = (s) => { if (s) document.cookie = `dps=${s}; path=/; max-age=31536000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`; };
const tell = (m) => subs.forEach((f) => f(m));
function ping() { net.send('ping', { c: performance.now() }); }
function dial() {
  clearTimeout(timer); best = Infinity;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); const mine = ws;
  ws.onopen = () => { for (let i = 0; i < 5; i++) setTimeout(ping, i * 160); clearInterval(beat); beat = setInterval(ping, 4000); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'pong') { const rtt = performance.now() - m.c; net.rtt = net.rtt ? net.rtt * 0.7 + rtt * 0.3 : rtt; if (rtt <= best + 4) { best = Math.min(best, rtt); offset = m.now + rtt / 2 - Date.now(); } else best += 1; return; }
    if (m.t === 'hello') { tries = 0; net.up = true; if (best === Infinity) offset = m.stats.now - Date.now(); }
    keep(m.save); tell(m);
  };
  ws.onclose = (e) => {
    if (mine !== ws) return; clearInterval(beat); const was = net.up; net.up = false;
    if (e.code === 4001 || e.code === 4003) { wanted = false; tell({ t: 'elsewhere', code: e.code }); return; }
    if (was) tell({ t: 'down' }); else if (tries === 2) tell({ t: 'lost' }); if (wanted) timer = setTimeout(dial, Math.min(8000, 350 * 1.7 ** tries++) * (0.8 + Math.random() * 0.4));
  };
}
addEventListener('online', () => { if (wanted && !net.up) dial(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && wanted && (!ws || ws.readyState > 1)) dial(); });
export async function api(path, body) {
  let r; try { r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Error('No connection. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error ?? 'Something went wrong. Try again.'); keep(d.save); if (path === '/api/logout') document.cookie = 'dps=; path=/; max-age=0'; return d;
}
