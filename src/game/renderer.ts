import {
  FIELD_BOTTOM,
  FIELD_CX,
  FIELD_CY,
  FIELD_LEFT,
  FIELD_RIGHT,
  FIELD_TOP,
  GOAL_BOTTOM,
  GOAL_DEPTH,
  GOAL_TOP,
  PITCH_H,
  PITCH_W,
} from './engine';
import { PITCHES, PitchConfig } from './pitches';
import { TEAMS } from './teams';
import { Ball, Player, SimulationState, TeamConfig, TeamId } from './types';

const INK = '#141B29';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawGraphicBoard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  primary: string,
  accent: string
) {
  ctx.save();
  ctx.fillStyle = primary;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.clip();

  // Clean diagonal stadium chevron stripes (no text or button labels!)
  ctx.fillStyle = accent;
  for (let sx = -20; sx < w + 20; sx += 34) {
    ctx.beginPath();
    ctx.moveTo(x + sx, y + h);
    ctx.lineTo(x + sx + 14, y + h);
    ctx.lineTo(x + sx + 24, y);
    ctx.lineTo(x + sx + 10, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, x, y, w, h, 4);
  ctx.stroke();
}

function drawPitchAndStadium(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  pitch: PitchConfig,
  nowSec: number
) {
  // Stadium apron background
  ctx.fillStyle = pitch.apronColor;
  ctx.fillRect(0, 0, PITCH_W, PITCH_H);

  // Beach ocean ripples or concrete grid depending on pitch
  if (pitch.isSand) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    for (let y = 14; y < PITCH_H; y += 36) {
      ctx.beginPath();
      for (let x = 0; x <= PITCH_W; x += 40) {
        const wy = y + Math.sin(x * 0.02 + nowSec * 1.6 + y) * 3;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    // Wooden deck frame around beach court
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, FIELD_LEFT - 26, FIELD_TOP - 28, FIELD_RIGHT - FIELD_LEFT + 52, FIELD_BOTTOM - FIELD_TOP + 56, 18);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < PITCH_W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, PITCH_H);
      ctx.stroke();
    }
  }

  // Animated cartoon spectators in top & bottom bleachers
  const jumpSpeed = 3.5 + sim.crowdExcitement * 7;
  const jumpAmp = 2 + sim.crowdExcitement * 5;
  for (const s of sim.spectators) {
    const bounce = Math.abs(Math.sin(nowSec * jumpSpeed + s.phase)) * jumpAmp;
    const sy = s.y - bounce;

    ctx.fillStyle = s.shirtColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, sy + 9, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = s.skinColor;
    ctx.beginPath();
    ctx.arc(s.x, sy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = s.hairColor;
    ctx.beginPath();
    ctx.arc(s.x, sy - 2, 7.2, Math.PI, 0);
    ctx.fill();
  }

  // Clean graphic perimeter boards (NO text/buttons on pitch borders)
  const boardCount = 6;
  const boardW = (FIELD_RIGHT - FIELD_LEFT) / boardCount;
  for (let i = 0; i < boardCount; i++) {
    const bx = FIELD_LEFT + i * boardW;
    const c1 = pitch.boardPalette[i % pitch.boardPalette.length];
    const c2 = pitch.boardPalette[(i + 1) % pitch.boardPalette.length];

    drawGraphicBoard(ctx, bx + 2, FIELD_TOP - 21, boardW - 4, 16, c1, 'rgba(255,255,255,0.22)');
    drawGraphicBoard(ctx, bx + 2, FIELD_BOTTOM + 5, boardW - 4, 16, c2, 'rgba(255,255,255,0.22)');
  }

  // Turf / Court surface
  ctx.save();
  drawRoundedRect(ctx, FIELD_LEFT, FIELD_TOP, FIELD_RIGHT - FIELD_LEFT, FIELD_BOTTOM - FIELD_TOP, 14);
  ctx.clip();

  const stripeCount = 12;
  const stripeW = (FIELD_RIGHT - FIELD_LEFT) / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? pitch.turfA : pitch.turfB;
    ctx.fillRect(FIELD_LEFT + i * stripeW, FIELD_TOP, stripeW + 1, FIELD_BOTTOM - FIELD_TOP);
  }

  // Urban court painted zones
  if (pitch.isUrban) {
    ctx.fillStyle = 'rgba(217, 93, 57, 0.78)';
    ctx.fillRect(FIELD_LEFT + 2, FIELD_CY - 132, 122, 264);
    ctx.fillRect(FIELD_RIGHT - 124, FIELD_CY - 132, 122, 264);
    ctx.beginPath();
    ctx.arc(FIELD_CX, FIELD_CY, 78, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sand texture speckles
  if (pitch.isSand) {
    ctx.fillStyle = 'rgba(180, 110, 30, 0.14)';
    for (let sx = FIELD_LEFT + 25; sx < FIELD_RIGHT; sx += 46) {
      for (let sy = FIELD_TOP + 22; sy < FIELD_BOTTOM; sy += 42) {
        ctx.beginPath();
        ctx.arc(sx + ((sy * 3) % 15), sy + ((sx * 7) % 11), 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Lighting overlay
  const grad = ctx.createRadialGradient(FIELD_CX, FIELD_CY, 60, FIELD_CX, FIELD_CY, 640);
  if (pitch.isNight) {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.34)');
  } else {
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.08)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.12)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(FIELD_LEFT, FIELD_TOP, FIELD_RIGHT - FIELD_LEFT, FIELD_BOTTOM - FIELD_TOP);

  // Night stadium floodlight beams from corners
  if (pitch.isNight) {
    for (const [lx, ly] of [
      [FIELD_LEFT, FIELD_TOP],
      [FIELD_RIGHT, FIELD_TOP],
      [FIELD_LEFT, FIELD_BOTTOM],
      [FIELD_RIGHT, FIELD_BOTTOM],
    ]) {
      const beam = ctx.createRadialGradient(lx, ly, 10, lx, ly, 260);
      beam.addColorStop(0, 'rgba(254, 249, 195, 0.25)');
      beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(FIELD_LEFT, FIELD_TOP, FIELD_RIGHT - FIELD_LEFT, FIELD_BOTTOM - FIELD_TOP);
    }
  }

  // Pitch markings
  ctx.strokeStyle = pitch.lineColor;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(FIELD_LEFT + 2, FIELD_TOP + 2, FIELD_RIGHT - FIELD_LEFT - 4, FIELD_BOTTOM - FIELD_TOP - 4);

  ctx.beginPath();
  ctx.moveTo(FIELD_CX, FIELD_TOP);
  ctx.lineTo(FIELD_CX, FIELD_BOTTOM);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(FIELD_CX, FIELD_CY, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = pitch.lineColor;
  ctx.beginPath();
  ctx.arc(FIELD_CX, FIELD_CY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const boxW = 122;
  const boxH = 264;
  ctx.strokeRect(FIELD_LEFT + 2, FIELD_CY - boxH / 2, boxW, boxH);
  ctx.strokeRect(FIELD_RIGHT - boxW - 2, FIELD_CY - boxH / 2, boxW, boxH);

  ctx.beginPath();
  ctx.arc(FIELD_LEFT + 92, FIELD_CY, 4.5, 0, Math.PI * 2);
  ctx.arc(FIELD_RIGHT - 92, FIELD_CY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(FIELD_LEFT + 92, FIELD_CY, 56, -0.78, 0.78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD_RIGHT - 92, FIELD_CY, 56, Math.PI - 0.78, Math.PI + 0.78);
  ctx.stroke();

  const cr = 22;
  ctx.beginPath();
  ctx.arc(FIELD_LEFT + 2, FIELD_TOP + 2, cr, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD_RIGHT - 2, FIELD_TOP + 2, cr, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD_RIGHT - 2, FIELD_BOTTOM - 2, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD_LEFT + 2, FIELD_BOTTOM - 2, cr, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Outer pitch ink outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, FIELD_LEFT, FIELD_TOP, FIELD_RIGHT - FIELD_LEFT, FIELD_BOTTOM - FIELD_TOP, 14);
  ctx.stroke();

  drawGoal(ctx, 'LEFT', sim.netRippleLeft, pitch);
  drawGoal(ctx, 'RIGHT', sim.netRippleRight, pitch);
}

function drawGoal(
  ctx: CanvasRenderingContext2D,
  side: 'LEFT' | 'RIGHT',
  ripple: number,
  pitch: PitchConfig
) {
  const isLeft = side === 'LEFT';
  const gx = isLeft ? FIELD_LEFT - GOAL_DEPTH : FIELD_RIGHT;
  const postX = isLeft ? FIELD_LEFT : FIELD_RIGHT;
  const bulge = Math.sin(ripple * Math.PI * 3) * ripple * 12 * (isLeft ? -1 : 1);

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  if (isLeft) {
    ctx.moveTo(postX, GOAL_TOP);
    ctx.quadraticCurveTo(gx + bulge, FIELD_CY, gx, GOAL_TOP + 6);
    ctx.lineTo(gx + bulge * 0.8, GOAL_BOTTOM - 6);
    ctx.lineTo(postX, GOAL_BOTTOM);
  } else {
    ctx.moveTo(postX, GOAL_TOP);
    ctx.lineTo(gx + GOAL_DEPTH + bulge * 0.8, GOAL_TOP + 6);
    ctx.lineTo(gx + GOAL_DEPTH + bulge, GOAL_BOTTOM - 6);
    ctx.lineTo(postX, GOAL_BOTTOM);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = pitch.netColor;
  ctx.lineWidth = 1.5;
  const netLeft = isLeft ? gx + bulge * 0.5 : postX;
  const netRight = isLeft ? postX : gx + GOAL_DEPTH + bulge * 0.5;
  for (let y = GOAL_TOP + 10; y < GOAL_BOTTOM; y += 13) {
    ctx.beginPath();
    ctx.moveTo(netLeft, y);
    ctx.lineTo(netRight, y);
    ctx.stroke();
  }
  for (let x = netLeft; x <= netRight; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, GOAL_TOP + 3);
    ctx.lineTo(x, GOAL_BOTTOM - 3);
    ctx.stroke();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (isLeft) {
    ctx.moveTo(postX, GOAL_TOP);
    ctx.lineTo(gx, GOAL_TOP + 4);
    ctx.lineTo(gx, GOAL_BOTTOM - 4);
    ctx.lineTo(postX, GOAL_BOTTOM);
  } else {
    ctx.moveTo(postX, GOAL_TOP);
    ctx.lineTo(gx + GOAL_DEPTH, GOAL_TOP + 4);
    ctx.lineTo(gx + GOAL_DEPTH, GOAL_BOTTOM - 4);
    ctx.lineTo(postX, GOAL_BOTTOM);
  }
  ctx.stroke();

  ctx.strokeStyle = pitch.postColor;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  for (const py of [GOAL_TOP, GOAL_BOTTOM]) {
    ctx.fillStyle = pitch.postColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(postX, py, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHair(
  ctx: CanvasRenderingContext2D,
  style: Player['hairStyle'],
  color: string,
  accentColor: string
) {
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;

  if (style === 'afro') {
    ctx.beginPath();
    ctx.arc(0, -4, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(-10, -14);
    ctx.lineTo(-4, -10);
    ctx.lineTo(0, -17);
    ctx.lineTo(5, -10);
    ctx.lineTo(10, -14);
    ctx.lineTo(9, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'mohawk') {
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(-3, -17);
    ctx.lineTo(0, -19);
    ctx.lineTo(4, -16);
    ctx.lineTo(4, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'ponytail') {
    ctx.beginPath();
    ctx.arc(-9, -3, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -4, 9.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'curly') {
    for (const [cx, cy, r] of [
      [-6, -8, 5],
      [0, -11, 5.5],
      [6, -8, 5],
      [-8, -4, 4],
      [8, -4, 4],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style === 'headband') {
    ctx.beginPath();
    ctx.arc(0, -4, 9.8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.fillRect(-9.5, -7, 19, 3.8);
    ctx.strokeRect(-9.5, -7, 19, 3.8);
  } else {
    ctx.beginPath();
    ctx.arc(0, -3.5, 9.5, Math.PI * 1.05, -0.05);
    ctx.fill();
  }
}

function drawCartoonPlayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  team: TeamConfig,
  isControlledByMe: boolean,
  isControlledByRemote: boolean,
  hasBall: boolean,
  shotCharge: number,
  nowSec: number
) {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isControlledByRemote && !isControlledByMe) {
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 11, 20, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (isControlledByMe) {
    ctx.strokeStyle = hasBall ? '#FACC15' : '#22C55E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 11, 20, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    const ax = Math.cos(p.facing) * 24;
    const ay = Math.sin(p.facing) * 12 + 11;
    ctx.fillStyle = hasBall ? '#FACC15' : '#22C55E';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
    ctx.fill();

    if (shotCharge > 0.05) {
      ctx.strokeStyle = shotCharge > 0.75 ? '#EF4444' : '#FACC15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 11, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * shotCharge);
      ctx.stroke();
    }
  }

  if (p.skill === 'BICICLETA' && p.skillTimer > 0) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 8, 25, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.skill === 'RULETA' && p.skillTimer > 0) {
    const spin = (1 - p.skillTimer / 0.5) * Math.PI * 2;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 2, 24, spin, spin + Math.PI * 1.4);
    ctx.stroke();
  } else if (p.skill === 'SOMBRERITO' && p.skillTimer > 0) {
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -10, 22, Math.PI, 0);
    ctx.stroke();
  }

  const speed = Math.hypot(p.vx, p.vy);
  const bob = speed > 15 ? Math.abs(Math.sin(p.stridePhase * 2)) * 3 : 0;
  ctx.translate(0, -bob);

  if (p.diveTimer > 0) {
    ctx.rotate(p.diveDirY * 0.65);
  } else if (p.skill === 'RULETA' && p.skillTimer > 0) {
    const spinAngle = (1 - p.skillTimer / 0.5) * Math.PI * 2 * p.skillDir;
    ctx.rotate(spinAngle * 0.25);
  } else if (speed > 20) {
    ctx.rotate(Math.cos(p.facing) * 0.09);
  }

  const jerseyColor = p.role === 'ARQ' ? team.keeperColor : team.primaryColor;
  const legSwing = speed > 15 ? Math.sin(p.stridePhase * 2) * 5.5 : 0;
  const kickLift = p.kickAnimTimer > 0 ? Math.sin((p.kickAnimTimer / 0.2) * Math.PI) * 6 : 0;

  for (const side of [-1, 1]) {
    const lx = side * 5;
    const swing = side * legSwing + (side === 1 ? kickLift : 0);

    ctx.fillStyle = p.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, lx - 3, 4 + swing * 0.4, 6, 9, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = side === 1 ? '#111827' : '#1E293B';
    drawRoundedRect(ctx, lx - 3.5, 10 + swing * 0.6, 7.5, 4.5, 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = team.shortsColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -9.5, 0, 19, 8, 3);
  ctx.fill();
  ctx.stroke();

  for (const side of [-1, 1]) {
    const armX = side * 11.5;
    const armY = -9 - side * legSwing * 0.5;
    ctx.fillStyle = p.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(armX, armY + 4, p.role === 'ARQ' ? 4.8 : 3.5, 0, Math.PI * 2);
    if (p.role === 'ARQ') {
      ctx.fillStyle = '#F8FAFC';
    }
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = jerseyColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, -10.5, -14, 21, 16, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = team.secondaryColor;
  ctx.fillRect(-3.5, -13, 7, 14);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.font = '700 9.5px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(String(p.number), 0, -6);
  ctx.fillText(String(p.number), 0, -6);

  ctx.save();
  ctx.translate(0, -22);

  ctx.fillStyle = p.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-9.5, 0, 2.6, 0, Math.PI * 2);
  ctx.arc(9.5, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = p.skin;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(0, 0, 9.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawHair(ctx, p.hairStyle, p.hairColor, team.primaryColor);

  const lookX = Math.cos(p.facing) * 2.2;
  const lookY = Math.sin(p.facing) * 1.4;

  if (p.stunTimer > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (const ex of [-3.4, 3.4]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2, -2);
      ctx.lineTo(ex + 2, 1.5);
      ctx.moveTo(ex + 2, -2);
      ctx.lineTo(ex - 2, 1.5);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 4.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    for (let s = 0; s < 3; s++) {
      const sa = nowSec * 6 + (s * Math.PI * 2) / 3;
      const sx = Math.cos(sa) * 11;
      const sy = -16 + Math.sin(sa) * 3.5;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    for (const ex of [-3.5, 3.5]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + lookX * 0.4, -0.5 + lookY * 0.4, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + lookX * 0.85, -0.5 + lookY * 0.85, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (hasBall || isControlledByMe) {
      ctx.arc(lookX * 0.5, 3.2, 3.2, 0.15, Math.PI - 0.15);
    } else {
      ctx.moveTo(-2.5 + lookX * 0.5, 4.2);
      ctx.lineTo(2.5 + lookX * 0.5, 4.2);
    }
    ctx.stroke();
  }

  ctx.restore();

  if (isControlledByMe) {
    const bounce = Math.sin(nowSec * 6) * 2;
    ctx.fillStyle = hasBall ? '#FACC15' : '#22C55E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -40 + bounce);
    ctx.lineTo(-5.5, -48 + bounce);
    ctx.lineTo(5.5, -48 + bounce);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.strokeText(p.name, 0, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(p.name, 0, 26);
  }

  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, ball: Ball) {
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    ctx.fillStyle = `rgba(253, 224, 71, ${t.alpha * 0.38})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z * 0.65, 5 + (i / ball.trail.length) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const shadowScale = Math.max(0.45, 1 - ball.z / 130);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.ellipse(
    ball.x + ball.z * 0.15,
    ball.y + 6,
    10 * shadowScale,
    5 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  const visualY = ball.y - ball.z * 0.72;
  const r = 9.5 + Math.min(4, ball.z * 0.055);

  ctx.save();
  ctx.translate(ball.x, visualY);
  ctx.rotate(ball.rotation);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const px = Math.cos(a) * (r * 0.38);
    const py = Math.sin(a) * (r * 0.38);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (r * 0.85), Math.sin(a) * (r * 0.85), r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderSimulation(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  homeTeamId: TeamId,
  awayTeamId: TeamId,
  nowMs: number,
  controlledSide: 'HOME' | 'AWAY' = 'HOME',
  isOnline = false
) {
  const nowSec = nowMs / 1000;
  const homeTeam = TEAMS[homeTeamId];
  const awayTeam = TEAMS[awayTeamId];
  const pitch = PITCHES[sim.pitchId] || PITCHES.potrero;

  ctx.save();

  if (sim.cameraShake > 0.2) {
    const sx = (Math.random() - 0.5) * sim.cameraShake;
    const sy = (Math.random() - 0.5) * sim.cameraShake;
    ctx.translate(sx, sy);
  }

  drawPitchAndStadium(ctx, sim, pitch, nowSec);

  type DrawItem =
    | { kind: 'player'; y: number; player: Player }
    | { kind: 'ball'; y: number };

  const items: DrawItem[] = sim.players.map((p) => ({
    kind: 'player',
    y: p.y,
    player: p,
  }));
  items.push({ kind: 'ball', y: sim.ball.y + 1 });
  items.sort((a, b) => a.y - b.y);

  const myActiveId = controlledSide === 'HOME' ? sim.activeHomeId : sim.activeAwayId;
  const remoteActiveId = controlledSide === 'HOME' ? sim.activeAwayId : sim.activeHomeId;
  const myCharge = controlledSide === 'HOME' ? sim.shotChargeHome : sim.shotChargeAway;

  for (const item of items) {
    if (item.kind === 'ball') {
      drawBall(ctx, sim.ball);
    } else {
      const p = item.player;
      const team = p.teamSide === 'HOME' ? homeTeam : awayTeam;
      const isMe = p.id === myActiveId;
      const isRemote = isOnline && p.id === remoteActiveId;
      const hasBall = sim.ball.ownerId === p.id;
      drawCartoonPlayer(
        ctx,
        p,
        team,
        isMe,
        isRemote,
        hasBall,
        isMe ? myCharge : 0,
        nowSec
      );
    }
  }

  for (const pt of sim.particles) {
    const alpha = Math.min(1, pt.life / 0.35);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y - pt.z * 0.7);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;

    if (pt.shape === 'confetti') {
      ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.65);
    } else if (pt.shape === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? pt.size * 1.2 : pt.size * 0.45;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const c of sim.callouts) {
    const alpha = Math.min(1, (c.life / c.maxLife) * 1.6);
    const popScale = c.scale * (1 + (1 - c.life / c.maxLife) * 0.14);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);
    ctx.scale(popScale, popScale);
    ctx.font = '700 17px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}
