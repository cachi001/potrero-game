// Tests de modos de juego y de quién maneja a quién (src/game/engine.ts). Correr con: npm test
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  canSwitch,
  controlledPlayer,
  createEmptyInput,
  createInitialSimulation,
  FIELD_CY,
  FIELD_RIGHT,
  releaseController,
  stepSimulation,
  switchPlayer,
  switchTeam,
} from '../src/game/engine.ts';
import type { GameMode, InputState, SimulationState } from '../src/game/types.ts';

const realRandom = Math.random;
beforeEach(() => {
  let s = 4242;
  Math.random = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
});
afterEach(() => {
  Math.random = realRandom;
});

function match(mode: GameMode, assignments: Record<string, string>): SimulationState {
  return createInitialSimulation('tigres', 'celeste', 120, 'potrero', mode, assignments);
}

function moving(x: number): InputState {
  const inp = createEmptyInput();
  inp.moveX = x;
  return inp;
}

describe('modos', () => {
  it('3 vs 3: tres jugadores por equipo con un arquero', () => {
    const sim = match('3v3', { a: 'HOME_5' });
    for (const side of ['HOME', 'AWAY'] as const) {
      const team = sim.players.filter((p) => p.teamSide === side);
      assert.equal(team.length, 3);
      assert.equal(team.filter((p) => p.role === 'ARQ').length, 1);
    }
  });

  it('1 vs 1 y 5 vs 5: cinco jugadores por equipo', () => {
    for (const mode of ['1v1', '5v5'] as const) {
      const sim = match(mode, { a: 'HOME_5' });
      assert.equal(sim.players.filter((p) => p.teamSide === 'AWAY').length, 5);
    }
  });

  it('después de un gol en 3 vs 3 vuelven a la formación de 3 vs 3', () => {
    const sim = match('3v3', { a: 'HOME_5' });
    const start = new Map(sim.players.map((p) => [p.id, p.x]));
    sim.ball.ownerId = null;
    sim.ball.x = FIELD_RIGHT - 2;
    sim.ball.y = FIELD_CY;
    sim.ball.vx = 900;
    for (const p of sim.players) p.y = 100;
    for (let i = 0; i < 200 && sim.stats.homeGoals === 0; i++) stepSimulation(sim, {}, 'NORMAL', 1 / 60);
    assert.equal(sim.stats.homeGoals, 1);
    for (let i = 0; i < 200 && sim.goalFreezeTimer > 0; i++) stepSimulation(sim, {}, 'NORMAL', 1 / 60);
    const arq = sim.players.find((p) => p.id === 'HOME_1')!;
    assert.equal(arq.x, start.get('HOME_1'));
    assert.equal(sim.players.length, 6);
  });
});

describe('cada persona maneja su jugador', () => {
  it('dos personas en el mismo equipo mueven jugadores distintos', () => {
    const sim = match('5v5', { a: 'HOME_5', b: 'HOME_2' });
    const p5 = sim.players.find((p) => p.id === 'HOME_5')!;
    const p2 = sim.players.find((p) => p.id === 'HOME_2')!;
    const x5 = p5.x;
    const x2 = p2.x;
    for (let i = 0; i < 20; i++) stepSimulation(sim, { a: moving(1), b: moving(-1) }, 'NORMAL', 1 / 60);
    assert.ok(p5.x > x5 + 20, 'a va a la derecha');
    assert.ok(p2.x < x2 - 10, 'b va a la izquierda');
  });

  it('una persona puede elegir el arco y mover al arquero libremente', () => {
    const sim = match('3v3', { a: 'HOME_1' });
    const arq = sim.players.find((p) => p.id === 'HOME_1')!;
    const x = arq.x;
    for (let i = 0; i < 30; i++) stepSimulation(sim, { a: moving(1) }, 'NORMAL', 1 / 60);
    assert.ok(arq.x > x + 40);
  });
});

describe('reglas de cambio de jugador', () => {
  it('3 vs 3 solo en su equipo: puede cambiar', () => {
    const sim = match('3v3', { a: 'HOME_5' });
    assert.equal(canSwitch(sim, 'a'), true);
    switchPlayer(sim, 'a');
    assert.notEqual(controlledPlayer(sim, 'a')!.id, 'HOME_5');
  });

  it('3 vs 3 con dos personas en el equipo: no cambia', () => {
    const sim = match('3v3', { a: 'HOME_5', b: 'HOME_2' });
    switchPlayer(sim, 'a');
    assert.equal(controlledPlayer(sim, 'a')!.id, 'HOME_5');
  });

  it('3 vs 3 con el equipo completo de personas: nadie cambia', () => {
    const sim = match('3v3', { a: 'HOME_5', b: 'HOME_2', c: 'HOME_1' });
    switchPlayer(sim, 'a');
    assert.equal(controlledPlayer(sim, 'a')!.id, 'HOME_5');
  });

  it('5 vs 5 con tres personas: cambia a un compañero de la IA', () => {
    const sim = match('5v5', { a: 'HOME_5', b: 'HOME_4', c: 'HOME_3' });
    switchPlayer(sim, 'a');
    const now = controlledPlayer(sim, 'a')!.id;
    assert.ok(now === 'HOME_2', `pasó a ${now}`);
  });

  it('nunca toma el jugador de otra persona', () => {
    const sim = match('5v5', { a: 'HOME_5', b: 'HOME_4' });
    const p4 = sim.players.find((p) => p.id === 'HOME_4')!;
    p4.x = sim.ball.x - 5;
    p4.y = sim.ball.y;
    switchPlayer(sim, 'a');
    assert.equal(controlledPlayer(sim, 'b')!.id, 'HOME_4');
    assert.notEqual(controlledPlayer(sim, 'a')!.id, 'HOME_4');
  });

  it('al pasarle la pelota a un compañero de la IA, la persona sola pasa a manejarlo', () => {
    const sim = match('3v3', { a: 'HOME_5' });
    const me = sim.players.find((p) => p.id === 'HOME_5')!;
    me.x = 500;
    me.y = FIELD_CY;
    sim.ball.ownerId = 'HOME_5';
    sim.ball.x = 518;
    sim.ball.y = FIELD_CY;
    const mate = sim.players.find((p) => p.id === 'HOME_2')!;
    mate.x = 700;
    mate.y = FIELD_CY;
    const inp = createEmptyInput();
    inp.pressed.pass = true;
    inp.moveX = 1;
    stepSimulation(sim, { a: inp }, 'NORMAL', 1 / 60);
    assert.equal(controlledPlayer(sim, 'a')!.id, 'HOME_2');
  });
});

describe('salir y cambiar de equipo', () => {
  it('si una persona se va, su jugador lo sigue jugando la IA', () => {
    const sim = match('5v5', { a: 'HOME_5', b: 'AWAY_5' });
    releaseController(sim, 'b');
    assert.equal(controlledPlayer(sim, 'b'), undefined);
    for (let i = 0; i < 120; i++) stepSimulation(sim, {}, 'NORMAL', 1 / 60);
    assert.ok(Number.isFinite(sim.players.find((p) => p.id === 'AWAY_5')!.x));
  });

  it('cambiar de equipo con lugar libre', () => {
    const sim = match('5v5', { a: 'HOME_5' });
    assert.equal(switchTeam(sim, 'a'), true);
    assert.equal(controlledPlayer(sim, 'a')!.teamSide, 'AWAY');
    assert.equal(sim.controllers['HOME_5'], undefined);
  });

  it('no se puede cambiar de equipo si el otro está completo de personas', () => {
    const sim = match('3v3', { a: 'HOME_5', x: 'AWAY_1', y: 'AWAY_2', z: 'AWAY_5' });
    assert.equal(switchTeam(sim, 'a'), false);
  });

  it('en 1 vs 1 no se cambia de equipo', () => {
    const sim = match('1v1', { a: 'HOME_5' });
    assert.equal(switchTeam(sim, 'a'), false);
  });
});

describe('leer una gambeta', () => {
  function duel() {
    const sim = match('5v5', { a: 'HOME_5', b: 'AWAY_5' });
    const attacker = sim.players.find((p) => p.id === 'HOME_5')!;
    const defender = sim.players.find((p) => p.id === 'AWAY_5')!;
    for (const p of sim.players) {
      if (p !== attacker && p !== defender) p.y = 100;
    }
    attacker.x = 500;
    attacker.y = FIELD_CY;
    defender.x = 560;
    defender.y = FIELD_CY;
    sim.ball.ownerId = 'HOME_5';
    sim.ball.x = 518;
    sim.ball.y = FIELD_CY;
    const gambeta = createEmptyInput();
    gambeta.pressed.dribble = true;
    stepSimulation(sim, { a: gambeta }, 'NORMAL', 1 / 60);
    return { sim, defender };
  }

  it('cuando el rival gambetea cerca, aparece el aviso para reaccionar', () => {
    const { defender } = duel();
    assert.ok(defender.readWindow > 0, 'debería abrirse la ventana para leerla');
    assert.equal(defender.stunTimer, 0);
  });

  it('si no reacciona a tiempo, queda mareado', () => {
    const { sim, defender } = duel();
    for (let i = 0; i < 25; i++) stepSimulation(sim, {}, 'NORMAL', 1 / 60);
    assert.ok(defender.stunTimer > 0);
  });

  it('si aprieta quitar a tiempo, la lee y no se marea', () => {
    const { sim, defender } = duel();
    const quitar = createEmptyInput();
    quitar.pressed.tackle = true;
    stepSimulation(sim, { b: quitar }, 'NORMAL', 1 / 60);
    for (let i = 0; i < 25; i++) stepSimulation(sim, {}, 'NORMAL', 1 / 60);
    assert.equal(defender.readWindow, 0);
    assert.equal(defender.pendingStun, 0);
    assert.ok(sim.callouts.some((c) => c.text === '¡LEÍDA!'));
  });
});

describe('arquero manejado por una persona', () => {
  function keeperMatch() {
    const sim = match('5v5', { a: 'HOME_1' });
    for (const p of sim.players) if (p.id !== 'HOME_1') p.y = 100;
    return { sim, gk: sim.players.find((p) => p.id === 'HOME_1')! };
  }

  it('ataja con las manos una pelota alta dentro de su área', () => {
    const { sim, gk } = keeperMatch();
    gk.x = 130;
    gk.y = FIELD_CY;
    sim.ball.ownerId = null;
    sim.ball.x = 150;
    sim.ball.y = FIELD_CY;
    sim.ball.z = 25;
    sim.ball.vx = -500;
    sim.ball.vz = 0;
    stepSimulation(sim, { a: createEmptyInput() }, 'NORMAL', 1 / 60);
    assert.equal(sim.ball.ownerId, 'HOME_1');
  });

  it('fuera de su área no la agarra con las manos', () => {
    const { sim, gk } = keeperMatch();
    gk.x = 600;
    gk.y = FIELD_CY;
    sim.ball.ownerId = null;
    sim.ball.x = 610;
    sim.ball.y = FIELD_CY;
    sim.ball.z = 25;
    sim.ball.vz = 0;
    stepSimulation(sim, { a: createEmptyInput() }, 'NORMAL', 1 / 60);
    assert.notEqual(sim.ball.ownerId, 'HOME_1');
  });

  it('se estira con la tecla de barrida hacia donde apunta', () => {
    const { sim, gk } = keeperMatch();
    gk.x = 110;
    gk.y = FIELD_CY;
    const dive = createEmptyInput();
    dive.pressed.slide = true;
    dive.moveY = 1;
    stepSimulation(sim, { a: dive }, 'NORMAL', 1 / 60);
    assert.ok(gk.diveTimer > 0);
    assert.ok(gk.vy > 200, 'se tira hacia abajo');
  });

  it('con la pelota en las manos, puede sacar con un pase', () => {
    const { sim, gk } = keeperMatch();
    gk.x = 120;
    gk.y = FIELD_CY;
    sim.ball.ownerId = 'HOME_1';
    const pase = createEmptyInput();
    pase.pressed.pass = true;
    pase.moveX = 1;
    stepSimulation(sim, { a: pase }, 'NORMAL', 1 / 60);
    assert.equal(sim.ball.ownerId, null);
    assert.equal(sim.stats.homePasses, 1);
  });
});
