(() => {
  const audio = window.moodAudio;

  // Energy Score & Taglines
  let energy = 0;
  const energyEl = document.getElementById("energy-score");
  const taglineEl = document.getElementById("mood-tagline");
  const taglines = [
    "Hết bực trong một nốt nhạc",
    "Cho phép bản thân nghỉ 60 giây",
    "Mọi chuyện rồi cũng qua, trà sữa còn đó",
    "Pin tinh thần đang sạc lại ⚡"
  ];

  function addEnergy(pts) {
    energy += pts;
    energyEl.textContent = String(energy);
    taglineEl.textContent = taglines[Math.min(taglines.length - 1, Math.floor(energy / 10))];
  }

  // Mute Toggle
  const muteBtn = document.getElementById("mute-toggle");
  muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? "🔇" : "🔊";
  });

  // =========================================================
  // Bottom Navigation (5 Tabs) & Chill Sub-tabs
  // =========================================================
  const navBtns = document.querySelectorAll(".nav-btn");
  const tabViews = document.querySelectorAll(".tab-view");
  let activeTab = "relief";

  function switchTab(tabName) {
    activeTab = tabName;
    navBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
    tabViews.forEach((v) => v.classList.toggle("active", v.id === `tab-${tabName}`));
  }

  navBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
      audio.pop();
    });
  });

  document.querySelectorAll("[data-csub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.csub;
      document.querySelectorAll("[data-csub]").forEach((b) => b.classList.toggle("active", b === btn));
      document.getElementById("csub-riddles").classList.toggle("active", target === "riddles");
      document.getElementById("csub-shorts").classList.toggle("active", target === "shorts");
      audio.pop();
    });
  });

  // Init Profile, Solo Games & Friends Room Modules
  const profile = window.initProfile(audio, switchTab);
  window.initGames(audio, addEnergy, profile.track);
  window.initExtraGames(audio, addEnergy, profile.track);
  window.initFriends(audio, addEnergy, () => switchTab("friends"), profile.track);

  // =========================================================
  // Interactive Comic Strips
  // =========================================================
  const episodes = window.COMIC_EPISODES;
  let epIdx = 0;
  let panelIdx = 0;
  let chosenReply = null;

  const epBadge = document.getElementById("comic-ep-badge");
  const comicArt = document.getElementById("comic-art");
  const comicDialogue = document.getElementById("comic-dialogue");
  const comicChoices = document.getElementById("comic-choices");
  const nextPanelBtn = document.getElementById("comic-next-panel");

  function renderComic() {
    const ep = episodes[epIdx];
    const panel = ep.panels[panelIdx];
    epBadge.textContent = `${ep.title} (${panelIdx + 1}/${ep.panels.length})`;

    if (chosenReply) {
      comicArt.innerHTML = chosenReply.replySvg;
      comicDialogue.innerHTML = `<span class="comic-speaker">${chosenReply.replySpeaker}</span>${chosenReply.replyText}`;
      comicChoices.innerHTML = "";
      nextPanelBtn.textContent = "Đọc lại tập này ↻";
      return;
    }

    comicArt.innerHTML = panel.svg;
    comicDialogue.innerHTML = `<span class="comic-speaker">${panel.speaker}</span>${panel.text}`;
    comicChoices.innerHTML = "";

    if (panel.choices) {
      nextPanelBtn.textContent = "Chọn đáp án ☝️";
      panel.choices.forEach((ch, choiceIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = ch.label;
        btn.addEventListener("click", () => {
          chosenReply = ch;
          audio.chime();
          addEnergy(4);
          profile.track("comic_choice", { choiceIndex: choiceIdx });
          renderComic();
        });
        comicChoices.appendChild(btn);
      });
    } else if (panelIdx === ep.panels.length - 1) {
      nextPanelBtn.textContent = "Sang tập tiếp theo ▶";
    } else {
      nextPanelBtn.textContent = "Đọc tiếp ▶";
    }
  }

  nextPanelBtn.addEventListener("click", () => {
    const ep = episodes[epIdx];
    const panel = ep.panels[panelIdx];
    if (chosenReply) {
      chosenReply = null;
      panelIdx = 0;
    } else if (panel.choices) {
      audio.oops();
      return;
    } else if (panelIdx < ep.panels.length - 1) {
      panelIdx += 1;
      audio.pop();
      profile.track("comic_read");
    } else {
      epIdx = (epIdx + 1) % episodes.length;
      panelIdx = 0;
      audio.chime();
      addEnergy(3);
      profile.track("comic_read");
    }
    renderComic();
  });

  document.getElementById("comic-prev-ep").addEventListener("click", () => {
    epIdx = (epIdx - 1 + episodes.length) % episodes.length;
    panelIdx = 0;
    chosenReply = null;
    audio.pop();
    renderComic();
  });

  document.getElementById("comic-next-ep").addEventListener("click", () => {
    epIdx = (epIdx + 1) % episodes.length;
    panelIdx = 0;
    chosenReply = null;
    audio.pop();
    renderComic();
  });
  renderComic();

  // =========================================================
  // Quick Riddles
  // =========================================================
  const riddles = [
    {
      q: "Con gì sáng đi bốn chân, trưa đi hai chân, tối đi ba chân... nhưng riêng thứ Hai thì chẳng muốn bước chân nào?",
      options: ["Con người (đặc biệt là dân văn phòng)", "Con rết đi lạc", "Con mèo lười"],
      ans: 0,
      hint: "Đây là câu đố kinh điển của Nhân sư, có thêm chút muối văn phòng.",
      explain: "Chính xác! Con người: lúc nhỏ bò, lớn đi 2 chân, già chống gậy — còn sáng thứ Hai thì nằm bẹp luôn."
    },
    {
      q: "Cái gì càng chia sẻ nhiều với người khác thì bạn lại càng có nhiều thêm?",
      options: ["Tiền trong ví", "Nụ cười và niềm vui", "Mật khẩu Wi-Fi"],
      ans: 1,
      hint: "Chia tiền thì hết, chia cái này thì cả hai cùng vui.",
      explain: "Đúng rồi! Cười với người khác một cái là tự dưng thấy nhẹ lòng hơn hẳn."
    },
    {
      q: "Một con tàu điện chạy về hướng Bắc, gió thổi về hướng Nam. Vậy khói tàu bay về hướng nào?",
      options: ["Hướng Nam", "Hướng Bắc", "Tàu điện thì làm gì có khói!"],
      ans: 2,
      hint: "Đọc kỹ loại tàu ở đầu câu nhé!",
      explain: "Chuẩn không cần chỉnh! Tàu chạy bằng điện nên không có khói nha."
    },
    {
      q: "Cái gì bạn có thể cầm bằng tay trái, nhưng KHÔNG BAO GIỜ cầm được bằng tay phải?",
      options: ["Chiếc đũa", "Khuỷu tay phải của chính bạn", "Cốc trà sữa"],
      ans: 1,
      hint: "Thử giơ tay phải lên tự sờ xem sao!",
      explain: "Haha chuẩn luôn! Không ai tự cầm được khuỷu tay phải bằng chính bàn tay phải cả."
    },
    {
      q: "Tháng nào trong năm có 28 ngày?",
      options: ["Chỉ mỗi tháng Hai", "Tháng Hai năm nhuận", "Cả 12 tháng đều có ít nhất 28 ngày!"],
      ans: 2,
      hint: "Đọc kỹ câu chữ kẻo sập bẫy!",
      explain: "Quá tỉnh! Tháng nào cũng có ngày 1 đến ngày 28 hết trơn."
    },
    {
      q: "Trong một cuộc đua, bạn vừa vượt qua người đang đứng ở vị trí thứ 2. Vậy bạn đang đứng thứ mấy?",
      options: ["Thứ nhất", "Thứ hai", "Thứ ba"],
      ans: 1,
      hint: "Bạn chiếm chỗ của người thứ 2, chứ chưa vượt người thứ 1 đâu nha.",
      explain: "Chuẩn xác! Vượt người thứ 2 thì bạn thế chỗ ở vị trí thứ 2 đó."
    }
  ];

  let riddleIdx = 0;
  let streak = 0;
  let answeredCurrent = false;

  const rProg = document.getElementById("riddle-progress");
  const rStreak = document.getElementById("riddle-streak");
  const rQuestion = document.getElementById("riddle-question");
  const rOptions = document.getElementById("riddle-options");
  const rFeedback = document.getElementById("riddle-feedback");

  function renderRiddle() {
    const r = riddles[riddleIdx];
    answeredCurrent = false;
    rProg.textContent = `Câu ${riddleIdx + 1} / ${riddles.length}`;
    rQuestion.textContent = r.q;
    rFeedback.classList.add("hidden");
    rFeedback.textContent = "";
    rOptions.innerHTML = "";

    r.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "riddle-opt";
      btn.textContent = opt;
      btn.addEventListener("click", () => {
        if (answeredCurrent) return;
        answeredCurrent = true;
        if (idx === r.ans) {
          btn.classList.add("correct");
          streak += 1;
          audio.chime();
          addEnergy(4);
          profile.track("riddle_answer", { correct: true });
        } else {
          btn.classList.add("wrong");
          rOptions.children[r.ans].classList.add("correct");
          streak = 0;
          audio.oops();
          profile.track("riddle_answer", { correct: false });
        }
        rStreak.textContent = String(streak);
        rFeedback.textContent = r.explain;
        rFeedback.classList.remove("hidden");
      });
      rOptions.appendChild(btn);
    });
  }

  document.getElementById("riddle-hint-btn").addEventListener("click", () => {
    rFeedback.textContent = `💡 Gợi ý: ${riddles[riddleIdx].hint}`;
    rFeedback.classList.remove("hidden");
    audio.pop();
  });

  document.getElementById("riddle-next-btn").addEventListener("click", () => {
    riddleIdx = (riddleIdx + 1) % riddles.length;
    audio.pop();
    renderRiddle();
  });
  renderRiddle();

  // =========================================================
  // Interactive Canvas Shorts ("Clip Chill")
  // =========================================================
  const shortCanvas = document.getElementById("short-canvas");
  const sCtx = shortCanvas.getContext("2d");
  const shortCaption = document.getElementById("short-caption");
  const shortBadge = document.getElementById("short-badge");

  let activeShort = "fireworks";
  const particles = [];
  const raindrops = Array.from({ length: 42 }, () => ({
    x: Math.random() * 360,
    y: Math.random() * 360,
    len: 10 + Math.random() * 14,
    speed: 4 + Math.random() * 4
  }));

  function launchFirework(x, y, fromUser = false) {
    const colors = ["#fde047", "#fb7185", "#38bdf8", "#34d399", "#c084fc"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22;
      const spd = 1.5 + Math.random() * 3;
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 1,
        color
      });
    }
    if (fromUser) {
      audio.sparkle();
      addEnergy(1);
    }
  }

  shortCanvas.addEventListener("pointerdown", (e) => {
    if (activeShort !== "fireworks") return;
    const rect = shortCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 360;
    const y = ((e.clientY - rect.top) / rect.height) * 360;
    launchFirework(x, y, true);
  });

  const shortMeta = {
    fireworks: ["Clip 1 / 3", "Chạm vào trời đêm để bắn pháo hoa mini ✨"],
    raincat: ["Clip 2 / 3", "Mèo đang ngắm mưa rơi ngoài hiên. Cứ để mặc thế giới ồn ào 🌧️"],
    breathe: ["Clip 3 / 3", "Hít vào khi mây phồng lên, thở ra khi mây nhỏ lại ☁️"]
  };

  document.querySelectorAll(".short-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeShort = pill.dataset.short;
      document.querySelectorAll(".short-pill").forEach((p) => p.classList.toggle("active", p === pill));
      shortBadge.textContent = shortMeta[activeShort][0];
      shortCaption.textContent = shortMeta[activeShort][1];
      audio.pop();
      profile.track("short_view", { mode: activeShort });
    });
  });

  let tick = 0;
  function renderShorts() {
    tick += 1;
    if (activeTab === "chill") {
      if (activeShort === "fireworks") {
        sCtx.fillStyle = "rgba(15, 23, 42, 0.22)";
        sCtx.fillRect(0, 0, 360, 360);
        if (tick % 75 === 0) {
          launchFirework(70 + Math.random() * 220, 60 + Math.random() * 160, false);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.04;
          p.life -= 0.022;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          sCtx.globalAlpha = p.life;
          sCtx.fillStyle = p.color;
          sCtx.beginPath();
          sCtx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
          sCtx.fill();
        }
        sCtx.globalAlpha = 1;
      } else if (activeShort === "raincat") {
        sCtx.fillStyle = "#1e293b";
        sCtx.fillRect(0, 0, 360, 360);
        sCtx.strokeStyle = "rgba(125, 211, 252, 0.55)";
        sCtx.lineWidth = 2;
        raindrops.forEach((r) => {
          r.y += r.speed;
          r.x -= 0.8;
          if (r.y > 360) { r.y = -15; r.x = Math.random() * 380; }
          sCtx.beginPath();
          sCtx.moveTo(r.x, r.y);
          sCtx.lineTo(r.x - 3, r.y + r.len);
          sCtx.stroke();
        });
        sCtx.fillStyle = "#334155";
        sCtx.fillRect(0, 260, 360, 100);
        sCtx.font = "66px sans-serif";
        sCtx.textAlign = "center";
        sCtx.fillText(tick % 160 < 12 ? "😌" : "🐱", 180, 255);
        sCtx.font = "34px sans-serif";
        sCtx.fillText("☕", 250, 255);
      } else {
        const cycle = (tick % 360) / 360;
        const phase = cycle < 0.4 ? cycle / 0.4 : cycle < 0.6 ? 1 : 1 - (cycle - 0.6) / 0.4;
        const radius = 52 + phase * 62;
        const label = cycle < 0.4 ? "Hít vào chậm rãi..." : cycle < 0.6 ? "Giữ nhẹ..." : "Thở ra hết bực tức...";

        const grad = sCtx.createLinearGradient(0, 0, 0, 360);
        grad.addColorStop(0, "#dbeafe");
        grad.addColorStop(1, "#ecfdf5");
        sCtx.fillStyle = grad;
        sCtx.fillRect(0, 0, 360, 360);

        sCtx.fillStyle = "rgba(56, 189, 248, 0.25)";
        sCtx.beginPath();
        sCtx.arc(180, 165, radius + 20, 0, Math.PI * 2);
        sCtx.fill();

        sCtx.fillStyle = "#ffffff";
        sCtx.beginPath();
        sCtx.arc(180, 165, radius, 0, Math.PI * 2);
        sCtx.fill();

        sCtx.fillStyle = "#0f172a";
        sCtx.font = "bold 18px sans-serif";
        sCtx.textAlign = "center";
        sCtx.fillText(label, 180, 315);
      }
    }
    requestAnimationFrame(renderShorts);
  }
  requestAnimationFrame(renderShorts);
})();
