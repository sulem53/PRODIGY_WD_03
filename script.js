// ----- Elements -----
const boardEl = document.getElementById("board");
const cells = document.querySelectorAll(".cell");
const statusEl = document.getElementById("status");
const levelBox = document.getElementById("levelBox");
const nameO = document.getElementById("nameO");
const nameX = document.getElementById("nameX");
const scoreXBox = document.getElementById("scoreXBox");
const scoreOBox = document.getElementById("scoreOBox");

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

const MARKS = {
  X: '<svg class="x" viewBox="0 0 100 100"><path d="M18 18 L82 82"/><path d="M82 18 L18 82"/></svg>',
  O: '<svg class="o" viewBox="0 0 100 100"><circle cx="50" cy="50" r="36"/></svg>',
};

// ----- State -----
let board = Array(9).fill(null);
let current = "X";
let gameOver = false;
let mode = "friend";   // "friend" or "ai"
let level = "hard";    // "easy" or "hard"
let aiThinking = false;
const scores = { X: 0, O: 0, D: 0 };

// ----- Game logic -----
function getWinner(b) {
  for (const line of WIN_LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player: b[a], line };
  }
  if (b.every(Boolean)) return { player: "draw", line: [] };
  return null;
}

function playMove(i) {
  if (board[i] || gameOver) return;

  board[i] = current;
  cells[i].innerHTML = MARKS[current];
  cells[i].disabled = true;
  cells[i].setAttribute("aria-label", cells[i].getAttribute("aria-label") + ", " + current);

  const result = getWinner(board);
  if (result) return endRound(result);

  current = current === "X" ? "O" : "X";
  updateStatus();

  if (mode === "ai" && current === "O") aiTurn();
}

function endRound(result) {
  gameOver = true;
  boardEl.classList.add("over");
  cells.forEach((c) => (c.disabled = true));

  if (result.player === "draw") {
    scores.D++;
    statusEl.textContent = "It's a draw. Play another round?";
  } else {
    scores[result.player]++;
    result.line.forEach((i) => cells[i].classList.add("win"));
    const name = result.player === "X" ? nameX.textContent : nameO.textContent;
    statusEl.textContent = `${name} wins this round!`;
  }
  scoreXBox.classList.remove("turn");
  scoreOBox.classList.remove("turn");
  renderScores();
}

// ----- Computer opponent -----
function aiTurn() {
  aiThinking = true;
  boardEl.style.pointerEvents = "none";

  setTimeout(() => {
    if (!aiThinking) return; // round was reset while thinking
    const move = level === "easy" ? randomMove() : bestMove();
    aiThinking = false;
    boardEl.style.pointerEvents = "";
    playMove(move);
  }, 450);
}

function randomMove() {
  const empty = board.map((v, i) => (v ? null : i)).filter((v) => v !== null);
  return empty[Math.floor(Math.random() * empty.length)];
}

// Minimax: computer (O) maximises, player (X) minimises
function minimax(b, isMax, depth) {
  const result = getWinner(b);
  if (result) {
    if (result.player === "O") return 10 - depth;
    if (result.player === "X") return depth - 10;
    return 0;
  }

  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = isMax ? "O" : "X";
    const score = minimax(b, !isMax, depth + 1);
    b[i] = null;
    best = isMax ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

function bestMove() {
  let bestScore = -Infinity;
  let move = null;
  for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    board[i] = "O";
    const score = minimax(board, false, 0);
    board[i] = null;
    if (score > bestScore) {
      bestScore = score;
      move = i;
    }
  }
  return move;
}

// ----- UI -----
function updateStatus() {
  const name = current === "X" ? nameX.textContent : nameO.textContent;
  statusEl.textContent = mode === "ai" && current === "O" ? "Computer is thinking…" : `${name}'s turn (${current})`;
  scoreXBox.classList.toggle("turn", current === "X");
  scoreOBox.classList.toggle("turn", current === "O");
}

function renderScores() {
  document.getElementById("scoreX").textContent = scores.X;
  document.getElementById("scoreO").textContent = scores.O;
  document.getElementById("scoreD").textContent = scores.D;
}

function newRound() {
  board = Array(9).fill(null);
  current = "X";
  gameOver = false;
  aiThinking = false;
  boardEl.classList.remove("over");
  boardEl.style.pointerEvents = "";
  cells.forEach((c, i) => {
    c.innerHTML = "";
    c.disabled = false;
    c.classList.remove("win");
    c.setAttribute("aria-label", `Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}`);
  });
  updateStatus();
}

function resetScores() {
  scores.X = scores.O = scores.D = 0;
  renderScores();
  newRound();
}

function setActive(group, btn) {
  group.querySelectorAll(".opt").forEach((b) => {
    b.classList.toggle("active", b === btn);
    b.setAttribute("aria-checked", b === btn);
  });
}

// ----- Events -----
cells.forEach((cell) =>
  cell.addEventListener("click", () => {
    if (aiThinking) return;
    if (mode === "ai" && current === "O") return;
    playMove(Number(cell.dataset.i));
  })
);

document.querySelectorAll("[data-mode]").forEach((btn) =>
  btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    setActive(btn.parentElement, btn);
    levelBox.classList.toggle("hidden", mode !== "ai");
    nameX.textContent = mode === "ai" ? "You" : "Player 1";
    nameO.textContent = mode === "ai" ? "Computer" : "Player 2";
    resetScores();
  })
);

document.querySelectorAll("[data-level]").forEach((btn) =>
  btn.addEventListener("click", () => {
    level = btn.dataset.level;
    setActive(btn.parentElement, btn);
    resetScores();
  })
);

document.getElementById("newRound").addEventListener("click", newRound);
document.getElementById("resetScores").addEventListener("click", resetScores);

newRound();
