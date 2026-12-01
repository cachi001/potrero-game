import { Gamepad2, LogOut, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { TEAMS } from '../game/teams';
import { GameState, TeamId } from '../game/types';
import { TeamCrest } from './TeamCrest';

interface MatchHudProps {
  homeTeam: TeamId;
  awayTeam: TeamId;
  homeGoals: number;
  awayGoals: number;
  timeRemaining: number;
  gameState: GameState;
  muted: boolean;
  isOnline: boolean;
  controlledSide: 'HOME' | 'AWAY';
  touchControlsEnabled: boolean;
  onToggleTouchControls: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onExitMatch: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function MatchHud({
  homeTeam,
  awayTeam,
  homeGoals,
  awayGoals,
  timeRemaining,
  gameState,
  muted,
  isOnline,
  controlledSide,
  touchControlsEnabled,
  onToggleTouchControls,
  onTogglePause,
  onToggleMute,
  onExitMatch,
}: MatchHudProps) {
  const home = TEAMS[homeTeam];
  const away = TEAMS[awayTeam];

  return (
    <header className="w-full bg-[#15171C] border-b border-white/10 px-3 sm:px-5 py-1.5 shrink-0">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand + Side Badge */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <span className="font-display text-lg font-bold text-amber-400 whitespace-nowrap">
            Potrero 5
          </span>
          {isOnline && (
            <span className="text-xs font-semibold text-emerald-400 whitespace-nowrap">
              · Online ({controlledSide === 'HOME' ? 'Local →' : '← Visitante'})
            </span>
          )}
        </div>

        {/* Center Broadcast Scoreboard */}
        <div className="flex items-center gap-2 sm:gap-4 mx-auto bg-[#1C1E24] border-2 border-[#0B0C0E] rounded-2xl px-3 sm:px-5 py-1 shadow-[0_3px_0_#0B0C0E]">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <TeamCrest teamId={homeTeam} size={26} />
            <span className="font-display font-bold text-sm sm:text-base text-white whitespace-nowrap hidden sm:inline">
              {home.name}
            </span>
            <span className="font-display font-bold text-xs text-white sm:hidden">
              {home.shortName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-0.5 rounded-xl bg-[#121316] border border-white/10">
            <span className="font-display text-lg sm:text-2xl font-bold text-amber-400 tabular-nums w-5 sm:w-6 text-center">
              {homeGoals}
            </span>
            <span className="text-zinc-500 font-bold">-</span>
            <span className="font-display text-lg sm:text-2xl font-bold text-rose-400 tabular-nums w-5 sm:w-6 text-center">
              {awayGoals}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-display font-bold text-sm sm:text-base text-white whitespace-nowrap hidden sm:inline">
              {away.name}
            </span>
            <span className="font-display font-bold text-xs text-white sm:hidden">
              {away.shortName}
            </span>
            <TeamCrest teamId={awayTeam} size={26} />
          </div>

          <div className="h-5 w-px bg-white/15 mx-0.5" aria-hidden="true" />

          <div className="font-mono text-xs sm:text-base font-bold text-emerald-400 tabular-nums whitespace-nowrap">
            {formatClock(timeRemaining)}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTouchControls}
            aria-label="Alternar controles táctiles"
            title="Controles táctiles"
            className={`comic-btn min-w-[40px] min-h-[38px] p-2 rounded-xl cursor-pointer flex items-center justify-center ${
              touchControlsEnabled ? 'bg-emerald-500 text-[#0B0C0E]' : 'bg-[#262932] text-zinc-200'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="comic-btn min-w-[40px] min-h-[38px] p-2 rounded-xl bg-[#262932] text-zinc-100 cursor-pointer flex items-center justify-center"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {isOnline ? (
            <button
              type="button"
              onClick={onExitMatch}
              className="comic-btn min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500 text-white font-display text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onTogglePause}
              className="comic-btn min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-[#0B0C0E] font-display text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              {gameState === 'PAUSED' ? <Play className="w-4 h-4 fill-[#0B0C0E]" /> : <Pause className="w-4 h-4 fill-[#0B0C0E]" />}
              <span className="hidden sm:inline">{gameState === 'PAUSED' ? 'Seguir' : 'Pausa'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

interface ControlsFooterProps {
  onSkillTrigger: (skill: 'BICICLETA' | 'RULETA' | 'SOMBRERITO') => void;
  onPassTrigger: () => void;
  onShootTrigger: () => void;
}

export function ControlsFooter({
  onSkillTrigger,
  onPassTrigger,
  onShootTrigger,
}: ControlsFooterProps) {
  return (
    <footer className="hidden lg:block w-full bg-[#15171C] border-t border-white/10 px-4 py-2 shrink-0">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-x-4 text-xs text-zinc-300">
          <span>
            <strong className="text-white">WASD / Flechas</strong> Mover
          </span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span>
            <strong className="text-white">Shift</strong> Pique
          </span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span>
            <strong className="text-white">K / X</strong> Mantener para potencia
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPassTrigger}
            className="comic-btn px-3 py-1.5 rounded-xl bg-[#262932] hover:bg-[#303440] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Pase / Cambiar</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#121316] text-zinc-300">Espacio</kbd>
          </button>

          <button
            type="button"
            onClick={onShootTrigger}
            className="comic-btn px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Patear</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-900 text-rose-100">K</kbd>
          </button>

          <button
            type="button"
            onClick={() => onSkillTrigger('BICICLETA')}
            className="comic-btn px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B0C0E] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Bicicleta</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/15 text-[#0B0C0E]">L</kbd>
          </button>

          <button
            type="button"
            onClick={() => onSkillTrigger('RULETA')}
            className="comic-btn px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#0B0C0E] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Ruleta</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/15 text-[#0B0C0E]">U</kbd>
          </button>

          <button
            type="button"
            onClick={() => onSkillTrigger('SOMBRERITO')}
            className="comic-btn px-3 py-1.5 rounded-xl bg-orange-400 hover:bg-orange-300 text-[#0B0C0E] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Sombrerito</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/15 text-[#0B0C0E]">Q</kbd>
          </button>
        </div>
      </div>
    </footer>
  );
}
