const BOARD_SIZE = 12;
const DEFAULT_REQUIRED_PIECES = 5;
const ELO_STORAGE_KEY = "cshess_device_elo_v1";

const PIECE_DEFS = {
  pawn: { name: "Pawn", cost: 0, symbol: "♟", desc: "1-tile cross (+) move. 1-tile diagonal (×) attack. Candle vision (2).", noPerkDesc: "1-tile cross (+) move. 1-tile diagonal (×) attack.", vision: 2 },
  knight: { name: "Knight", cost: 1, symbol: "♞", desc: "Scout: High vision (7) & jumps over walls anytime with L-moves.", noPerkDesc: "Standard L-moves (no wall-jump perk).", vision: 7 },
  king: { name: "King", cost: 2, symbol: "♚", desc: "1-tile all directions. Perkless piece—sneaky corner defense.", noPerkDesc: "1-tile in all 8 directions. Perkless.", vision: 4 },
  rook: { name: "Rook", cost: 3, symbol: "♜", desc: "Straight corridors & corners. Blocked by walls. Normal vision.", noPerkDesc: "Straight corridors & corners.", vision: 5 },
  bishop: { name: "Bishop", cost: 7, symbol: "♝", desc: "Diagonal angles. Perk: Reduces enemy vision across the map while alive!", noPerkDesc: "Diagonal angles. Perks disabled.", vision: 5 },
  queen: { name: "Queen", cost: 18, symbol: "♛", desc: "Full straight & diagonal range. Perk: Sees EVERYTHING (X-Ray)!", noPerkDesc: "Full straight & diagonal range. Perks disabled.", vision: 99 }
};

const MODES = {
  training: { label: "Training", rounds: 3, minElo: 100, maxElo: 100, isLocal: false, isPuzzled: false, baseElo: 20, capElo: 600 },
  casual: { label: "Casual", rounds: 7, minElo: 200, maxElo: 200, isLocal: false, isPuzzled: false, baseElo: 40, capElo: 900 },
  competitive: { label: "Competitive", rounds: 12, minElo: 250, maxElo: 300, isLocal: false, isPuzzled: false, baseElo: 65, capElo: 1100 },
  puzzled: { label: "Puzzled", rounds: Infinity, minElo: 320, maxElo: 380, isLocal: false, isPuzzled: true, baseElo: 10, capElo: 99999 },
  local: { label: "Local 1v1", rounds: 7, minElo: 0, maxElo: 0, isLocal: true, isPuzzled: false, baseElo: 0, capElo: 0 }
};

const CUSTOM_BOTS = {
  mitten: { id: "mitten", name: "Mitten", elo: 1, rounds: 5, quote: "Simple as that.. (Meow.)", baseEloReward: 120, capElo: 2000, dialogues: {} },
  ptyr: {
    id: "ptyr", name: "Ptyr", elo: 400, rounds: 7, quote: "I made the game. I'll win the game.", baseEloReward: 85, capElo: 1400,
    dialogues: {
      start: ["always bet on arch defense", "forcebuying is my trait :D", "good luck! have fun..", "you're about to get beamed.", "queen xray perk is OP"],
      kill: ["And then I sacrifice my {piece}!", "gottem!", "{target} eliminated.. moving onto the next one.", "beams your {target}"],
      death: ["in order to win, you must sacrifice. so i'm basically winning", "oh, is that the Fungal Cricket {piece} Burger capture strategy?"],
      roundWin: ["see? im better!", "you can always play the trainer mode against me, hah!"],
      roundLoss: ["fine, gonna have to go full eco next round", "that wasn't supposed to happen.."],
      idle: ["silence before the storm..", "careful..", "you're plotting something, aren't you?"]
    }
  }
};

function getPlayerElo() {
  try { const v = parseInt(localStorage.getItem(ELO_STORAGE_KEY), 10); return Number.isFinite(v) && v >= 100 ? v : 150; }
  catch (e) { return 150; }
}
function savePlayerElo(v) {
  const c = Math.max(100, Math.round(v));
  try { localStorage.setItem(ELO_STORAGE_KEY, String(c)); } catch (e) {}
  refreshMenuEloDisplay();
  return c;
}
function getActiveModifiers() {
  return {
    trainer: document.getElementById("opt-trainer").checked,
    rapid: document.getElementById("opt-rapid").checked,
    infinite: document.getElementById("opt-infinite").checked
  };
}
function getEloMultiplier(mods = getActiveModifiers()) {
  if (mods.trainer) return 0;
  return (mods.rapid ? 3 : 1) * (mods.infinite ? 1.5 : 1);
}
function getRoundMoveLimit(mods = state.mods) {
  if (mods.infinite) return Infinity;
  if (state.isPuzzled) return 20;
  return mods.rapid ? 60 : 35;
}
function formatTurnCounter(turnCount, mods = state.mods) {
  const lim = getRoundMoveLimit(mods);
  return Number.isFinite(lim) ? `Turn ${turnCount} / ${lim}` : `Turn ${turnCount} / ∞`;
}
function calculateModeEloGain(modeKey, curElo = getPlayerElo(), mods = getActiveModifiers()) {
  const cfg = MODES[modeKey];
  if (!cfg || cfg.isLocal) return 0;
  const mult = getEloMultiplier(mods);
  if (mult === 0) return 0;
  if (cfg.isPuzzled) return Math.round(10 * mult);
  let base = 1;
  if (curElo < cfg.capElo) {
    const p = Math.max(0, (curElo - 150) / (cfg.capElo - 150));
    base = Math.max(1, Math.round(cfg.baseElo - (cfg.baseElo - 1) * p));
  }
  return Math.max(1, Math.round(base * mult));
}
function calculateCustomBotEloGain(bot, curElo = getPlayerElo(), mods = getActiveModifiers()) {
  const mult = getEloMultiplier(mods);
  if (!bot || mult === 0) return 0;
  let base = 1;
  if (curElo < bot.capElo) {
    const p = Math.max(0, (curElo - 150) / (bot.capElo - 150));
    base = Math.max(1, Math.round(bot.baseEloReward - (bot.baseEloReward - 1) * p));
  }
  return Math.max(1, Math.round(base * mult));
}
function calculateMatchEloLoss(curElo, botElo, modeKey, botCfg, mods) {
  if (mods.trainer || curElo <= 100) return 0;
  if (botCfg && botCfg.id === "mitten") return Math.min(curElo - 100, 2);
  const cfg = MODES[modeKey] || MODES.casual;
  const diff = curElo - botElo;
  let loss = Math.round(cfg.baseElo * 0.55 + diff * 0.08);
  if (diff < 0) loss = Math.max(3, Math.round(cfg.baseElo * 0.3));
  const lossMult = mods.rapid || mods.infinite ? 1.5 : 1;
  return Math.min(curElo - 100, Math.max(2, Math.round(loss * lossMult)));
}

let state = {
  modeKey: "training", isLocal: false, isPuzzled: false, botProfile: null, customBotConfig: null,
  botElo: 100, maxRounds: 3, currentRound: 1, playerScore: 0, botScore: 0, playerPoints: 15, botPoints: 15,
  maxDeployPieces: 5, minDeployPieces: 5, puzzlePings: [], matchStarted: false,
  mods: { trainer: false, rapid: false, infinite: false }, phase: "buy", buySide: "player", turn: "player", turnCount: 1,
  walls: [], tileColors: [], pieces: [], playerRosterHistory: [], botRosterHistory: [],
  roundStats: { player: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 }, bot: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 } },
  selectedShopType: "pawn", selectedPieceId: null, spectatedPieceId: null, validMoves: [],
  lastMove: null, deathMarker: null, zoomLevel: 1.35, arrows: [], highlights: [],
  rightDragStart: null, rightDragCurrent: null, undoStack: [], rapidSeconds: 60, rapidTimerId: null, botTimeoutId: null
};

let customMap = {
  enabled: false,
  walls: Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false)),
  tileColors: Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null)),
  tool: "build", isPainting: false
};

function isMobileLayout() { return window.innerWidth <= 820; }
function switchMobileGameTab(tab) {
  const b = document.getElementById("pane-board"), m = document.getElementById("pane-menu");
  const bb = document.getElementById("tab-btn-board"), bm = document.getElementById("tab-btn-menu");
  if (!b || !m) return;
  b.classList.toggle("pane-hidden-mobile", tab !== "board");
  m.classList.toggle("pane-hidden-mobile", tab !== "menu");
  bb?.classList.toggle("active", tab === "board");
  bm?.classList.toggle("active", tab === "menu");
}
function switchMobileEditorTab(tab) {
  const b = document.getElementById("editor-board-pane"), t = document.getElementById("editor-tools-pane");
  const bb = document.getElementById("ed-tab-board"), bt = document.getElementById("ed-tab-tools");
  if (!b || !t) return;
  b.classList.toggle("pane-hidden-mobile", tab !== "board");
  t.classList.toggle("pane-hidden-mobile", tab !== "tools");
  bb?.classList.toggle("active", tab === "board");
  bt?.classList.toggle("active", tab === "tools");
}

function syncModifierUI() {
  const mods = getActiveModifiers();
  document.getElementById("mod-card-trainer").classList.toggle("active", mods.trainer);
  document.getElementById("mod-card-rapid").classList.toggle("active", mods.rapid);
  document.getElementById("mod-card-infinite").classList.toggle("active", mods.infinite);
  refreshMenuEloDisplay();
}

function refreshMenuEloDisplay() {
  const elo = getPlayerElo(), mods = getActiveModifiers(), mult = getEloMultiplier(mods);
  document.getElementById("menu-player-elo").textContent = elo;
  document.getElementById("menu-elo-mult").textContent = mods.trainer ? "Trainer: 0x Elo" : `${mult}x Elo`;
  ["training", "casual", "competitive", "puzzled"].forEach(k => {
    const el = document.getElementById(`elo-gain-${k}`);
    if (el) {
      if (k === "puzzled") {
        el.textContent = mods.trainer ? "0 Elo" : `+${Math.round(10 * mult)} / +1 / -5 Elo`;
      } else {
        const g = calculateModeEloGain(k, elo, mods);
        el.textContent = g === 0 ? "0 Elo" : `+${g} Elo`;
      }
    }
  });
  renderCustomBotsRoster();
}

function renderCustomBotsRoster() {
  const container = document.getElementById("custom-bots-list");
  if (!container) return;
  container.innerHTML = "";
  const elo = getPlayerElo(), mods = getActiveModifiers();
  Object.values(CUSTOM_BOTS).forEach(bot => {
    const g = calculateCustomBotEloGain(bot, elo, mods);
    const card = document.createElement("div");
    card.className = "mode-card";
    card.style.minWidth = "210px"; card.style.flexShrink = "0";
    card.onclick = () => startCustomBotMatch(bot.id);
    card.innerHTML = `
      <div>
        <span class="mode-badge badge-comp">Custom Bot • ${bot.elo} Elo</span>
        <h3>${bot.name}</h3>
        <p style="font-size:0.7rem; color:var(--text-muted); font-style:italic; margin-bottom:4px;">"${bot.quote}"</p>
        <ul class="mode-details">
          <li>• <strong>Rounds:</strong> ${bot.rounds} Rounds</li>
          <li>• <strong>Reward:</strong> <span style="color:var(--accent-gold); font-weight:700;">${g === 0 ? "0 Elo" : "+" + g + " Elo"}</span></li>
        </ul>
      </div>
      <div class="btn">Challenge ${bot.name}</div>
    `;
    container.appendChild(card);
  });
}

function botSay(event, vars = {}, chance = 1.0) {
  if (Math.random() > chance) return;
  const bot = state.customBotConfig;
  const lines = bot?.dialogues?.[event];
  if (!lines || lines.length === 0) return;
  let text = lines[Math.floor(Math.random() * lines.length)];
  for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, v);
  addLog(`💬 ${bot.name}: "${text}"`, "log-sys");
}

function startCustomBotMatch(botId) {
  const bot = CUSTOM_BOTS[botId]; if (!bot) return;
  startGame("competitive");
  state.botProfile = bot.id; state.botElo = bot.elo; state.maxRounds = bot.rounds; state.customBotConfig = bot;
  updateHUD();
  addLog(`⚔️ Challenging ${bot.name} (${bot.elo} Elo): "${bot.quote}"`, "log-sys");
}

function clearTimers() {
  if (state.rapidTimerId) { clearInterval(state.rapidTimerId); state.rapidTimerId = null; }
  if (state.botTimeoutId) { clearTimeout(state.botTimeoutId); state.botTimeoutId = null; }
}

function startGame(modeKey) {
  clearTimers();
  const cfg = MODES[modeKey], mods = getActiveModifiers();
  const elo = cfg.minElo === cfg.maxElo ? cfg.minElo : Math.floor(Math.random() * (cfg.maxElo - cfg.minElo + 1)) + cfg.minElo;
  state = {
    modeKey, isLocal: cfg.isLocal, isPuzzled: cfg.isPuzzled, botProfile: null, customBotConfig: null,
    botElo: elo, maxRounds: cfg.rounds, currentRound: 1, playerScore: 0, botScore: 0, playerPoints: 15, botPoints: 15,
    maxDeployPieces: cfg.isPuzzled ? 8 : DEFAULT_REQUIRED_PIECES,
    minDeployPieces: cfg.isPuzzled ? 1 : DEFAULT_REQUIRED_PIECES,
    puzzlePings: [], matchStarted: false,
    mods, phase: "buy", buySide: "player", turn: "player", turnCount: 1,
    walls: [], tileColors: [], pieces: [], playerRosterHistory: [], botRosterHistory: [],
    roundStats: { player: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 }, bot: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 } },
    selectedShopType: "pawn", selectedPieceId: null, spectatedPieceId: null, validMoves: [],
    lastMove: null, deathMarker: null, zoomLevel: (cfg.isLocal || cfg.isPuzzled) ? 1.0 : 1.35, arrows: [], highlights: [],
    rightDragStart: null, rightDragCurrent: null, undoStack: [], rapidSeconds: 60, rapidTimerId: null, botTimeoutId: null
  };
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("editor-screen").style.display = "none";
  document.getElementById("game-screen").style.display = "flex";
  document.getElementById("hud-bar").style.display = "flex";
  document.getElementById("btn-zoom").textContent = state.zoomLevel > 1 ? "🔍 Zoom: Tactical (1.35x)" : "🗺️ Zoom: Full Map (1.0x)";
  setupRound();
}

function exitToMenuClean() {
  clearTimers();
  document.getElementById("menu-screen").style.display = "block";
  document.getElementById("editor-screen").style.display = "none";
  document.getElementById("game-screen").style.display = "none";
  document.getElementById("hud-bar").style.display = "none";
  document.getElementById("modal-overlay").style.display = "none";
  refreshMenuEloDisplay();
}

function returnToMenu() {
  // Quitting after the match has started counts as a match forfeit and applies Elo loss (unless in Puzzled between puzzles)
  const inActivePlay = state.phase === "play";
  const midMultiRoundMatch = state.matchStarted && !state.isPuzzled && state.phase !== "over";

  if (!state.isLocal && !state.mods.trainer && (inActivePlay || midMultiRoundMatch)) {
    clearTimers();
    state.phase = "over";
    const cur = getPlayerElo();
    let loss = 0;

    if (state.isPuzzled) {
      loss = Math.min(cur - 100, 5);
    } else {
      loss = calculateMatchEloLoss(cur, state.botElo, state.modeKey, state.customBotConfig, state.mods);
    }

    const updated = loss > 0 ? savePlayerElo(cur - loss) : cur;
    const mRewards = document.getElementById("modal-rewards-list");
    mRewards.innerHTML = "";
    mRewards.style.display = "none";

    document.getElementById("modal-title").textContent = "MATCH ABANDONED (FORFEIT)";
    document.getElementById("modal-desc").textContent = loss > 0
      ? `You quit after the match started! 📉 -${loss} Elo (New Rating: ${updated} Elo)`
      : `You quit after the match started (Rating protected at ${cur} Elo).`;
    const mBtn = document.getElementById("modal-btn");
    mBtn.textContent = "Return to Mode Select";
    mBtn.onclick = exitToMenuClean;
    document.getElementById("modal-overlay").style.display = "flex";
    return;
  }

  exitToMenuClean();
}

/* MAP EDITOR */
function openMapEditor() {
  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("editor-screen").style.display = isMobileLayout() ? "flex" : "grid";
  switchMobileEditorTab("board");
  setEditorStatus("");
  renderEditorGrid();
}
function closeMapEditor() {
  document.getElementById("editor-screen").style.display = "none";
  document.getElementById("menu-screen").style.display = "block";
}
function setEditorStatus(msg, isError = false) {
  const el = document.getElementById("editor-status-msg");
  if (el) { el.style.color = isError ? "var(--accent-red)" : "var(--accent-green)"; el.textContent = msg; }
}
function setEditorTool(tool) {
  customMap.tool = tool;
  document.querySelectorAll(".tool-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(`tool-${tool}`)?.classList.add("active");
}
function updateBoardTheme() {
  document.documentElement.style.setProperty("--tile-light", document.getElementById("theme-light-color").value);
  document.documentElement.style.setProperty("--tile-dark", document.getElementById("theme-dark-color").value);
  document.documentElement.style.setProperty("--tile-wall", document.getElementById("theme-wall-color").value);
}
function resetBoardTheme() {
  document.getElementById("theme-light-color").value = "#364152";
  document.getElementById("theme-dark-color").value = "#262f3d";
  document.getElementById("theme-wall-color").value = "#0b0d11";
  updateBoardTheme(); setEditorStatus("Colors reset.");
}
function applyEditorTool(r, c) {
  if (customMap.tool === "build") customMap.walls[r][c] = true;
  else if (customMap.tool === "destroy") { customMap.walls[r][c] = false; customMap.tileColors[r][c] = null; }
  else if (customMap.tool === "paint") customMap.tileColors[r][c] = document.getElementById("brush-tile-color").value;
  renderEditorGrid();
}
function editorClearAll() {
  customMap.walls = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false));
  customMap.tileColors = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  renderEditorGrid(); setEditorStatus("Map cleared.");
}
function editorRandomize() {
  customMap.walls = buildRandomWallsMatrix();
  customMap.tileColors = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  renderEditorGrid(); setEditorStatus("Random map generated.");
}
function buildMapPayloadObject() {
  return {
    format: "CSHessMap", version: 1, size: BOARD_SIZE,
    theme: { light: document.getElementById("theme-light-color").value, dark: document.getElementById("theme-dark-color").value, wall: document.getElementById("theme-wall-color").value },
    walls: customMap.walls, tileColors: customMap.tileColors
  };
}
function applyImportedMapObject(data) {
  if (!data || !Array.isArray(data.walls) || data.walls.length !== BOARD_SIZE) throw new Error("Invalid map");
  customMap.walls = data.walls.map(row => Array.from({ length: BOARD_SIZE }, (_, c) => Boolean(row && row[c])));
  customMap.tileColors = (data.tileColors || []).map(row => Array.from({ length: BOARD_SIZE }, (_, c) => (row && typeof row[c] === "string" ? row[c] : null)));
  if (customMap.tileColors.length !== BOARD_SIZE) customMap.tileColors = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  if (data.theme) {
    if (data.theme.light) document.getElementById("theme-light-color").value = data.theme.light;
    if (data.theme.dark) document.getElementById("theme-dark-color").value = data.theme.dark;
    if (data.theme.wall) document.getElementById("theme-wall-color").value = data.theme.wall;
    updateBoardTheme();
  }
  renderEditorGrid();
}
function exportMapJsonFile() {
  const jsonStr = JSON.stringify(buildMapPayloadObject(), null, 2);
  document.getElementById("map-json-box").value = jsonStr;
  try {
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "cshess-custom-map.json";
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    setEditorStatus("Exported .json file!");
  } catch (e) { setEditorStatus("JSON copied to box."); }
}
function triggerImportJsonFile() { const i = document.getElementById("json-file-input"); i.value = ""; i.click(); }
function handleImportJsonFile(ev) {
  const file = ev.target.files?.[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try { const p = JSON.parse(String(e.target.result || "")); applyImportedMapObject(p); document.getElementById("map-json-box").value = JSON.stringify(p); setEditorStatus("Imported JSON!"); }
    catch (err) { setEditorStatus("Invalid JSON file.", true); }
  };
  reader.readAsText(file);
}
function copyMapJsonCode() {
  const box = document.getElementById("map-json-box");
  box.value = JSON.stringify(buildMapPayloadObject()); box.select(); box.setSelectionRange(0, box.value.length);
  try { document.execCommand("copy"); setEditorStatus("Copied JSON!"); } catch (e) { setEditorStatus("Copy box manually."); }
}
function loadMapFromJsonBox() {
  const raw = document.getElementById("map-json-box").value.trim();
  if (!raw) return setEditorStatus("Paste JSON first.", true);
  try { applyImportedMapObject(JSON.parse(raw)); setEditorStatus("Loaded JSON!"); } catch (e) { setEditorStatus("Invalid JSON.", true); }
}
function saveCustomMap() {
  for (let c = 3; c <= 8; c++) { customMap.walls[0][c] = false; customMap.walls[BOARD_SIZE - 1][c] = false; }
  customMap.enabled = true;
  document.getElementById("map-source-status").innerHTML = `Active Arena: <strong style="color:var(--accent-green);">Custom Map Loaded</strong>`;
  document.getElementById("btn-clear-custom-map").style.display = "inline-block";
  closeMapEditor();
}
function disableCustomMap() {
  customMap.enabled = false;
  document.getElementById("map-source-status").textContent = "Active Arena: Randomized Tactical Maps";
  document.getElementById("btn-clear-custom-map").style.display = "none";
}
function renderEditorGrid() {
  const grid = document.getElementById("editor-grid"); if (!grid) return;
  grid.innerHTML = "";
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = document.createElement("div");
      cell.className = `cell ${(r + c) % 2 === 0 ? "light" : "dark"}`;
      cell.dataset.r = r; cell.dataset.c = c;
      if (customMap.walls[r][c]) {
        cell.classList.add("wall");
        if (customMap.tileColors[r][c]) cell.style.backgroundColor = customMap.tileColors[r][c];
      } else {
        if (customMap.tileColors[r][c]) cell.style.backgroundColor = customMap.tileColors[r][c];
        if (r >= BOARD_SIZE - 2) cell.classList.add("spawn-zone");
        if (r <= 1) cell.classList.add("bot-spawn-zone");
      }
      cell.onmousedown = () => { customMap.isPainting = true; applyEditorTool(r, c); };
      cell.onmouseenter = () => { if (customMap.isPainting) applyEditorTool(r, c); };
      cell.ontouchstart = e => { e.preventDefault(); applyEditorTool(r, c); };
      grid.appendChild(cell);
    }
  }
}
window.addEventListener("mouseup", () => { customMap.isPainting = false; });

/* GAME LOOP */
function buildRandomWallsMatrix() {
  const walls = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false));
  const n = 7 + Math.floor(Math.random() * 5);
  for (let i = 0; i < n; i++) {
    const r = 2 + Math.floor(Math.random() * 4), c = 1 + Math.floor(Math.random() * (BOARD_SIZE - 2)), s = Math.floor(Math.random() * 3);
    const coords = s === 0 ? [[r, c], [r, Math.min(BOARD_SIZE - 2, c + 1)]] : s === 1 ? [[r, c], [Math.min(5, r + 1), c]] : [[r, c], [r, Math.min(BOARD_SIZE - 2, c + 1)], [Math.min(5, r + 1), c]];
    for (const [wr, wc] of coords) { walls[wr][wc] = true; walls[BOARD_SIZE - 1 - wr][BOARD_SIZE - 1 - wc] = true; }
  }
  for (let r = 2; r <= 9; r++) { walls[r][0] = false; walls[r][BOARD_SIZE - 1] = false; }
  return walls;
}

function generateMap() {
  if (customMap.enabled) {
    state.walls = customMap.walls.map(r => [...r]);
    state.tileColors = customMap.tileColors.map(r => [...r]);
  } else {
    state.walls = buildRandomWallsMatrix();
    state.tileColors = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  }
}

/* PUZZLED SETUP: Random 3-20 pts, up to 8 pieces each, ruthlessly defended bot setup + 2 mystery red pings */
function setupPuzzledScenario() {
  const roundBudget = 3 + Math.floor(Math.random() * 18); // Random 3..20 pts for both sides
  state.playerPoints = roundBudget;
  state.botPoints = roundBudget;
  state.puzzlePings = [];

  let bBudget = roundBudget;
  const botRoster = [];
  const priorityOrder = ["queen", "bishop", "rook", "king", "knight", "pawn"];
  while (botRoster.length < 8) {
    const aff = priorityOrder.filter(t => PIECE_DEFS[t].cost <= bBudget);
    if (aff.length === 0) break;
    let pick = aff[0];
    if (botRoster.length >= 2 && bBudget >= 3 && Math.random() < 0.45) pick = "rook";
    else if (botRoster.length >= 3 && bBudget >= 1 && Math.random() < 0.4) pick = "knight";
    else if (botRoster.length >= 4 && Math.random() < 0.5) pick = "pawn";
    botRoster.push(pick);
    bBudget -= PIECE_DEFS[pick].cost;
  }
  state.botPoints = bBudget;

  const anchorCandidates = [];
  for (let r = 2; r <= 6; r++) {
    for (let c = 1; c <= 10; c++) {
      if (!state.walls[r][c]) anchorCandidates.push([r, c]);
    }
  }
  anchorCandidates.sort(() => Math.random() - 0.5);

  const placedBot = [];
  const placeBot = (type, r, c) => {
    if (!inBounds(r, c) || state.walls[r][c] || getPieceAt(r, c)) return false;
    const bp = { id: "b_" + Math.random().toString(36).slice(2, 8), owner: "bot", type, r, c, reachedEnd: false };
    state.pieces.push(bp);
    placedBot.push(bp);
    return true;
  };

  if (botRoster.length > 0 && anchorCandidates.length > 0) {
    const [ar, ac] = anchorCandidates[0];
    placeBot(botRoster[0], ar, ac);
  }

  for (let i = 1; i < botRoster.length; i++) {
    const t = botRoster[i];
    let placed = false;
    const anchor = placedBot[0];
    if (anchor) {
      const guardOffsets = [
        [-1, -1], [-1, 1], [1, -1], [1, 1],
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [2, -1], [2, 1], [1, -2], [1, 2]
      ].sort(() => Math.random() - 0.5);
      for (const [dr, dc] of guardOffsets) {
        const gr = anchor.r + dr, gc = anchor.c + dc;
        if (placeBot(t, gr, gc)) { placed = true; break; }
      }
    }
    if (!placed) {
      for (let r = 0; r <= 7 && !placed; r++) {
        for (let c = 0; c < BOARD_SIZE && !placed; c++) {
          if (placeBot(t, r, c)) placed = true;
        }
      }
    }
  }

  const shuffledBot = [...placedBot].sort(() => Math.random() - 0.5);
  state.puzzlePings = shuffledBot.slice(0, Math.min(2, shuffledBot.length)).map(p => ({ r: p.r, c: p.c }));
}

function setupRound() {
  clearTimers(); generateMap();
  state.phase = "buy"; state.buySide = "player"; state.turn = "player"; state.turnCount = 1;
  state.pieces = []; state.playerRosterHistory = []; state.botRosterHistory = []; state.puzzlePings = [];
  state.roundStats = { player: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 }, bot: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 } };
  state.selectedPieceId = null; state.spectatedPieceId = null; state.validMoves = []; state.lastMove = null; state.deathMarker = null;
  state.arrows = []; state.highlights = []; state.undoStack = []; state.rapidSeconds = 60; state.selectedShopType = "pawn";

  if (state.isPuzzled) {
    setupPuzzledScenario();
  }

  document.getElementById("buy-panel").style.display = "flex";
  document.getElementById("combat-panel").style.display = "none";
  document.getElementById("combat-log").innerHTML = "";
  document.getElementById("trainer-feedback-banner").style.display = "none";
  document.getElementById("btn-trainer-undo").style.display = state.mods.trainer ? "block" : "none";
  document.getElementById("tab-btn-menu").textContent = "🛒 Buy Menu";
  document.getElementById("move-counter").textContent = formatTurnCounter(1, state.mods);
  switchMobileGameTab("menu");

  const clockEl = document.getElementById("hud-clock");
  if (state.mods.rapid) { clockEl.style.display = "inline-block"; updateClockDisplay(); } else clockEl.style.display = "none";

  if (state.isLocal) {
    document.getElementById("phase-text").textContent = "P1 BUY PHASE: Deploy 5 pieces";
    document.getElementById("buy-panel-heading").textContent = "🛒 P1 Buy Menu (Deploy 5)";
    addLog(`Round ${state.currentRound} • Local 1v1.`, "log-sys");
  } else if (state.isPuzzled) {
    document.getElementById("phase-text").textContent = `PUZZLED #${state.currentRound}: Place up to 8 pieces ANYWHERE!`;
    document.getElementById("buy-panel-heading").textContent = `🧩 Counter-Defense (1–8 Pieces)`;
    addLog(`🧩 PUZZLE #${state.currentRound}: ${state.playerPoints} PTS! Win +10 | Tie +1 | Loss -5 Elo.`, "log-sys");
  } else {
    const lbl = state.customBotConfig ? `${state.customBotConfig.name} (${state.botElo} Elo)` : `Bot: ${state.botElo} Elo`;
    document.getElementById("phase-text").textContent = "BUY PHASE: Deploy all 5 pieces";
    document.getElementById("buy-panel-heading").textContent = "🛒 Buy Menu (Must Deploy 5)";
    addLog(`Round ${state.currentRound} • ${lbl}.`, "log-sys");
  }
  updateHUD(); renderShop(); renderBoard(); renderArrows();
  if (state.isPuzzled) focusCameraOn(5.5, 5.5);
  else focusCameraOn(BOARD_SIZE - 2, BOARD_SIZE / 2);
}

function getActiveBuyPoints() { return state.buySide === "player" ? state.playerPoints : state.botPoints; }
function setActiveBuyPoints(v) { if (state.buySide === "player") state.playerPoints = v; else state.botPoints = v; }

function updateBuyTierSign() {
  const sign = document.getElementById("buy-tier-sign"); if (!sign) return;
  const spent = state.pieces.filter(p => p.owner === state.buySide).reduce((s, p) => s + PIECE_DEFS[p.type].cost, 0);
  sign.className = "buy-tier-sign";
  if (spent === 0) { sign.classList.add("tier-full-eco"); sign.textContent = `FULL ECO: 0 pts Spent`; }
  else if (spent <= 3) { sign.classList.add("tier-eco"); sign.textContent = `ECO: ${spent} pts Spent`; }
  else if (spent <= 9) { sign.classList.add("tier-force"); sign.textContent = `FORCE BUY: ${spent} pts Spent`; }
  else { sign.classList.add("tier-full-buy"); sign.textContent = `FULL BUY: ${spent} pts Spent`; }
}

function renderShop() {
  const shopGrid = document.getElementById("shop-grid"); shopGrid.innerHTML = "";
  const sidePieces = state.pieces.filter(p => p.owner === state.buySide);
  const maxAllowed = state.maxDeployPieces;
  const minRequired = state.minDeployPieces;
  const atMax = sidePieces.length >= maxAllowed, budget = getActiveBuyPoints();

  Object.entries(PIECE_DEFS).forEach(([type, def]) => {
    const disabled = atMax || budget < def.cost;
    const item = document.createElement("div");
    item.className = `shop-item ${state.selectedShopType === type && !disabled ? "active-buy" : ""} ${disabled ? "disabled" : ""}`;
    item.onclick = () => {
      if (!disabled) { state.selectedShopType = type; renderShop(); if (isMobileLayout()) switchMobileGameTab("board"); }
    };
    item.innerHTML = `
      <div class="shop-info"><div class="shop-icon">${def.symbol}</div>
      <div><div class="shop-name">${def.name}</div><div class="shop-desc">${state.isLocal ? def.noPerkDesc : def.desc}</div></div></div>
      <div class="shop-cost">${def.cost === 0 ? "FREE (0)" : def.cost + " PTS"}</div>
    `;
    shopGrid.appendChild(item);
  });
  updateBuyTierSign();

  const rosterBar = document.getElementById("roster-bar"); rosterBar.innerHTML = "";
  sidePieces.forEach(p => {
    const def = PIECE_DEFS[p.type], chip = document.createElement("div");
    chip.className = "roster-chip";
    chip.innerHTML = `<span>${def.symbol} ${def.name}</span> <button onclick="refundPiece('${p.id}')">×</button>`;
    rosterBar.appendChild(chip);
  });

  document.getElementById("roster-count").textContent = `${sidePieces.length} / ${maxAllowed}`;
  const readyBtn = document.getElementById("btn-ready");
  if (sidePieces.length < minRequired) {
    readyBtn.disabled = true;
    readyBtn.textContent = `Deploy ${minRequired - sidePieces.length} More`;
  } else {
    readyBtn.disabled = false;
    readyBtn.textContent = (state.isLocal && state.buySide === "player")
      ? "Lock In P1 → P2 Buy"
      : `Lock In & Start (${sidePieces.length}/${maxAllowed})`;
  }
}

function deployBuyPiece(r, c) {
  if (state.phase !== "buy") return;
  if (!state.isPuzzled) {
    if (state.buySide === "player" && r < BOARD_SIZE - 2) return addLog("Deploy P1 pieces in bottom blue rows!", "log-sys");
    if (state.buySide === "bot" && r > 1) return addLog("Deploy P2 pieces in top orange rows!", "log-sys");
  }
  if (state.walls[r][c] || getPieceAt(r, c)) return;
  if (state.pieces.filter(p => p.owner === state.buySide).length >= state.maxDeployPieces) return;
  const def = PIECE_DEFS[state.selectedShopType], budget = getActiveBuyPoints();
  if (!def || budget < def.cost) return;

  setActiveBuyPoints(budget - def.cost);
  const np = { id: (state.buySide === "player" ? "p_" : "b_") + Math.random().toString(36).slice(2, 8), owner: state.buySide, type: state.selectedShopType, r, c, reachedEnd: false };
  state.pieces.push(np); state.spectatedPieceId = np.id;
  if (getActiveBuyPoints() < PIECE_DEFS[state.selectedShopType].cost) state.selectedShopType = "pawn";
  updateHUD(); renderShop(); renderBoard();
  if (isMobileLayout() && state.pieces.filter(p => p.owner === state.buySide).length >= state.maxDeployPieces) switchMobileGameTab("menu");
}

function refundPiece(id) {
  if (state.phase !== "buy") return;
  const idx = state.pieces.findIndex(p => p.id === id && p.owner === state.buySide);
  if (idx !== -1) { setActiveBuyPoints(getActiveBuyPoints() + PIECE_DEFS[state.pieces[idx].type].cost); state.pieces.splice(idx, 1); updateHUD(); renderShop(); renderBoard(); }
}
function clearPurchases() {
  if (state.phase !== "buy") return;
  const sp = state.pieces.filter(p => p.owner === state.buySide);
  setActiveBuyPoints(getActiveBuyPoints() + sp.reduce((s, p) => s + PIECE_DEFS[p.type].cost, 0));
  state.pieces = state.pieces.filter(p => p.owner !== state.buySide); updateHUD(); renderShop(); renderBoard();
}

function confirmBuyPhase() {
  if (state.pieces.filter(p => p.owner === state.buySide).length < state.minDeployPieces) return;
  if (state.isLocal && state.buySide === "player") {
    state.buySide = "bot"; state.selectedShopType = "pawn";
    document.getElementById("phase-text").textContent = "P2 BUY PHASE: Deploy 5 pieces";
    document.getElementById("buy-panel-heading").textContent = "🛒 P2 Buy Menu (Deploy 5)";
    addLog("Player 1 locked in! Player 2 buy phase.", "log-sys");
    updateHUD(); renderShop(); renderBoard(); focusCameraOn(1, BOARD_SIZE / 2); switchMobileGameTab("menu");
    return;
  }

  if (!state.isLocal && !state.isPuzzled) { botBuyPhase(); botSay("start"); }

  const p1 = state.pieces.filter(p => p.owner === "player"), p2 = state.pieces.filter(p => p.owner === "bot");
  state.playerRosterHistory = p1.map(p => ({ id: p.id, type: p.type, alive: true, deathR: null, deathC: null }));
  state.botRosterHistory = p2.map(p => ({ id: p.id, type: p.type, alive: true, deathR: null, deathC: null }));
  state.spectatedPieceId = p1[0].id; clearAnnotations();

  state.phase = "play"; state.turn = "player"; state.matchStarted = true;
  document.getElementById("buy-panel").style.display = "none";
  document.getElementById("combat-panel").style.display = "flex";
  document.getElementById("phase-text").textContent = state.isPuzzled
    ? "PUZZLED LIVE: Crack their defense in 20 moves!"
    : state.mods.rapid ? "RAPID LIVE: 1:00 (+5s/move)" : "LIVE ROUND: Eliminate Enemy Squad";
  document.getElementById("turn-indicator").textContent = state.isLocal ? "P1 TURN (BLUE)" : "YOUR TURN";
  document.getElementById("turn-indicator").style.color = "var(--accent-green)";
  document.getElementById("tab-btn-menu").textContent = "🎯 Squad & Status";
  document.getElementById("move-counter").textContent = formatTurnCounter(state.turnCount, state.mods);
  switchMobileGameTab("board");

  if (state.mods.rapid) startRapidClock();
  addLog(state.isPuzzled ? "🧩 PUZZLED LIVE! Break the enemy trap within 20 moves!" : state.mods.rapid ? "⚡ RAPID LIVE! 60-move limit (+5s/move on your clock)." : "Round LIVE!", "log-sys");
  updateHUD(); updateVisionBanner(); renderSquadQuickBar(); renderBoard(); updateCameraToSpectated();
}

function botBuyPhase() {
  let budget = state.botPoints;
  const bought = [], types = ["queen", "bishop", "rook", "king", "knight", "pawn"];
  if (state.botProfile === "ptyr" && budget >= 4 && budget <= 17) {
    bought.push("rook", "rook", budget >= 7 ? "bishop" : "king", "pawn", "pawn");
    budget -= bought.reduce((s, t) => s + PIECE_DEFS[t].cost, 0);
  } else {
    while (bought.length < state.maxDeployPieces) {
      const aff = types.filter(t => PIECE_DEFS[t].cost <= budget);
      let pick = aff[Math.floor(Math.random() * aff.length)];
      if ((state.botElo >= 200 || state.botProfile === "mitten") && budget >= 7 && Math.random() < 0.65) pick = budget >= 18 ? "queen" : "bishop";
      else if (budget >= 3 && Math.random() < 0.55) pick = "rook";
      bought.push(pick); budget -= PIECE_DEFS[pick].cost;
    }
  }
  state.botPoints = Math.max(0, budget);
  const slots = [];
  for (let r = 1; r >= 0; r--) for (let c = 0; c < BOARD_SIZE; c++) if (!state.walls[r][c]) slots.push([r, c]);
  slots.sort(() => Math.random() - 0.5);
  bought.forEach((type, i) => { if (i < slots.length) state.pieces.push({ id: "b_" + Math.random().toString(36).slice(2, 8), owner: "bot", type, r: slots[i][0], c: slots[i][1], reachedEnd: false }); });
}

function updateClockDisplay() {
  const el = document.getElementById("hud-clock"); if (!el) return;
  const s = Math.max(0, state.rapidSeconds);
  const paused = state.phase === "play" && state.turn !== "player" && !state.isLocal;
  el.textContent = `${paused ? "⏸️" : "⏱️"} ${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  el.style.color = paused ? "var(--text-muted)" : (s <= 12 ? "var(--accent-red)" : "var(--accent-green)");
}

function startRapidClock() {
  clearTimers();
  updateClockDisplay();
  state.rapidTimerId = setInterval(() => {
    if (state.phase !== "play") return;
    if (!state.isLocal && state.turn !== "player") return;
    state.rapidSeconds--;
    updateClockDisplay();
    if (state.rapidSeconds <= 0) {
      addLog("⏱️ TIME EXPIRED!", "log-kill");
      endRound("loss");
    }
  }, 1000);
}

function saveTrainerSnapshot() {
  if (!state.mods.trainer) return;
  state.undoStack.push(JSON.stringify({ pieces: state.pieces, playerRosterHistory: state.playerRosterHistory, botRosterHistory: state.botRosterHistory, roundStats: state.roundStats, turnCount: state.turnCount, spectatedPieceId: state.spectatedPieceId, lastMove: state.lastMove }));
}
function undoTrainerMove() {
  if (!state.mods.trainer || state.phase !== "play" || state.undoStack.length === 0) return;
  if (state.botTimeoutId) { clearTimeout(state.botTimeoutId); state.botTimeoutId = null; }
  const snap = JSON.parse(state.undoStack.pop());
  Object.assign(state, snap, { selectedPieceId: null, validMoves: [], turn: "player" });
  document.getElementById("turn-indicator").textContent = "YOUR TURN";
  document.getElementById("turn-indicator").style.color = "var(--accent-green)";
  document.getElementById("move-counter").textContent = formatTurnCounter(state.turnCount, state.mods);
  if (state.mods.rapid) updateClockDisplay();
  addLog("↩️ Trainer: Move undone.", "log-sys");
  updateVisionBanner(); renderSquadQuickBar(); renderBoard(); updateCameraToSpectated();
}
function evaluateTrainerMove(piece, target, destR, destC) {
  if (!state.mods.trainer) return;
  const fb = document.getElementById("trainer-feedback-banner"); fb.style.display = "block";
  const threatened = isSquareDefendedBySide(destR, destC, "bot");
  if (target && (!threatened || PIECE_DEFS[target.type].cost >= PIECE_DEFS[piece.type].cost)) {
    fb.style.color = "var(--accent-green)"; fb.textContent = `👍 GOOD MOVE! Clean capture on ${PIECE_DEFS[target.type].name}!`;
  } else if (threatened && PIECE_DEFS[piece.type].cost >= 2) {
    fb.style.color = "var(--accent-red)"; fb.textContent = `👎 BLUNDER! Your ${PIECE_DEFS[piece.type].name} is exposed!`;
  } else {
    fb.style.color = "var(--accent-green)"; fb.textContent = `👍 GOOD MOVE! Safe positioning.`;
  }
}
document.getElementById("viewport").addEventListener("mousedown", e => { if (e.button === 1 && state.mods.trainer && state.phase === "play") { e.preventDefault(); undoTrainerMove(); } });

function computeVisibility(owner) {
  const vis = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false));
  if (state.isLocal) { for (let r = 0; r < BOARD_SIZE; r++) for (let c = 0; c < BOARD_SIZE; c++) vis[r][c] = true; return vis; }
  const my = state.pieces.filter(p => p.owner === owner);
  if (my.some(p => p.type === "queen")) { for (let r = 0; r < BOARD_SIZE; r++) for (let c = 0; c < BOARD_SIZE; c++) vis[r][c] = true; return vis; }
  const opp = owner === "player" ? "bot" : "player";
  const red = Math.min(2, state.pieces.filter(p => p.owner === opp && p.type === "bishop").length);
  for (const p of my) {
    vis[p.r][p.c] = true;
    const rng = Math.max(1, PIECE_DEFS[p.type].vision - red);
    for (let dr = -rng; dr <= rng; dr++) for (let dc = -rng; dc <= rng; dc++) {
      const tr = p.r + dr, tc = p.c + dc;
      if (inBounds(tr, tc) && Math.hypot(dr, dc) <= rng + 0.4 && hasLineOfSight(p.r, p.c, tr, tc)) vis[tr][tc] = true;
    }
  }
  return vis;
}
function hasLineOfSight(r0, c0, r1, c1) {
  let dr = Math.abs(r1 - r0), dc = Math.abs(c1 - c0), sr = r0 < r1 ? 1 : -1, sc = c0 < c1 ? 1 : -1, err = dc - dr, cr = r0, cc = c0;
  while (true) {
    if (cr === r1 && cc === c1) return true;
    if (!(cr === r0 && cc === c0) && state.walls[cr][cc]) return false;
    let e2 = 2 * err;
    if (e2 > -dr) { err -= dr; cc += sc; }
    if (e2 < dc) { err += dc; cr += sr; }
  }
}
function updateVisionBanner() {
  const b = document.getElementById("vision-status-banner"); if (!b) return;
  if (state.isLocal) { b.style.display = "block"; b.style.color = "#d2a8ff"; b.textContent = "👥 LOCAL 1v1: Full Map • No Perks"; return; }
  if (state.pieces.some(p => p.owner === "player" && p.type === "queen")) { b.style.display = "block"; b.style.color = "#3fb950"; b.textContent = "👑 QUEEN X-RAY ACTIVE"; }
  else if (state.pieces.some(p => p.owner === "bot" && p.type === "bishop")) { b.style.display = "block"; b.style.color = "#d2a8ff"; b.textContent = "♝ ENEMY BISHOP JAMMING VISION"; }
  else b.style.display = "none";
}

function getValidMoves(piece) {
  const moves = [], { r, c, type, owner } = piece;
  const slide = dirs => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc) && !state.walls[nr][nc]) {
        const occ = getPieceAt(nr, nc);
        if (!occ) moves.push({ r: nr, c: nc, isCapture: false });
        else { if (occ.owner !== owner) moves.push({ r: nr, c: nc, isCapture: true }); break; }
        nr += dr; nc += dc;
      }
    }
  };
  if (type === "pawn") {
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) { const nr = r + dr, nc = c + dc; if (inBounds(nr, nc) && !state.walls[nr][nc] && !getPieceAt(nr, nc)) moves.push({ r: nr, c: nc, isCapture: false }); }
    for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) { const nr = r + dr, nc = c + dc; if (inBounds(nr, nc) && !state.walls[nr][nc]) { const occ = getPieceAt(nr, nc); if (occ && occ.owner !== owner) moves.push({ r: nr, c: nc, isCapture: true }); } }
  } else if (type === "rook") slide([[-1,0],[1,0],[0,-1],[0,1]]);
  else if (type === "bishop") slide([[-1,-1],[-1,1],[1,-1],[1,1]]);
  else if (type === "queen") slide([[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]);
  else if (type === "knight") {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && !state.walls[nr][nc]) { const occ = getPieceAt(nr, nc); if (!occ || occ.owner !== owner) moves.push({ r: nr, c: nc, isCapture: !!occ }); }
    }
  } else if (type === "king") {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && !state.walls[nr][nc]) { const occ = getPieceAt(nr, nc); if (!occ || occ.owner !== owner) moves.push({ r: nr, c: nc, isCapture: !!occ }); }
    }
  }
  return moves;
}

function selectAndSpectatePiece(id) {
  const own = state.isLocal ? state.turn : "player";
  const p = state.pieces.find(x => x.id === id && x.owner === own); if (!p) return;
  state.selectedPieceId = p.id; state.spectatedPieceId = p.id; state.deathMarker = null;
  state.validMoves = state.phase === "play" ? getValidMoves(p) : [];
  const def = PIECE_DEFS[p.type];
  document.getElementById("selected-piece-info").innerHTML = `<strong>${def.symbol} ${def.name}</strong><br>${state.isLocal ? def.noPerkDesc : def.desc}`;
  renderSquadQuickBar(); renderBoard(); updateCameraToSpectated();
  if (isMobileLayout()) switchMobileGameTab("board");
}

function handleCellClick(r, c) {
  if (state.arrows.length > 0 || state.highlights.length > 0) clearAnnotations();
  if (state.phase === "buy") return deployBuyPiece(r, c);
  if (state.phase !== "play" || (!state.isLocal && state.turn !== "player")) return;

  const move = state.validMoves.find(m => m.r === r && m.c === c);
  if (move && state.selectedPieceId) { const p = state.pieces.find(x => x.id === state.selectedPieceId); if (p) executeMove(p, move); return; }
  const clicked = getPieceAt(r, c), ctrl = state.isLocal ? state.turn : "player";
  if (clicked && clicked.owner === ctrl) selectAndSpectatePiece(clicked.id);
  else { state.selectedPieceId = null; state.validMoves = []; renderBoard(); }
}

function executeMove(piece, move) {
  if (piece.owner === "player") saveTrainerSnapshot();
  const target = getPieceAt(move.r, move.c), fromR = piece.r, fromC = piece.c;

  if (target) {
    state.pieces = state.pieces.filter(p => p.id !== target.id);
    if (piece.type === "rook" && state.turnCount <= 3) state.roundStats[piece.owner].earlyRookKillsCount++;
    const hist = (target.owner === "player" ? state.playerRosterHistory : state.botRosterHistory).find(h => h.id === target.id);
    if (hist) { hist.alive = false; hist.deathR = target.r; hist.deathC = target.c; }
    if (target.owner === "player" || state.isLocal) {
      state.deathMarker = { r: target.r, c: target.c };
      if (state.spectatedPieceId === target.id) { const na = state.pieces.find(p => p.owner === target.owner); state.spectatedPieceId = na ? na.id : null; }
    }
    addLog(`💥 ${piece.owner === "player" ? "Your" : "Enemy"} ${PIECE_DEFS[piece.type].name} captured ${PIECE_DEFS[target.type].name}!`, "log-kill");
    if (!state.isLocal) {
      if (piece.owner === "bot") botSay("kill", { piece: PIECE_DEFS[piece.type].name, target: PIECE_DEFS[target.type].name });
      else if (target.owner === "bot") botSay("death", { piece: PIECE_DEFS[target.type].name, target: PIECE_DEFS[piece.type].name });
    }
  } else if (!state.isLocal && piece.owner === "bot") {
    botSay("idle", {}, 0.35);
  }

  piece.r = move.r; piece.c = move.c;
  if (piece.type === "pawn" && !piece.reachedEnd) {
    if (piece.owner === "player" && move.r === 0) { piece.reachedEnd = true; state.roundStats.player.pawnsReachedEndCount++; }
    else if (piece.owner === "bot" && move.r === BOARD_SIZE - 1) { piece.reachedEnd = true; state.roundStats.bot.pawnsReachedEndCount++; }
  }
  if (piece.owner === "player") {
    evaluateTrainerMove(piece, target, move.r, move.c);
    if (state.mods.rapid) state.rapidSeconds += 5;
  }
  if (piece.owner === "player" || state.isLocal) { state.spectatedPieceId = piece.id; state.deathMarker = null; state.lastMove = { fromR, fromC, toR: move.r, toC: move.c }; }
  else state.lastMove = null;

  state.selectedPieceId = null; state.validMoves = [];
  updateVisionBanner(); renderSquadQuickBar(); renderBoard(); updateCameraToSpectated();
  if (checkRoundEnd()) return;

  if (state.turn === "player") {
    state.turn = "bot";
    if (state.mods.rapid) updateClockDisplay();
    if (state.isLocal) {
      document.getElementById("turn-indicator").textContent = "P2 TURN (ORANGE)";
      document.getElementById("turn-indicator").style.color = "var(--accent-t)";
      renderSquadQuickBar();
    } else {
      document.getElementById("turn-indicator").textContent = "BOT THINKING...";
      document.getElementById("turn-indicator").style.color = "var(--accent-t)";
      const thinkMs = state.mods.rapid
        ? (state.botProfile === "mitten" ? 120 : 1200 + Math.floor(Math.random() * 1600))
        : (state.botProfile === "mitten" ? 250 : 450);
      state.botTimeoutId = setTimeout(() => botTakeTurn(), thinkMs);
    }
  } else {
    state.turn = "player";
    state.turnCount++;
    if (checkRoundEnd()) return;
    if (state.mods.rapid) updateClockDisplay();
    document.getElementById("turn-indicator").textContent = state.isLocal ? "P1 TURN (BLUE)" : "YOUR TURN";
    document.getElementById("turn-indicator").style.color = "var(--accent-green)";
    document.getElementById("move-counter").textContent = formatTurnCounter(state.turnCount, state.mods);
    if (state.isLocal) renderSquadQuickBar();
  }
}

/* RUTHLESS PUZZLED & STANDARD BOT AI */
function evaluatePuzzledMove(piece, move, vis) {
  const origR = piece.r, origC = piece.c;
  const target = getPieceAt(move.r, move.c);
  const canSee = target ? vis[target.r][target.c] : false;

  if (target && canSee) state.pieces = state.pieces.filter(p => p.id !== target.id);
  piece.r = move.r; piece.c = move.c;

  let score = 0;
  if (target && canSee) {
    score += 75 + (PIECE_DEFS[target.type].cost + 3) * 8;
  }

  const exposed = isSquareDefendedBySide(move.r, move.c, "player");
  const guarded = isSquareDefendedBySide(move.r, move.c, "bot");
  if (exposed && !guarded) score -= (PIECE_DEFS[piece.type].cost + 4) * 14;
  else if (exposed && guarded) score -= (PIECE_DEFS[piece.type].cost + 2) * 4;

  for (const ally of state.pieces.filter(p => p.owner === "bot" && p.id !== piece.id)) {
    const allyThreatened = isSquareDefendedBySide(ally.r, ally.c, "player");
    const allyNowGuarded = isSquareDefendedBySide(ally.r, ally.c, "bot");
    if (allyThreatened && allyNowGuarded) {
      score += 38 + (PIECE_DEFS[ally.type].cost + 3) * 6;
    } else if (allyNowGuarded) {
      score += 8;
    }
  }

  piece.r = origR; piece.c = origC;
  const wasThreatened = isSquareDefendedBySide(origR, origC, "player");
  if (wasThreatened && !exposed) score += (PIECE_DEFS[piece.type].cost + 4) * 10;
  if (target && canSee) state.pieces.push(target);

  return score + Math.random() * 1.5;
}

function botTakeTurn() {
  if (state.phase !== "play" || state.turn !== "bot" || state.isLocal) return;
  const bots = state.pieces.filter(p => p.owner === "bot"); if (bots.length === 0) return;
  const vis = state.botProfile === "mitten" ? null : computeVisibility("bot");
  const actions = [];
  for (const p of bots) for (const m of getValidMoves(p)) {
    if (state.isPuzzled) {
      actions.push({ piece: p, move: m, score: evaluatePuzzledMove(p, m, vis) });
      continue;
    }
    const t = getPieceAt(m.r, m.c), see = t ? (!vis || vis[t.r][t.c]) : false;
    let sc = state.botProfile === "mitten" ? 0 : Math.random() * (state.botElo <= 120 ? 6 : 2);
    if (t && see) {
      const tv = PIECE_DEFS[t.type].cost + 4, av = PIECE_DEFS[p.type].cost + 2, def = isSquareDefendedBySide(m.r, m.c, "player");
      sc += !def ? 60 + tv * 4 : tv >= av ? 30 + (tv - av) * 2 : -15;
    }
    if (isSquareDefendedBySide(m.r, m.c, "player") && (!t || !see)) sc -= 28;
    if (isSquareDefendedBySide(p.r, p.c, "player") && !isSquareDefendedBySide(m.r, m.c, "player")) sc += (PIECE_DEFS[p.type].cost + 3) * 4;
    sc += (state.botProfile === "ptyr" ? m.r * 1.6 : 0) + (12 - (Math.abs(5.5 - m.r) + Math.abs(5.5 - m.c))) * 0.45;
    actions.push({ piece: p, move: m, score: sc });
  }
  if (actions.length === 0) { endRound("tie"); return; }
  actions.sort((a, b) => b.score - a.score);
  executeMove(actions[0].piece, actions[0].move);
}

function isSquareDefendedBySide(tr, tc, owner) {
  for (const p of state.pieces.filter(x => x.owner === owner)) {
    if (p.r === tr && p.c === tc) continue;
    if (p.type === "pawn") { if (Math.abs(p.r - tr) === 1 && Math.abs(p.c - tc) === 1) return true; continue; }
    if (getValidMoves(p).some(m => m.r === tr && m.c === tc)) return true;
  }
  return false;
}

/* ARROWS */
function setupRightClickAnnotations() {
  const grid = document.getElementById("board-grid");
  grid.addEventListener("mousedown", e => {
    if (e.button !== 2) return;
    const cell = e.target.closest(".cell"); if (!cell) return;
    state.rightDragStart = { r: +cell.dataset.r, c: +cell.dataset.c }; state.rightDragCurrent = { ...state.rightDragStart }; renderArrows();
  });
  grid.addEventListener("mousemove", e => {
    if (!state.rightDragStart) return;
    const cell = e.target.closest(".cell"); if (!cell) return;
    state.rightDragCurrent = { r: +cell.dataset.r, c: +cell.dataset.c }; renderArrows();
  });
  window.addEventListener("mouseup", e => {
    if (e.button !== 2 || !state.rightDragStart) return;
    const s = state.rightDragStart, end = state.rightDragCurrent || s;
    if (s.r === end.r && s.c === end.c) {
      if (state.arrows.length > 0) state.arrows.pop();
      else { const i = state.highlights.findIndex(h => h.r === s.r && h.c === s.c); if (i !== -1) state.highlights.splice(i, 1); else state.highlights.push({ r: s.r, c: s.c }); renderBoard(); }
    } else {
      const i = state.arrows.findIndex(a => a.fromR === s.r && a.fromC === s.c && a.toR === end.r && a.toC === end.c);
      if (i !== -1) state.arrows.splice(i, 1); else state.arrows.push({ fromR: s.r, fromC: s.c, toR: end.r, toC: end.c });
    }
    state.rightDragStart = null; state.rightDragCurrent = null; renderArrows();
  });
}
function clearAnnotations() { state.arrows = []; state.highlights = []; renderBoard(); renderArrows(); }
function renderArrows() {
  const svg = document.getElementById("arrow-overlay"); if (!svg) return; svg.innerHTML = "";
  const list = [...state.arrows];
  if (state.rightDragStart && state.rightDragCurrent && (state.rightDragStart.r !== state.rightDragCurrent.r || state.rightDragStart.c !== state.rightDragCurrent.c))
    list.push({ fromR: state.rightDragStart.r, fromC: state.rightDragStart.c, toR: state.rightDragCurrent.r, toC: state.rightDragCurrent.c, preview: true });
  for (const a of list) {
    const x1 = a.fromC * 100 + 50, y1 = a.fromR * 100 + 50, x2 = a.toC * 100 + 50, y2 = a.toR * 100 + 50, ang = Math.atan2(y2 - y1, x2 - x1);
    if (Math.hypot(x2 - x1, y2 - y1) < 10) continue;
    const col = a.preview ? "rgba(255,170,0,0.55)" : "rgba(255,170,0,0.82)";
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1); line.setAttribute("y1", y1); line.setAttribute("x2", x2 - Math.cos(ang) * 27); line.setAttribute("y2", y2 - Math.sin(ang) * 27);
    line.setAttribute("stroke", col); line.setAttribute("stroke-width", "18"); line.setAttribute("stroke-linecap", "round"); svg.appendChild(line);
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("points", `${x2},${y2} ${x2 - 36 * Math.cos(ang - Math.PI / 6)},${y2 - 36 * Math.sin(ang - Math.PI / 6)} ${x2 - 36 * Math.cos(ang + Math.PI / 6)},${y2 - 36 * Math.sin(ang + Math.PI / 6)}`);
    poly.setAttribute("fill", col); svg.appendChild(poly);
  }
}

/* REWARDS & ROUND END */
function calculateSideAfterRoundRewards(owner, outcome) {
  const rew = [], alive = state.pieces.filter(p => p.owner === owner), st = state.roundStats[owner];
  if (st.pawnsReachedEndCount > 0) rew.push({ title: "Pawn Got To The Other Side", quote: '"why pawn no promot ):"', stacks: st.pawnsReachedEndCount, pts: 2 * st.pawnsReachedEndCount });
  const q = alive.filter(p => p.type === "queen").length;
  if (q > 0) rew.push({ title: "Queen SURVIVED!", quote: '"Count this as a refund.."', stacks: q, pts: 5 * q });
  const k = alive.filter(p => p.type === "king").length;
  if (k > 0) rew.push({ title: "Not Checkmate", quote: '"Count this as another refund. Your king survived!"', stacks: k, pts: k });
  if (st.earlyRookKillsCount > 0) rew.push({ title: "Early Attacker", quote: '"Into The Fire. Rook kill in first 3 moves."', stacks: st.earlyRookKillsCount, pts: 2 * st.earlyRookKillsCount });
  const ob = state.pieces.filter(p => p.owner === (owner === "player" ? "bot" : "player") && p.type === "bishop").length;
  if (!state.isLocal && (outcome === "win" || outcome === "tie") && ob > 0) rew.push({ title: "Blindness", quote: '"That bishop was a PAIN."', stacks: ob, pts: ob });
  return rew;
}
function checkRoundEnd() {
  const p = state.pieces.filter(x => x.owner === "player").length, b = state.pieces.filter(x => x.owner === "bot").length;
  if (!b && !p) { endRound("tie"); return true; }
  if (!b) { endRound("win"); return true; }
  if (!p) { endRound("loss"); return true; }
  const moveLimit = getRoundMoveLimit(state.mods);
  if (state.turnCount > moveLimit) {
    addLog(`⏱️ ${moveLimit}-move limit reached! Tactical Tie.`, "log-sys");
    endRound("tie");
    return true;
  }
  return false;
}
function offerDraw() { if (state.phase === "play") endRound("tie"); }
function forfeitRound() { if (state.phase === "play") endRound(state.isLocal && state.turn === "bot" ? "win" : "loss"); }

function endRound(result) {
  clearTimers(); state.phase = "over";
  if (!state.isLocal) { if (result === "loss") botSay("roundWin"); else if (result === "win") botSay("roundLoss"); }

  const p1Base = result === "win" ? 10 : result === "loss" ? 3 : 6, p2Base = result === "win" ? 3 : result === "loss" ? 10 : 6;
  const p1Rew = calculateSideAfterRoundRewards("player", result), p2Rew = calculateSideAfterRoundRewards("bot", result === "win" ? "loss" : result === "loss" ? "win" : "tie");
  const p1Bonus = p1Rew.reduce((s, r) => s + r.pts, 0), p2Bonus = p2Rew.reduce((s, r) => s + r.pts, 0);

  if (result === "win") state.playerScore++; else if (result === "loss") state.botScore++;
  state.playerPoints += p1Base + p1Bonus; state.botPoints += p2Base + p2Bonus; updateHUD();

  const winTarget = Math.floor(state.maxRounds / 2) + 1;
  const done = !state.isPuzzled && (state.playerScore >= winTarget || state.botScore >= winTarget || state.currentRound >= state.maxRounds);

  const mRewards = document.getElementById("modal-rewards-list"); mRewards.innerHTML = "";
  if (p1Rew.length > 0) {
    mRewards.style.display = "flex";
    p1Rew.forEach(r => {
      const row = document.createElement("div"); row.className = "reward-row";
      row.innerHTML = `<div><div class="reward-title">🏅 ${r.title}${r.stacks > 1 ? ` (×${r.stacks})` : ""}</div><div class="reward-quote">${r.quote}</div></div><div class="reward-pts">+${r.pts} PTS</div>`;
      mRewards.appendChild(row);
    });
  } else mRewards.style.display = "none";

  const mTitle = document.getElementById("modal-title"), mDesc = document.getElementById("modal-desc"), mBtn = document.getElementById("modal-btn");

  if (state.isPuzzled) {
    const cur = getPlayerElo();
    const mult = getEloMultiplier(state.mods);
    let puzzleEloMsg = "";
    if (state.mods.trainer) {
      puzzleEloMsg = `Trainer Mode: 0 Elo (${cur} Elo)`;
    } else if (result === "win") {
      const g = Math.round(10 * mult);
      const updated = savePlayerElo(cur + g);
      puzzleEloMsg = `🏆 +${g} Elo! (Rating: ${updated} Elo)`;
    } else if (result === "tie") {
      const g = Math.max(1, Math.round(1 * mult));
      const updated = savePlayerElo(cur + g);
      puzzleEloMsg = `🤝 +${g} Elo! (Rating: ${updated} Elo)`;
    } else {
      const l = Math.min(cur - 100, 5);
      const updated = savePlayerElo(cur - l);
      puzzleEloMsg = l > 0 ? `📉 -${l} Elo (Rating: ${updated} Elo)` : `Rating protected (${cur} Elo)`;
    }

    mTitle.textContent = result === "win" ? "PUZZLE SOLVED!" : result === "loss" ? "PUZZLE FAILED" : "PUZZLE TIED";
    mDesc.textContent = `${puzzleEloMsg} • Next puzzle rolls a fresh 3–20 PTS budget & 2 new targets!`;
    mBtn.textContent = `Next Puzzle (#${state.currentRound + 1})`;
    mBtn.onclick = nextRound;
    document.getElementById("modal-overlay").style.display = "flex";
    return;
  }

  if (done) {
    const won = state.playerScore > state.botScore, lost = state.botScore > state.playerScore;
    let eloNote = "";
    if (!state.isLocal) {
      const cur = getPlayerElo();
      if (won) {
        const g = state.customBotConfig ? calculateCustomBotEloGain(state.customBotConfig, cur, state.mods) : calculateModeEloGain(state.modeKey, cur, state.mods);
        eloNote = g > 0 ? ` | 🏆 +${g} Elo (${savePlayerElo(cur + g)} Elo)` : ` | 0 Elo (${cur} Elo)`;
      } else if (lost) {
        const l = calculateMatchEloLoss(cur, state.botElo, state.modeKey, state.customBotConfig, state.mods);
        eloNote = l > 0 ? ` | 📉 -${l} Elo (${savePlayerElo(cur - l)} Elo)` : ` | Rating protected (${cur} Elo)`;
      }
    }
    mTitle.textContent = won ? "MATCH WON!" : lost ? "MATCH LOST" : "MATCH TIED!";
    mDesc.textContent = `Final Score: ${state.playerScore} - ${state.botScore}${eloNote}`;
    mBtn.textContent = "Return to Mode Select"; mBtn.onclick = exitToMenuClean;
  } else {
    mTitle.textContent = result === "win" ? `ROUND WON! (+${p1Base + p1Bonus} PTS)` : result === "loss" ? `ROUND LOST (+${p1Base + p1Bonus} PTS)` : `TACTICAL TIE (+${p1Base + p1Bonus} PTS)`;
    mDesc.textContent = `Base: +${p1Base} pts${p1Bonus > 0 ? ` + ${p1Bonus} bonus` : ""} (Total: ${state.playerPoints} pts).`;
    mBtn.textContent = `Proceed to Round ${state.currentRound + 1}`; mBtn.onclick = nextRound;
  }
  document.getElementById("modal-overlay").style.display = "flex";
}
function nextRound() { document.getElementById("modal-overlay").style.display = "none"; state.currentRound++; setupRound(); }

/* RENDERING */
function renderSquadQuickBar() {
  const bar = document.getElementById("squad-quick-bar"); if (!bar) return; bar.innerHTML = "";
  const roster = (state.isLocal ? state.turn : "player") === "player" ? state.playerRosterHistory : state.botRosterHistory;
  roster.forEach(item => {
    const def = PIECE_DEFS[item.type], btn = document.createElement("button");
    if (item.alive) {
      btn.className = `squad-btn ${state.spectatedPieceId === item.id ? "active" : ""}`;
      btn.innerHTML = `${def.symbol} ${def.name}`; btn.onclick = () => selectAndSpectatePiece(item.id);
    } else {
      btn.className = "squad-btn dead"; btn.innerHTML = `${def.symbol} MIA`;
      btn.onclick = () => { if (item.deathR !== null) { state.deathMarker = { r: item.deathR, c: item.deathC }; renderBoard(); focusCameraOn(item.deathR, item.deathC); if (isMobileLayout()) switchMobileGameTab("board"); } };
    }
    bar.appendChild(btn);
  });
}

function renderBoard() {
  const grid = document.getElementById("board-grid"); grid.innerHTML = "";
  const vis = state.phase === "buy" ? null : computeVisibility("player");
  for (let r = 0; r < BOARD_SIZE; r++) for (let c = 0; c < BOARD_SIZE; c++) {
    const cell = document.createElement("div");
    cell.className = `cell ${(r + c) % 2 === 0 ? "light" : "dark"}`;
    cell.dataset.r = r; cell.dataset.c = c;
    if (state.highlights.some(h => h.r === r && h.c === c)) cell.classList.add("right-highlight");
    if (state.walls[r][c]) {
      cell.classList.add("wall");
      if (state.tileColors[r]?.[c]) cell.style.backgroundColor = state.tileColors[r][c];
    } else {
      if (state.tileColors[r]?.[c]) cell.style.backgroundColor = state.tileColors[r][c];
      const isPinged = state.isPuzzled && state.phase === "buy" && state.puzzlePings.some(pg => pg.r === r && pg.c === c);
      const isVis = (state.isLocal || (state.isPuzzled && state.phase === "buy")) ? true : (state.phase === "buy" ? r >= BOARD_SIZE - 4 : vis[r][c]);
      if (!isVis) cell.classList.add("fog");
      if (isPinged) cell.classList.add("puzzle-ping");

      if (state.phase === "buy") {
        if (state.isPuzzled && !getPieceAt(r, c)) cell.classList.add("spawn-zone");
        else if (!state.isPuzzled && state.buySide === "player" && r >= BOARD_SIZE - 2) cell.classList.add("spawn-zone");
        else if (!state.isPuzzled && state.buySide === "bot" && r <= 1) cell.classList.add("bot-spawn-zone");
      }
      if (state.lastMove && isVis && ((state.lastMove.fromR === r && state.lastMove.fromC === c) || (state.lastMove.toR === r && state.lastMove.toC === c))) cell.classList.add("last-move");
      if (state.deathMarker && state.deathMarker.r === r && state.deathMarker.c === c) cell.classList.add("death-marker");
      const vm = state.validMoves.find(m => m.r === r && m.c === c);
      if (vm) cell.classList.add(vm.isCapture ? "valid-capture" : "valid-move");

      const piece = getPieceAt(r, c);
      if (piece) {
        if (piece.id === state.selectedPieceId) cell.classList.add("selected");
        else if (piece.id === state.spectatedPieceId && state.phase === "play") cell.classList.add("spectated");
        const hideEnemyIdentity = state.isPuzzled && state.phase === "buy" && piece.owner === "bot";
        if (!hideEnemyIdentity && (piece.owner === "player" || isVis || state.isLocal)) {
          const pEl = document.createElement("div"); pEl.className = `piece ${piece.owner}`; pEl.textContent = PIECE_DEFS[piece.type].symbol; cell.appendChild(pEl);
        }
      }
    }
    cell.onclick = () => handleCellClick(r, c);
    grid.appendChild(cell);
  }
}

function toggleZoom() { state.zoomLevel = state.zoomLevel > 1 ? 1.0 : 1.35; document.getElementById("btn-zoom").textContent = state.zoomLevel > 1 ? "🔍 Zoom: Tactical (1.35x)" : "🗺️ Zoom: Full Map (1.0x)"; updateCameraToSpectated(); }
function cycleSpectatePiece() {
  const my = state.pieces.filter(p => p.owner === (state.isLocal ? state.turn : "player")); if (my.length === 0) return;
  const idx = my.findIndex(p => p.id === state.spectatedPieceId);
  selectAndSpectatePiece(my[(idx + 1) % my.length].id);
}
function updateCameraToSpectated() {
  const layer = document.getElementById("board-transform-layer");
  if (state.zoomLevel === 1.0) { layer.style.transform = "scale(1) translate(0%, 0%)"; return; }
  const my = state.pieces.filter(p => p.owner === (state.isLocal ? state.turn : "player"));
  if (my.length === 0) return focusCameraOn(BOARD_SIZE - 2, BOARD_SIZE / 2);
  const spec = my.find(p => p.id === state.spectatedPieceId) || my[0]; state.spectatedPieceId = spec.id; focusCameraOn(spec.r, spec.c);
}
function focusCameraOn(r, c) {
  const layer = document.getElementById("board-transform-layer");
  if (state.zoomLevel === 1.0) { layer.style.transform = "scale(1) translate(0%, 0%)"; return; }
  layer.style.transform = `scale(${state.zoomLevel}) translate(${Math.max(-13, Math.min(13, ((5.5 - c) / BOARD_SIZE) * 45))}%, ${Math.max(-13, Math.min(13, ((5.5 - r) / BOARD_SIZE) * 45))}%)`;
}
function inBounds(r, c) { return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE; }
function getPieceAt(r, c) { return state.pieces.find(p => p.r === r && p.c === c); }

function updateHUD() {
  const cfg = MODES[state.modeKey];
  document.getElementById("hud-round").textContent = state.isPuzzled
    ? `Puzzle #${state.currentRound} (∞)`
    : `Round ${state.currentRound} / ${state.maxRounds}`;
  if (state.isLocal) {
    document.getElementById("hud-mode").textContent = "Local 1v1";
    document.getElementById("hud-p-score").textContent = `P1: ${state.playerScore}`;
    document.getElementById("hud-b-score").textContent = `P2: ${state.botScore}`;
    document.getElementById("hud-points").textContent = `💰 P1: ${state.playerPoints} | P2: ${state.botPoints}`;
  } else {
    document.getElementById("hud-mode").textContent = state.customBotConfig ? `${state.customBotConfig.name} (${state.botElo})` : `${cfg.label} (${state.botElo} Elo)`;
    document.getElementById("hud-p-score").textContent = `YOU (${getPlayerElo()}): ${state.playerScore}`;
    document.getElementById("hud-b-score").textContent = `${state.customBotConfig ? state.customBotConfig.name.toUpperCase() : "BOT"}: ${state.botScore}`;
    document.getElementById("hud-points").textContent = `💰 ${state.playerPoints} PTS`;
  }
}

function addLog(msg, cls = "") {
  const box = document.getElementById("combat-log"); if (!box) return;
  const entry = document.createElement("div"); entry.className = `log-entry ${cls}`; entry.textContent = msg;
  box.prepend(entry);
  while (box.children.length > 3) box.removeChild(box.lastElementChild);
}

setupRightClickAnnotations();
refreshMenuEloDisplay();
