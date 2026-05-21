/**
 * xBRK // BREAKOUT GAME - xAI INSPIRED
 * 
 * ゲームのコアロジックと当たり判定処理
 */

// Canvas & Context の取得
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI要素の取得
const scoreDisplay = document.getElementById('score-display');
const blocksDisplay = document.getElementById('blocks-display');
const highscoreDisplay = document.getElementById('highscore-display');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const statusText = document.getElementById('status-text');
const statusDot = document.getElementById('status-dot');

// 高DPIディスプレイ（Retinaなど）向けにCanvasサイズをスケーリング
function resizeCanvas() {
  const rect = canvas.parentNode.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  
  // 表示サイズを設定
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  
  // バッファサイズをピクセル比率に合わせてスケーリング
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  
  // 描画座標系を表示解像度（800x600想定）に統一
  ctx.scale(canvas.width / 800, canvas.height / 600);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ゲーム状態の定義
const STATE = {
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAMEOVER: 'GAMEOVER',
  WIN: 'WIN'
};
let gameState = STATE.READY;

// スコアとゲームパラメーター
let score = 0;
let highScore = localStorage.getItem('xbrk_highscore') ? parseInt(localStorage.getItem('xbrk_highscore')) : 0;
highscoreDisplay.textContent = String(highScore).padStart(4, '0');

// パドルの初期設定
const paddle = {
  width: 110,
  height: 10,
  x: (800 - 110) / 2, // 中央配置
  y: 560,
  speed: 8,
  isMovingLeft: false,
  isMovingRight: false
};

// ボールの初期設定（ブルータリズムに合わせたシャープな正方形）
const ball = {
  size: 10,
  x: 400,
  y: 500,
  dx: 0,
  dy: 0,
  baseSpeed: 5
};

// ブロックの初期設定
const blockRows = 5;
const blockCols = 8;
const blockWidth = 84;
const blockHeight = 16;
const blockPadding = 8;
const blockOffsetTop = 60;
const blockOffsetLeft = 36;
let blocks = [];

// ブロック配列データの初期化
function initBlocks() {
  blocks = [];
  let remainingCount = 0;
  for (let r = 0; r < blockRows; r++) {
    blocks[r] = [];
    for (let c = 0; c < blockCols; c++) {
      blocks[r][c] = {
        x: c * (blockWidth + blockPadding) + blockOffsetLeft,
        y: r * (blockHeight + blockPadding) + blockOffsetTop,
        width: blockWidth,
        height: blockHeight,
        active: true // このフラグが false になるとブロックが「消える」
      };
      remainingCount++;
    }
  }
  blocksDisplay.textContent = String(remainingCount).padStart(2, '0');
}

// ゲームのリセット処理
function resetGame() {
  score = 0;
  scoreDisplay.textContent = '0000';
  
  paddle.x = (800 - paddle.width) / 2;
  
  ball.x = 400;
  ball.y = 500;
  ball.dx = 0;
  ball.dy = 0;
  
  initBlocks();
  setGameState(STATE.READY);
}

// 状態遷移とUI更新
function setGameState(newState) {
  gameState = newState;
  
  // UI上のステータスバッジの更新
  statusText.textContent = gameState;
  
  if (gameState === STATE.PLAYING) {
    statusDot.style.backgroundColor = '#60a5fa'; // Blue for active simulation
    startBtn.textContent = 'Pause Simulation';
  } else if (gameState === STATE.PAUSED) {
    statusDot.style.backgroundColor = '#f59e0b'; // Amber for pause
    startBtn.textContent = 'Resume Simulation';
  } else if (gameState === STATE.GAMEOVER) {
    statusDot.style.backgroundColor = '#ef4444'; // Red for game over
    startBtn.textContent = 'Restart Simulation';
  } else if (gameState === STATE.WIN) {
    statusDot.style.backgroundColor = '#10b981'; // Emerald for clear
    startBtn.textContent = 'Simulation Completed';
  } else {
    statusDot.style.backgroundColor = '#ffffff'; // Default White
    startBtn.textContent = 'Start Simulation';
  }
}

// ゲーム開始処理
function startSimulation() {
  if (gameState === STATE.READY || gameState === STATE.GAMEOVER || gameState === STATE.WIN) {
    if (gameState === STATE.GAMEOVER || gameState === STATE.WIN) {
      resetGame();
    }
    // 初期のボール発射方向をランダムに設定（上方向）
    const angle = (Math.random() * 60 - 30) * Math.PI / 180; // -30度から30度
    ball.dx = ball.baseSpeed * Math.sin(angle);
    ball.dy = -ball.baseSpeed * Math.cos(angle);
    setGameState(STATE.PLAYING);
  } else if (gameState === STATE.PLAYING) {
    setGameState(STATE.PAUSED);
  } else if (gameState === STATE.PAUSED) {
    setGameState(STATE.PLAYING);
  }
}

// キーボード入力イベントハンドラー
window.addEventListener('keydown', (e) => {
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
    paddle.isMovingLeft = true;
  }
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
    paddle.isMovingRight = true;
  }
  if (e.key === ' ') {
    e.preventDefault(); // スペースキーによるスクロール防止
    startSimulation();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
    paddle.isMovingLeft = false;
  }
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
    paddle.isMovingRight = false;
  }
});

// マウス/タッチ移動によるパドル操作
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  // マウスのX座標をCanvas内の0〜800のスケールに変換
  const relativeX = ((e.clientX - rect.left) / rect.width) * 800;
  
  // パドルの中心がマウス位置に来るように設定
  paddle.x = relativeX - paddle.width / 2;
  
  // 画面外へはみ出さないように補正
  if (paddle.x < 0) {
    paddle.x = 0;
  } else if (paddle.x > 800 - paddle.width) {
    paddle.x = 800 - paddle.width;
  }
});

// ボタンのクリックイベントバインド
startBtn.addEventListener('click', startSimulation);
resetBtn.addEventListener('click', resetGame);

/**
 * 精密な当たり判定（コリジョン・ディテクション）と消去処理
 */
function handleCollisions() {
  // 1. 壁との衝突判定 (左右)
  if (ball.x < 0) {
    ball.x = 0;
    ball.dx = -ball.dx;
  } else if (ball.x + ball.size > 800) {
    ball.x = 800 - ball.size;
    ball.dx = -ball.dx;
  }
  
  // 2. 天井との衝突判定
  if (ball.y < 0) {
    ball.y = 0;
    ball.dy = -ball.dy;
  }
  
  // 3. パドルとの衝突判定 (AABBによる交差判定)
  if (
    ball.x + ball.size > paddle.x &&
    ball.x < paddle.x + paddle.width &&
    ball.y + ball.size > paddle.y &&
    ball.y < paddle.y + paddle.height
  ) {
    // めり込みを防止するためボールをパドルの上辺に配置
    ball.y = paddle.y - ball.size;
    
    // パドルに当たった位置によって反射角度を決定する
    // 中央からどれだけ離れているか（-0.5 から 0.5 の範囲）
    const hitPoint = (ball.x + ball.size / 2 - (paddle.x + paddle.width / 2)) / paddle.width;
    
    // 最大反射角を約60度にする
    const maxAngle = 60 * Math.PI / 180;
    const angle = hitPoint * maxAngle;
    
    ball.dx = ball.baseSpeed * Math.sin(angle);
    ball.dy = -ball.baseSpeed * Math.cos(angle);
  }
  
  // 4. ブロックとの衝突判定（配列データへの走査）
  let activeBlockCount = 0;
  
  for (let r = 0; r < blockRows; r++) {
    for (let c = 0; c < blockCols; c++) {
      const b = blocks[r][c];
      
      if (b.active) {
        activeBlockCount++;
        
        // AABB (Axis-Aligned Bounding Box) 交差チェック
        if (
          ball.x + ball.size > b.x &&
          ball.x < b.x + b.width &&
          ball.y + ball.size > b.y &&
          ball.y < b.y + b.height
        ) {
          // ==========================================
          // 【今回の本題】ブロックのフラグを false にして消去
          // ==========================================
          b.active = false;
          activeBlockCount--;
          
          // スコア加算
          score += 10;
          scoreDisplay.textContent = String(score).padStart(4, '0');
          
          // ハイスコアの更新
          if (score > highScore) {
            highScore = score;
            highscoreDisplay.textContent = String(highScore).padStart(4, '0');
            localStorage.setItem('xbrk_highscore', highScore);
          }
          
          // 衝突方向の計算（めり込み補正を含む）
          // 各境界への重なり（侵入深さ）を算出
          const overlapLeft = (ball.x + ball.size) - b.x;
          const overlapRight = (b.x + b.width) - ball.x;
          const overlapTop = (ball.y + ball.size) - b.y;
          const overlapBottom = (b.y + b.height) - ball.y;
          
          const minOverlapX = Math.min(overlapLeft, overlapRight);
          const minOverlapY = Math.min(overlapTop, overlapBottom);
          
          // 侵入深さが浅い側の軸で跳ね返す（めり込みを防ぎ、正確な軸方向に跳ね返す）
          if (minOverlapX < minOverlapY) {
            // X軸方向の衝突（ブロックの左右側面に衝突）
            ball.dx = -ball.dx;
            if (overlapLeft < overlapRight) {
              ball.x = b.x - ball.size; // 左側に補正
            } else {
              ball.x = b.x + b.width; // 右側に補正
            }
          } else {
            // Y軸方向の衝突（ブロックの上下底面に衝突）
            ball.dy = -ball.dy;
            if (overlapTop < overlapBottom) {
              ball.y = b.y - ball.size; // 上側に補正
            } else {
              ball.y = b.y + b.height; // 下側に補正
            }
          }
          
          // 1回のフレームで複数のブロックと同時に当たり判定処理が発生した場合の暴走を防ぐため、
          // 1ブロック処理した時点でループを抜け出す（※斜め当て時の複数破壊を許容する場合は抜けない）
          break;
        }
      }
    }
  }
  
  // 残りブロック数を画面に反映
  blocksDisplay.textContent = String(activeBlockCount).padStart(2, '0');
  
  // 5. クリア（WIN）判定: 全てのブロックが消去された場合
  if (activeBlockCount === 0 && gameState === STATE.PLAYING) {
    setGameState(STATE.WIN);
  }
  
  // 6. 下部への落下判定 (ゲームオーバー)
  if (ball.y > 600) {
    setGameState(STATE.GAMEOVER);
  }
}

// 物理演算と移動
function updatePhysics() {
  if (gameState !== STATE.PLAYING) return;
  
  // パドルの移動 (キーボード入力に基づく)
  if (paddle.isMovingLeft) {
    paddle.x -= paddle.speed;
    if (paddle.x < 0) paddle.x = 0;
  }
  if (paddle.isMovingRight) {
    paddle.x += paddle.speed;
    if (paddle.x > 800 - paddle.width) paddle.x = 800 - paddle.width;
  }
  
  // ボールの移動
  ball.x += ball.dx;
  ball.y += ball.dy;
  
  // 当たり判定の実行
  handleCollisions();
}

// 描画処理（xAIブルータリズムに基づく極限のシンプルさ）
function draw() {
  // 1. Canvasのクリア
  ctx.fillStyle = '#1f2228';
  ctx.fillRect(0, 0, 800, 600);
  
  // 2. ブロックの描画
  for (let r = 0; r < blockRows; r++) {
    for (let c = 0; c < blockCols; c++) {
      const b = blocks[r][c];
      if (b.active) {
        // 白の透過背景（xAI Surface Level 1/2）
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(b.x, b.y, b.width, b.height);
        
        // 白の極細ボーダー (シャープな角 0px)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x, b.y, b.width, b.height);
      }
    }
  }
  
  // 3. パドルの描画（シャープなソリッドホワイト矩形）
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
  
  // 4. ボールの描画（シャープなソリッドホワイト正方形）
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ball.x, ball.y, ball.size, ball.size);
  
  // 5. ゲーム状態別のオーバーレイ描画
  if (gameState !== STATE.PLAYING && gameState !== STATE.PAUSED) {
    // 半透明のダークスクリーン
    ctx.fillStyle = 'rgba(31, 34, 40, 0.85)';
    ctx.fillRect(0, 0, 800, 600);
    
    ctx.font = '300 24px "Geist Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    
    if (gameState === STATE.READY) {
      ctx.fillText('xBRK // SIMULATION READY', 400, 280);
      ctx.font = '14px "Geist Mono", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('PRESS SPACE OR CLICK START TO INITIALIZE', 400, 320);
    } else if (gameState === STATE.GAMEOVER) {
      ctx.fillText('xBRK // SIMULATION TERMINATED', 400, 280);
      ctx.font = '14px "Geist Mono", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('SYSTEM LOSS. CLICK RESTART TO TRY AGAIN', 400, 320);
    } else if (gameState === STATE.WIN) {
      ctx.fillText('xBRK // SIMULATION COMPLETE', 400, 280);
      ctx.font = '14px "Geist Mono", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('SYSTEM FULLY RESTORED. CONGRATULATIONS', 400, 320);
    }
  } else if (gameState === STATE.PAUSED) {
    // ポーズ時の半透明オーバーレイ
    ctx.fillStyle = 'rgba(31, 34, 40, 0.6)';
    ctx.fillRect(0, 0, 800, 600);
    
    ctx.font = '300 24px "Geist Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('xBRK // SIMULATION PAUSED', 400, 300);
  }
}

// メインゲームループ (60FPS)
function gameLoop() {
  updatePhysics();
  draw();
  requestAnimationFrame(gameLoop);
}

// 初期化実行
initBlocks();
requestAnimationFrame(gameLoop);
