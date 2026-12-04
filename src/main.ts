import "./style.css";
import { Game } from "./game/Game";

const resultDialog = document.querySelector<HTMLDialogElement>("#round-result")!;
const resultTitle = document.querySelector<HTMLHeadingElement>("#round-result-title")!;
const restartButton = document.querySelector<HTMLButtonElement>("#restart-game")!;
const quickStartButton = document.querySelector<HTMLButtonElement>("#quick-start")!;
let game: Game | undefined;

resultDialog.addEventListener("cancel", (event) => event.preventDefault());

function startRound() {
  game?.engine.dispose();
  game = new Game("renderCanvas");
  game.start((playerWon) => {
    resultTitle.textContent = playerWon ? "You win!" : "You lost";
    resultDialog.showModal();
  });
  game.canvas.focus();
}

quickStartButton.addEventListener("click", () => {
  quickStartButton.hidden = true;
  startRound();
}, { once: true });

restartButton.addEventListener("click", () => {
  resultDialog.close();
  startRound();
});
