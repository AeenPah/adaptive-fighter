import { MeshBuilder, type Scene } from "@babylonjs/core";
import { Character } from "./Character";

export class NPC extends Character {
  private readonly chaseSpeed = 1.25;
  private readonly fightingDistance = 1.5;
  private readonly attackDamage = 10;
  private readonly attackCooldown = 1.2;
  private attackCooldownRemaining = 0;

  constructor(scene: Scene) {
    const mesh = MeshBuilder.CreateBox(
      "npc",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    mesh.position.set(2, 1, 0);

    super(mesh);
  }

  pursueAndAttackPlayer(player: Character, deltaTime: number) {
    if (!this.isAlive || !player.isAlive) return;

    this.attackCooldownRemaining = Math.max(0, this.attackCooldownRemaining - deltaTime);
    this.faceTarget(player.position);

    const direction = player.position.subtract(this.position);
    direction.y = 0;
    const distance = direction.length();

    if (distance > this.fightingDistance) {
      const distanceToRange = distance - this.fightingDistance;
      const step = Math.min(this.chaseSpeed * deltaTime, distanceToRange);
      this.position.addInPlace(direction.scale(step / distance));
      if (step < distanceToRange) return;
    }

    if (this.attackCooldownRemaining > 0) return;
    player.takeDamage(this.attackDamage);
    this.attackCooldownRemaining = this.attackCooldown;
  }
}
