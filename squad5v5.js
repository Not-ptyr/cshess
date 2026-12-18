// 5v5 Tactical Squad Simulation + Ptyr's Little Brother Birthday Boss
const SQUAD_CALLOUTS = {
  mitten: {
    free: [
      "Nice. A free {targettedPiece}",
      "I see a Free {targettedPiece}.",
      "A {targettedPiece} all for the taking.",
      "I see a little sillhoutte..",
      "Just one more turn..."
    ],
    protected: [
      "I see a {targettedPiece} protected by a {protectingPiece}. I request Help..",
      "This darn {protectingPiece}...",
      "Only if it wasnt for this {protectingPiece}..",
      "I need help, {targettedPiece} protected by a {protectingPiece}"
    ],
    threatened: [
      "Oh dear! A {threatPiece}!",
      "Cover me! A {threatPiece} is threatening me!",
      "Request protection.",
      "Permission for cover!",
      "Need backup."
    ],
    dead: [
      "Oh dear! There's the square.",
      "They were right on me...",
      "Never could I have predicted that.",
      "I requested backup, although no one assisted me.",
      "Carelessness is a slow and silent killer..",
      "We must stay in a group.",
      "That piece is causing hell.",
      "Oh darn..",
      "Duuude...",
      "Don't get too cocky, these guys are pretty damn good."
    ],
    idle: [
      "Well it sure is quiet...",
      "Now that is one silent battle.",
      "Silence before the storm...",
      "They're plotting something..",
      "We have to win.",
      "Losing isn't an option!"
    ],
    enemyTaunt: [
      "Simple as that... (meow)",
      "Meow.",
      "Calculated."
    ]
  },
  ptyr: {
    free: [
      "niice. a {targettedPiece}",
      "brilliant! a {targettedPiece}",
      "this {targettedPiece} is gonna be a pile of dust.",
      "just one more turn!",
      "time for the climax..",
      "my time to shine.",
      "oh {targettedPiece}... you're dead.",
      "You're DEAD MEAT!",
      "get READY...",
      "steady..."
    ],
    protected: [
      "heeey, guys, can you help me out here? there's a {protectingPiece} riiiight there.",
      "either I sacrifice myself, or YOU help me now.",
      "back me up.",
      "just- come over here, okay?",
      "hey, can you take down THAT specific piece for me?",
      "arch defense isnt gonna help this one.. YOU will.",
      "o damn.."
    ],
    threatened: [
      "I'M ABOUT TO DIE!",
      "HEELP!",
      "COVER MEEE!",
      "HJAELP MEEE!!!!",
      "GOOD LORD WHY MEE!!!",
      "Requesting Back-Up!",
      "Cover me, Please!",
      "Oh dear.. That {threatPiece} is on my tail!",
      "Help me! Please!"
    ],
    dead: [
      "I TOLD YOU!",
      "DUDE, WHY DIDNT ANYONE HELP ME?!",
      "I COULDNT DO ANYTHING ABOUT THAT!!",
      "DUUDE!",
      "Didn't I request for backup, sir?",
      "I'm dead. Highlighted the piece for you.",
      "Damn great job guys...",
      "GG we lost bruh...",
      "alright man..",
      "FFFFlip. I mustn't use such inappropriate language in such a kind and PG-13 setting."
    ],
    idle: [
      "lock in.",
      "they aint that easy",
      "they're plotting something ig?",
      "maaan this is booring",
      "duude can this get ANY more boring??",
      "cmoon.."
    ],
    enemyTaunt: [
      "Oh, is that the Fungal Cricket {piece} Capture strategy?",
      "and i sacrifice my {piece}!",
      "careful...",
      "silence before the storm.."
    ]
  },
  lilbro: {
    free: [
      "TARGET LOCKED! {targettedPiece} IS MINE!",
      "FULL SEND ON THAT {targettedPiece}!",
      "NO BRAKES! COMING FOR THAT {targettedPiece}!"
    ],
    protected: [
      "IDGAF IF {protectingPiece} IS GUARDING THAT {targettedPiece}, IM GOING IN!",
      "TRADING EVERYTHING FOR THAT {targettedPiece}!",
      "WATCH THIS BLUNT FORCE PUSH!"
    ],
    threatened: [
      "THEY'RE TRYING TO STOP ME! TOO BAD!",
      "NO RETREAT! PUSHING FORWARD ANYWAY!",
      "COME AT ME THEN!"
    ],
    dead: [
      "WORTH IT! WENT DOWN SWINGING!",
      "HAPPY BIRTHDAY TO ME I GUESS LOL",
      "I DIED ON THE FRONT LINE LIKE A LEGEND!"
    ],
    idle: [
      "W KEY HELD DOWN.",
      "WHERE ARE THEY HIDING?! LET ME FIGHT!",
      "DEFENSE IS FOR COWARDS, RUSH MID!"
    ],
    enemyTaunt: [
      "GET STEAMROLLED!!",
      "BLUNT FORCE!! YOUR {piece} IS GONE!",
      "NO MERCY! W KEY ONLY!"
    ]
  }
};

const PLAYER_PING_LINES = ["Need help!", "Hey!", "Come Over!", "Heyo!"];

// Register Ptyr's Little Brother in the Custom Bots Roster (Solo 1v1 Boss)
if (typeof CUSTOM_BOTS !== "undefined" && !CUSTOM_BOTS.lilbro) {
  CUSTOM_BOTS.lilbro = {
    id: "lilbro",
    name: "Ptyr's Little Brother",
    elo: 777,
    rounds: 7,
    quote: "No defense. W key only. it's my 7th birthday!",
    baseEloReward: 95,
    capElo: 1500,
    dialogues: {
      start: [
        "W KEY HELD DOWN! NO RETREAT!",
        "Defense is boring, I'm rushing straight at you!",
        "Hope you're ready for pure blunt force!"
      ],
      kill: [
        "GET STEAMROLLED! Bye bye {target}!",
        "BLUNT FORCE!! My {piece} just flattened your {target}!",
        "Doesn't matter if it's guarded—I'M TAKING IT!"
      ],
      death: [
        "Worth it! I went down swinging!",
        "Okay you got my {piece}, my next wave is already sprinting at you!",
        "No defense, all gas!"
      ],
      roundWin: [
        "PURE OFFENSE WINS EVERY TIME!",
        "TOO FAST! Couldn't handle the rush!"
      ],
      roundLoss: [
        "Alright, buying MORE attackers next round!",
        "Not slowing down—rushing even harder now!"
      ],
      idle: [
        "WHERE ARE YOU HIDING?! COME FIGHT!",
        "Sprinting straight down the board...",
        "No defending, only attacking!"
      ]
    }
  };
  if (typeof renderCustomBotsRoster === "function") {
    renderCustomBotsRoster();
  }
}

// Solo 1v1 Pure-Offense Buy & Blunt-Force AI for Ptyr's Little Brother
function lilBroSoloBuyAndDeploy() {
  let budget = state.botPoints;
  let placed = 0;

  // Front-row vanguard slots first (row 1, then row 0), centered for fastest contact
  const frontSlots = [];
  for (const r of [1, 0]) {
    for (const c of [5, 6, 4, 7, 3, 8, 2, 9, 1, 10, 0, 11]) {
      if (!state.walls[r][c] && !getPieceAt(r, c)) frontSlots.push([r, c]);
    }
  }

  // Pure offense shopping list: heavy attackers & fast wall-jumpers, never passive eco saving
  const bought = [];
  while (bought.length < REQUIRED_PIECES) {
    if (budget >= 18) { bought.push("queen"); budget -= 18; }
    else if (budget >= 7) { bought.push("bishop"); budget -= 7; }
    else if (budget >= 3) { bought.push("rook"); budget -= 3; }
    else if (budget >= 2) { bought.push("king"); budget -= 2; }
    else if (budget >= 1) { bought.push("knight"); budget -= 1; }
    else { bought.push("pawn"); }
  }

  state.botPoints = budget;
  bought.forEach((type, i) => {
    if (i < frontSlots.length) {
      const [r, c] = frontSlots[i];
      state.pieces.push({
        id: "b_" + Math.random().toString(36).slice(2, 8),
        owner: "bot",
        type,
        r,
        c,
        reachedEnd: false
      });
      placed++;
    }
  });
}

function lilBroSoloChooseMove() {
  const botPieces = state.pieces.filter(p => p.owner === "bot");
  if (botPieces.length === 0) return null;
  const botVis = computeVisibility("bot");

  const captureMoves = [];
  const advanceMoves = [];

  for (const p of botPieces) {
    for (const m of getValidMoves(p)) {
      const target = getPieceAt(m.r, m.c);
      const canSee = target ? botVis[target.r][target.c] : false;

      // BLUNT FORCE RULE: Take ANY visible capture immediately, regardless of piece value difference!
      if (target && canSee) {
        const aggressionScore = 1000 + (PIECE_DEFS[target.type].cost + 1) * 10 + m.r * 5 + Math.random() * 15;
        captureMoves.push({ piece: p, move: m, score: aggressionScore });
        continue;
      }

      // Otherwise sprint head-on toward enemy lines / closest spotted enemy
      let rushScore = (m.r - p.r) * 28 + m.r * 6 + Math.random() * 6;
      for (const ep of state.pieces) {
        if (ep.owner === "player" && botVis[ep.r][ep.c]) {
          const dist = Math.hypot(m.r - ep.r, m.c - ep.c);
          rushScore += Math.max(0, 14 - dist) * 9;
        }
      }
      // Bonus if this move threatens an enemy piece on the very next turn
      const origR = p.r, origC = p.c;
      p.r = m.r; p.c = m.c;
      for (const nm of getValidMoves(p)) {
        const nextT = getPieceAt(nm.r, nm.c);
        if (nextT && nextT.owner === "player" && botVis[nextT.r][nextT.c]) {
          rushScore += 45;
        }
      }
      p.r = origR; p.c = origC;

      advanceMoves.push({ piece: p, move: m, score: rushScore });
    }
  }

  if (captureMoves.length > 0) {
    captureMoves.sort((a, b) => b.score - a.score);
    return captureMoves[0];
  }
  if (advanceMoves.length > 0) {
    advanceMoves.sort((a, b) => b.score - a.score);
    return advanceMoves[0];
  }
  return null;
}

if (typeof botBuyPhase === "function") {
  const _s5OrigBotBuyPhase = botBuyPhase;
  botBuyPhase = function() {
    if (!squad5.active && state.botProfile === "lilbro") {
      lilBroSoloBuyAndDeploy();
      if (typeof botSay === "function") botSay("start");
      return;
    }
    _s5OrigBotBuyPhase();
  };
}

if (typeof botTakeTurn === "function") {
  const _s5OrigBotTakeTurn = botTakeTurn;
  botTakeTurn = function(isRapid = false) {
    if (!squad5.active && state.botProfile === "lilbro") {
      if (state.phase !== "play") return;
      if (!isRapid && (state.turn !== "bot" || state.isLocal)) return;
      const act = lilBroSoloChooseMove();
      if (!act) {
        if (!isRapid) endRound("tie");
        return;
      }
      executeMove(act.piece, act.move, isRapid);
      return;
    }
    _s5OrigBotTakeTurn(isRapid);
  };
}

let squad5 = {
  active: false,
  allyWallets: [3, 3, 3, 3, 3], // Index 0 = You, 1 = Ptyr 1, 2 = Lil Bro, 3 = Mitten 1, 4 = Mitten 2
  enemyWallets: [3, 3, 3, 3, 3],
  members: [], // { slot, side: 'ally'|'enemy', persona: 'player'|'ptyr'|'mitten'|'lilbro', label, pieceId }
  turnQueue: [],
  turnIdx: 0,
  turnsTakenInCycle: 0,
  chatTimers: [],
  deployTimers: [],
  alliesDeployedCount: 0,
  threatenedSquares: [], // [{ r, c, turnsLeft, source }]
  allyPings: [], // [{ r, c, turnsLeft, source }]
  allyArrows: [] // [{ fromR, fromC, toR, toC, turnsLeft }]
};

function addSquad5Ping(r, c, turnsLeft = 3, source = "ally") {
  squad5.allyPings = squad5.allyPings.filter(p => !(p.r === r && p.c === c));
  squad5.allyPings.push({ r, c, turnsLeft, source });
}

function addSquad5Arrow(fromR, fromC, toR, toC, turnsLeft = 3) {
  squad5.allyArrows = squad5.allyArrows.filter(a => !(a.fromR === fromR && a.fromC === fromC && a.toR === toR && a.toC === toC));
  squad5.allyArrows.push({ fromR, fromC, toR, toC, turnsLeft });
}

function tickSquad5Highlights(sourceFilter = null) {
  let changed = false;
  if (squad5.allyPings.length > 0) {
    squad5.allyPings = squad5.allyPings
      .map(p => (!sourceFilter || p.source === sourceFilter) ? { ...p, turnsLeft: p.turnsLeft - 1 } : p)
      .filter(p => p.turnsLeft > 0);
    changed = true;
  }
  if (!sourceFilter || sourceFilter === "ally") {
    if (squad5.allyArrows.length > 0) {
      squad5.allyArrows = squad5.allyArrows
        .map(a => ({ ...a, turnsLeft: a.turnsLeft - 1 }))
        .filter(a => a.turnsLeft > 0);
      changed = true;
    }
  }
  if (squad5.threatenedSquares.length > 0) {
    squad5.threatenedSquares = squad5.threatenedSquares
      .map(t => (!sourceFilter || t.source === sourceFilter) ? { ...t, turnsLeft: (t.turnsLeft ?? 3) - 1 } : t)
      .filter(t => t.turnsLeft > 0);
  }
  if (changed) {
    renderBoard();
    renderArrows();
  }
}

function injectSquad5UI() {
  const modeGrid = document.querySelector("#menu-screen .mode-grid");
  if (modeGrid && !document.getElementById("mode-card-squad5")) {
    const card = document.createElement("div");
    card.id = "mode-card-squad5";
    card.className = "mode-card";
    card.onclick = () => startSquad5Game();
    card.innerHTML = `
      <div>
        <span class="mode-badge badge-comp" style="background:rgba(63,185,80,0.2); color:var(--accent-green);">5v5 Co-Op Sim</span>
        <h3>5v5 Squad Sim</h3>
        <ul class="mode-details">
          <li>• <strong>Control:</strong> 1 Piece (You + 4 AI Allies)</li>
          <li>• <strong>Economy:</strong> 3 PTS each • +1 PT/Kill • Split</li>
          <li>• <strong>Squad:</strong> Ptyr, Lil Bro &amp; Mitten</li>
        </ul>
      </div>
      <div class="btn btn-green">Play 5v5 Squad</div>
    `;
    modeGrid.appendChild(card);
  }

  const mobileTabBar = document.querySelector("#game-screen .mobile-tab-bar");
  if (mobileTabBar && !document.getElementById("tab-btn-squadchat")) {
    const tabBtn = document.createElement("button");
    tabBtn.type = "button";
    tabBtn.id = "tab-btn-squadchat";
    tabBtn.className = "mobile-tab-btn";
    tabBtn.style.display = "none";
    tabBtn.textContent = "💬 Squad Chat";
    tabBtn.onclick = () => switchSquad5MobileTab("squadchat");
    mobileTabBar.appendChild(tabBtn);
  }

  const topRow = document.querySelector("#game-screen .game-top-row");
  if (topRow && !document.getElementById("squad-chat-panel")) {
    const chatPanel = document.createElement("div");
    chatPanel.id = "squad-chat-panel";
    chatPanel.className = "side-panel";
    chatPanel.style.display = "none";
    chatPanel.innerHTML = `
      <div class="panel-title">
        <span>💬 Ally Squad Comms</span>
        <span style="font-size:0.66rem; color:var(--accent-green);">Right-Click Enemy to Ping</span>
      </div>
      <div id="squad-chat-box" style="flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:5px; padding:4px 2px; margin-top:4px;"></div>
    `;
    topRow.insertBefore(chatPanel, topRow.firstChild);
  }
}

function setSquad5LayoutVisible(visible) {
  injectSquad5UI();
  const topRow = document.querySelector("#game-screen .game-top-row");
  const chatPanel = document.getElementById("squad-chat-panel");
  const tabBtn = document.getElementById("tab-btn-squadchat");
  if (!topRow || !chatPanel) return;

  if (visible) {
    if (window.innerWidth >= 821) {
      topRow.style.gridTemplateColumns = "minmax(220px, 275px) minmax(0, 1.35fr) minmax(245px, 295px)";
      chatPanel.style.display = "flex";
    } else {
      topRow.style.gridTemplateColumns = "";
      chatPanel.style.display = "none";
    }
    if (tabBtn) tabBtn.style.display = window.innerWidth < 821 ? "block" : "none";
  } else {
    topRow.style.gridTemplateColumns = "";
    chatPanel.style.display = "none";
    if (tabBtn) tabBtn.style.display = "none";
  }
}

function switchSquad5MobileTab(tab) {
  if (!squad5.active) return;
  const boardPane = document.getElementById("pane-board");
  const menuPane = document.getElementById("pane-menu");
  const chatPane = document.getElementById("squad-chat-panel");
  const bBoard = document.getElementById("tab-btn-board");
  const bMenu = document.getElementById("tab-btn-menu");
  const bChat = document.getElementById("tab-btn-squadchat");

  [boardPane, menuPane, chatPane].forEach(el => { if (el) el.style.display = "none"; });
  [bBoard, bMenu, bChat].forEach(el => { if (el) el.classList.remove("active"); });

  if (tab === "board") {
    if (boardPane) boardPane.style.display = "flex";
    if (bBoard) bBoard.classList.add("active");
  } else if (tab === "menu") {
    if (menuPane) menuPane.style.display = "flex";
    if (bMenu) bMenu.classList.add("active");
  } else if (tab === "squadchat") {
    if (chatPane) chatPane.style.display = "flex";
    if (bChat) bChat.classList.add("active");
  }
}

function clearSquad5ChatTimers() {
  squad5.chatTimers.forEach(id => clearTimeout(id));
  squad5.chatTimers = [];
  squad5.deployTimers.forEach(id => clearTimeout(id));
  squad5.deployTimers = [];
}

function queueSquadMessage(speaker, text, isImportant = false, toEnemyFeed = false, delayMs = 0) {
  const tid = setTimeout(() => {
    if (!squad5.active) return;
    if (toEnemyFeed) {
      addLog(`${speaker}: ${text}`, "log-kill");
      return;
    }
    const box = document.getElementById("squad-chat-box");
    if (!box) return;
    const row = document.createElement("div");
    row.style.cssText = isImportant
      ? "background:rgba(63,185,80,0.16); border:1px solid rgba(63,185,80,0.55); color:#7ee787; border-radius:6px; padding:5px 7px; font-size:0.72rem; line-height:1.28; font-weight:700;"
      : "background:var(--bg-card); border:1px solid var(--border); color:var(--text-main); border-radius:6px; padding:5px 7px; font-size:0.71rem; line-height:1.28;";
    if (speaker) {
      row.textContent = `${isImportant ? "! " : ""}${speaker}: ${text}`;
    } else {
      row.textContent = text;
    }
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }, delayMs);
  squad5.chatTimers.push(tid);
}

function pickCallout(persona, category, vars = {}) {
  const list = SQUAD_CALLOUTS[persona]?.[category];
  if (!list || list.length === 0) return "";
  let line = list[Math.floor(Math.random() * list.length)];
  for (const [k, v] of Object.entries(vars)) {
    line = line.replaceAll(`{${k}}`, v);
  }
  return line;
}

function getMySquad5Piece() {
  return state.pieces.find(p => p.owner === "player" && p.squadSlot === 0);
}

function triggerPlayerEnemyPing(r, c) {
  if (!squad5.active || state.phase !== "play") return false;
  const vis = computeVisibility("player");
  const target = getPieceAt(r, c);
  if (!target || target.owner !== "bot" || !vis[r][c]) return false;

  const existingIdx = squad5.allyPings.findIndex(p => p.r === r && p.c === c && p.source === "player");
  if (existingIdx !== -1) {
    squad5.allyPings.splice(existingIdx, 1);
    squad5.threatenedSquares = squad5.threatenedSquares.filter(s => !(s.r === r && s.c === c && s.source === "player"));
    renderBoard();
    renderArrows();
    return true;
  }

  squad5.allyPings = squad5.allyPings.filter(p => p.source !== "player");
  squad5.threatenedSquares = squad5.threatenedSquares.filter(s => s.source !== "player");
  addSquad5Ping(r, c, 1, "player");
  squad5.threatenedSquares.push({ r, c, turnsLeft: 1, source: "player" });

  const line = PLAYER_PING_LINES[Math.floor(Math.random() * PLAYER_PING_LINES.length)];
  queueSquadMessage("", line, true, false, 0);
  renderBoard();
  renderArrows();
  return true;
}

function renderSquad5BuyShop() {
  if (!squad5.active || state.phase !== "buy") return;
  const shopGrid = document.getElementById("shop-grid");
  if (!shopGrid) return;

  const existing = getMySquad5Piece();
  const totalBudget = state.playerPoints + (existing ? PIECE_DEFS[existing.type].cost : 0);

  shopGrid.innerHTML = "";
  Object.entries(PIECE_DEFS).forEach(([type, def]) => {
    const canAfford = totalBudget >= def.cost;
    const item = document.createElement("div");
    item.className = `shop-item ${state.selectedShopType === type && canAfford ? "active-buy" : ""} ${!canAfford ? "disabled" : ""}`;
    item.onclick = () => {
      if (!canAfford) return;
      state.selectedShopType = type;
      const cur = getMySquad5Piece();
      if (cur && cur.type !== type) {
        const oldR = cur.r, oldC = cur.c;
        state.playerPoints += PIECE_DEFS[cur.type].cost;
        state.pieces = state.pieces.filter(p => p.id !== cur.id);
        state.playerPoints -= def.cost;
        const swapped = {
          id: "p_" + Math.random().toString(36).slice(2, 8),
          owner: "player",
          type,
          r: oldR,
          c: oldC,
          reachedEnd: false,
          squadSlot: 0
        };
        state.pieces.push(swapped);
        state.spectatedPieceId = swapped.id;
      }
      renderSquad5BuyShop();
      renderSquad5BuySquadBar();
      renderBoard();
    };
    item.innerHTML = `
      <div class="shop-info">
        <div class="shop-icon">${def.symbol}</div>
        <div>
          <div class="shop-name">${def.name}</div>
          <div class="shop-desc">${def.desc}</div>
        </div>
      </div>
      <div class="shop-cost">${def.cost === 0 ? "FREE (0)" : def.cost + " PTS"}</div>
    `;
    shopGrid.appendChild(item);
  });

  if (typeof updateBuyTierSign === "function") updateBuyTierSign();
}

function renderSquad5BuySquadBar() {
  if (!squad5.active || state.phase !== "buy") return;
  const myPiece = getMySquad5Piece();
  const allyPieces = state.pieces.filter(p => p.owner === "player").sort((a, b) => a.squadSlot - b.squadSlot);
  const rosterBar = document.getElementById("roster-bar");
  const countEl = document.getElementById("roster-count");
  if (countEl) countEl.textContent = `${allyPieces.length} / 5 Squad`;

  if (rosterBar) {
    rosterBar.innerHTML = "";
    allyPieces.forEach(p => {
      const def = PIECE_DEFS[p.type];
      const member = squad5.members.find(m => m.pieceId === p.id);
      const tag = p.squadSlot === 0 ? "You" : (member ? member.label : "Ally");
      const chip = document.createElement("div");
      chip.className = "roster-chip";
      if (p.squadSlot === 0) {
        chip.style.borderColor = "var(--accent-gold)";
        chip.innerHTML = `<span>${def.symbol} ${def.name} (${tag})</span> <button type="button" onclick="refundMySquad5Piece()">×</button>`;
      } else {
        chip.innerHTML = `<span>${def.symbol} ${def.name} (${tag})</span>`;
      }
      rosterBar.appendChild(chip);
    });
  }

  const readyBtn = document.getElementById("btn-ready");
  if (readyBtn) {
    if (!myPiece) {
      readyBtn.disabled = true;
      readyBtn.textContent = "Deploy Your 1 Piece";
    } else if (squad5.alliesDeployedCount < 4) {
      readyBtn.disabled = true;
      readyBtn.textContent = `Allies Buying (${squad5.alliesDeployedCount}/4)...`;
    } else {
      readyBtn.disabled = false;
      readyBtn.textContent = "Lock In & Start 5v5";
    }
  }
  document.getElementById("hud-points").textContent = `💰 YOUR WALLET: ${state.playerPoints} PTS`;
}

function refundMySquad5Piece() {
  if (!squad5.active || state.phase !== "buy") return;
  const idx = state.pieces.findIndex(p => p.owner === "player" && p.squadSlot === 0);
  if (idx !== -1) {
    state.playerPoints += PIECE_DEFS[state.pieces[idx].type].cost;
    state.pieces.splice(idx, 1);
    renderSquad5BuyShop();
    renderSquad5BuySquadBar();
    renderBoard();
  }
}

function deploySquad5PieceDirect(r, c) {
  if (!squad5.active || state.phase !== "buy") return;
  if (r < BOARD_SIZE - 2) {
    addLog("Deploy your piece in the blue bottom rows!", "log-sys");
    return;
  }
  if (state.walls[r][c]) return;

  const existing = getMySquad5Piece();
  const occ = getPieceAt(r, c);
  if (occ && (!existing || occ.id !== existing.id)) return;

  const def = PIECE_DEFS[state.selectedShopType];
  const totalBudget = state.playerPoints + (existing ? PIECE_DEFS[existing.type].cost : 0);
  if (!def || totalBudget < def.cost) return;

  if (existing) {
    state.playerPoints += PIECE_DEFS[existing.type].cost;
    state.pieces = state.pieces.filter(p => p.id !== existing.id);
  }

  state.playerPoints -= def.cost;
  const np = {
    id: "p_" + Math.random().toString(36).slice(2, 8),
    owner: "player",
    type: state.selectedShopType,
    r,
    c,
    reachedEnd: false,
    squadSlot: 0
  };
  state.pieces.push(np);
  state.spectatedPieceId = np.id;

  renderSquad5BuyShop();
  renderSquad5BuySquadBar();
  renderBoard();
}

function startSquad5Game() {
  clearTimers();
  clearSquad5ChatTimers();
  const cfg = MODES.casual;
  const mods = getActiveModifiers();

  squad5.active = true;
  squad5.allyWallets = [3, 3, 3, 3, 3];
  squad5.enemyWallets = [3, 3, 3, 3, 3];
  squad5.threatenedSquares = [];
  squad5.allyPings = [];
  squad5.allyArrows = [];

  state = {
    modeKey: "squad5", isLocal: false, isPuzzled: false, isOnline: false,
    botProfile: null, customBotConfig: null, botElo: 300, maxRounds: cfg.rounds, currentRound: 1,
    playerScore: 0, botScore: 0, playerPoints: 3, botPoints: 15,
    maxDeployPieces: 1, minDeployPieces: 1, puzzlePings: [], matchStarted: false,
    mods, phase: "buy", buySide: "player", turn: "player", turnCount: 1,
    walls: [], tileColors: [], pieces: [], playerRosterHistory: [], botRosterHistory: [],
    roundStats: { player: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 }, bot: { pawnsReachedEndCount: 0, earlyRookKillsCount: 0 } },
    selectedShopType: "pawn", selectedPieceId: null, spectatedPieceId: null, validMoves: [],
    lastMove: null, deathMarker: null, zoomLevel: 1.25, arrows: [], highlights: [],
    rightDragStart: null, rightDragCurrent: null, undoStack: [], rapidSeconds: 60, rapidTimerId: null, botTimeoutId: null
  };

  document.getElementById("menu-screen").style.display = "none";
  document.getElementById("editor-screen").style.display = "none";
  document.getElementById("online-screen").style.display = "none";
  document.getElementById("game-screen").style.display = "flex";
  document.getElementById("hud-bar").style.display = "flex";
  setSquad5LayoutVisible(true);
  setupSquad5Round();
}

function setupSquad5Round() {
  clearTimers();
  clearSquad5ChatTimers();
  generateMap();

  squad5.members = [];
  squad5.turnQueue = [];
  squad5.turnIdx = 0;
  squad5.turnsTakenInCycle = 0;
  squad5.alliesDeployedCount = 0;
  squad5.threatenedSquares = [];
  squad5.allyPings = [];
  squad5.allyArrows = [];

  state.playerPoints = squad5.allyWallets[0];
  state.phase = "buy";
  state.buySide = "player";
  state.turn = "player";
  state.turnCount = 1;
  state.maxDeployPieces = 1;
  state.minDeployPieces = 1;
  state.pieces = [];
  state.selectedPieceId = null;
  state.spectatedPieceId = null;
  state.validMoves = [];
  state.lastMove = null;
  state.deathMarker = null;
  state.arrows = [];
  state.highlights = [];
  state.selectedShopType = "pawn";

  const chatBox = document.getElementById("squad-chat-box");
  if (chatBox) chatBox.innerHTML = "";

  document.getElementById("buy-panel").style.display = "flex";
  document.getElementById("combat-panel").style.display = "none";
  document.getElementById("combat-log").innerHTML = "";
  document.getElementById("phase-text").textContent = "5v5 BUY PHASE: Squad Gearing Up — Deploy YOUR 1 Piece!";
  document.getElementById("buy-panel-heading").textContent = "🛒 Buy YOUR 1 Piece";
  document.getElementById("hud-mode").textContent = "5v5 Squad Sim";
  document.getElementById("hud-round").textContent = `Round ${state.currentRound} / ${state.maxRounds}`;
  document.getElementById("hud-p-score").textContent = `SQUAD: ${state.playerScore}`;
  document.getElementById("hud-b-score").textContent = `ENEMY: ${state.botScore}`;
  document.getElementById("hud-points").textContent = `💰 YOUR WALLET: ${state.playerPoints} PTS`;
  document.getElementById("move-counter").textContent = state.mods.infinite ? "Cycle 1 / ∞" : "Cycle 1 / 45";

  queueSquadMessage("Ptyr 1", `got ${squad5.allyWallets[1]} pts saved up, buying smart.`, false, false, 150);
  queueSquadMessage("Ptyr's Lil Bro", `W KEY HELD DOWN! Spending all ${squad5.allyWallets[2]} pts on pure offense!`, false, false, 320);
  queueSquadMessage("Mitten 1", `Wallet: ${squad5.allyWallets[3]} pts. Ready to coordinate.`, false, false, 520);

  renderSquad5BuyShop();
  renderSquad5BuySquadBar();
  renderBoard();
  focusCameraOn(BOARD_SIZE - 2, BOARD_SIZE / 2);

  const allySpecs = [
    { slot: 1, persona: "ptyr", label: "Ptyr 1" },
    { slot: 2, persona: "lilbro", label: "Ptyr's Lil Bro" },
    { slot: 3, persona: "mitten", label: "Mitten 1" },
    { slot: 4, persona: "mitten", label: "Mitten 2" }
  ];

  let rolloutDelay = 250;
  allySpecs.forEach(sp => {
    rolloutDelay += 250 + Math.floor(Math.random() * 350);
    const tid = setTimeout(() => {
      if (!squad5.active || state.phase !== "buy") return;
      const res = squad5BotBuySinglePiece(squad5.allyWallets[sp.slot], sp.persona, "ally", sp.slot);
      squad5.allyWallets[sp.slot] = res.newWallet;
      squad5.members.push({ slot: sp.slot, side: "ally", persona: sp.persona, label: sp.label, pieceId: res.pieceId });
      squad5.alliesDeployedCount++;

      const def = PIECE_DEFS[res.type];
      addLog(`🛒 ${sp.label} deployed ${def.symbol} ${def.name} (${res.newWallet} pts left)`, "log-sys");
      renderSquad5BuySquadBar();
      renderBoard();
    }, rolloutDelay);
    squad5.deployTimers.push(tid);
  });
}

function squad5BotBuySinglePiece(wallet, persona, side, slotIdx) {
  let type = "pawn";
  if (persona === "lilbro") {
    if (wallet >= 18) type = "queen";
    else if (wallet >= 7) type = "bishop";
    else if (wallet >= 3) type = "rook";
    else if (wallet >= 2) type = "king";
    else if (wallet >= 1) type = "knight";
    else type = "pawn";
  } else if (persona === "ptyr") {
    const spendable = Math.max(0, wallet - 1);
    if (spendable >= 3 && Math.random() < 0.65) type = "rook";
    else if (spendable >= 2 && Math.random() < 0.35) type = "king";
    else if (spendable >= 1) type = "knight";
    else type = "pawn";
  } else {
    if (wallet >= 18) type = "queen";
    else if (wallet >= 7) type = "bishop";
    else if (wallet >= 3) type = "rook";
    else if (wallet >= 2) type = "king";
    else if (wallet >= 1) type = "knight";
    else type = "pawn";
  }

  const newWallet = wallet - PIECE_DEFS[type].cost;
  const rows = side === "ally" ? [BOARD_SIZE - 2, BOARD_SIZE - 1] : [1, 0];
  const slots = [];
  for (const r of rows) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!state.walls[r][c] && !getPieceAt(r, c)) slots.push([r, c]);
    }
  }
  if (persona === "lilbro") {
    slots.sort((a, b) => (side === "ally" ? a[0] - b[0] : b[0] - a[0]) || (Math.abs(5.5 - a[1]) - Math.abs(5.5 - b[1])));
  } else {
    slots.sort(() => Math.random() - 0.5);
  }
  const pos = slots[0] || [rows[0], slotIdx];

  const pieceId = `${side}_${slotIdx}_` + Math.random().toString(36).slice(2, 7);
  state.pieces.push({
    id: pieceId,
    owner: side === "ally" ? "player" : "bot",
    type,
    r: pos[0],
    c: pos[1],
    reachedEnd: false,
    squadSlot: slotIdx
  });

  return { pieceId, newWallet, type };
}

function startSquad5Combat() {
  const myPiece = getMySquad5Piece();
  if (!myPiece || squad5.alliesDeployedCount < 4) return;
  squad5.allyWallets[0] = state.playerPoints;

  squad5.members.unshift({ slot: 0, side: "ally", persona: "player", label: "You", pieceId: myPiece.id });

  const enemySpecs = [
    { slot: 0, persona: "ptyr", label: "Ptyr 1 (Enemy)" },
    { slot: 1, persona: "lilbro", label: "Ptyr's Lil Bro (Enemy)" },
    { slot: 2, persona: "mitten", label: "Mitten 1 (Enemy)" },
    { slot: 3, persona: "mitten", label: "Mitten 2 (Enemy)" },
    { slot: 4, persona: "ptyr", label: "Ptyr 2 (Enemy)" }
  ];
  enemySpecs.forEach(sp => {
    const res = squad5BotBuySinglePiece(squad5.enemyWallets[sp.slot], sp.persona, "enemy", sp.slot);
    squad5.enemyWallets[sp.slot] = res.newWallet;
    squad5.members.push({ slot: sp.slot, side: "enemy", persona: sp.persona, label: sp.label, pieceId: res.pieceId });
  });

  squad5.turnQueue = [];
  for (let i = 0; i < 5; i++) {
    squad5.turnQueue.push(squad5.members.find(m => m.side === "ally" && m.slot === i));
    squad5.turnQueue.push(squad5.members.find(m => m.side === "enemy" && m.slot === i));
  }
  squad5.turnIdx = 0;
  squad5.turnsTakenInCycle = 0;

  const p1Pieces = state.pieces.filter(p => p.owner === "player");
  const p2Pieces = state.pieces.filter(p => p.owner === "bot");
  state.playerRosterHistory = p1Pieces.map(p => ({ id: p.id, type: p.type, alive: true, deathR: null, deathC: null }));
  state.botRosterHistory = p2Pieces.map(p => ({ id: p.id, type: p.type, alive: true, deathR: null, deathC: null }));
  state.spectatedPieceId = myPiece.id;
  state.selectedPieceId = myPiece.id;
  state.validMoves = getValidMoves(myPiece);

  state.phase = "play";
  state.matchStarted = true;
  state.turn = "player";

  document.getElementById("buy-panel").style.display = "none";
  document.getElementById("combat-panel").style.display = "flex";
  document.getElementById("phase-text").textContent = "5v5 LIVE: Right-Click Spotted Enemy to Request Cover";
  document.getElementById("turn-indicator").textContent = "YOUR PIECE'S TURN";
  document.getElementById("turn-indicator").style.color = "var(--accent-green)";

  updateVisionBanner();
  renderSquadQuickBar();
  renderBoard();
  updateCameraToSpectated();

  if (state.validMoves.length === 0) {
    addLog(`⏭️ Your ${PIECE_DEFS[myPiece.type].name} has nowhere to move — Turn skipped!`, "log-sys");
    state.selectedPieceId = null;
    state.botTimeoutId = setTimeout(() => advanceSquad5Turn(), 450);
  }
}

function checkSquad5RoundEnd() {
  const pAlive = state.pieces.filter(p => p.owner === "player").length;
  const bAlive = state.pieces.filter(p => p.owner === "bot").length;
  if (bAlive === 0 && pAlive === 0) { endRound("tie"); return true; }
  if (bAlive === 0) { endRound("win"); return true; }
  if (pAlive === 0) { endRound("loss"); return true; }
  if (typeof isOneVsOneNonQueenStalemate === "function" && isOneVsOneNonQueenStalemate()) {
    addLog("🤝 1v1 Endgame (No Queens & No Immediate Retake) — Automatic Tactical Tie!", "log-sys");
    endRound("tie");
    return true;
  }
  if (!state.mods.infinite && state.turnCount > 45) {
    addLog("⏱️ 45-move limit reached! Tactical Tie.", "log-sys");
    endRound("tie");
    return true;
  }
  return false;
}

function advanceSquad5Turn() {
  if (!squad5.active || state.phase !== "play") return;
  if (checkSquad5RoundEnd()) return;

  const aliveCount = state.pieces.length;
  squad5.turnsTakenInCycle++;
  if (squad5.turnsTakenInCycle >= Math.max(1, aliveCount)) {
    squad5.turnsTakenInCycle = 0;
    state.turnCount++;
    document.getElementById("move-counter").textContent = state.mods.infinite ? `Cycle ${state.turnCount} / ∞` : `Cycle ${state.turnCount} / 45`;
    if (checkSquad5RoundEnd()) return;
  }

  for (let step = 1; step <= squad5.turnQueue.length; step++) {
    const nextIdx = (squad5.turnIdx + step) % squad5.turnQueue.length;
    const member = squad5.turnQueue[nextIdx];
    const alivePiece = state.pieces.find(p => p.id === member.pieceId);
    if (!alivePiece) continue;

    squad5.turnIdx = nextIdx;

    if (member.persona === "player") {
      tickSquad5Highlights("player");

      const legalMoves = getValidMoves(alivePiece);
      state.spectatedPieceId = alivePiece.id;

      if (legalMoves.length === 0) {
        state.turn = "bot";
        state.selectedPieceId = null;
        state.validMoves = [];
        document.getElementById("turn-indicator").textContent = "NO MOVES — SKIPPING...";
        document.getElementById("turn-indicator").style.color = "var(--accent-t)";
        addLog(`⏭️ Your ${PIECE_DEFS[alivePiece.type].name} has nowhere to move — Turn skipped!`, "log-sys");
        renderSquadQuickBar();
        renderBoard();
        updateCameraToSpectated();
        state.botTimeoutId = setTimeout(() => advanceSquad5Turn(), 550);
        return;
      }

      state.turn = "player";
      state.selectedPieceId = alivePiece.id;
      state.validMoves = legalMoves;
      document.getElementById("turn-indicator").textContent = "YOUR PIECE'S TURN";
      document.getElementById("turn-indicator").style.color = "var(--accent-green)";
      renderSquadQuickBar();
      renderBoard();
      updateCameraToSpectated();
      return;
    }

    if (member.side === "ally") {
      tickSquad5Highlights("ally");
    }

    state.turn = "bot";
    const playerAlive = Boolean(getMySquad5Piece());
    document.getElementById("turn-indicator").textContent = playerAlive
      ? `${member.label.toUpperCase()}...`
      : `⚡ FAST SPECTATE: ${member.label.toUpperCase()}...`;
    document.getElementById("turn-indicator").style.color = member.side === "ally" ? "var(--accent-ct)" : "var(--accent-t)";

    const thinkDelayMs = !playerAlive
      ? (350 + Math.floor(Math.random() * 400))
      : (member.persona === "lilbro"
          ? 300 + Math.floor(Math.random() * 700)
          : member.persona === "ptyr"
            ? 1000 + Math.floor(Math.random() * 3001)
            : 200 + Math.floor(Math.random() * 2801));

    state.botTimeoutId = setTimeout(() => executeSquad5BotTurn(member, alivePiece), thinkDelayMs);
    return;
  }
}

function buildAttackGridForOwner(attackerOwner) {
  const attacked = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  for (const p of state.pieces) {
    if (p.owner !== attackerOwner) continue;
    if (p.type === "pawn") {
      for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
        const nr = p.r + dr, nc = p.c + dc;
        if (inBounds(nr, nc) && !state.walls[nr][nc] && !attacked[nr][nc]) attacked[nr][nc] = p;
      }
      continue;
    }
    for (const m of getValidMoves(p)) {
      if (!attacked[m.r][m.c]) attacked[m.r][m.c] = p;
    }
  }
  return attacked;
}

function executeSquad5BotTurn(member, piece) {
  if (!squad5.active || state.phase !== "play") return;
  const moves = getValidMoves(piece);
  if (moves.length === 0) {
    advanceSquad5Turn();
    return;
  }

  const isAlly = member.side === "ally";
  const myOwner = isAlly ? "player" : "bot";
  const oppOwner = isAlly ? "bot" : "player";
  const vis = computeVisibility(myOwner);
  const oppAttackGrid = buildAttackGridForOwner(oppOwner);

  let madeCallout = false;

  const attacker = oppAttackGrid[piece.r][piece.c];
  if (isAlly && attacker && vis[attacker.r][attacker.c]) {
    squad5.threatenedSquares.push({ r: piece.r, c: piece.c, turnsLeft: 3, source: "ally" });
    addSquad5Ping(piece.r, piece.c, 3, "ally");
    addSquad5Arrow(attacker.r, attacker.c, piece.r, piece.c, 3);
    const line = pickCallout(member.persona, "threatened", { threatPiece: PIECE_DEFS[attacker.type].name });
    queueSquadMessage(member.label, line, true, false, 120);
    madeCallout = true;
  }

  const scoredMoves = [];
  for (const m of moves) {
    const target = getPieceAt(m.r, m.c);
    const canSee = target ? vis[target.r][target.c] : false;
    const defender = target && canSee ? oppAttackGrid[m.r][m.c] : null;
    let score = Math.random() * (member.persona === "mitten" ? 1.5 : 4.0);

    if (member.persona === "lilbro") {
      if (target && canSee) {
        score += 1000 + (PIECE_DEFS[target.type].cost + 1) * 10;
      }
      const forwardProgress = isAlly ? (BOARD_SIZE - 1 - m.r) : m.r;
      score += forwardProgress * 22;
      for (const ep of state.pieces) {
        if (ep.owner === oppOwner && vis[ep.r][ep.c]) {
          const dist = Math.hypot(m.r - ep.r, m.c - ep.c);
          score += Math.max(0, 14 - dist) * 8;
        }
      }
      scoredMoves.push({ move: m, target, canSee, defender, score });
      continue;
    }

    if (target && canSee) {
      const tVal = (PIECE_DEFS[target.type].cost + 3) * 14;
      const myVal = (PIECE_DEFS[piece.type].cost + 2) * 10;
      if (member.persona === "ptyr") {
        score += defender ? (tVal - myVal * 0.45 + 14) : (tVal + 55);
      } else {
        score += defender ? (tVal - myVal * 0.85) : (tVal + 48);
      }
    }

    if (isAlly) {
      for (const ts of squad5.threatenedSquares) {
        if (Math.hypot(m.r - ts.r, m.c - ts.c) <= 2.2) {
          score += member.persona === "mitten" ? 38 : 20;
        }
      }
      if (member.persona === "mitten") {
        for (const ally of state.pieces) {
          if (ally.owner === "player" && ally.id !== piece.id && Math.hypot(m.r - ally.r, m.c - ally.c) <= 2.5) {
            score += 7;
          }
        }
      }
    }

    if (oppAttackGrid[m.r][m.c] && (!target || !canSee)) {
      score -= member.persona === "mitten" ? 36 : 14;
    }

    if (member.persona === "ptyr") {
      const forwardProgress = isAlly ? (BOARD_SIZE - 1 - m.r) : m.r;
      score += forwardProgress * 1.4;
    }
    score += (12 - (Math.abs(5.5 - m.r) + Math.abs(5.5 - m.c))) * 0.6;

    scoredMoves.push({ move: m, target, canSee, defender, score });
  }

  scoredMoves.sort((a, b) => b.score - a.score);

  const blunderRate = member.persona === "lilbro" ? 0 : (member.persona === "ptyr" ? 0.20 : 0.14);
  let bestAct = scoredMoves[0];
  if (scoredMoves.length > 1 && Math.random() < blunderRate) {
    const worstIdx = Math.max(1, scoredMoves.length - 1 - Math.floor(Math.random() * Math.min(2, scoredMoves.length - 1)));
    bestAct = scoredMoves[worstIdx];
  }

  const chosen = bestAct.move;
  const fromR = piece.r, fromC = piece.c;

  if (bestAct.target) {
    const victim = bestAct.target;
    state.pieces = state.pieces.filter(p => p.id !== victim.id);
    if (isAlly) squad5.allyWallets[member.slot] += 1;
    else squad5.enemyWallets[member.slot] += 1;

    const victimMember = squad5.members.find(m => m.pieceId === victim.id);
    if (victimMember && victimMember.side === "ally" && victimMember.persona !== "player") {
      addSquad5Ping(victim.r, victim.c, 3, "ally");
      const deadLine = pickCallout(victimMember.persona, "dead");
      queueSquadMessage(victimMember.label, deadLine, true, false, 240);
      madeCallout = true;
    } else if (victimMember && victimMember.side === "enemy") {
      const taunt = pickCallout(victimMember.persona, "enemyTaunt", { piece: PIECE_DEFS[victim.type].name });
      queueSquadMessage(victimMember.label, taunt, false, true, 300);
    }

    const hist = (victim.owner === "player" ? state.playerRosterHistory : state.botRosterHistory).find(h => h.id === victim.id);
    if (hist) { hist.alive = false; hist.deathR = victim.r; hist.deathC = victim.c; }
    addLog(`💥 ${member.label} (${PIECE_DEFS[piece.type].name}) eliminated ${PIECE_DEFS[victim.type].name} (+1 PT)!`, "log-kill");
  }

  piece.r = chosen.r;
  piece.c = chosen.c;
  squad5.threatenedSquares = squad5.threatenedSquares.filter(s => !(s.r === fromR && s.c === fromC));

  if (isAlly) {
    for (const nm of getValidMoves(piece)) {
      const spotted = getPieceAt(nm.r, nm.c);
      if (spotted && spotted.owner === "bot" && vis[spotted.r][spotted.c]) {
        const guard = oppAttackGrid[spotted.r][spotted.c];
        addSquad5Ping(spotted.r, spotted.c, 3, "ally");
        if (guard) {
          addSquad5Arrow(guard.r, guard.c, spotted.r, spotted.c, 3);
          const line = pickCallout(member.persona, "protected", {
            targettedPiece: PIECE_DEFS[spotted.type].name,
            protectingPiece: PIECE_DEFS[guard.type].name
          });
          queueSquadMessage(member.label, line, true, false, 180);
        } else {
          addSquad5Arrow(chosen.r, chosen.c, spotted.r, spotted.c, 3);
          const line = pickCallout(member.persona, "free", {
            targettedPiece: PIECE_DEFS[spotted.type].name
          });
          queueSquadMessage(member.label, line, true, false, 180);
        }
        madeCallout = true;
        break;
      }
    }

    if (!madeCallout && !bestAct.target && Math.random() < 0.22) {
      const idleLine = pickCallout(member.persona, "idle");
      if (idleLine) queueSquadMessage(member.label, idleLine, false, false, 200);
    }
  }

  if (!state.pieces.some(p => p.id === state.spectatedPieceId)) {
    const nextAlly = state.pieces.find(p => p.owner === "player");
    if (nextAlly) state.spectatedPieceId = nextAlly.id;
  }

  updateVisionBanner();
  renderSquadQuickBar();
  renderBoard();
  renderArrows();
  if (!getMySquad5Piece()) updateCameraToSpectated();

  advanceSquad5Turn();
}

document.addEventListener("DOMContentLoaded", () => {
  injectSquad5UI();
  setSquad5LayoutVisible(false);
  if (typeof renderCustomBotsRoster === "function") renderCustomBotsRoster();
  const grid = document.getElementById("board-grid");
  if (grid) {
    grid.addEventListener("contextmenu", e => {
      if (!squad5.active || state.phase !== "play") return;
      const cell = e.target.closest(".cell");
      if (!cell) return;
      const r = +cell.dataset.r, c = +cell.dataset.c;
      if (triggerPlayerEnemyPing(r, c)) {
        e.preventDefault();
        e.stopPropagation();
        state.rightDragStart = null;
        state.rightDragCurrent = null;
      }
    }, true);
  }
});

// Ensure normal 1v1 / Online / Puzzled games always hide the 5v5 Squad Comms panel
if (typeof startGame === "function") {
  const _s5StartGame = startGame;
  startGame = function(modeKey) {
    if (modeKey !== "squad5") {
      squad5.active = false;
      clearSquad5ChatTimers();
      setSquad5LayoutVisible(false);
    }
    return _s5StartGame(modeKey);
  };
}

const _s5RenderBoard = renderBoard;
renderBoard = function() {
  _s5RenderBoard();
  if (!squad5.active) return;
  const cells = document.querySelectorAll("#board-grid .cell");
  cells.forEach(cell => {
    const r = +cell.dataset.r, c = +cell.dataset.c;
    if (squad5.allyPings.some(p => p.r === r && p.c === c)) {
      cell.style.boxShadow = "inset 0 0 0 3px #3fb950";
      cell.style.backgroundColor = "rgba(63, 185, 80, 0.28)";
    }
  });
};

const _s5RenderArrows = renderArrows;
renderArrows = function() {
  _s5RenderArrows();
  if (!squad5.active || squad5.allyArrows.length === 0) return;
  const svg = document.getElementById("arrow-overlay");
  if (!svg) return;
  for (const a of squad5.allyArrows) {
    const x1 = a.fromC * 100 + 50, y1 = a.fromR * 100 + 50;
    const x2 = a.toC * 100 + 50, y2 = a.toR * 100 + 50;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    if (Math.hypot(x2 - x1, y2 - y1) < 10) continue;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1); line.setAttribute("y1", y1);
    line.setAttribute("x2", x2 - Math.cos(ang) * 27); line.setAttribute("y2", y2 - Math.sin(ang) * 27);
    line.setAttribute("stroke", "rgba(63, 185, 80, 0.85)");
    line.setAttribute("stroke-width", "16");
    line.setAttribute("stroke-linecap", "round");
    svg.appendChild(line);

    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("points", `${x2},${y2} ${x2 - 34 * Math.cos(ang - Math.PI / 6)},${y2 - 34 * Math.sin(ang - Math.PI / 6)} ${x2 - 34 * Math.cos(ang + Math.PI / 6)},${y2 - 34 * Math.sin(ang + Math.PI / 6)}`);
    poly.setAttribute("fill", "rgba(63, 185, 80, 0.85)");
    svg.appendChild(poly);
  }
};

const _s5HandleCellClick = handleCellClick;
handleCellClick = function(r, c) {
  if (!squad5.active) return _s5HandleCellClick(r, c);
  if (state.phase === "buy") {
    if (state.arrows.length > 0 || state.highlights.length > 0) clearAnnotations();
    deploySquad5PieceDirect(r, c);
    return;
  }
  if (state.phase !== "play" || state.turn !== "player") return;
  const myPiece = state.pieces.find(p => p.id === state.selectedPieceId && p.squadSlot === 0);
  if (!myPiece) return;

  const move = state.validMoves.find(m => m.r === r && m.c === c);
  if (move) {
    squad5.allyPings = squad5.allyPings.filter(p => p.source !== "player");
    squad5.threatenedSquares = squad5.threatenedSquares.filter(s => s.source !== "player");

    const target = getPieceAt(move.r, move.c);
    if (target) {
      state.pieces = state.pieces.filter(p => p.id !== target.id);
      squad5.allyWallets[0] += 1;
      const victimMember = squad5.members.find(m => m.pieceId === target.id);
      if (victimMember) {
        const taunt = pickCallout(victimMember.persona, "enemyTaunt", { piece: PIECE_DEFS[target.type].name });
        queueSquadMessage(victimMember.label, taunt, false, true, 300);
      }
      const hist = state.botRosterHistory.find(h => h.id === target.id);
      if (hist) { hist.alive = false; hist.deathR = target.r; hist.deathC = target.c; }
      addLog(`💥 You (${PIECE_DEFS[myPiece.type].name}) captured ${PIECE_DEFS[target.type].name} (+1 PT)!`, "log-kill");
    }
    myPiece.r = move.r;
    myPiece.c = move.c;
    state.validMoves = [];
    updateVisionBanner();
    renderSquadQuickBar();
    renderBoard();
    renderArrows();
    updateCameraToSpectated();
    advanceSquad5Turn();
  }
};

const _s5RenderShop = renderShop;
renderShop = function() {
  if (squad5.active) {
    renderSquad5BuyShop();
    renderSquad5BuySquadBar();
    return;
  }
  _s5RenderShop();
};

const _s5RefundPiece = refundPiece;
refundPiece = function(id) {
  if (squad5.active) {
    refundMySquad5Piece();
    return;
  }
  _s5RefundPiece(id);
};

const _s5ClearPurchases = clearPurchases;
clearPurchases = function() {
  if (squad5.active) {
    refundMySquad5Piece();
    return;
  }
  _s5ClearPurchases();
};

const _s5ConfirmBuyPhase = confirmBuyPhase;
confirmBuyPhase = function() {
  if (!squad5.active) return _s5ConfirmBuyPhase();
  if (!getMySquad5Piece() || squad5.alliesDeployedCount < 4) return;
  startSquad5Combat();
};

const _s5EndRound = endRound;
endRound = function(result) {
  if (!squad5.active) return _s5EndRound(result);
  clearTimers();
  clearSquad5ChatTimers();
  state.phase = "over";

  const allyShare = result === "win" ? 2 : result === "tie" ? 1 : 0;
  const enemyShare = result === "loss" ? 2 : result === "tie" ? 1 : 0;
  squad5.allyWallets = squad5.allyWallets.map(w => w + allyShare);
  squad5.enemyWallets = squad5.enemyWallets.map(w => w + enemyShare);
  state.playerPoints = squad5.allyWallets[0];

  if (result === "win") state.playerScore++;
  else if (result === "loss") state.botScore++;

  const mTitle = document.getElementById("modal-title");
  const mDesc = document.getElementById("modal-desc");
  const mBtn = document.getElementById("modal-btn");
  document.getElementById("modal-rewards-list").style.display = "none";

  const winTarget = Math.floor(state.maxRounds / 2) + 1;
  if (state.playerScore >= winTarget || state.botScore >= winTarget || state.currentRound >= state.maxRounds) {
    mTitle.textContent = state.playerScore > state.botScore ? "5v5 SQUAD VICTORY!" : "5v5 SQUAD DEFEAT!";
    mDesc.textContent = `Final Squad Score: ${state.playerScore} - ${state.botScore}`;
    mBtn.textContent = "Return to Mode Select";
    mBtn.onclick = () => {
      squad5.active = false;
      setSquad5LayoutVisible(false);
      exitToMenuClean();
    };
  } else {
    mTitle.textContent = result === "win" ? `ROUND WON! (+${allyShare} PT Split Each)` : result === "loss" ? "ROUND LOST (+0 Split)" : `TACTICAL TIE (+${allyShare} PT Each)`;
    mDesc.textContent = `Your Personal Wallet: ${state.playerPoints} PTS • Squad Score: ${state.playerScore} - ${state.botScore}`;
    mBtn.textContent = `Next Round Buy Phase`;
    mBtn.onclick = () => {
      document.getElementById("modal-overlay").style.display = "none";
      state.currentRound++;
      setupSquad5Round();
    };
  }
  document.getElementById("modal-overlay").style.display = "flex";
};

const _s5ReturnToMenu = returnToMenu;
returnToMenu = function() {
  if (squad5.active) {
    clearTimers();
    clearSquad5ChatTimers();
    squad5.active = false;
    setSquad5LayoutVisible(false);
    exitToMenuClean();
    return;
  }
  _s5ReturnToMenu();
};
