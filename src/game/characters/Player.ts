import {
  Camera,
  Color3,
  MeshBuilder,
  StandardMaterial,
  Vector3,
  type Scene,
} from "@babylonjs/core";
import type { Arena } from "../Arena";
import { Character } from "./Character";

export class Player extends Character {
  private attackRange = 2;
  private attackDamage = 20;
  private attackCooldown = 0.8;
  private attackCooldownRemaining = 0;
  // Combined corner radii of the two 1-by-1 fighter meshes.
  private readonly opponentClearance = Math.SQRT2;

  constructor(scene: Scene) {
    const mesh = MeshBuilder.CreateBox(
      "player",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    mesh.position.set(-2, 1, 0);

    const material = new StandardMaterial("playerMaterial", scene);
    material.diffuseColor = Color3.Red();
    mesh.material = material;

    super(mesh);
  }

  move(
    x: number,
    z: number,
    deltaTime: number,
    bounds: ReturnType<Arena["getPlayerBounds"]>,
    camera: Camera,
    opponentPosition: Vector3,
  ) {
    const forward = camera.getDirection(Vector3.Forward());
    forward.y = 0;
    forward.normalize();

    const right = camera.getDirection(Vector3.Right());
    right.y = 0;
    right.normalize();

    const direction = forward.scale(-z).add(right.scale(x));
    direction.normalize();

    const nextPosition = this.position.add(direction.scale(this.speed * deltaTime));
    nextPosition.x = Math.max(bounds.minX, Math.min(bounds.maxX, nextPosition.x));
    nextPosition.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, nextPosition.z));

    const movement = nextPosition.subtract(this.position);
    const distance = movement.length();
    if (distance === 0) return;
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
        this.position.addInPlace(movement.scale(Math.max(0, contactDistance)));
        return;
      }
    }

    this.position.copyFrom(nextPosition);
  }

  updateAttackCooldown(deltaTime: number) {
    this.attackCooldownRemaining = Math.max(0, this.attackCooldownRemaining - deltaTime);
  }

  attack(target: Character) {
    if (this.attackCooldownRemaining > 0) return;

    const distance = Vector3.Distance(this.position, target.position);

    if (distance > this.attackRange) return;

    target.takeDamage(this.attackDamage);
    this.attackCooldownRemaining = this.attackCooldown;
  }
}
