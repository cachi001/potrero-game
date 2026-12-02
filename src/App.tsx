import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlsScreen } from './components/ControlsScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { MatchHud } from './components/MatchHud';
import { GameOverModal, GoalBanner, PauseModal } from './components/MatchModals';
import { MobileControls } from './components/MobileControls';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import {
  clearInputEdges,
  createEmptyInput,
  mergeInputEdges,
  createInitialSimulation,
  PITCH_H,
  PITCH_W,
  stepSimulation,
  controlledPlayer,
  LOCAL_CONTROLLER,
  humansPerTeam,
} from './game/engine';
import { loadProfile, saveProfile, type ControlProfile, type KeyValueStore } from './game/bindings';
import type { ActionId } from './game/actions';
import { InputManager } from './game/inputManager';
import { onlineClient, OnlineServerMessage } from './game/onlineClient';
import { SnapshotSmoother } from './game/netSmoothing';
import { PitchId } from './game/pitches';
import { renderSimulation } from './game/renderer';
import {
  Difficulty,
  GameSoundEvent,
  GameState,
  MatchStats,
  OnlineRoomState,
  OnlineRoomSummary,
  SimulationState,
  TeamId,
  TeamSide,
  GameMode,
} from './game/types';

/** Acción sin pelota que corresponde a cada botón táctil. */
const TOUCH_DEFENSE: Record<'pass' | 'shoot' | 'dribble' | 'lob', ActionId> = {
  pass: 'switchPlayer',
  shoot: 'tackle',
  dribble: 'press',
  lob: 'slide',
};

/** `localStorage` puede no existir o lanzar error (modo privado, bloqueado): se devuelve null. */
function safeStorage(): KeyValueStore | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function playSoundEvents(events: GameSoundEvent[]) {
  for (const ev of events) {
    if (ev === 'WHISTLE') soundEngine.playWhistle(false);
    else if (ev === 'WHISTLE_LONG') soundEngine.playWhistle(true);
    else if (ev === 'KICK') soundEngine.playKick(0.45);
    else if (ev === 'POWER_SHOT') soundEngine.playKick(0.95);
    else if (ev === 'BICICLETA' || ev === 'RULETA' || ev === 'SOMBRERITO') {
      soundEngine.playSkillMove(ev);
    } else if (ev === 'POST') soundEngine.playPostClang();
    else if (ev === 'SAVE') soundEngine.playSave();
    else if (ev === 'GOAL') soundEngine.playGoalFanfare();
  }
}

export default function App() {
  const [playMode, setPlayMode] = useState<'AI' | 'ONLINE'>('AI');
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [homeTeam, setHomeTeam] = useState<TeamId>('tigres');
  const [awayTeam, setAwayTeam] = useState<TeamId>('celeste');
  const [pitchId, setPitchId] = useState<PitchId>('potrero');
  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const [duration, setDuration] = useState<number>(120);
  const [aiMode, setAiMode] = useState<GameMode>('5v5');

  // Pantalla de carga al abrir el juego: espera las fuentes y la imagen del inicio (mínimo 1,2 s).
  const [bootProgress, setBootProgress] = useState(0);
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    let cancelled = false;
    let done = 0;
    const total = 3;
    const tick = () => {
      done += 1;
      if (!cancelled) setBootProgress(done / total);
    };
    const fonts = (document.fonts?.ready ?? Promise.resolve()).then(tick, tick);
    const image = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = img.onerror = () => resolve();
      img.src = '/src/assets/images/cartoon_futsal_hero_1794956468537.jpg';
    }).then(tick);
    const minTime = new Promise<void>((resolve) => setTimeout(resolve, 1200)).then(tick);
    Promise.all([fonts, image, minTime]).then(() => {
      if (!cancelled) setTimeout(() => setBooting(false), 250);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [onlineMode, setOnlineMode] = useState<GameMode>('1v1');
  const [muted, setMuted] = useState<boolean>(false);

  // Mobile / touch controls auto-detection
  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024
    );
  });

  // Online multiplayer state
  const [nickname, setNickname] = useState<string>('Crack10');
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [openRooms, setOpenRooms] = useState<OnlineRoomSummary[]>([]);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomState | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [isOnlineMatch, setIsOnlineMatch] = useState<boolean>(false);

  const [hudStats, setHudStats] = useState<MatchStats>({
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homeSkills: 0,
    awaySkills: 0,
    homePasses: 0,
    awayPasses: 0,
    lastScorerName: null,
    lastScorerTeam: null,
  });
  const [timeRemaining, setTimeRemaining] = useState<number>(120);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimulationState | null>(null);
  const stateRef = useRef<GameState>(gameState);
  stateRef.current = gameState;
  const isOnlineRef = useRef<boolean>(isOnlineMatch);
  isOnlineRef.current = isOnlineMatch;
  // Quién soy en el partido: la persona local contra la IA, o mi id en la sala online.
  const smootherRef = useRef(new SnapshotSmoother());
  const [warmup, setWarmup] = useState(false);
  const myControllerId = isOnlineMatch && onlineRoom ? onlineRoom.youId : LOCAL_CONTROLLER;
  const controlledSide: TeamSide =
    isOnlineMatch && onlineRoom && onlineRoom.slots.AWAY.some((s) => s?.id === onlineRoom.youId) ? 'AWAY' : 'HOME';
  const onlineNames: Record<string, string> = Object.fromEntries(
    (onlineRoom?.members ?? []).map((m) => [m.id, m.name])
  );
  const onlineNamesRef = useRef(onlineNames);
  onlineNamesRef.current = onlineNames;

  // Connect WebSocket when switching to Online tab
  useEffect(() => {
    if (playMode !== 'ONLINE') return;
    onlineClient.connect();
    const unsubStatus = onlineClient.onStatus(setWsConnected);
    const unsubMsg = onlineClient.onMessage((msg: OnlineServerMessage) => {
      if (msg.type === 'room:list') {
        setOpenRooms(msg.rooms);
      } else if (msg.type === 'room:state') {
        setOnlineError(null);
        setOnlineRoom(msg.room);
      } else if (msg.type === 'room:error') {
        setOnlineError(msg.message);
      } else if (msg.type === 'game:start') {
        setOnlineError(null);
        setOnlineRoom(msg.room);
        setHomeTeam(msg.room.homeTeam);
        setAwayTeam(msg.room.awayTeam);
        setPitchId(msg.room.pitchId);
        simRef.current = msg.sim;
        smootherRef.current.reset();
        setWarmup(!!msg.sim.warmup);
        setOnlineMenuOpen(false);
        setHudStats({ ...msg.sim.stats });
        setTimeRemaining(msg.sim.timeRemaining);
        setIsOnlineMatch(true);
        setGameState('PLAYING');
        soundEngine.playWhistle(false);
      } else if (msg.type === 'game:state') {
        const sim = simRef.current;
        if (sim) {
          smootherRef.current.apply(sim, msg.state);
          setWarmup(!!sim.warmup);
          setHudStats({ ...sim.stats });
          setTimeRemaining(sim.timeRemaining);
        }
        if (msg.events && msg.events.length > 0) {
          playSoundEvents(msg.events);
        }
        if (msg.status === 'GOAL_CELEBRATION') {
          setGameState('GOAL_CELEBRATION');
        } else if (msg.status === 'GAME_OVER') {
          setGameState('GAME_OVER');
        } else if (msg.status === 'PLAYING') {
          setGameState('PLAYING');
        }
      }
    });

    return () => {
      unsubStatus();
      unsubMsg();
    };
  }, [playMode]);

  // ---------- Controles ----------
  // Perfil de controles (configuración elegida + cambios propios), guardado en el navegador.
  const [controlProfile, setControlProfile] = useState<ControlProfile>(() => loadProfile(safeStorage()));
  const managerRef = useRef<InputManager | null>(null);
  if (!managerRef.current) managerRef.current = new InputManager(controlProfile);
  const manager = managerRef.current;

  const handleProfileChange = useCallback(
    (next: ControlProfile) => {
      setControlProfile(next);
      manager.setProfile(next);
      saveProfile(safeStorage(), next);
    },
    [manager]
  );

  // Pantalla de controles abierta (desde el menú principal o desde la pausa).
  const [controlsOpen, setControlsOpen] = useState(false);
  // En online el menú no pausa: es solo un estado de la interfaz.
  const [onlineMenuOpen, setOnlineMenuOpen] = useState(false);
  const menuVisible = isOnlineMatch ? onlineMenuOpen : gameState === 'PAUSED';

  // Si el jugador que controlo tiene la pelota (cambia las etiquetas táctiles).
  const [hasBall, setHasBall] = useState(false);
  const hasBallRef = useRef(false);

  const handleSelectHome = (id: TeamId) => {
    soundEngine.playUiClick();
    setHomeTeam(id);
    if (awayTeam === id) {
      const alt: TeamId = id === 'tigres' ? 'celeste' : 'tigres';
      setAwayTeam(alt);
    }
  };

  const handleSelectAway = (id: TeamId) => {
    soundEngine.playUiClick();
    setAwayTeam(id);
  };

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
    if (!next) soundEngine.playUiClick();
  };

  const startOfflineMatch = useCallback(() => {
    setIsOnlineMatch(false);
    // Contra la IA la persona arranca como delantero del local.
    const sim = createInitialSimulation(homeTeam, awayTeam, duration, pitchId, aiMode, {
      [LOCAL_CONTROLLER]: 'HOME_5',
    });
    simRef.current = sim;
    setHudStats({ ...sim.stats });
    setTimeRemaining(sim.timeRemaining);
    setGameState('PLAYING');
    soundEngine.playWhistle(false);
  }, [homeTeam, awayTeam, duration, pitchId, aiMode]);

  const handleTogglePause = useCallback(() => {
    soundEngine.playUiClick();
    setGameState((prev) => {
      if (prev === 'PLAYING' || prev === 'GOAL_CELEBRATION') return 'PAUSED';
      if (prev === 'PAUSED') {
        const sim = simRef.current;
        return sim && sim.goalFreezeTimer > 0 ? 'GOAL_CELEBRATION' : 'PLAYING';
      }
      return prev;
    });
  }, []);

  /** Escape, Start o el botón "Menú": abre o cierra el menú. En online no pausa nada. */
  const handleToggleMenu = useCallback(() => {
    if (controlsOpen) {
      setControlsOpen(false);
      return;
    }
    const state = stateRef.current;
    if (state !== 'PLAYING' && state !== 'GOAL_CELEBRATION' && state !== 'PAUSED') return;
    if (isOnlineRef.current) {
      soundEngine.playUiClick();
      setOnlineMenuOpen((v) => !v);
    } else {
      handleTogglePause();
    }
  }, [controlsOpen, handleTogglePause]);

  const handleBackToMenu = useCallback(() => {
    soundEngine.playUiClick();
    if (isOnlineRef.current) {
      onlineClient.leaveRoom();
      setOnlineRoom(null);
      setIsOnlineMatch(false);
    }
    setOnlineMenuOpen(false);
    setControlsOpen(false);
    simRef.current = null;
    setGameState('TITLE_MENU');
  }, []);

  // El gestor escucha teclado y mouse durante toda la vida de la app.
  useEffect(() => {
    manager.attach(window);
    return () => manager.detach(window);
  }, [manager]);

  useEffect(() => {
    manager.setMenuHandler(handleToggleMenu);
  }, [manager, handleToggleMenu]);

  // Solo se juega con el partido en curso y sin menús abiertos.
  const inputEnabled =
    (gameState === 'PLAYING' || gameState === 'GOAL_CELEBRATION') && !menuVisible && !controlsOpen;
  useEffect(() => {
    manager.setEnabled(inputEnabled);
  }, [manager, inputEnabled]);

  // Main 60fps loop (runs physics locally if offline, sends inputs at 30Hz if online, renders canvas at 60fps)
  useEffect(() => {
    if (gameState === 'TITLE_MENU') return;
    manager.setCanvas(canvasRef.current);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let onlineInputAccum = 0;
    const onlineInput = createEmptyInput();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const sim = simRef.current;
      const canvas = canvasRef.current;
      const input = manager.poll();

      if (sim && canvas) {
        const mine = controlledPlayer(sim, myControllerId);
        const nowHasBall = mine !== undefined && sim.ball.ownerId === mine.id;
        if (nowHasBall !== hasBallRef.current) {
          hasBallRef.current = nowHasBall;
          setHasBall(nowHasBall);
        }

        if (isOnlineRef.current) {
          // Se acumulan los flancos y se mandan a 30 Hz; con el menú abierto la entrada es neutra.
          mergeInputEdges(onlineInput, input);
          smootherRef.current.step(sim, dt);
          onlineInputAccum += dt;
          // Un botón nuevo sale al instante; el resto, a unos 60 Hz.
          const hasEdge =
            Object.keys(onlineInput.pressed).length > 0 || Object.keys(onlineInput.released).length > 0;
          if (hasEdge || onlineInputAccum >= 0.016) {
            onlineInputAccum = 0;
            onlineClient.sendInput(onlineInput);
            clearInputEdges(onlineInput);
          }
        } else if (
          stateRef.current === 'PLAYING' ||
          stateRef.current === 'GOAL_CELEBRATION'
        ) {
          const { status, events } = stepSimulation(sim, { [LOCAL_CONTROLLER]: input }, difficulty, dt);
          if (events.length > 0) playSoundEvents(events);

          if (status === 'GOAL_SCORED' && stateRef.current !== 'GOAL_CELEBRATION') {
            setGameState('GOAL_CELEBRATION');
            setHudStats({ ...sim.stats });
          } else if (status === 'PLAYING' && stateRef.current === 'GOAL_CELEBRATION') {
            setGameState('PLAYING');
          } else if (status === 'TIME_UP') {
            setHudStats({ ...sim.stats });
            setTimeRemaining(0);
            setGameState('GAME_OVER');
          }

          hudSyncAccum += dt;
          if (hudSyncAccum >= 0.12) {
            hudSyncAccum = 0;
            setTimeRemaining(sim.timeRemaining);
            setHudStats({ ...sim.stats });
          }
        }

        // El canvas ocupa todo el espacio disponible; la cancha se ajusta adentro.
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const viewW = Math.max(1, rect.width);
        const viewH = Math.max(1, rect.height);
        const targetW = Math.round(viewW * dpr);
        const targetH = Math.round(viewH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          renderSimulation(
            ctx,
            sim,
            homeTeam,
            awayTeam,
            now,
            myControllerId,
            onlineNamesRef.current,
            { width: viewW, height: viewH }
          );
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, difficulty, homeTeam, awayTeam, myControllerId, manager]);

  /** Opción "Cambiar de equipo" del menú online (según el modo y si el otro equipo tiene lugar). */
  const switchTeamOption = () => {
    if (!isOnlineMatch || !onlineRoom) return null;
    if (onlineRoom.mode === '1v1') return { enabled: false, reason: 'En 1 vs 1 no se cambia de equipo.', onSwitch: () => {} };
    // En 3 vs 3 y 5 vs 5 el mapa de posiciones ya permite pasarse al otro equipo.
    if (simRef.current?.humansOnly) return null;
    const sim = simRef.current;
    const other: TeamSide = controlledSide === 'HOME' ? 'AWAY' : 'HOME';
    const hasFree = sim ? sim.players.some((p) => p.teamSide === other && sim.controllers[p.id] === undefined) : false;
    return {
      enabled: hasFree,
      reason: hasFree ? null : 'El otro equipo no tiene lugares libres.',
      onSwitch: () => {
        soundEngine.playUiClick();
        onlineClient.switchTeam();
        setOnlineMenuOpen(false);
      },
    };
  };

  const controlsScreen = controlsOpen ? (
    <ControlsScreen
      manager={manager}
      profile={controlProfile}
      onChange={handleProfileChange}
      onClose={() => setControlsOpen(false)}
    />
  ) : null;

  if (booting) {
    return <LoadingScreen progress={bootProgress} />;
  }

  if (gameState === 'TITLE_MENU') {
    return (
      <>
      <TitleScreen
        playMode={playMode}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        pitchId={pitchId}
        difficulty={difficulty}
        duration={duration}
        muted={muted}
        nickname={nickname}
        wsConnected={wsConnected}
        openRooms={openRooms}
        onlineRoom={onlineRoom}
        onlineError={onlineError}
        onChangePlayMode={(m) => {
          soundEngine.playUiClick();
          setOnlineError(null);
          setPlayMode(m);
        }}
        onSelectHome={handleSelectHome}
        onSelectAway={handleSelectAway}
        onSelectPitch={(id) => {
          soundEngine.playUiClick();
          setPitchId(id);
        }}
        onSelectDifficulty={(d) => {
          soundEngine.playUiClick();
          setDifficulty(d);
        }}
        onSelectDuration={(sec) => {
          soundEngine.playUiClick();
          setDuration(sec);
        }}
        onToggleMute={handleToggleMute}
        onChangeNickname={setNickname}
        onStartOfflineMatch={startOfflineMatch}
        onRefreshRooms={() => onlineClient.requestRoomList()}
        onCreateOnlineRoom={() => {
          soundEngine.playUiClick();
          setOnlineError(null);
          onlineClient.createRoom(nickname, { mode: onlineMode, homeTeam, awayTeam, pitchId, duration });
        }}
        onJoinOnlineRoom={(code) => {
          soundEngine.playUiClick();
          setOnlineError(null);
          onlineClient.joinRoom(code, nickname);
        }}
        onUpdateOnlineConfig={(payload) => {
          soundEngine.playUiClick();
          onlineClient.updateConfig(payload);
        }}
        onStartOnlineMatch={() => {
          soundEngine.playUiClick();
          onlineClient.startMatch();
        }}
        onLeaveOnlineRoom={() => {
          soundEngine.playUiClick();
          onlineClient.leaveRoom();
          setOnlineRoom(null);
        }}
        onTakeSlot={(side, index) => {
          soundEngine.playUiClick();
          onlineClient.takeSlot(side, index);
        }}
        aiMode={aiMode}
        onSelectAiMode={(m) => {
          soundEngine.playUiClick();
          setAiMode(m);
        }}
        onlineMode={onlineMode}
        onSelectOnlineMode={(m) => {
          soundEngine.playUiClick();
          setOnlineMode(m);
        }}
        onOpenControls={() => {
          soundEngine.playUiClick();
          setControlsOpen(true);
        }}
      />
      {controlsScreen}
      </>
    );
  }

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-[#121316] flex flex-col select-none">
      <MatchHud
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        homeGoals={hudStats.homeGoals}
        awayGoals={hudStats.awayGoals}
        timeRemaining={timeRemaining}
        menuOpen={menuVisible}
        muted={muted}
        isOnline={isOnlineMatch}
        controlledSide={controlledSide}
        touchControlsEnabled={touchControlsEnabled}
        onToggleTouchControls={() => {
          soundEngine.playUiClick();
          setTouchControlsEnabled((v) => !v);
        }}
        onToggleMenu={handleToggleMenu}
        onToggleMute={handleToggleMute}
      />

      {/* Centered Responsive Pitch Canvas */}
      <main className="flex-1 min-h-0 flex items-stretch justify-center bg-[#121316]">
        <div className="relative w-full h-full flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
          />
          {isOnlineMatch && warmup && onlineRoom && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 rounded-xl border border-amber-400/40 bg-black/70 px-4 py-2 text-sm text-amber-200 backdrop-blur">
              <span>
                Esperando jugadores ({onlineRoom.members.length}/{humansPerTeam(onlineRoom.mode) * 2}) · el reloj arranca cuando estén todos. ¡Practicá con la pelota!
              </span>
              {onlineRoom.hostId === onlineRoom.youId && (
                <button
                  type="button"
                  onClick={() => onlineClient.kickoffNow()}
                  className="rounded-lg bg-amber-400 px-3 py-1 font-semibold text-black hover:bg-amber-300"
                >
                  Empezar ya
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      {touchControlsEnabled &&
        (gameState === 'PLAYING' || gameState === 'GOAL_CELEBRATION') && (
          <MobileControls
            hasBall={hasBall}
            onJoystick={(x, y, sprint) => manager.setTouchMove(x, y, sprint)}
            onAction={(action, down) => {
              // Cada botón táctil sirve con y sin pelota: dispara las dos acciones del par.
              manager.setTouchAction(action, down);
              manager.setTouchAction(TOUCH_DEFENSE[action], down);
            }}
          />
        )}

      {gameState === 'GOAL_CELEBRATION' && (
        <GoalBanner
          scorerName={hudStats.lastScorerName}
          scorerTeam={hudStats.lastScorerTeam}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
        />
      )}

      {menuVisible && !controlsOpen && (
        <PauseModal
          isOnline={isOnlineMatch}
          onResume={handleToggleMenu}
          onControls={() => {
            soundEngine.playUiClick();
            setControlsOpen(true);
          }}
          onRestart={startOfflineMatch}
          onBackToMenu={handleBackToMenu}
          switchTeam={switchTeamOption()}
          room={isOnlineMatch ? onlineRoom : null}
          onTakeSlot={(side, index) => {
            soundEngine.playUiClick();
            onlineClient.takeSlot(side, index);
            setOnlineMenuOpen(false);
          }}
        />
      )}

      {controlsScreen}

      {gameState === 'GAME_OVER' && (
        <GameOverModal
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          stats={hudStats}
          isOnline={isOnlineMatch}
          onPlayAgain={() => {
            if (isOnlineMatch) {
              onlineClient.rematch();
            } else {
              startOfflineMatch();
            }
          }}
          onBackToMenu={handleBackToMenu}
        />
      )}
    </div>
  );
}
