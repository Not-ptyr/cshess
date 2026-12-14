// Replace this URL if your Firebase Realtime Database uses a regional domain (e.g. .europe-west1.firebasedatabase.app)
const FIREBASE_DB_URL = "https://cshess-online-default-rtdb.firebaseio.com";
const ONLINE_ELO_KEY = "cshess_online_elo_v1";

let net = {
  roomCode: "",
  role: null, // "host" or "guest"
  oppElo: 200,
  myBuyLocked: false,
  oppBuyLocked: false,
  oppPendingPieces: [],
  oppPendingPoints: 15,
  syncedMods: { trainer: false, rapid: false, infinite: false },
  pollTimerId: null,
  lastProcessedEventSeq: 0,
  eventSeqCounter: 0,
  combatStartedForRound: 0
};

function getOnlineElo() {
  try {
    const v = parseInt(localStorage.getItem(ONLINE_ELO_KEY), 10);
    return Number.isFinite(v) && v >= 100 ? v : 200;
  } catch (e) {
    return 200;
  }
}

function saveOnlineElo(v) {
  const clamped = Math.max(100, Math.round(v));
  try { localStorage.setItem(ONLINE_ELO_KEY, String(clamped)); } catch (e) {}
  refreshOnlineEloUI();
  return clamped;
}

function refreshOnlineEloUI() {
  const elo = getOnlineElo();
  const menuEl = document.getElementById("menu-online-elo");
  const lobbyEl = document.getElementById("lobby-online-elo");
  if (menuEl) menuEl.textContent = elo;
  if (lobbyEl) lobbyEl.textContent = elo;
}

function getOnlineEloMultiplier(mods = net.syncedMods) {
  if (mods.trainer) return 0;
  let mult = 1;
  if (mods.rapid) mult *= 3;
  if (mods.infinite) mult *= 1.5;
  return mult;
}

function calculateOnlineEloDelta(myElo, oppElo, outcome, mods = net.syncedMods) {
  const mult = getOnlineEloMultiplier(mods);
  if (mult === 0) return 0;
  const expected = 1 / (1 + Math.pow(10, (oppElo - myElo) / 400));
  const rawDelta = Math.round(32 * (outcome - expected) * mult);
  if (outcome === 1) return Math.max(1, rawDelta);
  if (outcome === 0) return Math.min(-1, rawDelta);
  return rawDelta;
}

function formatActiveModsLabel(mods = net.syncedMods) {
  const active = [];
  if (mods.trainer) active.push("🎓 Trainer (0x Elo)");
  if (mods.infinite) active.push("♾️ Infinite Moves (1.5x)");
  if (mods.rapid) active.push("⚡ Rapid 1:00 +5s (3x)");
  return active.length > 0 ? active.join(" • ") : "Standard Rules (1x Elo)";
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function setOnlineStatus(msg, color = "var(--accent-gold)") {
  const el = document.getElementById("online-conn-status");
  if (el) {
    el.textContent = msg;
    el.style.color = color;
  }
}

async function fbPut(path, data) {
  const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fbPatch(path, data) {
  const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fbGet(path) {
  const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function normalizeSharedGrid(rawGrid, fallbackVal) {
  return Array.from({ length: BOARD_SIZE }, (_, r) => {
    const srcRow = rawGrid && rawGrid[r] ? rawGrid[r] : [];
    return Array.from({ length: BOARD_SIZE }, (_, c) => {
      const val = srcRow[c];
      return val !== undefined && val !== null ? val : fallbackVal;
    });
  });
}

function destroyPeerSession() {
  if (net.pollTimerId) {
    clearInterval(net.pollTimerId);
    net.pollTimerId = null;
  }
  net.role = null;
  net.myBuyLocked = false;
  net.oppBuyLocked = false;
  net.oppPendingPieces = [];
  net.lastProcessedEventSeq = 0;
  net.eventSeqCounter = 0;
  net.combatStartedForRound = 0;
  hideOpponentReadyBadge();
  setOnlineDrawButtonVisibility(false);
}

function setOnlineDrawButtonVisibility(hide) {
  const drawBtn = document.querySelector('#combat-panel button[onclick="offerDraw()"]');
  if (drawBtn) {
    drawBtn.style.display = hide ? "none" : "inline-block";
  }
}

function updateOpponentReadyBadge() {
  const buyFooter = document.querySelector("#buy-panel .buy-footer");
  if (!buyFooter) return;

  let badge = document.getElementById("online-opp-ready-badge");
  if (!state.isOnline || state.phase !== "buy") {
    if (badge) badge.style.display = "none";
    return;
  }

  if (!badge) {
    badge = document.createElement("div");
    badge.id = "online-opp-ready-badge";
    badge.style.cssText = "text-align:center; font-size:0.72rem; font-weight:800; padding:4px 6px; border-radius:5px; margin-bottom:5px; border:1px solid var(--border);";
    buyFooter.insertBefore(badge, buyFooter.firstChild);
  }

  badge.style.display = "block";
  if (net.oppBuyLocked) {
    badge.style.color = "var(--accent-green)";
    badge.style.borderColor = "rgba(63,185,80,0.55)";
    badge.style.background = "rgba(63,185,80,0.14)";
    badge.textContent = "✅ Opponent Ready!";
  } else {
    badge.style.color = "var(--accent-t)";
    badge.style.borderColor = "rgba(240,136,62,0.5)";
    badge.style.background = "rgba(240,136,62,0.12)";
    badge.textContent = "⏳ Opponent: Not Ready yet...";
  }
}

function hideOpponentReadyBadge() {
  const badge = document.getElementById("online-opp-ready-badge");
  if (badge) badge.style.display = "none";
}

function renderOnlineBuySquadBar() {
  if (!state.isOnline || state.phase !== "buy") return;
  const myPieces = state.pieces.filter(p => p.owner === "player");
  const rosterBar = document.getElementById("roster-bar");
  const countEl = document.getElementById("roster-count");
  if (countEl) countEl.textContent = `${myPieces.length} / 5`;

  if (rosterBar) {
    rosterBar.innerHTML = "";
    myPieces.forEach(p => {
      const def = PIECE_DEFS[p.type];
      const chip = document.createElement("div");
      chip.className = "roster-chip";
      chip.innerHTML = `<span>${def.symbol} ${def.name}</span> ${net.myBuyLocked ? "" : `<button type="button" onclick="refundPiece('${p.id}')">×</button>`}`;
      rosterBar.appendChild(chip);
    });
  }

  const readyBtn = document.getElementById("btn-ready");
  if (readyBtn) {
    if (net.myBuyLocked) {
      readyBtn.disabled = true;
      readyBtn.textContent = "Ready..";
    } else if (myPieces.length < 5) {
      readyBtn.disabled = true;
      readyBtn.textContent = `Deploy ${5 - myPieces.length} More`;
    } else {
      readyBtn.disabled = false;
      readyBtn.textContent = "READY UP!";
    }
  }
  updateOpponentReadyBadge();
}

function deployOnlinePieceDirect(r, c) {
  if (!state.isOnline || state.phase !== "buy" || net.myBuyLocked) return;
  if (r < BOARD_SIZE - 2) {
    addLog("Deploy your pieces in the blue bottom rows!", "log-sys");
    return;
  }
  if (state.walls[r][c] || getPieceAt(r, c)) return;

  const myPieces = state.pieces.filter(p => p.owner === "player");
  if (myPieces.length >= 5) return;

  const def = PIECE_DEFS[state.selectedShopType];
  if (!def || state.playerPoints < def.cost) return;

  state.playerPoints -= def.cost;
  const np = {
    id: "p_" + Math.random().toString(36).slice(2, 8),
    owner: "player",
    type: state.selectedShopType,
    r,
    c,
    reachedEnd: false
  };
  state.pieces.push(np);
  state.spectatedPieceId = np.id;
  if (state.playerPoints < PIECE_DEFS[state.selectedShopType].cost) {
    state.selectedShopType = "pawn";
  }

  updateOnlineHUD();
  renderShop();
  renderOnlineBuySquadBar();
  renderBoard();
}

async function openOnlineLobby(autoJoinCode = null) {
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("editor-screen").style.display = "none";
  document.getElementById("game-screen").style.display = "none";
  document.getElementById("online-screen").style.display = "block";
  refreshOnlineEloUI();
  destroyPeerSession();

  if (autoJoinCode) {
    document.getElementById("join-room-input").value = autoJoinCode;
    await connectToRoomCode(autoJoinCode);
    return;
  }

  const hostMods = getActiveModifiers();
  net.syncedMods = hostMods;
  net.role = "host";

  const code = generateRoomCode();
  net.roomCode = code;
  document.getElementById("host-room-code").textContent = code;
  const baseUrl = window.location.origin + window.location.pathname;
  document.getElementById("host-invite-link").value = `${baseUrl}#${code}`;

  const mapTag = (typeof customMap !== "undefined" && customMap.enabled) ? " • 🛠️ Custom Map" : "";
  setOnlineStatus(`Creating global room ${code} [${formatActiveModsLabel(hostMods)}${mapTag}]...`, "var(--accent-gold)");

  try {
    await fbPut(`rooms/${code}`, {
      createdAt: Date.now(),
      status: "waiting",
      hostElo: getOnlineElo(),
      guestElo: null,
      mods: hostMods,
      isCustomMap: Boolean(typeof customMap !== "undefined" && customMap.enabled)
    });

    setOnlineStatus(`Lobby ${code} is LIVE globally! [${formatActiveModsLabel(hostMods)}${mapTag}] — Waiting for opponent...`, "var(--accent-green)");
    startRoomSyncLoop(code);
  } catch (err) {
    setOnlineStatus(`⚠️ Firebase error (${err.message}). Make sure Realtime Database is enabled in Test Mode!`, "var(--accent-red)");
  }
}

function closeOnlineLobby() {
  if (net.roomCode && net.role === "host") {
    fbPut(`rooms/${net.roomCode}`, null).catch(() => {});
  }
  destroyPeerSession();
  if (window.location.hash) {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  document.getElementById("online-screen").style.display = "none";
  document.getElementById("menu-screen").style.display = "block";
  refreshOnlineEloUI();
}

function copyOnlineRoomCode() {
  if (!net.roomCode) return;
  navigator.clipboard?.writeText(net.roomCode).catch(() => {});
  setOnlineStatus(`📋 Copied room code: ${net.roomCode}`, "var(--accent-ct)");
}

function copyOnlineInviteLink() {
  const input = document.getElementById("host-invite-link");
  if (!input || !input.value) return;
  input.select();
  input.setSelectionRange(0, input.value.length);
  try { document.execCommand("copy"); } catch (e) {}
  navigator.clipboard?.writeText(input.value).catch(() => {});
  setOnlineStatus(`🔗 Copied global invite link! Send it to your friend.`, "var(--accent-ct)");
}

async function joinOnlineRoomFromInput() {
  const raw = (document.getElementById("join-room-input").value || "").trim().toUpperCase().replace(/[^A-Z]/g, "");
  if (raw.length !== 4) {
    setOnlineStatus("Enter a valid 4-letter room code (e.g. QXFG).", "var(--accent-red)");
    return;
  }
  if (raw === net.roomCode && net.role === "host") {
    setOnlineStatus("You cannot join your own room code!", "var(--accent-red)");
    return;
  }
  await connectToRoomCode(raw);
}

async function connectToRoomCode(targetCode) {
  setOnlineStatus(`Connecting globally to room ${targetCode}...`, "var(--accent-gold)");
  try {
    const room = await fbGet(`rooms/${targetCode}`);
    if (!room || room.status !== "waiting") {
      setOnlineStatus(`⚠️ Room ${targetCode} not found or already full!`, "var(--accent-red)");
      return;
    }

    if (net.roomCode && net.role === "host") {
      fbPut(`rooms/${net.roomCode}`, null).catch(() => {});
    }
    destroyPeerSession();

    net.roomCode = targetCode;
    net.role = "guest";
    net.oppElo = room.hostElo || 200;
    net.syncedMods = room.mods || { trainer: false, rapid: false, infinite: false };

    await fbPatch(`rooms/${targetCode}`, {
      status: "starting",
      guestElo: getOnlineElo()
    });

    setOnlineStatus(`Joined ${targetCode}! Waiting for Host arena...`, "var(--accent-green)");
    startRoomSyncLoop(targetCode);
  } catch (err) {
    setOnlineStatus(`⚠️ Connection failed (${err.message}). Check Firebase Realtime Database URL.`, "var(--accent-red)");
  }
}

async function sendNetPacket(payload) {
  if (!net.roomCode || !net.role) return;
  net.eventSeqCounter++;
  const seq = net.eventSeqCounter;
  const sender = net.role;
  try {
    await fbPut(`rooms/${net.roomCode}/events/${sender}_${seq}`, {
      ...payload,
      sender,
      seq,
      t: Date.now()
    });
  } catch (e) {}
}

function startRoomSyncLoop(code) {
  if (net.pollTimerId) clearInterval(net.pollTimerId);
  let matchBooted = false;

  net.pollTimerId = setInterval(async () => {
    if (!net.roomCode || net.roomCode !== code) return;
    try {
      const room = await fbGet(`rooms/${code}`);
      if (!room) {
        if (state.isOnline && state.phase !== "over") {
          addLog("🔌 Opponent closed the room!", "log-kill");
          finishOnlineMatch(true, "Opponent disconnected!");
        }
        destroyPeerSession();
        return;
      }

      if (net.role === "host" && !matchBooted && room.status === "starting" && room.guestElo) {
        matchBooted = true;
        net.oppElo = room.guestElo;
        initOnlineMatchState("host", net.oppElo, null, null, net.syncedMods);
        await fbPatch(`rooms/${code}`, {
          status: "live",
          walls: state.walls,
          tileColors: state.tileColors
        });
        return;
      }

      if (net.role === "guest" && !matchBooted && room.status === "live" && room.walls) {
        matchBooted = true;
        initOnlineMatchState("guest", room.hostElo, room.walls, room.tileColors, room.mods);
        return;
      }

      if (matchBooted && state.phase === "buy" && !net.oppBuyLocked && room.buyReady) {
        const oppRole = net.role === "host" ? "guest" : "host";
        const oppBuy = room.buyReady[oppRole];
        if (oppBuy && oppBuy.round === state.currentRound && Array.isArray(oppBuy.pieces)) {
          net.oppBuyLocked = true;
          net.oppPendingPieces = oppBuy.pieces;
          net.oppPendingPoints = oppBuy.remainingPoints ?? 15;
          updateOpponentReadyBadge();
          addLog("✅ Opponent is Ready!", "log-sys");
          tryStartOnlineCombat();
        }
      }

      if (matchBooted && room.events) {
        const oppRole = net.role === "host" ? "guest" : "host";
        const oppEvents = Object.values(room.events)
          .filter(ev => ev && ev.sender === oppRole && ev.seq > net.lastProcessedEventSeq)
          .sort((a, b) => a.seq - b.seq);

        for (const ev of oppEvents) {
          net.lastProcessedEventSeq = ev.seq;
          handleNetPacket(ev);
        }
      }
    } catch (e) {}
  }, 600);
}

function getOnlineTurnLimit() {
  if (state.mods.infinite) return Infinity;
  return state.mods.rapid ? 60 : 35;
}

function initOnlineMatchState(role, oppElo, sharedWalls = null, sharedColors = null, syncedMods = null) {
  clearTimers();
  net.oppElo = oppElo || 200;
  net.myBuyLocked = false;
  net.oppBuyLocked = false;
  net.oppPendingPieces = [];
  net.combatStartedForRound = 0;
  if (syncedMods) net.syncedMods = { ...syncedMods };

  state = {
    modeKey: "online", isLocal: false, isPuzzled: false, isOnline: true, onlineRole: role,
    botProfile: null, customBotConfig: null, botElo: net.oppElo, maxRounds: 7, currentRound: 1,
    playerScore: 0, botScore: 0, playerPoints: 15, botPoints: 15,
    maxDeployPieces: 5, minDeployPieces: 5, puzzlePings: [], matchStarted: false,
    mods: { ...net.syncedMods },
    phase: "buy", buySide: "player", turn: "player", turnCount: 1,
    walls: [], tileColors: [], pieces: [], playerRosterHistory: [], botRosterHistory: [],
    roundStats: { player: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 }, bot: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 } },
    selectedShopType: "pawn", selectedPieceId: null, spectatedPieceId: null, validMoves: [],
    lastMove: null, deathMarker: null, zoomLevel: 1.35, arrows: [], highlights: [],
    rightDragStart: null, rightDragCurrent: null, undoStack: [], rapidSeconds: 60, rapidTimerId: null, botTimeoutId: null
  };

  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("online-screen").style.display = "none";
  document.getElementById("editor-screen").style.display = "none";
  document.getElementById("game-screen").style.display = "flex";
  document.getElementById("hud-bar").style.display = "flex";
  document.getElementById("btn-zoom").textContent = "🔍 Zoom: Tactical (1.35x)";
  setOnlineDrawButtonVisibility(true);

  setupOnlineRound(sharedWalls, sharedColors);
}

function setupOnlineRound(sharedWalls = null, sharedColors = null) {
  clearTimers();
  if (sharedWalls) {
    const cleanWalls = normalizeSharedGrid(sharedWalls, false);
    const cleanColors = normalizeSharedGrid(sharedColors, null);
    if (net.role === "guest") {
      state.walls = cleanWalls.slice().reverse().map(r => r.slice().reverse());
      state.tileColors = cleanColors.slice().reverse().map(r => r.slice().reverse());
    } else {
      state.walls = cleanWalls;
      state.tileColors = cleanColors;
    }
  } else {
    generateMap();
  }

  net.myBuyLocked = false;
  net.oppBuyLocked = false;
  net.oppPendingPieces = [];

  state.phase = "buy";
  state.buySide = "player";
  state.turn = "player";
  state.turnCount = 1;
  state.maxDeployPieces = 5;
  state.minDeployPieces = 5;
  state.pieces = [];
  state.playerRosterHistory = [];
  state.botRosterHistory = [];
  state.roundStats = { player: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 }, bot: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 } };
  state.selectedPieceId = null;
  state.spectatedPieceId = null;
  state.validMoves = [];
  state.lastMove = null;
  state.deathMarker = null;
  state.arrows = [];
  state.highlights = [];
  state.undoStack = [];
  state.rapidSeconds = 60;
  state.selectedShopType = "pawn";

  document.getElementById("buy-panel").style.display = "flex";
  document.getElementById("combat-panel").style.display = "none";
  document.getElementById("combat-log").innerHTML = "";
  document.getElementById("trainer-feedback-banner").style.display = "none";
  document.getElementById("btn-trainer-undo").style.display = state.mods.trainer ? "block" : "none";
  document.getElementById("tab-btn-menu").textContent = "🛒 Buy Menu";
  setOnlineDrawButtonVisibility(true);

  const clockEl = document.getElementById("hud-clock");
  if (state.mods.rapid) {
    clockEl.style.display = "inline-block";
    clockEl.textContent = "⏸️ 01:00";
    clockEl.style.color = "var(--text-muted)";
  } else {
    clockEl.style.display = "none";
  }

  const lim = getOnlineTurnLimit();
  document.getElementById("move-counter").textContent = `Turn 1 / ${lim === Infinity ? "∞" : lim}`;
  document.getElementById("phase-text").textContent = "ONLINE BUY: Deploy 5 pieces (Secret)";
  document.getElementById("buy-panel-heading").textContent = "🛒 Online Buy (Deploy 5)";
  switchMobileGameTab("menu");

  addLog(`🌐 Round ${state.currentRound} • Online 1v1 (${net.oppElo} Elo) • ${formatActiveModsLabel(state.mods)}`, "log-sys");
  updateOnlineHUD();
  renderShop();
  renderOnlineBuySquadBar();
  renderBoard();
  renderArrows();
  focusCameraOn(BOARD_SIZE - 2, BOARD_SIZE / 2);
}

function handleNetPacket(msg) {
  if (!msg || !msg.type) return;

  if (msg.type === "BUY_READY") {
    if (msg.round && msg.round !== state.currentRound) return;
    if (!net.oppBuyLocked) {
      net.oppBuyLocked = true;
      net.oppPendingPieces = msg.pieces || [];
      net.oppPendingPoints = msg.remainingPoints ?? 15;
      updateOpponentReadyBadge();
      addLog("✅ Opponent is Ready!", "log-sys");
      tryStartOnlineCombat();
    }
  } else if (msg.type === "MOVE") {
    applyRemoteOpponentMove(msg.fromR, msg.fromC, msg.toR, msg.toC);
  } else if (msg.type === "UNDO_SYNC") {
    applyRemoteUndo(msg.fromR, msg.fromC, msg.toR, msg.toC, msg.restoredCaptured);
  } else if (msg.type === "FLAG_TIMEOUT") {
    if (state.phase === "play") {
      addLog("⏱️ Opponent ran out of time on the Rapid clock!", "log-sys");
      endOnlineRound("win");
    }
  } else if (msg.type === "FORFEIT") {
    if (state.phase === "play") {
      addLog("🏳️ Opponent forfeited the round!", "log-sys");
      endOnlineRound("win");
    }
  } else if (msg.type === "NEXT_ROUND") {
    document.getElementById("modal-overlay").style.display = "none";
    state.currentRound++;
    setupOnlineRound(msg.walls, msg.tileColors);
  }
}

function startOnlineRapidTimer() {
  clearTimers();
  if (!state.mods.rapid) return;
  state.rapidTimerId = setInterval(() => {
    if (state.phase !== "play") return;
    const clockEl = document.getElementById("hud-clock");
    if (state.turn !== "player") {
      if (clockEl) {
        const mins = String(Math.floor(state.rapidSeconds / 60)).padStart(2, "0");
        const secs = String(state.rapidSeconds % 60).padStart(2, "0");
        clockEl.textContent = `⏸️ ${mins}:${secs}`;
        clockEl.style.color = "var(--text-muted)";
      }
      return;
    }
    state.rapidSeconds--;
    updateClockDisplay();
    if (state.rapidSeconds <= 0) {
      addLog("⏱️ TIME EXPIRED! You flagged on the Rapid clock.", "log-kill");
      sendNetPacket({ type: "FLAG_TIMEOUT" });
      endOnlineRound("loss");
    }
  }, 1000);
}

function tryStartOnlineCombat() {
  if (!net.myBuyLocked || !net.oppBuyLocked) return;
  if (net.combatStartedForRound === state.currentRound) return;
  net.combatStartedForRound = state.currentRound;

  hideOpponentReadyBadge();
  setOnlineDrawButtonVisibility(true);
  state.botPoints = net.oppPendingPoints;
  state.pieces = state.pieces.filter(p => p.owner === "player");

  net.oppPendingPieces.forEach(op => {
    const mr = BOARD_SIZE - 1 - op.r;
    const mc = BOARD_SIZE - 1 - op.c;
    state.pieces.push({
      id: "opp_" + Math.random().toString(36).slice(2, 8),
      owner: "bot",
      type: op.type,
      r: mr,
      c: mc,
      reachedEnd: false
    });
  });

  const myPieces = state.pieces.filter(p => p.owner === "player");
  const oppPieces = state.pieces.filter(p => p.owner === "bot");
  state.playerRosterHistory = myPieces.map(p => ({ id: p.id, type: p.type, alive: true, deathR: null, deathC: null }));
  state.botRosterHistory = oppPieces.map(p => ({ id: p.id, type: p.type, alive: true, deathR: null, deathC: null }));
  state.spectatedPieceId = myPieces[0] ? myPieces[0].id : null;
  clearAnnotations();

  state.phase = "play";
  state.matchStarted = true;
  const hostStarts = state.currentRound % 2 === 1;
  state.turn = (net.role === "host" && hostStarts) || (net.role === "guest" && !hostStarts) ? "player" : "bot";

  document.getElementById("buy-panel").style.display = "none";
  document.getElementById("combat-panel").style.display = "flex";
  document.getElementById("phase-text").textContent = "ONLINE LIVE: Eliminate Enemy Squad";
  document.getElementById("tab-btn-menu").textContent = "🎯 Squad & Status";
  updateOnlineTurnBanner();
  switchMobileGameTab("board");

  if (state.mods.rapid) startOnlineRapidTimer();

  addLog(state.turn === "player" ? "⚔️ Round LIVE! Your move first." : "⚔️ Round LIVE! Opponent moves first.", "log-sys");
  updateOnlineHUD();
  updateVisionBanner();
  renderSquadQuickBar();
  renderBoard();
  updateCameraToSpectated();
}

function updateOnlineTurnBanner() {
  const ind = document.getElementById("turn-indicator");
  if (!ind) return;
  if (state.turn === "player") {
    ind.textContent = "YOUR TURN";
    ind.style.color = "var(--accent-green)";
  } else {
    ind.textContent = "OPPONENT TURN...";
    ind.style.color = "var(--accent-t)";
  }
}

function applyRemoteOpponentMove(fromR, fromC, toR, toC) {
  if (state.phase !== "play" || state.turn !== "bot") return;
  const oppPiece = getPieceAt(fromR, fromC);
  if (!oppPiece || oppPiece.owner !== "bot") return;

  const target = getPieceAt(toR, toC);
  if (target) {
    state.pieces = state.pieces.filter(p => p.id !== target.id);
    if (oppPiece.type === "rook" && state.turnCount <= 3) state.roundStats.bot.earlyRookKillsCount++;
    const hist = state.playerRosterHistory.find(h => h.id === target.id);
    if (hist) { hist.alive = false; hist.deathR = target.r; hist.deathC = target.c; }
    state.deathMarker = { r: target.r, c: target.c };
    if (state.spectatedPieceId === target.id) {
      const na = state.pieces.find(p => p.owner === "player");
      state.spectatedPieceId = na ? na.id : null;
    }
    addLog(`💥 Opponent's ${PIECE_DEFS[oppPiece.type].name} captured your ${PIECE_DEFS[target.type].name}!`, "log-kill");
  }

  oppPiece.r = toR;
  oppPiece.c = toC;
  if (oppPiece.type === "pawn" && !oppPiece.reachedEnd && toR === BOARD_SIZE - 1) {
    oppPiece.reachedEnd = true;
    state.roundStats.bot.pawnsReachedEndCount++;
  }

  state.lastMove = null;
  updateVisionBanner();
  renderSquadQuickBar();
  renderBoard();
  updateCameraToSpectated();

  if (checkOnlineRoundEnd()) return;

  state.turn = "player";
  state.turnCount++;
  if (checkOnlineRoundEnd()) return;
  updateOnlineTurnBanner();
  const lim = getOnlineTurnLimit();
  document.getElementById("move-counter").textContent = `Turn ${state.turnCount} / ${lim === Infinity ? "∞" : lim}`;
}

function applyRemoteUndo(fromR, fromC, toR, toC, restoredCaptured) {
  const oppPiece = getPieceAt(toR, toC);
  if (oppPiece && oppPiece.owner === "bot") {
    oppPiece.r = fromR;
    oppPiece.c = fromC;
  }
  if (restoredCaptured) {
    state.pieces.push({
      id: "opp_" + Math.random().toString(36).slice(2, 8),
      owner: "player",
      type: restoredCaptured.type,
      r: toR,
      c: toC,
      reachedEnd: restoredCaptured.reachedEnd || false
    });
    const deadHist = state.playerRosterHistory.find(h => !h.alive && h.type === restoredCaptured.type);
    if (deadHist) { deadHist.alive = true; deadHist.deathR = null; deadHist.deathC = null; }
  }
  state.turn = "bot";
  updateOnlineTurnBanner();
  updateVisionBanner();
  renderSquadQuickBar();
  renderBoard();
  addLog("↩️ Opponent used Trainer Undo!", "log-sys");
}

function isOneVsOneNonQueenStalemate() {
  const pAlive = state.pieces.filter(x => x.owner === "player").length;
  const bAlive = state.pieces.filter(x => x.owner === "bot").length;
  if (pAlive !== 1 || bAlive !== 1) return false;
  if (state.pieces.some(x => x.type === "queen")) return false;

  // Do NOT trigger a tie if either remaining piece currently has an immediate retake or final blow available
  const immediateCapturePossible = state.pieces.some(p =>
    getValidMoves(p).some(m => m.isCapture)
  );
  if (immediateCapturePossible) return false;

  return true;
}

function checkOnlineRoundEnd() {
  const p = state.pieces.filter(x => x.owner === "player").length;
  const b = state.pieces.filter(x => x.owner === "bot").length;
  if (!b && !p) { endOnlineRound("tie"); return true; }
  if (!b) { endOnlineRound("win"); return true; }
  if (!p) { endOnlineRound("loss"); return true; }
  if (isOneVsOneNonQueenStalemate()) {
    addLog("🤝 1v1 Endgame (No Queens & No Immediate Retake) — Automatic Tactical Tie!", "log-sys");
    endOnlineRound("tie");
    return true;
  }
  const lim = getOnlineTurnLimit();
  if (lim !== Infinity && state.turnCount > lim) {
    addLog(`⏱️ ${lim}-move limit reached! Tactical Tie.`, "log-sys");
    endOnlineRound("tie");
    return true;
  }
  return false;
}

function endOnlineRound(result) {
  clearTimers();
  state.phase = "over";
  const p1Base = result === "win" ? 10 : result === "loss" ? 3 : 6;
  const p2Base = result === "win" ? 3 : result === "loss" ? 10 : 6;
  const p1Rew = calculateSideAfterRoundRewards("player", result);
  const p2Rew = calculateSideAfterRoundRewards("bot", result === "win" ? "loss" : result === "loss" ? "win" : "tie");
  const p1Bonus = p1Rew.reduce((s, r) => s + r.pts, 0);
  const p2Bonus = p2Rew.reduce((s, r) => s + r.pts, 0);

  if (result === "win") state.playerScore++;
  else if (result === "loss") state.botScore++;
  state.playerPoints += p1Base + p1Bonus;
  state.botPoints += p2Base + p2Bonus;
  updateOnlineHUD();

  const mRewards = document.getElementById("modal-rewards-list");
  mRewards.innerHTML = "";
  if (p1Rew.length > 0) {
    mRewards.style.display = "flex";
    p1Rew.forEach(r => {
      const row = document.createElement("div");
      row.className = "reward-row";
      row.innerHTML = `<div><div class="reward-title">🏅 ${r.title}${r.stacks > 1 ? ` (×${r.stacks})` : ""}</div><div class="reward-quote">${r.quote}</div></div><div class="reward-pts">+${r.pts} PTS</div>`;
      mRewards.appendChild(row);
    });
  } else {
    mRewards.style.display = "none";
  }

  const winTarget = 4;
  const matchDone = state.playerScore >= winTarget || state.botScore >= winTarget || state.currentRound >= state.maxRounds;

  if (matchDone) {
    const won = state.playerScore > state.botScore;
    const tied = state.playerScore === state.botScore;
    finishOnlineMatch(won, tied ? "Online Match Tied!" : won ? "You won the Online 1v1!" : "Opponent won the Online 1v1!", tied);
    return;
  }

  const mTitle = document.getElementById("modal-title");
  const mDesc = document.getElementById("modal-desc");
  const mBtn = document.getElementById("modal-btn");

  mTitle.textContent = result === "win" ? `ROUND WON! (+${p1Base + p1Bonus} PTS)` : result === "loss" ? `ROUND LOST (+${p1Base + p1Bonus} PTS)` : `TACTICAL TIE (+${p1Base + p1Bonus} PTS)`;
  mDesc.textContent = `Score: ${state.playerScore} - ${state.botScore} • Total Budget: ${state.playerPoints} pts.`;

  if (net.role === "host") {
    mBtn.disabled = false;
    mBtn.textContent = `Start Round ${state.currentRound + 1}`;
    mBtn.onclick = () => {
      document.getElementById("modal-overlay").style.display = "none";
      state.currentRound++;
      generateMap();
      sendNetPacket({ type: "NEXT_ROUND", walls: state.walls, tileColors: state.tileColors });
      setupOnlineRound(state.walls, state.tileColors);
    };
  } else {
    mBtn.disabled = true;
    mBtn.textContent = "Waiting for Host to start next round...";
  }

  document.getElementById("modal-overlay").style.display = "flex";
}

function finishOnlineMatch(playerWon, reasonText, isTie = false) {
  clearTimers();
  state.phase = "over";
  const myElo = getOnlineElo();
  const outcome = isTie ? 0.5 : playerWon ? 1 : 0;
  const delta = calculateOnlineEloDelta(myElo, net.oppElo, outcome, state.mods);
  const updated = saveOnlineElo(myElo + delta);

  const mTitle = document.getElementById("modal-title");
  const mDesc = document.getElementById("modal-desc");
  const mBtn = document.getElementById("modal-btn");
  mBtn.disabled = false;

  const sign = delta > 0 ? `+${delta}` : `${delta}`;
  const eloSummary = state.mods.trainer
    ? `🎓 Trainer Mode: 0 Online Elo (${updated} Elo)`
    : `🌐 Online Elo: ${sign} (${updated} Elo)`;

  mTitle.textContent = isTie ? "ONLINE MATCH TIED!" : playerWon ? "ONLINE VICTORY!" : "ONLINE DEFEAT";
  mDesc.textContent = `${reasonText} | ${eloSummary}`;
  mBtn.textContent = "Return to Mode Select";
  mBtn.onclick = () => {
    if (net.roomCode && net.role === "host") {
      fbPut(`rooms/${net.roomCode}`, null).catch(() => {});
    }
    destroyPeerSession();
    exitToMenuClean();
  };
  document.getElementById("modal-overlay").style.display = "flex";
}

function updateOnlineHUD() {
  document.getElementById("hud-mode").textContent = `Online 1v1 (${net.roomCode})`;
  document.getElementById("hud-round").textContent = `Round ${state.currentRound} / ${state.maxRounds}`;
  document.getElementById("hud-p-score").textContent = `YOU (${getOnlineElo()}): ${state.playerScore}`;
  document.getElementById("hud-b-score").textContent = `OPP (${net.oppElo}): ${state.botScore}`;
  document.getElementById("hud-points").textContent = `💰 ${state.playerPoints} PTS`;
}

// Intercept board clicks directly during Online Buy Phase so pieces & Squad Bar update on the exact same click
const _origHandleCellClick = handleCellClick;
handleCellClick = function(r, c) {
  if (state.isOnline && state.phase === "buy") {
    if (state.arrows.length > 0 || state.highlights.length > 0) clearAnnotations();
    deployOnlinePieceDirect(r, c);
    return;
  }
  _origHandleCellClick(r, c);
};

const _origRenderShop = renderShop;
renderShop = function() {
  _origRenderShop();
  if (state.isOnline) renderOnlineBuySquadBar();
};

const _origDeployBuyPiece = deployBuyPiece;
deployBuyPiece = function(r, c) {
  if (state.isOnline) return deployOnlinePieceDirect(r, c);
  _origDeployBuyPiece(r, c);
};

const _origRefundPiece = refundPiece;
refundPiece = function(id) {
  if (state.isOnline && net.myBuyLocked) return;
  _origRefundPiece(id);
  if (state.isOnline) {
    updateOnlineHUD();
    renderOnlineBuySquadBar();
    renderBoard();
  }
};

const _origClearPurchases = clearPurchases;
clearPurchases = function() {
  if (state.isOnline && net.myBuyLocked) return;
  _origClearPurchases();
  if (state.isOnline) {
    updateOnlineHUD();
    renderOnlineBuySquadBar();
    renderBoard();
  }
};

const _origToggleZoom = toggleZoom;
toggleZoom = function() {
  _origToggleZoom();
  if (state.isOnline) {
    renderBoard();
    renderArrows();
  }
};

const _origConfirmBuyPhase = confirmBuyPhase;
confirmBuyPhase = function() {
  if (!state.isOnline) return _origConfirmBuyPhase();
  const myPieces = state.pieces.filter(p => p.owner === "player");
  if (myPieces.length < 5 || net.myBuyLocked) return;

  net.myBuyLocked = true;
  renderOnlineBuySquadBar();
  addLog("🔒 You are Ready! Waiting for opponent...", "log-sys");

  const payload = {
    type: "BUY_READY",
    round: state.currentRound,
    remainingPoints: state.playerPoints,
    pieces: myPieces.map(p => ({ type: p.type, r: p.r, c: p.c }))
  };
  fbPut(`rooms/${net.roomCode}/buyReady/${net.role}`, payload).catch(() => {});
  sendNetPacket(payload);
  tryStartOnlineCombat();
};

const _origExecuteMove = executeMove;
executeMove = function(piece, move) {
  if (!state.isOnline) return _origExecuteMove(piece, move);
  if (state.phase !== "play" || state.turn !== "player" || piece.owner !== "player") return;

  const fromR = piece.r, fromC = piece.c;
  const target = getPieceAt(move.r, move.c);
  if (state.mods.trainer) {
    state.undoStack = [{
      fromR, fromC, toR: move.r, toC: move.c,
      captured: target ? { type: target.type, reachedEnd: target.reachedEnd } : null
    }];
  }

  if (target) {
    state.pieces = state.pieces.filter(p => p.id !== target.id);
    if (piece.type === "rook" && state.turnCount <= 3) state.roundStats.player.earlyRookKillsCount++;
    const hist = state.botRosterHistory.find(h => h.id === target.id);
    if (hist) { hist.alive = false; hist.deathR = target.r; hist.deathC = target.c; }
    addLog(`💥 Your ${PIECE_DEFS[piece.type].name} captured opponent's ${PIECE_DEFS[target.type].name}!`, "log-kill");
  }

  piece.r = move.r;
  piece.c = move.c;
  if (piece.type === "pawn" && !piece.reachedEnd && move.r === 0) {
    piece.reachedEnd = true;
    state.roundStats.player.pawnsReachedEndCount++;
  }

  if (state.mods.trainer) evaluateTrainerMove(piece, target, move.r, move.c);
  if (state.mods.rapid) {
    state.rapidSeconds += 5;
    updateClockDisplay();
  }

  state.spectatedPieceId = piece.id;
  state.deathMarker = null;
  state.lastMove = { fromR, fromC, toR: move.r, toC: move.c };
  state.selectedPieceId = null;
  state.validMoves = [];

  sendNetPacket({
    type: "MOVE",
    fromR: BOARD_SIZE - 1 - fromR,
    fromC: BOARD_SIZE - 1 - fromC,
    toR: BOARD_SIZE - 1 - move.r,
    toC: BOARD_SIZE - 1 - move.c
  });

  updateVisionBanner();
  renderSquadQuickBar();
  renderBoard();
  updateCameraToSpectated();

  if (checkOnlineRoundEnd()) return;

  state.turn = "bot";
  updateOnlineTurnBanner();
};

const _origUndoTrainerMove = undoTrainerMove;
undoTrainerMove = function() {
  if (!state.isOnline) return _origUndoTrainerMove();
  if (!state.mods.trainer || state.phase !== "play" || state.turn !== "bot" || state.undoStack.length === 0) {
    addLog("Trainer: Can only undo immediately after your last move!", "log-sys");
    return;
  }
  const last = state.undoStack.pop();
  const movedPiece = getPieceAt(last.toR, last.toC);
  if (movedPiece && movedPiece.owner === "player") {
    movedPiece.r = last.fromR;
    movedPiece.c = last.fromC;
  }
  if (last.captured) {
    state.pieces.push({
      id: "opp_" + Math.random().toString(36).slice(2, 8),
      owner: "bot",
      type: last.captured.type,
      r: last.toR,
      c: last.toC,
      reachedEnd: last.captured.reachedEnd || false
    });
    const deadHist = state.botRosterHistory.find(h => !h.alive && h.type === last.captured.type);
    if (deadHist) { deadHist.alive = true; deadHist.deathR = null; deadHist.deathC = null; }
  }
  sendNetPacket({
    type: "UNDO_SYNC",
    fromR: BOARD_SIZE - 1 - last.fromR,
    fromC: BOARD_SIZE - 1 - last.fromC,
    toR: BOARD_SIZE - 1 - last.toR,
    toC: BOARD_SIZE - 1 - last.toC,
    restoredCaptured: last.captured
  });
  state.turn = "player";
  updateOnlineTurnBanner();
  updateVisionBanner();
  renderSquadQuickBar();
  renderBoard();
  addLog("↩️ Trainer: Rewound your last move!", "log-sys");
};

const _origOfferDraw = offerDraw;
offerDraw = function() {
  if (state.isOnline) {
    addLog("🚫 Tactical Tie is disabled in Online 1v1! Fight to the finish or Forfeit.", "log-sys");
    return;
  }
  _origOfferDraw();
};

const _origForfeitRound = forfeitRound;
forfeitRound = function() {
  if (!state.isOnline) return _origForfeitRound();
  if (state.phase === "play") {
    sendNetPacket({ type: "FORFEIT" });
    endOnlineRound("loss");
  }
};

const _origReturnToMenu = returnToMenu;
returnToMenu = function() {
  if (!state.isOnline) {
    setOnlineDrawButtonVisibility(false);
    return _origReturnToMenu();
  }
  if (state.matchStarted && state.phase !== "over") {
    sendNetPacket({ type: "FORFEIT" });
    finishOnlineMatch(false, "You abandoned the online match!");
    return;
  }
  if (net.roomCode && net.role === "host") {
    fbPut(`rooms/${net.roomCode}`, null).catch(() => {});
  }
  destroyPeerSession();
  exitToMenuClean();
};

// Also enforce automatic 1v1 (non-Queen & no immediate retake/final blow) Tactical Tie in Solo & Local 1v1 modes
const _origCheckRoundEnd = checkRoundEnd;
checkRoundEnd = function() {
  if (!state.isOnline && state.phase === "play" && isOneVsOneNonQueenStalemate()) {
    addLog("🤝 1v1 Endgame (No Queens & No Immediate Retake) — Automatic Tactical Tie!", "log-sys");
    endRound("tie");
    return true;
  }
  return _origCheckRoundEnd();
};

// Auto-open & join if opened via invite link (e.g., not-ptyr.github.io/cshess/#QXFG)
window.addEventListener("DOMContentLoaded", () => {
  refreshOnlineEloUI();
  const hashCode = (window.location.hash || "").replace("#", "").trim().toUpperCase();
  if (/^[A-Z]{4}$/.test(hashCode)) {
    openOnlineLobby(hashCode);
  }
});
