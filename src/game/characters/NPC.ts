import { stepMs, type Intent } from "../Combat.ts";
import { MeshBuilder, type Scene } from "@babylonjs/core";
import { Character } from "./Character.ts";
import type { Player } from "./Player";

export class NPC extends Character {
  private readonly chaseStopDistance = 1.5;
  constructor(scene: Scene) {
    const mesh = MeshBuilder.CreateBox(
      "npc",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    mesh.position.set(2, 1, 0);

    super(mesh);
  }

  intent(player: Player): Intent {
    const direction = player.position.subtract(this.position);
    const remaining = direction.length() - this.chaseStopDistance;
    if (remaining <= 1e-8) return { attack: "Light" };
    const step = (this.walkSpeed * stepMs) / 1000;
    return {
      direction: direction.normalize().scale(Math.min(1, remaining / step)),
    };
  }
}
