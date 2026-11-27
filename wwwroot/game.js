function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const gameWindow = document.querySelector(".gameWindow");

const nextSymbolEl = document.createElement("div");
nextSymbolEl.className = "next";
nextSymbolEl.innerHTML = `Goes next: <span id="nextSymbol"></span> `;
nextSymbolEl.style.display = "none";
gameWindow.appendChild(nextSymbolEl);

const nextSymbol = document.getElementById("nextSymbol");

async function onCellClick(i, cell) {
  const res = await fetch(`/api/click/${i}`, { method: "POST" });
  const data = await res.json();
  cell.textContent = data.symbol ?? "";
  nextSymbol.textContent = data.next ?? "";

  if (data.winner) {
    showWinner(data.winner);
  }
}

function showWinner(winner) {
  nextSymbolEl.style.display = "none";

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.innerHTML = `
    <h1>${winner} wins!</h1>
    <div class="choices">
    <button class="choices">Play again?</button>
    </div>`;

  gameWindow.appendChild(overlay);

  overlay.querySelectorAll("button").forEach((btn) => {
    btn.style.width = "180px";
    btn.style.height = "60px";
    btn.style.fontSize = "2rem";
  });

  overlay.querySelector(".choices").addEventListener("click", startRound);
}

function showFirstPicker() {
  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.innerHTML = `
    <h1>Who goes first?</h1>
    <div class="choices">
      <button data-first="X">X</button>
      <button data-first="O">O</button>
    </div>`;
  gameWindow.appendChild(overlay);

  overlay.querySelectorAll("button").forEach((btn) => {
    btn.style.width = "120px";
    btn.style.height = "120px";
    btn.style.fontSize = "5rem";
  });

  overlay.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const res = await fetch(`api/first/${btn.dataset.first}`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        overlay.remove();
        nextSymbol.textContent = data.next;
        nextSymbolEl.style.display = "";
      }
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

function buildBoard() {
  document.querySelectorAll(".cell").forEach((c) => c.remove());

  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.addEventListener("click", () => onCellClick(i, cell));
    gameWindow.appendChild(cell);
  }
}

async function startRound() {
  await fetch("/api/reset", { method: "POST" });
  document.querySelectorAll(".overlay").forEach((o) => o.remove());
  pickColors();
  showFirstPicker();
  buildBoard();
}

// one-time setup
const stripeThickness = 200;
document.documentElement.style.setProperty("--stripe", stripeThickness + "px");

startRound();
