const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const restartBtn = document.getElementById("restartBtn");

const cellSize = 20;
const cols = canvas.width / cellSize;
const rows = canvas.height / cellSize;

let player;
let direction;
let nextDirection;
let enemies;
let score;
let grow;
let gameOver;
let gameTimer;

const directions = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 }
];

function startGame() {
  player = [
    { x: 10, y: 15 },
    { x: 9, y: 15 },
    { x: 8, y: 15 }
  ];

  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };

  enemies = [];
  score = 0;
  grow = 0;
  gameOver = false;

  scoreText.textContent = score;

  for (let i = 0; i < 5; i++) {
    spawnEnemy();
  }

  clearInterval(gameTimer);
  gameTimer = setInterval(gameLoop, 120);

  drawGame();
}

function gameLoop() {
  if (gameOver) return;

  direction = nextDirection;

  const newHead = {
    x: player[0].x + direction.x,
    y: player[0].y + direction.y
  };

  if (!insideBoard(newHead.x, newHead.y)) {
    endGame();
    return;
  }

  if (hitSnake(newHead, player)) {
    endGame();
    return;
  }

  player.unshift(newHead);

  const eatenEnemyIndex = enemies.findIndex(enemy =>
    enemy.body.some(part => part.x === newHead.x && part.y === newHead.y)
  );

  if (eatenEnemyIndex !== -1) {
    enemies.splice(eatenEnemyIndex, 1);
    score += 10;
    grow += 3;
    scoreText.textContent = score;
    spawnEnemy();
  }

  if (grow > 0) {
    grow--;
  } else {
    player.pop();
  }

  moveEnemies();
  drawGame();
}

function spawnEnemy() {
  for (let attempt = 0; attempt < 300; attempt++) {
    const length = randomNumber(3, 5);
    const horizontal = Math.random() > 0.5;

    const startX = horizontal
      ? randomNumber(0, cols - length)
      : randomNumber(0, cols - 1);

    const startY = horizontal
      ? randomNumber(0, rows - 1)
      : randomNumber(0, rows - length);

    const body = [];

    for (let i = 0; i < length; i++) {
      body.push({
        x: horizontal ? startX + i : startX,
        y: horizontal ? startY : startY + i
      });
    }

    const canSpawn = body.every(part => !isCellBusy(part.x, part.y));

    if (canSpawn) {
      enemies.push({
        body: body,
        direction: randomDirection()
      });
      return;
    }
  }
}

function moveEnemies() {
  enemies.forEach(enemy => {
    if (Math.random() < 0.35) {
      enemy.direction = randomDirection();
    }

    let newHead = {
      x: enemy.body[0].x + enemy.direction.x,
      y: enemy.body[0].y + enemy.direction.y
    };

    if (!canEnemyMove(enemy, newHead)) {
      const possibleDirections = directions.filter(dir => {
        const testHead = {
          x: enemy.body[0].x + dir.x,
          y: enemy.body[0].y + dir.y
        };

        return canEnemyMove(enemy, testHead);
      });

      if (possibleDirections.length === 0) return;

      enemy.direction = possibleDirections[
        Math.floor(Math.random() * possibleDirections.length)
      ];

      newHead = {
        x: enemy.body[0].x + enemy.direction.x,
        y: enemy.body[0].y + enemy.direction.y
      };
    }

    enemy.body.unshift(newHead);
    enemy.body.pop();
  });
}

function canEnemyMove(enemy, newHead) {
  if (!insideBoard(newHead.x, newHead.y)) return false;

  const hitsPlayer = player.some(part => part.x === newHead.x && part.y === newHead.y);
  if (hitsPlayer) return false;

  const hitsItself = enemy.body.some(part => part.x === newHead.x && part.y === newHead.y);
  if (hitsItself) return false;

  const hitsOtherEnemy = enemies.some(otherEnemy => {
    if (otherEnemy === enemy) return false;

    return otherEnemy.body.some(part => part.x === newHead.x && part.y === newHead.y);
  });

  if (hitsOtherEnemy) return false;

  return true;
}

function drawGame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawSnake(player, "#4ecdc4", "#2bb3a3");

  enemies.forEach(enemy => {
    drawSnake(enemy.body, "#ff6b6b", "#ff4040");
  });

  if (gameOver) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "white";
    ctx.font = "42px Arial";
    ctx.textAlign = "center";
    ctx.fillText("انتهت اللعبة", canvas.width / 2, canvas.height / 2 - 20);

    ctx.font = "24px Arial";
    ctx.fillText("اضغط إعادة اللعب", canvas.width / 2, canvas.height / 2 + 25);
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";

  for (let x = 0; x < canvas.width; x += cellSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y < canvas.height; y += cellSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function drawSnake(body, color, headColor) {
  body.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? headColor : color;

    ctx.fillRect(
      part.x * cellSize + 2,
      part.y * cellSize + 2,
      cellSize - 4,
      cellSize - 4
    );

    if (index === 0) {
      ctx.fillStyle = "white";
      ctx.fillRect(part.x * cellSize + 5, part.y * cellSize + 5, 4, 4);
      ctx.fillRect(part.x * cellSize + 12, part.y * cellSize + 5, 4, 4);
    }
  });
}

function setDirection(newDirection) {
  const isOpposite =
    newDirection.x === -direction.x &&
    newDirection.y === -direction.y;

  if (!isOpposite) {
    nextDirection = newDirection;
  }
}

function insideBoard(x, y) {
  return x >= 0 && x < cols && y >= 0 && y < rows;
}

function hitSnake(point, snakeBody) {
  return snakeBody.some(part => part.x === point.x && part.y === point.y);
}

function isCellBusy(x, y) {
  const busyWithPlayer = player.some(part => part.x === x && part.y === y);

  const busyWithEnemy = enemies.some(enemy =>
    enemy.body.some(part => part.x === x && part.y === y)
  );

  return busyWithPlayer || busyWithEnemy;
}

function randomDirection() {
  return directions[Math.floor(Math.random() * directions.length)];
}

function randomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function endGame() {
  gameOver = true;
  clearInterval(gameTimer);
  drawGame();
}

document.addEventListener("keydown", function (event) {
  if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") {
    setDirection({ x: 0, y: -1 });
  }

  if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
    setDirection({ x: 0, y: 1 });
  }

  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    setDirection({ x: -1, y: 0 });
  }

  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    setDirection({ x: 1, y: 0 });
  }
});

restartBtn.addEventListener("click", startGame);

startGame();