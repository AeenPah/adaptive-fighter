import {
  Color3,
  MeshBuilder,
  StandardMaterial,
  Vector3,
  type Mesh,
  type Scene,
} from "@babylonjs/core";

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

  move(x: number, z: number, deltaTime: number) {
    // if (
    //   !Number.isFinite(x) ||
    //   !Number.isFinite(z) ||
    //   !Number.isFinite(deltaTime)
    // )
    //   return;

    const direction = new Vector3(x, 0, z).normalize();

    this.mesh.position.addInPlace(direction.scale(this.speed * deltaTime));

    this.mesh.position.x = Math.max(-7.5, Math.min(7.5, this.mesh.position.x));
    this.mesh.position.z = Math.max(-7.5, Math.min(7.5, this.mesh.position.z));
  }

  get position(): Vector3 {
    return this.mesh.position;
  }
}
