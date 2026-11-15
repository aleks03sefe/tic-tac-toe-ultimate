function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function onCellClick(i, cell) {
  console.log("clicked tile", i);
  const res = await fetch(`/api/click/${i}`, { method: "POST" });
  const symbol = await res.text();
  cell.textContent = symbol;
}

const stripeThickness = 200;
document.documentElement.style.setProperty("--stripe", stripeThickness + "px");

switch (randomInt(1, 3)) {
  case 1:
    document.documentElement.style.setProperty("--stripeBright", "#4cff6a");
    document.documentElement.style.setProperty("--stripeDark", "#2fa84f");
    break;
  case 2:
    document.documentElement.style.setProperty("--stripeBright", "#b44cff");
    document.documentElement.style.setProperty("--stripeDark", "#7a2fa8");
    break;
  case 3:
    document.documentElement.style.setProperty("--stripeBright", "#4c9aff");
    document.documentElement.style.setProperty("--stripeDark", "#2f5fa8");
    break;
}

const gameWindow = document.querySelector(".gameWindow");

for (let i = 0; i < 9; i++) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.addEventListener("click", () => onCellClick(i, cell));
  gameWindow.appendChild(cell);
}

fetch("/api/reset", { method: "POST" });
