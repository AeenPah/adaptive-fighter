import { MeshBuilder, Vector3, type Mesh, type Scene } from "@babylonjs/core";

export class NPC {
  private mesh: Mesh;

  constructor(scene: Scene) {
    this.mesh = MeshBuilder.CreateBox(
      "npc",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    this.mesh.position.set(2, 1, 0);
  }

  get position(): Vector3 {
    return this.mesh.position;
  }

  faceTarget(targetPosition: Vector3) {
    const direction = targetPosition.subtract(this.mesh.position);

    this.mesh.rotation.y = Math.atan2(direction.x, direction.z);
  }
}
