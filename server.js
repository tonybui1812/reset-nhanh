const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = Number(process.env.PORT || 4181);
const PUBLIC_DIR = __dirname;
const DATA_DIR = path.join(__dirname, "data");
const PROFILES_FILE = path.join(DATA_DIR, "profiles.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const PARTY_PROMPTS = [
  "Ai trong phòng có khả năng ngủ gật khi đang họp cao nhất? 😂",
  "Kể tên 1 món ăn bạn có thể ăn 7 ngày liên tiếp không chán!",
  "Nếu được nghỉ làm 3 ngày ngay lập tức, bạn sẽ làm gì đầu tiên?",
  "Ai là người hay nói '5 phút nữa tới' nhưng 30 phút sau mới xuất hiện?",
  "Chọn một: Mất Wi-Fi 24 giờ hay hết pin điện thoại còn 5% cả ngày?",
  "Gửi một emoji miêu tả tâm trạng của bạn lúc này!"
];

const AVATARS = ["🐱", "🐶", "🐸", "🐼", "🦊", "🐰", "🐥", "🐙"];

// =========================================================
// Persistent Player Personality & Interests Store
// =========================================================
function loadProfiles() {
  try {
    if (fs.existsSync(PROFILES_FILE)) {
      return JSON.parse(fs.readFileSync(PROFILES_FILE, "utf8"));
    }
  } catch {
    // fallback empty store
  }
  return {};
}

const profilesStore = loadProfiles();

function saveProfiles() {
  try {
    fs.writeFileSync(PROFILES_FILE, JSON.stringify(profilesStore, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to save profiles:", err);
  }
}

function clampTrait(v) {
  return Math.max(5, Math.min(95, Math.round(v)));
}

function createDefaultProfile(id, name = "Bạn Mới") {
  return {
    id,
    name: String(name).slice(0, 20) || "Bạn Mới",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    totalActions: 0,
    traits: {
      energyAction: 50,   // Cao = Năng động/Tốc độ | Thấp = Điềm tĩnh
      logicCreativity: 50,// Cao = Chiến thuật/Logic | Thấp = Cảm xúc/Nghệ sĩ
      socialVibe: 50,     // Cao = Hướng ngoại/Chơi nhóm | Thấp = Tự sạc pin
      stressStyle: 50,    // Cao = Xả trực diện | Thấp = Thư giãn nhẹ nhàng
      playfulness: 55     // Độ hài hước & lạc quan
    },
    interests: {},        // tag -> count
    stressTriggers: {},   // worry -> count
    activityCounts: {},   // activity -> count
    recentSignals: []     // last 12 insights
  };
}

function addCount(map, key, amount = 1) {
  const k = String(key || "").trim();
  if (!k) return;
  map[k] = (map[k] || 0) + amount;
}

const KEYWORD_INTERESTS = [
  { re: /trà sữa|cà phê|bánh|phở|bún|ăn|lẩu|nướng|pizza|gà/i, tag: "Ẩm thực & Ăn vặt 🧋" },
  { re: /ngủ|nghỉ|lười|giường|mơ/i, tag: "Nghỉ ngơi & Ngủ nướng 🛌" },
  { re: /nhạc|hát|chill|loa|tai nghe/i, tag: "Âm nhạc 🎧" },
  { re: /mèo|chó|cún|boss|thú/i, tag: "Thú cưng 🐱" },
  { re: /du lịch|biển|đi chơi|phượt|đà lạt/i, tag: "Du lịch & Khám phá ✈️" },
  { re: /game|chơi|phá đảo|rank/i, tag: "Chơi game 🎮" }
];

function applyBehaviorEvent(profile, eventType, payload = {}) {
  const t = profile.traits;
  profile.totalActions += 1;
  profile.updatedAt = new Date().toISOString();

  if (payload.name) {
    profile.name = String(payload.name).trim().slice(0, 20) || profile.name;
  }

  let note = "";

  switch (eventType) {
    case "bubble_pop":
      t.energyAction = clampTrait(t.energyAction - 0.5);
      t.stressStyle = clampTrait(t.stressStyle - 0.8);
      addCount(profile.activityCounts, "Bóp bong bóng");
      addCount(profile.interests, "Giải tỏa cảm giác tay 🫧");
      break;

    case "worry_smash":
      t.energyAction = clampTrait(t.energyAction + 3);
      t.stressStyle = clampTrait(t.stressStyle + 4);
      addCount(profile.activityCounts, "Đập bay bực tức");
      addCount(profile.interests, "Xả stress hành động 💥");
      if (payload.worry) {
        addCount(profile.stressTriggers, payload.worry);
        note = `Vừa đập tan nỗi bực "${payload.worry}"`;
      }
      break;

    case "whack_finish":
      t.energyAction = clampTrait(t.energyAction + 4);
      t.stressStyle = clampTrait(t.stressStyle + 3);
      t.playfulness = clampTrait(t.playfulness + 2);
      addCount(profile.activityCounts, "Đập Deadline");
      addCount(profile.interests, "Game phản xạ nhanh ⚡");
      note = `Hoàn thành Đập Deadline (${payload.score || 0}đ)`;
      break;

    case "arcade_finish":
      t.energyAction = clampTrait(t.energyAction + 3);
      t.playfulness = clampTrait(t.playfulness + 2);
      addCount(profile.activityCounts, "Mèo Hứng Sao");
      addCount(profile.interests, "Game arcade vui nhộn 🐱");
      note = `Chơi Mèo Hứng Sao (${payload.score || 0}đ)`;
      break;

    case "memory_win":
      t.logicCreativity = clampTrait(t.logicCreativity + 4);
      t.energyAction = clampTrait(t.energyAction - 1);
      addCount(profile.activityCounts, "Lật Hình");
      addCount(profile.interests, "Trò chơi trí nhớ 🧠");
      note = `Ghép xong Lật Hình trong ${payload.moves || 0} lượt`;
      break;

    case "wheel_spin":
      t.playfulness = clampTrait(t.playfulness + 3);
      t.logicCreativity = clampTrait(t.logicCreativity - 2);
      addCount(profile.activityCounts, "Vòng Quay");
      addCount(profile.interests, "Thích bất ngờ ngẫu nhiên 🎡");
      if (payload.result) {
        note = `Quay trúng gợi ý: "${payload.result}"`;
      }
      break;

    case "comic_choice":
      t.logicCreativity = clampTrait(t.logicCreativity - 3);
      t.playfulness = clampTrait(t.playfulness + 3);
      addCount(profile.activityCounts, "Tranh Hội Thoại");
      addCount(profile.interests, "Truyện tranh & Hài hước 💬");
      if (payload.choiceIndex === 0) {
        t.stressStyle = clampTrait(t.stressStyle + 2);
        addCount(profile.interests, "Bảo vệ ranh giới cá nhân 🛡️");
        note = "Chọn bảo vệ thời gian riêng lúc 17h59";
      } else {
        t.socialVibe = clampTrait(t.socialVibe + 3);
        addCount(profile.interests, "Khéo léo & Thực tế (Trà sữa!) 🧋");
        note = "Chọn thương lượng vui vẻ lấy trà sữa";
      }
      break;

    case "comic_read":
      t.logicCreativity = clampTrait(t.logicCreativity - 1.5);
      t.energyAction = clampTrait(t.energyAction - 1.5);
      addCount(profile.activityCounts, "Tranh Hội Thoại");
      addCount(profile.interests, "Đọc truyện chữa lành 📖");
      break;

    case "riddle_answer":
      t.logicCreativity = clampTrait(t.logicCreativity + (payload.correct ? 4 : 1));
      t.playfulness = clampTrait(t.playfulness + 2);
      addCount(profile.activityCounts, "Câu Đố");
      addCount(profile.interests, "Đố mẹo & Tư duy nhanh 🧩");
      if (payload.correct) note = "Giải đúng câu đố mẹo!";
      break;

    case "short_view":
      t.energyAction = clampTrait(t.energyAction - 3);
      t.stressStyle = clampTrait(t.stressStyle - 3);
      addCount(profile.activityCounts, "Clip Chill");
      if (payload.mode === "fireworks") {
        t.logicCreativity = clampTrait(t.logicCreativity - 2);
        addCount(profile.interests, "Pháo hoa & Thị giác đẹp 🎆");
      } else if (payload.mode === "raincat") {
        t.socialVibe = clampTrait(t.socialVibe - 2);
        addCount(profile.interests, "Không gian yên tĩnh & Mưa 🌧️");
      } else if (payload.mode === "breathe") {
        addCount(profile.interests, "Thở sâu & Chánh niệm ☁️");
      }
      break;

    case "local2p_finish":
      t.socialVibe = clampTrait(t.socialVibe + 5);
      t.energyAction = clampTrait(t.energyAction + 4);
      addCount(profile.activityCounts, "Đấu 2 Người");
      addCount(profile.interests, "Thi đấu cùng bạn bè ⚔️");
      note = "Vừa đấu tốc độ 2 người trên 1 máy";
      break;

    case "room_join":
    case "room_create":
      t.socialVibe = clampTrait(t.socialVibe + 5);
      addCount(profile.activityCounts, "Phòng Bạn Bè");
      addCount(profile.interests, "Chơi nhóm kết nối bạn bè 👥");
      note = eventType === "room_create" ? "Mở phòng mời bạn bè chơi chung" : "Tham gia phòng chơi cùng bạn";
      break;

    case "mp_reaction":
      t.socialVibe = clampTrait(t.socialVibe + 2);
      t.energyAction = clampTrait(t.energyAction + 3);
      addCount(profile.activityCounts, "Đọ Phản Xạ");
      addCount(profile.interests, "Đua phản xạ cùng bạn ⚡");
      break;

    case "mp_ttt":
      t.socialVibe = clampTrait(t.socialVibe + 2);
      t.logicCreativity = clampTrait(t.logicCreativity + 3);
      addCount(profile.activityCounts, "Cờ Caro");
      addCount(profile.interests, "Cờ & Chiến thuật ⭕❌");
      break;

    case "mp_party_answer":
      t.socialVibe = clampTrait(t.socialVibe + 3);
      t.playfulness = clampTrait(t.playfulness + 3);
      addCount(profile.activityCounts, "Hỏi Xoáy");
      addCount(profile.interests, "Trò chuyện hài hước cùng nhóm 🃏");
      if (payload.text) {
        KEYWORD_INTERESTS.forEach((kw) => {
          if (kw.re.test(payload.text)) addCount(profile.interests, kw.tag, 2);
        });
        note = `Trả lời Hỏi Xoáy: "${String(payload.text).slice(0, 35)}"`;
      }
      break;
  }

  if (note) {
    profile.recentSignals.unshift({
      at: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      note
    });
    profile.recentSignals = profile.recentSignals.slice(0, 10);
  }
}

function buildPersonaSummary(profile) {
  const { energyAction, logicCreativity, socialVibe, stressStyle, playfulness } = profile.traits;

  let archetype = "🌱 Người Chơi Đang Khám Phá";
  let description = "Hãy chơi thêm vài trò ở các tab để hệ thống hiểu rõ gu giải trí và tính cách của bạn nhé!";
  let recommendedTab = "games";
  let recommendedLabel = "Thử ngay: 🔨 Đập Deadline";

  if (profile.totalActions >= 3) {
    if (socialVibe >= 60 && energyAction >= 55) {
      archetype = "⚡ Tia Chớp Hướng Ngoại";
      description = "Bạn nạp năng lượng cực nhanh khi có bạn bè tương tác cùng và rất thích các trò phản xạ tốc độ cao.";
      recommendedTab = "friends";
      recommendedLabel = "Hợp gu bạn: 👥 Rủ bạn Đọ Phản Xạ";
    } else if (logicCreativity >= 58) {
      archetype = "🧠 Nhà Chiến Thuật Dí Dỏm";
      description = "Bạn thích thử thách trí não nhẹ nhàng như đố mẹo, lật hình hoặc cờ caro hơn là bấm ngẫu nhiên.";
      recommendedTab = "chill";
      recommendedLabel = "Hợp gu bạn: 🧩 Giải Đố Mẹo";
    } else if (energyAction <= 44 || stressStyle <= 44) {
      archetype = "☁️ Đám Mây Chill Tự Chữa Lành";
      description = "Khi mệt hay bực, bạn hợp với nhịp điệu chậm rãi, hình ảnh dịu mắt và không gian riêng yên tĩnh.";
      recommendedTab = "chill";
      recommendedLabel = "Hợp gu bạn: 🎬 Xem Clip Chill";
    } else if (stressStyle >= 58) {
      archetype = "💥 Chiến Binh Xả Stress Thẳng Thắn";
      description = "Có chuyện bực là bạn muốn giải quyết cho bay màu ngay lập tức — càng tương tác mạnh tay càng thấy đã!";
      recommendedTab = "relief";
      recommendedLabel = "Hợp gu bạn: 🪨 Đập Bay Chuyện Bực";
    } else if (playfulness >= 60) {
      archetype = "🎭 Cây Hài Ngẫu Hứng";
      description = "Bạn dễ tìm thấy niềm vui từ những tình huống đời thường hài hước, truyện tranh và vòng quay bất ngờ.";
      recommendedTab = "comics";
      recommendedLabel = "Hợp gu bạn: 💬 Đọc Tranh Hội Thoại";
    } else {
      archetype = "🐱 Mèo Cân Bằng Linh Hoạt";
      description = "Bạn biết lúc nào cần xả stress nhanh và lúc nào cần dừng lại thở nhẹ — tâm trạng rất biết tự điều chỉnh.";
    }
  }

  const topInterests = Object.entries(profile.interests)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, count }));

  const topTriggers = Object.entries(profile.stressTriggers)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([worry, count]) => ({ worry, count }));

  return {
    ...profile,
    archetype,
    description,
    recommendedTab,
    recommendedLabel,
    topInterests,
    topTriggers
  };
}

// =========================================================
// Real-Time Multiplayer Rooms
// =========================================================
/** @type {Map<string, any>} */
const rooms = new Map();

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? randomCode() : code;
}

function getLanIps() {
  const nets = os.networkInterfaces();
  const list = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        const isWifi = name.toLowerCase().startsWith("en");
        const isPrivate =
          net.address.startsWith("192.168.") ||
          net.address.startsWith("10.") ||
          /^172\.(1[6-9]|2\d|3[0-1])\./.test(net.address);
        list.push({ name, ip: net.address, priority: (isWifi ? 2 : 0) + (isPrivate ? 1 : 0) });
      }
    }
  }
  list.sort((a, b) => b.priority - a.priority);
  return list;
}

function getLanIp() {
  const ips = getLanIps();
  return ips.length > 0 ? ips[0].ip : null;
}

function createRoomState(code, hostId, hostName) {
  return {
    code,
    hostId,
    activeGame: "reaction",
    players: [
      {
        id: hostId,
        name: hostName.slice(0, 16) || "Chủ Phòng",
        avatar: AVATARS[0],
        score: 0
      }
    ],
    chat: [
      {
        id: Date.now(),
        sender: "Hệ thống",
        avatar: "✨",
        text: `Phòng ${code} đã mở! Gửi link cho bạn bè để vào chơi chung nhé.`
      }
    ],
    reaction: {
      phase: "idle",
      goAt: 0,
      results: {},
      winnerText: ""
    },
    ttt: {
      board: Array(9).fill(null),
      xPlayerId: hostId,
      oPlayerId: null,
      turn: "X",
      winner: null,
      winLine: []
    },
    party: {
      promptIdx: 0,
      prompt: PARTY_PROMPTS[0],
      answers: {}
    },
    clients: new Map(),
    reactionTimer: null,
    updatedAt: Date.now()
  };
}

function serializeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    activeGame: room.activeGame,
    players: room.players,
    chat: room.chat.slice(-14),
    reaction: room.reaction,
    ttt: room.ttt,
    party: room.party,
    lanIp: getLanIp(),
    lanIps: getLanIps()
  };
}

function broadcast(room) {
  room.updatedAt = Date.now();
  const payload = `data: ${JSON.stringify({ type: "state", room: serializeRoom(room) })}\n\n`;
  for (const [pid, res] of room.clients.entries()) {
    try {
      res.write(payload);
    } catch {
      room.clients.delete(pid);
    }
  }
}

function checkTttWinner(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], winLine: [a, b, c] };
    }
  }
  if (board.every(Boolean)) return { winner: "DRAW", winLine: [] };
  return { winner: null, winLine: [] };
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e5) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function handleApi(req, res, pathname, query) {
  if (req.method === "GET" && pathname === "/api/network-info") {
    return sendJson(res, 200, { lanIp: getLanIp(), lanIps: getLanIps(), port: PORT });
  }

  // Profile APIs
  const matchProfile = pathname.match(/^\/api\/profile\/([a-zA-Z0-9_-]+)$/);
  if (matchProfile) {
    const pid = matchProfile[1];
    if (req.method === "GET") {
      if (!profilesStore[pid]) {
        profilesStore[pid] = createDefaultProfile(pid);
        saveProfiles();
      }
      return sendJson(res, 200, { profile: buildPersonaSummary(profilesStore[pid]) });
    }
    if (req.method === "DELETE") {
      profilesStore[pid] = createDefaultProfile(pid);
      saveProfiles();
      return sendJson(res, 200, { profile: buildPersonaSummary(profilesStore[pid]) });
    }
  }

  const matchProfileEvent = pathname.match(/^\/api\/profile\/([a-zA-Z0-9_-]+)\/event$/);
  if (req.method === "POST" && matchProfileEvent) {
    const pid = matchProfileEvent[1];
    return readJson(req)
      .then((body) => {
        if (!profilesStore[pid]) {
          profilesStore[pid] = createDefaultProfile(pid, body.payload?.name);
        }
        applyBehaviorEvent(profilesStore[pid], body.eventType, body.payload || {});
        saveProfiles();
        return sendJson(res, 200, { profile: buildPersonaSummary(profilesStore[pid]) });
      })
      .catch(() => sendJson(res, 400, { error: "Invalid JSON" }));
  }

  // Room APIs
  if (req.method === "POST" && pathname === "/api/rooms") {
    return readJson(req)
      .then((body) => {
        const playerId = String(body.playerId || "").trim() || `p_${Date.now()}`;
        const name = String(body.name || "Bạn Mình").trim() || "Bạn Mình";
        const code = randomCode();
        const room = createRoomState(code, playerId, name);
        rooms.set(code, room);
        sendJson(res, 200, { room: serializeRoom(room), playerId });
      })
      .catch(() => sendJson(res, 400, { error: "Invalid JSON" }));
  }

  const matchJoin = pathname.match(/^\/api\/rooms\/([A-Z0-9]{4})\/join$/i);
  if (req.method === "POST" && matchJoin) {
    const code = matchJoin[1].toUpperCase();
    const room = rooms.get(code);
    if (!room) return sendJson(res, 404, { error: "Không tìm thấy phòng này!" });

    return readJson(req)
      .then((body) => {
        const playerId = String(body.playerId || "").trim() || `p_${Date.now()}`;
        const name = String(body.name || "Người Chơi").trim().slice(0, 16) || "Người Chơi";
        let player = room.players.find((p) => p.id === playerId);
        if (!player) {
          player = {
            id: playerId,
            name,
            avatar: AVATARS[room.players.length % AVATARS.length],
            score: 0
          };
          room.players.push(player);
          if (!room.ttt.oPlayerId && player.id !== room.ttt.xPlayerId) {
            room.ttt.oPlayerId = player.id;
          }
          room.chat.push({
            id: Date.now(),
            sender: "Hệ thống",
            avatar: "👋",
            text: `${player.avatar} ${player.name} vừa vào phòng!`
          });
        } else {
          player.name = name;
        }
        broadcast(room);
        sendJson(res, 200, { room: serializeRoom(room), playerId });
      })
      .catch(() => sendJson(res, 400, { error: "Invalid JSON" }));
  }

  const matchEvents = pathname.match(/^\/api\/rooms\/([A-Z0-9]{4})\/events$/i);
  if (req.method === "GET" && matchEvents) {
    const code = matchEvents[1].toUpperCase();
    const room = rooms.get(code);
    if (!room) return sendJson(res, 404, { error: "Room not found" });

    const playerId = String(query.get("playerId") || "");
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive"
    });
    res.write(`data: ${JSON.stringify({ type: "state", room: serializeRoom(room) })}\n\n`);
    if (playerId) room.clients.set(playerId, res);

    const keepAlive = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(keepAlive);
      }
    }, 15000);

    req.on("close", () => {
      clearInterval(keepAlive);
      if (playerId) room.clients.delete(playerId);
    });
    return;
  }

  const matchAction = pathname.match(/^\/api\/rooms\/([A-Z0-9]{4})\/action$/i);
  if (req.method === "POST" && matchAction) {
    const code = matchAction[1].toUpperCase();
    const room = rooms.get(code);
    if (!room) return sendJson(res, 404, { error: "Room not found" });

    return readJson(req)
      .then((body) => {
        const { playerId, type, payload = {} } = body;
        const player = room.players.find((p) => p.id === playerId);
        if (!player) return sendJson(res, 403, { error: "Player not in room" });

        if (type === "chat") {
          const text = String(payload.text || "").trim().slice(0, 80);
          if (text) {
            room.chat.push({
              id: Date.now() + Math.random(),
              sender: player.name,
              avatar: player.avatar,
              text
            });
          }
        } else if (type === "select_game") {
          const allowed = ["reaction", "ttt", "party"];
          if (allowed.includes(payload.game)) {
            room.activeGame = payload.game;
          }
        } else if (type === "reaction_start") {
          clearTimeout(room.reactionTimer);
          room.reaction = {
            phase: "waiting",
            goAt: 0,
            results: {},
            winnerText: ""
          };
          const delay = 1400 + Math.floor(Math.random() * 2400);
          room.reactionTimer = setTimeout(() => {
            if (!rooms.has(code)) return;
            room.reaction.phase = "go";
            room.reaction.goAt = Date.now();
            broadcast(room);
          }, delay);
        } else if (type === "reaction_tap") {
          if (room.reaction.results[playerId]) {
            return sendJson(res, 200, { room: serializeRoom(room) });
          }
          if (room.reaction.phase === "waiting") {
            room.reaction.results[playerId] = { ms: null, falseStart: true };
            room.reaction.winnerText = `${player.avatar} ${player.name} bấm sớm quá (phạm quy)! 😅`;
          } else if (room.reaction.phase === "go") {
            const ms = Math.max(1, Date.now() - room.reaction.goAt);
            room.reaction.results[playerId] = { ms, falseStart: false };
            const validEntries = Object.entries(room.reaction.results)
              .filter(([, r]) => !r.falseStart)
              .sort((a, b) => a[1].ms - b[1].ms);
            if (validEntries.length === 1) {
              player.score += 3;
              room.reaction.winnerText = `🏆 ${player.avatar} ${player.name} nhanh nhất (${ms} ms)! (+3 điểm)`;
              room.reaction.phase = "result";
            }
          }
        } else if (type === "ttt_move") {
          const idx = Number(payload.index);
          if (room.ttt.winner || idx < 0 || idx > 8 || room.ttt.board[idx]) {
            return sendJson(res, 200, { room: serializeRoom(room) });
          }
          if (!room.ttt.oPlayerId && playerId !== room.ttt.xPlayerId) {
            room.ttt.oPlayerId = playerId;
          }
          const expectedId = room.ttt.turn === "X" ? room.ttt.xPlayerId : room.ttt.oPlayerId;
          if (expectedId && expectedId !== playerId) {
            return sendJson(res, 200, { room: serializeRoom(room) });
          }
          room.ttt.board[idx] = room.ttt.turn;
          const resCheck = checkTttWinner(room.ttt.board);
          if (resCheck.winner) {
            room.ttt.winner = resCheck.winner;
            room.ttt.winLine = resCheck.winLine;
            if (resCheck.winner === "X" || resCheck.winner === "O") {
              player.score += 5;
            }
          } else {
            room.ttt.turn = room.ttt.turn === "X" ? "O" : "X";
          }
        } else if (type === "ttt_reset") {
          const prevX = room.ttt.xPlayerId;
          const prevO = room.ttt.oPlayerId;
          room.ttt = {
            board: Array(9).fill(null),
            xPlayerId: prevO || prevX,
            oPlayerId: prevO ? prevX : null,
            turn: "X",
            winner: null,
            winLine: []
          };
        } else if (type === "party_next") {
          const nextIdx = (room.party.promptIdx + 1) % PARTY_PROMPTS.length;
          room.party = {
            promptIdx: nextIdx,
            prompt: PARTY_PROMPTS[nextIdx],
            answers: {}
          };
        } else if (type === "party_answer") {
          const text = String(payload.text || "").trim().slice(0, 60);
          if (text) {
            room.party.answers[playerId] = {
              name: player.name,
              avatar: player.avatar,
              text
            };
            player.score += 1;
          }
        }

        broadcast(room);
        sendJson(res, 200, { room: serializeRoom(room) });
      })
      .catch(() => sendJson(res, 400, { error: "Invalid JSON" }));
  }

  return sendJson(res, 404, { error: "Not found" });
}

setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.updatedAt < cutoff && room.clients.size === 0) {
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000);

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = parsed.pathname;

  if (pathname.startsWith("/api/")) {
    return handleApi(req, res, pathname, parsed.searchParams);
  }

  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Tram Sac 60 Giay running at http://localhost:${PORT}`);
});
