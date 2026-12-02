// Salas online: personas, lugares por equipo y posición, anfitrión y partido.
// No sabe nada de WebSockets: recibe pedidos por id de cliente y responde con `send`.
// Así se puede testear sin red (tests/rooms.test.ts).

import {
  addHumanPlayer,
  clearInputEdges,
  endWarmup,
  controlledPlayer,
  createEmptyInput,
  createInitialSimulation,
  humansPerTeam,
  isHumanPlayer,
  mergeInputEdges,
  moveController,
  removeHumanPlayer,
  sanitizeInput,
  stepSimulation,
  switchTeam as engineSwitchTeam,
  teamSize,
} from '../game/engine.ts';
import { PITCHES, type PitchId } from '../game/pitches.ts';
import { TEAMS } from '../game/teams.ts';
import type {
  GameMode,
  GameSoundEvent,
  InputState,
  OnlineRoomState,
  OnlineRoomSummary,
  SimulationState,
  TeamId,
  TeamSide,
} from '../game/types.ts';

export type RoomStatus = 'WAITING' | 'PLAYING' | 'GOAL_CELEBRATION' | 'GAME_OVER';

interface Member {
  id: string;
  name: string;
  joinedAt: number;
}

export interface Room {
  code: string;
  hostId: string;
  mode: GameMode;
  homeTeam: TeamId;
  awayTeam: TeamId;
  pitchId: PitchId;
  duration: number;
  status: RoomStatus;
  members: Map<string, Member>;
  slots: Record<TeamSide, (string | null)[]>;
  sim: SimulationState | null;
  inputs: Map<string, InputState>;
  timer: ReturnType<typeof setTimeout> | null;
  lastTickMs: number;
}

export interface RoomConfig {
  mode?: unknown;
  homeTeam?: unknown;
  awayTeam?: unknown;
  pitchId?: unknown;
  duration?: unknown;
}

const MODES: GameMode[] = ['1v1', '3v3', '5v5'];
const SIDES: TeamSide[] = ['HOME', 'AWAY'];
// Simulación y envío a 60 Hz: menos retraso entre lo que apretás y lo que ves.
const TICK_MS = 16;

/** Redondea para que el JSON pese menos (décimas alcanzan para dibujar). */
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function roomCapacity(mode: GameMode): number {
  return humansPerTeam(mode) * 2;
}

function cleanName(raw: unknown, fallback: string): string {
  const name = String(raw ?? '').slice(0, 16).trim();
  return name || fallback;
}

function isTeamId(v: unknown): v is TeamId {
  return typeof v === 'string' && v in TEAMS;
}

function isPitchId(v: unknown): v is PitchId {
  return typeof v === 'string' && v in PITCHES;
}

function isMode(v: unknown): v is GameMode {
  return typeof v === 'string' && (MODES as string[]).includes(v);
}

function cleanDuration(v: unknown, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(60, Math.min(600, Math.round(n)));
}

/** Orden en que se llenan los lugares al entrar: primero los de campo (de adelante hacia atrás), el arco al final. */
function preferredSlotOrder(size: number): number[] {
  const order: number[] = [];
  for (let i = size - 1; i >= 1; i--) order.push(i);
  order.push(0);
  return order;
}

function compactPlayer(p: SimulationState['players'][number]) {
  return { ...p, x: round1(p.x), y: round1(p.y), vx: round1(p.vx), vy: round1(p.vy), facing: Math.round(p.facing * 100) / 100 };
}

function compactBall(b: SimulationState['ball']) {
  return { ...b, trail: [], x: round1(b.x), y: round1(b.y), z: round1(b.z), vx: round1(b.vx), vy: round1(b.vy), vz: round1(b.vz) };
}

export class RoomManager {
  readonly rooms = new Map<string, Room>();
  private clientRoom = new Map<string, string>();
  private clock = 0;

  constructor(
    private send: (clientId: string, payload: unknown) => void,
    private onLobbyChange: () => void = () => {},
    private autoTick = true
  ) {}

  roomOf(clientId: string): Room | undefined {
    const code = this.clientRoom.get(clientId);
    return code ? this.rooms.get(code) : undefined;
  }

  // ---------- Vistas ----------

  view(room: Room, youId: string): OnlineRoomState {
    const slotView = (side: TeamSide) =>
      room.slots[side].map((id) => {
        const m = id ? room.members.get(id) : undefined;
        return m ? { id: m.id, name: m.name } : null;
      });
    return {
      code: room.code,
      youId,
      hostId: room.hostId,
      mode: room.mode,
      homeTeam: room.homeTeam,
      awayTeam: room.awayTeam,
      pitchId: room.pitchId,
      duration: room.duration,
      status: room.status,
      members: [...room.members.values()].map((m) => ({ id: m.id, name: m.name })),
      slots: { HOME: slotView('HOME'), AWAY: slotView('AWAY') },
    };
  }

  summaries(): OnlineRoomSummary[] {
    const list: OnlineRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      const capacity = roomCapacity(room.mode);
      if (room.members.size >= capacity) continue;
      list.push({
        code: room.code,
        hostName: room.members.get(room.hostId)?.name ?? '—',
        mode: room.mode,
        homeTeam: room.homeTeam,
        awayTeam: room.awayTeam,
        pitchId: room.pitchId,
        duration: room.duration,
        playerCount: room.members.size,
        capacity,
        status: room.status === 'GOAL_CELEBRATION' ? 'PLAYING' : room.status,
      });
    }
    return list;
  }

  private broadcastRoom(room: Room) {
    for (const m of room.members.values()) {
      this.send(m.id, { type: 'room:state', room: this.view(room, m.id) });
    }
  }

  private error(clientId: string, message: string): string {
    this.send(clientId, { type: 'room:error', message });
    return message;
  }

  // ---------- Lugares ----------

  private membersOn(room: Room, side: TeamSide): number {
    return room.slots[side].filter((id) => id !== null).length;
  }

  private sideOf(room: Room, clientId: string): TeamSide | null {
    for (const side of SIDES) if (room.slots[side].includes(clientId)) return side;
    return null;
  }

  private clearSlot(room: Room, clientId: string) {
    for (const side of SIDES) {
      room.slots[side] = room.slots[side].map((id) => (id === clientId ? null : id));
    }
  }

  /** Lugar libre para alguien nuevo: en el equipo con menos personas (respetando el cupo del modo). */
  private findFreeSlot(room: Room): { side: TeamSide; index: number } | null {
    const perTeam = humansPerTeam(room.mode);
    const sides = [...SIDES].sort((a, b) => this.membersOn(room, a) - this.membersOn(room, b));
    for (const side of sides) {
      if (this.membersOn(room, side) >= perTeam) continue;
      for (const index of preferredSlotOrder(room.slots[side].length)) {
        if (room.slots[side][index] === null) return { side, index };
      }
    }
    return null;
  }

  private playerIdForSlot(room: Room, side: TeamSide, index: number): string | null {
    if (!room.sim) return null;
    const team = room.sim.players.filter((p) => p.teamSide === side);
    return team[index]?.id ?? null;
  }

  // ---------- Pedidos ----------

  create(clientId: string, rawName: unknown, config: RoomConfig = {}): string | null {
    this.leave(clientId);
    const mode = isMode(config.mode) ? config.mode : '1v1';
    const homeTeam = isTeamId(config.homeTeam) ? config.homeTeam : 'tigres';
    let awayTeam = isTeamId(config.awayTeam) ? config.awayTeam : 'celeste';
    if (awayTeam === homeTeam) awayTeam = homeTeam === 'celeste' ? 'furia' : 'celeste';
    const size = teamSize(mode);
    const room: Room = {
      code: this.newCode(),
      hostId: clientId,
      mode,
      homeTeam,
      awayTeam,
      pitchId: isPitchId(config.pitchId) ? config.pitchId : 'potrero',
      duration: cleanDuration(config.duration, 120),
      status: 'WAITING',
      members: new Map(),
      slots: { HOME: Array(size).fill(null), AWAY: Array(size).fill(null) },
      sim: null,
      inputs: new Map(),
      timer: null,
      lastTickMs: 0,
    };
    this.rooms.set(room.code, room);
    room.members.set(clientId, { id: clientId, name: cleanName(rawName, 'Jugador 1'), joinedAt: this.clock++ });
    room.slots.HOME[size - 1] = clientId;
    this.clientRoom.set(clientId, room.code);
    this.broadcastRoom(room);
    this.onLobbyChange();
    return null;
  }

  join(clientId: string, rawCode: unknown, rawName: unknown): string | null {
    const code = String(rawCode ?? '').toUpperCase().trim();
    const room = this.rooms.get(code);
    if (!room) return this.error(clientId, `No existe la sala "${code}".`);
    if (this.roomOf(clientId) === room) return null;
    if (room.members.size >= roomCapacity(room.mode)) return this.error(clientId, 'La sala está completa.');
    const slot = this.findFreeSlot(room);
    if (!slot) return this.error(clientId, 'La sala está completa.');

    this.leave(clientId);
    room.members.set(clientId, {
      id: clientId,
      name: cleanName(rawName, `Jugador ${room.members.size + 1}`),
      joinedAt: this.clock++,
    });
    room.slots[slot.side][slot.index] = clientId;
    this.clientRoom.set(clientId, room.code);

    // Entrar con el partido armado: en 1 vs 1 toma un jugador de la IA; en los demás modos aparece uno nuevo.
    if (room.sim && room.status !== 'GAME_OVER') {
      const sim = room.sim;
      room.inputs.set(clientId, createEmptyInput());
      if (sim.humansOnly) {
        const teamId = slot.side === 'HOME' ? room.homeTeam : room.awayTeam;
        addHumanPlayer(sim, clientId, teamId, slot.side, slot.index);
        this.checkWarmupDone(room);
      } else {
        let playerId = this.playerIdForSlot(room, slot.side, slot.index);
        if (!playerId || sim.controllers[playerId]) {
          playerId = sim.players.find((p) => p.teamSide === slot.side && !isHumanPlayer(sim, p))?.id ?? null;
        }
        if (playerId) {
          moveController(sim, clientId, playerId);
          sim.slots[clientId] = playerId;
        }
      }
      this.send(clientId, { type: 'game:start', room: this.view(room, clientId), sim: room.sim });
    }
    this.broadcastRoom(room);
    this.onLobbyChange();
    return null;
  }

  takeSlot(clientId: string, rawSide: unknown, rawIndex: unknown): string | null {
    const room = this.roomOf(clientId);
    if (!room) return this.error(clientId, 'No estás en una sala.');
    // Sin IA (3v3/5v5) se puede cambiar de posición con el partido en curso.
    const liveSwap = !!room.sim?.humansOnly && room.status !== 'GAME_OVER';
    if (room.status !== 'WAITING' && !liveSwap) return this.error(clientId, 'El partido ya empezó.');
    const side = rawSide === 'HOME' || rawSide === 'AWAY' ? rawSide : null;
    const index = Number(rawIndex);
    if (!side || !Number.isInteger(index) || index < 0 || index >= room.slots[side].length) {
      return this.error(clientId, 'Ese lugar no existe.');
    }
    const current = room.slots[side][index];
    if (current === clientId) return null;
    if (current !== null) return this.error(clientId, 'Ese lugar ya está ocupado.');
    const mySide = this.sideOf(room, clientId);
    if (mySide !== side && this.membersOn(room, side) >= humansPerTeam(room.mode)) {
      return this.error(clientId, 'Ese equipo está completo.');
    }
    this.clearSlot(room, clientId);
    room.slots[side][index] = clientId;
    if (liveSwap && room.sim) {
      removeHumanPlayer(room.sim, clientId);
      addHumanPlayer(room.sim, clientId, side === 'HOME' ? room.homeTeam : room.awayTeam, side, index);
    }
    this.broadcastRoom(room);
    return null;
  }

  updateConfig(clientId: string, config: RoomConfig): string | null {
    const room = this.roomOf(clientId);
    if (!room) return this.error(clientId, 'No estás en una sala.');
    if (room.hostId !== clientId) return this.error(clientId, 'Solo el anfitrión cambia la configuración.');
    if (room.status !== 'WAITING' && room.status !== 'GAME_OVER') {
      return this.error(clientId, 'No se puede cambiar durante el partido.');
    }

    if (config.mode !== undefined) {
      if (!isMode(config.mode)) return this.error(clientId, 'Modo inválido.');
      if (config.mode !== room.mode) {
        if (room.members.size > roomCapacity(config.mode)) {
          return this.error(
            clientId,
            `Hay ${room.members.size} personas y el modo ${config.mode.replace('v', ' vs ')} admite ${roomCapacity(config.mode)}.`
          );
        }
        const homeIds = room.slots.HOME.filter((id): id is string => id !== null);
        const awayIds = room.slots.AWAY.filter((id): id is string => id !== null);
        room.mode = config.mode;
        const size = teamSize(room.mode);
        room.slots = { HOME: Array(size).fill(null), AWAY: Array(size).fill(null) };
        // Se reubica a cada persona, en su mismo equipo si entra.
        for (const [id, side] of [...homeIds.map((id) => [id, 'HOME'] as const), ...awayIds.map((id) => [id, 'AWAY'] as const)]) {
          const target: TeamSide =
            this.membersOn(room, side) < humansPerTeam(room.mode) ? side : side === 'HOME' ? 'AWAY' : 'HOME';
          const index = preferredSlotOrder(size).find((i) => room.slots[target][i] === null);
          if (index !== undefined) room.slots[target][index] = id;
        }
      }
    }
    const homeTeam = config.homeTeam !== undefined ? config.homeTeam : room.homeTeam;
    const awayTeam = config.awayTeam !== undefined ? config.awayTeam : room.awayTeam;
    if (!isTeamId(homeTeam) || !isTeamId(awayTeam)) return this.error(clientId, 'Equipo inválido.');
    if (homeTeam === awayTeam) return this.error(clientId, 'Los dos equipos no pueden ser el mismo.');
    room.homeTeam = homeTeam;
    room.awayTeam = awayTeam;
    if (config.pitchId !== undefined) {
      if (!isPitchId(config.pitchId)) return this.error(clientId, 'Cancha inválida.');
      room.pitchId = config.pitchId;
    }
    if (config.duration !== undefined) room.duration = cleanDuration(config.duration, room.duration);
    this.broadcastRoom(room);
    this.onLobbyChange();
    return null;
  }

  start(clientId: string): string | null {
    const room = this.roomOf(clientId);
    if (!room) return this.error(clientId, 'No estás en una sala.');
    const isRematch = room.status === 'GAME_OVER';
    if (!isRematch && room.hostId !== clientId) return this.error(clientId, 'Solo el anfitrión empieza el partido.');
    if (room.status === 'PLAYING' || room.status === 'GOAL_CELEBRATION') return null;
    // Solo 1 vs 1 necesita rival para empezar; en los otros modos se entra y se practica hasta que lleguen todos.
    if (room.mode === '1v1' && (this.membersOn(room, 'HOME') === 0 || this.membersOn(room, 'AWAY') === 0)) {
      return this.error(clientId, 'En 1 vs 1 hace falta una persona en cada equipo.');
    }

    const assignments: Record<string, string> = {};
    const size = teamSize(room.mode);
    for (const side of SIDES) {
      room.slots[side].forEach((id, index) => {
        if (id) assignments[id] = `${side}_${this.rosterNumber(room, side, index, size)}`;
      });
    }
    room.sim = createInitialSimulation(room.homeTeam, room.awayTeam, room.duration, room.pitchId, room.mode,
      assignments,
      room.mode !== '1v1',
      room.mode !== '1v1' && room.members.size < roomCapacity(room.mode)
    );
    room.inputs = new Map([...room.members.keys()].map((id) => [id, createEmptyInput()]));
    room.status = 'PLAYING';
    room.lastTickMs = Date.now();
    for (const m of room.members.values()) {
      this.send(m.id, { type: 'game:start', room: this.view(room, m.id), sim: room.sim });
    }
    this.stopTimer(room);
    if (this.autoTick) {
      // setInterval en Windows redondea a ~31 ms: se reprograma cada vez y se corrige el desfase.
      const loop = () => {
        const now = Date.now();
        this.tick(room, (now - room.lastTickMs) / 1000);
        room.lastTickMs = now;
        const late = Date.now() - now;
        room.timer = setTimeout(loop, Math.max(1, TICK_MS - late - 2));
      };
      room.timer = setTimeout(loop, TICK_MS);
    }
    this.onLobbyChange();
    return null;
  }

  /** Con todos adentro arranca el reloj. */
  private checkWarmupDone(room: Room) {
    if (!room.sim?.warmup) return;
    if (room.members.size >= roomCapacity(room.mode)) endWarmup(room.sim);
  }

  /** El anfitrión no espera más: arranca el reloj con los que ya están. */
  kickoffNow(clientId: string): string | null {
    const room = this.roomOf(clientId);
    if (!room || !room.sim) return this.error(clientId, 'No hay partido en curso.');
    if (room.hostId !== clientId) return this.error(clientId, 'Solo el anfitrión empieza el partido.');
    if (!room.sim.warmup) return null;
    endWarmup(room.sim);
    return null;
  }

  /** Número de camiseta del jugador en ese lugar (los ids son `${lado}_${número}`). */
  private rosterNumber(room: Room, side: TeamSide, index: number, size: number): number {
    const teamId = side === 'HOME' ? room.homeTeam : room.awayTeam;
    const roster = TEAMS[teamId].roster;
    const indices = size === 3 ? [0, 1, 4] : [0, 1, 2, 3, 4];
    return roster[indices[index]].number;
  }

  switchTeam(clientId: string): string | null {
    const room = this.roomOf(clientId);
    if (!room || !room.sim) return this.error(clientId, 'No hay partido en curso.');
    if (room.mode === '1v1' || room.sim.humansOnly) {
      return this.error(clientId, 'En este modo no se cambia de equipo durante el partido.');
    }
    if (!engineSwitchTeam(room.sim, clientId)) {
      return this.error(clientId, 'El otro equipo no tiene lugares libres.');
    }
    const player = controlledPlayer(room.sim, clientId)!;
    const team = room.sim.players.filter((p) => p.teamSide === player.teamSide);
    this.clearSlot(room, clientId);
    room.slots[player.teamSide][team.indexOf(player)] = clientId;
    this.broadcastRoom(room);
    return null;
  }

  input(clientId: string, raw: unknown) {
    const room = this.roomOf(clientId);
    if (!room) return;
    let acc = room.inputs.get(clientId);
    if (!acc) {
      acc = createEmptyInput();
      room.inputs.set(clientId, acc);
    }
    mergeInputEdges(acc, sanitizeInput(raw));
  }

  leave(clientId: string) {
    const room = this.roomOf(clientId);
    this.clientRoom.delete(clientId);
    if (!room) return;
    room.members.delete(clientId);
    room.inputs.delete(clientId);
    this.clearSlot(room, clientId);
    if (room.sim) removeHumanPlayer(room.sim, clientId);
    if (room.members.size === 0) {
      this.stopTimer(room);
      this.rooms.delete(room.code);
      this.onLobbyChange();
      return;
    }
    if (room.hostId === clientId) {
      const next = [...room.members.values()].sort((a, b) => a.joinedAt - b.joinedAt)[0];
      room.hostId = next.id;
    }
    this.broadcastRoom(room);
    this.onLobbyChange();
  }

  /** Un paso del partido de la sala: simula y manda el estado a todos. */
  tick(room: Room, dt: number) {
    if (!room.sim) return;
    const inputs: Record<string, InputState> = {};
    for (const [id, inp] of room.inputs) inputs[id] = inp;
    const { status, events } = stepSimulation(room.sim, inputs, 'NORMAL', dt);
    for (const inp of room.inputs.values()) clearInputEdges(inp);

    if (status === 'GOAL_SCORED') room.status = 'GOAL_CELEBRATION';
    else if (status === 'TIME_UP') {
      room.status = 'GAME_OVER';
      this.stopTimer(room);
      this.broadcastRoom(room);
      this.onLobbyChange();
    } else room.status = 'PLAYING';

    const sim = room.sim;
    // Sin partículas: el cliente no las necesita para jugar y ahorran ancho de banda.
    const payload = {
      type: 'game:state',
      status: room.status,
      events: events as GameSoundEvent[],
      state: {
        players: sim.players.map(compactPlayer),
        ball: compactBall(sim.ball),
        controllers: sim.controllers,
        timeRemaining: sim.timeRemaining,
        warmup: sim.warmup ?? false,
        stats: sim.stats,
        callouts: sim.callouts,
        netRippleLeft: sim.netRippleLeft,
        netRippleRight: sim.netRippleRight,
        cameraShake: sim.cameraShake,
        goalFreezeTimer: sim.goalFreezeTimer,
        crowdExcitement: sim.crowdExcitement,
      },
    };
    for (const m of room.members.values()) this.send(m.id, payload);
  }

  private stopTimer(room: Room) {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
  }

  private newCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (;;) {
      let code = '';
      for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
      if (!this.rooms.has(code)) return code;
    }
  }

  stopAll() {
    for (const room of this.rooms.values()) this.stopTimer(room);
  }
}
