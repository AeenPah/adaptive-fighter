import "./style.css";
import { Game } from "./game/Game";

const resultDialog =
  document.querySelector<HTMLDialogElement>("#round-result")!;
const resultTitle = document.querySelector<HTMLHeadingElement>(
  "#round-result-title",
)!;
const restartButton =
  document.querySelector<HTMLButtonElement>("#restart-game")!;
const quickStartButton =
  document.querySelector<HTMLButtonElement>("#quick-start")!;
let game: Game | undefined;

resultDialog.addEventListener("cancel", (event) => event.preventDefault());

function startRound() {
  game?.dispose();
  game = new Game("renderCanvas");
  game
    .start((result) => {
      resultTitle.textContent =
        result === "draw" ? "Draw" : result === "win" ? "You win!" : "You lost";
      resultDialog.showModal();
    })
    .catch((error) => {
      console.error(error);
      resultTitle.textContent = "Could not load the fighters. Try again.";
      resultDialog.showModal();
    });
  game.canvas.focus();
}

quickStartButton.addEventListener(
  "click",
  () => {
    quickStartButton.hidden = true;
    startRound();
  },
  { once: true },
);

restartButton.addEventListener("click", () => {
  resultDialog.close();
  startRound();
});
