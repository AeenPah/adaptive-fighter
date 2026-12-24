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
  private playerStamina: Rectangle;
  private npcStamina: Rectangle;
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
    this.playerStamina = this.createHealthBar("PlayerStamina", -180, true);
    this.npcStamina = this.createHealthBar("NPCStamina", 180, true);
    this.playerAction = this.createActionLabel("playerAction", -180);
    this.npcAction = this.createActionLabel("npcAction", 180);
  }

  private createActionLabel(name: string, left: number) {
    const label = new TextBlock(name, "Ready");
    label.width = "160px";
    label.height = "22px";
    label.left = `${left}px`;
    label.top = "68px";
    label.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    label.color = "white";
    label.fontSize = 14;
    label.outlineWidth = 2;
    label.outlineColor = "#10141d";
    label.isHitTestVisible = false;
    this.ui.addControl(label);
    return label;
  }

  private createHealthBar(name: string, left: number, stamina = false) {
    const container = new Rectangle(`${name}Container`);
    container.width = "300px";
    container.height = stamina ? "12px" : "25px";
    container.cornerRadius = 5;
    container.thickness = 1;
    container.color = "white";
    container.background = "#333333";

    container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
    container.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    container.top = stamina ? "53px" : "25px";
    container.left = `${left}px`;

    this.ui.addControl(container);

    const fill = new Rectangle(`${name}Fill`);
    fill.width = "100%";
    fill.height = "100%";
    fill.background = stamina
      ? "#ffcc44"
      : name === "Player"
        ? "#22c55e"
        : "#ef4444";
    fill.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    fill.thickness = 0;

    container.addControl(fill);
    if (stamina) return fill;

    const label = new TextBlock(`${name}Label`, name);
    label.color = "white";
    label.fontSize = 14;

    container.addControl(label);

    return fill;
  }

  update(
    player: Character,
    npc: Character,
    playerAction: string,
    npcAction: string,
  ) {
    this.playerStamina.width = `${player.stamina}%`;
    this.npcStamina.width = `${npc.stamina}%`;
    this.playerBar.width = `${player.health}%`;
    this.npcBar.width = `${npc.health}%`;
    this.playerAction.text = playerAction;
    this.npcAction.text = npcAction;
  }
}
