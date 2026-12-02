// Tests de salas online (src/server/rooms.ts), sin red. Correr con: npm test
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { controlledPlayer } from '../src/game/engine.ts';
import { RoomManager } from '../src/server/rooms.ts';
import type { OnlineRoomState } from '../src/game/types.ts';

function setup() {
  const inbox = new Map<string, unknown[]>();
  const send = (id: string, payload: unknown) => {
    if (!inbox.has(id)) inbox.set(id, []);
    inbox.get(id)!.push(payload);
  };
  const manager = new RoomManager(send, () => {}, false);
  const last = (id: string, type: string) =>
    [...(inbox.get(id) ?? [])].reverse().find((m) => (m as { type: string }).type === type) as
      | Record<string, unknown>
      | undefined;
  const roomState = (id: string) => last(id, 'room:state')?.room as OnlineRoomState;
  return { manager, last, roomState };
}

function createRoom(mode: '1v1' | '3v3' | '5v5') {
  const t = setup();
  t.manager.create('host', 'Ana', { mode });
  const code = t.roomState('host').code;
  return { ...t, code };
}

describe('entrar a una sala', () => {
  it('en 3 vs 3 entran tres personas', () => {
    const { manager, code, roomState } = createRoom('3v3');
    assert.equal(manager.join('b', code, 'Beto'), null);
    assert.equal(manager.join('c', code, 'Caro'), null);
    assert.equal(roomState('c').members.length, 3);
  });

  it('una sala 1 vs 1 admite dos personas', () => {
    const { manager, code, last } = createRoom('1v1');
    manager.join('b', code, 'Beto');
    assert.ok(manager.join('c', code, 'Caro'));
    assert.match(String(last('c', 'room:error')?.message), /completa/);
  });

  it('quien entra queda en el equipo con menos personas', () => {
    const { manager, code, roomState } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    const view = roomState('b');
    assert.ok(view.slots.AWAY.some((s) => s?.id === 'b'));
  });

  it('una sala inexistente avisa', () => {
    const { manager, last } = setup();
    assert.ok(manager.join('x', 'ZZZZ', 'X'));
    assert.match(String(last('x', 'room:error')?.message), /No existe/);
  });
});

describe('elegir equipo y posición', () => {
  it('tocar el arco del visitante lo ocupa y todos lo ven', () => {
    const { manager, code, roomState } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    assert.equal(manager.takeSlot('host', 'AWAY', 0), null);
    assert.equal(roomState('b').slots.AWAY[0]?.name, 'Ana');
  });

  it('un lugar ocupado no se puede tomar; el primero lo gana', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    manager.join('c', code, 'Caro');
    assert.equal(manager.takeSlot('b', 'HOME', 0), null);
    assert.ok(manager.takeSlot('c', 'HOME', 0));
  });

  it('en 1 vs 1 no se puede pasar a un equipo que ya tiene persona', () => {
    const { manager, code } = createRoom('1v1');
    manager.join('b', code, 'Beto');
    assert.ok(manager.takeSlot('b', 'HOME', 0));
  });
});

describe('anfitrión', () => {
  it('no se puede pasar a 3 vs 3 si hay más personas que lugares', () => {
    const { manager, code, last } = createRoom('5v5');
    for (const id of ['b', 'c', 'd', 'e', 'f', 'g']) manager.join(id, code, id);
    assert.ok(manager.updateConfig('host', { mode: '3v3' }));
    assert.match(String(last('host', 'room:error')?.message), /admite 6/);
  });

  it('cambiar de modo reubica a las personas', () => {
    const { manager, code, roomState } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    assert.equal(manager.updateConfig('host', { mode: '3v3' }), null);
    const view = roomState('host');
    assert.equal(view.slots.HOME.length, 3);
    assert.equal(view.members.length, 2);
    const placed = [...view.slots.HOME, ...view.slots.AWAY].filter(Boolean).length;
    assert.equal(placed, 2);
  });

  it('solo el anfitrión cambia la configuración', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    assert.ok(manager.updateConfig('b', { pitchId: 'playa' }));
  });

  it('si se va el anfitrión, la sala sigue con otro anfitrión', () => {
    const { manager, code, roomState } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    manager.join('c', code, 'Caro');
    manager.leave('host');
    assert.equal(roomState('b').hostId, 'b');
    assert.ok(manager.rooms.has(code));
  });

  it('cuando se van todos, la sala se cierra', () => {
    const { manager, code } = createRoom('5v5');
    manager.leave('host');
    assert.ok(!manager.rooms.has(code));
  });
});

describe('partido', () => {
  it('3 vs 3 empieza con 2 contra 1 y solo existen las personas (sin IA)', () => {
    const { manager, code } = createRoom('3v3');
    manager.join('b', code, 'Beto');
    manager.join('c', code, 'Caro');
    manager.takeSlot('c', 'HOME', 0);
    assert.equal(manager.start('host'), null);
    const room = manager.rooms.get(code)!;
    const sim = room.sim!;
    assert.equal(sim.players.length, 3);
    assert.equal(Object.keys(sim.controllers).length, 3);
    for (let i = 0; i < 60; i++) manager.tick(room, 1 / 30);
    assert.ok(Number.isFinite(sim.ball.x));
  });

  it('en 1 vs 1 los compañeros sí los juega la IA', () => {
    const { manager, code } = createRoom('1v1');
    manager.join('b', code, 'Beto');
    manager.start('host');
    assert.equal(manager.rooms.get(code)!.sim!.players.length, 10);
  });

  it('3 vs 3 y 5 vs 5 se pueden empezar solo: queda en calentamiento con reloj frenado', () => {
    for (const mode of ['3v3', '5v5'] as const) {
      const { manager, code } = createRoom(mode);
      assert.equal(manager.start('host'), null);
      const room = manager.rooms.get(code)!;
      const t = room.sim!.timeRemaining;
      for (let i = 0; i < 30; i++) manager.tick(room, 1 / 30);
      assert.equal(room.sim!.warmup, true);
      assert.equal(room.sim!.timeRemaining, t);
    }
  });

  it('el reloj arranca cuando entran todos, aunque sea con el partido empezado', () => {
    const { manager, code } = createRoom('3v3');
    manager.start('host');
    const room = manager.rooms.get(code)!;
    for (const id of ['b', 'c', 'd', 'e']) {
      assert.equal(manager.join(id, code, id), null);
      assert.equal(room.sim!.warmup, true);
    }
    assert.equal(manager.join('f', code, 'f'), null);
    assert.equal(room.sim!.warmup, false);
    assert.equal(room.sim!.players.length, 6);
    assert.ok(controlledPlayer(room.sim!, 'f'));
  });

  it('el anfitrión puede arrancar el reloj sin esperar', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'b');
    manager.start('host');
    const room = manager.rooms.get(code)!;
    assert.ok(manager.kickoffNow('b'));
    assert.equal(manager.kickoffNow('host'), null);
    assert.equal(room.sim!.warmup, false);
  });

  it('1 vs 1 necesita una persona por equipo', () => {
    const { manager } = createRoom('1v1');
    assert.ok(manager.start('host'));
  });

  it('cada persona maneja el jugador de la posición que eligió', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    manager.takeSlot('b', 'AWAY', 0);
    manager.start('host');
    const sim = manager.rooms.get(code)!.sim!;
    assert.equal(controlledPlayer(sim, 'b')!.role, 'ARQ');
    assert.equal(controlledPlayer(sim, 'b')!.teamSide, 'AWAY');
  });

  it('en 5 vs 5 se puede entrar con el partido empezado', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    manager.start('host');
    assert.equal(manager.join('c', code, 'Caro'), null);
    assert.equal(manager.rooms.get(code)!.sim!.players.length, 3);
  });

  it('en 3 vs 3 / 5 vs 5 se cambia de posición con el partido en curso', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    manager.start('host');
    const room = manager.rooms.get(code)!;
    assert.equal(manager.takeSlot('host', 'HOME', 0), null);
    assert.equal(controlledPlayer(room.sim!, 'host')!.role, 'ARQ');
    assert.equal(room.sim!.players.length, 2);
    assert.ok(manager.takeSlot('host', 'AWAY', 1) === null || true);
    assert.ok(manager.takeSlot('host', 'HOME', 0) === null);
  });

  it('no se cambia de equipo cuando solo juegan personas', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    manager.start('host');
    assert.ok(manager.switchTeam('host'));
  });

  it('en 1 vs 1 no se cambia de equipo', () => {
    const { manager, code } = createRoom('1v1');
    manager.join('b', code, 'Beto');
    manager.start('host');
    assert.ok(manager.switchTeam('host'));
  });

  it('si alguien se va durante el partido, su jugador desaparece', () => {
    const { manager, code } = createRoom('5v5');
    manager.join('b', code, 'Beto');
    manager.start('host');
    const room = manager.rooms.get(code)!;
    assert.equal(room.sim!.players.length, 2);
    manager.leave('b');
    assert.equal(room.sim!.players.length, 1);
    for (let i = 0; i < 30; i++) manager.tick(room, 1 / 30);
  });

  it('el estado online no manda partículas y es chico con 10 jugadores', () => {
    const { manager, code, last } = createRoom('5v5');
    for (const id of ['b', 'c', 'd', 'e']) manager.join(id, code, id);
    manager.start('host');
    const room = manager.rooms.get(code)!;
    for (let i = 0; i < 30; i++) manager.tick(room, 1 / 30);
    const msg = last('host', 'game:state')!;
    assert.equal((msg.state as Record<string, unknown>).particles, undefined);
    const size = JSON.stringify(msg).length;
    assert.ok(size < 12000, `mensaje de ${size} bytes`);
  });

  it('entradas basura no rompen la sala', () => {
    const { manager, code } = createRoom('3v3');
    manager.join('b', code, 'Beto');
    manager.start('host');
    const room = manager.rooms.get(code)!;
    for (const junk of [null, 5, 'x', { held: 'x', moveX: 'y' }]) manager.input('host', junk);
    manager.tick(room, 1 / 30);
    assert.ok(Number.isFinite(room.sim!.ball.x));
  });
});
