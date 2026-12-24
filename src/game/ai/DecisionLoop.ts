import { stepMs, type Attack, type Outcome } from "../Combat.ts";

export type Tactic =
  Attack | "Approach" | "Retreat" | "Strafe" | "Wait" | "Block" | "Dodge";
type Position = { x: number; z: number };
type Visible = Position & { health: number; stamina: number; action: string };
export type Observation = Visible & {
  time: number;
  distance: number;
  velocity: Position;
  events: readonly Outcome[];
};

export type Context = {
  seen: Observation;
  distance: number;
  stamina: number;
  health: number;
};
export type Candidate = { tactic: Tactic; score: number; reason: string };
export type Decision = {
  tactic: Tactic;
  scores: Candidate[];
  reason: string;
  explored: boolean;
};

// One sample per simulation step. Never retain a live fighter or the live event log.
export abstract class DecisionLoop {
  abstract readonly name: string;
  abstract decide(context: Context): Decision;
  last?: Decision;
  explorationCount = 0;
  private pending: Observation[] = [];
  private previous?: Position;
  private available?: Observation;
  private nextDecision = 0;
  time = 0;
  seen?: Observation;
  tactic: Tactic = "Wait";
  readonly delay: number;

  constructor(delay = 250) {
    this.delay = delay;
  }

  update(
    player: Visible,
    self: Position & { stamina: number; health: number; free: boolean },
    events: readonly Outcome[],
  ) {
    const now = this.time;
    this.time += stepMs;
    const { x, z, health, stamina, action } = player;
    const previous = this.previous ?? player;
    this.pending.push({
      time: now,
      x,
      z,
      health,
      stamina,
      action,
      distance: Math.hypot(x - self.x, z - self.z),
      velocity: {
        x: ((x - previous.x) * 1000) / stepMs,
        z: ((z - previous.z) * 1000) / stepMs,
      },
      events: events.slice(-5),
    });
    this.previous = { x, z };
    while (this.pending.length && this.pending[0].time + this.delay <= now) {
      this.available = this.pending.shift();
    }

    if (!self.free) this.tactic = "Wait";
    if (now < this.nextDecision) return;
    this.nextDecision = now + 100;
    if (!this.available || !self.free) return;
    this.seen = this.available;
    const distance = Math.hypot(this.seen.x - self.x, this.seen.z - self.z);
    this.last = this.decide({
      seen: this.seen,
      distance,
      stamina: self.stamina,
      health: self.health,
    });
    this.tactic = this.last.tactic;
    if (this.last.explored) this.explorationCount++;
  }
}
