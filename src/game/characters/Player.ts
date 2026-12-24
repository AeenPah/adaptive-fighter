import {
  Camera,
  Color3,
  MeshBuilder,
  StandardMaterial,
  Vector3,
  type Scene,
} from "@babylonjs/core";
import { Character, type MovementBounds } from "./Character.ts";

export class Player extends Character {
  private readonly attackRange = 2;
  private readonly attackDamage = 20;
  private readonly attackCooldown = 0.8;
  private readonly attackDisplayTime = 0.2;
  private readonly dodgeDuration = 0.25;
  private readonly dodgeCooldown = 1;
  private readonly dodgeSpeed = 11;
  private readonly blockDamageMultiplier = 0.3;
  private attackCooldownRemaining = 0;
  private dodgeTimeRemaining = 0;
  private dodgeCooldownRemaining = 0;
  private readonly dodgeDirection = Vector3.Zero();
  private isDodging = false;
  private isBlocking = false;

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
    bounds: MovementBounds,
    camera: Camera,
    opponentPosition: Vector3,
    dodgePressed: boolean,
    blockHeld: boolean,
  ) {
    const forward = camera.getDirection(Vector3.Forward());
    forward.y = 0;
    forward.normalize();

    const right = camera.getDirection(Vector3.Right());
    right.y = 0;
    right.normalize();

    const direction = forward.scale(-z).add(right.scale(x));
    direction.normalize();

    if (dodgePressed && this.dodgeCooldownRemaining === 0 && direction.lengthSquared() > 0) {
      this.dodgeDirection.copyFrom(direction);
      this.dodgeTimeRemaining = this.dodgeDuration;
      this.dodgeCooldownRemaining = this.dodgeCooldown;
    }

    this.isDodging = this.dodgeTimeRemaining > 0;
    this.isBlocking = blockHeld && !this.isDodging;
    const dodgeTime = Math.min(deltaTime, this.dodgeTimeRemaining);
    this.dodgeTimeRemaining -= dodgeTime;

    const speed = this.isBlocking ? this.blockSpeed : this.walkSpeed;
    const displacement = this.isDodging
      ? this.dodgeDirection.scale(this.dodgeSpeed * dodgeTime)
      : direction.scale(speed * deltaTime);
    this.moveBy(displacement, bounds, opponentPosition);
  }

  updateCombatCooldowns(deltaTime: number) {
    this.attackCooldownRemaining = Math.max(0, this.attackCooldownRemaining - deltaTime);
    this.dodgeCooldownRemaining = Math.max(0, this.dodgeCooldownRemaining - deltaTime);
  }

  get action() {
    if (!this.isAlive) return "Defeated";
    if (this.isDodging) return "Dodging";
    if (this.isBlocking) return "Blocking";
    if (this.attackCooldownRemaining > this.attackCooldown - this.attackDisplayTime) {
      return "Attacking";
    }
    return "Ready";
  }

  receiveAttack(amount: number, attackerPosition: Vector3) {
    if (this.isDodging) return;

    const yaw = this.mesh.rotation.y;
    const facingAttacker =
      Math.sin(yaw) * (attackerPosition.x - this.position.x) +
      Math.cos(yaw) * (attackerPosition.z - this.position.z) > 0;
    const damage = this.isBlocking && facingAttacker ? amount * this.blockDamageMultiplier : amount;
    this.takeDamage(damage);
  }

  attack(target: Character) {
    if (this.isDodging || this.isBlocking || this.attackCooldownRemaining > 0 || !target.isAlive) return;

    const distance = Vector3.Distance(this.position, target.position);

    if (distance > this.attackRange) return;

    target.takeDamage(this.attackDamage);
    this.attackCooldownRemaining = this.attackCooldown;
  }
}
