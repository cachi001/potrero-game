// Suaviza los paquetes del servidor: en vez de saltar de posición en cada paquete,
// los jugadores y la pelota se deslizan hacia el último estado recibido.
import type { SimulationState } from './types';

const SNAP_DISTANCE = 120; // más lejos que esto es un saque o un teletransporte: no se suaviza
const RATE = 38; // más alto = menos retraso, más "escalones"

interface Target {
  x: number;
  y: number;
  z?: number;
}

export class SnapshotSmoother {
  private targets = new Map<string, Target>();
  private ballTarget: Target | null = null;

  /** Aplica un paquete del servidor dejando lo dibujado en su lugar. */
  apply(sim: SimulationState, incoming: Partial<SimulationState>) {
    const prev = new Map(sim.players.map((p) => [p.id, { x: p.x, y: p.y }]));
    const prevBall = { x: sim.ball.x, y: sim.ball.y, z: sim.ball.z };
    const prevTrail = sim.ball.trail ?? [];

    Object.assign(sim, incoming);

    this.targets.clear();
    for (const p of sim.players) {
      this.targets.set(p.id, { x: p.x, y: p.y });
      const o = prev.get(p.id);
      if (o && Math.hypot(p.x - o.x, p.y - o.y) < SNAP_DISTANCE) {
        p.x = o.x;
        p.y = o.y;
      }
    }

    this.ballTarget = { x: sim.ball.x, y: sim.ball.y, z: sim.ball.z };
    if (Math.hypot(sim.ball.x - prevBall.x, sim.ball.y - prevBall.y) < SNAP_DISTANCE) {
      sim.ball.x = prevBall.x;
      sim.ball.y = prevBall.y;
      sim.ball.z = prevBall.z;
    }
    sim.ball.trail = prevTrail;
  }

  /** Un cuadro de dibujo: acerca todo a su destino. */
  step(sim: SimulationState, dt: number) {
    const k = 1 - Math.exp(-RATE * Math.min(dt, 0.05));
    for (const p of sim.players) {
      const t = this.targets.get(p.id);
      if (!t) continue;
      p.x += (t.x - p.x) * k;
      p.y += (t.y - p.y) * k;
    }
    if (this.ballTarget) {
      sim.ball.x += (this.ballTarget.x - sim.ball.x) * k;
      sim.ball.y += (this.ballTarget.y - sim.ball.y) * k;
      sim.ball.z += ((this.ballTarget.z ?? 0) - sim.ball.z) * k;
    }

    // La estela de la pelota no viaja por la red: se arma acá.
    const speed = Math.hypot(sim.ball.vx, sim.ball.vy);
    const trail = sim.ball.trail;
    if (speed > 320 || sim.ball.z > 14) {
      trail.push({ x: sim.ball.x, y: sim.ball.y, z: sim.ball.z, alpha: 0.7 });
      if (trail.length > 12) trail.shift();
    }
    sim.ball.trail = trail
      .map((t) => ({ ...t, alpha: t.alpha - dt * 3.2 }))
      .filter((t) => t.alpha > 0.02);
  }

  reset() {
    this.targets.clear();
    this.ballTarget = null;
  }
}
