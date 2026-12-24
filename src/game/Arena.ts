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

  private width = 16;
  private depth = 16;
  private wallThickness = 0.5;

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
      { width: this.width, height: this.depth },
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

    const halfWidth = this.width / 2;
    const halfDepth = this.depth / 2;
    const walls = [
      {
        name: "north",
        width: this.width,
        depth: this.wallThickness,
        x: 0,
        z: halfDepth,
      },
      {
        name: "south",
        width: this.width,
        depth: this.wallThickness,
        x: 0,
        z: -halfDepth,
      },
      {
        name: "east",
        width: this.wallThickness,
        depth: this.depth,
        x: halfWidth,
        z: 0,
      },
      {
        name: "west",
        width: this.wallThickness,
        depth: this.depth,
        x: -halfWidth,
        z: 0,
      },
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

  getFighterBounds() {
    const margin = this.wallThickness / 2 + 0.5;

    return {
      minX: -this.width / 2 + margin,
      maxX: this.width / 2 - margin,
      minZ: -this.depth / 2 + margin,
      maxZ: this.depth / 2 - margin,
    };
  }
}
