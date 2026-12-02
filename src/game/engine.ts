import { isActionId, type ActionId } from './actions.ts';
import type { PitchId } from './pitches.ts';
import { TEAMS } from './teams.ts';
import type {
  Ball,
  GameMode,
  TeamSide,
  Difficulty,
  GameSoundEvent,
  InputState,
  Player,
  PlayerRole,
  SimulationState,
  SkillType,
  Spectator,
  TeamId,
} from './types.ts';

export const PITCH_W = 1200;
export const PITCH_H = 720;

export const FIELD_LEFT = 72;
export const FIELD_RIGHT = 1128;
export const FIELD_TOP = 72;
export const FIELD_BOTTOM = 648;
export const FIELD_CX = (FIELD_LEFT + FIELD_RIGHT) / 2;
export const FIELD_CY = (FIELD_TOP + FIELD_BOTTOM) / 2;

export const GOAL_TOP = 282;
export const GOAL_BOTTOM = 438;
export const GOAL_DEPTH = 42;

const PLAYER_RADIUS = 16;
const BALL_RADIUS = 10;

type Pos = { x: number; y: number };

/** Formaciones por cantidad de jugadores. El índice 0 es siempre el arquero. */
const FORMATIONS: Record<3 | 5, Record<TeamSide, Pos[]>> = {
  5: {
    HOME: [
      { x: 108, y: 360 },
      { x: 275, y: 230 },
      { x: 275, y: 490 },
      { x: 455, y: 215 },
      { x: 520, y: 375 },
    ],
    AWAY: [
      { x: 1092, y: 360 },
      { x: 925, y: 230 },
      { x: 925, y: 490 },
      { x: 745, y: 505 },
      { x: 680, y: 345 },
    ],
  },
  3: {
    HOME: [
      { x: 108, y: 360 },
      { x: 320, y: 300 },
      { x: 500, y: 420 },
    ],
    AWAY: [
      { x: 1092, y: 360 },
      { x: 880, y: 420 },
      { x: 700, y: 300 },
    ],
  },
};

/** Qué integrantes del plantel juegan en 3 vs 3: arquero, un defensor y el delantero. */
const ROSTER_3 = [0, 1, 4];

export function teamSize(mode: GameMode): 3 | 5 {
  return mode === '3v3' ? 3 : 5;
}

/** Posiciones de la formación de un equipo (el índice es el lugar en la sala). */
export function formationFor(mode: GameMode, side: TeamSide): Pos[] {
  return FORMATIONS[teamSize(mode)][side];
}

/** Puesto de cada lugar según el modo. */
export function slotRoles(mode: GameMode): PlayerRole[] {
  return teamSize(mode) === 3 ? ['ARQ', 'DEF', 'DEL'] : ['ARQ', 'DEF', 'DEF', 'ALA', 'DEL'];
}

/** Personas que admite cada equipo según el modo. */
export function humansPerTeam(mode: GameMode): number {
  return mode === '1v1' ? 1 : teamSize(mode);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function createSpectators(): Spectator[] {
  const spectators: Spectator[] = [];
  const shirts = ['#F59E0B', '#FACC15', '#EF4444', '#8B5CF6', '#10B981', '#F97316', '#EC4899', '#F8FAFC'];
  const skins = ['#F4C5A2', '#E5A97C', '#C98456', '#9E5B37', '#F2BC94'];
  const hairs = ['#18181B', '#4A2C1D', '#854D0E', '#1E293B', '#B91C1C'];

  for (let x = 110; x <= 1090; x += 48) {
    spectators.push({
      x: x + ((x * 7) % 13) - 6,
      y: 26 + ((x * 3) % 8),
      shirtColor: shirts[((x / 48) | 0) % shirts.length],
      skinColor: skins[(x * 3) % skins.length],
      hairColor: hairs[(x * 5) % hairs.length],
      phase: (x * 0.13) % (Math.PI * 2),
    });
    spectators.push({
      x: x + ((x * 11) % 13) - 6,
      y: 694 + ((x * 5) % 8),
      shirtColor: shirts[(((x / 48) | 0) + 3) % shirts.length],
      skinColor: skins[(x * 7) % skins.length],
      hairColor: hairs[(x * 2) % hairs.length],
      phase: (x * 0.19) % (Math.PI * 2),
    });
  }
  return spectators;
}

function createTeamPlayers(teamId: TeamId, side: TeamSide, mode: GameMode): Player[] {
  const cfg = TEAMS[teamId];
  const size = teamSize(mode);
  const formation = FORMATIONS[size][side];
  const roster = size === 3 ? ROSTER_3.map((i) => cfg.roster[i]) : cfg.roster;
  return roster.map((member, idx) => {
    const pos = formation[idx];
    return {
      id: `${side}_${member.number}`,
      teamSide: side,
      role: member.role,
      number: member.number,
      name: member.name,
      skin: member.skin,
      hairStyle: member.hairStyle,
      hairColor: member.hairColor,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      homeX: pos.x,
      homeY: pos.y,
      facing: side === 'HOME' ? 0 : Math.PI,
      stamina: 100,
      stridePhase: idx * 1.1,
      skill: 'NONE',
      skillTimer: 0,
      skillCooldown: 0,
      skillDir: 1,
      stunTimer: 0,
      tackleCooldown: 0,
      diveTimer: 0,
      diveDirY: 0,
      kickAnimTimer: 0,
      shotCharge: 0,
      readWindow: 0,
      pendingStun: 0,
      tackleTimer: 0,
      slideTimer: 0,
      actionCooldown: 0,
    };
  });
}

/** Entrada vacía (ningún botón apretado). La usan el cliente, el servidor y los tests. */
export function createEmptyInput(): InputState {
  return { moveX: 0, moveY: 0, held: {}, pressed: {}, released: {}, aim: null };
}

const EMPTY_INPUT: InputState = { moveX: 0, moveY: 0, held: {}, pressed: {}, released: {}, aim: null };

/** Borra los flancos de un paso después de que el motor los consumió. */
export function clearInputEdges(input: InputState) {
  input.pressed = {};
  input.released = {};
}

/**
 * Valida una entrada que llega de afuera (por ejemplo, de la red): solo acciones conocidas,
 * movimiento en [-1, 1] y punto de mira dentro de la cancha. Lo inválido se descarta.
 */
export function sanitizeInput(raw: unknown): InputState {
  const out = createEmptyInput();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  out.moveX = clamp(num(r.moveX), -1, 1);
  out.moveY = clamp(num(r.moveY), -1, 1);
  const flags = (v: unknown) => {
    const result: Record<string, boolean> = {};
    if (v && typeof v === 'object') {
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (isActionId(k) && val === true) result[k] = true;
      }
    }
    return result;
  };
  out.held = flags(r.held);
  out.pressed = flags(r.pressed);
  out.released = flags(r.released);
  if (r.aim && typeof r.aim === 'object') {
    const a = r.aim as Record<string, unknown>;
    if (typeof a.x === 'number' && typeof a.y === 'number' && Number.isFinite(a.x) && Number.isFinite(a.y)) {
      out.aim = { x: clamp(a.x, 0, PITCH_W), y: clamp(a.y, 0, PITCH_H) };
    }
  }
  return out;
}

/** Suma flancos nuevos a una entrada acumulada (los flancos no se pierden entre pasos). */
export function mergeInputEdges(target: InputState, incoming: InputState) {
  target.moveX = incoming.moveX;
  target.moveY = incoming.moveY;
  target.held = incoming.held;
  target.aim = incoming.aim;
  for (const [k, v] of Object.entries(incoming.pressed)) if (v) target.pressed[k as ActionId] = true;
  for (const [k, v] of Object.entries(incoming.released)) if (v) target.released[k as ActionId] = true;
}

export function createInitialSimulation(
  homeTeam: TeamId,
  awayTeam: TeamId,
  durationSeconds: number,
  pitchId: PitchId = 'potrero',
  mode: GameMode = '5v5',
  /** Persona → jugador que elige manejar (id de jugador). */
  assignments: Record<string, string> = { [LOCAL_CONTROLLER]: 'HOME_5' },
  /** Online 3v3/5v5: solo existen los jugadores que maneja una persona (sin IA). */
  humansOnly = false,
  /** Arranca en calentamiento (reloj frenado) hasta que entren todos. */
  warmup = false
): SimulationState {
  const assigned = new Set(Object.values(assignments));
  const players = [
    ...createTeamPlayers(homeTeam, 'HOME', mode),
    ...createTeamPlayers(awayTeam, 'AWAY', mode),
  ].filter((p) => !humansOnly || assigned.has(p.id));
  const controllers: Record<string, string> = {};
  const slots: Record<string, string> = {};
  for (const [controllerId, playerId] of Object.entries(assignments)) {
    if (!players.some((p) => p.id === playerId) || controllers[playerId]) continue;
    controllers[playerId] = controllerId;
    slots[controllerId] = playerId;
  }

  const ball: Ball = {
    x: FIELD_CX,
    y: FIELD_CY,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    rotation: 0,
    ownerId: null,
    lastTouchTeam: null,
    lastTouchName: null,
    pickupLockTimer: 0,
    trail: [],
  };

  return {
    pitchId,
    mode,
    humansOnly,
    warmup,
    players,
    ball,
    controllers,
    slots,
    timeRemaining: durationSeconds,
    totalDuration: durationSeconds,
    stats: {
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeSkills: 0,
      awaySkills: 0,
      homePasses: 0,
      awayPasses: 0,
      lastScorerName: null,
      lastScorerTeam: null,
    },
    callouts: [],
    particles: [],
    spectators: createSpectators(),
    netRippleLeft: 0,
    netRippleRight: 0,
    cameraShake: 0,
    goalFreezeTimer: 0,
    nextCalloutId: 1,
    crowdExcitement: 0.2,
    kickoffSide: 'HOME',
  };
}

export function resetPositionsForKickoff(sim: SimulationState, kickoffSide: 'HOME' | 'AWAY') {
  sim.players.forEach((p) => {
    let x = p.homeX;
    const y = p.homeY;

    if (p.role === 'DEL') {
      if (p.teamSide === kickoffSide) {
        x = kickoffSide === 'HOME' ? FIELD_CX - 34 : FIELD_CX + 34;
        p.y = FIELD_CY;
      } else {
        x = p.teamSide === 'HOME' ? FIELD_CX - 110 : FIELD_CX + 110;
        p.y = FIELD_CY;
      }
    } else {
      p.y = y;
    }

    p.x = x;
    p.vx = 0;
    p.vy = 0;
    p.facing = p.teamSide === 'HOME' ? 0 : Math.PI;
    p.skill = 'NONE';
    p.skillTimer = 0;
    p.stunTimer = 0;
    p.tackleCooldown = 0;
    p.diveTimer = 0;
    p.tackleTimer = 0;
    p.slideTimer = 0;
    p.actionCooldown = 0;
    p.shotCharge = 0;
    p.readWindow = 0;
    p.pendingStun = 0;
    p.stamina = Math.min(100, p.stamina + 30);
  });

  sim.ball.x = FIELD_CX;
  sim.ball.y = FIELD_CY;
  sim.ball.z = 0;
  sim.ball.vx = 0;
  sim.ball.vy = 0;
  sim.ball.vz = 0;
  sim.ball.ownerId = null;
  sim.ball.pickupLockTimer = 0.15;
  sim.ball.trail = [];
  // Cada persona vuelve a la posición que eligió.
  const controllers: Record<string, string> = {};
  for (const [controllerId, playerId] of Object.entries(sim.slots)) {
    if (sim.players.some((p) => p.id === playerId)) controllers[playerId] = controllerId;
  }
  sim.controllers = controllers;
}

function addCallout(sim: SimulationState, text: string, x: number, y: number, color: string, scale = 1) {
  sim.callouts.push({
    id: sim.nextCalloutId++,
    text,
    x,
    y: y - 24,
    vy: -42,
    color,
    life: 1.05,
    maxLife: 1.05,
    scale,
  });
}

function spawnParticles(
  sim: SimulationState,
  x: number,
  y: number,
  z: number,
  count: number,
  colors: string[],
  shape: 'circle' | 'star' | 'confetti',
  speed = 140
) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const mag = (0.3 + Math.random() * 0.7) * speed;
    sim.particles.push({
      x,
      y,
      z,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag,
      vz: 40 + Math.random() * 140,
      color: colors[i % colors.length],
      size: shape === 'confetti' ? 5 + Math.random() * 4 : 3.5 + Math.random() * 3.5,
      life: 0.45 + Math.random() * 0.55,
      maxLife: 1.0,
      shape,
      rotation: Math.random() * Math.PI * 2,
    });
  }
}

function performSkillMove(
  sim: SimulationState,
  player: Player,
  skill: SkillType,
  events: GameSoundEvent[]
) {
  if (skill === 'NONE') return;
  if (player.skillTimer > 0 || player.skillCooldown > 0 || player.stunTimer > 0) return;
  if (sim.ball.ownerId !== player.id) return;

  player.skill = skill;
  player.skillDir = Math.random() < 0.5 ? 1 : -1;

  if (player.teamSide === 'HOME') sim.stats.homeSkills++;
  else sim.stats.awaySkills++;

  events.push(skill);

  if (skill === 'BICICLETA') {
    player.skillTimer = 0.44;
    player.skillCooldown = 0.78;
    const boostAngle = player.facing + player.skillDir * 0.26;
    player.vx = Math.cos(boostAngle) * 335;
    player.vy = Math.sin(boostAngle) * 335;
    addCallout(sim, '¡BICICLETA!', player.x, player.y, '#FACC15', 1.05);
    spawnParticles(sim, player.x, player.y, 4, 10, ['#FACC15', '#FEF08A', '#FFFFFF'], 'star', 130);
  } else if (skill === 'RULETA') {
    player.skillTimer = 0.5;
    player.skillCooldown = 0.9;
    player.vx = Math.cos(player.facing) * 290;
    player.vy = Math.sin(player.facing) * 290;
    addCallout(sim, '¡RULETA 360°!', player.x, player.y, '#38BDF8', 1.1);
    spawnParticles(sim, player.x, player.y, 6, 14, ['#38BDF8', '#FACC15', '#FFFFFF'], 'star', 160);
  } else if (skill === 'SOMBRERITO') {
    player.skillTimer = 0.36;
    player.skillCooldown = 0.95;
    sim.ball.ownerId = null;
    sim.ball.pickupLockTimer = 0.24;
    sim.ball.vx = Math.cos(player.facing) * 265;
    sim.ball.vy = Math.sin(player.facing) * 265;
    sim.ball.vz = 275;
    sim.ball.z = 8;
    player.vx = Math.cos(player.facing) * 295;
    player.vy = Math.sin(player.facing) * 295;
    addCallout(sim, '¡SOMBRERITO!', player.x, player.y, '#FB923C', 1.12);
    spawnParticles(sim, sim.ball.x, sim.ball.y, 8, 10, ['#FB923C', '#FDE047'], 'circle', 120);
  }

  const stunRadius = skill === 'BICICLETA' ? 84 : skill === 'RULETA' ? 78 : 74;
  const stunDur = skill === 'RULETA' ? 0.95 : 0.82;
  sim.players.forEach((opp) => {
    if (opp.teamSide === player.teamSide) return;
    if (opp.role === 'ARQ') return;
    if (dist(player.x, player.y, opp.x, opp.y) <= stunRadius && opp.stunTimer <= 0 && opp.readWindow <= 0) {
      // El defensor tiene un instante para leer la gambeta (quitar, barrida o presionar).
      // Si no reacciona a tiempo, queda mareado.
      opp.readWindow = READ_WINDOW;
      opp.pendingStun = stunDur;
    }
  });
}

function kickBall(
  sim: SimulationState,
  player: Player,
  vx: number,
  vy: number,
  vz: number,
  isShot: boolean,
  events: GameSoundEvent[]
) {
  sim.ball.ownerId = null;
  sim.ball.pickupLockTimer = 0.16;
  sim.ball.vx = vx;
  sim.ball.vy = vy;
  sim.ball.vz = vz;
  sim.ball.lastTouchTeam = player.teamSide;
  sim.ball.lastTouchName = player.name;
  player.kickAnimTimer = 0.2;

  if (isShot) {
    if (player.teamSide === 'HOME') sim.stats.homeShots++;
    else sim.stats.awayShots++;
    events.push('POWER_SHOT');
    spawnParticles(sim, sim.ball.x, sim.ball.y, 6, 8, ['#FFFFFF', '#FDE047'], 'circle', 130);
  } else {
    if (player.teamSide === 'HOME') sim.stats.homePasses++;
    else sim.stats.awayPasses++;
    events.push('KICK');
  }
}

function findPassTarget(
  sim: SimulationState,
  passer: Player,
  aimAngle: number,
  preferFar = false
): Player | null {
  const teammates = sim.players.filter(
    (p) => p.teamSide === passer.teamSide && p.id !== passer.id
  );
  let best: Player | null = null;
  let bestScore = -Infinity;

  for (const mate of teammates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 25) continue;
    const angleToMate = Math.atan2(dy, dx);
    const angleDiff = Math.abs(normalizeAngle(angleToMate - aimAngle));

    const dirScore = Math.cos(angleDiff) * 2.2;
    const distScore = preferFar ? Math.min(d, 700) / 700 : 1 - Math.min(d, 600) / 700;
    const roleBonus = mate.role === 'ARQ' ? -0.6 : 0.25;
    const total = dirScore + distScore + roleBonus;

    if (total > bestScore) {
      bestScore = total;
      best = mate;
    }
  }
  return best;
}

// ---------- Quién maneja a quién ----------

/** Controlador del modo contra la IA (una sola persona en la compu). */
export const LOCAL_CONTROLLER = 'local';

export function controllerOf(sim: SimulationState, playerId: string): string | undefined {
  return sim.controllers[playerId];
}

export function isHumanPlayer(sim: SimulationState, p: Player): boolean {
  return sim.controllers[p.id] !== undefined;
}

export function controlledPlayer(sim: SimulationState, controllerId: string): Player | undefined {
  for (const p of sim.players) if (sim.controllers[p.id] === controllerId) return p;
  return undefined;
}

/** Personas distintas que juegan en un equipo. */
export function teamControllers(sim: SimulationState, side: TeamSide): string[] {
  const set = new Set<string>();
  for (const p of sim.players) {
    const c = sim.controllers[p.id];
    if (c && p.teamSide === side) set.add(c);
  }
  return [...set];
}

/**
 * Si una persona puede pasar a manejar a otro compañero:
 * en 5 vs 5 siempre; en 1 vs 1 y 3 vs 3 solo si es la única persona de su equipo.
 */
export function canSwitch(sim: SimulationState, controllerId: string): boolean {
  const me = controlledPlayer(sim, controllerId);
  if (!me) return false;
  if (sim.mode === '5v5') return true;
  return teamControllers(sim, me.teamSide).length === 1;
}

/** Pasa el control de una persona a otro jugador (el anterior queda para la IA). */
export function moveController(sim: SimulationState, controllerId: string, playerId: string) {
  if (sim.controllers[playerId] && sim.controllers[playerId] !== controllerId) return;
  for (const [pid, c] of Object.entries(sim.controllers)) {
    if (c === controllerId) delete sim.controllers[pid];
  }
  sim.controllers[playerId] = controllerId;
  const p = sim.players.find((pl) => pl.id === playerId);
  if (p) p.shotCharge = 0;
}

/** Suma a una persona que entra con el partido en curso (solo modos sin IA). */
export function addHumanPlayer(
  sim: SimulationState,
  controllerId: string,
  teamId: TeamId,
  side: TeamSide,
  slotIndex: number
): boolean {
  const template = createTeamPlayers(teamId, side, sim.mode)[slotIndex];
  if (!template || sim.players.some((p) => p.id === template.id)) return false;
  sim.players.push(template);
  sim.controllers[template.id] = controllerId;
  sim.slots[controllerId] = template.id;
  return true;
}

/** Termina el calentamiento: reloj y marcador en cero y saque del medio. */
export function endWarmup(sim: SimulationState) {
  sim.warmup = false;
  sim.timeRemaining = sim.totalDuration;
  sim.stats.homeGoals = 0;
  sim.stats.awayGoals = 0;
  sim.stats.homeShots = 0;
  sim.stats.awayShots = 0;
  sim.stats.homeSkills = 0;
  sim.stats.awaySkills = 0;
  sim.stats.homePasses = 0;
  sim.stats.awayPasses = 0;
  sim.kickoffSide = 'HOME';
  resetPositionsForKickoff(sim, 'HOME');
}

/** Saca a una persona del partido. Con `humansOnly` su jugador desaparece; si no, pasa a la IA. */
export function removeHumanPlayer(sim: SimulationState, controllerId: string) {
  const mine = controlledPlayer(sim, controllerId);
  releaseController(sim, controllerId);
  if (!sim.humansOnly || !mine) return;
  sim.players = sim.players.filter((p) => p.id !== mine.id);
  if (sim.ball.ownerId === mine.id) {
    sim.ball.ownerId = null;
    sim.ball.pickupLockTimer = 0.2;
  }
}

/** Saca a una persona del partido: su jugador pasa a la IA. */
export function releaseController(sim: SimulationState, controllerId: string) {
  for (const [pid, c] of Object.entries(sim.controllers)) {
    if (c === controllerId) delete sim.controllers[pid];
  }
  delete sim.slots[controllerId];
}

/** Compañero de campo manejado por la IA más cercano a la pelota. */
function nearestAiMate(sim: SimulationState, side: TeamSide, exceptId?: string): Player | null {
  let closest: Player | null = null;
  let minDist = Infinity;
  for (const c of sim.players) {
    if (c.teamSide !== side || c.role === 'ARQ' || c.id === exceptId || isHumanPlayer(sim, c)) continue;
    const d = dist(c.x, c.y, sim.ball.x, sim.ball.y);
    if (d < minDist) {
      minDist = d;
      closest = c;
    }
  }
  return closest;
}

/** Cambiar jugador: al compañero de la IA más cercano a la pelota, si el modo lo permite. */
export function switchPlayer(sim: SimulationState, controllerId: string) {
  if (!canSwitch(sim, controllerId)) return;
  const me = controlledPlayer(sim, controllerId);
  if (!me) return;
  const target = nearestAiMate(sim, me.teamSide, me.id);
  if (target) moveController(sim, controllerId, target.id);
}

/** Cuando la pelota la recibe un compañero de la IA, la persona que pasó (o la única del equipo) lo toma. */
function followBall(sim: SimulationState, receiver: Player, fromController?: string) {
  if (receiver.role === 'ARQ' || isHumanPlayer(sim, receiver)) return;
  if (fromController) {
    if (canSwitch(sim, fromController)) moveController(sim, fromController, receiver.id);
    return;
  }
  const controllers = teamControllers(sim, receiver.teamSide);
  if (controllers.length === 1 && canSwitch(sim, controllers[0])) {
    moveController(sim, controllers[0], receiver.id);
  }
}

/** Cambiar de equipo: la persona toma un jugador de la IA del otro equipo. Devuelve si pudo. */
export function switchTeam(sim: SimulationState, controllerId: string): boolean {
  if (sim.mode === '1v1') return false;
  const me = controlledPlayer(sim, controllerId);
  if (!me) return false;
  const other: TeamSide = me.teamSide === 'HOME' ? 'AWAY' : 'HOME';
  const candidates = sim.players.filter((p) => p.teamSide === other && !isHumanPlayer(sim, p));
  if (candidates.length === 0) return false;
  const target = candidates.find((p) => p.role !== 'ARQ') ?? candidates[0];
  moveController(sim, controllerId, target.id);
  sim.slots[controllerId] = target.id;
  return true;
}

/** Tiempo para reaccionar a una gambeta del rival y no quedar mareado. */
const READ_WINDOW = 0.3;

/** Aplica el mareo de una gambeta no leída. */
function applyDribbleStun(sim: SimulationState, p: Player) {
  p.stunTimer = Math.max(p.stunTimer, p.pendingStun);
  p.vx *= -0.35;
  p.vy *= -0.35;
  p.pendingStun = 0;
  p.readWindow = 0;
  sim.crowdExcitement = Math.min(1, sim.crowdExcitement + 0.22);
  spawnParticles(sim, p.x, p.y, 20, 6, ['#FACC15', '#38BDF8'], 'star', 85);
}

/** El defensor leyó la gambeta a tiempo: no se marea. */
function readDribble(sim: SimulationState, p: Player) {
  p.readWindow = 0;
  p.pendingStun = 0;
  addCallout(sim, '¡LEÍDA!', p.x, p.y, '#38BDF8', 0.95);
}

const TACKLE_DURATION = 0.2;
const TACKLE_SPEED = 400;
const TACKLE_REACH = PLAYER_RADIUS + BALL_RADIUS + 10;
const TACKLE_COOLDOWN = 0.7;
const SLIDE_DURATION = 0.42;
const SLIDE_SPEED = 500;
const SLIDE_REACH = PLAYER_RADIUS + BALL_RADIUS + 16;
const SLIDE_COOLDOWN = 1.2;
const SLIDE_MISS_STUN = 0.5;

/**
 * Si el defensor llega a la pelota de un rival durante un quite o barrida, se la saca.
 * Las gambetas en curso protegen la pelota. Devuelve true si la robó.
 */
function tryStealBall(
  sim: SimulationState,
  defender: Player,
  reach: number,
  isSlide: boolean,
  events: GameSoundEvent[]
): boolean {
  if (dist(defender.x, defender.y, sim.ball.x, sim.ball.y) > reach) return false;
  const carrier = sim.ball.ownerId
    ? sim.players.find((p) => p.id === sim.ball.ownerId)
    : undefined;
  if (carrier && (carrier.teamSide === defender.teamSide || carrier.skillTimer > 0)) return false;
  if (!carrier && (sim.ball.pickupLockTimer > 0 || sim.ball.z >= 20)) return false;

  sim.ball.ownerId = defender.id;
  sim.ball.lastTouchTeam = defender.teamSide;
  sim.ball.lastTouchName = defender.name;
  if (carrier) {
    carrier.tackleCooldown = 0.65;
    if (isSlide) {
      carrier.stunTimer = Math.max(carrier.stunTimer, 0.35);
    }
    addCallout(sim, isSlide ? '¡BARRIDA!' : '¡QUITE!', defender.x, defender.y, '#22C55E', 1.0);
  }
  followBall(sim, defender);
  events.push('KICK');
  spawnParticles(sim, sim.ball.x, sim.ball.y, 6, 6, ['#E2E8F0', '#FFFFFF'], 'circle', 90);
  return true;
}

/** Dirección en la que el jugador apunta: el mouse si hay, si no el stick, si no hacia dónde mira. */
function aimAngleFor(player: Player, input: InputState, mx: number, my: number, mag: number): number {
  if (input.aim) {
    return Math.atan2(input.aim.y - player.y, input.aim.x - player.x);
  }
  return mag > 0.15 ? Math.atan2(my, mx) : player.facing;
}

/** Después de un pase de una persona, toma al compañero que recibe (si el modo lo permite). */
function setActive(sim: SimulationState, passer: Player, receiver: Player) {
  followBall(sim, receiver, controllerOf(sim, passer.id));
}

/** Pase corto por el piso al compañero más alineado con la dirección apuntada. */
function doGroundPass(sim: SimulationState, player: Player, aimAngle: number, events: GameSoundEvent[]) {
  const target = findPassTarget(sim, player, aimAngle);
  if (target) {
    const tx = target.x + target.vx * 0.24;
    const ty = target.y + target.vy * 0.24;
    const angle = Math.atan2(ty - player.y, tx - player.x);
    const d = dist(player.x, player.y, tx, ty);
    const speed = clamp(340 + d * 0.65, 360, 620);
    player.facing = angle;
    kickBall(sim, player, Math.cos(angle) * speed, Math.sin(angle) * speed, 28, false, events);
    setActive(sim, player, target);
  } else {
    kickBall(sim, player, Math.cos(aimAngle) * 430, Math.sin(aimAngle) * 430, 20, false, events);
  }
}

/** Pase largo elevado: prefiere compañeros alejados en la dirección apuntada. */
function doLongPass(sim: SimulationState, player: Player, aimAngle: number, events: GameSoundEvent[]) {
  const target = findPassTarget(sim, player, aimAngle, true);
  const vz = 240;
  if (target) {
    const tx = target.x + target.vx * 0.5;
    const ty = target.y + target.vy * 0.5;
    const angle = Math.atan2(ty - player.y, tx - player.x);
    const d = dist(player.x, player.y, tx, ty);
    const speed = clamp(d * 1.3, 420, 820);
    player.facing = angle;
    kickBall(sim, player, Math.cos(angle) * speed, Math.sin(angle) * speed, vz, false, events);
    setActive(sim, player, target);
  } else {
    kickBall(sim, player, Math.cos(aimAngle) * 600, Math.sin(aimAngle) * 600, vz, false, events);
  }
}

/** Pase al vacío: a un punto por delante del compañero, hacia donde corre y hacia el arco rival. */
function doThroughPass(sim: SimulationState, player: Player, aimAngle: number, events: GameSoundEvent[]) {
  const target = findPassTarget(sim, player, aimAngle);
  const attackDir = player.teamSide === 'HOME' ? 1 : -1;
  if (target) {
    const tx = clamp(target.x + target.vx * 0.6 + attackDir * 70, FIELD_LEFT + 20, FIELD_RIGHT - 20);
    const ty = clamp(target.y + target.vy * 0.6, FIELD_TOP + 20, FIELD_BOTTOM - 20);
    const angle = Math.atan2(ty - player.y, tx - player.x);
    const d = dist(player.x, player.y, tx, ty);
    const speed = clamp(340 + d * 0.7, 380, 640);
    player.facing = angle;
    kickBall(sim, player, Math.cos(angle) * speed, Math.sin(angle) * speed, 20, false, events);
    setActive(sim, player, target);
  } else {
    kickBall(sim, player, Math.cos(aimAngle) * 480, Math.sin(aimAngle) * 480, 20, false, events);
  }
}

function updateHumanPlayer(
  sim: SimulationState,
  player: Player,
  input: InputState,
  dt: number,
  events: GameSoundEvent[]
) {
  const isHome = player.teamSide === 'HOME';
  const { pressed, held, released } = input;
  let mx = input.moveX;
  let my = input.moveY;
  let mag = Math.hypot(mx, my);
  if (mag > 1) {
    mx /= mag;
    my /= mag;
    mag = 1;
  }

  const hasBall = sim.ball.ownerId === player.id;

  // Reaccionar a tiempo a la gambeta del rival: quitar, barrida o presionar.
  if (player.readWindow > 0 && (pressed.tackle || pressed.slide || pressed.press)) {
    readDribble(sim, player);
  }

  if (player.stunTimer > 0) {
    player.vx *= Math.pow(0.88, dt * 60);
    player.vy *= Math.pow(0.88, dt * 60);
    return;
  }

  // Arquero manejado por una persona: ataja con las manos en su área y se estira.
  if (player.role === 'ARQ') {
    if (player.diveTimer > 0) {
      player.vx *= Math.pow(0.2, dt);
      player.vy *= Math.pow(0.5, dt);
      keeperTryCatch(sim, player, 40, events);
      return;
    }
    keeperTryCatch(sim, player, 28, events);
    if (!hasBall && pressed.slide && player.actionCooldown <= 0) {
      // Estirada hacia donde apunta el stick (o hacia la pelota).
      const dirY = Math.abs(my) > 0.2 ? Math.sign(my) : Math.sign(sim.ball.y - player.y) || 1;
      player.diveTimer = 0.42;
      player.diveDirY = dirY;
      player.actionCooldown = 0.9;
      player.vy = dirY * 380;
      player.vx = mx * 120;
      return;
    }
  }

  // Barrida en curso: se desliza sin control hasta frenar o llegar a la pelota.
  if (player.slideTimer > 0) {
    const friction = Math.pow(0.12, dt);
    player.vx *= friction;
    player.vy *= friction;
    if (tryStealBall(sim, player, SLIDE_REACH, true, events)) {
      player.slideTimer = 0;
    }
    return;
  }

  // Quite en curso: pique corto hacia la pelota.
  if (player.tackleTimer > 0) {
    if (tryStealBall(sim, player, TACKLE_REACH, false, events)) {
      player.tackleTimer = 0;
    }
    return;
  }

  const aimAngle = aimAngleFor(player, input, mx, my, mag);

  if (hasBall) {
    // Gambeta: bicicleta si te movés, ruleta si estás quieto. Sombrerito: globito.
    if (player.skillTimer <= 0) {
      if (pressed.dribble) {
        performSkillMove(sim, player, mag > 0.2 ? 'BICICLETA' : 'RULETA', events);
      } else if (pressed.lob) {
        performSkillMove(sim, player, 'SOMBRERITO', events);
      }
    }

    if (sim.ball.ownerId === player.id) {
      if (pressed.pass) {
        doGroundPass(sim, player, aimAngle, events);
        player.shotCharge = 0;
      } else if (pressed.longPass) {
        doLongPass(sim, player, aimAngle, events);
        player.shotCharge = 0;
      } else if (pressed.throughPass) {
        doThroughPass(sim, player, aimAngle, events);
        player.shotCharge = 0;
      }
    }
  } else {
    if (player.actionCooldown <= 0) {
      const toBall = Math.atan2(sim.ball.y - player.y, sim.ball.x - player.x);
      if (pressed.slide) {
        // Barrida larga en la dirección del stick (o hacia la pelota).
        const angle = mag > 0.2 ? Math.atan2(my, mx) : toBall;
        player.slideTimer = SLIDE_DURATION;
        player.actionCooldown = SLIDE_COOLDOWN;
        player.facing = angle;
        player.vx = Math.cos(angle) * SLIDE_SPEED;
        player.vy = Math.sin(angle) * SLIDE_SPEED;
        spawnParticles(sim, player.x, player.y, 2, 8, ['#A7F3D0', '#E2E8F0'], 'circle', 90);
        return;
      }
      if (pressed.tackle) {
        // Quite rápido hacia la pelota.
        player.tackleTimer = TACKLE_DURATION;
        player.actionCooldown = TACKLE_COOLDOWN;
        player.facing = toBall;
        player.vx = Math.cos(toBall) * TACKLE_SPEED;
        player.vy = Math.sin(toBall) * TACKLE_SPEED;
        spawnParticles(sim, player.x, player.y, 2, 5, ['#A7F3D0', '#E2E8F0'], 'circle', 80);
        return;
      }
    }

    if (pressed.switchPlayer) {
      // Cambiar al compañero más cercano a la pelota.
      const me = controllerOf(sim, player.id);
      if (me) switchPlayer(sim, me);
    }

    // Presionar (mantener): ir solo hacia la pelota.
    if (held.press) {
      const dx = sim.ball.x - player.x;
      const dy = sim.ball.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        mx = dx / d;
        my = dy / d;
        mag = 1;
      }
    }
  }

  // Patear con pelota: la carga solo arranca si se apretó teniendo la pelota.
  // Así, si robás con patear apretado, al soltar no rematás sin querer.
  let currentCharge = player.shotCharge;
  if (sim.ball.ownerId === player.id) {
    if (pressed.shoot) {
      currentCharge = Math.max(currentCharge, 0.15);
    } else if (held.shoot && currentCharge > 0) {
      currentCharge = clamp(currentCharge + dt * 1.8, 0.15, 1);
    }
    player.shotCharge = currentCharge;

    if (released.shoot && currentCharge > 0) {
      const power = Math.max(currentCharge, 0.55);
      player.shotCharge = 0;

      let shotAngle: number;
      if (input.aim) {
        shotAngle = aimAngle;
      } else {
        const goalX = isHome ? FIELD_RIGHT + 10 : FIELD_LEFT - 10;
        const aimY = FIELD_CY + my * 62;
        const angleToGoal = Math.atan2(aimY - player.y, goalX - player.x);
        const attackingDot = isHome ? Math.cos(player.facing) : -Math.cos(player.facing);
        shotAngle = attackingDot > -0.25 ? angleToGoal : player.facing;
      }

      const speed = 510 + power * 360;
      const vz = 75 + power * 135;
      player.facing = shotAngle;
      kickBall(sim, player, Math.cos(shotAngle) * speed, Math.sin(shotAngle) * speed, vz, true, events);
    }
  } else {
    player.shotCharge = 0;
  }

  if (player.skillTimer <= 0) {
    const sprinting = Boolean(held.sprint) && player.stamina > 4 && mag > 0.1;
    const baseSpeed = hasBall ? 218 : 235;
    const speed = sprinting ? baseSpeed * 1.32 : baseSpeed;

    if (sprinting) {
      player.stamina = Math.max(0, player.stamina - 34 * dt);
    } else {
      player.stamina = Math.min(100, player.stamina + 20 * dt);
    }

    const targetVx = mx * speed;
    const targetVy = my * speed;
    player.vx += (targetVx - player.vx) * Math.min(1, dt * 13);
    player.vy += (targetVy - player.vy) * Math.min(1, dt * 13);

    if (mag > 0.12) {
      player.facing = Math.atan2(my, mx);
    }
  }
}

/** Si el arquero está en su área, toma la pelota con las manos (también pelotas altas). */
export function inOwnArea(p: Player): boolean {
  const depth = 245;
  const inX = p.teamSide === 'HOME' ? p.x <= FIELD_LEFT + depth : p.x >= FIELD_RIGHT - depth;
  return inX && p.y >= GOAL_TOP - 90 && p.y <= GOAL_BOTTOM + 90;
}

function keeperTryCatch(sim: SimulationState, gk: Player, reach: number, events: GameSoundEvent[]) {
  if (sim.ball.ownerId !== null || sim.ball.pickupLockTimer > 0 || sim.ball.z >= 34) return;
  if (!inOwnArea(gk) || dist(gk.x, gk.y, sim.ball.x, sim.ball.y) > reach) return;
  const wasFastShot = Math.hypot(sim.ball.vx, sim.ball.vy) > 360;
  sim.ball.ownerId = gk.id;
  sim.ball.lastTouchTeam = gk.teamSide;
  sim.ball.lastTouchName = gk.name;
  sim.ball.z = 0;
  sim.ball.vz = 0;
  sim.ball.vx = 0;
  sim.ball.vy = 0;
  gk.tackleCooldown = 0.3;
  if (wasFastShot) {
    events.push('SAVE');
    addCallout(sim, '¡ATAJADÓN!', gk.x, gk.y, '#10B981', 1.08);
    spawnParticles(sim, gk.x, gk.y, 10, 8, ['#10B981', '#FFFFFF'], 'star', 110);
  }
}

function updateGoalkeeperAI(
  sim: SimulationState,
  gk: Player,
  difficulty: Difficulty,
  events: GameSoundEvent[]
) {
  const isHome = gk.teamSide === 'HOME';
  const goalLineX = isHome ? FIELD_LEFT + 26 : FIELD_RIGHT - 26;
  const hasBall = sim.ball.ownerId === gk.id;

  if (hasBall) {
    gk.vx *= 0.8;
    gk.vy *= 0.8;
    gk.facing = isHome ? 0 : Math.PI;
    if (gk.tackleCooldown <= 0) {
      const aimAngle = isHome ? 0 : Math.PI;
      const mate = findPassTarget(sim, gk, aimAngle);
      if (mate) {
        const angle = Math.atan2(mate.y - gk.y, mate.x - gk.x);
        const speed = clamp(380 + dist(gk.x, gk.y, mate.x, mate.y) * 0.55, 400, 600);
        gk.facing = angle;
        kickBall(sim, gk, Math.cos(angle) * speed, Math.sin(angle) * speed, 95, false, events);
        followBall(sim, mate);
      } else {
        kickBall(sim, gk, (isHome ? 1 : -1) * 500, (Math.random() - 0.5) * 180, 120, false, events);
      }
    }
    return;
  }

  const reactSpeed = difficulty === 'EASY' ? 165 : difficulty === 'NORMAL' ? 215 : 255;
  const ballDistToGoal = Math.abs(sim.ball.x - goalLineX);
  const stepOut = ballDistToGoal < 240 ? clamp((240 - ballDistToGoal) * 0.16, 0, 38) : 0;
  const targetX = isHome ? goalLineX + stepOut : goalLineX - stepOut;
  const targetY = clamp(sim.ball.y, GOAL_TOP + 16, GOAL_BOTTOM - 16);

  const ballHeadingToGoal = isHome ? sim.ball.vx < -280 : sim.ball.vx > 280;
  if (
    sim.ball.ownerId === null &&
    ballHeadingToGoal &&
    ballDistToGoal < 190 &&
    gk.diveTimer <= 0 &&
    Math.abs(sim.ball.y - gk.y) > 22 &&
    Math.abs(sim.ball.y - FIELD_CY) < 110
  ) {
    gk.diveTimer = 0.42;
    gk.diveDirY = Math.sign(sim.ball.y - gk.y);
    gk.vy = gk.diveDirY * (difficulty === 'EASY' ? 240 : difficulty === 'NORMAL' ? 310 : 360);
  }

  if (gk.diveTimer <= 0) {
    const dx = targetX - gk.x;
    const dy = targetY - gk.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      gk.vx = (dx / d) * Math.min(reactSpeed, d * 8);
      gk.vy = (dy / d) * Math.min(reactSpeed, d * 8);
    } else {
      gk.vx *= 0.7;
      gk.vy *= 0.7;
    }
    gk.facing = Math.atan2(sim.ball.y - gk.y, sim.ball.x - gk.x);
  } else {
    gk.vx *= 0.92;
    gk.vy *= 0.94;
  }

  if (
    sim.ball.ownerId === null &&
    sim.ball.pickupLockTimer <= 0 &&
    sim.ball.z < 34 &&
    dist(gk.x, gk.y, sim.ball.x, sim.ball.y) < 26
  ) {
    const wasFastShot = Math.hypot(sim.ball.vx, sim.ball.vy) > 360;
    sim.ball.ownerId = gk.id;
    sim.ball.z = 0;
    sim.ball.vz = 0;
    sim.ball.vx = 0;
    sim.ball.vy = 0;
    gk.tackleCooldown = 0.48;
    if (wasFastShot) {
      events.push('SAVE');
      addCallout(sim, '¡ATAJADÓN!', gk.x, gk.y, '#10B981', 1.08);
      spawnParticles(sim, gk.x, gk.y, 10, 8, ['#10B981', '#FFFFFF'], 'star', 110);
    }
  }
}

// ======================================================================
// IA de equipo
// Cada paso se reparten roles entre los jugadores de campo que maneja la IA en cada equipo
// (presionar, cerrar el pase, marcar, cubrir; o apoyar, picar al espacio, abrirse). Después
// cada jugador se mueve según su rol. Las decisiones al azar son por segundo, no por cuadro.
// ======================================================================

export type AiRole = 'CHASE' | 'PRESS' | 'CUT_PASS' | 'MARK' | 'COVER' | 'SUPPORT' | 'RUN' | 'WIDTH' | 'SHAPE';

export interface AiAssignment {
  role: AiRole;
  x: number;
  y: number;
  /** Rival al que presiona o marca (si aplica). */
  targetId?: string;
}

interface DifficultyParams {
  /** Cuántos jugadores van a la pelota del rival (presión + cierre de pase). */
  pressers: number;
  /** Hasta qué parte de la cancha presionan, medido desde el arco propio (0 a 1). */
  pressLine: number;
  /** Multiplicador de velocidad del equipo rival manejado por la IA. */
  speedMult: number;
  /** Tasas por segundo de decisiones del que lleva la pelota. */
  shootRate: number;
  skillRate: number;
  passUnderPressureRate: number;
  passToOpenRate: number;
  /** Tasa por segundo de intentar un quite cuando está encima del que lleva la pelota. */
  tackleRate: number;
  /** Tasa por segundo de leer una gambeta a tiempo (evita el mareo). */
  readRate: number;
  shootRange: number;
}

export const AI_PARAMS: Record<Difficulty, DifficultyParams> = {
  EASY: {
    pressers: 1,
    pressLine: 0.5,
    speedMult: 0.84,
    shootRate: 2.2,
    skillRate: 0.45,
    passUnderPressureRate: 2.5,
    passToOpenRate: 0.5,
    tackleRate: 0.6,
    readRate: 1,
    shootRange: 250,
  },
  NORMAL: {
    pressers: 2,
    pressLine: 0.72,
    speedMult: 0.97,
    shootRate: 2.8,
    skillRate: 1.4,
    passUnderPressureRate: 3.6,
    passToOpenRate: 1.0,
    tackleRate: 1.4,
    readRate: 2.5,
    shootRange: 315,
  },
  HARD: {
    pressers: 2,
    pressLine: 1,
    speedMult: 1.08,
    shootRate: 3.2,
    skillRate: 2.4,
    passUnderPressureRate: 4.5,
    passToOpenRate: 1.6,
    tackleRate: 2.4,
    readRate: 5,
    shootRange: 315,
  },
};

/** Probabilidad de que algo con `ratePerSecond` ocurra en `dt` segundos (igual a 30, 60 o 144 Hz). */
export function chance(ratePerSecond: number, dt: number): boolean {
  return Math.random() < 1 - Math.exp(-ratePerSecond * dt);
}

/** Roles de la IA en el paso actual, por id de jugador (los calcula assignTeamRoles). */
const aiRoles = new WeakMap<SimulationState, Map<string, AiAssignment>>();

export function getAiRoles(sim: SimulationState): Map<string, AiAssignment> {
  let map = aiRoles.get(sim);
  if (!map) {
    map = new Map();
    aiRoles.set(sim, map);
  }
  return map;
}

function ownGoalX(side: 'HOME' | 'AWAY') {
  return side === 'HOME' ? FIELD_LEFT : FIELD_RIGHT;
}

/** Distancia de un punto al segmento a-b. */
function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-6) return dist(px, py, ax, ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

/** Qué tan buena es una posición para recibir: lejos de rivales, línea de pase libre y avance. */
function openSpaceScore(sim: SimulationState, side: 'HOME' | 'AWAY', fromX: number, fromY: number, x: number, y: number) {
  const opponents = sim.players.filter((o) => o.teamSide !== side);
  let nearest = 260;
  let lane = 200;
  for (const o of opponents) {
    nearest = Math.min(nearest, dist(o.x, o.y, x, y));
    lane = Math.min(lane, distToSegment(o.x, o.y, fromX, fromY, x, y));
  }
  const attackDir = side === 'HOME' ? 1 : -1;
  const progress = ((x - FIELD_CX) * attackDir) / (FIELD_RIGHT - FIELD_LEFT);
  return nearest * 0.6 + Math.min(lane, 90) * 1.4 + progress * 160;
}

/**
 * Reparte roles entre los jugadores de campo de `side` que maneja la IA.
 * Asignación codiciosa por costo (distancia al objetivo del rol), con un pequeño premio por
 * mantener el rol anterior para que no cambien de rol en cada cuadro.
 */
export function assignTeamRoles(
  sim: SimulationState,
  side: 'HOME' | 'AWAY',
  difficulty: Difficulty,
  isHuman: (p: Player) => boolean
) {
  const roles = getAiRoles(sim);
  const params = AI_PARAMS[difficulty];
  const attackDir = side === 'HOME' ? 1 : -1;
  const goalX = ownGoalX(side);
  const mates = sim.players.filter((p) => p.teamSide === side && p.role !== 'ARQ');
  const free = mates.filter((p) => !isHuman(p) && sim.ball.ownerId !== p.id);
  const owner = sim.ball.ownerId ? sim.players.find((p) => p.id === sim.ball.ownerId) ?? null : null;
  const opponents = sim.players.filter((o) => o.teamSide !== side && o.role !== 'ARQ');

  // Necesidades del equipo en orden de prioridad: [rol, punto objetivo, rival].
  const needs: AiAssignment[] = [];

  if (!owner) {
    // Pelota suelta: el más cercano va a buscarla y otro acompaña.
    needs.push({ role: 'CHASE', x: sim.ball.x, y: sim.ball.y });
    needs.push({ role: 'SUPPORT', x: sim.ball.x - attackDir * 120, y: clamp(sim.ball.y + (sim.ball.y < FIELD_CY ? 120 : -120), FIELD_TOP + 50, FIELD_BOTTOM - 50) });
  } else if (owner.teamSide !== side) {
    // Defendiendo.
    const carrierFromGoal = Math.abs(owner.x - goalX) / (FIELD_RIGHT - FIELD_LEFT);
    // Se presiona dentro de la zona de presión, o a cualquiera que se quede parado con la pelota.
    const carrierIdle = Math.hypot(owner.vx, owner.vy) < 40;
    const pressing = carrierFromGoal <= params.pressLine || carrierIdle;
    if (pressing) {
      needs.push({ role: 'PRESS', x: owner.x, y: owner.y, targetId: owner.id });
    } else {
      // Fuera de la zona de presión: esperar en la línea, cerrando el camino al arco.
      const lineX = goalX + attackDir * params.pressLine * (FIELD_RIGHT - FIELD_LEFT);
      needs.push({ role: 'PRESS', x: lineX, y: clamp(owner.y, FIELD_TOP + 60, FIELD_BOTTOM - 60), targetId: owner.id });
    }
    const receivers = opponents
      .filter((o) => o.id !== owner.id)
      .sort((a, b) => Math.abs(a.x - goalX) - Math.abs(b.x - goalX));
    if (params.pressers >= 2 && receivers[0]) {
      const r = receivers[0];
      needs.push({ role: 'CUT_PASS', x: owner.x + (r.x - owner.x) * 0.45, y: owner.y + (r.y - owner.y) * 0.45, targetId: r.id });
    }
    for (const r of receivers.slice(params.pressers >= 2 ? 1 : 0)) {
      // Marcar del lado del arco propio.
      const gx = r.x - attackDir * 34;
      needs.push({ role: 'MARK', x: gx, y: r.y + (FIELD_CY - r.y) * 0.15, targetId: r.id });
    }
    needs.push({ role: 'COVER', x: sim.ball.x + (goalX - sim.ball.x) * 0.45, y: sim.ball.y + (FIELD_CY - sim.ball.y) * 0.5 });
  } else {
    // Atacando: apoyo corto, pique al espacio y amplitud.
    const ox = owner.x;
    const oy = owner.y;
    const side2 = oy < FIELD_CY ? 1 : -1;
    needs.push({ role: 'SUPPORT', x: ox - attackDir * 70, y: clamp(oy + side2 * 110, FIELD_TOP + 50, FIELD_BOTTOM - 50) });
    let best = { x: ox + attackDir * 200, y: FIELD_CY, score: -Infinity };
    for (const dx of [150, 230, 310]) {
      for (const y of [FIELD_TOP + 90, FIELD_CY - 120, FIELD_CY, FIELD_CY + 120, FIELD_BOTTOM - 90]) {
        const x = clamp(ox + attackDir * dx, FIELD_LEFT + 80, FIELD_RIGHT - 80);
        const score = openSpaceScore(sim, side, ox, oy, x, y);
        if (score > best.score) best = { x, y, score };
      }
    }
    needs.push({ role: 'RUN', x: best.x, y: best.y });
    const wideY = oy < FIELD_CY ? FIELD_BOTTOM - 70 : FIELD_TOP + 70;
    needs.push({ role: 'WIDTH', x: clamp(ox + attackDir * 90, FIELD_LEFT + 80, FIELD_RIGHT - 80), y: wideY });
    needs.push({ role: 'COVER', x: goalX + attackDir * 280, y: FIELD_CY });
  }

  const assigned = new Set<string>();
  const previous = new Map(roles);
  for (const need of needs) {
    let bestPlayer: Player | null = null;
    let bestCost = Infinity;
    for (const p of free) {
      if (assigned.has(p.id)) continue;
      let cost = dist(p.x, p.y, need.x, need.y);
      if (previous.get(p.id)?.role === need.role) cost -= 45;
      if (cost < bestCost) {
        bestCost = cost;
        bestPlayer = p;
      }
    }
    if (!bestPlayer) break;
    assigned.add(bestPlayer.id);
    roles.set(bestPlayer.id, need);
  }
  // Los que sobran mantienen la forma del equipo.
  for (const p of free) {
    if (assigned.has(p.id)) continue;
    const ballProgress = (sim.ball.x - FIELD_CX) / (FIELD_RIGHT - FIELD_LEFT);
    const teamHasBall = owner?.teamSide === side;
    const shiftX = ballProgress * 320 + (teamHasBall ? attackDir * 70 : -attackDir * 55);
    roles.set(p.id, {
      role: 'SHAPE',
      x: clamp(p.homeX + shiftX, FIELD_LEFT + 110, FIELD_RIGHT - 110),
      y: clamp(p.homeY + (sim.ball.y - FIELD_CY) * 0.32, FIELD_TOP + 55, FIELD_BOTTOM - 55),
    });
  }
  for (const p of mates) {
    if (isHuman(p) || sim.ball.ownerId === p.id) roles.delete(p.id);
  }
}

/** Decisiones del jugador de la IA que tiene la pelota. */
function updateAiCarrier(
  sim: SimulationState,
  p: Player,
  params: DifficultyParams,
  maxSpeed: number,
  dt: number,
  events: GameSoundEvent[]
) {
  const isHome = p.teamSide === 'HOME';
  const attackDir = isHome ? 1 : -1;
  const oppGoalX = isHome ? FIELD_RIGHT : FIELD_LEFT;
  const distToGoal = dist(p.x, p.y, oppGoalX, FIELD_CY);
  const nearestOpp = sim.players
    .filter((o) => o.teamSide !== p.teamSide && o.role !== 'ARQ')
    .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
  const oppDist = nearestOpp ? dist(p.x, p.y, nearestOpp.x, nearestOpp.y) : 999;

  if (oppDist < 72 && p.skillCooldown <= 0 && chance(params.skillRate, dt)) {
    const skills: SkillType[] = ['BICICLETA', 'RULETA', 'SOMBRERITO'];
    performSkillMove(sim, p, skills[Math.floor(Math.random() * skills.length)], events);
    return;
  }

  if (distToGoal < params.shootRange && chance(params.shootRate, dt)) {
    const targetY = FIELD_CY + (Math.random() - 0.5) * 110;
    const angle = Math.atan2(targetY - p.y, oppGoalX - p.x);
    const power = 0.55 + Math.random() * 0.4;
    const speed = 500 + power * 300;
    p.facing = angle;
    kickBall(sim, p, Math.cos(angle) * speed, Math.sin(angle) * speed, 70 + power * 100, true, events);
    return;
  }

  // Pase: más seguido si lo aprietan o si está lejos del arco rival. Elige al compañero
  // con la línea de pase libre que mejor quede (puede ser al costado o hacia atrás).
  const pressured = oppDist < 90;
  const farFromGoal = distToGoal > 600;
  const passRate = pressured
    ? params.passUnderPressureRate
    : params.passToOpenRate * (farFromGoal ? 2.2 : 1.2);
  if (chance(passRate, dt)) {
    const opponents = sim.players.filter((o) => o.teamSide !== p.teamSide);
    const mates = sim.players.filter((m) => m.teamSide === p.teamSide && m.id !== p.id && m.role !== 'ARQ');
    let best: Player | null = null;
    let bestScore = -Infinity;
    for (const m of mates) {
      const ahead = (m.x - p.x) * attackDir;
      if (ahead < -160) continue;
      const d = dist(p.x, p.y, m.x, m.y);
      if (d < 60 || d > 650) continue;
      // Línea de pase: ningún rival encima del recorrido de la pelota.
      let lane = Infinity;
      for (const o of opponents) lane = Math.min(lane, distToSegment(o.x, o.y, p.x, p.y, m.x, m.y));
      if (lane < 26) continue;
      const score = openSpaceScore(sim, p.teamSide, p.x, p.y, m.x, m.y) + ahead * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    if (best) {
      const runningAhead = (best.vx * attackDir) > 120;
      const d = dist(p.x, p.y, best.x, best.y);
      if (runningAhead && d < 420) {
        // Pase al vacío al compañero que pica.
        const tx = clamp(best.x + best.vx * 0.6 + attackDir * 70, FIELD_LEFT + 20, FIELD_RIGHT - 20);
        const ty = clamp(best.y + best.vy * 0.6, FIELD_TOP + 20, FIELD_BOTTOM - 20);
        const angle = Math.atan2(ty - p.y, tx - p.x);
        const speed = clamp(340 + dist(p.x, p.y, tx, ty) * 0.7, 380, 640);
        p.facing = angle;
        kickBall(sim, p, Math.cos(angle) * speed, Math.sin(angle) * speed, 20, false, events);
      } else if (d > 380) {
        // Pase largo por el aire.
        const angle = Math.atan2(best.y - p.y, best.x - p.x);
        const speed = clamp(d * 1.3, 420, 820);
        p.facing = angle;
        kickBall(sim, p, Math.cos(angle) * speed, Math.sin(angle) * speed, 240, false, events);
      } else {
        const angle = Math.atan2(best.y + best.vy * 0.24 - p.y, best.x + best.vx * 0.24 - p.x);
        const speed = clamp(340 + d * 0.6, 360, 560);
        p.facing = angle;
        kickBall(sim, p, Math.cos(angle) * speed, Math.sin(angle) * speed, 24, false, events);
      }
      followBall(sim, best);
      return;
    }
  }

  // Conducir hacia el arco esquivando al rival más cercano.
  let goalAngle = Math.atan2(FIELD_CY - p.y, oppGoalX - p.x);
  if (nearestOpp && oppDist < 110) {
    const awayFromOpp = Math.atan2(p.y - nearestOpp.y, p.x - nearestOpp.x);
    goalAngle = goalAngle + normalizeAngle(awayFromOpp - goalAngle) * 0.35;
  }
  p.facing = goalAngle;
  p.vx += (Math.cos(goalAngle) * maxSpeed - p.vx) * Math.min(1, dt * 10);
  p.vy += (Math.sin(goalAngle) * maxSpeed - p.vy) * Math.min(1, dt * 10);
}

function updateOutfieldAI(
  sim: SimulationState,
  p: Player,
  difficulty: Difficulty,
  dt: number,
  events: GameSoundEvent[],
  isRivalAi: boolean
) {
  if (p.stunTimer > 0) {
    p.vx *= Math.pow(0.88, dt * 60);
    p.vy *= Math.pow(0.88, dt * 60);
    return;
  }
  if (p.skillTimer > 0) return;
  if (p.slideTimer > 0) {
    p.vx *= Math.pow(0.12, dt);
    p.vy *= Math.pow(0.12, dt);
    if (tryStealBall(sim, p, SLIDE_REACH, true, events)) p.slideTimer = 0;
    return;
  }
  if (p.tackleTimer > 0) {
    if (tryStealBall(sim, p, TACKLE_REACH, false, events)) p.tackleTimer = 0;
    return;
  }

  const params = AI_PARAMS[difficulty];
  if (p.readWindow > 0 && chance(params.readRate, dt)) readDribble(sim, p);
  const hasBall = sim.ball.ownerId === p.id;
  const maxSpeed = (hasBall ? 200 : 216) * (isRivalAi ? params.speedMult : 1);

  if (hasBall) {
    updateAiCarrier(sim, p, params, maxSpeed, dt, events);
    return;
  }

  const assignment = getAiRoles(sim).get(p.id);
  let targetX = assignment?.x ?? p.homeX;
  let targetY = assignment?.y ?? p.homeY;
  // Sin la pelota nadie se queda clavado: se mueve buscando espacio alrededor de su objetivo.
  if (!assignment || (assignment.role !== 'PRESS' && assignment.role !== 'CHASE' && assignment.role !== 'CUT_PASS')) {
    const t = sim.totalDuration - sim.timeRemaining;
    const phase = p.number * 1.7 + (p.teamSide === 'HOME' ? 0 : 0.9);
    targetX += Math.sin(t * 0.8 + phase) * 35;
    targetY += Math.cos(t * 0.6 + phase) * 45;
  }
  let urgency = 1;

  if (assignment?.role === 'PRESS' || assignment?.role === 'CHASE') {
    urgency = 1.08;
    const carrier = sim.ball.ownerId ? sim.players.find((o) => o.id === sim.ball.ownerId) : undefined;
    // Quite cuando está encima del que lleva la pelota.
    if (
      carrier &&
      carrier.teamSide !== p.teamSide &&
      p.actionCooldown <= 0 &&
      dist(p.x, p.y, sim.ball.x, sim.ball.y) < 48 &&
      chance(params.tackleRate, dt)
    ) {
      const toBall = Math.atan2(sim.ball.y - p.y, sim.ball.x - p.x);
      p.tackleTimer = TACKLE_DURATION;
      p.actionCooldown = TACKLE_COOLDOWN + 0.4;
      p.facing = toBall;
      p.vx = Math.cos(toBall) * TACKLE_SPEED;
      p.vy = Math.sin(toBall) * TACKLE_SPEED;
      return;
    }
    if (assignment.role === 'CHASE') {
      targetX = sim.ball.x;
      targetY = sim.ball.y;
    }
  }

  targetX = clamp(targetX, FIELD_LEFT + 20, FIELD_RIGHT - 20);
  targetY = clamp(targetY, FIELD_TOP + 20, FIELD_BOTTOM - 20);
  const dx = targetX - p.x;
  const dy = targetY - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 10) {
    const desiredSpeed = Math.min(maxSpeed * urgency, d * 4.5);
    p.vx += ((dx / d) * desiredSpeed - p.vx) * Math.min(1, dt * 9);
    p.vy += ((dy / d) * desiredSpeed - p.vy) * Math.min(1, dt * 9);
    p.facing = Math.atan2(p.vy, p.vx);
  } else {
    p.vx *= Math.pow(0.85, dt * 60);
    p.vy *= Math.pow(0.85, dt * 60);
    p.facing = Math.atan2(sim.ball.y - p.y, sim.ball.x - p.x);
  }
}

export interface StepResult {
  status: 'PLAYING' | 'GOAL_SCORED' | 'TIME_UP';
  events: GameSoundEvent[];
}

export function stepSimulation(
  sim: SimulationState,
  /** Entrada de cada persona, por id de controlador. */
  inputs: Record<string, InputState>,
  difficulty: Difficulty,
  dt: number
): StepResult {
  const safeDt = Math.min(dt, 0.04);
  const events: GameSoundEvent[] = [];

  sim.netRippleLeft = Math.max(0, sim.netRippleLeft - safeDt * 1.8);
  sim.netRippleRight = Math.max(0, sim.netRippleRight - safeDt * 1.8);
  sim.cameraShake = Math.max(0, sim.cameraShake - safeDt * 24);
  sim.crowdExcitement = Math.max(0.15, sim.crowdExcitement - safeDt * 0.12);

  sim.callouts = sim.callouts
    .map((c) => ({ ...c, y: c.y + c.vy * safeDt, vy: c.vy * 0.94, life: c.life - safeDt }))
    .filter((c) => c.life > 0);

  sim.particles = sim.particles
    .map((pt) => {
      const nextZ = pt.z + pt.vz * safeDt;
      const nextVz = pt.vz - 360 * safeDt;
      return {
        ...pt,
        x: pt.x + pt.vx * safeDt,
        y: pt.y + pt.vy * safeDt,
        z: Math.max(0, nextZ),
        vz: nextZ <= 0 ? Math.abs(nextVz) * 0.4 : nextVz,
        vx: pt.vx * 0.97,
        vy: pt.vy * 0.97,
        rotation: pt.rotation + safeDt * 7,
        life: pt.life - safeDt,
      };
    })
    .filter((pt) => pt.life > 0);

  if (sim.goalFreezeTimer > 0) {
    sim.goalFreezeTimer -= safeDt;
    sim.ball.x += sim.ball.vx * safeDt;
    sim.ball.y += sim.ball.vy * safeDt;
    sim.ball.vx *= 0.9;
    sim.ball.vy *= 0.9;
    sim.ball.z = Math.max(0, sim.ball.z + sim.ball.vz * safeDt);
    sim.ball.vz -= 680 * safeDt;
    if (sim.ball.z <= 0) {
      sim.ball.z = 0;
      sim.ball.vz = Math.abs(sim.ball.vz) * 0.4;
    }

    if (sim.goalFreezeTimer <= 0) {
      resetPositionsForKickoff(sim, sim.kickoffSide);
      events.push('WHISTLE');
    }
    return { status: 'GOAL_SCORED', events };
  }

  if (!sim.warmup) sim.timeRemaining = Math.max(0, sim.timeRemaining - safeDt);
  if (!sim.warmup && sim.timeRemaining <= 0) {
    events.push('WHISTLE_LONG');
    return { status: 'TIME_UP', events };
  }

  // Si un compañero de la IA tiene la pelota y la persona está sola en su equipo, lo maneja ella.
  if (sim.ball.ownerId) {
    const owner = sim.players.find((p) => p.id === sim.ball.ownerId);
    if (owner) followBall(sim, owner);
  }

  const isHuman = (p: Player) => isHumanPlayer(sim, p);
  assignTeamRoles(sim, 'HOME', difficulty, isHuman);
  assignTeamRoles(sim, 'AWAY', difficulty, isHuman);

  for (const p of sim.players) {
    p.skillTimer = Math.max(0, p.skillTimer - safeDt);
    if (p.skillTimer === 0) p.skill = 'NONE';
    p.skillCooldown = Math.max(0, p.skillCooldown - safeDt);
    p.stunTimer = Math.max(0, p.stunTimer - safeDt);
    p.tackleCooldown = Math.max(0, p.tackleCooldown - safeDt);
    p.diveTimer = Math.max(0, p.diveTimer - safeDt);
    p.kickAnimTimer = Math.max(0, p.kickAnimTimer - safeDt);
    p.actionCooldown = Math.max(0, p.actionCooldown - safeDt);
    p.tackleTimer = Math.max(0, p.tackleTimer - safeDt);
    if (p.readWindow > 0) {
      p.readWindow -= safeDt;
      if (p.readWindow <= 0) applyDribbleStun(sim, p);
    }
    if (p.slideTimer > 0) {
      p.slideTimer -= safeDt;
      if (p.slideTimer <= 0) {
        // La barrida terminó sin sacar la pelota: queda un momento en el piso.
        p.slideTimer = 0;
        p.stunTimer = Math.max(p.stunTimer, SLIDE_MISS_STUN);
      }
    }

    const controller = sim.controllers[p.id];
    if (controller !== undefined) {
      updateHumanPlayer(sim, p, inputs[controller] ?? EMPTY_INPUT, safeDt, events);
    } else if (p.role === 'ARQ') {
      updateGoalkeeperAI(sim, p, difficulty, events);
    } else {
      const rivalAi = teamControllers(sim, p.teamSide).length === 0;
      updateOutfieldAI(sim, p, difficulty, safeDt, events, rivalAi);
    }

    p.x += p.vx * safeDt;
    p.y += p.vy * safeDt;

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 12) {
      p.stridePhase += (speed / 28) * safeDt;
    }

    p.x = clamp(p.x, FIELD_LEFT + PLAYER_RADIUS - 4, FIELD_RIGHT - PLAYER_RADIUS + 4);
    p.y = clamp(p.y, FIELD_TOP + PLAYER_RADIUS - 4, FIELD_BOTTOM - PLAYER_RADIUS + 4);
  }

  for (let i = 0; i < sim.players.length; i++) {
    for (let j = i + 1; j < sim.players.length; j++) {
      const a = sim.players[i];
      const b = sim.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minDist = PLAYER_RADIUS * 1.9;
      if (d > 0.01 && d < minDist) {
        const push = (minDist - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;

        if (a.teamSide !== b.teamSide) {
          const carrier =
            sim.ball.ownerId === a.id ? a : sim.ball.ownerId === b.id ? b : null;
          const challenger = carrier === a ? b : carrier === b ? a : null;
          if (
            carrier &&
            challenger &&
            challenger.stunTimer <= 0 &&
            challenger.tackleCooldown <= 0 &&
            carrier.skillTimer <= 0
          ) {
            sim.ball.ownerId = challenger.id;
            sim.ball.lastTouchTeam = challenger.teamSide;
            sim.ball.lastTouchName = challenger.name;
            carrier.tackleCooldown = 0.65;
            challenger.tackleCooldown = 0.45;
            events.push('KICK');
            spawnParticles(sim, sim.ball.x, sim.ball.y, 6, 5, ['#E2E8F0', '#FFFFFF'], 'circle', 90);
          }
        }
      }
    }
  }

  sim.ball.pickupLockTimer = Math.max(0, sim.ball.pickupLockTimer - safeDt);

  if (sim.ball.ownerId) {
    const owner = sim.players.find((p) => p.id === sim.ball.ownerId);
    if (owner) {
      const dribbleDist = owner.skill === 'RULETA' ? 14 : 19;
      const bob = Math.sin(owner.stridePhase * 1.6) * 2.5;
      const angle =
        owner.skill === 'RULETA'
          ? owner.facing + (1 - owner.skillTimer / 0.5) * Math.PI * 2
          : owner.facing;
      sim.ball.x = owner.x + Math.cos(angle) * (dribbleDist + bob);
      sim.ball.y = owner.y + Math.sin(angle) * (dribbleDist + bob);
      sim.ball.z = 0;
      sim.ball.vx = owner.vx;
      sim.ball.vy = owner.vy;
      sim.ball.vz = 0;
      sim.ball.rotation += Math.hypot(owner.vx, owner.vy) * safeDt * 0.08;
    } else {
      sim.ball.ownerId = null;
    }
  } else {
    sim.ball.x += sim.ball.vx * safeDt;
    sim.ball.y += sim.ball.vy * safeDt;
    sim.ball.z += sim.ball.vz * safeDt;
    sim.ball.vz -= 690 * safeDt;

    if (sim.ball.z <= 0) {
      sim.ball.z = 0;
      if (Math.abs(sim.ball.vz) > 45) {
        sim.ball.vz = Math.abs(sim.ball.vz) * 0.56;
      } else {
        sim.ball.vz = 0;
      }
      const friction = Math.pow(sim.pitchId === 'playa' ? 0.16 : 0.24, safeDt);
      sim.ball.vx *= friction;
      sim.ball.vy *= friction;
    } else {
      const airDrag = Math.pow(0.75, safeDt);
      sim.ball.vx *= airDrag;
      sim.ball.vy *= airDrag;
    }

    const ballSpeed = Math.hypot(sim.ball.vx, sim.ball.vy);
    sim.ball.rotation += ballSpeed * safeDt * 0.08;

    if (ballSpeed > 320 || sim.ball.z > 14) {
      sim.ball.trail.push({ x: sim.ball.x, y: sim.ball.y, z: sim.ball.z, alpha: 0.7 });
      if (sim.ball.trail.length > 12) sim.ball.trail.shift();
    }

    const posts = [
      { x: FIELD_LEFT, y: GOAL_TOP },
      { x: FIELD_LEFT, y: GOAL_BOTTOM },
      { x: FIELD_RIGHT, y: GOAL_TOP },
      { x: FIELD_RIGHT, y: GOAL_BOTTOM },
    ];
    for (const post of posts) {
      const dx = sim.ball.x - post.x;
      const dy = sim.ball.y - post.y;
      const d = Math.hypot(dx, dy);
      if (d < BALL_RADIUS + 7 && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        sim.ball.x = post.x + nx * (BALL_RADIUS + 8);
        sim.ball.y = post.y + ny * (BALL_RADIUS + 8);
        const dot = sim.ball.vx * nx + sim.ball.vy * ny;
        if (dot < 0) {
          sim.ball.vx = (sim.ball.vx - 2 * dot * nx) * 0.8;
          sim.ball.vy = (sim.ball.vy - 2 * dot * ny) * 0.8;
          events.push('POST');
          addCallout(sim, '¡PALO!', post.x, post.y, '#F87171', 1.0);
          sim.cameraShake = 5;
        }
      }
    }

    const inGoalMouthY = sim.ball.y > GOAL_TOP + 6 && sim.ball.y < GOAL_BOTTOM - 6;
    if (sim.warmup && inGoalMouthY && (sim.ball.x < FIELD_LEFT - 4 || sim.ball.x > FIELD_RIGHT + 4)) {
      // Practicando mientras llegan todos: el gol no cuenta, la pelota vuelve al medio.
      sim.ball.x = FIELD_CX;
      sim.ball.y = FIELD_CY;
      sim.ball.z = 0;
      sim.ball.vx = 0;
      sim.ball.vy = 0;
      sim.ball.vz = 0;
      sim.ball.ownerId = null;
      sim.ball.pickupLockTimer = 0.4;
      sim.ball.trail = [];
    }
    if (inGoalMouthY && sim.ball.x < FIELD_LEFT - 4) {
      sim.stats.awayGoals++;
      sim.netRippleLeft = 1.0;
      sim.cameraShake = 11;
      sim.crowdExcitement = 1.0;
      sim.goalFreezeTimer = 2.1;
      sim.kickoffSide = 'HOME';
      sim.stats.lastScorerName =
        sim.ball.lastTouchTeam === 'AWAY' && sim.ball.lastTouchName
          ? sim.ball.lastTouchName
          : 'Rival';
      sim.stats.lastScorerTeam = 'AWAY';
      events.push('WHISTLE', 'GOAL');
      spawnParticles(
        sim,
        FIELD_LEFT,
        sim.ball.y,
        14,
        32,
        ['#EF4444', '#FACC15', '#38BDF8', '#FFFFFF'],
        'confetti',
        260
      );
      return { status: 'GOAL_SCORED', events };
    }
    if (inGoalMouthY && sim.ball.x > FIELD_RIGHT + 4) {
      sim.stats.homeGoals++;
      sim.netRippleRight = 1.0;
      sim.cameraShake = 11;
      sim.crowdExcitement = 1.0;
      sim.goalFreezeTimer = 2.1;
      sim.kickoffSide = 'AWAY';
      sim.stats.lastScorerName =
        sim.ball.lastTouchTeam === 'HOME' && sim.ball.lastTouchName
          ? sim.ball.lastTouchName
          : 'Potrero';
      sim.stats.lastScorerTeam = 'HOME';
      events.push('WHISTLE', 'GOAL');
      spawnParticles(
        sim,
        FIELD_RIGHT,
        sim.ball.y,
        14,
        36,
        ['#FACC15', '#10B981', '#38BDF8', '#F97316', '#FFFFFF'],
        'confetti',
        280
      );
      return { status: 'GOAL_SCORED', events };
    }

    if (sim.ball.y < FIELD_TOP + BALL_RADIUS) {
      sim.ball.y = FIELD_TOP + BALL_RADIUS;
      sim.ball.vy = Math.abs(sim.ball.vy) * 0.78;
      events.push('KICK');
    } else if (sim.ball.y > FIELD_BOTTOM - BALL_RADIUS) {
      sim.ball.y = FIELD_BOTTOM - BALL_RADIUS;
      sim.ball.vy = -Math.abs(sim.ball.vy) * 0.78;
      events.push('KICK');
    }

    if (!inGoalMouthY) {
      if (sim.ball.x < FIELD_LEFT + BALL_RADIUS) {
        sim.ball.x = FIELD_LEFT + BALL_RADIUS;
        sim.ball.vx = Math.abs(sim.ball.vx) * 0.78;
        events.push('KICK');
      } else if (sim.ball.x > FIELD_RIGHT - BALL_RADIUS) {
        sim.ball.x = FIELD_RIGHT - BALL_RADIUS;
        sim.ball.vx = -Math.abs(sim.ball.vx) * 0.78;
        events.push('KICK');
      }
    }

    if (sim.ball.pickupLockTimer <= 0 && sim.ball.z < 20) {
      for (const p of sim.players) {
        if (p.stunTimer > 0 || p.tackleCooldown > 0) continue;
        if (dist(p.x, p.y, sim.ball.x, sim.ball.y) < PLAYER_RADIUS + BALL_RADIUS + 2) {
          sim.ball.ownerId = p.id;
          sim.ball.lastTouchTeam = p.teamSide;
          sim.ball.lastTouchName = p.name;
          followBall(sim, p);
          break;
        }
      }
    }
  }

  sim.ball.trail = sim.ball.trail
    .map((t) => ({ ...t, alpha: t.alpha - safeDt * 3.2 }))
    .filter((t) => t.alpha > 0.02);

  return { status: 'PLAYING', events };
}
