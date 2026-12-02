// Asignaciones de controles: configuraciones por defecto, cambios de cada persona y guardado.
// Es lógica pura (sin DOM) para poder testearla sin navegador.

import { ACTION_IDS, actionGroup, type ActionGroup, type ActionId } from './actions.ts';

export type Device = 'key' | 'mouse' | 'pad';

/** Un control físico. key: KeyboardEvent.code · mouse: botón ('0' izq., '2' der.) · pad: índice del botón. */
export interface Binding {
  device: Device;
  code: string;
}

export type MoveId = 'moveUp' | 'moveDown' | 'moveLeft' | 'moveRight';
export const MOVE_IDS: readonly MoveId[] = ['moveUp', 'moveDown', 'moveLeft', 'moveRight'];

/** Todo lo que se puede asignar: las acciones del jugador y, en teclado, las 4 direcciones. */
export type BindableId = ActionId | MoveId;

export type DeviceKind = 'keyboard' | 'pad';

export interface ControlPreset {
  id: string;
  name: string;
  description: string;
  kind: DeviceKind;
  /** En teclado + mouse: patear y pasar apuntan hacia el cursor. */
  usesMouseAim: boolean;
  bindings: Partial<Record<BindableId, Binding[]>>;
}

export type BindingMap = Partial<Record<BindableId, Binding[]>>;

export interface ControlProfile {
  version: 1;
  keyboardPresetId: string;
  padPresetId: string;
  overrides: Record<DeviceKind, BindingMap>;
}

const k = (code: string): Binding => ({ device: 'key', code });
const m = (code: string): Binding => ({ device: 'mouse', code });
const p = (index: number): Binding => ({ device: 'pad', code: String(index) });

const WASD = { moveUp: [k('KeyW')], moveDown: [k('KeyS')], moveLeft: [k('KeyA')], moveRight: [k('KeyD')] };
const ARROWS = {
  moveUp: [k('ArrowUp')],
  moveDown: [k('ArrowDown')],
  moveLeft: [k('ArrowLeft')],
  moveRight: [k('ArrowRight')],
};

// Botones del mapeo "standard" de la Gamepad API (nombres de PlayStation).
export const PAD = { CROSS: 0, CIRCLE: 1, SQUARE: 2, TRIANGLE: 3, L1: 4, R1: 5, L2: 6, R2: 7, SELECT: 8, START: 9 };

export const PRESETS: ControlPreset[] = [
  {
    id: 'clasico',
    name: 'Clásico (WASD)',
    description: 'WASD para moverte, Espacio patea o quita, F pase, E gambeta, Q barrida.',
    kind: 'keyboard',
    usesMouseAim: false,
    bindings: {
      ...WASD,
      sprint: [k('ShiftLeft'), k('ShiftRight')],
      pass: [k('KeyF')],
      shoot: [k('Space')],
      longPass: [k('KeyQ')],
      throughPass: [k('KeyR')],
      dribble: [k('KeyE')],
      lob: [k('KeyC')],
      switchPlayer: [k('KeyF')],
      tackle: [k('Space')],
      slide: [k('KeyQ')],
      press: [k('KeyE')],
    },
  },
  {
    id: 'flechas',
    name: 'Flechas',
    description: 'Flechas para moverte y X para patear; el resto en la mano izquierda.',
    kind: 'keyboard',
    usesMouseAim: false,
    bindings: {
      ...ARROWS,
      sprint: [k('ShiftLeft'), k('ShiftRight')],
      pass: [k('KeyZ')],
      shoot: [k('KeyX')],
      longPass: [k('KeyA')],
      throughPass: [k('KeyS')],
      dribble: [k('KeyC')],
      lob: [k('KeyV')],
      switchPlayer: [k('KeyZ')],
      tackle: [k('KeyX')],
      slide: [k('KeyV')],
      press: [k('KeyC')],
    },
  },
  {
    id: 'teclado-mouse',
    name: 'Teclado y mouse',
    description: 'WASD para moverte y el mouse para apuntar: clic izquierdo patea, clic derecho pasa.',
    kind: 'keyboard',
    usesMouseAim: true,
    bindings: {
      ...WASD,
      sprint: [k('ShiftLeft'), k('ShiftRight')],
      pass: [m('2')],
      shoot: [m('0')],
      longPass: [k('KeyQ')],
      throughPass: [k('KeyE')],
      dribble: [k('KeyF')],
      lob: [k('Space')],
      switchPlayer: [m('2')],
      tackle: [m('0')],
      slide: [k('Space')],
      press: [k('KeyF')],
    },
  },
  {
    id: 'joystick-a',
    name: 'Joystick A',
    description: '✕ pase, □ remate, ○ pase largo, △ al vacío, R1 correr. Sin pelota: ○ quitar, □ barrida.',
    kind: 'pad',
    usesMouseAim: false,
    bindings: {
      sprint: [p(PAD.R1)],
      pass: [p(PAD.CROSS)],
      shoot: [p(PAD.SQUARE)],
      longPass: [p(PAD.CIRCLE)],
      throughPass: [p(PAD.TRIANGLE)],
      dribble: [p(PAD.R2)],
      lob: [p(PAD.L1)],
      switchPlayer: [p(PAD.L1)],
      tackle: [p(PAD.CIRCLE)],
      slide: [p(PAD.SQUARE)],
      press: [p(PAD.CROSS)],
    },
  },
  {
    id: 'joystick-b',
    name: 'Joystick B',
    description: 'R1 patea, ✕ pase, R2 correr. Sin pelota: R1 quitar, ○ barrida.',
    kind: 'pad',
    usesMouseAim: false,
    bindings: {
      sprint: [p(PAD.R2)],
      pass: [p(PAD.CROSS)],
      shoot: [p(PAD.R1)],
      longPass: [p(PAD.CIRCLE)],
      throughPass: [p(PAD.TRIANGLE)],
      dribble: [p(PAD.SQUARE)],
      lob: [p(PAD.L1)],
      switchPlayer: [p(PAD.L1)],
      tackle: [p(PAD.R1)],
      slide: [p(PAD.CIRCLE)],
      press: [p(PAD.CROSS)],
    },
  },
];

export const DEFAULT_KEYBOARD_PRESET = 'clasico';
export const DEFAULT_PAD_PRESET = 'joystick-a';

/** Lo que se asigna en cada tipo de dispositivo (en joystick, mover es siempre el stick y la cruceta). */
export function bindableIds(kind: DeviceKind): BindableId[] {
  return kind === 'keyboard' ? [...MOVE_IDS, ...ACTION_IDS] : [...ACTION_IDS];
}

export function presetsFor(kind: DeviceKind): ControlPreset[] {
  return PRESETS.filter((pr) => pr.kind === kind);
}

export function findPreset(id: string, kind: DeviceKind): ControlPreset {
  return (
    PRESETS.find((pr) => pr.id === id && pr.kind === kind) ??
    PRESETS.find((pr) => pr.id === (kind === 'keyboard' ? DEFAULT_KEYBOARD_PRESET : DEFAULT_PAD_PRESET))!
  );
}

export function createDefaultProfile(): ControlProfile {
  return {
    version: 1,
    keyboardPresetId: DEFAULT_KEYBOARD_PRESET,
    padPresetId: DEFAULT_PAD_PRESET,
    overrides: { keyboard: {}, pad: {} },
  };
}

export function activePreset(profile: ControlProfile, kind: DeviceKind): ControlPreset {
  return findPreset(kind === 'keyboard' ? profile.keyboardPresetId : profile.padPresetId, kind);
}

/** Asignaciones vigentes: la configuración elegida con los cambios propios encima. */
export function resolveBindings(profile: ControlProfile, kind: DeviceKind): Record<BindableId, Binding[]> {
  const preset = activePreset(profile, kind);
  const result = {} as Record<BindableId, Binding[]>;
  for (const id of bindableIds(kind)) {
    const override = profile.overrides[kind][id];
    result[id] = (override ?? preset.bindings[id] ?? []).map((b) => ({ ...b }));
  }
  return result;
}

export function sameBinding(a: Binding, b: Binding): boolean {
  return a.device === b.device && a.code === b.code;
}

/** Grupo de algo asignable: las direcciones cuentan como generales. */
export function bindableGroup(id: BindableId): ActionGroup {
  return (MOVE_IDS as readonly string[]).includes(id) ? 'general' : actionGroup(id as ActionId);
}

/**
 * Dos asignables chocan si usan la misma tecla y pueden usarse a la vez. Ataque y defensa
 * nunca se usan juntos (con o sin pelota), así que pueden compartir tecla.
 */
export function canConflict(a: BindableId, b: BindableId): boolean {
  const ga = bindableGroup(a);
  const gb = bindableGroup(b);
  return ga === 'general' || gb === 'general' || ga === gb;
}

export interface RebindResult {
  profile: ControlProfile;
  /** Acciones que tenían esa tecla y quedaron sin ella. */
  cleared: BindableId[];
}

/** Asigna `binding` a `id`. Si otra acción lo tenía, se le quita (no hay dos acciones en la misma tecla). */
export function rebind(
  profile: ControlProfile,
  kind: DeviceKind,
  id: BindableId,
  binding: Binding
): RebindResult {
  const current = resolveBindings(profile, kind);
  const overrides: BindingMap = { ...profile.overrides[kind] };
  const cleared: BindableId[] = [];
  for (const other of bindableIds(kind)) {
    if (other === id || !canConflict(id, other)) continue;
    const list = current[other];
    if (list.some((b) => sameBinding(b, binding))) {
      overrides[other] = list.filter((b) => !sameBinding(b, binding));
      cleared.push(other);
    }
  }
  overrides[id] = [binding];
  return {
    profile: { ...profile, overrides: { ...profile.overrides, [kind]: overrides } },
    cleared,
  };
}

/** Elegir otra configuración por defecto descarta los cambios propios de ese dispositivo. */
export function selectPreset(profile: ControlProfile, kind: DeviceKind, presetId: string): ControlProfile {
  const preset = findPreset(presetId, kind);
  return {
    ...profile,
    keyboardPresetId: kind === 'keyboard' ? preset.id : profile.keyboardPresetId,
    padPresetId: kind === 'pad' ? preset.id : profile.padPresetId,
    overrides: { ...profile.overrides, [kind]: {} },
  };
}

export function resetBindings(profile: ControlProfile, kind: DeviceKind): ControlProfile {
  return { ...profile, overrides: { ...profile.overrides, [kind]: {} } };
}

export function hasOverrides(profile: ControlProfile, kind: DeviceKind): boolean {
  return Object.keys(profile.overrides[kind]).length > 0;
}

// ---------- Guardado ----------

export const STORAGE_KEY = 'potrero5.controls.v1';

/** Lo mínimo de `localStorage` que usamos (permite testear sin navegador). */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function isBinding(v: unknown): v is Binding {
  if (!v || typeof v !== 'object') return false;
  const b = v as Record<string, unknown>;
  return (b.device === 'key' || b.device === 'mouse' || b.device === 'pad') && typeof b.code === 'string';
}

function parseOverrides(raw: unknown, kind: DeviceKind): BindingMap {
  const out: BindingMap = {};
  if (!raw || typeof raw !== 'object') return out;
  const allowed = bindableIds(kind) as string[];
  for (const [id, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!allowed.includes(id) || !Array.isArray(list)) continue;
    out[id as BindableId] = list.filter(isBinding).map((b) => ({ device: b.device, code: b.code }));
  }
  return out;
}

/** Lee el perfil guardado. Ante cualquier problema devuelve la configuración inicial. */
export function loadProfile(store: KeyValueStore | null | undefined): ControlProfile {
  try {
    const raw = store?.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || data.version !== 1) return createDefaultProfile();
    const overrides = (data.overrides ?? {}) as Record<string, unknown>;
    return {
      version: 1,
      keyboardPresetId: findPreset(String(data.keyboardPresetId), 'keyboard').id,
      padPresetId: findPreset(String(data.padPresetId), 'pad').id,
      overrides: {
        keyboard: parseOverrides(overrides.keyboard, 'keyboard'),
        pad: parseOverrides(overrides.pad, 'pad'),
      },
    };
  } catch {
    return createDefaultProfile();
  }
}

/** Guarda el perfil. Devuelve false si el navegador no lo permite (el juego sigue igual). */
export function saveProfile(store: KeyValueStore | null | undefined, profile: ControlProfile): boolean {
  try {
    if (!store) return false;
    store.setItem(STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

// ---------- Nombres para mostrar ----------

const KEY_NAMES: Record<string, string> = {
  Space: 'Espacio',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift der.',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl der.',
  AltLeft: 'Alt',
  AltRight: 'Alt der.',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Borrar',
  CapsLock: 'Bloq Mayús',
  Semicolon: 'Ñ',
  Comma: ',',
  Period: '.',
  Slash: '-',
  Minus: "'",
};

const PAD_NAMES: Record<string, string> = {
  '0': '✕',
  '1': '○',
  '2': '□',
  '3': '△',
  '4': 'L1',
  '5': 'R1',
  '6': 'L2',
  '7': 'R2',
  '8': 'Select',
  '9': 'Start',
  '10': 'L3',
  '11': 'R3',
  '12': 'Cruz ↑',
  '13': 'Cruz ↓',
  '14': 'Cruz ←',
  '15': 'Cruz →',
};

export function bindingLabel(b: Binding): string {
  if (b.device === 'mouse') {
    return b.code === '0' ? 'Clic izq.' : b.code === '2' ? 'Clic der.' : b.code === '1' ? 'Clic medio' : `Mouse ${b.code}`;
  }
  if (b.device === 'pad') return PAD_NAMES[b.code] ?? `Botón ${b.code}`;
  if (KEY_NAMES[b.code]) return KEY_NAMES[b.code];
  if (b.code.startsWith('Key')) return b.code.slice(3);
  if (b.code.startsWith('Digit')) return b.code.slice(5);
  if (b.code.startsWith('Numpad')) return `Num ${b.code.slice(6)}`;
  return b.code;
}

export const MOVE_LABELS: Record<MoveId, string> = {
  moveUp: 'Mover arriba',
  moveDown: 'Mover abajo',
  moveLeft: 'Mover a la izquierda',
  moveRight: 'Mover a la derecha',
};
