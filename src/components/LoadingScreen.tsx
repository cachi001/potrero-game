import { useEffect, useState } from 'react';

const HERO_IMG_SRC = '/src/assets/images/cartoon_futsal_hero_1794956468537.jpg';

const MESSAGES = ['Inflando la pelota…', 'Marcando la cancha…', 'Colgando los trapos…', 'Llamando a los pibes…'];

const TIPS = [
  'Si un rival te encara con una gambeta y aparece el "!", apretá Quitar (Espacio) para leerla y no quedar mareado.',
  'Mantené Patear para cargar el remate: cuanto más lo mantenés, más fuerte sale.',
  'Con Q hacés una barrida; si sos el arquero, te estirás.',
  'En "Controles" podés cambiar cualquier tecla o elegir otra configuración.',
];

interface LoadingScreenProps {
  /** Progreso de 0 a 1. */
  progress: number;
}

/** Pantalla de carga con el mismo estilo del inicio: imagen de fondo, Fredoka y tarjetas comic. */
export function LoadingScreen({ progress }: LoadingScreenProps) {
  const [step, setStep] = useState(0);
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % MESSAGES.length), 900);
    return () => clearInterval(id);
  }, []);

  const pct = Math.round(Math.max(0, Math.min(1, progress)) * 100);

  return (
    <div className="min-h-screen w-full bg-[#121316] text-[#FAF9F6] relative flex items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px] overflow-hidden opacity-30">
        <img src={HERO_IMG_SRC} alt="" className="w-full h-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#121316]/30 via-[#121316]/75 to-[#121316]" />
      </div>

      <div className="relative z-10 w-full max-w-md text-center">
        <h1 className="font-display text-6xl sm:text-7xl font-bold tracking-tight text-amber-400 drop-shadow-[0_5px_0_#0B0C0E]">
          Potrero 5
        </h1>
        <p className="mt-2 text-sm font-medium text-zinc-300">Fútbol 5 Caricatura</p>

        {/* Pelota que pica */}
        <div className="relative h-24 mt-6" aria-hidden="true">
          <div className="loading-ball-shadow absolute left-1/2 bottom-1 w-9 h-2 -ml-[18px] rounded-full bg-black/45" />
          <div className="loading-ball absolute left-1/2 bottom-3 w-9 h-9 -ml-[18px] rounded-full bg-white border-[3px] border-[#0B0C0E] grid place-items-center">
            <span className="w-3 h-3 rounded-full bg-[#0B0C0E]" />
          </div>
        </div>

        <div
          className="comic-card h-6 rounded-full bg-[#1C1E24] overflow-hidden"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Cargando"
        >
          <div className="h-full bg-amber-400 border-r-[3px] border-[#0B0C0E] transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-3 flex justify-between font-display text-base font-bold">
          <span className="text-white">{MESSAGES[step]}</span>
          <span className="text-amber-400 tabular-nums">{pct}%</span>
        </div>

        <div className="comic-card rounded-2xl bg-[#1C1E24] p-4 mt-7 text-left">
          <span className="inline-block font-display text-xs font-bold px-2 py-0.5 rounded-lg bg-emerald-400 text-[#0B0C0E] border-2 border-[#0B0C0E]">
            Tip
          </span>
          <p className="mt-2 text-sm text-zinc-300">{tip}</p>
        </div>
      </div>
    </div>
  );
}
