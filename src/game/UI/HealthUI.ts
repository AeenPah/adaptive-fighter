import {
  AdvancedDynamicTexture,
  Control,
  Rectangle,
  TextBlock,
} from "@babylonjs/gui";
import type { Scene } from "@babylonjs/core";
import type { Character } from "../characters/Character";

export class HealthUI {
  private ui: AdvancedDynamicTexture;
  private playerBar: Rectangle;
  private npcBar: Rectangle;
  private playerAction: TextBlock;
  private npcAction: TextBlock;

  constructor(scene: Scene) {
    this.ui = AdvancedDynamicTexture.CreateFullscreenUI(
      "healthUI",
      true,
      scene,
    );

    this.playerBar = this.createHealthBar("Player", -180);
    this.npcBar = this.createHealthBar("NPC", 180);
    this.playerAction = this.createActionLabel("playerAction", -180);
    this.npcAction = this.createActionLabel("npcAction", 180);
  }

  private createActionLabel(name: string, left: number) {
    const label = new TextBlock(name, "Ready");
    label.width = "160px";
    label.height = "22px";
    label.left = `${left}px`;
    label.top = "54px";
    label.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    label.color = "white";
    label.fontSize = 14;
    label.outlineWidth = 2;
    label.outlineColor = "#10141d";
    label.isHitTestVisible = false;
    this.ui.addControl(label);
    return label;
  }

  private createHealthBar(name: string, left: number) {
    const container = new Rectangle(`${name}Container`);
    container.width = "300px";
    container.height = "25px";
    container.cornerRadius = 5;
    container.thickness = 1;
    container.color = "white";
    container.background = "#333333";

    container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
    container.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    container.top = "25px";
    container.left = `${left}px`;

    this.ui.addControl(container);

    const fill = new Rectangle(`${name}Fill`);
    fill.width = "100%";
    fill.height = "100%";
    fill.background = name === "Player" ? "#22c55e" : "#ef4444";
    fill.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    fill.thickness = 0;

    container.addControl(fill);

    const label = new TextBlock(`${name}Label`, name);
    label.color = "white";
    label.fontSize = 14;

    container.addControl(label);

    return fill;
  }

  update(player: Character, npc: Character, playerAction: string, npcAction: string) {
    this.playerBar.width = `${player.health}%`;
    this.npcBar.width = `${npc.health}%`;
    this.playerAction.text = playerAction;
    this.npcAction.text = npcAction;
  }
}
