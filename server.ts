import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  createInitialSimulation,
  stepSimulation,
} from './src/game/engine.ts';
import type { PitchId } from './src/game/pitches.ts';
import type {
  GameSoundEvent,
  InputState,
  OnlineRoomState,
  OnlineRoomSummary,
  SimulationState,
  TeamId,
} from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createEmptyInput(): InputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    passPressed: false,
    shootHeld: false,
    shootReleased: false,
    bicicletaPressed: false,
    ruletaPressed: false,
    sombreritoPressed: false,
    joyX: 0,
    joyY: 0,
  };
}

interface ClientMeta {
  ws: WebSocket;
  roomCode: string | null;
  side: 'HOME' | 'AWAY' | null;
}

interface Room {
  code: string;
  host: ClientMeta;
  guest: ClientMeta | null;
  hostName: string;
  guestName: string | null;
  homeTeam: TeamId;
  awayTeam: TeamId;
  pitchId: PitchId;
  duration: number;
  status: 'WAITING' | 'PLAYING' | 'GOAL_CELEBRATION' | 'GAME_OVER';
  sim: SimulationState | null;
  homeInput: InputState;
  awayInput: InputState;
  timer: NodeJS.Timeout | null;
  lastTickMs: number;
}

const rooms = new Map<string, Room>();
const clients = new Set<ClientMeta>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendJson(ws: WebSocket | null | undefined, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function toRoomSummary(room: Room): OnlineRoomSummary {
  return {
    code: room.code,
    hostName: room.hostName,
    homeTeam: room.homeTeam,
    pitchId: room.pitchId,
    duration: room.duration,
    playerCount: room.guest ? 2 : 1,
    status: room.status === 'GOAL_CELEBRATION' ? 'PLAYING' : room.status,
  };
}

function toRoomState(room: Room, side: 'HOME' | 'AWAY'): OnlineRoomState {
  return {
    code: room.code,
    hostName: room.hostName,
    guestName: room.guestName,
    homeTeam: room.homeTeam,
    awayTeam: room.awayTeam,
    pitchId: room.pitchId,
    duration: room.duration,
    status: room.status,
    mySide: side,
  };
}

function getWaitingRooms(): OnlineRoomSummary[] {
  const list: OnlineRoomSummary[] = [];
  for (const r of rooms.values()) {
    if (r.status === 'WAITING' && !r.guest) {
      list.push(toRoomSummary(r));
    }
  }
  return list;
}

function broadcastRoomList() {
  const list = getWaitingRooms();
  for (const c of clients) {
    if (!c.roomCode) {
      sendJson(c.ws, { type: 'room:list', rooms: list });
    }
  }
}

function broadcastRoomUpdate(room: Room) {
  sendJson(room.host.ws, { type: 'room:updated', room: toRoomState(room, 'HOME') });
  if (room.guest) {
    sendJson(room.guest.ws, { type: 'room:updated', room: toRoomState(room, 'AWAY') });
  }
}

function stopRoomLoop(room: Room) {
  if (room.timer) {
    clearInterval(room.timer);
    room.timer = null;
  }
}

function startRoomMatch(room: Room) {
  stopRoomLoop(room);
  room.sim = createInitialSimulation(
    room.homeTeam,
    room.awayTeam,
    room.duration,
    room.pitchId
  );
  room.homeInput = createEmptyInput();
  room.awayInput = createEmptyInput();
  room.status = 'PLAYING';
  room.lastTickMs = Date.now();

  const startPayload = (side: 'HOME' | 'AWAY') => ({
    type: 'game:start',
    room: toRoomState(room, side),
    sim: room.sim,
  });

  sendJson(room.host.ws, startPayload('HOME'));
  if (room.guest) {
    sendJson(room.guest.ws, startPayload('AWAY'));
  }

  room.timer = setInterval(() => {
    if (!room.sim) return;
    const now = Date.now();
    const dt = (now - room.lastTickMs) / 1000;
    room.lastTickMs = now;

    const { status, events } = stepSimulation(
      room.sim,
      room.homeInput,
      'NORMAL',
      dt,
      room.awayInput
    );

    // Clear one-shot edge flags after stepping
    room.homeInput.passPressed = false;
    room.homeInput.shootReleased = false;
    room.homeInput.bicicletaPressed = false;
    room.homeInput.ruletaPressed = false;
    room.homeInput.sombreritoPressed = false;

    room.awayInput.passPressed = false;
    room.awayInput.shootReleased = false;
    room.awayInput.bicicletaPressed = false;
    room.awayInput.ruletaPressed = false;
    room.awayInput.sombreritoPressed = false;

    if (status === 'GOAL_SCORED') {
      room.status = 'GOAL_CELEBRATION';
    } else if (status === 'TIME_UP') {
      room.status = 'GAME_OVER';
      stopRoomLoop(room);
    } else {
      room.status = 'PLAYING';
    }

    const compactState = {
      type: 'game:state',
      status: room.status,
      events: events as GameSoundEvent[],
      state: {
        players: room.sim.players,
        ball: room.sim.ball,
        activeHomeId: room.sim.activeHomeId,
        activeAwayId: room.sim.activeAwayId,
        shotChargeHome: room.sim.shotChargeHome,
        shotChargeAway: room.sim.shotChargeAway,
        timeRemaining: room.sim.timeRemaining,
        stats: room.sim.stats,
        callouts: room.sim.callouts,
        particles: room.sim.particles,
        netRippleLeft: room.sim.netRippleLeft,
        netRippleRight: room.sim.netRippleRight,
        cameraShake: room.sim.cameraShake,
        goalFreezeTimer: room.sim.goalFreezeTimer,
        crowdExcitement: room.sim.crowdExcitement,
      },
    };

    sendJson(room.host.ws, compactState);
    if (room.guest) {
      sendJson(room.guest.ws, compactState);
    }
  }, 33);
}

function leaveRoom(client: ClientMeta) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  const side = client.side;
  client.side = null;
  if (!room) return;

  if (side === 'HOME') {
    stopRoomLoop(room);
    if (room.guest) {
      room.guest.roomCode = null;
      room.guest.side = null;
      sendJson(room.guest.ws, {
        type: 'room:closed',
        reason: 'El anfitrión salió de la sala.',
      });
    }
    rooms.delete(room.code);
  } else if (side === 'AWAY') {
    stopRoomLoop(room);
    room.guest = null;
    room.guestName = null;
    room.sim = null;
    room.status = 'WAITING';
    sendJson(room.host.ws, {
      type: 'room:opponent_left',
      room: toRoomState(room, 'HOME'),
    });
  }
  broadcastRoomList();
}

async function startServer() {
  const app = express();
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const client: ClientMeta = { ws, roomCode: null, side: null };
    clients.add(client);

    sendJson(ws, { type: 'room:list', rooms: getWaitingRooms() });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:list') {
        sendJson(ws, { type: 'room:list', rooms: getWaitingRooms() });
        return;
      }

      if (type === 'room:create') {
        leaveRoom(client);
        const code = generateRoomCode();
        const hostName = String(msg.hostName || 'Jugador 1').slice(0, 16).trim() || 'Jugador 1';
        const homeTeam = (msg.homeTeam as TeamId) || 'tigres';
        const awayTeam: TeamId = homeTeam === 'celeste' ? 'furia' : 'celeste';
        const pitchId = (msg.pitchId as PitchId) || 'potrero';
        const duration = Number(msg.duration) || 120;

        const room: Room = {
          code,
          host: client,
          guest: null,
          hostName,
          guestName: null,
          homeTeam,
          awayTeam,
          pitchId,
          duration,
          status: 'WAITING',
          sim: null,
          homeInput: createEmptyInput(),
          awayInput: createEmptyInput(),
          timer: null,
          lastTickMs: Date.now(),
        };
        rooms.set(code, room);
        client.roomCode = code;
        client.side = 'HOME';
        sendJson(ws, { type: 'room:joined', room: toRoomState(room, 'HOME') });
        broadcastRoomList();
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '').toUpperCase().trim();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `No existe la sala "${code}".` });
          return;
        }
        if (room.guest || room.status !== 'WAITING') {
          sendJson(ws, { type: 'room:error', message: 'La sala ya está llena o en juego.' });
          return;
        }

        leaveRoom(client);
        const guestName = String(msg.guestName || 'Jugador 2').slice(0, 16).trim() || 'Jugador 2';
        let awayTeam = (msg.awayTeam as TeamId) || 'celeste';
        if (awayTeam === room.homeTeam) {
          awayTeam = room.homeTeam === 'celeste' ? 'furia' : 'celeste';
        }

        room.guest = client;
        room.guestName = guestName;
        room.awayTeam = awayTeam;
        client.roomCode = room.code;
        client.side = 'AWAY';

        sendJson(ws, { type: 'room:joined', room: toRoomState(room, 'AWAY') });
        broadcastRoomUpdate(room);
        broadcastRoomList();
        return;
      }

      if (type === 'room:update_config') {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.status !== 'WAITING') return;

        if (client.side === 'HOME') {
          if (msg.homeTeam) room.homeTeam = msg.homeTeam as TeamId;
          if (msg.pitchId) room.pitchId = msg.pitchId as PitchId;
          if (msg.duration) room.duration = Number(msg.duration);
          if (room.awayTeam === room.homeTeam) {
            room.awayTeam = room.homeTeam === 'celeste' ? 'furia' : 'celeste';
          }
        } else if (client.side === 'AWAY') {
          if (msg.awayTeam && msg.awayTeam !== room.homeTeam) {
            room.awayTeam = msg.awayTeam as TeamId;
          }
        }
        broadcastRoomUpdate(room);
        broadcastRoomList();
        return;
      }

      if (type === 'room:start' || type === 'room:rematch') {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || !room.guest) return;
        if (client.side !== 'HOME' && type === 'room:start') return;
        startRoomMatch(room);
        broadcastRoomList();
        return;
      }

      if (type === 'room:leave') {
        leaveRoom(client);
        return;
      }

      if (type === 'player:input') {
        if (!client.roomCode || !client.side) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const incoming = msg.input as Partial<InputState> | undefined;
        if (!incoming) return;

        const target = client.side === 'HOME' ? room.homeInput : room.awayInput;
        target.up = Boolean(incoming.up);
        target.down = Boolean(incoming.down);
        target.left = Boolean(incoming.left);
        target.right = Boolean(incoming.right);
        target.sprint = Boolean(incoming.sprint);
        target.shootHeld = Boolean(incoming.shootHeld);
        target.joyX = Number(incoming.joyX) || 0;
        target.joyY = Number(incoming.joyY) || 0;

        // Preserve edge triggers until next physics tick consumes them
        if (incoming.passPressed) target.passPressed = true;
        if (incoming.shootReleased) target.shootReleased = true;
        if (incoming.bicicletaPressed) target.bicicletaPressed = true;
        if (incoming.ruletaPressed) target.ruletaPressed = true;
        if (incoming.sombreritoPressed) target.sombreritoPressed = true;
      }
    });

    ws.on('close', () => {
      leaveRoom(client);
      clients.delete(client);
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
