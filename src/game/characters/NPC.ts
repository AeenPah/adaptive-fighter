import { MeshBuilder, type Scene } from "@babylonjs/core";
import { Character } from "./Character";

export class NPC extends Character {
  constructor(scene: Scene) {
    const mesh = MeshBuilder.CreateBox(
      "npc",
      { height: 2, width: 1, depth: 1 },
      scene,
    );

    mesh.position.set(2, 1, 0);

    super(mesh);
  }
}
