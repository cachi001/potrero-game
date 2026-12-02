import { PitchId } from './pitches';
import {
  GameMode,
  GameSoundEvent,
  InputState,
  OnlineRoomState,
  OnlineRoomSummary,
  SimulationState,
  TeamId,
  TeamSide,
} from './types';

export type OnlineServerMessage =
  | { type: 'room:list'; rooms: OnlineRoomSummary[] }
  | { type: 'room:state'; room: OnlineRoomState }
  | { type: 'room:error'; message: string }
  | { type: 'game:start'; room: OnlineRoomState; sim: SimulationState }
  | {
      type: 'game:state';
      status: OnlineRoomState['status'];
      events: GameSoundEvent[];
      state: Partial<SimulationState>;
    };

export class OnlineClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<(msg: OnlineServerMessage) => void>();
  private statusListeners = new Set<(connected: boolean) => void>();
  public connected = false;

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.statusListeners.forEach((cb) => cb(true));
    };

    ws.onclose = () => {
      this.connected = false;
      this.statusListeners.forEach((cb) => cb(false));
      this.ws = null;
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as OnlineServerMessage;
        this.listeners.forEach((cb) => cb(msg));
      } catch {
        // Ignore malformed packets
      }
    };
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  onMessage(cb: (msg: OnlineServerMessage) => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  onStatus(cb: (connected: boolean) => void) {
    this.statusListeners.add(cb);
    cb(this.connected);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private send(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  requestRoomList() {
    this.send({ type: 'room:list' });
  }

  createRoom(name: string, config: { mode: GameMode; homeTeam: TeamId; awayTeam: TeamId; pitchId: PitchId; duration: number }) {
    this.send({ type: 'room:create', name, ...config });
  }

  joinRoom(code: string, name: string) {
    this.send({ type: 'room:join', code, name });
  }

  takeSlot(side: TeamSide, index: number) {
    this.send({ type: 'room:take_slot', side, index });
  }

  updateConfig(payload: { mode?: GameMode; homeTeam?: TeamId; awayTeam?: TeamId; pitchId?: PitchId; duration?: number }) {
    this.send({ type: 'room:update_config', ...payload });
  }

  startMatch() {
    this.send({ type: 'room:start' });
  }

  rematch() {
    this.send({ type: 'room:rematch' });
  }

  kickoffNow() {
    this.send({ type: 'room:kickoff' });
  }

  switchTeam() {
    this.send({ type: 'room:switch_team' });
  }

  leaveRoom() {
    this.send({ type: 'room:leave' });
  }

  sendInput(input: InputState) {
    this.send({ type: 'player:input', input });
  }
}

export const onlineClient = new OnlineClient();
