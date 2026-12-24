import { FighterModel } from "./FighterModel.ts";
import type { AssetContainer } from "@babylonjs/core";
import {
  attacks,
  dodgeCost,
  stepMs,
  type Strike,
  type Intent,
  type Outcome,
} from "../Combat.ts";
import { Color3, Mesh, Vector3 } from "@babylonjs/core";
import type { Arena } from "../Arena";

export type MovementBounds = ReturnType<Arena["getFighterBounds"]>;

export abstract class Character {
  protected mesh: Mesh;
  protected readonly walkSpeed = 4;
  protected readonly blockSpeed = 2;
  protected currentHealth = 100;

  constructor(mesh: Mesh) {
    this.mesh = mesh;
    mesh.rotation.y = mesh.position.x < 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  get position(): Vector3 {
    return this.mesh.position;
  }

  get target() {
    return this.mesh;
  }

  get health() {
    return this.currentHealth;
  }

  get isAlive() {
    return this.currentHealth > 0;
  }

  private boundedStep(displacement: Vector3, bounds: MovementBounds) {
    const next = this.position.add(displacement);
    next.x = Math.max(bounds.minX, Math.min(bounds.maxX, next.x));
    next.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, next.z));
    return next.subtract(this.position);
  }

  stamina = 100;
  private regenDelay = 0;
  private strike?: Strike;
  private stun = 0;
  private flash = 0;
  private dodge = 0;
  private dodgeDirection = Vector3.Zero();
  private blocking = false;

  get canAct() {
    return this.isAlive && !this.stunned && !this.dodge && !this.strike;
  }

  get stunned() {
    return this.stun > 0;
  }

  private get phase() {
    if (!this.strike) return;
    const { elapsed, attack } = this.strike;
    const move = attacks[attack];
    if (elapsed < move.windup) return "Wind-up";
    if (elapsed < move.windup + move.active) return "Active";
    return "Recovery";
  }

  get action() {
    if (!this.isAlive) return "Defeated";
    if (this.stunned) return "Stunned";
    if (this.dodge > 300) return "Dodging";
    if (this.dodge) return "Recovery";
    if (this.blocking) return "Blocking";
    if (this.strike) return this.strike.attack + " " + this.phase;
    return "Ready";
  }

  private model?: FighterModel;
  private movement = Vector3.Zero();
  private dodgeClip = "";
  private reaction = "";
  private reactionId = 0;
  private reactionTime = 0;

  attachModel(asset: AssetContainer) {
    this.model = new FighterModel(asset, this.mesh);
  }

  get dying() {
    return this.model?.dying;
  }

  private directionName(direction: Vector3) {
    const yaw = this.mesh.rotation.y;
    const forward = direction.x * Math.sin(yaw) + direction.z * Math.cos(yaw);
    const right = direction.x * Math.cos(yaw) - direction.z * Math.sin(yaw);
    if (Math.abs(right) > Math.abs(forward))
      return right > 0 ? "Right" : "Left";
    return forward > 0 ? "Forward" : "Backward";
  }

  updateAnimation() {
    const model = this.model;
    if (!model) return;
    if (!this.isAlive) return model.play("Death", 1550);
    if (this.stunned) {
      if (
        this.stun > this.reactionTime - 1000 &&
        this.reaction === "GuardBroken"
      )
        return model.play("GuardBroken", 1000, this.reactionId);
      if (this.reaction === "GuardBroken") return model.play("Stunned");
      return model.play(this.reaction, this.reactionTime, this.reactionId);
    }
    if (this.dodge) return model.play(this.dodgeClip, 550);
    if (this.strike) {
      const { attack, id } = this.strike;
      const move = attacks[attack];
      return model.play(
        attack === "Guard break" ? "GuardBreak" : attack + "Attack",
        move.windup + move.active + move.recovery,
        id,
      );
    }
    if (this.blocking)
      return this.reactionTime > 0 && this.reaction === "BlockHit"
        ? model.play("BlockHit", 450, this.reactionId)
        : model.play("Block");
    if (!this.movement.lengthSquared()) return model.play("Idle");
    const dir = this.directionName(this.movement);
    model.play((dir === "Left" || dir === "Right" ? "Strafe" : "Walk") + dir);
  }

  updateOutline() {
    const color = this.flash
      ? "#ff2222"
      : this.stunned
        ? "#999999"
        : this.dodge > 300
          ? "#00ffff"
          : this.blocking
            ? "#3388ff"
            : this.phase === "Active"
              ? "#ffffff"
              : this.phase === "Wind-up" && this.strike
                ? attacks[this.strike.attack].color
                : "";
    this.model?.outline(this.isAlive ? color : "");
    this.mesh.renderOutline = !!color;
    if (color) this.mesh.outlineColor = Color3.FromHexString(color);
  }

  private spend(cost: number) {
    this.stamina = Math.max(0, this.stamina - cost);
    this.regenDelay = 1000;
  }

  advance(
    input: Intent,
    opponent: Vector3,
    bounds: MovementBounds,
    allocate: () => number,
  ) {
    if (this.reaction === "BlockHit" && this.reactionTime > 0)
      this.reactionTime -= stepMs;
    this.flash = Math.max(0, this.flash - stepMs);
    this.blocking = false;
    const direction = input.direction ?? Vector3.Zero();
    if (this.canAct) {
      if (
        input.dodge &&
        direction.lengthSquared() &&
        this.stamina >= dodgeCost
      ) {
        this.dodge = 550;
        this.dodgeClip = "Dodge" + this.directionName(direction);
        this.dodgeDirection = direction.normalizeToNew();
        this.spend(dodgeCost);
      } else if (input.block) {
        this.blocking = true;
      } else if (input.attack && this.stamina >= attacks[input.attack].cost) {
        this.spend(attacks[input.attack].cost);
        this.strike = {
          id: allocate(),
          attack: input.attack,
          elapsed: 0,
          resolved: false,
        };
      }
    }

    if (
      !this.regenDelay &&
      !this.stunned &&
      !this.strike &&
      !this.dodge &&
      !this.blocking
    ) {
      this.stamina = Math.min(
        100,
        Math.round(this.stamina * 100 + (18 * stepMs) / 10) / 100,
      );
    }
    this.regenDelay = Math.max(0, this.regenDelay - stepMs);
    if (this.stunned) {
      this.stun -= stepMs;
      return Vector3.Zero();
    }
    let movement = Vector3.Zero();
    if (this.dodge > 300) {
      movement = this.dodgeDirection.scale((2.5 * stepMs) / 250);
    } else if (this.phase !== "Active") {
      const offset = opponent.subtract(this.position);
      const yaw = Math.atan2(offset.x, offset.z);
      const delta = yaw - this.mesh.rotation.y;
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      const limit = (Math.PI * stepMs) / 1000;
      this.mesh.rotation.y =
        this.strike || this.dodge
          ? this.mesh.rotation.y + Math.max(-limit, Math.min(limit, turn))
          : yaw;
      if (!this.dodge && (!this.strike || this.phase === "Wind-up")) {
        const speed = this.blocking ? this.blockSpeed : this.walkSpeed;
        const factor = this.strike ? attacks[this.strike.attack].speed : 1;
        movement = direction.scale((speed * factor * stepMs) / 1000);
      }
    }
    this.dodge = Math.max(0, this.dodge - stepMs);
    if (this.strike) {
      const move = attacks[this.strike.attack];
      this.strike.elapsed += stepMs;
      if (this.strike.elapsed >= move.windup + move.active + move.recovery) {
        this.strike = undefined;
      }
    }
    this.movement = this.boundedStep(movement, bounds);
    return this.movement;
  }

  private faces(target: Vector3, arc: number) {
    const offset = target.subtract(this.position).normalize();
    const yaw = this.mesh.rotation.y;
    return (
      Math.sin(yaw) * offset.x + Math.cos(yaw) * offset.z >=
      Math.cos((arc * Math.PI) / 360) - 1e-9
    );
  }

  private outcome(result: Outcome["result"]): Outcome {
    const strike = this.strike!;
    strike.resolved = true;
    return {
      id: strike.id,
      attack: strike.attack,
      actor: this.mesh.name,
      result,
      damage: 0,
    };
  }

  contact(target: Character) {
    if (!this.strike || this.strike.resolved) return;
    if (this.phase === "Recovery") return this.outcome("miss");
    if (this.phase !== "Active") return;
    const move = attacks[this.strike.attack];
    if (
      Vector3.Distance(this.position, target.position) > move.reach + 1e-9 ||
      !this.faces(target.position, move.arc)
    )
      return;
    if (target.dodge > 300) return this.outcome("dodge");
    return this.outcome(
      target.blocking && target.faces(this.position, 120) ? "block" : "hit",
    );
  }

  cancelStrike() {
    const event =
      this.strike && !this.strike.resolved
        ? { ...this.outcome("miss"), interrupted: true }
        : undefined;
    this.strike = undefined;
    return event;
  }

  receive(event: Outcome, source: Vector3, bounds: MovementBounds) {
    if (event.result === "miss" || event.result === "dodge") return;
    const move = attacks[event.attack];
    const blocked = event.result === "block";
    event.damage = Math.min(this.health, move.damage * (blocked ? 0.2 : 1));
    this.currentHealth = Math.round((this.health - event.damage) * 10) / 10;
    this.flash = 80;
    if (!blocked) {
      this.regenDelay = 1000;
      this.stun = move.stun;
    } else if (event.attack === "Guard break") {
      this.stun = 1100;
    } else {
      this.spend(move.guardCost);
      if (!this.stamina) this.stun = 1200;
    }
    if (this.stunned) {
      this.blocking = false;
      this.dodge = 0;
    }
    this.reactionId = event.id;
    this.reactionTime = this.stun || 450;
    this.reaction = blocked
      ? this.stunned
        ? "GuardBroken"
        : "BlockHit"
      : event.attack === "Heavy"
        ? "HitHeavy"
        : "HitLight";
    const push = this.position.subtract(source).normalize().scale(move.push);
    this.position.addInPlace(this.boundedStep(push, bounds));
  }
}
