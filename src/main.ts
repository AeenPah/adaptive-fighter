import "./style.css";
import { Game } from "./game/Game";

const resultDialog = document.querySelector<HTMLDialogElement>("#round-result")!;
const resultTitle = document.querySelector<HTMLHeadingElement>("#round-result-title")!;
const restartButton = document.querySelector<HTMLButtonElement>("#restart-game")!;

resultDialog.addEventListener("cancel", (event) => event.preventDefault());
restartButton.addEventListener("click", () => window.location.reload());

const game = new Game("renderCanvas");
game.start((playerWon) => {
  resultTitle.textContent = playerWon ? "You win!" : "You lost";
  resultDialog.showModal();
});
