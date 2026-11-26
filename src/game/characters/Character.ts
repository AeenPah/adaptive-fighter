import { Mesh, Vector3 } from "@babylonjs/core";

export abstract class Character {
  protected mesh: Mesh;
  protected speed = 5;

  protected maxHealth = 100;
  protected currentHealth = 100;

  constructor(mesh: Mesh) {
    this.mesh = mesh;
  }

  get position(): Vector3 {
    return this.mesh.position;
  }

  get target() {
    return this.mesh;
  }

  get health() {
    return this.currentHealth;
  }

  get isAlive() {
    return this.currentHealth > 0;
  }

  faceTarget(targetPosition: Vector3) {
    const direction = targetPosition.subtract(this.mesh.position);

    if (direction.lengthSquared() === 0) return;

    this.mesh.rotation.y = Math.atan2(direction.x, direction.z);
  }

  takeDamage(amount: number) {
    if (amount <= 0 || !this.isAlive) return;

    this.currentHealth = Math.max(0, this.currentHealth - amount);
  }
}
