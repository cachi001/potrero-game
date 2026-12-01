import { useRef, useState } from 'react';

interface MobileControlsProps {
  onJoystickMove: (x: number, y: number) => void;
  onPass: () => void;
  onShootStart: () => void;
  onShootEnd: () => void;
  onSkill: (skill: 'BICICLETA' | 'RULETA' | 'SOMBRERITO') => void;
}

export function MobileControls({
  onJoystickMove,
  onPass,
  onShootStart,
  onShootEnd,
  onSkill,
}: MobileControlsProps) {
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
    onJoystickMove(normX, normY);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0, sprinting: false });
    onJoystickMove(0, 0);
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

      {/* Right Thumb: Regates + Pass + Shoot */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5 touch-none">
        {/* 3 Regates row */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onSkill('BICICLETA');
            }}
            className="comic-btn min-w-[50px] min-h-[46px] px-2.5 rounded-2xl bg-amber-400/95 text-[#0B0C0E] font-display text-xs font-bold active:scale-95"
          >
            Bici
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onSkill('RULETA');
            }}
            className="comic-btn min-w-[52px] min-h-[46px] px-2.5 rounded-2xl bg-emerald-400/95 text-[#0B0C0E] font-display text-xs font-bold active:scale-95"
          >
            Ruleta
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onSkill('SOMBRERITO');
            }}
            className="comic-btn min-w-[58px] min-h-[46px] px-2.5 rounded-2xl bg-orange-400/95 text-[#0B0C0E] font-display text-xs font-bold active:scale-95"
          >
            Globo
          </button>
        </div>

        {/* Main Pass & Shoot buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onPass();
            }}
            className="comic-btn w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-zinc-100 text-[#0B0C0E] font-display text-xs sm:text-sm font-bold flex items-center justify-center active:scale-95"
          >
            Pase
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              onShootStart();
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onShootEnd();
            }}
            onPointerCancel={onShootEnd}
            className="comic-btn w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-rose-500 text-white font-display text-sm sm:text-base font-bold flex items-center justify-center active:scale-95"
          >
            Patear
          </button>
        </div>
      </div>
    </div>
  );
}
