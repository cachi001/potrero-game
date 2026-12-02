import { ArrowLeftRight, Gamepad2, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import { TEAMS } from '../game/teams';
import { MatchStats, OnlineRoomState, TeamId, TeamSide } from '../game/types';
import { TeamCrest } from './TeamCrest';
import { TeamPitchMap } from './TeamLobby';

interface GoalBannerProps {
  scorerName: string | null;
  scorerTeam: 'HOME' | 'AWAY' | null;
  homeTeam: TeamId;
  awayTeam: TeamId;
}

export function GoalBanner({ scorerName, scorerTeam, homeTeam, awayTeam }: GoalBannerProps) {
  const team = scorerTeam === 'AWAY' ? TEAMS[awayTeam] : TEAMS[homeTeam];
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-20 flex justify-center px-4">
      <div
        className="comic-card rounded-3xl px-7 py-3 sm:px-9 sm:py-4 text-center animate-bounce"
        style={{ backgroundColor: team.primaryColor, color: '#0B0C0E' }}
      >
        <div className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
          ¡GOOOL!
        </div>
        <div className="font-display text-sm sm:text-base font-bold mt-0.5">
          {scorerName ? `${scorerName} · ${team.name}` : team.name}
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  isOnline: boolean;
  onResume: () => void;
  onControls: () => void;
  onRestart: () => void;
  onBackToMenu: () => void;
  /** Solo online: cambiar de equipo (deshabilitado con motivo cuando no se puede). */
  switchTeam?: { enabled: boolean; reason: string | null; onSwitch: () => void } | null;
  /** Sala online sin IA: muestra los mapas para cambiar de posición en pleno partido. */
  room?: OnlineRoomState | null;
  onTakeSlot?: (side: TeamSide, index: number) => void;
}

/**
 * Menú durante el partido. Contra la IA el partido queda en pausa.
 * En online el partido sigue para todos: solo tu jugador se queda quieto.
 */
export function PauseModal({ isOnline, onResume, onControls, onRestart, onBackToMenu, switchTeam, room, onTakeSlot }: PauseModalProps) {
  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center p-4 ${
        isOnline ? 'bg-black/40' : 'bg-black/75 backdrop-blur-xs'
      }`}
    >
      <div
        className={`comic-card rounded-3xl bg-[#1C1E24] w-full p-6 text-center space-y-5 max-h-[92dvh] overflow-y-auto ${
          room && room.mode !== '1v1' ? 'max-w-3xl' : 'max-w-sm'
        }`}
      >
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-bold text-white">{isOnline ? 'Menú' : 'Partido en Pausa'}</h2>
          {isOnline && (
            <p className="text-xs text-amber-300">
              El partido sigue corriendo. Tu jugador está quieto mientras el menú esté abierto.
            </p>
          )}
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={onResume}
            className="comic-btn w-full min-h-[48px] py-3 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0B0C0E] font-display text-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-[#0B0C0E]" />
            <span>{isOnline ? 'Volver al partido' : 'Continuar'}</span>
          </button>
          <button
            type="button"
            onClick={onControls}
            className="comic-btn w-full min-h-[48px] py-3 px-5 rounded-2xl bg-[#2A2D37] hover:bg-[#353945] text-white font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Controles</span>
          </button>
          {room && room.mode !== '1v1' && onTakeSlot && (
            <div className="space-y-2 text-left">
              <p className="text-xs font-semibold text-zinc-300 text-center">Tocá un lugar libre para cambiar de posición</p>
              <div className="grid gap-2 md:grid-cols-2">
                <TeamPitchMap room={room} side="HOME" onTakeSlot={onTakeSlot} />
                <TeamPitchMap room={room} side="AWAY" onTakeSlot={onTakeSlot} />
              </div>
            </div>
          )}
          {switchTeam && (
            <div className="space-y-1">
              <button
                type="button"
                disabled={!switchTeam.enabled}
                onClick={switchTeam.onSwitch}
                className="comic-btn w-full min-h-[48px] py-3 px-5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-[#0B0C0E] font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>Cambiar de equipo</span>
              </button>
              {switchTeam.reason && <p className="text-xs text-zinc-400">{switchTeam.reason}</p>}
            </div>
          )}
          {!isOnline && (
            <button
              type="button"
              onClick={onRestart}
              className="comic-btn w-full min-h-[48px] py-3 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0B0C0E] font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar Partido</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToMenu}
            className="comic-btn w-full min-h-[48px] py-3 px-5 rounded-2xl bg-[#2A2D37] hover:bg-[#353945] text-white font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Menú Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  homeTeam: TeamId;
  awayTeam: TeamId;
  stats: MatchStats;
  isOnline: boolean;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export function GameOverModal({
  homeTeam,
  awayTeam,
  stats,
  isOnline,
  onPlayAgain,
  onBackToMenu,
}: GameOverModalProps) {
  const home = TEAMS[homeTeam];
  const away = TEAMS[awayTeam];
  const homeWon = stats.homeGoals > stats.awayGoals;
  const isDraw = stats.homeGoals === stats.awayGoals;

  const headline = isDraw
    ? '¡Empate en el Potrero!'
    : homeWon
      ? `¡Victoria de ${home.name}!`
      : `Ganó ${away.name}`;

  const rows = [
    { label: 'Goles', h: stats.homeGoals, a: stats.awayGoals },
    { label: 'Tiros al arco', h: stats.homeShots, a: stats.awayShots },
    { label: 'Regates', h: stats.homeSkills, a: stats.awaySkills },
    { label: 'Pases', h: stats.homePasses, a: stats.awayPasses },
  ];

  return (
    <div className="fixed inset-0 z-30 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="comic-card rounded-3xl bg-[#1C1E24] max-w-lg w-full p-6 sm:p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400 border-2 border-[#0B0C0E] text-[#0B0C0E] mx-auto">
            <Trophy className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white [text-wrap:balance]">
            {headline}
          </h2>
          <p className="text-sm text-zinc-400">Pitazo final del encuentro</p>
        </div>

        <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamCrest teamId={homeTeam} size={36} className="shrink-0" />
            <span className="font-display font-bold text-white truncate">{home.name}</span>
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-amber-400 shrink-0">
            {stats.homeGoals} - {stats.awayGoals}
          </div>
          <div className="flex items-center gap-2.5 min-w-0 justify-end">
            <span className="font-display font-bold text-white truncate text-right">{away.name}</span>
            <TeamCrest teamId={awayTeam} size={36} className="shrink-0" />
          </div>
        </div>

        <div className="divide-y divide-white/10 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="py-2.5 flex items-center justify-between">
              <span className="font-mono font-bold tabular-nums text-amber-400 w-12 text-left">{r.h}</span>
              <span className="text-zinc-300 font-medium">{r.label}</span>
              <span className="font-mono font-bold tabular-nums text-rose-400 w-12 text-right">{r.a}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onPlayAgain}
            className="comic-btn min-h-[48px] py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0B0C0E] font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isOnline ? 'Revancha Online' : 'Jugar de Nuevo'}</span>
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="comic-btn min-h-[48px] py-3.5 px-5 rounded-2xl bg-[#2A2D37] hover:bg-[#353945] text-white font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Menú Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
}
