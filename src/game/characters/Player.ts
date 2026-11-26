import {
  Camera,
  Color3,
  MeshBuilder,
  StandardMaterial,
  Vector3,
  type Mesh,
  type Scene,
} from "@babylonjs/core";
import type { Arena } from "../Arena";

export class Player {
  private mesh: Mesh;
  private speed = 5;

  constructor(scene: Scene) {
    this.mesh = MeshBuilder.CreateBox(
      "player",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    this.mesh.position.set(-2, 1, 0);

    const material = new StandardMaterial("playerMaterial", scene);
    material.diffuseColor = Color3.Red();
    this.mesh.material = material;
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
  }

  get position(): Vector3 {
    return this.mesh.position;
  }

  get target(): Mesh {
    return this.mesh;
  }

  faceTarget(targetPosition: Vector3) {
    const direction = targetPosition.subtract(this.mesh.position);

    this.mesh.rotation.y = Math.atan2(direction.x, direction.z);
  }
}
