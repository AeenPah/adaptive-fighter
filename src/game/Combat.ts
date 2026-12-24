import type { Vector3 } from "@babylonjs/core";
import type { Character, MovementBounds } from "./characters/Character.ts";

export const stepMs = 10;
export const dodgeCost = 22;
export const attacks = {
  Light: {
    damage: 8,
    cost: 12,
    reach: 1.8,
    windup: 350,
    active: 100,
    recovery: 400,
    arc: 90,
    speed: 0.4,
    stun: 250,
    push: 0.15,
    guardCost: 12,
    color: "#ffdf00",
  },
  Heavy: {
    damage: 18,
    cost: 28,
    reach: 2.1,
    windup: 750,
    active: 150,
    recovery: 750,
    arc: 120,
    speed: 0.25,
    stun: 550,
    push: 0.5,
    guardCost: 30,
    color: "#ff8800",
  },
  "Guard break": {
    damage: 4,
    cost: 20,
    reach: 1.6,
    windup: 500,
    active: 100,
    recovery: 600,
    arc: 60,
    speed: 0.35,
    stun: 150,
    push: 0,
    guardCost: 0,
    color: "#bb55ff",
  },
};
export type Attack = keyof typeof attacks;
export type Intent = {
  direction?: Vector3;
  attack?: Attack;
  block?: boolean;
  dodge?: boolean;
};
export type Strike = {
  id: number;
  attack: Attack;
  elapsed: number;
  resolved: boolean;
};
export type Outcome = {
  id: number;
  actor: string;
  attack: Attack;
  result: "hit" | "block" | "dodge" | "miss";
  damage: number;
  interrupted?: boolean;
};

export class Combat {
  private nextId = 1;
  readonly outcomes: Outcome[] = [];

  step(
    a: Character,
    b: Character,
    first: Intent,
    second: Intent,
    bounds: MovementBounds,
  ) {
    if (!a.isAlive || !b.isAlive) return;
    const allocate = () => this.nextId++;
    const da = a.advance(first, b.position, bounds, allocate);
    const db = b.advance(second, a.position, bounds, allocate);
    // Both fighters stop at the same instant of contact. The two unit boxes
    // have a combined corner radius of sqrt(2), even while turning.
    const gap = b.position.subtract(a.position);
    const relative = da.subtract(db);
    const closing = gap.x * relative.x + gap.z * relative.z;
    const speed2 = relative.lengthSquared();
    const discriminant = closing ** 2 - speed2 * (gap.lengthSquared() - 2);
    const fraction =
      closing > 0 && discriminant > 0
        ? Math.max(0, Math.min(1, (closing - Math.sqrt(discriminant)) / speed2))
        : 1;
    a.position.addInPlace(da.scale(fraction));
    b.position.addInPlace(db.scale(fraction));

    // Snapshot both contacts before either hit can interrupt or displace a fighter.
    const left = a.contact(b);
    const right = b.contact(a);
    if (left) this.outcomes.push(left);
    if (right) this.outcomes.push(right);
    if (left) b.receive(left, a.position, bounds);
    if (right) a.receive(right, b.position, bounds);
    for (const fighter of [a, b]) {
      if (fighter.stunned || !a.isAlive || !b.isAlive) {
        const interrupted = fighter.cancelStrike();
        if (interrupted) this.outcomes.push(interrupted);
      }
    }
  }
}
