import type { PitchId } from './pitches.ts';
import { TEAMS } from './teams.ts';
import type {
  Ball,
  Difficulty,
  GameSoundEvent,
  InputState,
  Player,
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

const HOME_FORMATION: Array<{ x: number; y: number }> = [
  { x: 108, y: 360 },
  { x: 275, y: 230 },
  { x: 275, y: 490 },
  { x: 455, y: 215 },
  { x: 520, y: 375 },
];

const AWAY_FORMATION: Array<{ x: number; y: number }> = [
  { x: 1092, y: 360 },
  { x: 925, y: 230 },
  { x: 925, y: 490 },
  { x: 745, y: 505 },
  { x: 680, y: 345 },
];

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

function createTeamPlayers(teamId: TeamId, side: 'HOME' | 'AWAY'): Player[] {
  const cfg = TEAMS[teamId];
  const formation = side === 'HOME' ? HOME_FORMATION : AWAY_FORMATION;
  return cfg.roster.map((member, idx) => {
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
    };
  });
}

export function createInitialSimulation(
  homeTeam: TeamId,
  awayTeam: TeamId,
  durationSeconds: number,
  pitchId: PitchId = 'potrero'
): SimulationState {
  const players = [
    ...createTeamPlayers(homeTeam, 'HOME'),
    ...createTeamPlayers(awayTeam, 'AWAY'),
  ];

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
    players,
    ball,
    activeHomeId: 'HOME_5',
    activeAwayId: 'AWAY_5',
    shotChargeHome: 0,
    shotChargeAway: 0,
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
  sim.players.forEach((p, idx) => {
    const formation = p.teamSide === 'HOME' ? HOME_FORMATION : AWAY_FORMATION;
    const fIdx = idx % 5;
    let x = formation[fIdx].x;
    const y = formation[fIdx].y;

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
  sim.activeHomeId = 'HOME_5';
  sim.activeAwayId = 'AWAY_5';
  sim.shotChargeHome = 0;
  sim.shotChargeAway = 0;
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
    if (dist(player.x, player.y, opp.x, opp.y) <= stunRadius && opp.stunTimer <= 0) {
      opp.stunTimer = stunDur;
      opp.vx *= -0.35;
      opp.vy *= -0.35;
      sim.crowdExcitement = Math.min(1, sim.crowdExcitement + 0.22);
      spawnParticles(sim, opp.x, opp.y, 20, 6, ['#FACC15', '#38BDF8'], 'star', 85);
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

function findPassTarget(sim: SimulationState, passer: Player, aimAngle: number): Player | null {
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
    const distScore = 1 - Math.min(d, 600) / 700;
    const roleBonus = mate.role === 'ARQ' ? -0.6 : 0.25;
    const total = dirScore + distScore + roleBonus;

    if (total > bestScore) {
      bestScore = total;
      best = mate;
    }
  }
  return best;
}

function switchActivePlayer(sim: SimulationState, side: 'HOME' | 'AWAY') {
  const currentId = side === 'HOME' ? sim.activeHomeId : sim.activeAwayId;
  const candidates = sim.players.filter(
    (p) => p.teamSide === side && p.role !== 'ARQ' && p.id !== currentId
  );
  let closest: Player | null = null;
  let minDist = Infinity;
  for (const c of candidates) {
    const d = dist(c.x, c.y, sim.ball.x, sim.ball.y);
    if (d < minDist) {
      minDist = d;
      closest = c;
    }
  }
  if (closest) {
    if (side === 'HOME') sim.activeHomeId = closest.id;
    else sim.activeAwayId = closest.id;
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
  let mx = input.joyX;
  let my = input.joyY;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;

  const mag = Math.hypot(mx, my);
  if (mag > 1) {
    mx /= mag;
    my /= mag;
  }

  const hasBall = sim.ball.ownerId === player.id;

  if (player.stunTimer > 0) {
    player.vx *= 0.88;
    player.vy *= 0.88;
    return;
  }

  if (hasBall && player.skillTimer <= 0) {
    if (input.bicicletaPressed) {
      performSkillMove(sim, player, 'BICICLETA', events);
    } else if (input.ruletaPressed) {
      performSkillMove(sim, player, 'RULETA', events);
    } else if (input.sombreritoPressed) {
      performSkillMove(sim, player, 'SOMBRERITO', events);
    }
  } else if (!hasBall && input.sombreritoPressed) {
    switchActivePlayer(sim, player.teamSide);
  }

  if (input.passPressed) {
    if (hasBall) {
      const aimAngle = mag > 0.15 ? Math.atan2(my, mx) : player.facing;
      const target = findPassTarget(sim, player, aimAngle);
      if (target) {
        const tx = target.x + target.vx * 0.24;
        const ty = target.y + target.vy * 0.24;
        const angle = Math.atan2(ty - player.y, tx - player.x);
        const d = dist(player.x, player.y, tx, ty);
        const speed = clamp(340 + d * 0.65, 360, 620);
        player.facing = angle;
        kickBall(sim, player, Math.cos(angle) * speed, Math.sin(angle) * speed, 28, false, events);
        if (target.role !== 'ARQ') {
          if (isHome) sim.activeHomeId = target.id;
          else sim.activeAwayId = target.id;
        }
      } else {
        kickBall(sim, player, Math.cos(aimAngle) * 430, Math.sin(aimAngle) * 430, 20, false, events);
      }
      if (isHome) sim.shotChargeHome = 0;
      else sim.shotChargeAway = 0;
    } else {
      switchActivePlayer(sim, player.teamSide);
    }
  }

  const currentCharge = isHome ? sim.shotChargeHome : sim.shotChargeAway;
  if (hasBall) {
    if (input.shootHeld) {
      const next = clamp(currentCharge + dt * 1.8, 0.15, 1);
      if (isHome) sim.shotChargeHome = next;
      else sim.shotChargeAway = next;
    }
    if (input.shootReleased) {
      const power = Math.max(currentCharge, 0.55);
      if (isHome) sim.shotChargeHome = 0;
      else sim.shotChargeAway = 0;

      const goalX = isHome ? FIELD_RIGHT + 10 : FIELD_LEFT - 10;
      const aimY = FIELD_CY + my * 62;
      const angleToGoal = Math.atan2(aimY - player.y, goalX - player.x);
      const attackingDot = isHome ? Math.cos(player.facing) : -Math.cos(player.facing);
      const shotAngle = attackingDot > -0.25 ? angleToGoal : player.facing;

      const speed = 510 + power * 360;
      const vz = 75 + power * 135;
      player.facing = shotAngle;
      kickBall(sim, player, Math.cos(shotAngle) * speed, Math.sin(shotAngle) * speed, vz, true, events);
    }
  } else {
    if (isHome) sim.shotChargeHome = 0;
    else sim.shotChargeAway = 0;

    if (input.shootReleased && player.tackleCooldown <= 0) {
      player.tackleCooldown = 0.65;
      const angle = Math.atan2(sim.ball.y - player.y, sim.ball.x - player.x);
      player.facing = angle;
      player.vx = Math.cos(angle) * 340;
      player.vy = Math.sin(angle) * 340;
      spawnParticles(sim, player.x, player.y, 2, 5, ['#A7F3D0', '#E2E8F0'], 'circle', 80);
    }
  }

  if (player.skillTimer <= 0) {
    const sprinting = (input.sprint || mag > 0.88) && player.stamina > 4 && mag > 0.1;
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
        if (mate.role !== 'ARQ') {
          if (isHome) sim.activeHomeId = mate.id;
          else sim.activeAwayId = mate.id;
        }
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

function updateOutfieldAI(
  sim: SimulationState,
  p: Player,
  difficulty: Difficulty,
  dt: number,
  events: GameSoundEvent[],
  awayIsHuman: boolean
) {
  if (p.stunTimer > 0) {
    p.vx *= 0.88;
    p.vy *= 0.88;
    return;
  }
  if (p.skillTimer > 0) return;

  const isHome = p.teamSide === 'HOME';
  const attackDir = isHome ? 1 : -1;
  const oppGoalX = isHome ? FIELD_RIGHT : FIELD_LEFT;
  const hasBall = sim.ball.ownerId === p.id;
  const teamHasBall =
    sim.ball.ownerId !== null &&
    sim.players.find((pl) => pl.id === sim.ball.ownerId)?.teamSide === p.teamSide;

  const speedMult =
    difficulty === 'EASY' ? 0.84 : difficulty === 'NORMAL' ? 0.97 : 1.08;
  const maxSpeed = (hasBall ? 200 : 216) * (isHome || awayIsHuman ? 1.0 : speedMult);

  if (hasBall) {
    const distToGoal = dist(p.x, p.y, oppGoalX, FIELD_CY);
    const nearestOpp = sim.players
      .filter((o) => o.teamSide !== p.teamSide && o.role !== 'ARQ')
      .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
    const oppDist = nearestOpp ? dist(p.x, p.y, nearestOpp.x, nearestOpp.y) : 999;

    const skillChance = difficulty === 'EASY' ? 0.008 : difficulty === 'NORMAL' ? 0.024 : 0.04;
    if (oppDist < 72 && p.skillCooldown <= 0 && Math.random() < skillChance) {
      const skills: SkillType[] = ['BICICLETA', 'RULETA', 'SOMBRERITO'];
      performSkillMove(sim, p, skills[Math.floor(Math.random() * skills.length)], events);
      return;
    }

    const shootRange = isHome ? 320 : difficulty === 'EASY' ? 250 : 315;
    if (distToGoal < shootRange && Math.random() < (isHome ? 0.05 : 0.045 * speedMult)) {
      const targetY = FIELD_CY + (Math.random() - 0.5) * 110;
      const angle = Math.atan2(targetY - p.y, oppGoalX - p.x);
      const power = 0.55 + Math.random() * 0.4;
      const speed = 500 + power * 300;
      p.facing = angle;
      kickBall(sim, p, Math.cos(angle) * speed, Math.sin(angle) * speed, 70 + power * 100, true, events);
      return;
    }

    if (oppDist < 60 && Math.random() < 0.06) {
      const mate = findPassTarget(sim, p, isHome ? 0 : Math.PI);
      if (mate && (mate.x - p.x) * attackDir > -40) {
        const angle = Math.atan2(mate.y - p.y, mate.x - p.x);
        const d = dist(p.x, p.y, mate.x, mate.y);
        const speed = clamp(340 + d * 0.6, 360, 560);
        p.facing = angle;
        kickBall(sim, p, Math.cos(angle) * speed, Math.sin(angle) * speed, 24, false, events);
        if (mate.role !== 'ARQ') {
          if (isHome) sim.activeHomeId = mate.id;
          else if (awayIsHuman) sim.activeAwayId = mate.id;
        }
        return;
      }
    }

    let goalAngle = Math.atan2(FIELD_CY - p.y, oppGoalX - p.x);
    if (nearestOpp && oppDist < 110) {
      const awayFromOpp = Math.atan2(p.y - nearestOpp.y, p.x - nearestOpp.x);
      goalAngle = goalAngle + normalizeAngle(awayFromOpp - goalAngle) * 0.35;
    }
    p.facing = goalAngle;
    p.vx += (Math.cos(goalAngle) * maxSpeed - p.vx) * Math.min(1, dt * 10);
    p.vy += (Math.sin(goalAngle) * maxSpeed - p.vy) * Math.min(1, dt * 10);
    return;
  }

  const teammates = sim.players.filter(
    (m) => m.teamSide === p.teamSide && m.role !== 'ARQ'
  );
  const sortedByBall = [...teammates].sort(
    (a, b) => dist(a.x, a.y, sim.ball.x, sim.ball.y) - dist(b.x, b.y, sim.ball.x, sim.ball.y)
  );
  const isClosestPresser = sortedByBall[0]?.id === p.id;
  const isHumanControlledTeammate =
    p.id === sim.activeHomeId || (awayIsHuman && p.id === sim.activeAwayId);

  let targetX = p.homeX;
  let targetY = p.homeY;

  if (!teamHasBall && isClosestPresser && !isHumanControlledTeammate) {
    targetX = sim.ball.x;
    targetY = sim.ball.y;
  } else {
    const ballProgress = (sim.ball.x - FIELD_CX) / (FIELD_RIGHT - FIELD_LEFT);
    const shiftX = ballProgress * 320 + (teamHasBall ? attackDir * 70 : -attackDir * 55);
    targetX = clamp(p.homeX + shiftX, FIELD_LEFT + 110, FIELD_RIGHT - 110);
    targetY = clamp(p.homeY + (sim.ball.y - FIELD_CY) * 0.32, FIELD_TOP + 55, FIELD_BOTTOM - 55);
  }

  const dx = targetX - p.x;
  const dy = targetY - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 10) {
    const desiredSpeed = Math.min(maxSpeed, d * 4.5);
    p.vx += ((dx / d) * desiredSpeed - p.vx) * Math.min(1, dt * 9);
    p.vy += ((dy / d) * desiredSpeed - p.vy) * Math.min(1, dt * 9);
    p.facing = Math.atan2(p.vy, p.vx);
  } else {
    p.vx *= 0.85;
    p.vy *= 0.85;
    p.facing = Math.atan2(sim.ball.y - p.y, sim.ball.x - p.x);
  }
}

export interface StepResult {
  status: 'PLAYING' | 'GOAL_SCORED' | 'TIME_UP';
  events: GameSoundEvent[];
}

export function stepSimulation(
  sim: SimulationState,
  homeInput: InputState,
  difficulty: Difficulty,
  dt: number,
  awayHumanInput?: InputState
): StepResult {
  const safeDt = Math.min(dt, 0.04);
  const events: GameSoundEvent[] = [];
  const awayIsHuman = awayHumanInput !== undefined;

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

  sim.timeRemaining = Math.max(0, sim.timeRemaining - safeDt);
  if (sim.timeRemaining <= 0) {
    events.push('WHISTLE_LONG');
    return { status: 'TIME_UP', events };
  }

  if (sim.ball.ownerId) {
    const owner = sim.players.find((p) => p.id === sim.ball.ownerId);
    if (owner && owner.role !== 'ARQ') {
      if (owner.teamSide === 'HOME') sim.activeHomeId = owner.id;
      else if (awayIsHuman) sim.activeAwayId = owner.id;
    }
  }

  for (const p of sim.players) {
    p.skillTimer = Math.max(0, p.skillTimer - safeDt);
    if (p.skillTimer === 0) p.skill = 'NONE';
    p.skillCooldown = Math.max(0, p.skillCooldown - safeDt);
    p.stunTimer = Math.max(0, p.stunTimer - safeDt);
    p.tackleCooldown = Math.max(0, p.tackleCooldown - safeDt);
    p.diveTimer = Math.max(0, p.diveTimer - safeDt);
    p.kickAnimTimer = Math.max(0, p.kickAnimTimer - safeDt);

    if (p.role === 'ARQ') {
      updateGoalkeeperAI(sim, p, difficulty, events);
    } else if (p.id === sim.activeHomeId) {
      updateHumanPlayer(sim, p, homeInput, safeDt, events);
    } else if (awayIsHuman && p.id === sim.activeAwayId) {
      updateHumanPlayer(sim, p, awayHumanInput, safeDt, events);
    } else {
      updateOutfieldAI(sim, p, difficulty, safeDt, events, awayIsHuman);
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
          if (p.teamSide === 'HOME' && p.role !== 'ARQ') {
            sim.activeHomeId = p.id;
          } else if (awayIsHuman && p.teamSide === 'AWAY' && p.role !== 'ARQ') {
            sim.activeAwayId = p.id;
          }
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
