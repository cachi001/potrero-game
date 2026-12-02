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
  GameMode,
  OnlineRoomState,
  OnlineRoomSummary,
  TeamId,
  TeamSide,
} from '../game/types';
import { HowToPlayModal } from './HowToPlayModal';
import { TeamCrest } from './TeamCrest';
import { MODE_LABELS, TeamLobby } from './TeamLobby';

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
    mode?: GameMode;
    homeTeam?: TeamId;
    awayTeam?: TeamId;
    pitchId?: PitchId;
    duration?: number;
  }) => void;
  onTakeSlot: (side: TeamSide, index: number) => void;
  aiMode: GameMode;
  onSelectAiMode: (mode: GameMode) => void;
  onlineMode: GameMode;
  onSelectOnlineMode: (mode: GameMode) => void;
  onStartOnlineMatch: () => void;
  onLeaveOnlineRoom: () => void;
  onOpenControls: () => void;
}

/** Las tres formas de jugar, como tarjetas grandes en el inicio. */
const MODE_CARDS = [
  { id: 'AI', title: 'Partido rápido', text: 'Vos contra la IA. 3 vs 3 o 5 vs 5.', Icon: Gamepad2, badge: 'bg-amber-400', ring: 'outline-amber-400' },
  { id: 'CREATE', title: 'Crear sala', text: 'Pasale el código a tus amigos. 1 vs 1, 3 vs 3 o 5 vs 5.', Icon: Plus, badge: 'bg-emerald-400', ring: 'outline-emerald-400' },
  { id: 'JOIN', title: 'Unirse', text: 'Entrá con un código o a una sala abierta.', Icon: Users, badge: 'bg-sky-400', ring: 'outline-sky-400' },
] as const;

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
  onOpenControls,
  onTakeSlot,
  aiMode,
  onSelectAiMode,
  onlineMode,
  onSelectOnlineMode,
}: TitleScreenProps) {
  const [imgError, setImgError] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  /** Dentro de online: crear una sala o unirse a una. */
  const [onlineTab, setOnlineTab] = useState<'CREATE' | 'JOIN'>('CREATE');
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
            <button
              type="button"
              onClick={onOpenControls}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Controles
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
        {/* Título */}
        <div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight [text-wrap:balance]">
            Fútbol 5 Caricatura
          </h1>
          <p className="text-sm text-zinc-300 mt-1">
            Elegí cómo jugar: contra la IA, armando una sala con amigos o entrando a una.
          </p>
        </div>

        {/* Los tres modos */}
        {!onlineRoom && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4" role="tablist" aria-label="Modo de juego">
            {MODE_CARDS.map((m) => {
              const selected = m.id === 'AI' ? playMode === 'AI' : playMode === 'ONLINE' && onlineTab === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    if (m.id === 'AI') onChangePlayMode('AI');
                    else {
                      setOnlineTab(m.id);
                      onChangePlayMode('ONLINE');
                    }
                  }}
                  className={`comic-btn text-left rounded-3xl p-4 sm:p-5 flex sm:flex-col items-center sm:items-start gap-3 cursor-pointer transition-colors ${
                    selected ? `bg-[#262932] outline outline-4 outline-offset-2 ${m.ring}` : 'bg-[#1C1E24] hover:bg-[#23262E]'
                  }`}
                >
                  <span
                    className={`w-12 h-12 shrink-0 rounded-2xl border-[3px] border-[#0B0C0E] grid place-items-center text-[#0B0C0E] ${m.badge}`}
                  >
                    <m.Icon className="w-6 h-6" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-xl sm:text-2xl font-bold text-white">{m.title}</span>
                    <span className="block text-xs sm:text-sm text-zinc-400 mt-0.5">{m.text}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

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

                    <div>
                      <span className="block text-xs font-semibold text-zinc-400 text-center mb-1.5">
                        Jugadores por equipo
                      </span>
                      <div className="flex gap-1 bg-[#15171C] p-1 rounded-xl border border-[#0B0C0E]">
                        {(['3v3', '5v5'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onSelectAiMode(m)}
                            className={`flex-1 min-h-[36px] px-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                              aiMode === m ? 'bg-emerald-500 text-[#0B0C0E]' : 'text-zinc-300 hover:text-white'
                            }`}
                          >
                            {MODE_LABELS[m]}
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
                onClick={onOpenControls}
                className="comic-btn w-full sm:w-auto min-h-[48px] px-5 py-3 rounded-2xl bg-[#1C1E24] hover:bg-[#262932] text-zinc-200 font-display text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <HelpCircle className="w-5 h-5 text-amber-400" />
                <span>Controles</span>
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
              <div className="grid grid-cols-1 gap-5">
                {/* Create Room */}
                {onlineTab === 'CREATE' && (
                <section className="comic-card rounded-3xl bg-[#1C1E24] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-amber-400">Crear Sala Nueva</h2>
                    <span className="text-xs text-zinc-400">Después cada uno elige equipo y posición</span>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-zinc-300 mb-2">Modo</span>
                    <div className="flex gap-1 bg-[#15171C] p-1 rounded-xl border border-[#0B0C0E]">
                      {(Object.keys(MODE_LABELS) as GameMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onSelectOnlineMode(m)}
                          className={`flex-1 min-h-[40px] px-2 rounded-lg text-sm font-bold whitespace-nowrap cursor-pointer ${
                            onlineMode === m ? 'bg-emerald-500 text-[#0B0C0E]' : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          {MODE_LABELS[m]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pick Home Club */}
                  <div>
                    <span className="block text-xs font-semibold text-zinc-300 mb-2">Escudo del local</span>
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

                )}
                {/* Join Room by Code or Public List */}
                {onlineTab === 'JOIN' && (
                <section className="comic-card rounded-3xl bg-[#1C1E24] p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-xl font-bold text-white">Unirse a una sala</h2>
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
                      <div className="text-xs font-semibold text-zinc-400">Salas abiertas (con lugar)</div>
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
                                    {MODE_LABELS[room.mode]} · {room.playerCount}/{room.capacity} personas · {PITCHES[room.pitchId]?.name || 'Potrero'}{room.status === 'PLAYING' ? ' · en juego' : ''}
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
                )}
              </div>
            ) : (
              <TeamLobby
                room={onlineRoom}
                onTakeSlot={onTakeSlot}
                onUpdateConfig={onUpdateOnlineConfig}
                onStart={onStartOnlineMatch}
                onLeave={onLeaveOnlineRoom}
              />
            )}
          </div>
        )}
      </main>

      {showHelp && <HowToPlayModal onClose={() => setShowHelp(false)} />}
    </div>
  );
}
