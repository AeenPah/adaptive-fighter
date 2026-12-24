import { Camera, Mesh, Vector3, type Scene } from "@babylonjs/core";
import { Character } from "./Character.ts";

export class Player extends Character {
  constructor(scene: Scene) {
    const mesh = new Mesh("player", scene);
    mesh.position.set(-2, 1, 0);

    super(mesh);
  }

  direction(x: number, z: number, camera: Camera) {
    const forward = camera.getDirection(Vector3.Forward());
    forward.y = 0;
    forward.normalize();

    const right = camera.getDirection(Vector3.Right());
    right.y = 0;
    right.normalize();

    const direction = forward.scale(-z).add(right.scale(x));
    return direction.normalize();
  }
}
