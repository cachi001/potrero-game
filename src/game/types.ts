import type { ActionFlags } from './actions.ts';
import type { PitchId } from './pitches.ts';

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'GOAL_CELEBRATION'
  | 'GAME_OVER';

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD';

export type TeamId = 'tigres' | 'celeste' | 'furia' | 'dragones';

export type PlayerRole = 'ARQ' | 'DEF' | 'ALA' | 'DEL';

export type HairStyle =
  | 'spiky'
  | 'afro'
  | 'mohawk'
  | 'ponytail'
  | 'curly'
  | 'buzz'
  | 'headband';

export type SkillType = 'NONE' | 'BICICLETA' | 'RULETA' | 'SOMBRERITO';

export type GameSoundEvent =
  | 'WHISTLE'
  | 'WHISTLE_LONG'
  | 'KICK'
  | 'POWER_SHOT'
  | 'BICICLETA'
  | 'RULETA'
  | 'SOMBRERITO'
  | 'POST'
  | 'SAVE'
  | 'GOAL';

export interface PlayerAppearance {
  name: string;
  number: number;
  role: PlayerRole;
  skin: string;
  hairStyle: HairStyle;
  hairColor: string;
}

export interface TeamConfig {
  id: TeamId;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  socksColor: string;
  keeperColor: string;
  accentColor: string;
  roster: PlayerAppearance[];
}

export interface Player {
  id: string;
  teamSide: 'HOME' | 'AWAY';
  role: PlayerRole;
  number: number;
  name: string;
  skin: string;
  hairStyle: HairStyle;
  hairColor: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  facing: number;
  stamina: number;
  stridePhase: number;
  skill: SkillType;
  skillTimer: number;
  skillCooldown: number;
  skillDir: number;
  stunTimer: number;
  tackleCooldown: number;
  diveTimer: number;
  diveDirY: number;
  kickAnimTimer: number;
  /** Carga del remate (0 = sin cargar), para el jugador que maneja una persona. */
  shotCharge: number;
  /** Tiempo que queda para leer la gambeta de un rival (0 = nada que leer). */
  readWindow: number;
  /** Mareo que se aplica si no la lee a tiempo. */
  pendingStun: number;
  /** Quite en curso (botón ○ sin pelota). */
  tackleTimer: number;
  /** Barrida en curso (botón △ sin pelota). */
  slideTimer: number;
  /** Espera antes de poder volver a quitar o barrer. */
  actionCooldown: number;
}

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  rotation: number;
  ownerId: string | null;
  lastTouchTeam: 'HOME' | 'AWAY' | null;
  lastTouchName: string | null;
  pickupLockTimer: number;
  trail: Array<{ x: number; y: number; z: number; alpha: number }>;
}

export interface FloatingCallout {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star' | 'confetti';
  rotation: number;
}

export interface Spectator {
  x: number;
  y: number;
  shirtColor: string;
  skinColor: string;
  hairColor: string;
  phase: number;
}

export interface MatchStats {
  homeGoals: number;
  awayGoals: number;
  homeShots: number;
  awayShots: number;
  homeSkills: number;
  awaySkills: number;
  homePasses: number;
  awayPasses: number;
  lastScorerName: string | null;
  lastScorerTeam: 'HOME' | 'AWAY' | null;
}

/**
 * Entrada de un jugador humano, en términos de acciones (ver actions.ts).
 * `pressed` y `released` son flancos de un solo paso; `held` es lo que está apretado.
 * `aim` es el punto de la cancha al que apunta el mouse (si la configuración lo usa).
 */
export interface InputState {
  moveX: number;
  moveY: number;
  held: ActionFlags;
  pressed: ActionFlags;
  released: ActionFlags;
  aim: { x: number; y: number } | null;
}

export type GameMode = '1v1' | '3v3' | '5v5';

export type TeamSide = 'HOME' | 'AWAY';

export interface SimulationState {
  pitchId: PitchId;
  mode: GameMode;
  /** Online 3v3/5v5: no hay jugadores de la IA, solo personas. */
  humansOnly?: boolean;
  /** Esperando que entren todos: el reloj no corre y los goles no cuentan (se juega libre). */
  warmup?: boolean;
  players: Player[];
  ball: Ball;
  /** Qué controlador (persona) maneja cada jugador. Un jugador que no figura lo maneja la IA. */
  controllers: Record<string, string>;
  /** Posición elegida por cada persona (id de jugador): vuelve ahí en cada saque del medio. */
  slots: Record<string, string>;
  timeRemaining: number;
  totalDuration: number;
  stats: MatchStats;
  callouts: FloatingCallout[];
  particles: Particle[];
  spectators: Spectator[];
  netRippleLeft: number;
  netRippleRight: number;
  cameraShake: number;
  goalFreezeTimer: number;
  nextCalloutId: number;
  crowdExcitement: number;
  kickoffSide: TeamSide;
}

export interface OnlineRoomSummary {
  code: string;
  hostName: string;
  mode: GameMode;
  homeTeam: TeamId;
  awayTeam: TeamId;
  pitchId: PitchId;
  duration: number;
  playerCount: number;
  capacity: number;
  status: 'WAITING' | 'PLAYING' | 'GAME_OVER';
}

export interface OnlineMember {
  id: string;
  name: string;
}

/** Un lugar de la sala: la persona que lo ocupa, o null si lo juega la IA. */
export type OnlineSlot = OnlineMember | null;

export interface OnlineRoomState {
  code: string;
  youId: string;
  hostId: string;
  mode: GameMode;
  homeTeam: TeamId;
  awayTeam: TeamId;
  pitchId: PitchId;
  duration: number;
  status: 'WAITING' | 'PLAYING' | 'GOAL_CELEBRATION' | 'GAME_OVER';
  members: OnlineMember[];
  slots: Record<TeamSide, OnlineSlot[]>;
}
