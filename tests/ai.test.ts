// Tests de la IA de equipo (src/game/engine.ts: assignTeamRoles, updateOutfieldAI). Correr con: npm test
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  assignTeamRoles,
  createEmptyInput,
  createInitialSimulation,
  FIELD_BOTTOM,
  FIELD_CY,
  FIELD_LEFT,
  FIELD_TOP,
  getAiRoles,
  isHumanPlayer,
  LOCAL_CONTROLLER,
  moveController,
  stepSimulation,
} from '../src/game/engine.ts';
import type { Difficulty, Player, SimulationState } from '../src/game/types.ts';

const realRandom = Math.random;
function seedRandom(seed: number) {
  let s = seed;
  Math.random = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
beforeEach(() => seedRandom(777));
afterEach(() => {
  Math.random = realRandom;
});

function player(sim: SimulationState, id: string): Player {
  const p = sim.players.find((pl) => pl.id === id);
  assert.ok(p);
  return p;
}

const humanIsHome5 = (sim: SimulationState) => (p: Player) => isHumanPlayer(sim, p);

/** El humano (HOME_5) tiene la pelota en `x`. */
function humanCarries(sim: SimulationState, x: number) {
  const me = player(sim, 'HOME_5');
  me.x = x;
  me.y = FIELD_CY;
  // Avanzando (si estuviera parado, la IA lo presiona siempre).
  me.vx = 150;
  me.vy = 0;
  sim.ball.x = x + 18;
  sim.ball.y = FIELD_CY;
  sim.ball.ownerId = 'HOME_5';
  moveController(sim, LOCAL_CONTROLLER, 'HOME_5');
}

function rolesOf(sim: SimulationState, side: 'HOME' | 'AWAY') {
  const roles = getAiRoles(sim);
  return sim.players
    .filter((p) => p.teamSide === side && roles.has(p.id))
    .map((p) => roles.get(p.id)!.role);
}

describe('presión colectiva', () => {
  it('en Barrial presionan dos: uno al que lleva la pelota y otro cierra el pase', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    humanCarries(sim, 450);
    assignTeamRoles(sim, 'AWAY', 'NORMAL', humanIsHome5(sim));
    const roles = rolesOf(sim, 'AWAY');
    assert.ok(roles.includes('PRESS'));
    assert.ok(roles.includes('CUT_PASS'));
  });

  it('en Amistoso presiona uno solo', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    humanCarries(sim, 450);
    assignTeamRoles(sim, 'AWAY', 'EASY', humanIsHome5(sim));
    const roles = rolesOf(sim, 'AWAY');
    assert.equal(roles.filter((r) => r === 'PRESS').length, 1);
    assert.ok(!roles.includes('CUT_PASS'));
  });

  it('en Campeones presiona alto: va a buscar al que tiene la pelota en su propio campo', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    humanCarries(sim, FIELD_LEFT + 120);
    assignTeamRoles(sim, 'AWAY', 'HARD', humanIsHome5(sim));
    const press = [...getAiRoles(sim).values()].find((r) => r.role === 'PRESS')!;
    assert.ok(Math.abs(press.x - sim.players.find((p) => p.id === 'HOME_5')!.x) < 1, 'el objetivo es el que lleva la pelota');

    const easy = createInitialSimulation('tigres', 'celeste', 120);
    humanCarries(easy, FIELD_LEFT + 120);
    assignTeamRoles(easy, 'AWAY', 'EASY', humanIsHome5(easy));
    const easyPress = [...getAiRoles(easy).values()].find((r) => r.role === 'PRESS')!;
    assert.ok(easyPress.x > FIELD_LEFT + 400, 'en Amistoso espera más atrás');
  });

  it('todos los jugadores de campo tienen un rol', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    humanCarries(sim, 450);
    assignTeamRoles(sim, 'AWAY', 'NORMAL', humanIsHome5(sim));
    assert.equal(rolesOf(sim, 'AWAY').length, 4);
  });
});

describe('el equipo acompaña la jugada', () => {
  it('cuando la pelota cambia de banda, todos los de campo de la IA se mueven', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const input = createEmptyInput();
    sim.ball.x = 700;
    sim.ball.y = FIELD_TOP + 60;
    for (let i = 0; i < 90; i++) stepSimulation(sim, { [LOCAL_CONTROLLER]: input }, 'NORMAL', 1 / 60);
    const before = new Map(sim.players.map((p) => [p.id, { x: p.x, y: p.y }]));
    sim.ball.ownerId = null;
    sim.ball.x = 700;
    sim.ball.y = FIELD_BOTTOM - 60;
    sim.ball.vx = 0;
    sim.ball.vy = 0;
    for (let i = 0; i < 90; i++) stepSimulation(sim, { [LOCAL_CONTROLLER]: input }, 'NORMAL', 1 / 60);
    for (const p of sim.players.filter((pl) => pl.teamSide === 'AWAY' && pl.role !== 'ARQ')) {
      const b = before.get(p.id)!;
      assert.ok(Math.hypot(p.x - b.x, p.y - b.y) > 20, `${p.id} no se movió`);
    }
  });
});

describe('desmarque en ataque', () => {
  it('cuando la IA tiene la pelota, alguien pica a un espacio con línea de pase libre', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const carrier = player(sim, 'AWAY_5');
    carrier.x = 700;
    carrier.y = FIELD_CY;
    sim.ball.ownerId = 'AWAY_5';
    sim.ball.x = 682;
    sim.ball.y = FIELD_CY;
    const presser = player(sim, 'HOME_5');
    presser.x = 660;
    presser.y = FIELD_CY;
    assignTeamRoles(sim, 'AWAY', 'NORMAL', () => false);
    const run = [...getAiRoles(sim).entries()].find(([id, r]) => id.startsWith('AWAY') && r.role === 'RUN');
    assert.ok(run, 'debería haber un pique al espacio');
    const [, target] = run!;
    // Ningún rival tapa la línea entre la pelota y el punto del pique.
    for (const o of sim.players.filter((pl) => pl.teamSide === 'HOME')) {
      const dx = target.x - carrier.x;
      const dy = target.y - carrier.y;
      const t = Math.max(0, Math.min(1, ((o.x - carrier.x) * dx + (o.y - carrier.y) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(o.x - (carrier.x + dx * t), o.y - (carrier.y + dy * t));
      assert.ok(d > 20, `${o.id} tapa la línea (${d.toFixed(0)} px)`);
    }
  });
});

describe('equipos cortos', () => {
  it('funciona con solo dos jugadores de campo manejados por la IA', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 30);
    sim.players = sim.players.filter((p) => p.id !== 'AWAY_3' && p.id !== 'AWAY_4');
    const input = createEmptyInput();
    for (let i = 0; i < 30 * 60; i++) {
      const res = stepSimulation(sim, { [LOCAL_CONTROLLER]: input }, 'HARD', 1 / 60);
      for (const p of sim.players) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
      if (res.status === 'TIME_UP') break;
    }
  });
});

describe('independiente de los cuadros por segundo', () => {
  function shotsPerMinute(hz: number, difficulty: Difficulty) {
    let shots = 0;
    let minutes = 0;
    for (let seed = 1; seed <= 16; seed++) {
      seedRandom(seed * 7919);
      const sim = createInitialSimulation('tigres', 'celeste', 60);
      const input = createEmptyInput();
      let status = 'PLAYING';
      while (status !== 'TIME_UP') {
        status = stepSimulation(sim, { [LOCAL_CONTROLLER]: input }, difficulty, 1 / hz).status;
      }
      shots += sim.stats.awayShots + sim.stats.homeShots;
      minutes += 1;
    }
    return shots / minutes;
  }

  it('la IA remata parecido a 30 y a 144 pasos por segundo', () => {
    const low = shotsPerMinute(30, 'NORMAL');
    const high = shotsPerMinute(144, 'NORMAL');
    assert.ok(low > 0 && high > 0, `sin remates (${low}, ${high})`);
    const ratio = high / low;
    assert.ok(ratio > 0.6 && ratio < 1.67, `30 Hz: ${low.toFixed(1)}/min · 144 Hz: ${high.toFixed(1)}/min`);
  });
});

describe('nadie se congela', () => {
  it('si la persona se queda quieta con la pelota en su campo, el rival la va a presionar', () => {
    const sim = createInitialSimulation('tigres', 'celeste', 120);
    const me = player(sim, 'HOME_5');
    me.x = FIELD_LEFT + 150;
    me.y = FIELD_CY;
    me.vx = 0;
    me.vy = 0;
    sim.ball.ownerId = 'HOME_5';
    sim.ball.x = me.x + 18;
    sim.ball.y = FIELD_CY;
    moveController(sim, LOCAL_CONTROLLER, 'HOME_5');
    const nearestBefore = Math.min(...sim.players.filter((p) => p.teamSide === 'AWAY' && p.role !== 'ARQ').map((p) => Math.hypot(p.x - me.x, p.y - me.y)));
    for (let i = 0; i < 90; i++) stepSimulation(sim, { [LOCAL_CONTROLLER]: createEmptyInput() }, 'NORMAL', 1 / 60);
    const nearestAfter = Math.min(...sim.players.filter((p) => p.teamSide === 'AWAY' && p.role !== 'ARQ').map((p) => Math.hypot(p.x - me.x, p.y - me.y)));
    assert.ok(nearestAfter < nearestBefore - 150, `${nearestBefore.toFixed(0)} → ${nearestAfter.toFixed(0)}`);
  });

  it('la IA pasa la pelota seguido (IA contra IA)', () => {
    let passes = 0;
    for (let k = 0; k < 3; k++) {
      const sim = createInitialSimulation('tigres', 'celeste', 60, 'potrero', '5v5', {});
      let status = 'PLAYING';
      while (status !== 'TIME_UP') status = stepSimulation(sim, {}, 'NORMAL', 1 / 60).status;
      passes += sim.stats.homePasses + sim.stats.awayPasses;
    }
    assert.ok(passes / 3 > 15, `${(passes / 3).toFixed(1)} pases por minuto`);
  });
});
