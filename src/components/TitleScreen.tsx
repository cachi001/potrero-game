import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gamepad2,
  Globe,
  HelpCircle,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PITCH_LIST, PITCHES, PitchId } from '../game/pitches';
import { TEAM_LIST, TEAMS } from '../game/teams';
import {
  Difficulty,
  OnlineRoomState,
  OnlineRoomSummary,
  TeamId,
} from '../game/types';
import { HowToPlayModal } from './HowToPlayModal';
import { TeamCrest } from './TeamCrest';

interface TitleScreenProps {
  playMode: 'AI' | 'ONLINE';
  homeTeam: TeamId;
  awayTeam: TeamId;
  pitchId: PitchId;
  difficulty: Difficulty;
  duration: number;
  muted: boolean;
  nickname: string;
  wsConnected: boolean;
  openRooms: OnlineRoomSummary[];
  onlineRoom: OnlineRoomState | null;
  onlineError: string | null;
  onChangePlayMode: (mode: 'AI' | 'ONLINE') => void;
  onSelectHome: (id: TeamId) => void;
  onSelectAway: (id: TeamId) => void;
  onSelectPitch: (id: PitchId) => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectDuration: (sec: number) => void;
  onToggleMute: () => void;
  onChangeNickname: (name: string) => void;
  onStartOfflineMatch: () => void;
  onRefreshRooms: () => void;
  onCreateOnlineRoom: () => void;
  onJoinOnlineRoom: (code: string) => void;
  onUpdateOnlineConfig: (payload: {
    homeTeam?: TeamId;
    awayTeam?: TeamId;
    pitchId?: PitchId;
    duration?: number;
  }) => void;
  onStartOnlineMatch: () => void;
  onLeaveOnlineRoom: () => void;
}

const HERO_IMG_SRC = '/src/assets/images/cartoon_futsal_hero_1794956468537.jpg';

function PitchMiniPreview({ pitchId }: { pitchId: PitchId }) {
  const p = PITCHES[pitchId];
  return (
    <svg viewBox="0 0 120 72" className="w-full h-20 rounded-xl border-2 border-[#0B0C0E]" aria-hidden="true">
      <rect width="120" height="72" fill={p.apronColor} />
      <rect x="8" y="8" width="104" height="56" rx="4" fill={p.turfA} />
      {[0, 2, 4, 6].map((i) => (
        <rect key={i} x={8 + i * 13} y="8" width="13" height="56" fill={p.turfB} opacity="0.7" />
      ))}
      {p.isUrban && (
        <>
          <rect x="8" y="21" width="15" height="30" fill="#D95D39" opacity="0.85" />
          <rect x="97" y="21" width="15" height="30" fill="#D95D39" opacity="0.85" />
          <circle cx="60" cy="36" r="11" fill="#D95D39" opacity="0.85" />
        </>
      )}
      <rect x="8" y="8" width="104" height="56" rx="4" fill="none" stroke={p.lineColor} strokeWidth="1.5" />
      <line x1="60" y1="8" x2="60" y2="64" stroke={p.lineColor} strokeWidth="1.5" />
      <circle cx="60" cy="36" r="11" fill="none" stroke={p.lineColor} strokeWidth="1.5" />
      <rect x="8" y="21" width="15" height="30" fill="none" stroke={p.lineColor} strokeWidth="1.5" />
      <rect x="97" y="21" width="15" height="30" fill="none" stroke={p.lineColor} strokeWidth="1.5" />
      {p.isNight && (
        <>
          <circle cx="10" cy="10" r="16" fill="#FEF9C3" opacity="0.22" />
          <circle cx="110" cy="10" r="16" fill="#FEF9C3" opacity="0.22" />
        </>
      )}
    </svg>
  );
}

export function TitleScreen({
  playMode,
  homeTeam,
  awayTeam,
  pitchId,
  difficulty,
  duration,
  muted,
  nickname,
  wsConnected,
  openRooms,
  onlineRoom,
  onlineError,
  onChangePlayMode,
  onSelectHome,
  onSelectAway,
  onSelectPitch,
  onSelectDifficulty,
  onSelectDuration,
  onToggleMute,
  onChangeNickname,
  onStartOfflineMatch,
  onRefreshRooms,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onUpdateOnlineConfig,
  onStartOnlineMatch,
  onLeaveOnlineRoom,
}: TitleScreenProps) {
  const [imgError, setImgError] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const cycleTeam = (current: TeamId, dir: 1 | -1, blocked?: TeamId): TeamId => {
    const ids = TEAM_LIST.map((t) => t.id);
    let idx = ids.indexOf(current);
    for (let step = 0; step < ids.length; step++) {
      idx = (idx + dir + ids.length) % ids.length;
      if (ids[idx] !== blocked) return ids[idx];
    }
    return current;
  };

  const handleCopyCode = () => {
    if (!onlineRoom) return;
    navigator.clipboard?.writeText(onlineRoom.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const difficulties: Array<{ id: Difficulty; label: string }> = [
    { id: 'EASY', label: 'Amistoso' },
    { id: 'NORMAL', label: 'Barrial' },
    { id: 'HARD', label: 'Campeones' },
  ];

  const durations = [
    { sec: 90, label: '1:30' },
    { sec: 120, label: '2:00' },
    { sec: 180, label: '3:00' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#121316] text-[#FAF9F6] relative flex flex-col overflow-x-hidden">
      {/* Atmospheric Stadium Key Art Backdrop */}
      {!imgError && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px] overflow-hidden opacity-30">
          <img
            src={HERO_IMG_SRC}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#121316]/30 via-[#121316]/75 to-[#121316]" />
        </div>
      )}

      {/* Top Navigation Bar (3-zone contract) */}
      <header className="relative z-10 w-full border-b border-white/10 bg-[#121316]/85 backdrop-blur-md px-4 sm:px-6 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 sm:gap-8">
          <a href="#top" className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-amber-400 whitespace-nowrap shrink-0">
            Potrero 5
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300">
            <button
              type="button"
              onClick={() => onChangePlayMode('AI')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playMode === 'AI' ? 'text-amber-400 font-semibold' : ''
              }`}
            >
              Partido Rápido
            </button>
            <button
              type="button"
              onClick={() => onChangePlayMode('ONLINE')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playMode === 'ONLINE' ? 'text-amber-400 font-semibold' : ''
              }`}
            >
              Salas Online
            </button>
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cómo Jugar
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              aria-label="Cómo jugar"
              className="comic-btn md:hidden min-h-[40px] px-3 rounded-xl bg-[#1C1E24] text-zinc-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <span>Guía</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="comic-btn min-h-[40px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1E24] text-zinc-100 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              <span>{muted ? 'Silencio' : 'Sonido'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Lobby Content */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 flex flex-col gap-5">
        {/* Game Mode Header & Segmented Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight [text-wrap:balance]">
              Fútbol 5 Caricatura
            </h1>
            <p className="text-sm text-zinc-300 mt-1">
              Elegí tu club, seleccioná la cancha y salí a gambetear contra la IA o contra amigos online.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#1C1E24] p-1.5 rounded-2xl border-2 border-[#0B0C0E] self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => onChangePlayMode('AI')}
              className={`min-h-[42px] px-4 py-2 rounded-xl font-display text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                playMode === 'AI'
                  ? 'bg-amber-400 text-[#0B0C0E]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Contra la IA</span>
            </button>
            <button
              type="button"
              onClick={() => onChangePlayMode('ONLINE')}
              className={`min-h-[42px] px-4 py-2 rounded-xl font-display text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                playMode === 'ONLINE'
                  ? 'bg-emerald-400 text-[#0B0C0E]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Online 1 vs 1</span>
            </button>
          </div>
        </div>

        {/* MODE 1: OFFLINE VS AI */}
        {playMode === 'AI' && (
          <div className="flex flex-col gap-5">
            {/* Pro VS Matchup Banner */}
            <section className="comic-card rounded-3xl bg-[#1C1E24] p-5 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-11 gap-5 items-center">
                {/* Home Club */}
                <div className="md:col-span-4 rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-4 flex flex-col items-center text-center gap-3">
                  <span className="text-xs font-semibold text-amber-400">Tu Equipo (Local)</span>
                  <div className="flex items-center justify-between w-full gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectHome(cycleTeam(homeTeam, -1))}
                      aria-label="Equipo local anterior"
                      className="comic-btn w-11 h-11 rounded-xl bg-[#252830] text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="flex flex-col items-center gap-2 min-w-0">
                      <TeamCrest teamId={homeTeam} size={64} />
                      <div className="font-display text-xl font-bold text-white truncate max-w-[160px]">
                        {TEAMS[homeTeam].name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectHome(cycleTeam(homeTeam, 1))}
                      aria-label="Siguiente equipo local"
                      className="comic-btn w-11 h-11 rounded-xl bg-[#252830] text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    {TEAM_LIST.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectHome(t.id)}
                        aria-label={`Elegir ${t.name}`}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                          homeTeam === t.id
                            ? 'border-white scale-115'
                            : 'border-[#0B0C0E] opacity-65 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: t.primaryColor }}
                      />
                    ))}
                  </div>
                </div>

                {/* Center VS & Match Settings */}
                <div className="md:col-span-3 flex flex-col items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-amber-400 border-3 border-[#0B0C0E] shadow-[0_4px_0_#0B0C0E] flex items-center justify-center font-display text-2xl font-bold text-[#0B0C0E]">
                    VS
                  </div>

                  <div className="w-full space-y-2.5">
                    <div>
                      <span className="block text-xs font-semibold text-zinc-400 text-center mb-1.5">
                        Dificultad
                      </span>
                      <div className="flex gap-1 bg-[#15171C] p-1 rounded-xl border border-[#0B0C0E]">
                        {difficulties.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => onSelectDifficulty(d.id)}
                            className={`flex-1 min-h-[36px] px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                              difficulty === d.id
                                ? 'bg-emerald-500 text-[#0B0C0E]'
                                : 'text-zinc-300 hover:text-white'
                            }`}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-zinc-400 text-center mb-1.5">
                        Duración
                      </span>
                      <div className="flex gap-1 bg-[#15171C] p-1 rounded-xl border border-[#0B0C0E]">
                        {durations.map((dur) => (
                          <button
                            key={dur.sec}
                            type="button"
                            onClick={() => onSelectDuration(dur.sec)}
                            className={`flex-1 min-h-[36px] px-2 rounded-lg font-mono text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                              duration === dur.sec
                                ? 'bg-amber-400 text-[#0B0C0E]'
                                : 'text-zinc-300 hover:text-white'
                            }`}
                          >
                            {dur.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Away Club */}
                <div className="md:col-span-4 rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-4 flex flex-col items-center text-center gap-3">
                  <span className="text-xs font-semibold text-rose-400">Rival (Visitante)</span>
                  <div className="flex items-center justify-between w-full gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectAway(cycleTeam(awayTeam, -1, homeTeam))}
                      aria-label="Equipo visitante anterior"
                      className="comic-btn w-11 h-11 rounded-xl bg-[#252830] text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="flex flex-col items-center gap-2 min-w-0">
                      <TeamCrest teamId={awayTeam} size={64} />
                      <div className="font-display text-xl font-bold text-white truncate max-w-[160px]">
                        {TEAMS[awayTeam].name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectAway(cycleTeam(awayTeam, 1, homeTeam))}
                      aria-label="Siguiente equipo visitante"
                      className="comic-btn w-11 h-11 rounded-xl bg-[#252830] text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    {TEAM_LIST.map((t) => {
                      const disabled = t.id === homeTeam;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => onSelectAway(t.id)}
                          aria-label={`Elegir rival ${t.name}`}
                          className={`w-7 h-7 rounded-full border-2 transition-transform ${
                            disabled
                              ? 'opacity-20 border-zinc-700 cursor-not-allowed'
                              : awayTeam === t.id
                                ? 'border-white scale-115 cursor-pointer'
                                : 'border-[#0B0C0E] opacity-65 hover:opacity-100 cursor-pointer'
                          }`}
                          style={{ backgroundColor: t.primaryColor }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Stadium / Pitch Selector */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">Elegí la Cancha</h2>
                <span className="text-xs text-zinc-400">{PITCHES[pitchId].name}</span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {PITCH_LIST.map((p) => {
                  const selected = pitchId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPitch(p.id)}
                      className={`comic-btn rounded-2xl p-3 text-left flex flex-col gap-2.5 cursor-pointer ${
                        selected
                          ? 'bg-[#262932] ring-2 ring-amber-400'
                          : 'bg-[#1C1E24] hover:bg-[#23262E]'
                      }`}
                    >
                      <PitchMiniPreview pitchId={p.id} />
                      <div>
                        <div className={`font-display text-sm font-bold ${selected ? 'text-amber-400' : 'text-white'}`}>
                          {p.name}
                        </div>
                        <div className="text-xs text-zinc-400 truncate">{p.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Play CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
              <button
                type="button"
                onClick={() => setShowHelp(true)}
                className="comic-btn w-full sm:w-auto min-h-[48px] px-5 py-3 rounded-2xl bg-[#1C1E24] hover:bg-[#262932] text-zinc-200 font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <HelpCircle className="w-5 h-5 text-amber-400" />
                <span>Controles y Regates</span>
              </button>

              <button
                type="button"
                onClick={onStartOfflineMatch}
                className="comic-btn w-full sm:w-auto sm:min-w-[280px] min-h-[54px] py-3.5 px-8 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0B0C0E] font-display text-xl font-bold flex items-center justify-center gap-3 cursor-pointer"
              >
                <Play className="w-6 h-6 fill-[#0B0C0E]" />
                <span>¡A la Cancha!</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE 2: ONLINE 1V1 LOBBY */}
        {playMode === 'ONLINE' && (
          <div className="space-y-5">
            {/* Nickname & Connection Bar */}
            <div className="comic-card rounded-2xl bg-[#1C1E24] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 max-w-sm">
                <label htmlFor="nickname-input" className="font-display text-sm font-bold text-zinc-200 whitespace-nowrap">
                  Tu Apodo:
                </label>
                <input
                  id="nickname-input"
                  type="text"
                  maxLength={16}
                  value={nickname}
                  onChange={(e) => onChangeNickname(e.target.value)}
                  placeholder="Ej: Crack10"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#121316] border-2 border-[#0B0C0E] text-white text-sm font-semibold focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${wsConnected ? 'bg-emerald-400' : 'bg-rose-400'}`}
                />
                <span>{wsConnected ? 'Servidor conectado' : 'Conectando al servidor...'}</span>
              </div>
            </div>

            {onlineError && (
              <div className="rounded-2xl bg-rose-500/15 border-2 border-rose-500 px-4 py-3 text-sm font-semibold text-rose-200">
                {onlineError}
              </div>
            )}

            {!onlineRoom ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Create Room */}
                <section className="lg:col-span-6 comic-card rounded-3xl bg-[#1C1E24] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-amber-400">Crear Sala Nueva</h2>
                    <span className="text-xs text-zinc-400">Jugás como Local</span>
                  </div>

                  {/* Pick Home Club */}
                  <div>
                    <span className="block text-xs font-semibold text-zinc-300 mb-2">Tu Club</span>
                    <div className="grid grid-cols-2 gap-2">
                      {TEAM_LIST.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectHome(t.id)}
                          className={`comic-btn min-h-[48px] p-2.5 rounded-xl flex items-center gap-2 text-left cursor-pointer ${
                            homeTeam === t.id
                              ? 'bg-amber-400 text-[#0B0C0E]'
                              : 'bg-[#15171C] text-white'
                          }`}
                        >
                          <TeamCrest teamId={t.id} size={28} />
                          <span className="font-display text-xs sm:text-sm font-bold truncate">{t.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pick Cancha */}
                  <div>
                    <span className="block text-xs font-semibold text-zinc-300 mb-2">Cancha</span>
                    <div className="grid grid-cols-2 gap-2">
                      {PITCH_LIST.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onSelectPitch(p.id)}
                          className={`comic-btn min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-bold cursor-pointer ${
                            pitchId === p.id
                              ? 'bg-emerald-400 text-[#0B0C0E]'
                              : 'bg-[#15171C] text-zinc-200'
                          }`}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!wsConnected}
                    onClick={onCreateOnlineRoom}
                    className="comic-btn w-full min-h-[48px] py-3 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#0B0C0E] font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Crear Sala Online</span>
                  </button>
                </section>

                {/* Join Room by Code or Public List */}
                <section className="lg:col-span-6 comic-card rounded-3xl bg-[#1C1E24] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-xl font-bold text-white">Unirse a un Rival</h2>
                      <button
                        type="button"
                        onClick={onRefreshRooms}
                        aria-label="Actualizar salas"
                        className="comic-btn min-h-[38px] px-3 rounded-xl bg-[#262932] text-zinc-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Actualizar</span>
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (joinCode.trim().length >= 3) onJoinOnlineRoom(joinCode.trim());
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        maxLength={6}
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="Código de sala (Ej: K9P2)"
                        className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#121316] border-2 border-[#0B0C0E] font-mono text-sm font-bold uppercase text-white placeholder:normal-case placeholder:font-sans placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="submit"
                        disabled={!wsConnected || joinCode.trim().length < 3}
                        className="comic-btn min-h-[46px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-[#0B0C0E] font-display text-sm font-bold cursor-pointer"
                      >
                        Unirse
                      </button>
                    </form>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-zinc-400">Salas abiertas esperando rival</div>
                      {openRooms.length === 0 ? (
                        <div className="rounded-2xl bg-[#15171C] border border-white/10 p-6 text-center text-sm text-zinc-400">
                          No hay salas abiertas en este momento. Creá una y compartí el código o abrí otra pestaña para probar.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {openRooms.map((room) => (
                            <div
                              key={room.code}
                              className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <TeamCrest teamId={room.homeTeam} size={34} />
                                <div className="min-w-0">
                                  <div className="font-display font-bold text-sm text-white truncate">
                                    {room.hostName} · <span className="font-mono text-amber-400">{room.code}</span>
                                  </div>
                                  <div className="text-xs text-zinc-400 truncate">
                                    {PITCHES[room.pitchId]?.name || 'Potrero'} · {Math.round(room.duration / 60 * 10) / 10} min
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onJoinOnlineRoom(room.code)}
                                className="comic-btn min-h-[40px] px-4 rounded-xl bg-emerald-500 text-[#0B0C0E] font-display text-xs font-bold whitespace-nowrap cursor-pointer"
                              >
                                Entrar
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            ) : (
              /* INSIDE ONLINE WAITING ROOM */
              <section className="comic-card rounded-3xl bg-[#1C1E24] p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <div className="text-xs font-semibold text-zinc-400">Sala Online · Compartí este código</div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="font-mono text-3xl sm:text-4xl font-bold tracking-widest text-amber-400">
                        {onlineRoom.code}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="comic-btn min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#262932] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        <span>{copied ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onLeaveOnlineRoom}
                    className="comic-btn min-h-[42px] px-4 py-2 rounded-xl bg-zinc-700 hover:bg-zinc-600 text-white font-display text-sm font-bold self-start sm:self-auto cursor-pointer"
                  >
                    Salir de la Sala
                  </button>
                </div>

                {/* Live 1v1 Teams */}
                <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
                  <div className="md:col-span-5 rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-4 flex flex-col items-center gap-3">
                    <span className="text-xs font-bold text-amber-400">
                      Local · {onlineRoom.hostName} {onlineRoom.mySide === 'HOME' ? '(Vos)' : ''}
                    </span>
                    <TeamCrest teamId={onlineRoom.homeTeam} size={58} />
                    <div className="font-display text-lg font-bold text-white">
                      {TEAMS[onlineRoom.homeTeam].name}
                    </div>
                    {onlineRoom.mySide === 'HOME' && (
                      <div className="flex items-center gap-2">
                        {TEAM_LIST.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => onUpdateOnlineConfig({ homeTeam: t.id })}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              onlineRoom.homeTeam === t.id ? 'border-white scale-110' : 'border-[#0B0C0E] opacity-60'
                            }`}
                            style={{ backgroundColor: t.primaryColor }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-1 flex justify-center">
                    <div className="w-12 h-12 rounded-xl bg-amber-400 border-2 border-[#0B0C0E] flex items-center justify-center font-display text-lg font-bold text-[#0B0C0E]">
                      VS
                    </div>
                  </div>

                  <div className="md:col-span-5 rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-4 flex flex-col items-center justify-center gap-3 min-h-[175px]">
                    {onlineRoom.guestName ? (
                      <>
                        <span className="text-xs font-bold text-emerald-400">
                          Visitante · {onlineRoom.guestName} {onlineRoom.mySide === 'AWAY' ? '(Vos)' : ''}
                        </span>
                        <TeamCrest teamId={onlineRoom.awayTeam} size={58} />
                        <div className="font-display text-lg font-bold text-white">
                          {TEAMS[onlineRoom.awayTeam].name}
                        </div>
                        {onlineRoom.mySide === 'AWAY' && (
                          <div className="flex items-center gap-2">
                            {TEAM_LIST.map((t) => {
                              const disabled = t.id === onlineRoom.homeTeam;
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => onUpdateOnlineConfig({ awayTeam: t.id })}
                                  className={`w-7 h-7 rounded-full border-2 ${
                                    disabled
                                      ? 'opacity-20 cursor-not-allowed'
                                      : onlineRoom.awayTeam === t.id
                                        ? 'border-white scale-110 cursor-pointer'
                                        : 'border-[#0B0C0E] opacity-60 cursor-pointer'
                                  }`}
                                  style={{ backgroundColor: t.primaryColor }}
                                />
                              );
                            })}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-zinc-400 text-center">
                        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
                        <span className="font-display text-base font-bold text-white">
                          Esperando rival...
                        </span>
                        <span className="text-xs">Pasale el código {onlineRoom.code} a tu amigo</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cancha info & Start Button */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-3 text-sm text-zinc-300">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>
                      Cancha: <strong className="text-white">{PITCHES[onlineRoom.pitchId]?.name}</strong>
                    </span>
                  </div>

                  {onlineRoom.mySide === 'HOME' ? (
                    <button
                      type="button"
                      disabled={!onlineRoom.guestName}
                      onClick={onStartOnlineMatch}
                      className="comic-btn w-full sm:w-auto min-h-[52px] px-8 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-[#0B0C0E] font-display text-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-5 h-5 fill-[#0B0C0E]" />
                      <span>{onlineRoom.guestName ? '¡Empezar Partido!' : 'Esperando al Rival'}</span>
                    </button>
                  ) : (
                    <div className="text-sm font-semibold text-emerald-400">
                      Listo para jugar · Esperando que {onlineRoom.hostName} inicie el partido...
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {showHelp && <HowToPlayModal onClose={() => setShowHelp(false)} />}
    </div>
  );
}
