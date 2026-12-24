import { attacks, dodgeCost } from "../Combat.ts";
import {
  DecisionLoop,
  type Candidate,
  type Context,
  type Tactic,
} from "./DecisionLoop.ts";

// Scores are designer preferences in points, not probabilities.
export function rank({ seen, distance, stamina, health }: Context) {
  const scores: Candidate[] = [];
  function add(tactic: Tactic, score: number, reason: string) {
    scores.push({ tactic, score, reason });
  }

  const cue = seen.action;
  const guarding = cue === "Blocking";
  const opening = cue === "Stunned" || cue.endsWith("Recovery");
  const threat =
    distance <= 2.5 && (cue.endsWith("Wind-up") || cue.endsWith(" Active"));
  const breaker = threat && cue.startsWith("Guard break");
  const heavy = threat && cue.startsWith("Heavy");
  const tired = stamina < attacks.Light.cost;
  const risk = (100 - health) / 10;
  const reserve = stamina < 30 ? 10 : 0;

  add("Wait", tired && distance >= 3 ? 85 : 5, "Recover stamina at range");
  if (distance > 1.5 + 1e-8) {
    add("Approach", tired ? 0 : guarding ? 72 : 55, "Close the gap");
  }
  if (distance > 0) {
    const retreat =
      tired && distance < 3 ? 83 : breaker ? 80 : threat ? 52 : 12;
    add(
      "Retreat",
      retreat + risk,
      tired ? "Make room to recover" : "Reduce exposure",
    );
    add("Strafe", cue === "Dodging" ? 78 : 24, "Change the angle");
    if (stamina >= dodgeCost) {
      add(
        "Dodge",
        (breaker || heavy ? 105 : threat ? 70 : 8) + risk - reserve,
        breaker || heavy ? "Evade a dangerous strike" : "Avoid contact",
      );
    }
  }
  const guardCost = heavy ? attacks.Heavy.guardCost : attacks.Light.guardCost;
  const safeBlock = threat && !breaker && stamina > guardCost;
  add(
    "Block",
    safeBlock ? 93 + risk : 6,
    safeBlock ? "Absorb incoming strike" : "Guard front",
  );

  for (const attack of ["Light", "Heavy", "Guard break"] as const) {
    const move = attacks[attack];
    if (stamina < move.cost || distance > move.reach + 1e-8) continue;
    const lethal = !guarding && seen.health <= move.damage;
    const base =
      attack === "Guard break"
        ? guarding
          ? 96
          : 12
        : attack === "Heavy"
          ? opening
            ? 90
            : 46
          : 68;
    const penalty =
      (threat ? 42 : 0) +
      (guarding && attack !== "Guard break" ? 36 : 0) +
      (attack === "Heavy" ? risk + reserve : 0);
    const reason = lethal
      ? "Enough damage to finish"
      : attack === "Guard break"
        ? "Pressure the guard"
        : opening
          ? "Punish " + cue
          : attack === "Heavy"
            ? "Longer reach"
            : "Fast strike in reach";
    add(attack, base + (lethal ? 36 : 0) - penalty, reason);
  }
  return scores.sort((a, b) => b.score - a.score);
}

export class UtilityPolicy extends DecisionLoop {
  readonly name = "Utility";
  readonly exploration: number;
  private random: () => number;

  constructor(exploration = 0.05, seed?: number) {
    super();
    this.exploration = Number.isFinite(exploration)
      ? Math.min(1, Math.max(0, exploration))
      : 0;
    if (seed === undefined || !Number.isFinite(seed)) {
      this.random = Math.random;
    } else {
      let state = seed >>> 0;
      this.random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 2 ** 32;
      };
    }
  }

  decide(context: Context) {
    const scores = rank(context);
    const best = scores[0];
    const alternatives = scores
      .slice(1)
      .filter((item) => item.score >= best.score - 25);
    const explored =
      alternatives.length > 0 &&
      this.exploration > 0 &&
      this.random() < this.exploration;
    const pick = explored
      ? alternatives[Math.floor(this.random() * alternatives.length)]
      : best;
    return { tactic: pick.tactic, reason: pick.reason, scores, explored };
  }
}
