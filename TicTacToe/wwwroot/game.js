function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const gameWindow = document.querySelector(".gameWindow");

const nextSymbolEl = document.createElement("div");
nextSymbolEl.className = "next";
nextSymbolEl.innerHTML = `Goes next: <span id="nextSymbol"></span> `;
nextSymbolEl.style.display = "none";
gameWindow.appendChild(nextSymbolEl);

const description = document.querySelector(".description");
gameWindow.appendChild(description);

const nextSymbol = document.getElementById("nextSymbol");

async function onCellClick(i, cell) {
  const res = await fetch(`/api/click/${i}`, { method: "POST" });
  const data = await res.json();
  cell.textContent = data.symbol ?? "";
  nextSymbol.textContent = data.next ?? "";

  if (data.winner) {
    showWinner(data.winner);
  }

  if (data.battle) {
    startBattle(cell, data.attacker);
    gameWindow.querySelector(".arena").dataset.cell = i;
    return;
  }
}

function startBattle(cell, attacker) {
  if (gameWindow.querySelector(".arena")) return; // ignore double clicks

  const arena = document.createElement("div");
  arena.className = "arena";
  arena.innerHTML = `
    <span class="fighter left">X</span>
    <span class="vs">VS</span>
    <span class="fighter right">O</span>`;
  gameWindow.appendChild(arena);
  nextSymbolEl.style.display = "none";

  // other cells shrink and fade out
  document.querySelectorAll(".cell").forEach((c) => {
    if (c === cell) return;
    c.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(0.3)" },
      ],
      { duration: 350, fill: "forwards" },
    );
  });

  // the arena grows from the clicked cell to the whole window
  arena.animate(
    [
      {
        left: cell.offsetLeft + "px",
        top: cell.offsetTop + "px",
        width: cell.offsetWidth + "px",
        height: cell.offsetHeight + "px",
      },
      {
        left: "-8px",
        top: "-8px",
        width: gameWindow.offsetWidth + "px",
        height: gameWindow.offsetHeight + "px",
      },
    ],
    {
      duration: 600,
      delay: 200,
      easing: "cubic-bezier(.7,0,.2,1)",
      fill: "both",
    },
  );

  // shrink X, VS and O away, then start the fight
  const shrinks = [...arena.children].map(
    (el) =>
      el.animate([{ transform: "scale(1)" }, { transform: "scale(0)" }], {
        duration: 500,
        delay: 2000,
        fill: "forwards",
      }).finished,
  );

  Promise.all(shrinks).then(() => startFight(arena));
}

const keys = new Set();
const moveKeys = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
  "Space",
  "Enter",
];

window.addEventListener("keydown", (e) => {
  if (!moveKeys.includes(e.code)) return;
  e.preventDefault();
  keys.add(e.code);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());

function startFight(arena) {
  arena.innerHTML = "";

  const size = 80;
  const speed = 400;
  const jumpPower = 900;
  const gravity = 2500;
  const reach = 70; // sword length
  const cooldown = 500; // milliseconds between swings
  const knockback = 60;

  let over = false;

  function makePlayer(symbol, x, left, right, jump, attack) {
    const el = document.createElement("div");
    el.className = "player";
    el.textContent = symbol;

    const sword = document.createElement("div");
    sword.className = "sword";
    el.appendChild(sword);
    arena.appendChild(el);

    const hearts = document.createElement("div");
    hearts.className = symbol === "X" ? "hearts topLeft" : "hearts topRight";
    hearts.textContent = "♥♥♥";
    arena.appendChild(hearts);

    return {
      symbol,
      el,
      sword,
      hearts,
      x,
      left,
      right,
      jump,
      attack,
      height: 0,
      velocity: 0,
      lives: 3,
      readyAt: 0,
      attackHeld: false,
      invincibleUntil: 0,
    };
  }

  const players = [
    makePlayer("X", 50, "KeyA", "KeyD", "KeyW", "Space"),
    makePlayer(
      "O",
      arena.clientWidth - size - 50,
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "Enter",
    ),
  ];

  const clamp = (x) => Math.max(0, Math.min(x, arena.clientWidth - size));

  function swing(p, enemy, now) {
    p.readyAt = now + cooldown;
    const dir = enemy.x >= p.x ? 1 : -1; // always toward the enemy

    p.sword.className = dir === 1 ? "sword faceRight" : "sword faceLeft";
    p.sword.animate(
      [
        { opacity: 1, transform: `rotate(${-70 * dir}deg)` },
        { opacity: 1, transform: `rotate(${0}deg)` },
      ],
      { duration: 200, easing: "ease-out" },
    );

    const gap = Math.abs(enemy.x - p.x) - size;
    const sameLevel = Math.abs(enemy.height - p.height) < 46; // the blade has to touch their square

    if (gap > reach || !sameLevel) return; // missed
    if (now < enemy.invincibleUntil) return; // can't be hurt yet

    enemy.invincibleUntil = now + 1000; // 1 second of safety

    enemy.lives--;
    enemy.hearts.textContent = "♥".repeat(enemy.lives);
    enemy.x = clamp(enemy.x + dir * knockback);
    enemy.el.animate([{ background: "red" }, { background: "white" }], {
      duration: 300,
    });
    enemy.el.animate(
      [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }],
      { duration: 250, iterations: 4 }, // 4 fades = 1 second
    );

    if (enemy.lives === 0) {
      over = true;
      const text = document.createElement("h1");
      text.textContent = `${p.symbol} wins the fight!`;
      arena.appendChild(text);
      setTimeout(() => endBattle(arena, p.symbol), 1500);
    }
  }

  // stop the players walking through each other
  function collide() {
    const [p1, p2] = players;
    if (Math.abs(p1.height - p2.height) >= size) return; // one is above the other

    const [a, b] = p1.x <= p2.x ? [p1, p2] : [p2, p1];
    if (b.x - a.x >= size) return; // not touching

    a.x = Math.max(
      0,
      Math.min((a.x + b.x - size) / 2, arena.clientWidth - size * 2),
    );
    b.x = a.x + size;
  }

  let last = performance.now();

  function loop(now) {
    if (!arena.isConnected || over) return;

    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    for (const p of players) {
      const dx = keys.has(p.right) - keys.has(p.left);
      p.x = clamp(p.x + dx * speed * dt);

      if (keys.has(p.jump) && p.height === 0) p.velocity = jumpPower;
      p.velocity -= gravity * dt;
      p.height += p.velocity * dt;
      if (p.height <= 0) {
        p.height = 0;
        p.velocity = 0;
      }
    }

    collide();

    players.forEach((p, i) => {
      const pressed = keys.has(p.attack);
      if (pressed && !p.attackHeld && now >= p.readyAt && !over) {
        swing(p, players[1 - i], now);
      }
      p.attackHeld = pressed;
    });

    const floor = arena.clientHeight - size;
    for (const p of players) {
      p.el.style.transform = `translate(${p.x}px, ${floor - p.height}px)`;
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

async function endBattle(arena, symbol) {
  const index = Number(arena.dataset.cell);
  const res = await fetch(`/api/claim/${index}/${symbol}`, { method: "POST" });
  if (!res.ok) return;
  const data = await res.json();

  const cells = document.querySelectorAll(".cell");
  const cell = cells[index];
  cell.textContent = symbol;

  // bring the other cells back
  cells.forEach((c) => {
    c.getAnimations().forEach((a) => a.cancel());
    if (c !== cell)
      c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
  });

  // shrink the arena back into the won square
  arena.innerHTML = "";
  await arena.animate(
    [
      {
        left: "-8px",
        top: "-8px",
        width: gameWindow.offsetWidth + "px",
        height: gameWindow.offsetHeight + "px",
      },
      {
        left: cell.offsetLeft + "px",
        top: cell.offsetTop + "px",
        width: cell.offsetWidth + "px",
        height: cell.offsetHeight + "px",
      },
    ],
    { duration: 500, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" },
  ).finished;

  arena.remove();
  keys.clear();
  nextSymbol.textContent = data.next;
  nextSymbolEl.style.display = "";

  if (data.winner) showWinner(data.winner);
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
  document.querySelectorAll(".overlay, .arena").forEach((o) => o.remove());
  pickColors();
  showFirstPicker();
  buildBoard();
}

// one-time setup
const stripeThickness = 200;
document.documentElement.style.setProperty("--stripe", stripeThickness + "px");

startRound();
