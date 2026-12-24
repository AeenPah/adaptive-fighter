import { Combat, attacks, stepMs } from "../src/game/Combat.ts";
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
  const combat = new Combat();
  function tick(ms, first = {}, second = {}) {
    for (let i = 0; i < ms; i += stepMs) {
      combat.step(player, npc, first, second === "auto" ? npc.intent(player) : second, bounds);
    }
  }
  return { player, npc, tick, events: combat.outcomes };
}

test("both fighters walk at 4 units/s and blocking halves speed", t => {
  const { player, npc, tick } = round(t);
  tick(250, { direction: player.direction(1, 0, camera) }, { direction: Vector3.Left() });
  assert.ok(Math.abs(player.position.x + 1) < 1e-8);
  assert.ok(Math.abs(npc.position.x - 1) < 1e-8);
  tick(250, { direction: Vector3.Right(), block: true });
  assert.ok(Math.abs(player.position.x + 0.5) < 1e-8);
});

test("pursuit stops at melee distance and dodge cannot cross the NPC", t => {
  const { player, npc, tick, events } = round(t);
  tick(800, {}, "auto");
  assert.ok(Math.abs(npc.position.x - player.position.x - 1.5) < 1e-8);
  assert.equal(npc.action, "Light Wind-up");
  tick(250, { direction: Vector3.Right(), dodge: true }, "auto");
  assert.ok(Math.abs(npc.position.x - player.position.x - Math.SQRT2) < 1e-8);
  assert.equal(events[0].result, "dodge");
  assert.equal(player.health, 100);
});

test("either fighter stops at walls and at opponent contact", t => {
  const { player, npc, tick } = round(t);
  for (const [fighter, other] of [[player, npc], [npc, player]]) {
    fighter.position.set(0, 1, 0);
    other.position.set(3, 1, 0);
    const move = direction => tick(3000, fighter === player ? { direction } : {},
      fighter === npc ? { direction } : {});
    move(Vector3.Right());
    assert.ok(Math.abs(fighter.position.x - (3 - Math.SQRT2)) < 1e-8);
    move(new Vector3(-1, 0, 1).normalize());
    assert.equal(fighter.position.x, -5);
    assert.equal(fighter.position.z, 5);
  }
});

test("NPC closes distance, finishes a round and starts fresh", t => {
  const { player, tick, events } = round(t);
  tick(30000, {}, "auto");
  assert.equal(player.action, "Defeated");
  assert.equal(events.length, 13);
  assert.equal(events.at(-1).damage, 4);
  const next = round(t);
  assert.equal(next.player.health, 100);
  assert.equal(next.npc.action, "Ready");
  assert.deepEqual(next.events, []);
});

for (const [attack, move] of Object.entries(attacks)) {
  test(attack + " respects reach, timing, recovery and symmetry", t => {
    for (const swap of [false, true]) {
      for (const extra of [0, 0.001]) {
        const { player, npc, tick, events } = round(t);
        player.position.x = 0;
        npc.position.x = move.reach + extra;
        const actor = swap ? npc : player;
        const advance = ms => tick(ms, swap ? {} : { attack }, swap ? { attack } : {});
        advance(move.windup - stepMs);
        assert.equal(events.length, 0);
        advance(stepMs);
        assert.equal(events.length, extra ? 0 : 1);
        advance(move.active + move.recovery);
        assert.equal(actor.action, "Ready");
        assert.equal(actor.stamina, 100 - move.cost);
        assert.deepEqual(events, [{ id: 1, attack, actor: actor.target.name,
          result: extra ? "miss" : "hit", damage: extra ? 0 : move.damage }]);
        advance(stepMs);
        assert.equal(actor.action, attack + " Wind-up");
      }
    }
  });
}

test("active strikes lock facing and can connect late", t => {
  const { player, npc, tick, events } = round(t);
  tick(350, { attack: "Light" });
  npc.position.x = player.position.x - 1.5;
  tick(50);
  assert.equal(events.length, 0);
  npc.position.x = player.position.x + 1.5;
  tick(50);
  assert.equal(events[0].result, "hit");
});

test("light interrupts heavy exactly once and stun prevents actions", t => {
  const { npc, tick, events } = round(t);
  npc.position.x = -0.5;
  tick(350, { attack: "Light" }, { attack: "Heavy" });
  assert.equal(npc.action, "Stunned");
  tick(250, {}, { attack: "Light", direction: Vector3.Left() });
  assert.equal(npc.action, "Ready");
  assert.equal(npc.position.x, -0.35);
  tick(1000);
  assert.deepEqual(events.map(e => [e.id, e.result, e.interrupted]), [
    [1, "hit", undefined], [2, "miss", true],
  ]);
});

test("simultaneous lethal hits resolve together", t => {
  const { player, npc, tick, events } = round(t);
  npc.position.x = -0.5;
  player.currentHealth = npc.currentHealth = 3;
  tick(500, { attack: "Light" }, { attack: "Light" });
  assert.equal(player.health + npc.health, 0);
  assert.deepEqual(events.map(e => e.damage), [3, 3]);
});

test("guard exhaustion and dedicated guard break have different stun durations", t => {
  for (const [attack, duration] of [["Heavy", 1200], ["Guard break", 1100]]) {
    const { npc, tick, events } = round(t);
    npc.position.x = -0.5;
    npc.stamina = 30;
    tick(attacks[attack].windup, { attack }, { block: true });
    assert.equal(events[0].result, "block");
    assert.equal(events[0].damage, attacks[attack].damage / 5);
    tick(duration - stepMs);
    assert.equal(npc.action, "Stunned");
    tick(stepMs);
    assert.equal(npc.action, "Ready");
  }
});

test("dodge distance, recovery, stamina gate and regeneration delay", t => {
  const { player, tick } = round(t);
  player.stamina = 22;
  tick(250, { direction: Vector3.Left(), dodge: true });
  assert.ok(Math.abs(player.position.x + 4.5) < 1e-8);
  assert.equal(player.action, "Recovery");
  tick(750, { attack: "Light" });
  assert.equal(player.action, "Ready");
  assert.equal(player.stamina, 0);
  tick(500);
  assert.equal(player.stamina, 9);
});

test("approaching fighters share the last step symmetrically", t => {
  const { player, npc, tick } = round(t);
  tick(500, { direction: Vector3.Right() }, { direction: Vector3.Left() });
  assert.ok(Math.abs(player.position.x + Math.SQRT1_2) < 1e-8);
  assert.ok(Math.abs(npc.position.x - Math.SQRT1_2) < 1e-8);
});

test("restarting during wind-up clears pending strikes and round IDs", t => {
  const old = round(t);
  old.tick(850, { attack: "Light" });
  old.tick(300, { attack: "Heavy" });
  assert.equal(old.events.length, 1);
  assert.equal(old.player.action, "Heavy Wind-up");
  const fresh = round(t);
  fresh.tick(2000);
  assert.deepEqual(fresh.events, []);
  fresh.tick(450, { attack: "Light" });
  assert.equal(fresh.events[0].id, 1);
});

test("either fighter can block and display the same cues", t => {
  for (const swap of [true, false]) {
    const { player, npc, tick, events } = round(t);
    npc.position.x = -0.5;
    const [actor, target] = swap ? [npc, player] : [player, npc];
    const inputs = [{ attack: "Light" }, { block: true }];
    if (swap) inputs.reverse();
    tick(100, ...inputs);
    actor.updateOutline();
    target.updateOutline();
    assert.equal(actor.target.outlineColor.toHexString(), "#FFDF00");
    assert.equal(target.target.outlineColor.toHexString(), "#3388FF");
    tick(250, ...inputs);
    assert.equal(events[0].result, "block");
    assert.equal(events[0].damage, 1.6);
    assert.equal(target.stamina, 88);
  }
});
