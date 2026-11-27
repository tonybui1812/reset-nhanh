window.initExtraGames = function initExtraGames(audio, addEnergy, track = () => {}) {
  // Thêm nút tab
  const tabContainer = document.querySelector('.pill-tabs');
  const numtapTab = document.createElement('button');
  numtapTab.className = 'pill-tab';
  numtapTab.dataset.game = 'numtap';
  numtapTab.textContent = '⚡ Bấm Số';
  tabContainer.appendChild(numtapTab);

  // Thêm pane game
  const gamesContainer = document.getElementById('tab-games');
  const numtapPane = document.createElement('div');
  numtapPane.id = 'game-numtap';
  numtapPane.className = 'game-pane';
  numtapPane.innerHTML = `
    <div class="card">
      <div class="card-top">
        <h2>⚡ Bấm Số Theo Thứ Tự</h2>
        <span class="pill-small">Thời gian: <strong id="numtap-timer">0.0</strong>s</span>
      </div>
      <p id="numtap-status" class="hint-text">Bấm các số theo thứ tự 1 → 16 để sạc pin!</p>
      <div id="numtap-grid" class="numtap-grid"></div>
      <button id="reset-numtap" class="btn-soft">🔄 Chơi lại</button>
    </div>
  `;
  gamesContainer.appendChild(numtapPane);

  // CSS
  const style = document.createElement('style');
  style.textContent = `
    .numtap-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin: 16px 0;
    }
    
    .numtap-cell {
      aspect-ratio: 1;
      border-radius: 12px;
      border: 2px solid #cbd5e1;
      background: linear-gradient(135deg, #f0f9ff, #e0f2fe);
      font-size: 1.55rem;
      font-weight: 800;
      color: #0284c7;
      cursor: pointer;
      display: grid;
      place-items: center;
      transition: transform 0.15s ease, background 0.15s ease;
    }
    
    .numtap-cell.done {
      background: #dcfce7;
      border-color: #22c55e;
      transform: scale(0.95);
    }
    
    .numtap-cell.wrong {
      animation: numtap-shake 0.3s ease-in-out;
    }
    
    @keyframes numtap-shake {
      0%, 100% { transform: translateX(0); }
      20%, 60% { transform: translateX(-5px); }
      40%, 80% { transform: translateX(5px); }
    }
    
    .numtap-cell.active {
      background: #fff;
      border-color: #38bdf8;
    }
  `;
  document.head.appendChild(style);

  // Biến trạng thái
  let numtapGrid = [];
  let numtapTimer = null;
  let numtapStartTime = null;
  let numtapCurrent = 1;
  let numtapMoves = 0;

  function initNumTap() {
    const grid = document.getElementById('numtap-grid');
    grid.innerHTML = '';
    numtapGrid = [];
    numtapCurrent = 1;
    numtapMoves = 0;
    document.getElementById('numtap-timer').textContent = '0.0';
    document.getElementById('numtap-status').textContent = 'Bấm các số theo thứ tự 1 → 16 để sạc pin!';
    
    // Tạo mảng số từ 1 đến 16
    let numbers = Array.from({length: 16}, (_, i) => i + 1);
    // Xáo trộn
    for (let i = numbers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }

    numbers.forEach((num, index) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'numtap-cell';
      cell.textContent = String(num);
      cell.dataset.value = num;
      cell.addEventListener('click', () => handleNumTapClick(cell, num));
      grid.appendChild(cell);
      numtapGrid.push({ element: cell, value: num });
    });

    // Reset timer
    if (numtapTimer) clearInterval(numtapTimer);
    numtapStartTime = null;
  }

  function handleNumTapClick(cell, value) {
    if (numtapStartTime === null) {
      numtapStartTime = Date.now();
      startTimer();
    }
    
    if (cell.classList.contains('done') || numtapCurrent > 16) return;
    if (value === numtapCurrent) {
      cell.classList.add('done');
      audio.pop();
      numtapCurrent++;
      numtapMoves++;
      
      if (numtapCurrent > 16) {
        finishGame();
      }
    } else {
      cell.classList.add('wrong');
      audio.oops();
      setTimeout(() => {
        cell.classList.remove('wrong');
      }, 300);
    }
  }

  function startTimer() {
    numtapTimer = setInterval(() => {
      if (numtapStartTime) {
        const elapsed = (Date.now() - numtapStartTime) / 1000;
        document.getElementById('numtap-timer').textContent = elapsed.toFixed(1);
      }
    }, 100);
  }

  function finishGame() {
    clearInterval(numtapTimer);
    const time = parseFloat(document.getElementById('numtap-timer').textContent);
    const bestTime = localStorage.getItem('reset-nhanh-numtap-best');
    
    if (!bestTime || time < parseFloat(bestTime)) {
      localStorage.setItem('reset-nhanh-numtap-best', String(time));
      document.getElementById('numtap-status').textContent = `🎉 Kỷ lục mới: ${time.toFixed(1)}s!`;
    } else {
      document.getElementById('numtap-status').textContent = `⏱️ Thời gian: ${time.toFixed(1)}s`;
    }
    
    audio.chime();
    addEnergy(6);
    track("number_tap_win", { seconds: time });
  }

  // Gắn sự kiện cho tab
  numtapTab.addEventListener('click', () => {
    document.querySelectorAll(".pill-tab").forEach(b => b.classList.toggle("active", b === numtapTab));
    document.querySelectorAll(".game-pane").forEach(p => p.classList.toggle("active", p.id === "game-numtap"));
  });

  // Gắn sự kiện cho nút chơi lại
  document.getElementById('reset-numtap').addEventListener('click', () => {
    initNumTap();
    audio.sparkle();
  });

  // Khởi tạo ban đầu
  initNumTap();
};
