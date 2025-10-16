const BOARD_SIZE = 8;
const TILE_EMPTY = 0;
const TILE_BLACK = 1;
const TILE_WHITE = 2;

const directions = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

let boardElement;
let currentPlayerElement;
let scoreElement;
let messageElement;
let resetButton;
let hintToggleButton;

let boardState = [];
let currentPlayer = TILE_BLACK;
let gameOver = false;
let hintsVisible = true;

function createBoard() {
  if (!boardElement) return;
  boardElement.innerHTML = "";
  boardElement.style.setProperty("--board-size", BOARD_SIZE);

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const cell = document.createElement("button");
      cell.className = "cell";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      cell.type = "button";
      cell.setAttribute("role", "gridcell");
      cell.setAttribute("aria-label", `${row + 1} 行 ${col + 1} 列`);
      cell.tabIndex = 0;
      cell.addEventListener("click", () => handleMove(row, col));
      boardElement.appendChild(cell);
    }
  }
}

function initialiseBoardState() {
  boardState = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(TILE_EMPTY));
  const mid = BOARD_SIZE / 2;
  boardState[mid - 1][mid - 1] = TILE_WHITE;
  boardState[mid][mid] = TILE_WHITE;
  boardState[mid - 1][mid] = TILE_BLACK;
  boardState[mid][mid - 1] = TILE_BLACK;
  currentPlayer = TILE_BLACK;
  gameOver = false;
  if (messageElement) {
    messageElement.textContent = "";
  }
  updateBoardUI(getValidMoves(currentPlayer));
  updateStatus();
}

function updateBoardUI(validMoves = []) {
  const validSet = new Set(validMoves.map(({ row, col }) => `${row}-${col}`));

  if (!boardElement) return;

  Array.from(boardElement.children).forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    cell.classList.remove("cell--black", "cell--white", "cell--hint");

    if (boardState[row][col] === TILE_BLACK) {
      cell.classList.add("cell--black");
      cell.setAttribute("aria-label", `${row + 1} 行 ${col + 1} 列、黒`);
    } else if (boardState[row][col] === TILE_WHITE) {
      cell.classList.add("cell--white");
      cell.setAttribute("aria-label", `${row + 1} 行 ${col + 1} 列、白`);
    } else {
      cell.setAttribute("aria-label", `${row + 1} 行 ${col + 1} 列、空き`);
      if (hintsVisible && validSet.has(`${row}-${col}`)) {
        cell.classList.add("cell--hint");
      }
    }

    cell.disabled = gameOver;
  });
}

function updateStatus(extraMessage = "") {
  const { black, white } = countPieces();
  const turnText = currentPlayer === TILE_BLACK ? "黒の番です" : "白の番です";
  if (currentPlayerElement) {
    currentPlayerElement.textContent = gameOver ? "ゲーム終了" : turnText;
  }
  if (scoreElement) {
    scoreElement.textContent = `黒: ${black} / 白: ${white}`;
  }
  if (messageElement) {
    messageElement.textContent = extraMessage;
  }
}

function countPieces() {
  let black = 0;
  let white = 0;
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (boardState[row][col] === TILE_BLACK) black += 1;
      if (boardState[row][col] === TILE_WHITE) white += 1;
    }
  }
  return { black, white };
}

function getOpponent(player) {
  return player === TILE_BLACK ? TILE_WHITE : TILE_BLACK;
}

function isInsideBoard(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function collectFlips(row, col, player) {
  if (boardState[row][col] !== TILE_EMPTY) return [];

  const flips = [];
  const opponent = getOpponent(player);

  for (const [dx, dy] of directions) {
    const line = [];
    let r = row + dx;
    let c = col + dy;

    while (isInsideBoard(r, c) && boardState[r][c] === opponent) {
      line.push([r, c]);
      r += dx;
      c += dy;
    }

    if (line.length && isInsideBoard(r, c) && boardState[r][c] === player) {
      flips.push(...line);
    }
  }

  return flips;
}

function getValidMoves(player) {
  const moves = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const flips = collectFlips(row, col, player);
      if (flips.length) {
        moves.push({ row, col, flips });
      }
    }
  }
  return moves;
}

function handleMove(row, col) {
  if (gameOver) return;

  const move = getValidMoves(currentPlayer).find((item) => item.row === row && item.col === col);
  if (!move) {
    updateStatus("そのマスには置けません。");
    updateBoardUI(getValidMoves(currentPlayer));
    return;
  }

  applyMove(row, col, move.flips);
  const opponent = getOpponent(currentPlayer);
  const opponentMoves = getValidMoves(opponent);

  if (opponentMoves.length === 0) {
    const currentMoves = getValidMoves(currentPlayer);
    if (currentMoves.length === 0) {
      finishGame();
      return;
    }

    updateStatus(`${playerLabel(opponent)}は置ける場所がありません。${playerLabel(currentPlayer)}の番が続きます。`);
    updateBoardUI(currentMoves);
    return;
  }

  currentPlayer = opponent;
  updateBoardUI(opponentMoves);
  updateStatus();
}

function applyMove(row, col, flips) {
  boardState[row][col] = currentPlayer;
  for (const [r, c] of flips) {
    boardState[r][c] = currentPlayer;
  }
}

function finishGame() {
  gameOver = true;
  const { black, white } = countPieces();
  let result = "引き分けです！";
  if (black > white) {
    result = "黒の勝ちです！";
  } else if (white > black) {
    result = "白の勝ちです！";
  }
  updateBoardUI();
  updateStatus(result);
}

function playerLabel(player) {
  return player === TILE_BLACK ? "黒" : "白";
}

function toggleHints() {
  hintsVisible = !hintsVisible;
  hintToggleButton.setAttribute("aria-pressed", hintsVisible ? "true" : "false");
  hintToggleButton.textContent = hintsVisible ? "ヒントを非表示" : "ヒントを表示";
  updateBoardUI(getValidMoves(currentPlayer));
}

function setupEventListeners() {
  if (!resetButton || !hintToggleButton) return;

  resetButton.addEventListener("click", initialiseBoardState);
  hintToggleButton.addEventListener("click", toggleHints);
}

function startGame() {
  boardElement = document.getElementById("board");
  currentPlayerElement = document.getElementById("current-player");
  scoreElement = document.getElementById("score");
  messageElement = document.getElementById("message");
  resetButton = document.getElementById("reset-button");
  hintToggleButton = document.getElementById("hint-toggle");

  if (!boardElement || !currentPlayerElement || !scoreElement || !messageElement || !resetButton || !hintToggleButton) {
    console.error("必要な要素が見つからないため、ゲームを初期化できませんでした。");
    return;
  }

  createBoard();
  setupEventListeners();
  initialiseBoardState();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startGame);
} else {
  startGame();
}
