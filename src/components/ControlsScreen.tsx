import { ArrowLeft, Gamepad2, Keyboard, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ACTION_INFO, GROUP_LABELS, isActionId, type ActionGroup } from '../game/actions';
import {
  activePreset,
  bindableGroup,
  bindableIds,
  bindingLabel,
  hasOverrides,
  MOVE_LABELS,
  presetsFor,
  rebind,
  resetBindings,
  resolveBindings,
  selectPreset,
  type BindableId,
  type ControlProfile,
  type DeviceKind,
} from '../game/bindings';
import type { InputManager } from '../game/inputManager';

interface ControlsScreenProps {
  manager: InputManager;
  profile: ControlProfile;
  onChange: (profile: ControlProfile) => void;
  onClose: () => void;
}

function bindableName(id: BindableId): { title: string; hint: string | null } {
  if (isActionId(id)) {
    const info = ACTION_INFO[id];
    return { title: info.name, hint: info.hint };
  }
  return { title: MOVE_LABELS[id], hint: null };
}

const GROUP_ORDER: ActionGroup[] = ['general', 'attack', 'defense'];

/** Pantalla de controles: se abre desde el menú principal y desde el menú de pausa. */
export function ControlsScreen({ manager, profile, onChange, onClose }: ControlsScreenProps) {
  const [kind, setKind] = useState<DeviceKind>('keyboard');
  const [capturing, setCapturing] = useState<BindableId | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [padConnected, setPadConnected] = useState(() => manager.hasGamepad());

  const preset = activePreset(profile, kind);
  const bindings = resolveBindings(profile, kind);

  // El joystick no avisa sus botones con eventos: mientras esta pantalla está abierta se lo lee
  // en cada cuadro (sirve para reasignar y para saber si hay uno conectado).
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      manager.poll();
      setPadConnected(manager.hasGamepad());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [manager]);

  // Escape cierra la pantalla (si no se está esperando una tecla nueva).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && !manager.isCapturing()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [manager, onClose]);

  useEffect(() => () => manager.cancelCapture(), [manager]);

  const startCapture = (id: BindableId) => {
    setNotice(null);
    setCapturing(id);
    manager.captureNext(kind, (binding) => {
      setCapturing(null);
      if (!binding) {
        setNotice('Sin cambios.');
        return;
      }
      const result = rebind(profile, kind, id, binding);
      onChange(result.profile);
      const label = bindingLabel(binding);
      if (result.cleared.length > 0) {
        const names = result.cleared.map((c) => bindableName(c).title).join(', ');
        setNotice(`${label} ahora es "${bindableName(id).title}". "${names}" quedó sin asignar.`);
      } else {
        setNotice(`${label} ahora es "${bindableName(id).title}".`);
      }
    });
  };

  const switchKind = (next: DeviceKind) => {
    manager.cancelCapture();
    setCapturing(null);
    setNotice(null);
    setKind(next);
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="comic-card rounded-3xl bg-[#1C1E24] w-full max-w-3xl p-4 sm:p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-400">Controles</h2>
          <button
            type="button"
            onClick={onClose}
            className="comic-btn min-h-[42px] px-4 rounded-xl bg-[#262932] text-white font-display font-bold flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
        </div>

        {/* Teclado / Joystick */}
        <div className="inline-flex p-1 gap-1 rounded-xl bg-[#121316] border border-white/10" role="tablist">
          {(
            [
              ['keyboard', 'Teclado y mouse', Keyboard],
              ['pad', 'Joystick', Gamepad2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={kind === id}
              onClick={() => switchKind(id)}
              className={`min-h-[40px] px-3 sm:px-4 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer ${
                kind === id ? 'bg-emerald-500 text-[#0B0C0E] font-bold' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {kind === 'pad' && (
          <p className={`text-xs ${padConnected ? 'text-emerald-400' : 'text-zinc-400'}`}>
            {padConnected
              ? 'Joystick conectado. Te movés con el stick izquierdo o la cruceta; Start abre el menú.'
              : 'No se detecta un joystick. Conectalo y apretá cualquier botón.'}
          </p>
        )}

        {/* Configuraciones por defecto */}
        <div>
          <div className="text-xs font-semibold text-zinc-400 mb-2">Configuración</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {presetsFor(kind).map((pr) => {
              const selected = pr.id === preset.id;
              return (
                <button
                  key={pr.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    manager.cancelCapture();
                    setCapturing(null);
                    setNotice(null);
                    onChange(selectPreset(profile, kind, pr.id));
                  }}
                  className={`text-left rounded-2xl border-2 p-3 cursor-pointer transition-colors ${
                    selected ? 'border-amber-400 bg-amber-400/10' : 'border-[#0B0C0E] bg-[#15171C] hover:bg-[#1f2229]'
                  }`}
                >
                  <div className={`font-display font-bold ${selected ? 'text-amber-400' : 'text-white'}`}>
                    {pr.name}
                    {selected && hasOverrides(profile, kind) && (
                      <span className="ml-2 text-[11px] font-sans font-semibold text-zinc-400">(con cambios)</span>
                    )}
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">{pr.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Acciones */}
        <div className="grid gap-3">
          {GROUP_ORDER.map((group) => (
            <section
              key={group}
              className="rounded-2xl bg-[#15171C] border-2 border-[#0B0C0E] overflow-hidden"
              aria-label={GROUP_LABELS[group]}
            >
              <h3
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wide border-b border-white/10 ${
                  group === 'attack' ? 'text-amber-400' : group === 'defense' ? 'text-emerald-400' : 'text-zinc-400'
                }`}
              >
                {GROUP_LABELS[group]}
              </h3>
              {group === 'general' && kind === 'pad' && (
                <div className="px-4 py-2.5 text-sm text-zinc-300 border-b border-white/10 flex justify-between gap-3">
                  <span className="font-semibold text-white">Mover</span>
                  <span className="text-zinc-400">Stick izquierdo / cruceta</span>
                </div>
              )}
          {bindableIds(kind).filter((id) => bindableGroup(id) === group).map((id) => {
            const name = bindableName(id);
            const list = bindings[id];
            const isCapturing = capturing === id;
            return (
              <div
                key={id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-3 px-4 py-2.5 border-b border-white/10 last:border-b-0"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">{name.title}</div>
                  {name.hint && <div className="text-xs text-zinc-400">{name.hint}</div>}
                </div>
                <div className="flex items-center gap-2 justify-end">
                  <div className="flex flex-wrap gap-1 justify-end">
                    {isCapturing ? (
                      <span className="text-xs font-semibold text-amber-300 animate-pulse">
                        {kind === 'pad' ? 'Apretá un botón…' : 'Apretá una tecla o clic…'}
                      </span>
                    ) : list.length > 0 ? (
                      list.map((b) => (
                        <kbd
                          key={`${b.device}:${b.code}`}
                          className="font-mono text-xs px-2 py-1 rounded-md bg-[#262932] text-zinc-100 border border-white/10"
                        >
                          {bindingLabel(b)}
                        </kbd>
                      ))
                    ) : (
                      <span className="text-xs font-semibold text-rose-400">Sin asignar</span>
                    )}
                  </div>
                  <button
                    type="button"
                    data-capture-ignore
                    onClick={() => (isCapturing ? (manager.cancelCapture(), setCapturing(null)) : startCapture(id))}
                    className="comic-btn min-h-[36px] px-3 rounded-lg bg-[#262932] text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                  >
                    {isCapturing ? 'Cancelar' : 'Cambiar'}
                  </button>
                </div>
              </div>
            );
          })}
            </section>
          ))}
        </div>
        <p className="text-xs text-zinc-500">
          Una tecla puede servir para una acción con pelota y otra sin pelota (nunca se usan al mismo tiempo).
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-zinc-400 min-h-[1rem]" aria-live="polite">
            {notice ?? 'Escape abre el menú durante el partido. Los cambios se guardan en este navegador.'}
          </p>
          <button
            type="button"
            disabled={!hasOverrides(profile, kind)}
            onClick={() => {
              setNotice(`Volviste a "${preset.name}".`);
              onChange(resetBindings(profile, kind));
            }}
            className="comic-btn min-h-[40px] px-4 rounded-xl bg-amber-400 text-[#0B0C0E] font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" />
            Restablecer
          </button>
        </div>
      </div>
    </div>
  );
}
