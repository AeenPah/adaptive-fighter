import { attacks, dodgeCost } from "../Combat.ts";
import {
  DecisionLoop,
  type Context,
  type Observation,
  type Tactic,
} from "./DecisionLoop.ts";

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

export class FixedPolicy extends DecisionLoop {
  readonly name = "Fixed rules";

  decide({ seen, distance, stamina }: Context) {
    return {
      tactic: choose(seen, distance, stamina),
      scores: [],
      reason: "Fixed rule for " + seen.action,
      explored: false,
    };
  }
}
