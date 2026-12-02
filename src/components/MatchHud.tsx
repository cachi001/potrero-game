import { Gamepad2, Menu, Play, Volume2, VolumeX } from 'lucide-react';
import { TEAMS } from '../game/teams';
import { TeamId } from '../game/types';
import { TeamCrest } from './TeamCrest';

interface MatchHudProps {
  homeTeam: TeamId;
  awayTeam: TeamId;
  homeGoals: number;
  awayGoals: number;
  timeRemaining: number;
  menuOpen: boolean;
  muted: boolean;
  isOnline: boolean;
  controlledSide: 'HOME' | 'AWAY';
  touchControlsEnabled: boolean;
  onToggleTouchControls: () => void;
  onToggleMenu: () => void;
  onToggleMute: () => void;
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
  menuOpen,
  muted,
  isOnline,
  controlledSide,
  touchControlsEnabled,
  onToggleTouchControls,
  onToggleMenu,
  onToggleMute,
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

          <button
            type="button"
            onClick={onToggleMenu}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            title="Menú (Escape)"
            className="comic-btn min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-[#0B0C0E] font-display text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
          >
            {menuOpen ? <Play className="w-4 h-4 fill-[#0B0C0E]" /> : <Menu className="w-4 h-4" />}
            <span className="hidden sm:inline">{menuOpen ? 'Seguir' : 'Menú'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
