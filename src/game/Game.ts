import "@babylonjs/loaders/glTF/2.0";
import "@babylonjs/loaders/glTF/glTFFileLoader";
import { FixedPolicy } from "./ai/FixedPolicy";
import { UtilityPolicy } from "./ai/UtilityPolicy";
import { Combat, stepMs } from "./Combat";
import {
  type AbstractMesh,
  Engine,
  LoadAssetContainerAsync,
  FollowCamera,
  HemisphericLight,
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

  async start(onRoundEnd: (result: "win" | "loss" | "draw") => void) {
    const player = new Player(this.scene);

    const params = new URLSearchParams(window.location.search);
    const policy =
      params.get("ai") === "fixed"
        ? new FixedPolicy()
        : new UtilityPolicy(
            params.has("explore") ? Number(params.get("explore")) : undefined,
            params.has("seed") ? Number(params.get("seed")) : undefined,
          );
    const npc = new NPC(this.scene, policy);

    const asset = await LoadAssetContainerAsync(
      import.meta.env.BASE_URL + "models/fighter.glb",
      this.scene,
    );
    player.attachModel(asset);
    npc.attachModel(asset);
    const fill = new HemisphericLight("fighterFill", Vector3.Up(), this.scene);
    fill.intensity = 0.85;
    fill.groundColor.set(0.42, 0.44, 0.5);
    fill.includedOnlyMeshes = [
      ...player.target.getChildMeshes(),
      ...npc.target.getChildMeshes(),
    ];
    const camera = this.createFollowCamera(player.target);

    const arena = new Arena(this.scene);
    arena.create();

    const bounds = arena.getFighterBounds();

    /* ---------------------------- Movement controls --------------------------- */
    const inputMap: { [key: string]: boolean } = {};
    const combat = new Combat();
    const dashboard = document.createElement("pre");
    dashboard.id = "npc-dashboard";
    dashboard.hidden = true;
    document.body.append(dashboard);
    let elapsed = 0;
    let dodgePressed = false;

    this.scene.onKeyboardObservable.add((kbInfo) => {
      const key = kbInfo.event.key.toLowerCase();

      if (kbInfo.type === KeyboardEventTypes.KEYDOWN) {
        inputMap[key] = true;
        if (key === "v" && !kbInfo.event.repeat)
          dashboard.hidden = !dashboard.hidden;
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
      dashboard.remove();
      window.removeEventListener("resize", resizeView);
    });

    /* ------------------------- Render loop + movement ------------------------- */
    this.engine.runRenderLoop(() => {
      elapsed += this.engine.getDeltaTime();

      const x =
        (inputMap["d"] || inputMap["arrowright"] ? 1 : 0) -
        (inputMap["a"] || inputMap["arrowleft"] ? 1 : 0);

      const z =
        (inputMap["s"] || inputMap["arrowdown"] ? 1 : 0) -
        (inputMap["w"] || inputMap["arrowup"] ? 1 : 0);

      const direction = player.direction(x, z, camera);
      while (elapsed >= stepMs && player.isAlive && npc.isAlive) {
        combat.step(
          player,
          npc,
          {
            direction,
            dodge: dodgePressed,
            block: inputMap["f"],
            attack: inputMap["r"]
              ? "Guard break"
              : inputMap["e"]
                ? "Heavy"
                : inputMap[" "]
                  ? "Light"
                  : undefined,
          },
          npc.intent(player, combat.outcomes),
          bounds,
        );
        dodgePressed = false;
        elapsed -= stepMs;
      }
      player.updateAnimation();
      npc.updateAnimation();
      player.updateOutline();
      npc.updateOutline();

      if (!dashboard.hidden) {
        const { seen, time, tactic, last } = npc.policy;
        dashboard.textContent = [
          "NPC  /  " + policy.name.toUpperCase(),
          "State   " + (npc.action === "Ready" ? tactic : npc.action),
          seen
            ? "Sample  " + (time - seen.time) + " ms old"
            : "Waiting for first sample",
          seen
            ? "Player  " +
              seen.action +
              " · " +
              seen.distance.toFixed(2) +
              " units"
            : "",
          "",
          ...(last
            ? [
                (last.explored ? "Explored  " : "Selected  ") + last.tactic,
                last.reason,
                ...last.scores.map(
                  (item) =>
                    (item.tactic === last.tactic ? "› " : "  ") +
                    item.tactic.padEnd(14) +
                    item.score.toFixed(1),
                ),
                "",
              ]
            : []),
          "RECENT OBSERVED STRIKES",
          ...(seen?.events ?? []).map(
            (event) =>
              "#" +
              event.id +
              " " +
              event.actor +
              " " +
              event.attack +
              " · " +
              (event.interrupted ? "interrupted" : event.result) +
              " · " +
              event.damage,
          ),
        ].join("\n");
      }
      healthUI.update(player, npc, player.action, npc.action);
      this.scene.render();

      if (!player.isAlive || !npc.isAlive) {
        if (player.dying || npc.dying) return;
        roundEnded = true;
        this.engine.stopRenderLoop();
        onRoundEnd(player.isAlive ? "win" : npc.isAlive ? "loss" : "draw");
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
