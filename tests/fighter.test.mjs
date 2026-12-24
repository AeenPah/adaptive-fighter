import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  NullEngine,
  Scene,
  LoadAssetContainerAsync,
  Vector3,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF/2.0/index.js";
import "@babylonjs/loaders/glTF/glTFFileLoader.js";
import { Player } from "../src/game/characters/Player.ts";
import { NPC } from "../src/game/characters/NPC.ts";

test("fighter instances have independent rigs, materials and animation playback", async (t) => {
  const engine = new NullEngine();
  t.after(() => engine.dispose());
  const scene = new Scene(engine);
  const data = await readFile(
    new URL("../public/models/fighter.glb", import.meta.url),
  );
  const asset = await LoadAssetContainerAsync(new Uint8Array(data), scene, {
    pluginExtension: ".glb",
  });
  const player = new Player(scene),
    npc = new NPC(scene);
  player.attachModel(asset);
  npc.attachModel(asset);
  const robe = (f) => f.target.getChildMeshes().find((m) => m.name === "Robe");
  assert.notEqual(robe(player).skeleton, robe(npc).skeleton);
  assert.notDeepEqual(
    robe(player).material.albedoColor,
    robe(npc).material.albedoColor,
  );
  const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
  player.advance({ attack: "Light" }, npc.position, bounds, () => 1);
  npc.advance(
    { direction: Vector3.Right(), dodge: true },
    player.position,
    bounds,
    () => 2,
  );
  player.updateAnimation();
  npc.updateAnimation();
  const playing = () =>
    scene.animationGroups
      .filter((g) => g.isPlaying)
      .map((g) => g.name)
      .sort();
  assert.deepEqual(playing(), ["DodgeBackward", "LightAttack"]);
});
