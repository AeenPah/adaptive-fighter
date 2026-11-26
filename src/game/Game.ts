import {
  ArcRotateCamera,
  Engine,
  KeyboardEventTypes,
  MeshBuilder,
  Scene,
  Vector3,
} from "@babylonjs/core";
import { Arena } from "./Arena";

export class Game {
  canvas: HTMLCanvasElement;
  engine: Engine;
  scene: Scene;

  constructor(canvasId: string) {
    const canvas = document.querySelector<HTMLCanvasElement>(`#${canvasId}`);

    if (!canvas) throw new Error(`Canvas with id "${canvasId}" not found.`);

    this.canvas = canvas;

    this.engine = new Engine(this.canvas, true);
    this.scene = new Scene(this.engine);
  }

  start() {
    // Camera
    const camera = new ArcRotateCamera(
      "camera",
      -Math.PI / 2,
      Math.PI / 3,
      10,
      Vector3.Zero(),
      this.scene,
    );

    camera.attachControl(this.canvas, true);

    const arena = new Arena(this.scene);
    arena.create();

    // Player
    const player = MeshBuilder.CreateBox(
      "player",
      { height: 2, width: 1, depth: 1 },
      this.scene,
    );
    player.position.x = -2;

    // npc
    const npc = MeshBuilder.CreateBox(
      "npc",
      { height: 1, width: 1, depth: 1 },
      this.scene,
    );
    npc.position.x = 2;

    /* ---------------------------- Movement controls --------------------------- */
    const inputMap: { [key: string]: boolean } = {};
    const speed = 0.1;

    this.scene.onKeyboardObservable.add((kbInfo) => {
      const key = kbInfo.event.key.toLowerCase();

      if (kbInfo.type === KeyboardEventTypes.KEYDOWN) {
        inputMap[key] = true;
      } else if (kbInfo.type === KeyboardEventTypes.KEYUP) {
        inputMap[key] = false;
      }
    });

    /* ------------------------- Render loop + movement ------------------------- */
    this.engine.runRenderLoop(() => {
      // Forward / Backward
      if (inputMap["w"] || inputMap["arrowup"]) {
        player.position.z -= speed;
      }
      if (inputMap["s"] || inputMap["arrowdown"]) {
        player.position.z += speed;
      }

      // Left / Right
      if (inputMap["a"] || inputMap["arrowleft"]) {
        player.position.x -= speed;
      }
      if (inputMap["d"] || inputMap["arrowright"]) {
        player.position.x += speed;
      }

      this.scene.render();
    });
  }
}
