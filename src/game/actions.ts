// Acciones del jugador humano. El motor solo entiende acciones; qué tecla o botón
// dispara cada una lo decide el cliente (ver bindings.ts).
//
// Hay acciones de ataque (se usan con la pelota) y de defensa (se usan sin la pelota).
// Cada una tiene su propia tecla; por defecto una tecla de ataque y una de defensa pueden
// compartir la misma tecla, porque nunca se usan al mismo tiempo.

export type AttackActionId = 'pass' | 'shoot' | 'longPass' | 'throughPass' | 'dribble' | 'lob';
export type DefenseActionId = 'switchPlayer' | 'tackle' | 'slide' | 'press';
export type GeneralActionId = 'sprint';
export type ActionId = AttackActionId | DefenseActionId | GeneralActionId;

export const ATTACK_ACTIONS: readonly AttackActionId[] = ['pass', 'shoot', 'longPass', 'throughPass', 'dribble', 'lob'];
export const DEFENSE_ACTIONS: readonly DefenseActionId[] = ['switchPlayer', 'tackle', 'slide', 'press'];
export const GENERAL_ACTIONS: readonly GeneralActionId[] = ['sprint'];

export const ACTION_IDS: readonly ActionId[] = [...GENERAL_ACTIONS, ...ATTACK_ACTIONS, ...DEFENSE_ACTIONS];

export type ActionGroup = 'general' | 'attack' | 'defense';

export function actionGroup(id: ActionId): ActionGroup {
  if ((ATTACK_ACTIONS as readonly string[]).includes(id)) return 'attack';
  if ((DEFENSE_ACTIONS as readonly string[]).includes(id)) return 'defense';
  return 'general';
}

export type ActionFlags = Partial<Record<ActionId, boolean>>;

export interface ActionInfo {
  id: ActionId;
  name: string;
  hint: string;
}

export const ACTION_INFO: Record<ActionId, ActionInfo> = {
  sprint: { id: 'sprint', name: 'Correr', hint: 'Mantener' },
  pass: { id: 'pass', name: 'Pase', hint: 'Al compañero hacia donde apuntás' },
  shoot: { id: 'shoot', name: 'Patear', hint: 'Mantener para más potencia' },
  longPass: { id: 'longPass', name: 'Pase largo', hint: 'Por el aire a un compañero lejano' },
  throughPass: { id: 'throughPass', name: 'Pase al vacío', hint: 'Por delante del compañero' },
  dribble: { id: 'dribble', name: 'Gambeta', hint: 'Moviéndote: bicicleta · quieto: ruleta' },
  lob: { id: 'lob', name: 'Sombrerito', hint: 'Globito por encima del rival' },
  switchPlayer: { id: 'switchPlayer', name: 'Cambiar jugador', hint: 'Al compañero más cerca de la pelota' },
  tackle: { id: 'tackle', name: 'Quitar', hint: 'Pique corto para sacar la pelota. Si aparece "!", apretalo para leer la gambeta' },
  slide: { id: 'slide', name: 'Barrida', hint: 'Llega más lejos; si fallás, quedás en el piso. Si sos arquero: estirada' },
  press: { id: 'press', name: 'Presionar', hint: 'Mantener: vas solo a la pelota' },
};

export const GROUP_LABELS: Record<ActionGroup, string> = {
  general: 'General',
  attack: 'Con pelota',
  defense: 'Sin pelota',
};

export function isActionId(value: unknown): value is ActionId {
  return typeof value === 'string' && (ACTION_IDS as readonly string[]).includes(value);
}
