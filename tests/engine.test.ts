// Tests del motor (src/game/engine.ts). Son la red de seguridad: si un cambio
// rompe goles, reloj, pases, remates o gambetas, fallan acá antes de jugar.
// Correr con: npm test
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  controlledPlayer,
  createEmptyInput,
  createInitialSimulation,
  LOCAL_CONTROLLER,
  moveController,
  FIELD_BOTTOM,
  FIELD_CY,
  FIELD_LEFT,
  FIELD_RIGHT,
  FIELD_TOP,
  GOAL_TOP,
  mergeInputEdges,
  sanitizeInput,
  stepSimulation,
} from '../src/game/engine.ts';
import type { ActionId } from '../src/game/actions.ts';
import type { Difficulty, InputState, Player, SimulationState } from '../src/game/types.ts';

const DT = 1 / 60;

/** Un paso del motor con la entrada de la persona local. */
function step(sim: SimulationState, inp: InputState, difficulty: Difficulty, dt: number) {
  return stepSimulation(sim, { [LOCAL_CONTROLLER]: inp }, difficulty, dt);
}

interface InputOpts {
  move?: [number, number];
  press?: ActionId[];
  hold?: ActionId[];
  release?: ActionId[];
  aim?: { x: number; y: number };
}

/** Arma una entrada en términos de acciones. */
function input(opts: InputOpts = {}): InputState {
  const inp = createEmptyInput();
  if (opts.move) [inp.moveX, inp.moveY] = opts.move;
  for (const a of opts.press ?? []) inp.pressed[a] = true;
  for (const a of opts.hold ?? []) inp.held[a] = true;
  for (const a of opts.release ?? []) inp.released[a] = true;
  inp.aim = opts.aim ?? null;
  return inp;
}

function player(sim: SimulationState, id: string): Player {
  const p = sim.players.find((pl) => pl.id === id);
  assert.ok(p, `no existe el jugador ${id}`);
  return p;
}

/** Saca a todos los jugadores de la zona de juego para que no toquen la pelota. */
function parkPlayersAway(sim: SimulationState) {
  for (const p of sim.players) {
    p.x = p.teamSide === 'HOME' ? 300 : 900;
    p.y = FIELD_TOP + 20;
    p.vx = 0;
    p.vy = 0;
  }
}

/** Da la pelota a un jugador, en el medio de la cancha y lejos de rivales. */
function giveBall(sim: SimulationState, id: string) {
  parkPlayersAway(sim);
  const p = player(sim, id);
  p.x = 600;
  p.y = FIELD_CY;
  p.facing = p.teamSide === 'HOME' ? 0 : Math.PI;
  sim.ball.ownerId = id;
  sim.ball.pickupLockTimer = 0;
  if (p.teamSide === 'HOME') moveController(sim, LOCAL_CONTROLLER, id);
}

// Math.random determinístico para que la IA haga siempre lo mismo.
const realRandom = Math.random;
beforeEach(() => {
  let seed = 12345;
  Math.random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
});
afterEach(() => {
  Math.random = realRandom;
});

describe('creación del partido', () => {
  it('arma 5 jugadores por lado, con un arquero cada uno', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    for (const side of ['HOME', 'AWAY'] as const) {
      const team = sim.players.filter((p) => p.teamSide === side);
      assert.equal(team.length, 5);
      assert.equal(team.filter((p) => p.role === 'ARQ').length, 1);
    }
  });

  it('pone a todos dentro de la cancha y la pelota en el centro', () => {
    const sim = createInitialSimulation('furia', 'dragones', 90, 'playa');
    for (const p of sim.players) {
      assert.ok(p.x >= FIELD_LEFT && p.x <= FIELD_RIGHT, `${p.id} fuera en x`);
      assert.ok(p.y >= FIELD_TOP && p.y <= FIELD_BOTTOM, `${p.id} fuera en y`);
    }
    assert.equal(sim.ball.y, FIELD_CY);
    assert.equal(sim.ball.ownerId, null);
    assert.equal(sim.timeRemaining, 90);
    assert.equal(sim.pitchId, 'playa');
  });
});

describe('reloj', () => {
  it('descuenta el tiempo en cada paso', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    step(sim, input(), 'NORMAL', DT);
    assert.ok(sim.timeRemaining < 120);
  });

  it('termina el partido con pitazo largo', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    sim.timeRemaining = 0.01;
    const res = step(sim, input(), 'NORMAL', DT);
    assert.equal(res.status, 'TIME_UP');
    assert.ok(res.events.includes('WHISTLE_LONG'));
  });

  it('no avanza más de 0,04 s por paso aunque el cuadro tarde mucho', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    step(sim, input(), 'NORMAL', 5);
    assert.ok(120 - sim.timeRemaining <= 0.04 + 1e-9);
  });
});

describe('goles', () => {
  function shootLoose(sim: SimulationState, x: number, vx: number) {
    parkPlayersAway(sim);
    sim.ball.ownerId = null;
    sim.ball.x = x;
    sim.ball.y = FIELD_CY;
    sim.ball.z = 0;
    sim.ball.vx = vx;
    sim.ball.vy = 0;
    sim.ball.vz = 0;
  }

  it('gol del local al entrar por el arco derecho', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    shootLoose(sim, FIELD_RIGHT - 2, 900);
    sim.ball.lastTouchTeam = 'HOME';
    sim.ball.lastTouchName = 'Nacho';
    let res = step(sim, input(), 'NORMAL', DT);
    for (let i = 0; i < 5 && res.status !== 'GOAL_SCORED'; i++) {
      res = step(sim, input(), 'NORMAL', DT);
    }
    assert.equal(res.status, 'GOAL_SCORED');
    assert.equal(sim.stats.homeGoals, 1);
    assert.equal(sim.stats.lastScorerName, 'Nacho');
    assert.equal(sim.kickoffSide, 'AWAY');
    assert.ok(res.events.includes('GOAL'));
  });

  it('gol del visitante al entrar por el arco izquierdo', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    shootLoose(sim, FIELD_LEFT + 2, -900);
    let res = step(sim, input(), 'NORMAL', DT);
    for (let i = 0; i < 5 && res.status !== 'GOAL_SCORED'; i++) {
      res = step(sim, input(), 'NORMAL', DT);
    }
    assert.equal(res.status, 'GOAL_SCORED');
    assert.equal(sim.stats.awayGoals, 1);
  });

  it('después del festejo vuelve al saque del medio', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    shootLoose(sim, FIELD_RIGHT - 2, 900);
    for (let i = 0; i < 5; i++) step(sim, input(), 'NORMAL', DT);
    assert.ok(sim.goalFreezeTimer > 0);
    for (let i = 0; i < 200 && sim.goalFreezeTimer > 0; i++) {
      step(sim, input(), 'NORMAL', DT);
    }
    assert.equal(sim.ball.ownerId, null);
    assert.equal(sim.ball.vx, 0);
    assert.equal(sim.stats.homeGoals, 1);
  });

  it('la pelota rebota en el palo', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    parkPlayersAway(sim);
    sim.ball.ownerId = null;
    sim.ball.x = FIELD_RIGHT - 20;
    sim.ball.y = GOAL_TOP;
    sim.ball.vx = 600;
    sim.ball.vy = 0;
    let sawPost = false;
    for (let i = 0; i < 10 && !sawPost; i++) {
      const res = step(sim, input(), 'NORMAL', DT);
      sawPost = res.events.includes('POST');
    }
    assert.ok(sawPost, 'esperaba el evento POST');
    assert.ok(sim.ball.vx < 0, 'la pelota debería volver');
  });
});

describe('botón ✕ (pase / cambiar)', () => {
  it('con pelota: pase, suelta la pelota y suma un pase', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const res = step(sim, input({ press: ['pass'] }), 'NORMAL', DT);
    assert.equal(sim.stats.homePasses, 1);
    assert.notEqual(sim.ball.ownerId, 'HOME_5');
    assert.ok(res.events.includes('KICK'));
  });

  it('sin pelota: cambia al compañero más cercano a la pelota', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'AWAY_5');
    moveController(sim, LOCAL_CONTROLLER, 'HOME_5');
    const closest = player(sim, 'HOME_4');
    closest.x = 560;
    closest.y = FIELD_CY;
    step(sim, input({ press: ['switchPlayer'] }), 'NORMAL', DT);
    assert.equal(controlledPlayer(sim, LOCAL_CONTROLLER)?.id, 'HOME_4');
  });

});

/** Pone a HOME_5 (controlado) a `gap` px de AWAY_5, que tiene la pelota. */
function defendAgainst(sim: SimulationState, gap: number): Player {
  giveBall(sim, 'AWAY_5');
  const carrier = player(sim, 'AWAY_5');
  carrier.facing = Math.PI;
  const me = player(sim, 'HOME_5');
  me.x = sim.ball.x - gap;
  me.y = FIELD_CY;
  moveController(sim, LOCAL_CONTROLLER, 'HOME_5');
  return me;
}

describe('botón ○ (patear / quitar)', () => {
  it('con pelota: apretar y soltar patea hacia el arco rival', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    step(sim, input({ press: ['shoot'], hold: ['shoot'] }), 'NORMAL', DT);
    const res = step(sim, input({ release: ['shoot'] }), 'NORMAL', DT);
    assert.equal(sim.stats.homeShots, 1);
    assert.equal(sim.ball.ownerId, null);
    assert.ok(sim.ball.vx > 0, 'el local ataca hacia la derecha');
    assert.ok(res.events.includes('POWER_SHOT'));
  });

  it('con pelota: mantener carga la potencia', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    step(sim, input({ press: ['shoot'], hold: ['shoot'] }), 'NORMAL', DT);
    for (let i = 0; i < 20; i++) {
      step(sim, input({ hold: ['shoot'] }), 'NORMAL', DT);
    }
    assert.ok(player(sim, 'HOME_5').shotCharge > 0.5);
  });

  it('sin pelota: quite que le saca la pelota al rival cercano', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const me = defendAgainst(sim, 45);
    step(sim, input({ press: ['tackle'], hold: ['tackle'] }), 'NORMAL', DT);
    assert.ok(me.tackleTimer > 0 || sim.ball.ownerId === 'HOME_5');
    for (let i = 0; i < 12 && sim.ball.ownerId !== 'HOME_5'; i++) {
      step(sim, input({ hold: ['tackle'] }), 'NORMAL', DT);
    }
    assert.equal(sim.ball.ownerId, 'HOME_5');
  });

  it('robar con la misma tecla de patear apretada y soltar NO patea sin querer', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    defendAgainst(sim, 45);
    step(sim, input({ press: ['shoot', 'tackle'], hold: ['shoot', 'tackle'] }), 'NORMAL', DT);
    for (let i = 0; i < 12 && sim.ball.ownerId !== 'HOME_5'; i++) {
      step(sim, input({ hold: ['shoot', 'tackle'] }), 'NORMAL', DT);
    }
    step(sim, input({ release: ['shoot', 'tackle'] }), 'NORMAL', DT);
    assert.equal(sim.stats.homeShots, 0);
    assert.equal(sim.ball.ownerId, 'HOME_5');
  });

  it('sin pelota: no se puede quitar de nuevo enseguida', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const me = defendAgainst(sim, 300);
    step(sim, input({ press: ['tackle'] }), 'NORMAL', DT);
    const cooldown = me.actionCooldown;
    assert.ok(cooldown > 0);
    for (let i = 0; i < 15; i++) step(sim, input(), 'NORMAL', DT);
    step(sim, input({ press: ['tackle'] }), 'NORMAL', DT);
    assert.ok(me.actionCooldown < cooldown, 'no debería reiniciar la espera');
  });
});

describe('botón □ (gambeta / presionar)', () => {
  it('con pelota y moviéndose: bicicleta', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const res = step(sim, input({ press: ['dribble'], move: [1, 0] }), 'NORMAL', DT);
    assert.ok(res.events.includes('BICICLETA'));
    assert.equal(sim.stats.homeSkills, 1);
  });

  it('con pelota y quieto: ruleta', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const res = step(sim, input({ press: ['dribble'] }), 'NORMAL', DT);
    assert.ok(res.events.includes('RULETA'));
  });

  it('sin pelota y mantenido: el jugador va solo hacia la pelota', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const me = defendAgainst(sim, 250);
    const before = Math.abs(sim.ball.x - me.x);
    for (let i = 0; i < 20; i++) {
      step(sim, input({ hold: ['press'] }), 'NORMAL', DT);
    }
    assert.ok(Math.abs(sim.ball.x - me.x) < before - 40, 'debería acercarse a la pelota');
  });
});

describe('botón △ (sombrerito / barrida)', () => {
  it('con pelota: sombrerito', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const res = step(sim, input({ press: ['lob'] }), 'NORMAL', DT);
    assert.ok(res.events.includes('SOMBRERITO'));
  });

  it('sin pelota: barrida que roba si llega a la pelota', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const me = defendAgainst(sim, 90);
    step(sim, input({ press: ['slide'] }), 'NORMAL', DT);
    assert.ok(me.slideTimer > 0 || sim.ball.ownerId === 'HOME_5');
    for (let i = 0; i < 30 && sim.ball.ownerId !== 'HOME_5'; i++) {
      step(sim, input(), 'NORMAL', DT);
    }
    assert.equal(sim.ball.ownerId, 'HOME_5');
    assert.equal(me.stunTimer, 0, 'si acierta no queda en el piso');
  });

  it('sin pelota: si la barrida falla, queda un momento en el piso', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const me = defendAgainst(sim, 400);
    step(sim, input({ press: ['slide'] }), 'NORMAL', DT);
    let wasStunned = false;
    for (let i = 0; i < 30; i++) {
      step(sim, input(), 'NORMAL', DT);
      if (me.stunTimer > 0) wasStunned = true;
    }
    assert.equal(me.slideTimer, 0);
    assert.notEqual(sim.ball.ownerId, 'HOME_5');
    assert.ok(wasStunned, 'esperaba que quede en el piso');
  });
});

describe('pase largo y pase al vacío', () => {
  it('pase largo: sale elevado hacia un compañero lejano', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const me = player(sim, 'HOME_5');
    me.x = 300;
    sim.ball.x = 320;
    const near = player(sim, 'HOME_4');
    near.x = 380;
    near.y = FIELD_CY;
    const far = player(sim, 'HOME_3');
    far.x = 800;
    far.y = FIELD_CY + 30;
    step(sim, input({ press: ['longPass'], move: [1, 0] }), 'NORMAL', DT);
    assert.equal(sim.ball.ownerId, null);
    assert.ok(sim.ball.vz > 150, 'debería ir por el aire');
    assert.equal(controlledPlayer(sim, LOCAL_CONTROLLER)?.id, 'HOME_3', 'debería elegir al compañero lejano');
    assert.equal(sim.stats.homePasses, 1);
  });

  it('pase al vacío: apunta por delante del compañero', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const me = player(sim, 'HOME_5');
    me.x = 400;
    me.y = FIELD_CY;
    sim.ball.x = 420;
    const mate = player(sim, 'HOME_4');
    mate.x = 600;
    mate.y = FIELD_CY - 120;
    mate.vx = 200;
    mate.vy = 0;
    step(sim, input({ press: ['throughPass'], move: [1, -0.5] }), 'NORMAL', DT);
    assert.equal(sim.ball.ownerId, null);
    // Dirección de la pelota vs dirección al compañero: debe ir más adelante (más a la derecha).
    const ballAngle = Math.atan2(sim.ball.vy, sim.ball.vx);
    const mateAngle = Math.atan2(mate.y - me.y, mate.x - me.x);
    assert.ok(ballAngle > mateAngle, 'la pelota debería ir por delante del compañero');
    assert.ok(sim.ball.vz < 50, 'va por el piso');
  });
});

describe('apuntar con el mouse', () => {
  it('el remate sale hacia el punto apuntado', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const me = player(sim, 'HOME_5');
    const aim = { x: FIELD_RIGHT, y: GOAL_TOP + 10 };
    step(sim, input({ press: ['shoot'], hold: ['shoot'], aim }), 'NORMAL', DT);
    step(sim, input({ release: ['shoot'], aim }), 'NORMAL', DT);
    const expected = Math.atan2(aim.y - me.y, aim.x - me.x);
    const actual = Math.atan2(sim.ball.vy, sim.ball.vx);
    assert.ok(Math.abs(actual - expected) < 0.08, `ángulo ${actual} vs ${expected}`);
  });

  it('el pase elige al compañero hacia donde apunta el mouse', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    giveBall(sim, 'HOME_5');
    const up = player(sim, 'HOME_4');
    up.x = 650;
    up.y = FIELD_TOP + 60;
    const down = player(sim, 'HOME_3');
    down.x = 650;
    down.y = FIELD_BOTTOM - 60;
    step(sim, input({ press: ['pass'], aim: { x: 650, y: FIELD_BOTTOM - 60 } }), 'NORMAL', DT);
    assert.equal(controlledPlayer(sim, LOCAL_CONTROLLER)?.id, 'HOME_3');
  });
});

describe('entrada que llega por la red', () => {
  it('descarta acciones desconocidas y valores fuera de rango', () => {
    const clean = sanitizeInput({
      moveX: 99,
      moveY: 'x',
      held: { sprint: true, hack: true },
      pressed: { shoot: 'yes', pass: true },
      released: null,
      aim: { x: -500, y: 99999 },
    });
    assert.equal(clean.moveX, 1);
    assert.equal(clean.moveY, 0);
    assert.deepEqual(clean.held, { sprint: true });
    assert.deepEqual(clean.pressed, { pass: true });
    assert.deepEqual(clean.released, {});
    assert.ok(clean.aim && clean.aim.x === 0 && clean.aim.y > 0);
  });

  it('una entrada basura no rompe el partido', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    for (const junk of [null, 42, 'hola', [], { moveX: NaN, held: 'x' }]) {
      step(sim, sanitizeInput(junk), 'NORMAL', DT);
    }
    assert.ok(Number.isFinite(sim.ball.x));
  });

  it('los flancos se acumulan hasta el próximo paso', () => {
    const acc = createEmptyInput();
    mergeInputEdges(acc, sanitizeInput({ pressed: { pass: true } }));
    mergeInputEdges(acc, sanitizeInput({ moveX: 1 }));
    assert.equal(acc.pressed.pass, true);
    assert.equal(acc.moveX, 1);
  });
});

describe('movimiento', () => {
  it('el jugador se mueve con las flechas', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const me = controlledPlayer(sim, LOCAL_CONTROLLER)!;
    const startX = me.x;
    for (let i = 0; i < 10; i++) {
      step(sim, input({ move: [1, 0] }), 'NORMAL', DT);
    }
    assert.ok(me.x > startX);
  });
});

describe('partido completo con IA', () => {
  it('se juega un partido entero sin errores ni valores inválidos', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 30);
    let status = 'PLAYING';
    let steps = 0;
    while (status !== 'TIME_UP' && steps < 20000) {
      status = step(sim, input(), 'HARD', DT).status;
      steps++;
      for (const p of sim.players) {
        assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${p.id} con posición inválida`);
      }
      assert.ok(Number.isFinite(sim.ball.x) && Number.isFinite(sim.ball.y));
    }
    assert.equal(status, 'TIME_UP');
  });
});
