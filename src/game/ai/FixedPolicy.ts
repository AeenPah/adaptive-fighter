import {
  attacks,
  dodgeCost,
  stepMs,
  type Attack,
  type Outcome,
} from "../Combat.ts";

export type Tactic =
  | Attack
  | "Approach"
  | "Retreat"
  | "Strafe"
  | "Wait"
  | "Block"
  | "Dodge";
type Position = { x: number; z: number };
type Visible = Position & { health: number; stamina: number; action: string };
export type Observation = Visible & {
  time: number;
  distance: number;
  velocity: Position;
  events: readonly Outcome[];
};

export function choose(
  seen: Observation,
  distance: number,
  stamina: number,
): Tactic {
  const cue = seen.action;
  if (distance <= 2.5) {
    if (cue === "Heavy Wind-up" || cue === "Guard break Wind-up") {
      if (stamina >= dodgeCost) return "Dodge";
      return cue === "Heavy Wind-up" ? "Block" : "Retreat";
    }
    if (cue === "Light Wind-up" || cue.endsWith(" Active")) return "Block";
  }
  if (stamina < attacks.Light.cost) return distance < 3 ? "Retreat" : "Wait";
  if (cue === "Dodging") return "Strafe";
  if (distance > 1.5 + 1e-8) return "Approach";
  if (cue === "Blocking") {
    return stamina >= attacks["Guard break"].cost ? "Guard break" : "Retreat";
  }
  if (
    (cue === "Stunned" || cue.endsWith("Recovery")) &&
    stamina >= attacks.Heavy.cost
  ) {
    return "Heavy";
  }
  return "Light";
}

// One sample per simulation step. Never retain a live fighter or the live event log.
export class FixedPolicy {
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
    self: Position & { stamina: number; free: boolean },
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
    this.tactic = choose(this.seen, distance, self.stamina);
  }
}
