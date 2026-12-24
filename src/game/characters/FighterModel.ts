import {
  Color3,
  Mesh,
  PBRMaterial,
  type AnimationGroup,
  type AssetContainer,
} from "@babylonjs/core";

export class FighterModel {
  private clips = new Map<string, AnimationGroup>();
  private parts: Mesh[] = [];
  private current?: AnimationGroup;
  private sequence = 0;

  constructor(asset: AssetContainer, anchor: Mesh) {
    const instance = asset.instantiateModelsToScene((name) => name, true, {
      doNotInstantiate: true,
    });
    for (const root of instance.rootNodes) {
      root.parent = anchor;
      // Camera and combat track the fighter's center, the GLB starts at the floor.
      if (root instanceof Mesh) root.position.y = -1;
      for (const part of root.getChildMeshes()) {
        if (!(part instanceof Mesh) || !part.getTotalVertices()) continue;
        this.parts.push(part);
        part.outlineWidth = 0.015;
        const material = part.material;
        if (
          material instanceof PBRMaterial &&
          material.name.includes("Robe | carbon")
        ) {
          material.albedoColor = Color3.FromHexString(
            anchor.name === "player" ? "#A52A39" : "#2558A4",
          ).toLinearSpace();
        }
      }
    }
    for (const group of instance.animationGroups)
      this.clips.set(group.name, group);
    this.play("Idle");
  }

  get dying() {
    return this.current?.name === "Death" && this.current.isPlaying;
  }

  outline(color: string) {
    const tint = color ? Color3.FromHexString(color) : undefined;
    for (const part of this.parts) {
      part.renderOutline = !!tint;
      if (tint) part.outlineColor = tint;
    }
  }

  play(name: string, durationMs?: number, sequence = 0) {
    const clip = this.clips.get(name);
    if (!clip) throw new Error(`Missing fighter animation: ${name}`);
    if (this.current === clip && this.sequence === sequence) return;
    this.current?.stop();
    this.current = clip;
    this.sequence = sequence;
    const speed = durationMs
      ? (clip.getLength() * clip.speedRatio * 1000) / durationMs
      : 1;
    clip.start(!durationMs, speed);
  }
}
