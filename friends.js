// Real-time Friend Room & Multiplayer Party Games (via SSE + REST)
window.initFriends = function initFriends(audio, addEnergy, onSwitchToFriendsTab, track = () => {}) {
  const playerId = (() => {
    const key = "ts60_player_id";
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = `p_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(key, id);
    }
    return id;
  })();

  let currentRoom = null;
  let eventSource = null;

  // Sub-tab switch inside Friends tab
  document.querySelectorAll('[data-fsub]').forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.fsub;
      document.querySelectorAll('[data-fsub]').forEach((b) => b.classList.toggle("active", b === btn));
      document.getElementById("fsub-online").classList.toggle("active", target === "online");
      document.getElementById("fsub-local2p").classList.toggle("active", target === "local2p");
      audio.pop();
    });
  });

  const entryCard = document.getElementById("room-entry-card");
  const lobbyCard = document.getElementById("room-lobby-card");
  const nameInput = document.getElementById("player-name-input");
  const joinCodeInput = document.getElementById("join-code-input");
  const roomErrorEl = document.getElementById("room-error");
  const roomCodeText = document.getElementById("room-code-text");
  const inviteLinkText = document.getElementById("invite-link-text");
  const copyInviteBtn = document.getElementById("copy-invite-btn");
  const entryQrCanvas = document.getElementById("entry-qr-canvas");
  const entryWifiUrlEl = document.getElementById("entry-wifi-url");
  const roomQrCanvas = document.getElementById("room-qr-canvas");
  const ipPickerRow = document.getElementById("ip-picker-row");
  const wifiIpSelect = document.getElementById("wifi-ip-select");
  const qrZoomModal = document.getElementById("qr-zoom-modal");
  const qrModalTitle = document.getElementById("qr-modal-title");
  const qrModalUrl = document.getElementById("qr-modal-url");
  const zoomQrCanvas = document.getElementById("zoom-qr-canvas");
  const playersListEl = document.getElementById("room-players-list");
  const chatFeedEl = document.getElementById("room-chat-feed");

  let detectedLanIps = [];
  let selectedLanIp = null;

  // MP Game Elements
  const reactionArena = document.getElementById("reaction-arena");
  const reactionMsg = document.getElementById("reaction-msg");
  const reactionResults = document.getElementById("reaction-results");
  const tttStatus = document.getElementById("ttt-status");
  const tttBoard = document.getElementById("ttt-board");
  const partyPromptBox = document.getElementById("party-prompt-box");
  const partyAnswerInput = document.getElementById("party-answer-input");
  const partyAnswersList = document.getElementById("party-answers-list");

  function showError(msg) {
    roomErrorEl.textContent = msg;
    roomErrorEl.classList.remove("hidden");
  }

  function clearError() {
    roomErrorEl.classList.add("hidden");
  }

  function getWifiBaseUrl() {
    const portPart = window.location.port ? `:${window.location.port}` : "";
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      if (selectedLanIp) return `${window.location.protocol}//${selectedLanIp}${portPart}`;
    }
    return window.location.origin;
  }

  function getInviteUrl(room) {
    const url = new URL(getWifiBaseUrl() + window.location.pathname);
    url.searchParams.set("room", room.code);
    return url.toString();
  }

  function drawQrSafe(canvas, urlText) {
    if (!window.SimpleQR || !canvas) return;
    try {
      window.SimpleQR.drawToCanvas(canvas, urlText);
    } catch {
      // ignore if text exceeds capacity
    }
  }

  function openQrModal(title, urlText) {
    qrModalTitle.textContent = title;
    qrModalUrl.textContent = urlText;
    drawQrSafe(zoomQrCanvas, urlText);
    qrZoomModal.classList.remove("hidden");
    audio.pop();
  }

  function renderEntryWifiQr() {
    const url = `${getWifiBaseUrl()}/`;
    entryWifiUrlEl.textContent = url;
    drawQrSafe(entryQrCanvas, url);
  }

  async function loadNetworkInfo() {
    try {
      const res = await fetch("/api/network-info");
      if (res.ok) {
        const info = await res.json();
        detectedLanIps = info.lanIps || [];
        if (!selectedLanIp) selectedLanIp = info.lanIp || detectedLanIps[0]?.ip || null;
        renderEntryWifiQr();
      }
    } catch {
      renderEntryWifiQr();
    }
  }
  loadNetworkInfo();

  async function sendAction(type, payload = {}) {
    if (!currentRoom) return;
    await fetch(`/api/rooms/${currentRoom.code}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId, type, payload })
    });
  }

  function connectEvents(code) {
    if (eventSource) eventSource.close();
    eventSource = new EventSource(`/api/rooms/${code}/events?playerId=${encodeURIComponent(playerId)}`);
    eventSource.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "state" && msg.room) {
          const prevChatLen = currentRoom?.chat?.length || 0;
          const prevPhase = currentRoom?.reaction?.phase;
          currentRoom = msg.room;
          renderRoom(prevPhase, prevChatLen);
        }
      } catch {
        // ignore parse issues
      }
    };
  }

  function updateRoomQrUi(room) {
    if (room.lanIps && room.lanIps.length > 0) {
      detectedLanIps = room.lanIps;
      if (!selectedLanIp) selectedLanIp = room.lanIp || detectedLanIps[0].ip;
    } else if (room.lanIp && !selectedLanIp) {
      selectedLanIp = room.lanIp;
    }

    if (detectedLanIps.length > 1 && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
      wifiIpSelect.innerHTML = "";
      detectedLanIps.forEach((item) => {
        const opt = document.createElement("option");
        opt.value = item.ip;
        opt.textContent = `${item.ip} (${item.name})`;
        opt.selected = item.ip === selectedLanIp;
        wifiIpSelect.appendChild(opt);
      });
      ipPickerRow.classList.remove("hidden");
    } else {
      ipPickerRow.classList.add("hidden");
    }

    const url = getInviteUrl(room);
    inviteLinkText.textContent = url;
    drawQrSafe(roomQrCanvas, url);
  }

  function enterRoom(room) {
    currentRoom = room;
    entryCard.classList.add("hidden");
    lobbyCard.classList.remove("hidden");
    clearError();
    window.history.replaceState({}, "", `?room=${room.code}`);
    updateRoomQrUi(room);
    connectEvents(room.code);
    renderRoom();
  }

  function renderRoom(prevPhase, prevChatLen = 0) {
    if (!currentRoom) return;
    roomCodeText.textContent = currentRoom.code;

    // Players strip
    playersListEl.innerHTML = "";
    currentRoom.players.forEach((p) => {
      const chip = document.createElement("span");
      chip.className = `player-chip ${p.id === playerId ? "me" : ""}`;
      chip.textContent = `${p.avatar} ${p.name} (${p.score}đ)`;
      playersListEl.appendChild(chip);
    });

    // Active MP game tab
    document.querySelectorAll(".mp-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.mp === currentRoom.activeGame);
    });
    document.querySelectorAll(".mp-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `mp-${currentRoom.activeGame}`);
    });

    // Reaction Duel
    const r = currentRoom.reaction;
    reactionArena.className = `reaction-arena state-${r.phase}`;
    if (r.phase === "idle") {
      reactionMsg.textContent = "Bấm 'Bắt đầu vòng mới' để cả phòng thi phản xạ!";
    } else if (r.phase === "waiting") {
      reactionMsg.textContent = "Đợi chuyển sang MÀU XANH... Đừng bấm vội!";
    } else if (r.phase === "go") {
      reactionMsg.textContent = "CHẠM NGAY!! ⚡";
      if (prevPhase === "waiting") audio.sparkle();
    } else {
      reactionMsg.textContent = r.winnerText || "Hoàn thành vòng!";
      if (prevPhase === "go") {
        audio.chime();
        addEnergy(2);
      }
    }

    const resEntries = Object.entries(r.results || {});
    if (resEntries.length === 0) {
      reactionResults.textContent = r.winnerText || "Chưa có ai bấm trong vòng này.";
    } else {
      reactionResults.textContent = resEntries
        .map(([pid, info]) => {
          const pl = currentRoom.players.find((x) => x.id === pid);
          const pname = pl ? pl.name : "Ai đó";
          return info.falseStart ? `${pname}: phạm quy 😅` : `${pname}: ${info.ms}ms`;
        })
        .join(" • ");
    }

    // Tic-Tac-Toe
    const ttt = currentRoom.ttt;
    const xPlayer = currentRoom.players.find((p) => p.id === ttt.xPlayerId);
    const oPlayer = currentRoom.players.find((p) => p.id === ttt.oPlayerId);
    if (ttt.winner === "DRAW") {
      tttStatus.textContent = "🤝 Hòa nhau rồi! Bấm Ván Mới để phân thắng bại.";
    } else if (ttt.winner === "X" || ttt.winner === "O") {
      const winPlayer = ttt.winner === "X" ? xPlayer : oPlayer;
      tttStatus.textContent = `🏆 ${winPlayer ? `${winPlayer.avatar} ${winPlayer.name}` : ttt.winner} chiến thắng! (+5 điểm)`;
    } else {
      const turnPlayer = ttt.turn === "X" ? xPlayer : oPlayer;
      const myMark = playerId === ttt.xPlayerId ? "X" : playerId === ttt.oPlayerId ? "O" : "Khán giả";
      tttStatus.textContent = `Lượt: ${ttt.turn} (${turnPlayer ? turnPlayer.name : "Chờ bạn thứ 2"}) • Bạn là: ${myMark}`;
    }

    tttBoard.innerHTML = "";
    ttt.board.forEach((cell, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ttt-cell ${ttt.winLine?.includes(idx) ? "win" : ""}`;
      btn.textContent = cell === "X" ? "❌" : cell === "O" ? "⭕" : "";
      btn.addEventListener("click", () => {
        audio.pop();
        sendAction("ttt_move", { index: idx });
        track("mp_ttt");
      });
      tttBoard.appendChild(btn);
    });

    // Party Prompts
    partyPromptBox.textContent = currentRoom.party.prompt;
    partyAnswersList.innerHTML = "";
    const answers = Object.values(currentRoom.party.answers || {});
    if (answers.length === 0) {
      partyAnswersList.innerHTML = `<div class="hint-text">Chưa có ai trả lời. Gửi câu trả lời đầu tiên đi!</div>`;
    } else {
      answers.forEach((a) => {
        const div = document.createElement("div");
        div.className = "party-ans-item";
        div.textContent = `${a.avatar} ${a.name}: "${a.text}"`;
        partyAnswersList.appendChild(div);
      });
    }

    // Chat feed
    chatFeedEl.innerHTML = "";
    currentRoom.chat.forEach((m) => {
      const row = document.createElement("div");
      row.textContent = `${m.avatar} ${m.sender}: ${m.text}`;
      chatFeedEl.appendChild(row);
    });
    chatFeedEl.scrollTop = chatFeedEl.scrollHeight;
    if (currentRoom.chat.length > prevChatLen && prevChatLen > 0) {
      audio.tick();
    }
  }

  // Room Event Listeners
  document.getElementById("create-room-btn").addEventListener("click", async () => {
    clearError();
    const name = nameInput.value.trim() || "Mèo Chủ Phòng";
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, name })
      });
      const data = await res.json();
      if (!res.ok) return showError(data.error || "Không tạo được phòng.");
      audio.chime();
      track("room_create", { name });
      enterRoom(data.room);
    } catch {
      showError("Không kết nối được server phòng chơi.");
    }
  });

  async function joinRoomByCode(rawCode) {
    clearError();
    const code = rawCode.trim().toUpperCase();
    if (code.length !== 4) return showError("Mã phòng phải gồm đúng 4 ký tự!");
    const name = nameInput.value.trim() || `Bạn_${playerId.slice(-3)}`;
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, name })
      });
      const data = await res.json();
      if (!res.ok) return showError(data.error || "Không vào được phòng.");
      audio.chime();
      track("room_join", { name });
      enterRoom(data.room);
    } catch {
      showError("Không kết nối được server phòng chơi.");
    }
  }

  document.getElementById("join-room-btn").addEventListener("click", () => {
    joinRoomByCode(joinCodeInput.value);
  });

  document.getElementById("leave-room-btn").addEventListener("click", () => {
    if (eventSource) eventSource.close();
    currentRoom = null;
    lobbyCard.classList.add("hidden");
    entryCard.classList.remove("hidden");
    window.history.replaceState({}, "", window.location.pathname);
    audio.pop();
  });

  document.getElementById("zoom-entry-qr-btn").addEventListener("click", () => {
    openQrModal("📶 Quét QR Mở App Qua Wi-Fi", `${getWifiBaseUrl()}/`);
  });

  document.getElementById("zoom-room-qr-btn").addEventListener("click", () => {
    if (!currentRoom) return;
    openQrModal(`🏠 Quét QR Vào Phòng ${currentRoom.code}`, getInviteUrl(currentRoom));
  });

  roomQrCanvas.addEventListener("click", () => {
    if (!currentRoom) return;
    openQrModal(`🏠 Quét QR Vào Phòng ${currentRoom.code}`, getInviteUrl(currentRoom));
  });

  document.getElementById("close-qr-modal").addEventListener("click", () => {
    qrZoomModal.classList.add("hidden");
    audio.pop();
  });

  wifiIpSelect.addEventListener("change", () => {
    selectedLanIp = wifiIpSelect.value;
    if (currentRoom) updateRoomQrUi(currentRoom);
    renderEntryWifiQr();
    audio.pop();
  });

  copyInviteBtn.addEventListener("click", async () => {
    if (!currentRoom) return;
    const url = getInviteUrl(currentRoom);
    try {
      await navigator.clipboard.writeText(url);
      copyInviteBtn.textContent = "✅ Đã Copy!";
      setTimeout(() => { copyInviteBtn.textContent = "📋 Copy Link"; }, 1600);
    } catch {
      copyInviteBtn.textContent = `Mã: ${currentRoom.code}`;
    }
    audio.pop();
  });

  document.querySelectorAll(".mp-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      audio.pop();
      sendAction("select_game", { game: tab.dataset.mp });
    });
  });

  document.getElementById("reaction-start-btn").addEventListener("click", () => {
    audio.pop();
    sendAction("reaction_start");
  });

  reactionArena.addEventListener("click", () => {
    if (!currentRoom) return;
    const phase = currentRoom.reaction.phase;
    if (phase === "waiting" || phase === "go") {
      sendAction("reaction_tap");
      track("mp_reaction");
    }
  });

  document.getElementById("ttt-reset-btn").addEventListener("click", () => {
    audio.pop();
    sendAction("ttt_reset");
  });

  document.getElementById("party-send-btn").addEventListener("click", () => {
    const text = partyAnswerInput.value.trim();
    if (!text) return;
    partyAnswerInput.value = "";
    audio.pop();
    sendAction("party_answer", { text });
    track("mp_party_answer", { text });
  });

  document.getElementById("party-next-btn").addEventListener("click", () => {
    audio.pop();
    sendAction("party_next");
  });

  document.querySelectorAll(".taunt-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.pop();
      sendAction("chat", { text: btn.dataset.taunt });
    });
  });

  // Auto-join if ?room=XXXX is in the invite link
  const urlRoom = new URLSearchParams(window.location.search).get("room");
  if (urlRoom && /^[A-Z0-9]{4}$/i.test(urlRoom.trim())) {
    joinCodeInput.value = urlRoom.trim().toUpperCase();
    onSwitchToFriendsTab();
    joinRoomByCode(urlRoom.trim());
  }
};
