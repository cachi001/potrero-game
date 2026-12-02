import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager } from './src/server/rooms.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cada conexión tiene un id; las salas trabajan con ese id (ver src/server/rooms.ts).
const sockets = new Map<string, WebSocket>();
let nextClientId = 1;

function sendJson(clientId: string, payload: unknown) {
  const ws = sockets.get(clientId);
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
}

const manager = new RoomManager(sendJson, () => broadcastRoomList());

function broadcastRoomList() {
  const rooms = manager.summaries();
  for (const id of sockets.keys()) {
    if (!manager.roomOf(id)) sendJson(id, { type: 'room:list', rooms });
  }
}

async function startServer() {
  const app = express();
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: manager.rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', perMessageDeflate: false });

  wss.on('connection', (ws, req) => {
    // Sin agrupar paquetes chicos (Nagle): cada mensaje sale al instante.
    req.socket.setNoDelay(true);
    const clientId = `c${nextClientId++}`;
    sockets.set(clientId, ws);
    sendJson(clientId, { type: 'room:list', rooms: manager.summaries() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      switch (String(msg.type || '')) {
        case 'room:list':
          sendJson(clientId, { type: 'room:list', rooms: manager.summaries() });
          break;
        case 'room:create':
          manager.create(clientId, msg.name, {
            mode: msg.mode,
            homeTeam: msg.homeTeam,
            awayTeam: msg.awayTeam,
            pitchId: msg.pitchId,
            duration: msg.duration,
          });
          break;
        case 'room:join':
          manager.join(clientId, msg.code, msg.name);
          break;
        case 'room:take_slot':
          manager.takeSlot(clientId, msg.side, msg.index);
          break;
        case 'room:update_config':
          manager.updateConfig(clientId, {
            mode: msg.mode,
            homeTeam: msg.homeTeam,
            awayTeam: msg.awayTeam,
            pitchId: msg.pitchId,
            duration: msg.duration,
          });
          break;
        case 'room:start':
        case 'room:rematch':
          manager.start(clientId);
          break;
        case 'room:kickoff':
          manager.kickoffNow(clientId);
          break;
        case 'room:switch_team':
          manager.switchTeam(clientId);
          break;
        case 'room:leave':
          manager.leave(clientId);
          sendJson(clientId, { type: 'room:list', rooms: manager.summaries() });
          break;
        case 'player:input':
          manager.input(clientId, msg.input);
          break;
      }
    });

    ws.on('close', () => {
      manager.leave(clientId);
      sockets.delete(clientId);
    });
  });

  const distPath = fs.existsSync(path.resolve(__dirname, 'dist'))
    ? path.resolve(__dirname, 'dist')
    : path.resolve(process.cwd(), 'dist');

  const isDev =
    process.env.NODE_ENV !== 'production' &&
    (process.env.npm_lifecycle_event === 'dev' ||
      process.execArgv.some((arg) => arg.includes('tsx')) ||
      process.argv.some((arg) => arg.includes('tsx')));

  if (!isDev) {
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      app.get('/', (_req, res) => {
        res.status(200).send('Potrero 5 server ready');
      });
    }
  } else {
    let viteHandler: ((req: express.Request, res: express.Response, next: express.NextFunction) => void) | null = null;
    app.use((req, res, next) => {
      if (viteHandler) {
        viteHandler(req, res, next);
      } else {
        next();
      }
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    viteHandler = vite.middlewares;
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Potrero 5 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
