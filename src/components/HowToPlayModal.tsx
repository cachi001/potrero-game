import { X } from 'lucide-react';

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3.5 space-y-1.5">
            <div className="font-display font-bold text-white">Controles de Teclado</div>
            <div className="text-zinc-300 text-xs space-y-1">
              <p><strong className="text-amber-300">WASD / Flechas:</strong> Mover jugador</p>
              <p><strong className="text-amber-300">Shift:</strong> Pique rápido (Turbo)</p>
              <p><strong className="text-amber-300">Espacio / J:</strong> Pase o cambiar jugador</p>
              <p><strong className="text-amber-300">K / X:</strong> Patear (mantener para potencia)</p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3.5 space-y-1.5">
            <div className="font-display font-bold text-white">En Celular / Tablet</div>
            <div className="text-zinc-300 text-xs space-y-1">
              <p>Usá el <strong className="text-emerald-400">joystick izquierdo</strong> para moverte.</p>
              <p>Al empujar el stick hasta el borde hacés pique automático.</p>
              <p>Mantené <strong className="text-rose-400">Patear</strong> para cargar potencia y soltá para tirar al arco.</p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="font-display text-base font-bold text-white">
            3 Regates Especiales (con la pelota)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display font-bold text-amber-400 text-sm">Bicicleta</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">L / C</kbd>
              </div>
              <p className="text-xs text-zinc-400">Amague rápido con pique que marea al rival.</p>
            </div>
            <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display font-bold text-emerald-400 text-sm">Ruleta 360°</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">U / V</kbd>
              </div>
              <p className="text-xs text-zinc-400">Giro completo protegiendo la pelota entre rivales.</p>
            </div>
            <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display font-bold text-orange-400 text-sm">Sombrerito</span>
                <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200">Q / F</kbd>
              </div>
              <p className="text-xs text-zinc-400">La picás por encima del defensor y seguís corriendo.</p>
            </div>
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
