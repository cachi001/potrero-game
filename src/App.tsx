import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlsFooter, MatchHud } from './components/MatchHud';
import { GameOverModal, GoalBanner, PauseModal } from './components/MatchModals';
import { MobileControls } from './components/MobileControls';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import {
  createInitialSimulation,
  PITCH_H,
  PITCH_W,
  stepSimulation,
} from './game/engine';
import { onlineClient, OnlineServerMessage } from './game/onlineClient';
import { PitchId } from './game/pitches';
import { renderSimulation } from './game/renderer';
import {
  Difficulty,
  GameSoundEvent,
  GameState,
  InputState,
  MatchStats,
  OnlineRoomState,
  OnlineRoomSummary,
  SimulationState,
  TeamId,
} from './game/types';

function createEmptyInput(): InputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    passPressed: false,
    shootHeld: false,
    shootReleased: false,
    bicicletaPressed: false,
    ruletaPressed: false,
    sombreritoPressed: false,
    joyX: 0,
    joyY: 0,
  };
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
  const inputRef = useRef<InputState>(createEmptyInput());
  const stateRef = useRef<GameState>(gameState);
  stateRef.current = gameState;
  const isOnlineRef = useRef<boolean>(isOnlineMatch);
  isOnlineRef.current = isOnlineMatch;
  const controlledSide: 'HOME' | 'AWAY' =
    isOnlineMatch && onlineRoom ? onlineRoom.mySide : 'HOME';

  // Connect WebSocket when switching to Online tab
  useEffect(() => {
    if (playMode !== 'ONLINE') return;
    onlineClient.connect();
    const unsubStatus = onlineClient.onStatus(setWsConnected);
    const unsubMsg = onlineClient.onMessage((msg: OnlineServerMessage) => {
      if (msg.type === 'room:list') {
        setOpenRooms(msg.rooms);
      } else if (msg.type === 'room:joined' || msg.type === 'room:updated') {
        setOnlineError(null);
        setOnlineRoom(msg.room);
      } else if (msg.type === 'room:opponent_left') {
        setOnlineRoom(msg.room);
        setIsOnlineMatch(false);
        setGameState('TITLE_MENU');
        setOnlineError('El rival abandonó la sala.');
      } else if (msg.type === 'room:closed') {
        setOnlineRoom(null);
        setIsOnlineMatch(false);
        setGameState('TITLE_MENU');
        setOnlineError(msg.reason);
      } else if (msg.type === 'room:error') {
        setOnlineError(msg.message);
      } else if (msg.type === 'game:start') {
        setOnlineError(null);
        setOnlineRoom(msg.room);
        setHomeTeam(msg.room.homeTeam);
        setAwayTeam(msg.room.awayTeam);
        setPitchId(msg.room.pitchId);
        simRef.current = msg.sim;
        inputRef.current = createEmptyInput();
        setHudStats({ ...msg.sim.stats });
        setTimeRemaining(msg.sim.timeRemaining);
        setIsOnlineMatch(true);
        setGameState('PLAYING');
        soundEngine.playWhistle(false);
      } else if (msg.type === 'game:state') {
        const sim = simRef.current;
        if (sim) {
          Object.assign(sim, msg.state);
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

  const flushOnlineInputIfNeeded = useCallback(() => {
    if (!isOnlineRef.current) return;
    onlineClient.sendInput(inputRef.current);
    inputRef.current.passPressed = false;
    inputRef.current.shootReleased = false;
    inputRef.current.bicicletaPressed = false;
    inputRef.current.ruletaPressed = false;
    inputRef.current.sombreritoPressed = false;
  }, []);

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
    const sim = createInitialSimulation(homeTeam, awayTeam, duration, pitchId);
    simRef.current = sim;
    inputRef.current = createEmptyInput();
    setHudStats({ ...sim.stats });
    setTimeRemaining(sim.timeRemaining);
    setGameState('PLAYING');
    soundEngine.playWhistle(false);
  }, [homeTeam, awayTeam, duration, pitchId]);

  const handleTogglePause = useCallback(() => {
    if (isOnlineRef.current) return;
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

  const handleBackToMenu = useCallback(() => {
    soundEngine.playUiClick();
    if (isOnlineRef.current) {
      onlineClient.leaveRoom();
      setOnlineRoom(null);
      setIsOnlineMatch(false);
    }
    simRef.current = null;
    setGameState('TITLE_MENU');
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const playing =
        stateRef.current === 'PLAYING' || stateRef.current === 'GOAL_CELEBRATION';

      if ((code === 'Escape' || code === 'KeyP') && !isOnlineRef.current) {
        if (
          stateRef.current === 'PLAYING' ||
          stateRef.current === 'PAUSED' ||
          stateRef.current === 'GOAL_CELEBRATION'
        ) {
          e.preventDefault();
          handleTogglePause();
          return;
        }
      }

      if (!playing) return;

      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
      ) {
        e.preventDefault();
      }

      const inp = inputRef.current;
      if (code === 'KeyW' || code === 'ArrowUp') inp.up = true;
      if (code === 'KeyS' || code === 'ArrowDown') inp.down = true;
      if (code === 'KeyA' || code === 'ArrowLeft') inp.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') inp.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inp.sprint = true;

      if (!e.repeat) {
        if (code === 'Space' || code === 'KeyJ' || code === 'KeyZ') {
          inp.passPressed = true;
        }
        if (code === 'KeyK' || code === 'KeyX') {
          inp.shootHeld = true;
        }
        if (code === 'KeyL' || code === 'KeyC') {
          inp.bicicletaPressed = true;
        }
        if (code === 'KeyU' || code === 'KeyV') {
          inp.ruletaPressed = true;
        }
        if (code === 'KeyQ' || code === 'KeyF') {
          inp.sombreritoPressed = true;
        }
        flushOnlineInputIfNeeded();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const inp = inputRef.current;
      if (code === 'KeyW' || code === 'ArrowUp') inp.up = false;
      if (code === 'KeyS' || code === 'ArrowDown') inp.down = false;
      if (code === 'KeyA' || code === 'ArrowLeft') inp.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') inp.right = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inp.sprint = false;

      if (code === 'KeyK' || code === 'KeyX') {
        if (inp.shootHeld) {
          inp.shootHeld = false;
          inp.shootReleased = true;
          flushOnlineInputIfNeeded();
        }
      }
    };

    const onBlur = () => {
      inputRef.current = createEmptyInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleTogglePause, flushOnlineInputIfNeeded]);

  // Main 60fps loop (runs physics locally if offline, sends inputs at 30Hz if online, renders canvas at 60fps)
  useEffect(() => {
    if (gameState === 'TITLE_MENU') return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let onlineInputAccum = 0;

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const sim = simRef.current;
      const canvas = canvasRef.current;

      if (sim && canvas) {
        if (isOnlineRef.current) {
          if (stateRef.current === 'PLAYING' || stateRef.current === 'GOAL_CELEBRATION') {
            onlineInputAccum += dt;
            if (onlineInputAccum >= 0.033) {
              onlineInputAccum = 0;
              flushOnlineInputIfNeeded();
            }
          }
        } else if (
          stateRef.current === 'PLAYING' ||
          stateRef.current === 'GOAL_CELEBRATION'
        ) {
          const { status, events } = stepSimulation(
            sim,
            inputRef.current,
            difficulty,
            dt
          );
          if (events.length > 0) playSoundEvents(events);

          inputRef.current.passPressed = false;
          inputRef.current.shootReleased = false;
          inputRef.current.bicicletaPressed = false;
          inputRef.current.ruletaPressed = false;
          inputRef.current.sombreritoPressed = false;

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

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(PITCH_W * dpr);
        const targetH = Math.round(PITCH_H * dpr);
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
            controlledSide,
            isOnlineRef.current
          );
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, difficulty, homeTeam, awayTeam, controlledSide, flushOnlineInputIfNeeded]);

  const triggerSkill = (skill: 'BICICLETA' | 'RULETA' | 'SOMBRERITO') => {
    if (skill === 'BICICLETA') inputRef.current.bicicletaPressed = true;
    if (skill === 'RULETA') inputRef.current.ruletaPressed = true;
    if (skill === 'SOMBRERITO') inputRef.current.sombreritoPressed = true;
    flushOnlineInputIfNeeded();
  };

  const triggerPass = () => {
    inputRef.current.passPressed = true;
    flushOnlineInputIfNeeded();
  };

  const triggerShootInstant = () => {
    const sim = simRef.current;
    if (sim && !isOnlineRef.current) {
      sim.shotChargeHome = Math.max(sim.shotChargeHome, 0.75);
    }
    inputRef.current.shootReleased = true;
    flushOnlineInputIfNeeded();
  };

  if (gameState === 'TITLE_MENU') {
    return (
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
          onlineClient.createRoom(nickname, homeTeam, pitchId, duration);
        }}
        onJoinOnlineRoom={(code) => {
          soundEngine.playUiClick();
          setOnlineError(null);
          onlineClient.joinRoom(code, nickname, awayTeam);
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
      />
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
        gameState={gameState}
        muted={muted}
        isOnline={isOnlineMatch}
        controlledSide={controlledSide}
        touchControlsEnabled={touchControlsEnabled}
        onToggleTouchControls={() => {
          soundEngine.playUiClick();
          setTouchControlsEnabled((v) => !v);
        }}
        onTogglePause={handleTogglePause}
        onToggleMute={handleToggleMute}
        onExitMatch={handleBackToMenu}
      />

      {/* Centered Responsive Pitch Canvas */}
      <main className="flex-1 min-h-0 flex items-center justify-center p-1.5 sm:p-3 lg:p-4 bg-[#121316]">
        <div className="relative w-full h-full flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-full aspect-[5/3] rounded-2xl border-3 sm:border-4 border-[#0B0C0E] shadow-[0_8px_0_#07080A] bg-[#1C1E24]"
          />
        </div>
      </main>

      {!touchControlsEnabled && (
        <ControlsFooter
          onSkillTrigger={triggerSkill}
          onPassTrigger={triggerPass}
          onShootTrigger={triggerShootInstant}
        />
      )}

      {touchControlsEnabled &&
        (gameState === 'PLAYING' || gameState === 'GOAL_CELEBRATION') && (
          <MobileControls
            onJoystickMove={(jx, jy) => {
              inputRef.current.joyX = jx;
              inputRef.current.joyY = jy;
            }}
            onPass={triggerPass}
            onShootStart={() => {
              inputRef.current.shootHeld = true;
              flushOnlineInputIfNeeded();
            }}
            onShootEnd={() => {
              inputRef.current.shootHeld = false;
              inputRef.current.shootReleased = true;
              flushOnlineInputIfNeeded();
            }}
            onSkill={triggerSkill}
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

      {gameState === 'PAUSED' && !isOnlineMatch && (
        <PauseModal
          onResume={handleTogglePause}
          onRestart={startOfflineMatch}
          onBackToMenu={handleBackToMenu}
        />
      )}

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
