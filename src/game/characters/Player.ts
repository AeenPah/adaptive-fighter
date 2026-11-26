import {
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
  ) {
    // if (
    //   !Number.isFinite(x) ||
    //   !Number.isFinite(z) ||
    //   !Number.isFinite(deltaTime)
    // )
    //   return;

    const direction = new Vector3(x, 0, z).normalize();

    this.mesh.position.addInPlace(direction.scale(this.speed * deltaTime));

    this.mesh.position.x = Math.max(
      bounds.minX,
      Math.min(bounds.maxX, this.mesh.position.x),
    );

    this.mesh.position.z = Math.max(
      bounds.minZ,
      Math.min(bounds.maxZ, this.mesh.position.z),
    );
  }

  get position(): Vector3 {
    return this.mesh.position;
  }

  faceTarget(targetPosition: Vector3) {
    const direction = targetPosition.subtract(this.mesh.position);

    this.mesh.rotation.y = Math.atan2(direction.x, direction.z);
  }
}
