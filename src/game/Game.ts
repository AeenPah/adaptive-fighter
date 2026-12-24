import {
  type AbstractMesh,
  Engine,
  FollowCamera,
  KeyboardEventTypes,
  Scene,
  Vector3,
} from "@babylonjs/core";
import { Arena } from "./Arena";
import { Player } from "./characters/Player";
import { NPC } from "./characters/NPC";
import { HealthUI } from "./UI/HealthUI";

export class Game {
  readonly canvas: HTMLCanvasElement;
  private readonly engine: Engine;
  private readonly scene: Scene;

  constructor(canvasId: string) {
    const canvas = document.querySelector<HTMLCanvasElement>(`#${canvasId}`);

    if (!canvas) throw new Error(`Canvas with id "${canvasId}" not found.`);

    this.canvas = canvas;

    this.engine = new Engine(this.canvas, true);
    this.scene = new Scene(this.engine);
  }

  start(onRoundEnd: (playerWon: boolean) => void) {
    const player = new Player(this.scene);

    const npc = new NPC(this.scene);

    const camera = this.createFollowCamera(player.target);

    const arena = new Arena(this.scene);
    arena.create();

    const bounds = arena.getFighterBounds();

    /* ---------------------------- Movement controls --------------------------- */
    const inputMap: { [key: string]: boolean } = {};
    let dodgePressed = false;

    this.scene.onKeyboardObservable.add((kbInfo) => {
      const key = kbInfo.event.key.toLowerCase();

      if (kbInfo.type === KeyboardEventTypes.KEYDOWN) {
        inputMap[key] = true;
        if (key === "shift" && !kbInfo.event.repeat) dodgePressed = true;
      } else if (kbInfo.type === KeyboardEventTypes.KEYUP) {
        inputMap[key] = false;
      }
    });

    /* ----------------------------------- UI ----------------------------------- */
    const healthUI = new HealthUI(this.scene);
    let roundEnded = false;

    const resizeView = () => {
      this.engine.resize();
      if (roundEnded) this.scene.render();
    };

    window.addEventListener("resize", resizeView);
    this.scene.onDisposeObservable.addOnce(() => {
      window.removeEventListener("resize", resizeView);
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

      const blockHeld = inputMap["f"] === true;

      player.updateCombatCooldowns(deltaTime);
      player.move(
        x,
        z,
        deltaTime,
        bounds,
        camera,
        npc.position,
        dodgePressed,
        blockHeld,
      );
      dodgePressed = false;
      player.faceTarget(npc.position);

      if (inputMap[" "]) {
        player.attack(npc);
      }

      npc.pursueAndAttackPlayer(player, deltaTime, bounds);

      healthUI.update(player, npc, player.action, npc.action);
      this.scene.render();

      if (!player.isAlive || !npc.isAlive) {
        roundEnded = true;
        this.engine.stopRenderLoop();
        onRoundEnd(player.isAlive);
      }
    });
  }

  dispose() {
    this.engine.dispose();
  }

  private createFollowCamera(target: AbstractMesh) {
    const camera = new FollowCamera(
      "camera",
      new Vector3(0, 4, -8),
      this.scene,
    );

    camera.lockedTarget = target;
    camera.radius = 8;
    camera.heightOffset = 4;
    camera.rotationOffset = 180;

    camera.cameraAcceleration = 0.05;
    camera.maxCameraSpeed = 10;

    // Arrow keys are reserved for player movement.
    camera.inputs.remove(camera.inputs.attached.keyboard);
    camera.attachControl(true);

    return camera;
  }
}
