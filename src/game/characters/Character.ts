import { Mesh, Vector3 } from "@babylonjs/core";
import type { Arena } from "../Arena";

export type MovementBounds = ReturnType<Arena["getFighterBounds"]>;

export abstract class Character {
  protected mesh: Mesh;
  protected readonly walkSpeed = 4;
  protected readonly blockSpeed = 2;
  // Combined corner radii of the two 1-by-1 fighter meshes.
  private readonly opponentClearance = Math.SQRT2;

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

  protected moveBy(
    displacement: Vector3,
    bounds: MovementBounds,
    opponentPosition: Vector3,
  ) {
    const nextPosition = this.position.add(displacement);
    nextPosition.x = Math.max(bounds.minX, Math.min(bounds.maxX, nextPosition.x));
    nextPosition.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, nextPosition.z));

    this.position.copyFrom(this.stopAtOpponent(nextPosition, opponentPosition));
  }

  private stopAtOpponent(nextPosition: Vector3, opponentPosition: Vector3): Vector3 {
    const movement = nextPosition.subtract(this.position);
    const distance = movement.length();
    if (distance === 0) return this.position;
    movement.scaleInPlace(1 / distance);

    const toOpponent = opponentPosition.subtract(this.position);
    toOpponent.y = 0;
    const distanceToClosestPoint = Vector3.Dot(toOpponent, movement);
    const clearanceSquared = this.opponentClearance ** 2;
    const distanceFromPathSquared =
      toOpponent.lengthSquared() - distanceToClosestPoint ** 2;

    if (distanceToClosestPoint > 0 && distanceFromPathSquared < clearanceSquared) {
      // Stop where the movement path first meets the opponent's collision circle.
      const contactDistance =
        distanceToClosestPoint - Math.sqrt(clearanceSquared - distanceFromPathSquared);
      if (contactDistance < distance) {
        return this.position.add(movement.scale(Math.max(0, contactDistance)));
      }
    }

    return nextPosition;
  }

  takeDamage(amount: number) {
    if (amount <= 0 || !this.isAlive) return;

    this.currentHealth = Math.max(0, this.currentHealth - amount);
  }
}
