// Tests de asignaciones de controles (src/game/bindings.ts). Correr con: npm test
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACTION_IDS } from '../src/game/actions.ts';
import {
  bindableIds,
  canConflict,
  createDefaultProfile,
  loadProfile,
  PRESETS,
  rebind,
  resetBindings,
  resolveBindings,
  saveProfile,
  selectPreset,
  STORAGE_KEY,
  type KeyValueStore,
} from '../src/game/bindings.ts';

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe('configuraciones por defecto', () => {
  it('hay 5 configuraciones, sin nombres de otros juegos', () => {
    assert.deepEqual(
      PRESETS.map((p) => p.id).sort(),
      ['clasico', 'flechas', 'joystick-a', 'joystick-b', 'teclado-mouse'].sort()
    );
  });

  for (const preset of PRESETS) {
    it(`${preset.name} asigna todas las acciones`, () => {
      for (const id of bindableIds(preset.kind)) {
        const list = preset.bindings[id];
        assert.ok(list && list.length > 0, `${id} sin asignar`);
      }
    });

    it(`${preset.name} no repite una tecla en acciones que se usan a la vez`, () => {
      const ids = bindableIds(preset.kind);
      for (const a of ids) {
        for (const b of ids) {
          if (a >= b || !canConflict(a, b)) continue;
          for (const ba of preset.bindings[a] ?? []) {
            const clash = (preset.bindings[b] ?? []).some((bb) => bb.device === ba.device && bb.code === ba.code);
            assert.ok(!clash, `${ba.code} en ${a} y ${b}`);
          }
        }
      }
    });

    it(`${preset.name} tiene tecla para la barrida y las demás acciones sin pelota`, () => {
      for (const id of ['switchPlayer', 'tackle', 'slide', 'press'] as const) {
        assert.ok((preset.bindings[id] ?? []).length > 0, `${id} sin tecla`);
      }
    });
  }

  it('la primera vez: Clásico en teclado y Joystick A', () => {
    const profile = createDefaultProfile();
    assert.equal(profile.keyboardPresetId, 'clasico');
    assert.equal(profile.padPresetId, 'joystick-a');
  });

  it('Flechas: flechas para mover y X para patear', () => {
    const profile = selectPreset(createDefaultProfile(), 'keyboard', 'flechas');
    const map = resolveBindings(profile, 'keyboard');
    assert.equal(map.moveUp[0].code, 'ArrowUp');
    assert.equal(map.shoot[0].code, 'KeyX');
  });

  it('el joystick tiene todas las acciones pero no las direcciones (van en el stick)', () => {
    assert.deepEqual(bindableIds('pad').sort(), [...ACTION_IDS].sort());
  });
});

describe('reasignar', () => {
  it('cambia patear a G', () => {
    const { profile } = rebind(createDefaultProfile(), 'keyboard', 'shoot', { device: 'key', code: 'KeyG' });
    assert.deepEqual(resolveBindings(profile, 'keyboard').shoot, [{ device: 'key', code: 'KeyG' }]);
  });

  it('tecla ocupada: la otra acción queda sin esa tecla y se avisa', () => {
    const base = createDefaultProfile(); // Clásico: patear = Espacio
    const { profile, cleared } = rebind(base, 'keyboard', 'pass', { device: 'key', code: 'Space' });
    const map = resolveBindings(profile, 'keyboard');
    assert.deepEqual(map.pass, [{ device: 'key', code: 'Space' }]);
    assert.deepEqual(map.shoot, []);
    assert.deepEqual(cleared, ['shoot']);
  });

  it('restablecer vuelve a la configuración elegida', () => {
    const { profile } = rebind(createDefaultProfile(), 'keyboard', 'shoot', { device: 'key', code: 'KeyG' });
    const reset = resetBindings(profile, 'keyboard');
    assert.deepEqual(resolveBindings(reset, 'keyboard').shoot, [{ device: 'key', code: 'Space' }]);
  });

  it('los cambios del teclado no tocan el joystick', () => {
    const { profile } = rebind(createDefaultProfile(), 'keyboard', 'shoot', { device: 'key', code: 'KeyG' });
    assert.deepEqual(resolveBindings(profile, 'pad'), resolveBindings(createDefaultProfile(), 'pad'));
  });

  it('elegir otra configuración descarta los cambios propios de ese dispositivo', () => {
    const { profile } = rebind(createDefaultProfile(), 'keyboard', 'shoot', { device: 'key', code: 'KeyG' });
    const next = selectPreset(profile, 'keyboard', 'teclado-mouse');
    assert.deepEqual(next.overrides.keyboard, {});
  });
});

describe('guardado', () => {
  it('guarda y vuelve a leer los cambios', () => {
    const store = memoryStore();
    const { profile } = rebind(
      selectPreset(createDefaultProfile(), 'keyboard', 'flechas'),
      'keyboard',
      'pass',
      { device: 'key', code: 'KeyQ' }
    );
    assert.equal(saveProfile(store, profile), true);
    const loaded = loadProfile(store);
    assert.equal(loaded.keyboardPresetId, 'flechas');
    assert.deepEqual(resolveBindings(loaded, 'keyboard').pass, [{ device: 'key', code: 'KeyQ' }]);
  });

  it('un guardado roto vuelve a la configuración inicial', () => {
    const loaded = loadProfile(memoryStore({ [STORAGE_KEY]: '{esto no es json' }));
    assert.deepEqual(loaded, createDefaultProfile());
  });

  it('un guardado de otra versión vuelve a la configuración inicial', () => {
    const loaded = loadProfile(memoryStore({ [STORAGE_KEY]: JSON.stringify({ version: 99 }) }));
    assert.deepEqual(loaded, createDefaultProfile());
  });

  it('descarta acciones y configuraciones que no existen', () => {
    const raw = JSON.stringify({
      version: 1,
      keyboardPresetId: 'no-existe',
      padPresetId: 'joystick-a',
      overrides: { keyboard: { hack: [{ device: 'key', code: 'KeyH' }], shoot: [{ device: 'x' }] }, pad: 'mal' },
    });
    const loaded = loadProfile(memoryStore({ [STORAGE_KEY]: raw }));
    assert.equal(loaded.keyboardPresetId, 'clasico');
    assert.deepEqual(loaded.overrides.keyboard, { shoot: [] });
    assert.deepEqual(loaded.overrides.pad, {});
  });

  it('sin almacenamiento disponible no falla', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    };
    assert.deepEqual(loadProfile(broken), createDefaultProfile());
    assert.equal(saveProfile(broken, createDefaultProfile()), false);
    assert.deepEqual(loadProfile(null), createDefaultProfile());
  });
});

describe('ataque y defensa comparten tecla', () => {
  it('asignar a la barrida la tecla de patear no le quita la tecla a patear', () => {
    const { profile, cleared } = rebind(createDefaultProfile(), 'keyboard', 'slide', { device: 'key', code: 'Space' });
    const map = resolveBindings(profile, 'keyboard');
    assert.deepEqual(map.shoot, [{ device: 'key', code: 'Space' }]);
    assert.deepEqual(cleared, ['tackle']);
  });
});
