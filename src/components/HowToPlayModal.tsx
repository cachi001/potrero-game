import { X } from 'lucide-react';
import { ACTION_INFO, ATTACK_ACTIONS, DEFENSE_ACTIONS, GROUP_LABELS } from '../game/actions';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="comic-card rounded-3xl bg-[#1C1E24] max-w-xl w-full p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-amber-400">Cómo Jugar y Regates</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ayuda"
            className="comic-btn w-10 h-10 rounded-xl bg-[#262932] text-zinc-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3.5 text-sm text-zinc-300 space-y-1.5">
          <div className="font-display font-bold text-white">Tus controles</div>
          <p className="text-xs">
            Elegí una configuración (Clásico, Flechas, Teclado y mouse o Joystick) o asigná tus propias teclas en{' '}
            <strong className="text-amber-300">Controles</strong>, desde el menú principal o el menú del partido
            (<kbd className="font-mono text-[11px] px-1 rounded bg-zinc-800 text-zinc-200">Esc</kbd> o Start).
          </p>
          <p className="text-xs">En el celular: joystick a la izquierda (al borde corrés) y botones a la derecha.</p>
        </div>

        <div className="space-y-2.5">
          <div className="font-display text-base font-bold text-white">Qué hace cada acción</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(['attack', 'defense'] as const).map((group) => (
              <div key={group} className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3 space-y-1.5">
                <div
                  className={`font-display font-bold text-sm ${group === 'attack' ? 'text-amber-400' : 'text-emerald-400'}`}
                >
                  {GROUP_LABELS[group]}
                </div>
                {(group === 'attack' ? ATTACK_ACTIONS : DEFENSE_ACTIONS).map((id) => (
                  <p key={id} className="text-xs text-zinc-300">
                    <strong className="text-white">{ACTION_INFO[id].name}:</strong> {ACTION_INFO[id].hint}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="comic-btn w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0B0C0E] font-display text-base font-bold cursor-pointer"
        >
          ¡Entendido!
        </button>
      </div>
    </div>
  );
}
