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
  ) {
    const forward = camera.getDirection(Vector3.Forward());
    forward.y = 0;
    forward.normalize();

    const right = camera.getDirection(Vector3.Right());
    right.y = 0;
    right.normalize();

    const direction = forward.scale(-z).add(right.scale(x));
    direction.normalize();

    this.mesh.position.addInPlace(direction.scale(this.speed * deltaTime));

    this.mesh.position.z = Math.max(
      bounds.minZ,
      Math.min(bounds.maxZ, this.mesh.position.z),
    );

    this.mesh.position.x = Math.max(
      bounds.minX,
      Math.min(bounds.maxX, this.mesh.position.x),
    );
  }

  update(deltaTime: number) {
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
