import { Check, Copy, Crown, LogOut, Play, Users } from 'lucide-react';
import { useState } from 'react';
import { formationFor, humansPerTeam, slotRoles, PITCH_H, PITCH_W } from '../game/engine';
import { PITCH_LIST, PITCHES, type PitchId } from '../game/pitches';
import { TEAM_LIST, TEAMS } from '../game/teams';
import type { GameMode, OnlineRoomState, TeamId, TeamSide } from '../game/types';
import { TeamCrest } from './TeamCrest';

export const MODE_LABELS: Record<GameMode, string> = {
  '1v1': '1 vs 1',
  '3v3': '3 vs 3',
  '5v5': '5 vs 5',
};

const ROLE_LABELS = { ARQ: 'Arquero', DEF: 'Defensor', ALA: 'Ala', DEL: 'Delantero' } as const;

interface TeamLobbyProps {
  room: OnlineRoomState;
  onTakeSlot: (side: TeamSide, index: number) => void;
  onUpdateConfig: (payload: {
    mode?: GameMode;
    homeTeam?: TeamId;
    awayTeam?: TeamId;
    pitchId?: PitchId;
    duration?: number;
  }) => void;
  onStart: () => void;
  onLeave: () => void;
}

/** Mapa de la cancha de un equipo, con un lugar tocable por posición. */
export function TeamPitchMap({
  room,
  side,
  onTakeSlot,
}: {
  room: OnlineRoomState;
  side: TeamSide;
  onTakeSlot: (side: TeamSide, index: number) => void;
}) {
  const teamId = side === 'HOME' ? room.homeTeam : room.awayTeam;
  const team = TEAMS[teamId];
  const pitch = PITCHES[room.pitchId] ?? PITCHES.potrero;
  const positions = formationFor(room.mode, side);
  const roles = slotRoles(room.mode);
  const slots = room.slots[side];
  const people = slots.filter(Boolean).length;
  const full = people >= humansPerTeam(room.mode);
  const mineHere = slots.some((s) => s?.id === room.youId);

  return (
    <div className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <TeamCrest teamId={teamId} size={30} />
          <div className="min-w-0">
            <div className="font-display font-bold text-white truncate">{team.name}</div>
            <div className={`text-[11px] font-semibold ${side === 'HOME' ? 'text-amber-400' : 'text-rose-400'}`}>
              {side === 'HOME' ? 'Local' : 'Visitante'} · {people}/{humansPerTeam(room.mode)} personas
            </div>
          </div>
        </div>
        {full && !mineHere && <span className="text-[11px] font-bold text-zinc-400">Completo</span>}
      </div>

      <div
        className="relative w-full rounded-xl border-2 border-[#0B0C0E] overflow-hidden"
        style={{ aspectRatio: `${PITCH_W} / ${PITCH_H}`, background: pitch.turfA }}
      >
        {/* Líneas de la cancha */}
        <div className="absolute inset-[6%] border-2 rounded-md" style={{ borderColor: pitch.lineColor, opacity: 0.7 }} />
        <div className="absolute top-[6%] bottom-[6%] left-1/2 border-l-2" style={{ borderColor: pitch.lineColor, opacity: 0.7 }} />
        <div
          className="absolute left-1/2 top-1/2 w-[14%] aspect-square rounded-full border-2 -translate-x-1/2 -translate-y-1/2"
          style={{ borderColor: pitch.lineColor, opacity: 0.7 }}
        />
        {/* Mitad del otro equipo atenuada */}
        <div
          className={`absolute top-0 bottom-0 w-1/2 bg-black/35 ${side === 'HOME' ? 'right-0' : 'left-0'}`}
          aria-hidden="true"
        />

        {positions.map((pos, index) => {
          const occupant = slots[index];
          const isMe = occupant?.id === room.youId;
          const taken = occupant !== null && !isMe;
          const blocked = !occupant && full && !mineHere;
          // Sin IA (3v3/5v5) se puede cambiar de posición con el partido en curso.
          const locked = room.mode === '1v1' ? room.status !== 'WAITING' : room.status === 'GAME_OVER';
          const disabled = locked || taken || blocked || isMe;
          const isKeeper = roles[index] === 'ARQ';
          const who = isMe ? 'Vos' : occupant ? occupant.name : 'Libre';
          const label = isKeeper ? `Arquero · ${who}` : isMe ? 'Vos' : occupant ? occupant.name : room.mode === '1v1' ? 'IA' : 'Libre';
          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => onTakeSlot(side, index)}
              title={`${ROLE_LABELS[roles[index]]}${occupant ? ` · ${occupant.name}` : room.mode === '1v1' ? ' · libre (juega la IA)' : ' · libre'}`}
              aria-label={`${ROLE_LABELS[roles[index]]} de ${team.name}: ${occupant ? occupant.name : 'libre'}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 ${
                disabled ? 'cursor-default' : 'cursor-pointer group'
              }`}
              style={{ left: `${(pos.x / PITCH_W) * 100}%`, top: `${(pos.y / PITCH_H) * 100}%` }}
            >
              <span
                className={`${isKeeper ? 'w-11 h-11 sm:w-12 sm:h-12 rounded-xl text-lg' : 'w-9 h-9 sm:w-10 sm:h-10 rounded-full text-[10px]'} border-[3px] grid place-items-center font-display font-bold transition-transform ${
                  isMe
                    ? 'border-white ring-4 ring-amber-400 scale-110'
                    : occupant
                      ? 'border-[#0B0C0E]'
                      : blocked
                        ? 'border-[#0B0C0E] opacity-40'
                        : 'border-dashed border-white/80 group-hover:scale-110'
                }`}
                style={{
                  background: occupant ? team.primaryColor : 'rgba(18,19,22,0.65)',
                  color: occupant ? '#0B0C0E' : '#FFFFFF',
                }}
              >
                {isKeeper ? <span aria-hidden="true">🧤</span> : roles[index]}
              </span>
              <span
                className={`${isKeeper ? 'max-w-[110px]' : 'max-w-[72px]'} truncate px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                  isMe ? 'bg-amber-400 text-[#0B0C0E]' : occupant ? 'bg-[#0B0C0E] text-white' : 'bg-black/50 text-zinc-300'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Sala online: dos mapas de cancha para elegir equipo y posición, y la configuración del anfitrión. */
export function TeamLobby({ room, onTakeSlot, onUpdateConfig, onStart, onLeave }: TeamLobbyProps) {
  const [copied, setCopied] = useState(false);
  const isHost = room.hostId === room.youId;
  const host = room.members.find((m) => m.id === room.hostId);
  const homePeople = room.slots.HOME.filter(Boolean).length;
  const awayPeople = room.slots.AWAY.filter(Boolean).length;
  const canStart = room.mode === '1v1' ? homePeople > 0 && awayPeople > 0 : homePeople + awayPeople > 0;

  const copy = () => {
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="comic-card rounded-3xl bg-[#1C1E24] p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="text-xs font-semibold text-zinc-400">Sala {MODE_LABELS[room.mode]} · compartí este código</div>
          <div className="flex items-center gap-3 mt-1">
            <span className="font-mono text-3xl sm:text-4xl font-bold tracking-widest text-amber-400">{room.code}</span>
            <button
              type="button"
              onClick={copy}
              className="comic-btn min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#262932] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onLeave}
          className="comic-btn min-h-[42px] px-4 py-2 rounded-xl bg-zinc-700 hover:bg-zinc-600 text-white font-display text-sm font-bold flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Salir de la sala
        </button>
      </div>

      {/* Configuración (solo el anfitrión la cambia) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <span className="block text-xs font-semibold text-zinc-400 mb-1.5">Modo</span>
          <div className="flex gap-1 bg-[#15171C] p-1 rounded-xl border border-[#0B0C0E]">
            {(Object.keys(MODE_LABELS) as GameMode[]).map((m) => (
              <button
                key={m}
                type="button"
                disabled={!isHost}
                onClick={() => onUpdateConfig({ mode: m })}
                className={`flex-1 min-h-[36px] px-2 rounded-lg text-xs font-bold whitespace-nowrap ${
                  room.mode === m ? 'bg-emerald-500 text-[#0B0C0E]' : 'text-zinc-300 enabled:hover:text-white'
                } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="block text-xs font-semibold text-zinc-400 mb-1.5">Cancha</span>
          <select
            disabled={!isHost}
            value={room.pitchId}
            onChange={(e) => onUpdateConfig({ pitchId: e.target.value as PitchId })}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#15171C] border border-[#0B0C0E] text-sm font-semibold text-white disabled:opacity-80"
          >
            {PITCH_LIST.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="block text-xs font-semibold text-zinc-400 mb-1.5">Duración</span>
          <div className="flex gap-1 bg-[#15171C] p-1 rounded-xl border border-[#0B0C0E]">
            {[90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={!isHost}
                onClick={() => onUpdateConfig({ duration: sec })}
                className={`flex-1 min-h-[36px] px-2 rounded-lg font-mono text-xs font-bold ${
                  room.duration === sec ? 'bg-amber-400 text-[#0B0C0E]' : 'text-zinc-300'
                } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
              >
                {`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dos mapas: uno por equipo */}
      <div className="grid gap-4 md:grid-cols-2">
        {(['HOME', 'AWAY'] as const).map((side) => (
          <div key={side} className="space-y-2">
            <TeamPitchMap room={room} side={side} onTakeSlot={onTakeSlot} />
            {isHost && room.status === 'WAITING' && (
              <div className="flex items-center gap-2 justify-center" aria-label={`Escudo del equipo ${side === 'HOME' ? 'local' : 'visitante'}`}>
                {TEAM_LIST.map((t) => {
                  const current = side === 'HOME' ? room.homeTeam : room.awayTeam;
                  const other = side === 'HOME' ? room.awayTeam : room.homeTeam;
                  const disabled = t.id === other;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => onUpdateConfig(side === 'HOME' ? { homeTeam: t.id } : { awayTeam: t.id })}
                      aria-label={`Elegir ${t.name}`}
                      className={`w-7 h-7 rounded-full border-2 ${
                        disabled
                          ? 'opacity-20 cursor-not-allowed border-zinc-700'
                          : current === t.id
                            ? 'border-white scale-110 cursor-pointer'
                            : 'border-[#0B0C0E] opacity-60 hover:opacity-100 cursor-pointer'
                      }`}
                      style={{ backgroundColor: t.primaryColor }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-zinc-400 space-y-1">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            <span>
              Tocá un lugar libre para jugar ahí (🧤 es el arquero: se estira con la barrida y ataja con las manos en su área). En 3 vs 3 y 5 vs 5 solo juegan personas: entrás a la cancha, practicás con la pelota y el reloj arranca cuando están todos. En 1 vs 1 los compañeros los maneja la IA.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400" />
            <span>Anfitrión: {host?.name ?? '—'}</span>
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            disabled={!canStart}
            onClick={onStart}
            className="comic-btn w-full sm:w-auto min-h-[52px] px-8 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-[#0B0C0E] font-display text-lg font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-[#0B0C0E]" />
            <span>{canStart ? '¡Empezar partido!' : 'Falta un rival'}</span>
          </button>
        ) : (
          <div className="text-sm font-semibold text-emerald-400">Esperando que {host?.name ?? 'el anfitrión'} empiece el partido…</div>
        )}
      </div>
    </section>
  );
}
