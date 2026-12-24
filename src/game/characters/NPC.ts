import { MeshBuilder, type Scene } from "@babylonjs/core";
import { Character, type MovementBounds } from "./Character.ts";
import type { Player } from "./Player";

export class NPC extends Character {
  private readonly chaseStopDistance = 1.5;
  private readonly hitRange = 1.65;
  private readonly attackWindUp = 0.55;
  private readonly attackDisplayTime = 0.2;
  private readonly attackDamage = 10;
  private readonly attackCooldown = 1.2;
  private attackCooldownRemaining = 0;
  private windUpRemaining = 0;

  constructor(scene: Scene) {
    const mesh = MeshBuilder.CreateBox(
      "npc",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    mesh.position.set(2, 1, 0);

    super(mesh);
  }

  get action() {
    if (!this.isAlive) return "Defeated";
    if (this.windUpRemaining > 0) return "Preparing attack";
    if (this.attackCooldownRemaining > this.attackCooldown - this.attackDisplayTime) {
      return "Attacking";
    }
    return "Ready";
  }

  pursueAndAttackPlayer(player: Player, deltaTime: number, bounds: MovementBounds) {
    if (!this.isAlive || !player.isAlive) return;

    this.attackCooldownRemaining = Math.max(0, this.attackCooldownRemaining - deltaTime);
    this.faceTarget(player.position);

    const direction = player.position.subtract(this.position);
    direction.y = 0;
    const distance = direction.length();

    if (this.windUpRemaining > 0) {
      this.windUpRemaining = Math.max(0, this.windUpRemaining - deltaTime);
      if (this.windUpRemaining === 0) {
        if (distance <= this.hitRange) player.receiveAttack(this.attackDamage, this.position);
        this.attackCooldownRemaining = this.attackCooldown;
      }
      return;
    }

    if (distance > this.chaseStopDistance) {
      const distanceToStop = distance - this.chaseStopDistance;
      const step = Math.min(this.walkSpeed * deltaTime, distanceToStop);
      this.moveBy(direction.scale(step / distance), bounds, player.position);
      if (step < distanceToStop) return;
    }

    if (this.attackCooldownRemaining > 0) return;
    this.windUpRemaining = this.attackWindUp;
  }
}
