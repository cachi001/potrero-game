import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ACTION_BUTTONS, actionLabel, type ActionId } from './actionButtons';

interface MobileControlsProps {
  hasBall: boolean;
  /** Movimiento del joystick táctil; al borde también corre. */
  onJoystick: (x: number, y: number, sprint: boolean) => void;
  onAction: (action: ActionId, down: boolean) => void;
}

// Lugar de cada botón en el rombo (grilla 3x3), como en un joystick.
const DIAMOND_AREA: Record<ActionId, string> = {
  lob: '1 / 2',
  dribble: '2 / 1',
  shoot: '2 / 3',
  pass: '3 / 2',
};

export function MobileControls({ hasBall, onJoystick, onAction }: MobileControlsProps) {
  const renderAction = (id: ActionId) => {
    const cfg = ACTION_BUTTONS[id];
    const isMain = id === 'shoot';
    const release = (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onAction(id, false);
    };
    return (
      <button
        key={id}
        type="button"
        aria-label={`${actionLabel(id, hasBall)} (${cfg.symbol})`}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          onAction(id, true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        style={{ gridArea: DIAMOND_AREA[id], background: cfg.color, color: cfg.textColor }}
        className={`comic-btn place-self-center rounded-full flex flex-col items-center justify-center font-display font-bold leading-none active:scale-95 ${
          isMain ? 'w-[66px] h-[66px] sm:w-[76px] sm:h-[76px] text-[11px] sm:text-xs' : 'w-14 h-14 sm:w-16 sm:h-16 text-[10px] sm:text-[11px]'
        }`}
      >
        <span>{actionLabel(id, hasBall)}</span>
        <span aria-hidden="true" className="mt-0.5 text-[9px] opacity-70">
          {cfg.symbol}
        </span>
      </button>
    );
  };
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number; sprinting: boolean }>({
    x: 0,
    y: 0,
    sprinting: false,
  });

  const maxRadius = 42;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = d > 0.01 ? Math.cos(angle) * clamped : 0;
    const ky = d > 0.01 ? Math.sin(angle) * clamped : 0;
    const normX = kx / maxRadius;
    const normY = ky / maxRadius;
    const sprinting = Math.hypot(normX, normY) > 0.85;
    setKnob({ x: kx, y: ky, sprinting });
    onJoystick(normX, normY, sprinting);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0, sprinting: false });
    onJoystick(0, 0, false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-6 select-none touch-none">
      {/* Left Thumb: Virtual Analog Stick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.preventDefault();
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#121316]/65 backdrop-blur-xs border-2 border-white/25 flex items-center justify-center shadow-lg touch-none"
        aria-label="Joystick de movimiento"
      >
        <div className="absolute inset-3 rounded-full border border-dashed border-white/20" />
        <div
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-[#0B0C0E] shadow-md transition-colors ${
            knob.sprinting ? 'bg-amber-400' : 'bg-white/90'
          }`}
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
      </div>

      {/* Right Thumb: rombo de 4 botones (△ arriba, □ izquierda, ○ derecha, ✕ abajo) */}
      <div className="pointer-events-auto grid grid-cols-[repeat(3,56px)] grid-rows-[repeat(3,56px)] sm:grid-cols-[repeat(3,64px)] sm:grid-rows-[repeat(3,64px)] touch-none">
        {(['lob', 'dribble', 'shoot', 'pass'] as ActionId[]).map(renderAction)}
      </div>
    </div>
  );
}
