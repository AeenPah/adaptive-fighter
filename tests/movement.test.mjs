import { UtilityPolicy, rank } from "../src/game/ai/UtilityPolicy.ts";
import { FixedPolicy, choose } from "../src/game/ai/FixedPolicy.ts";
import { Combat, attacks, stepMs } from "../src/game/Combat.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { Player } from "../src/game/characters/Player.ts";
import { NPC } from "../src/game/characters/NPC.ts";

const bounds = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
const camera = { getDirection: (axis) => axis.clone() };

function round(t, policy = new FixedPolicy()) {
  const engine = new NullEngine();
  t.after(() => engine.dispose());
  const scene = new Scene(engine);
  const player = new Player(scene);
  const npc = new NPC(scene, policy);
  const combat = new Combat();
  function tick(ms, first = {}, second = {}) {
    for (let i = 0; i < ms; i += stepMs) {
      combat.step(
        player,
        npc,
        first,
        second === "auto" ? npc.intent(player, combat.outcomes) : second,
        bounds,
      );
    }
  }
  return { player, npc, tick, events: combat.outcomes };
}

test("both fighters walk at 4 units/s and blocking halves speed", (t) => {
  const { player, npc, tick } = round(t);
  tick(
    250,
    { direction: player.direction(1, 0, camera) },
    { direction: Vector3.Left() },
  );
  assert.ok(Math.abs(player.position.x + 1) < 1e-8);
  assert.ok(Math.abs(npc.position.x - 1) < 1e-8);
  tick(250, { direction: Vector3.Right(), block: true });
  assert.ok(Math.abs(player.position.x + 0.5) < 1e-8);
});

test("pursuit stops at melee distance and dodge cannot cross the NPC", (t) => {
  const { player, npc, tick, events } = round(t);
  tick(1200, {}, "auto");
  assert.ok(Math.abs(npc.position.x - player.position.x - 1.5) < 1e-8);
  assert.equal(npc.action, "Light Wind-up");
  tick(250, { direction: Vector3.Right(), dodge: true }, "auto");
  assert.ok(Math.abs(npc.position.x - player.position.x - Math.SQRT2) < 1e-8);
  assert.equal(events[0].result, "dodge");
  assert.equal(player.health, 100);
});

test("either fighter stops at walls and at opponent contact", (t) => {
  const { player, npc, tick } = round(t);
  for (const [fighter, other] of [
    [player, npc],
    [npc, player],
  ]) {
    fighter.position.set(0, 1, 0);
    other.position.set(3, 1, 0);
    const move = (direction) =>
      tick(
        3000,
        fighter === player ? { direction } : {},
        fighter === npc ? { direction } : {},
      );
    move(Vector3.Right());
    assert.ok(Math.abs(fighter.position.x - (3 - Math.SQRT2)) < 1e-8);
    move(new Vector3(-1, 0, 1).normalize());
    assert.equal(fighter.position.x, -5);
    assert.equal(fighter.position.z, 5);
  }
});

test("NPC closes distance, finishes a round and starts fresh", (t) => {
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
  test(attack + " respects reach, timing, recovery and symmetry", (t) => {
    for (const swap of [false, true]) {
      for (const extra of [0, 0.001]) {
        const { player, npc, tick, events } = round(t);
        player.position.x = 0;
        npc.position.x = move.reach + extra;
        const actor = swap ? npc : player;
        const advance = (ms) =>
          tick(ms, swap ? {} : { attack }, swap ? { attack } : {});
        advance(move.windup - stepMs);
        assert.equal(events.length, 0);
        advance(stepMs);
        assert.equal(events.length, extra ? 0 : 1);
        advance(move.active + move.recovery);
        assert.equal(actor.action, "Ready");
        assert.equal(actor.stamina, 100 - move.cost);
        assert.deepEqual(events, [
          {
            id: 1,
            attack,
            actor: actor.target.name,
            result: extra ? "miss" : "hit",
            damage: extra ? 0 : move.damage,
          },
        ]);
        advance(stepMs);
        assert.equal(actor.action, attack + " Wind-up");
      }
    }
  });
}

test("active strikes lock facing and can connect late", (t) => {
  const { player, npc, tick, events } = round(t);
  tick(350, { attack: "Light" });
  npc.position.x = player.position.x - 1.5;
  tick(50);
  assert.equal(events.length, 0);
  npc.position.x = player.position.x + 1.5;
  tick(50);
  assert.equal(events[0].result, "hit");
});

test("light interrupts heavy exactly once and stun prevents actions", (t) => {
  const { npc, tick, events } = round(t);
  npc.position.x = -0.5;
  tick(350, { attack: "Light" }, { attack: "Heavy" });
  assert.equal(npc.action, "Stunned");
  tick(250, {}, { attack: "Light", direction: Vector3.Left() });
  assert.equal(npc.action, "Ready");
  assert.equal(npc.position.x, -0.35);
  tick(1000);
  assert.deepEqual(
    events.map((e) => [e.id, e.result, e.interrupted]),
    [
      [1, "hit", undefined],
      [2, "miss", true],
    ],
  );
});

test("simultaneous lethal hits resolve together", (t) => {
  const { player, npc, tick, events } = round(t);
  npc.position.x = -0.5;
  player.currentHealth = npc.currentHealth = 3;
  tick(500, { attack: "Light" }, { attack: "Light" });
  assert.equal(player.health + npc.health, 0);
  assert.deepEqual(
    events.map((e) => e.damage),
    [3, 3],
  );
});

test("guard exhaustion and dedicated guard break have different stun durations", (t) => {
  for (const [attack, duration] of [
    ["Heavy", 1200],
    ["Guard break", 1100],
  ]) {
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

test("dodge distance, recovery, stamina gate and regeneration delay", (t) => {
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

test("approaching fighters share the last step symmetrically", (t) => {
  const { player, npc, tick } = round(t);
  tick(500, { direction: Vector3.Right() }, { direction: Vector3.Left() });
  assert.ok(Math.abs(player.position.x + Math.SQRT1_2) < 1e-8);
  assert.ok(Math.abs(npc.position.x - Math.SQRT1_2) < 1e-8);
});

test("restarting during wind-up clears pending strikes and round IDs", (t) => {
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

test("either fighter can block and display the same cues", (t) => {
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

test("visible cues and events wait for both the delay and the decision tick", () => {
  for (const delay of [200, 250, 300]) {
    const policy = new FixedPolicy(delay);
    const player = { x: 4, z: 0, health: 100, stamina: 100, action: "Ready" };
    const self = { x: 0, z: 0, stamina: 100, health: 100, free: true };
    const events = [];
    for (let time = 0; time <= 410; time += stepMs) {
      if (time === 410) {
        player.x = 1.5;
        player.action = "Heavy Wind-up";
        events.push({ id: 1 });
      }
      policy.update(player, self, events);
    }
    const due = Math.ceil((410 + delay) / 100) * 100;
    while (policy.time < due) policy.update(player, self, events);
    assert.equal(policy.tactic, "Approach");
    assert.equal(policy.seen.events.length, 0);
    assert.equal(policy.seen.x, 4);
    policy.update(player, self, events);
    assert.equal(policy.tactic, "Dodge");
    assert.equal(policy.seen.time, due - delay);
    assert.equal(policy.seen.events.length, 1);
  }
});

test("fixed rules cover all tactics and respect stamina costs", () => {
  for (const [action, distance, stamina, expected] of [
    ["Ready", 4, 100, "Approach"],
    ["Ready", 1.5, 100, "Light"],
    ["Heavy Recovery", 1.5, 28, "Heavy"],
    ["Stunned", 1.5, 27, "Light"],
    ["Blocking", 1.5, 20, "Guard break"],
    ["Blocking", 1.5, 19, "Retreat"],
    ["Heavy Wind-up", 2, 22, "Dodge"],
    ["Heavy Wind-up", 2, 21, "Block"],
    ["Light Wind-up", 2, 100, "Block"],
    ["Dodging", 2, 100, "Strafe"],
    ["Ready", 1.5, 11, "Retreat"],
    ["Ready", 4, 11, "Wait"],
  ])
    assert.equal(choose({ action }, distance, stamina), expected);
});

test("NPC reacts to real wind-ups with block and dodge", (t) => {
  for (const attack of ["Light", "Heavy"]) {
    const { npc, tick, events } = round(t);
    npc.position.x = -0.5;
    tick(300, { attack }, "auto");
    assert.equal(npc.action, "Ready");
    tick(10, {}, "auto");
    assert.equal(npc.action, attack === "Heavy" ? "Dodging" : "Blocking");
    tick(600, {}, "auto");
    assert.equal(events[0].result, attack === "Heavy" ? "miss" : "block");
  }
});

test("guard break commits through recovery, then heavy punishes stun", (t) => {
  const { player, npc, tick, events } = round(t);
  npc.position.x = -0.5;
  tick(800, { block: true }, "auto");
  assert.equal(events[0].attack, "Guard break");
  assert.equal(player.action, "Stunned");
  tick(690, {}, "auto");
  assert.equal(npc.action, "Guard break Recovery");
  assert.equal(npc.canAct, false);
  assert.equal(npc.stamina, 80);
  tick(20, {}, "auto");
  assert.equal(npc.action, "Heavy Wind-up");
  npc.currentHealth = 0;
  assert.deepEqual(npc.intent(player), {});
  assert.equal(npc.canAct, false);
  assert.equal(round(t).npc.policy.seen, undefined);
});

function context(action = "Ready", distance = 1.5, stamina = 100) {
  return { seen: { action, health: 100 }, distance, stamina, health: 100 };
}

test("utility responds to cue, reach, finishing damage and risk", () => {
  const policy = new UtilityPolicy(0);
  for (const [cue, distance, expected] of [
    ["Ready", 4, "Approach"],
    ["Ready", 1.5, "Light"],
    ["Heavy Recovery", 1.5, "Heavy"],
    ["Blocking", 1.5, "Guard break"],
    ["Heavy Wind-up", 2, "Dodge"],
    ["Light Wind-up", 1.5, "Block"],
  ]) {
    const input = context(cue, distance);
    const decision = policy.decide(input);
    assert.equal(decision.tactic, expected);
    assert.deepEqual(policy.decide(input), decision);
    assert.equal(decision.explored, false);
  }
  const input = context();
  input.seen.health = 15;
  assert.equal(policy.decide(input).tactic, "Heavy");
  const score = () =>
    rank(input).find((item) => item.tactic === "Retreat").score;
  const before = score();
  input.health = 10;
  assert.ok(score() > before);
});

test("utility filters unavailable moves before exploration", () => {
  const policy = new UtilityPolicy(1, 42);
  for (const stamina of [0, 11, 12, 19, 20, 21, 22, 27, 28]) {
    for (const distance of [1.5, 1.61, 1.81, 2.11, 4]) {
      const { scores, tactic } = policy.decide(
        context("Heavy Wind-up", distance, stamina),
      );
      assert.ok(scores.some((item) => item.tactic === tactic));
      for (const item of scores) {
        const move = attacks[item.tactic];
        if (move) assert.ok(move.cost <= stamina && move.reach >= distance);
        if (item.tactic === "Dodge") assert.ok(stamina >= 22);
      }
    }
  }
});

test("seeded exploration repeats and stays within the score window", () => {
  function run() {
    const policy = new UtilityPolicy(0.5, 123);
    return Array.from({ length: 50 }, () => {
      const { scores, tactic, explored } = policy.decide(context());
      const chosen = scores.find((item) => item.tactic === tactic);
      assert.ok(chosen.score >= scores[0].score - 25);
      assert.equal(explored, tactic !== scores[0].tactic);
      return tactic;
    });
  }
  const trace = run();
  assert.deepEqual(trace, run());
  assert.ok(new Set(trace).size > 1);
});

test("utility finishes a full round with learning and exploration disabled", (t) => {
  const policy = new UtilityPolicy(0);
  const { player, tick, events } = round(t, policy);
  tick(300, {}, "auto");
  assert.equal(policy.last, undefined);
  tick(30000, {}, "auto");
  assert.equal(player.action, "Defeated");
  assert.equal(policy.explorationCount, 0);
  assert.equal(
    events.reduce((sum, event) => sum + event.damage, 0),
    100,
  );
});
