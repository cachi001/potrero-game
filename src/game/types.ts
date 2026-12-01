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

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  passPressed: boolean;
  shootHeld: boolean;
  shootReleased: boolean;
  bicicletaPressed: boolean;
  ruletaPressed: boolean;
  sombreritoPressed: boolean;
  joyX: number;
  joyY: number;
}

export interface SimulationState {
  pitchId: PitchId;
  players: Player[];
  ball: Ball;
  activeHomeId: string;
  activeAwayId: string;
  shotChargeHome: number;
  shotChargeAway: number;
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
  kickoffSide: 'HOME' | 'AWAY';
}

export interface OnlineRoomSummary {
  code: string;
  hostName: string;
  homeTeam: TeamId;
  pitchId: PitchId;
  duration: number;
  playerCount: number;
  status: 'WAITING' | 'PLAYING' | 'GAME_OVER';
}

export interface OnlineRoomState {
  code: string;
  hostName: string;
  guestName: string | null;
  homeTeam: TeamId;
  awayTeam: TeamId;
  pitchId: PitchId;
  duration: number;
  status: 'WAITING' | 'PLAYING' | 'GOAL_CELEBRATION' | 'GAME_OVER';
  mySide: 'HOME' | 'AWAY';
}
