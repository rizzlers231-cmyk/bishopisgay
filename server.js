// GILLAGUNZ server: serves the game and relays multiplayer messages over WebSocket.
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');

const PUB = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.glb': 'model/gltf-binary',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.txt': 'text/plain' };

const server = http.createServer((req, res) => {
  if (req.url === '/healthz') { res.writeHead(200); return res.end('ok'); }
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const f = path.normalize(path.join(PUB, u));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    const ext = path.extname(f);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600' });
    res.end(buf);
  });
});

const MAX_PLAYERS = 16, TOPICS = new Set(['shot', 'hit', 'frag']);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
const clients = new Map();
let nextId = 1, dirty = false;

const num = v => (Number.isFinite(+v) ? +v : 0);
function cleanPresence(d) {
  return { in: d.in ? 1 : 0, n: String(d.n || 'Player').slice(0, 14), x: num(d.x), y: num(d.y), z: num(d.z),
    yw: num(d.yw), pt: num(d.pt), w: num(d.w) | 0, a: d.a === 0 ? 0 : 1, k: num(d.k) | 0, dd: num(d.dd) | 0 };
}

wss.on('connection', ws => {
  if (clients.size >= MAX_PLAYERS) { ws.close(1013, 'server full'); return; }
  const id = 'p' + (nextId++).toString(36) + Math.random().toString(36).slice(2, 5);
  const c = { ws, presence: {}, tokens: 120, alive: true };
  clients.set(id, c);
  ws.send(JSON.stringify({ t: 'hello', id }));
  dirty = true;
  ws.on('pong', () => { c.alive = true; });
  ws.on('message', raw => {
    if (--c.tokens < 0) return;               // simple rate limit
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'presence' && m.d && typeof m.d === 'object') { c.presence = cleanPresence(m.d); dirty = true; }
    else if (m.t === 'emit' && TOPICS.has(m.topic)) {
      const out = JSON.stringify({ t: 'ev', topic: m.topic, peer: id, data: m.data });
      for (const [pid, o] of clients) if (pid !== id && o.ws.readyState === 1) o.ws.send(out);
    }
  });
  ws.on('close', () => { clients.delete(id); dirty = true; });
});

setInterval(() => {                           // push the player list at 20 Hz when something changed
  if (!dirty) return; dirty = false;
  const msg = JSON.stringify({ t: 'peers', peers: [...clients].map(([peer, c]) => ({ peer, presence: c.presence })) });
  for (const c of clients.values()) if (c.ws.readyState === 1) c.ws.send(msg);
}, 50);
setInterval(() => { for (const c of clients.values()) c.tokens = Math.min(120, c.tokens + 60); }, 1000);
setInterval(() => {                           // drop dead connections
  for (const [id, c] of clients) { if (!c.alive) { c.ws.terminate(); clients.delete(id); dirty = true; continue; } c.alive = false; c.ws.ping(); }
}, 30000);

server.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('GILLAGUNZ on port ' + (process.env.PORT || 3000)));
