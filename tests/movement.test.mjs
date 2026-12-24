import { test } from "node:test";
import assert from "node:assert/strict";
import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { Player } from "../src/game/characters/Player.ts";
import { NPC } from "../src/game/characters/NPC.ts";

const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
const camera = { getDirection: axis => axis.clone() };

function round(t) {
  const engine = new NullEngine();
  t.after(() => engine.dispose());
  const scene = new Scene(engine);
  const player = new Player(scene);
  const npc = new NPC(scene);
  const walk = (seconds, block = false, dodge = false) =>
    player.move(1, 0, seconds, bounds, camera, npc.position, dodge, block);
  return { player, npc, walk };
}

test("both fighters walk at 4 units/s and blocking halves speed", t => {
  const { player, npc, walk } = round(t);
  walk(0.25);
  npc.pursueAndAttackPlayer(player, 0.25, bounds);
  assert.equal(player.position.x, -1);
  assert.equal(npc.position.x, 1);
  walk(0.25, true);
  assert.equal(player.position.x, -0.5);
});

test("pursuit stops at melee distance and dodge cannot cross the NPC", t => {
  const { player, npc, walk } = round(t);
  npc.pursueAndAttackPlayer(player, 2, bounds);
  assert.equal(npc.position.x - player.position.x, 1.5);
  assert.equal(npc.action, "Preparing attack");
  npc.pursueAndAttackPlayer(player, 0.4, bounds);
  walk(0.25, false, true);
  assert.ok(Math.abs(npc.position.x - player.position.x - Math.SQRT2) < 1e-8);
  npc.pursueAndAttackPlayer(player, 0.25, bounds);
  assert.equal(player.health, 100);
});

test("either fighter stops at walls and at opponent contact", t => {
  const { player, npc } = round(t);
  for (const [fighter, other] of [[player, npc], [npc, player]]) {
    fighter.position.set(0, 1, 0);
    other.position.set(3, 1, 0);
    fighter.moveBy(new Vector3(10, 0, 0), bounds, other.position);
    assert.ok(Math.abs(fighter.position.x - (3 - Math.SQRT2)) < 1e-8);
    fighter.moveBy(new Vector3(-10, 0, 10), bounds, other.position);
    assert.equal(fighter.position.x, -5);
    assert.equal(fighter.position.z, 5);
  }
});

test("NPC closes distance, finishes a round and starts fresh", t => {
  const { player, npc } = round(t);
  for (let frame = 0; frame < 60 * 30 && player.isAlive; frame++) {
    npc.pursueAndAttackPlayer(player, 1 / 60, bounds);
  }
  assert.equal(player.action, "Defeated");
  assert.equal(npc.position.x - player.position.x, 1.5);
  const next = round(t);
  assert.equal(next.player.health, 100);
  assert.equal(next.npc.action, "Ready");
  assert.equal(next.npc.position.x, 2);
});
