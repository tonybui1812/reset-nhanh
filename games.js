// Solo Mini-Games + Local 2-Player Split-Screen Battle
window.initGames = function initGames(audio, addEnergy, track = () => {}) {
  // =========================================================
  // 1. Bubble Wrap Pop
  // =========================================================
  const bubbleGrid = document.getElementById("bubble-grid");
  const popCountEl = document.getElementById("pop-count");
  let popCount = 0;

  function buildBubbles() {
    bubbleGrid.innerHTML = "";
    for (let i = 0; i < 24; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bubble-dot";
      b.setAttribute("aria-label", "Bóp bong bóng");
      b.addEventListener("click", () => {
        if (b.classList.contains("popped")) return;
        b.classList.add("popped");
        popCount += 1;
        popCountEl.textContent = String(popCount);
        audio.pop();
        addEnergy(1);
        track("bubble_pop");
        if (bubbleGrid.querySelectorAll(".bubble-dot:not(.popped)").length === 0) {
          audio.chime();
          setTimeout(buildBubbles, 500);
        }
      });
      bubbleGrid.appendChild(b);
    }
  }
  buildBubbles();
  document.getElementById("reset-bubbles").addEventListener("click", () => {
    buildBubbles();
    audio.sparkle();
  });

  // =========================================================
  // 2. Worry Smasher
  // =========================================================
  const worryInput = document.getElementById("worry-input");
  const smashStage = document.getElementById("smash-target");
  const smashEmoji = document.getElementById("smash-emoji");
  const smashLabel = document.getElementById("smash-label");
  const smashHpFill = document.getElementById("smash-hp-fill");
  const smashCountEl = document.getElementById("smash-count");

  let currentWorry = "Chuyện xui";
  let worryHp = 5;
  let smashTotal = 0;
  const monsterIcons = ["👾", "🪨", "💣", "🌩️", "👹"];

  function setWorry(text) {
    currentWorry = (text || "Chuyện xui").trim();
    worryHp = 5;
    smashEmoji.textContent = monsterIcons[Math.floor(Math.random() * monsterIcons.length)];
    smashLabel.textContent = `Chạm liên tục để đập tan "${currentWorry}"!`;
    smashHpFill.style.width = "100%";
  }

  document.querySelectorAll(".tag-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      setWorry(chip.dataset.worry);
      audio.pop();
    });
  });

  document.getElementById("spawn-worry").addEventListener("click", () => {
    setWorry(worryInput.value || "Nỗi bực vô hình");
    worryInput.value = "";
    audio.pop();
  });

  smashStage.addEventListener("click", () => {
    if (worryHp <= 0) {
      setWorry(currentWorry);
      return;
    }
    worryHp -= 1;
    audio.thump();
    smashHpFill.style.width = `${(worryHp / 5) * 100}%`;
    smashEmoji.style.transform = `scale(1.22) rotate(${Math.random() * 24 - 12}deg)`;
    setTimeout(() => { smashEmoji.style.transform = ""; }, 110);

    if (worryHp === 0) {
      smashTotal += 1;
      smashCountEl.textContent = String(smashTotal);
      smashEmoji.textContent = "✨";
      smashLabel.textContent = `"${currentWorry}" đã bay màu! Nhấn tiếp để tạo mục tiêu mới.`;
      audio.chime();
      addEnergy(5);
      track("worry_smash", { worry: currentWorry });
    }
  });

  // =========================================================
  // 3. Game Vui Sub-tabs
  // =========================================================
  document.querySelectorAll(".pill-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.game;
      document.querySelectorAll(".pill-tab").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".game-pane").forEach((p) => p.classList.toggle("active", p.id === `game-${target}`));
      audio.pop();
    });
  });

  // =========================================================
  // 4. Whack-a-Deadline (3x3)
  // =========================================================
  const whackGrid = document.getElementById("whack-grid");
  const whackScoreEl = document.getElementById("whack-score");
  const whackTimeEl = document.getElementById("whack-time");
  const startWhackBtn = document.getElementById("start-whack");

  const holes = [];
  let whackRunning = false;
  let whackScore = 0;
  let whackTime = 20;
  let whackSpawnTimer = null;
  let whackClockTimer = null;

  for (let i = 0; i < 9; i++) {
    const hole = document.createElement("button");
    hole.type = "button";
    hole.className = "whack-hole";
    hole.textContent = "🕳️";
    hole.dataset.type = "empty";
    hole.addEventListener("click", () => {
      if (!whackRunning || hole.dataset.type === "empty") return;
      const t = hole.dataset.type;
      if (t === "bomb") {
        whackScore = Math.max(0, whackScore - 2);
        audio.oops();
      } else if (t === "boba") {
        whackScore += 3;
        audio.chime();
      } else {
        whackScore += 1;
        audio.thump();
      }
      whackScoreEl.textContent = String(whackScore);
      hole.dataset.type = "empty";
      hole.textContent = t === "bomb" ? "💥" : "✨";
      hole.classList.remove("active", "bomb");
      setTimeout(() => {
        if (hole.dataset.type === "empty") hole.textContent = "🕳️";
      }, 180);
    });
    holes.push(hole);
    whackGrid.appendChild(hole);
  }

  startWhackBtn.addEventListener("click", () => {
    if (whackRunning) return;
    whackRunning = true;
    whackScore = 0;
    whackTime = 20;
    whackScoreEl.textContent = "0";
    whackTimeEl.textContent = "20s";
    startWhackBtn.disabled = true;
    startWhackBtn.textContent = "Đang đập...";

    clearInterval(whackSpawnTimer);
    clearInterval(whackClockTimer);

    whackSpawnTimer = setInterval(() => {
      holes.forEach((h) => {
        h.dataset.type = "empty";
        h.textContent = "🕳️";
        h.classList.remove("active", "bomb");
      });
      const count = Math.random() < 0.45 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const idx = Math.floor(Math.random() * 9);
        const roll = Math.random();
        const h = holes[idx];
        if (roll < 0.18) {
          h.dataset.type = "bomb";
          h.textContent = "💣";
          h.classList.add("bomb");
        } else if (roll < 0.34) {
          h.dataset.type = "boba";
          h.textContent = "🧋";
          h.classList.add("active");
        } else {
          const icons = ["⏰", "🐛", "🦟"];
          h.dataset.type = "bug";
          h.textContent = icons[Math.floor(Math.random() * icons.length)];
          h.classList.add("active");
        }
      }
    }, 760);

    whackClockTimer = setInterval(() => {
      whackTime -= 1;
      whackTimeEl.textContent = `${whackTime}s`;
      if (whackTime <= 0) {
        clearInterval(whackSpawnTimer);
        clearInterval(whackClockTimer);
        whackRunning = false;
        holes.forEach((h) => {
          h.dataset.type = "empty";
          h.textContent = "🕳️";
          h.classList.remove("active", "bomb");
        });
        startWhackBtn.disabled = false;
        startWhackBtn.textContent = `▶ Chơi lại (Đạt ${whackScore}đ)`;
        audio.chime();
        addEnergy(Math.max(2, Math.floor(whackScore / 3)));
        track("whack_finish", { score: whackScore });
      }
    }, 1000);
  });

  // =========================================================
  // 5. Catch Arcade (20s)
  // =========================================================
  const arcadeCanvas = document.getElementById("arcade-canvas");
  const aCtx = arcadeCanvas.getContext("2d");
  const arcadeScoreEl = document.getElementById("arcade-score");
  const arcadeTimeEl = document.getElementById("arcade-time");
  const startArcadeBtn = document.getElementById("start-arcade");

  let catX = 180;
  let arcadeRunning = false;
  let arcadeScore = 0;
  let arcadeTimeLeft = 20;
  let items = [];
  let arcadeRaf = null;
  let arcadeTimer = null;

  function drawArcadeIdle() {
    aCtx.fillStyle = "#f0f9ff";
    aCtx.fillRect(0, 0, 360, 290);
    aCtx.font = "42px sans-serif";
    aCtx.textAlign = "center";
    aCtx.fillText("🐱", 180, 140);
    aCtx.fillStyle = "#334155";
    aCtx.font = "bold 15px sans-serif";
    aCtx.fillText("Bấm 'Chơi 20 Giây' để bắt đầu!", 180, 185);
  }
  drawArcadeIdle();

  function moveCatTo(clientX) {
    const rect = arcadeCanvas.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * 360;
    catX = Math.max(28, Math.min(332, relX));
  }

  arcadeCanvas.addEventListener("pointermove", (e) => {
    if (arcadeRunning && (e.buttons > 0 || e.pointerType === "touch" || e.pointerType === "mouse")) {
      moveCatTo(e.clientX);
    }
  });
  arcadeCanvas.addEventListener("pointerdown", (e) => {
    if (arcadeRunning) moveCatTo(e.clientX);
  });
  document.getElementById("move-left").addEventListener("click", () => { catX = Math.max(28, catX - 38); });
  document.getElementById("move-right").addEventListener("click", () => { catX = Math.min(332, catX + 38); });

  startArcadeBtn.addEventListener("click", () => {
    arcadeRunning = true;
    arcadeScore = 0;
    arcadeTimeLeft = 20;
    items = [];
    arcadeScoreEl.textContent = "0";
    arcadeTimeEl.textContent = "20s";
    startArcadeBtn.textContent = "Đang chơi...";
    startArcadeBtn.disabled = true;

    clearInterval(arcadeTimer);
    arcadeTimer = setInterval(() => {
      arcadeTimeLeft -= 1;
      arcadeTimeEl.textContent = `${arcadeTimeLeft}s`;
      if (arcadeTimeLeft <= 0) {
        clearInterval(arcadeTimer);
        arcadeRunning = false;
        cancelAnimationFrame(arcadeRaf);
        startArcadeBtn.disabled = false;
        startArcadeBtn.textContent = "▶ Chơi lại 20s";
        audio.chime();
        addEnergy(Math.max(3, Math.floor(arcadeScore / 2)));
        track("arcade_finish", { score: arcadeScore });
        aCtx.fillStyle = "rgba(15, 23, 42, 0.72)";
        aCtx.fillRect(0, 0, 360, 290);
        aCtx.fillStyle = "#fff";
        aCtx.font = "bold 20px sans-serif";
        aCtx.textAlign = "center";
        aCtx.fillText(`Xong 20 giây! Điểm: ${arcadeScore} 🎉`, 180, 145);
      }
    }, 1000);

    const loop = () => {
      if (!arcadeRunning) return;
      if (Math.random() < 0.07) {
        const good = Math.random() < 0.78;
        items.push({
          x: 24 + Math.random() * 312,
          y: -15,
          speed: 2.3 + Math.random() * 2.2,
          icon: good ? (Math.random() < 0.5 ? "⭐" : "🥟") : "🌧️",
          good
        });
      }
      aCtx.fillStyle = "#e0f2fe";
      aCtx.fillRect(0, 0, 360, 290);

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.speed;
        aCtx.font = "24px sans-serif";
        aCtx.textAlign = "center";
        aCtx.fillText(it.icon, it.x, it.y);

        if (it.y >= 232 && it.y <= 270 && Math.abs(it.x - catX) < 30) {
          if (it.good) {
            arcadeScore += 2;
            audio.sparkle();
          } else {
            arcadeScore = Math.max(0, arcadeScore - 1);
            audio.oops();
          }
          arcadeScoreEl.textContent = String(arcadeScore);
          items.splice(i, 1);
          continue;
        }
        if (it.y > 305) items.splice(i, 1);
      }

      aCtx.font = "36px sans-serif";
      aCtx.textAlign = "center";
      aCtx.fillText("🐱", catX, 264);
      arcadeRaf = requestAnimationFrame(loop);
    };
    arcadeRaf = requestAnimationFrame(loop);
  });

  // =========================================================
  // 6. Memory Match (4x3)
  // =========================================================
  const memGrid = document.getElementById("memory-grid");
  const memMovesEl = document.getElementById("mem-moves");
  const memStatusEl = document.getElementById("mem-status");
  const pairs = ["🐱", "🧋", "🍕", "🌈", "🚀", "🐸"];
  let memFlipped = [];
  let memLocked = false;
  let memMoves = 0;
  let memMatched = 0;

  function initMemory() {
    memGrid.innerHTML = "";
    memFlipped = [];
    memLocked = false;
    memMoves = 0;
    memMatched = 0;
    memMovesEl.textContent = "0";
    memStatusEl.textContent = "Tìm đủ 6 cặp hình giống nhau để sạc pin tinh thần!";

    const deck = [...pairs, ...pairs].sort(() => Math.random() - 0.5);
    deck.forEach((emoji) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "mem-card";
      card.textContent = "?";
      card.dataset.emoji = emoji;
      card.addEventListener("click", () => {
        if (memLocked || card.classList.contains("open") || card.classList.contains("matched")) return;
        card.classList.add("open");
        card.textContent = emoji;
        audio.pop();
        memFlipped.push(card);

        if (memFlipped.length === 2) {
          memMoves += 1;
          memMovesEl.textContent = String(memMoves);
          const [c1, c2] = memFlipped;
          if (c1.dataset.emoji === c2.dataset.emoji) {
            c1.classList.add("matched");
            c2.classList.add("matched");
            memFlipped = [];
            memMatched += 1;
            audio.sparkle();
            if (memMatched === pairs.length) {
              memStatusEl.textContent = `🎉 Tuyệt vời! Bạn ghép xong trong ${memMoves} lượt!`;
              audio.chime();
              addEnergy(6);
              track("memory_win", { moves: memMoves });
            }
          } else {
            memLocked = true;
            setTimeout(() => {
              c1.classList.remove("open");
              c2.classList.remove("open");
              c1.textContent = "?";
              c2.textContent = "?";
              memFlipped = [];
              memLocked = false;
            }, 620);
          }
        }
      });
      memGrid.appendChild(card);
    });
  }
  initMemory();
  document.getElementById("reset-memory").addEventListener("click", () => {
    initMemory();
    audio.pop();
  });

  // =========================================================
  // 7. Spin Wheel
  // =========================================================
  const wheelCanvas = document.getElementById("wheel-canvas");
  const wCtx = wheelCanvas.getContext("2d");
  const wheelResult = document.getElementById("wheel-result");
  const spinBtn = document.getElementById("spin-wheel-btn");

  const wheelSlices = [
    { label: "Uống nước mát", color: "#fde047", tip: "🥤 Uống ngay một ngụm nước mát cho tỉnh táo nè!" },
    { label: "Nhắn đứa bạn", color: "#93c5fd", tip: "📱 Nhắn tin rủ đứa bạn đi ăn vặt hoặc gửi meme cho nó!" },
    { label: "Vươn vai 15s", color: "#86efac", tip: "🙆 Đứng dậy vươn vai hít sâu 3 cái nào!" },
    { label: "Ăn món ngon", color: "#fda4af", tip: "🧋 Hôm nay cho phép bản thân tự thưởng 1 món ăn vặt!" },
    { label: "Nghe 1 bài tủ", color: "#d8b4fe", tip: "🎧 Mở ngay bài hát tủ của bạn và nghe trọn 3 phút!" },
    { label: "Cười 1 cái", color: "#fdba74", tip: "😁 Cười mỉm 5 giây — não sẽ tưởng bạn đang rất vui đó!" }
  ];
  let wheelAngle = 0;
  let spinning = false;

  function drawWheel() {
    const cx = 140;
    const cy = 140;
    const r = 130;
    const arc = (Math.PI * 2) / wheelSlices.length;
    wCtx.clearRect(0, 0, 280, 280);

    wheelSlices.forEach((s, i) => {
      const start = wheelAngle + i * arc;
      wCtx.beginPath();
      wCtx.moveTo(cx, cy);
      wCtx.arc(cx, cy, r, start, start + arc);
      wCtx.fillStyle = s.color;
      wCtx.fill();
      wCtx.strokeStyle = "#1e293b";
      wCtx.lineWidth = 2;
      wCtx.stroke();

      wCtx.save();
      wCtx.translate(cx, cy);
      wCtx.rotate(start + arc / 2);
      wCtx.fillStyle = "#1e293b";
      wCtx.font = "bold 12px sans-serif";
      wCtx.textAlign = "right";
      wCtx.fillText(s.label, r - 12, 4);
      wCtx.restore();
    });

    wCtx.beginPath();
    wCtx.arc(cx, cy, 18, 0, Math.PI * 2);
    wCtx.fillStyle = "#fff";
    wCtx.fill();
    wCtx.stroke();
  }
  drawWheel();

  spinBtn.addEventListener("click", () => {
    if (spinning) return;
    spinning = true;
    spinBtn.disabled = true;
    wheelResult.classList.add("hidden");
    let velocity = 0.28 + Math.random() * 0.16;
    let lastTickIdx = -1;

    const anim = () => {
      wheelAngle += velocity;
      velocity *= 0.982;
      drawWheel();

      const arc = (Math.PI * 2) / wheelSlices.length;
      const pointerAngle = (-Math.PI / 2 - wheelAngle) % (Math.PI * 2);
      const norm = (pointerAngle + Math.PI * 2) % (Math.PI * 2);
      const idx = Math.floor(norm / arc) % wheelSlices.length;
      if (idx !== lastTickIdx) {
        lastTickIdx = idx;
        audio.tick();
      }

      if (velocity > 0.004) {
        requestAnimationFrame(anim);
      } else {
        spinning = false;
        spinBtn.disabled = false;
        const chosen = wheelSlices[idx];
        wheelResult.textContent = chosen.tip;
        wheelResult.classList.remove("hidden");
        audio.chime();
        addEnergy(3);
        track("wheel_spin", { result: chosen.label });
      }
    };
    requestAnimationFrame(anim);
  });

  // =========================================================
  // 8. Local 2-Player Split-Screen Battle
  // =========================================================
  const p1Zone = document.getElementById("p1-tap-zone");
  const p2Zone = document.getElementById("p2-tap-zone");
  const p1TapsEl = document.getElementById("p1-taps");
  const p2TapsEl = document.getElementById("p2-taps");
  const tugFill = document.getElementById("tug-fill");
  const localTimerEl = document.getElementById("local-timer");
  const localResultEl = document.getElementById("local-result");
  const startLocalBtn = document.getElementById("start-local2p");

  let localRunning = false;
  let p1Taps = 0;
  let p2Taps = 0;
  let localSecs = 10;
  let localInterval = null;

  function updateTug() {
    const diff = p1Taps - p2Taps;
    const pct = Math.max(5, Math.min(95, 50 + diff * 2.5));
    tugFill.style.width = `${pct}%`;
  }

  p1Zone.addEventListener("click", () => {
    if (!localRunning) return;
    p1Taps += 1;
    p1TapsEl.textContent = String(p1Taps);
    updateTug();
    audio.pop();
  });

  p2Zone.addEventListener("click", () => {
    if (!localRunning) return;
    p2Taps += 1;
    p2TapsEl.textContent = String(p2Taps);
    updateTug();
    audio.thump();
  });

  startLocalBtn.addEventListener("click", () => {
    localRunning = true;
    p1Taps = 0;
    p2Taps = 0;
    localSecs = 10;
    p1TapsEl.textContent = "0";
    p2TapsEl.textContent = "0";
    updateTug();
    localTimerEl.textContent = "10s";
    localResultEl.classList.add("hidden");
    startLocalBtn.disabled = true;
    startLocalBtn.textContent = "Đang thi đấu...";

    clearInterval(localInterval);
    localInterval = setInterval(() => {
      localSecs -= 1;
      localTimerEl.textContent = `${localSecs}s`;
      if (localSecs <= 0) {
        clearInterval(localInterval);
        localRunning = false;
        startLocalBtn.disabled = false;
        startLocalBtn.textContent = "▶ Đấu Lại 10 Giây";
        let msg = `🤝 Hòa nhau (${p1Taps} - ${p2Taps})! Cả hai đều nhanh tay!`;
        if (p1Taps > p2Taps) msg = `🏆 Người 1 thắng (${p1Taps} vs ${p2Taps})! Người 2 mời trà sữa nhé!`;
        else if (p2Taps > p1Taps) msg = `🏆 Người 2 thắng (${p2Taps} vs ${p1Taps})! Người 1 mời trà sữa nhé!`;
        localResultEl.textContent = msg;
        localResultEl.classList.remove("hidden");
        audio.chime();
        addEnergy(5);
        track("local2p_finish");
      }
    }, 1000);
  });
};
