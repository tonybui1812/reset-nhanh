// Client Personality & Interests Tracker (syncs to localStorage + Node.js profiles.json)
window.initProfile = function initProfile(audio, onSwitchTab) {
  const STORAGE_ID_KEY = "ts60_profile_id";
  const STORAGE_DATA_KEY = "ts60_profile_cache";

  let profileId = localStorage.getItem(STORAGE_ID_KEY);
  if (!profileId) {
    profileId = `u_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(STORAGE_ID_KEY, profileId);
  }

  let currentProfile = null;
  try {
    const cached = localStorage.getItem(STORAGE_DATA_KEY);
    if (cached) currentProfile = JSON.parse(cached);
  } catch {
    currentProfile = null;
  }

  const modal = document.getElementById("profile-sheet");
  const openBtn = document.getElementById("open-profile-btn");
  const closeBtn = document.getElementById("close-profile-btn");
  const nameInput = document.getElementById("profile-name-input");
  const saveNameBtn = document.getElementById("save-profile-name");
  const archetypeEl = document.getElementById("profile-archetype");
  const descEl = document.getElementById("profile-desc");
  const countEl = document.getElementById("profile-actions-count");
  const traitsEl = document.getElementById("profile-traits-list");
  const interestsEl = document.getElementById("profile-interests-list");
  const triggersEl = document.getElementById("profile-triggers-list");
  const signalsEl = document.getElementById("profile-signals-list");
  const recBtn = document.getElementById("profile-rec-btn");
  const exportBtn = document.getElementById("export-profile-btn");
  const resetBtn = document.getElementById("reset-profile-btn");

  function saveLocal(p) {
    currentProfile = p;
    try {
      localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(p));
    } catch {
      // ignore quota
    }
  }

  async function loadFromServer() {
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(profileId)}`);
      if (res.ok) {
        const data = await res.json();
        saveLocal(data.profile);
        renderProfile();
      }
    } catch {
      if (currentProfile) renderProfile();
    }
  }

  async function track(eventType, payload = {}) {
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(profileId)}/event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, payload })
      });
      if (res.ok) {
        const data = await res.json();
        saveLocal(data.profile);
        if (!modal.classList.contains("hidden")) {
          renderProfile();
        }
      }
    } catch {
      // keep silent if offline
    }
  }

  function renderProfile() {
    const p = currentProfile;
    if (!p) return;

    if (!nameInput.matches(":focus")) {
      nameInput.value = p.name || "";
    }
    archetypeEl.textContent = p.archetype || "🌱 Người Chơi Đang Khám Phá";
    descEl.textContent = p.description || "";
    countEl.textContent = `${p.totalActions || 0} hoạt động đã phân tích`;

    recBtn.textContent = p.recommendedLabel || "Thử ngay: 🔨 Đập Deadline";
    recBtn.dataset.targetTab = p.recommendedTab || "games";

    const t = p.traits || {};
    const traitRows = [
      { left: "Điềm tĩnh", right: "Năng động", val: t.energyAction ?? 50 },
      { left: "Cảm xúc", right: "Logic", val: t.logicCreativity ?? 50 },
      { left: "Tự sạc pin", right: "Hướng ngoại", val: t.socialVibe ?? 50 },
      { left: "Thư giãn êm", right: "Xả trực diện", val: t.stressStyle ?? 50 },
      { left: "Nghiêm túc", right: "Hài hước", val: t.playfulness ?? 55 }
    ];

    traitsEl.innerHTML = "";
    traitRows.forEach((row) => {
      const wrap = document.createElement("div");
      wrap.className = "trait-row";
      wrap.innerHTML = `
        <div class="trait-labels">
          <span>${row.left}</span>
          <strong>${row.val}%</strong>
          <span>${row.right}</span>
        </div>
        <div class="trait-track">
          <div class="trait-fill" style="width:${row.val}%"></div>
        </div>
      `;
      traitsEl.appendChild(wrap);
    });

    // Interests
    interestsEl.innerHTML = "";
    if (!p.topInterests || p.topInterests.length === 0) {
      interestsEl.innerHTML = `<span class="hint-text">Chưa đủ dữ liệu — thử chơi 2-3 trò nhé!</span>`;
    } else {
      p.topInterests.forEach((it) => {
        const chip = document.createElement("span");
        chip.className = "interest-chip";
        chip.textContent = `${it.tag} (${it.count})`;
        interestsEl.appendChild(chip);
      });
    }

    // Stress triggers
    triggersEl.innerHTML = "";
    if (!p.topTriggers || p.topTriggers.length === 0) {
      triggersEl.innerHTML = `<span class="hint-text">Chưa ghi nhận nỗi bực nào.</span>`;
    } else {
      p.topTriggers.forEach((tr) => {
        const chip = document.createElement("span");
        chip.className = "trigger-chip";
        chip.textContent = `${tr.worry} ×${tr.count}`;
        triggersEl.appendChild(chip);
      });
    }

    // Recent signals
    signalsEl.innerHTML = "";
    if (!p.recentSignals || p.recentSignals.length === 0) {
      signalsEl.innerHTML = `<div class="hint-text">Mọi hành động chơi game sẽ được ghi nhận tại đây.</div>`;
    } else {
      p.recentSignals.forEach((s) => {
        const div = document.createElement("div");
        div.className = "signal-item";
        div.textContent = `[${s.at}] ${s.note}`;
        signalsEl.appendChild(div);
      });
    }
  }

  openBtn.addEventListener("click", () => {
    modal.classList.remove("hidden");
    audio.pop();
    loadFromServer();
  });

  closeBtn.addEventListener("click", () => {
    modal.classList.add("hidden");
    audio.pop();
  });

  saveNameBtn.addEventListener("click", () => {
    const newName = nameInput.value.trim();
    if (!newName) return;
    audio.chime();
    track("rename", { name: newName });
  });

  recBtn.addEventListener("click", () => {
    const target = recBtn.dataset.targetTab || "games";
    modal.classList.add("hidden");
    onSwitchTab(target);
    audio.pop();
  });

  exportBtn.addEventListener("click", () => {
    if (!currentProfile) return;
    const blob = new Blob([JSON.stringify(currentProfile, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ho-so-tinh-cach-${profileId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    audio.pop();
  });

  resetBtn.addEventListener("click", async () => {
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(profileId)}`, { method: "DELETE" });
      if (res.ok) {
        const data = await res.json();
        saveLocal(data.profile);
        renderProfile();
        audio.oops();
      }
    } catch {
      localStorage.removeItem(STORAGE_DATA_KEY);
    }
  });

  loadFromServer();

  return {
    track,
    getProfileId: () => profileId,
    getName: () => currentProfile?.name || ""
  };
};
