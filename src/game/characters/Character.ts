import { Mesh, Vector3 } from "@babylonjs/core";

export abstract class Character {
  protected mesh: Mesh;
  protected speed = 5;

  constructor(mesh: Mesh) {
    this.mesh = mesh;
  }

  get position(): Vector3 {
    return this.mesh.position;
  }

  get target() {
    return this.mesh;
  }

  faceTarget(targetPosition: Vector3) {
    const direction = targetPosition.subtract(this.mesh.position);

    if (direction.lengthSquared() === 0) return;

    this.mesh.rotation.y = Math.atan2(direction.x, direction.z);
  }
}
