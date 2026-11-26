import {
  ArcRotateCamera,
  Engine,
  KeyboardEventTypes,
  MeshBuilder,
  Scene,
  Vector3,
} from "@babylonjs/core";
import { Arena } from "./Arena";
import { Player } from "./characters/Player";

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

    const bound = arena.getPlayerBounds();

    // Player
    const player = new Player(this.scene);

    // npc
    const npc = MeshBuilder.CreateBox(
      "npc",
      { height: 1, width: 1, depth: 1 },
      this.scene,
    );
    npc.position.x = 2;

    /* ---------------------------- Movement controls --------------------------- */
    const inputMap: { [key: string]: boolean } = {};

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
      const deltaTime = this.engine.getDeltaTime() / 1000;

      const x =
        (inputMap["d"] || inputMap["arrowright"] ? 1 : 0) -
        (inputMap["a"] || inputMap["arrowleft"] ? 1 : 0);

      const z =
        (inputMap["s"] || inputMap["arrowdown"] ? 1 : 0) -
        (inputMap["w"] || inputMap["arrowup"] ? 1 : 0);

      player.move(x, z, deltaTime, bound);
      player.faceTarget(npc.position);

      this.scene.render();
    });
  }
}
