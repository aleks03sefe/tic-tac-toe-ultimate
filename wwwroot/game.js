function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const gameWindow = document.querySelector(".gameWindow");

async function onCellClick(i, cell) {
  const res = await fetch(`/api/click/${i}`, { method: "POST" });
  const data = await res.json();
  cell.textContent = data.symbol ?? "";

  if (data.winner) {
    document.querySelector("#messageText").textContent = data.winner + " wins!";
    document.querySelector("#message").classList.add("show");
  }
}

function showFirstPicker() {
  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.innerHTML = `
    <h1>Who goes first?</h1>
    <div class="choices">
      <button data-goesfirst="0">X</button>
      <button data-goesfirst="1">O</button>
    </div>`;
  gameWindow.appendChild(overlay);

  overlay.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const res = await fetch(`/first/${btn.dataset.goesfirst}`, { method: "POST" });
      if (res.ok) overlay.remove();
    });
  });
}

function pickColors() {
  const palettes = [
    ["#4cff6a", "#2fa84f"],
    ["#b44cff", "#7a2fa8"],
    ["#4c9aff", "#2f5fa8"],
  ];
  const [bright, dark] = palettes[randomInt(0, palettes.length - 1)];
  const root = document.documentElement.style;
  root.setProperty("--stripeBright", bright);
  root.setProperty("--stripeDark", dark);
}

async function startRound() {
  await fetch("/api/reset", { method: "POST" });
  document.querySelectorAll(".cell").forEach((c) => (c.textContent = ""));
  document.querySelector("#message").classList.remove("show");
  pickColors();
  showFirstPicker();
}

// one-time setup
const stripeThickness = 200;
document.documentElement.style.setProperty("--stripe", stripeThickness + "px");

for (let i = 0; i < 9; i++) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.addEventListener("click", () => onCellClick(i, cell));
  gameWindow.appendChild(cell);
}

document.querySelector("#playAgain").addEventListener("click", startRound);

startRound();
