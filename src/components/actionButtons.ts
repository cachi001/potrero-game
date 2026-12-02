// Botones de acción táctiles. Cada uno tiene color y lugar fijos (como un joystick);
// solo cambia la etiqueta según si el jugador tiene la pelota.
// Colores: design-system/tokens.css (--p5-btn-a/b/x/y).

export type ActionId = 'pass' | 'shoot' | 'dribble' | 'lob';

export interface ActionButtonConfig {
  id: ActionId;
  symbol: string;
  color: string;
  textColor: string;
  withBall: string;
  withoutBall: string;
}

export const ACTION_BUTTONS: Record<ActionId, ActionButtonConfig> = {
  pass: {
    id: 'pass',
    symbol: '✕',
    color: 'var(--p5-btn-a)',
    textColor: 'var(--p5-ink)',
    withBall: 'Pase',
    withoutBall: 'Cambiar',
  },
  shoot: {
    id: 'shoot',
    symbol: '○',
    color: 'var(--p5-btn-b)',
    textColor: '#FFFFFF',
    withBall: 'Patear',
    withoutBall: 'Quitar',
  },
  dribble: {
    id: 'dribble',
    symbol: '□',
    color: 'var(--p5-btn-x)',
    textColor: 'var(--p5-ink)',
    withBall: 'Gambeta',
    withoutBall: 'Presionar',
  },
  lob: {
    id: 'lob',
    symbol: '△',
    color: 'var(--p5-btn-y)',
    textColor: 'var(--p5-ink)',
    withBall: 'Sombrerito',
    withoutBall: 'Barrida',
  },
};

export function actionLabel(id: ActionId, hasBall: boolean): string {
  const cfg = ACTION_BUTTONS[id];
  return hasBall ? cfg.withBall : cfg.withoutBall;
}
