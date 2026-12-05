// Online relay. The game and the phone both connect OUT to this server and share a room code.
//   game  --wss://<server>/game?room=ABC123-->  server  <--wss://<server>/phone?room=ABC123--  phone
// The hosting service (Render, Railway, Fly...) provides HTTPS, so there is no certificate warning.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const phoneHtml = fs.readFileSync(path.join(__dirname, 'phone.html'));

const rooms = new Map();                 // code -> { games:Set<ws>, phone:ws|null }
const clean = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(phoneHtml);
  } else if (pathname === '/health') {
    res.writeHead(200); res.end('ok');
  } else { res.writeHead(404); res.end(); }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 });

server.on('upgrade', (req, socket, head) => {
  const u = new URL(req.url, 'http://x');
  const role = u.pathname === '/game' ? 'game' : u.pathname === '/phone' ? 'phone' : null;
  if (!role) { socket.destroy(); return; }
  const code = clean(u.searchParams.get('room'));
  wss.handleUpgrade(req, socket, head, (ws) => {
    if (!code) { ws.close(4000, 'room required'); return; }
    attach(ws, role, code);
  });
});

const send = (ws, str) => { if (ws && ws.readyState === 1) ws.send(str); };

function attach(ws, role, code) {
  let room = rooms.get(code);
  if (!room) { room = { games: new Set(), phone: null }; rooms.set(code, room); }
  const status = () => JSON.stringify({ type: 'status', phone: !!room.phone });
  const toGames = (str) => room.games.forEach((g) => send(g, str));
  const cleanup = () => { if (!room.games.size && !room.phone) rooms.delete(code); };

  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  if (role === 'game') {
    room.games.add(ws);
    send(ws, status());
    ws.on('message', (d) => send(room.phone, d.toString()));        // e.g. "vibrate"
    ws.on('close', () => { room.games.delete(ws); cleanup(); });
  } else {
    if (room.phone && room.phone !== ws) { try { room.phone.close(); } catch {} }
    room.phone = ws;
    toGames(status());
    ws.on('message', (d) => toGames(d.toString()));                 // sensor samples, "calibrate"
    ws.on('close', () => { if (room.phone === ws) { room.phone = null; toGames(status()); } cleanup(); });
  }
}

// keep connections alive through the host's proxy and drop dead ones
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    try { ws.ping(); } catch {}
  });
}, 25000);

server.listen(PORT, () => console.log('🏏 cloud relay listening on port ' + PORT));
