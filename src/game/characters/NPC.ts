import type { DecisionLoop } from "../ai/DecisionLoop.ts";
import { UtilityPolicy } from "../ai/UtilityPolicy.ts";
import { stepMs, type Intent, type Outcome } from "../Combat.ts";
import { Vector3, MeshBuilder, type Scene } from "@babylonjs/core";
import { Character } from "./Character.ts";
import type { Player } from "./Player";

export class NPC extends Character {
  readonly policy: DecisionLoop;

  constructor(scene: Scene, policy: DecisionLoop = new UtilityPolicy()) {
    const mesh = MeshBuilder.CreateBox(
      "npc",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    mesh.position.set(2, 1, 0);

    super(mesh);
    this.policy = policy;
  }

  intent(player: Player, events: readonly Outcome[] = []): Intent {
    if (!this.isAlive || !player.isAlive) return {};
    this.policy.update(
      {
        x: player.position.x,
        z: player.position.z,
        action: player.action,
        health: player.health,
        stamina: player.stamina,
      },
      {
        x: this.position.x,
        z: this.position.z,
        stamina: this.stamina,
        health: this.health,
        free: this.canAct,
      },
      events,
    );

    const { seen, tactic } = this.policy;
    if (!seen || !this.canAct) return {};
    const direction = new Vector3(
      seen.x - this.position.x,
      0,
      seen.z - this.position.z,
    );
    const distance = direction.length();
    direction.normalize();
    switch (tactic) {
      case "Wait":
        return {};
      case "Block":
        return { block: true };
      case "Dodge":
        return { dodge: true, direction: direction.negate() };
      case "Retreat":
        return { direction: direction.negate() };
      case "Strafe":
        return { direction: new Vector3(-direction.z, 0, direction.x) };
      case "Approach": {
        const step = (this.walkSpeed * stepMs) / 1000;
        return {
          direction: direction.scale(
            Math.max(0, Math.min(1, (distance - 1.5) / step)),
          ),
        };
      }
      default:
        return { attack: tactic };
    }
  }
}
