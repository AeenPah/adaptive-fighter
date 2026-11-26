import {
  Color3,
  DirectionalLight,
  MeshBuilder,
  ShadowGenerator,
  StandardMaterial,
  Vector3,
  type Scene,
} from "@babylonjs/core";

export class Arena {
  private scene: Scene;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  create() {
    this.createFloor();
    this.createWalls();
    this.createLighting();
  }

  private createFloor() {
    const ground = MeshBuilder.CreateGround(
      "ground",
      { width: 16, height: 16 },
      this.scene,
    );

    const material = new StandardMaterial("floorMaterial", this.scene);

    material.diffuseColor = new Color3(0.18, 0.2, 0.25);

    ground.material = material;
    ground.receiveShadows = true;
  }

  private createWalls() {
    const material = new StandardMaterial("wallMaterial", this.scene);

    material.diffuseColor = new Color3(0.12, 0.14, 0.19);

    const walls = [
      { name: "north", width: 16, depth: 0.5, x: 0, z: 8 },
      { name: "south", width: 16, depth: 0.5, x: 0, z: -8 },
      { name: "east", width: 0.5, depth: 16, x: 8, z: 0 },
      { name: "west", width: 0.5, depth: 16, x: -8, z: 0 },
    ];

    walls.forEach((wall) => {
      const mesh = MeshBuilder.CreateBox(
        wall.name,
        {
          width: wall.width,
          height: 1.2,
          depth: wall.depth,
        },
        this.scene,
      );

      mesh.position.set(wall.x, 0.6, wall.z);
      mesh.material = material;
    });
  }

  private createLighting(): ShadowGenerator {
    const light = new DirectionalLight(
      "directionalLight",
      new Vector3(-1, -2, 1),
      this.scene,
    );

    light.position = new Vector3(10, 15, -10);
    light.intensity = 1.2;

    const shadowGenerator = new ShadowGenerator(1024, light);
    shadowGenerator.useBlurExponentialShadowMap = true;

    return shadowGenerator;
  }
}
