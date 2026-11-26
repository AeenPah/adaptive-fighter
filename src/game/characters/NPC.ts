import { MeshBuilder, type Scene } from "@babylonjs/core";
import { Character } from "./Character";

export class NPC extends Character {
  private fightingDistance = 2.5;

  constructor(scene: Scene) {
    const mesh = MeshBuilder.CreateBox(
      "npc",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    mesh.position.set(2, 1, 0);

    super(mesh);
  }

  moveTowardsPlayer(player: Character, deltaTime: number) {
    const direction = player.position.subtract(this.position);
    direction.y = 0;

    const distance = direction.length();

    this.faceTarget(player.position);

    if (distance <= this.fightingDistance) return;

    direction.normalize();

    this.position.addInPlace(direction.scale(this.speed * deltaTime));
  }
}
