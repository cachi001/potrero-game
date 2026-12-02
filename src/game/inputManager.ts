// Junta teclado, mouse, joystick y controles táctiles en un único InputState por cuadro,
// según las asignaciones del perfil (bindings.ts). Ningún dispositivo anula a otro: se unen con OR.

import { ACTION_IDS, type ActionFlags, type ActionId } from './actions.ts';
import {
  activePreset,
  PAD,
  resolveBindings,
  type Binding,
  type BindableId,
  type ControlProfile,
  type DeviceKind,
} from './bindings.ts';
import { createEmptyInput, PITCH_H, PITCH_W } from './engine.ts';
import { viewTransform } from './renderer.ts';
import type { InputState } from './types.ts';

const PAD_DEADZONE = 0.2;
const DPAD = { UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

type CaptureCallback = (binding: Binding | null) => void;

export class InputManager {
  private profile: ControlProfile;
  private keyMap: Record<BindableId, Binding[]>;
  private padMap: Record<BindableId, Binding[]>;
  private usesMouseAim = false;

  private keysDown = new Set<string>();
  private mouseDown = new Set<string>();
  private padDown: boolean[] = [];
  private touchHeld: ActionFlags = {};
  private touchMove = { x: 0, y: 0 };

  private pressed: ActionFlags = {};
  private released: ActionFlags = {};
  private heldPrev: ActionFlags = {};

  private canvas: HTMLCanvasElement | null = null;
  private mouseClient: { x: number; y: number } | null = null;

  private enabled = false;
  private capture: { kind: DeviceKind; cb: CaptureCallback } | null = null;
  private onMenu: (() => void) | null = null;
  private attached = false;

  constructor(profile: ControlProfile) {
    this.profile = profile;
    this.keyMap = resolveBindings(profile, 'keyboard');
    this.padMap = resolveBindings(profile, 'pad');
    this.usesMouseAim = activePreset(profile, 'keyboard').usesMouseAim;
  }

  setProfile(profile: ControlProfile) {
    this.profile = profile;
    this.keyMap = resolveBindings(profile, 'keyboard');
    this.padMap = resolveBindings(profile, 'pad');
    this.usesMouseAim = activePreset(profile, 'keyboard').usesMouseAim;
  }

  getProfile() {
    return this.profile;
  }

  /** Con el menú abierto o fuera del partido, la entrada es neutra. */
  setEnabled(enabled: boolean) {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    this.keysDown.clear();
    this.mouseDown.clear();
    this.touchHeld = {};
    this.touchMove = { x: 0, y: 0 };
    this.pressed = {};
    this.released = {};
    this.heldPrev = {};
  }

  setCanvas(canvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
  }

  setMenuHandler(handler: (() => void) | null) {
    this.onMenu = handler;
  }

  /** Espera la próxima tecla, clic o botón del joystick para reasignar. Escape cancela. */
  captureNext(kind: DeviceKind, cb: CaptureCallback) {
    this.capture = { kind, cb };
  }

  cancelCapture() {
    if (this.capture) {
      const { cb } = this.capture;
      this.capture = null;
      cb(null);
    }
  }

  isCapturing() {
    return this.capture !== null;
  }

  // ---------- Táctil ----------

  setTouchMove(x: number, y: number, sprint: boolean) {
    this.touchMove = { x, y };
    this.setTouchAction('sprint', sprint);
  }

  setTouchAction(action: ActionId, down: boolean) {
    if (!this.enabled) return;
    const was = Boolean(this.touchHeld[action]);
    if (down === was) return;
    this.touchHeld[action] = down;
  }

  // ---------- Eventos del navegador ----------

  attach(target: Window) {
    if (this.attached) return;
    this.attached = true;
    target.addEventListener('keydown', this.handleKeyDown);
    target.addEventListener('keyup', this.handleKeyUp);
    target.addEventListener('mousedown', this.handleMouseDown);
    target.addEventListener('mouseup', this.handleMouseUp);
    target.addEventListener('mousemove', this.handleMouseMove);
    target.addEventListener('contextmenu', this.handleContextMenu);
    target.addEventListener('blur', this.handleBlur);
  }

  detach(target: Window) {
    if (!this.attached) return;
    this.attached = false;
    target.removeEventListener('keydown', this.handleKeyDown);
    target.removeEventListener('keyup', this.handleKeyUp);
    target.removeEventListener('mousedown', this.handleMouseDown);
    target.removeEventListener('mouseup', this.handleMouseUp);
    target.removeEventListener('mousemove', this.handleMouseMove);
    target.removeEventListener('contextmenu', this.handleContextMenu);
    target.removeEventListener('blur', this.handleBlur);
  }

  private isKeyBound(code: string) {
    return Object.values(this.keyMap).some((list) => list.some((b) => b.device === 'key' && b.code === code));
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.capture) {
      e.preventDefault();
      const { kind, cb } = this.capture;
      if (e.code === 'Escape') {
        this.capture = null;
        cb(null);
        return;
      }
      if (kind === 'keyboard') {
        this.capture = null;
        cb({ device: 'key', code: e.code });
      }
      return;
    }
    if (e.code === 'Escape') {
      if (!e.repeat) this.onMenu?.();
      return;
    }
    if (!this.enabled) return;
    if (this.isKeyBound(e.code)) e.preventDefault();
    if (!e.repeat) this.markEdge({ device: 'key', code: e.code }, this.pressed);
    this.keysDown.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (this.enabled && this.keysDown.has(e.code)) this.markEdge({ device: 'key', code: e.code }, this.released);
    this.keysDown.delete(e.code);
  };

  /** Registra el flanco en el momento del evento, para no perder toques más cortos que un cuadro. */
  private markEdge(binding: Binding, edges: ActionFlags) {
    for (const action of ACTION_IDS) {
      if (this.keyMap[action].some((b) => b.device === binding.device && b.code === binding.code)) {
        edges[action] = true;
      }
    }
  }

  private handleMouseDown = (e: MouseEvent) => {
    if (this.capture) {
      if (this.capture.kind === 'keyboard' && (e.button === 0 || e.button === 2)) {
        // Un clic sobre el botón "Cambiar" que abrió la captura no cuenta.
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-capture-ignore]')) return;
        e.preventDefault();
        const { cb } = this.capture;
        this.capture = null;
        cb({ device: 'mouse', code: String(e.button) });
      }
      return;
    }
    if (!this.enabled) return;
    if (this.canvas && e.target === this.canvas) {
      e.preventDefault();
      this.markEdge({ device: 'mouse', code: String(e.button) }, this.pressed);
      this.mouseDown.add(String(e.button));
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    const code = String(e.button);
    if (this.enabled && this.mouseDown.has(code)) this.markEdge({ device: 'mouse', code }, this.released);
    this.mouseDown.delete(code);
  };

  private handleMouseMove = (e: MouseEvent) => {
    this.mouseClient = { x: e.clientX, y: e.clientY };
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (this.enabled && this.canvas && e.target === this.canvas) e.preventDefault();
  };

  private handleBlur = () => {
    this.keysDown.clear();
    this.mouseDown.clear();
  };

  // ---------- Lectura por cuadro ----------

  private readPad(): Gamepad | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    for (const pad of Array.from(navigator.getGamepads())) {
      if (pad && pad.connected) return pad;
    }
    return null;
  }

  private bindingDown(b: Binding, pad: Gamepad | null): boolean {
    if (b.device === 'key') return this.keysDown.has(b.code);
    if (b.device === 'mouse') return this.mouseDown.has(b.code);
    return Boolean(pad?.buttons[Number(b.code)]?.pressed);
  }

  /** Convierte la posición del mouse a coordenadas de la cancha. */
  private mouseAim(): { x: number; y: number } | null {
    if (!this.usesMouseAim || !this.canvas || !this.mouseClient) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const t = viewTransform(rect.width, rect.height);
    const x = (this.mouseClient.x - rect.left - t.offsetX) / t.scale;
    const y = (this.mouseClient.y - rect.top - t.offsetY) / t.scale;
    return { x: Math.max(0, Math.min(PITCH_W, x)), y: Math.max(0, Math.min(PITCH_H, y)) };
  }

  /**
   * Arma la entrada de este cuadro. Los flancos (pressed/released) se calculan comparando con el
   * cuadro anterior, así no se pierde un toque corto. Llamar una vez por cuadro.
   */
  poll(): InputState {
    const pad = this.readPad();
    this.pollPadCapture(pad);
    this.pollPadMenu(pad);

    const input = createEmptyInput();
    if (!this.enabled) {
      this.padDown = pad ? pad.buttons.map((b) => b.pressed) : [];
      this.heldPrev = {};
      return input;
    }

    // Movimiento: teclado + stick/cruceta + joystick táctil.
    let mx = 0;
    let my = 0;
    const keyDir = (id: BindableId) => this.keyMap[id].some((b) => this.bindingDown(b, null));
    if (keyDir('moveLeft')) mx -= 1;
    if (keyDir('moveRight')) mx += 1;
    if (keyDir('moveUp')) my -= 1;
    if (keyDir('moveDown')) my += 1;
    if (pad) {
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > PAD_DEADZONE) {
        mx += ax;
        my += ay;
      }
      if (pad.buttons[DPAD.LEFT]?.pressed) mx -= 1;
      if (pad.buttons[DPAD.RIGHT]?.pressed) mx += 1;
      if (pad.buttons[DPAD.UP]?.pressed) my -= 1;
      if (pad.buttons[DPAD.DOWN]?.pressed) my += 1;
    }
    mx += this.touchMove.x;
    my += this.touchMove.y;
    const mag = Math.hypot(mx, my);
    input.moveX = mag > 1 ? mx / mag : mx;
    input.moveY = mag > 1 ? my / mag : my;

    // Acciones: apretadas en cualquier dispositivo.
    const held: ActionFlags = {};
    for (const action of ACTION_IDS) {
      const down =
        this.keyMap[action].some((b) => this.bindingDown(b, null)) ||
        this.padMap[action].some((b) => this.bindingDown(b, pad)) ||
        Boolean(this.touchHeld[action]);
      if (down) held[action] = true;
      if (down && !this.heldPrev[action]) this.pressed[action] = true;
      if (!down && this.heldPrev[action]) this.released[action] = true;
    }
    this.heldPrev = held;

    input.held = held;
    input.pressed = this.pressed;
    input.released = this.released;
    input.aim = this.mouseAim();
    this.pressed = {};
    this.released = {};
    this.padDown = pad ? pad.buttons.map((b) => b.pressed) : [];
    return input;
  }

  private pollPadCapture(pad: Gamepad | null) {
    if (!this.capture || this.capture.kind !== 'pad' || !pad) return;
    for (let i = 0; i < pad.buttons.length; i++) {
      if (pad.buttons[i]?.pressed && !this.padDown[i]) {
        const { cb } = this.capture;
        this.capture = null;
        if (i === PAD.START) cb(null);
        else cb({ device: 'pad', code: String(i) });
        return;
      }
    }
  }

  private pollPadMenu(pad: Gamepad | null) {
    if (!pad || this.capture) return;
    if (pad.buttons[PAD.START]?.pressed && !this.padDown[PAD.START]) this.onMenu?.();
  }

  /** El navegador no avisa de cambios del joystick fuera de los cuadros: hay que leerlo seguido. */
  hasGamepad(): boolean {
    return this.readPad() !== null;
  }
}
