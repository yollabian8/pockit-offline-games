// ============================================================================
// POCKIT NEW HITS (15-18): Tap Match, Ludo, Escape, Metro Lines (Mini Metro)
// ============================================================================
(function () {
  const OS = window.PockitOS;
  function bi(en, zh) { return (OS.state && OS.state.lang === 'zh') ? zh : en; }

  // ==========================================================================
  // 15. TAP MATCH (Layered Fruit Triple-Match, 7-Slot Tray)
  // ==========================================================================
  OS.registerGame({
    id: 'tapmatch',
    title: 'Tap Match',
    icon: '🍓',
    cats: ['brain', 'arcade'],
    badge: 'NEW HIT',
    meta: '3-Tile Match Puzzle',
    desc: 'Tap uncovered fruit tiles to collect sets of 3 before your 7-slot tray fills up!',
    gradient: 'linear-gradient(135deg, #8e354a, #5c1f2e)',
    formatBest: function (v) { return 'Lv.' + v; },
    mount: function (root) {
      const FRUITS = ['🍉', '🍇', '🍓', '🍋', '🍑', '🍒', '🍊'];
      let diff = 'medium'; // easy | medium | hard
      let level = OS.getBest('tapmatch', 1) || 1;
      let tiles = [];
      let tray = [];
      let maxSlots = 7;
      let history = [];
      let over = false;
      let inGame = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';
      root.appendChild(wrap);

      function renderMenu() {
        inGame = false;
        const dIdx = diff === 'easy' ? 0 : (diff === 'medium' ? 1 : 2);
        const dColor = diff === 'easy' ? '#16a34a' : (diff === 'medium' ? '#f59e0b' : '#ef4444');
        const dLabel = diff === 'easy' ? bi('EASY', '简单') : (diff === 'medium' ? bi('MEDIUM', '中等') : bi('HARD', '困难'));
        wrap.innerHTML =
          '<div style="width:100%;max-width:348px;border-radius:18px;overflow:hidden;border:2px solid #8e354a;background:#fff5e3;box-shadow:0 8px 20px rgba(92,31,46,0.18);">' +
            '<div style="background:linear-gradient(180deg,#8d3749,#6f2637);color:#fff;padding:18px 16px 22px;text-align:center;">' +
              '<div style="font-size:1.5rem;font-weight:900;letter-spacing:0.5px;">TAP MATCH</div>' +
              '<div style="font-size:0.84rem;opacity:0.94;margin-top:6px;line-height:1.4;">' +
                bi('Tap uncovered fruit tiles to collect sets of 3 to clear. Your stack holds up to 7 cards — choose carefully!', '点击亮起的水果牌，凑齐 3 张相同自动消除！底部卡槽最多放 7 张。') +
              '</div>' +
            '</div>' +
            '<div style="padding:22px 18px 24px;text-align:center;">' +
              '<div style="font-size:1.4rem;font-weight:900;color:' + dColor + ';margin-bottom:10px;">' + dLabel + '</div>' +
              '<input id="tm-diff-rng" type="range" min="0" max="2" step="1" value="' + dIdx + '" style="width:82%;accent-color:' + dColor + ';margin-bottom:20px;cursor:pointer;" />' +
              '<button id="tm-play-btn" class="btn" style="width:100%;background:#f59e0b;color:#fff;border:none;padding:14px;font-size:1.15rem;font-weight:900;box-shadow:0 4px 0 #d97706;border-radius:14px;">' +
                '▶ ' + bi('PLAY · Level ' + level, '开始 · 第 ' + level + ' 关') +
              '</button>' +
            '</div>' +
          '</div>';
        wrap.querySelector('#tm-diff-rng').oninput = function (e) {
          const v = Number(e.target.value);
          diff = v === 0 ? 'easy' : (v === 1 ? 'medium' : 'hard');
          renderMenu();
        };
        wrap.querySelector('#tm-play-btn').onclick = function () { OS.sfx('tap'); startLevel(); };
      }

      function buildLevelTiles() {
        const typeCount = diff === 'easy' ? 3 : (diff === 'medium' ? 4 : 5);
        const setCount = (diff === 'easy' ? 6 : (diff === 'medium' ? 9 : 12)) + Math.min(4, Math.floor((level - 1) / 2));
        const pool = [];
        for (let s = 0; s < setCount; s++) {
          const f = FRUITS[s % typeCount];
          pool.push(f, f, f);
        }
        // Shuffle pool
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
        }
        // Arrange into clean overlapping 3D layers on a half-step grid (cols 0..6 in 0.5 units)
        const spots = [];
        // Layer 0 (base 4x4)
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) spots.push({ x: c * 2, y: r * 2, z: 0 });
        // Layer 1 (offset 3x3)
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) spots.push({ x: c * 2 + 1, y: r * 2 + 1, z: 1 });
        // Layer 2 (extra outer/top rows for higher counts)
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) spots.push({ x: c * 2, y: r * 2, z: 2 });
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) spots.push({ x: c * 2 + 1, y: r * 2 + 1, z: 3 });

        tiles = [];
        for (let i = 0; i < pool.length; i++) {
          const sp = spots[i % spots.length];
          tiles.push({
            id: i,
            emoji: pool[i],
            x: sp.x,
            y: sp.y,
            z: sp.z + Math.floor(i / spots.length) * 4,
            removed: false
          });
        }
      }

      function isBlocked(tile) {
        if (tile.removed) return true;
        return tiles.some(function (o) {
          if (o.removed || o.id === tile.id || o.z <= tile.z) return false;
          return Math.abs(o.x - tile.x) < 1.8 && Math.abs(o.y - tile.y) < 1.8;
        });
      }

      function startLevel() {
        inGame = true;
        over = false;
        maxSlots = 7;
        tray = [];
        history = [];
        buildLevelTiles();
        renderBoard();
      }

      function pickTile(id) {
        if (over) return;
        const t = tiles.find(function (x) { return x.id === id; });
        if (!t || t.removed || isBlocked(t)) return;
        if (tray.length >= maxSlots) return;

        history.push({ tileId: t.id, traySnap: tray.slice() });
        t.removed = true;

        // Group same fruits together inside tray
        const sameIdx = tray.findIndex(function (x) { return x.emoji === t.emoji; });
        if (sameIdx !== -1) {
          let insertAt = sameIdx + 1;
          while (insertAt < tray.length && tray[insertAt].emoji === t.emoji) insertAt++;
          tray.splice(insertAt, 0, { id: t.id, emoji: t.emoji });
        } else {
          tray.push({ id: t.id, emoji: t.emoji });
        }

        // Check for triple match
        const counts = {};
        tray.forEach(function (x) { counts[x.emoji] = (counts[x.emoji] || 0) + 1; });
        let matched = false;
        Object.keys(counts).forEach(function (k) {
          if (counts[k] >= 3) {
            let rem = 3;
            tray = tray.filter(function (x) {
              if (rem > 0 && x.emoji === k) { rem--; return false; }
              return true;
            });
            matched = true;
          }
        });
        OS.sfx(matched ? 'good' : 'tap');

        // Check win
        if (tiles.every(function (x) { return x.removed; }) && tray.length === 0) {
          over = true;
          level++;
          OS.recordWin('tapmatch', 55, level, 'max');
          renderBoard('win');
          return;
        }
        // Check tray full
        if (tray.length >= maxSlots) {
          over = true;
          OS.sfx('fail');
          renderBoard('lose');
          return;
        }
        renderBoard();
      }

      function renderBoard(status) {
        const remaining = tiles.filter(function (x) { return !x.removed; }).length;
        const unit = 32; // half-tile step in px
        const boardW = 8 * unit + 6;
        const boardH = 8 * unit + 6;

        let msgHtml = '';
        if (status === 'win') {
          msgHtml = '<div class="banner-note">🎉 ' + bi('Level Cleared! +55 🪙', '过关成功！+55 🪙') + ' <button class="btn btn-primary" id="tm-next" style="padding:4px 12px;margin-left:6px;">' + bi('Next Level ▶', '下一关 ▶') + '</button></div>';
        } else if (status === 'lose') {
          msgHtml = '<div class="banner-note" style="background:#fee2e2;color:#991b1b;">' + bi('Tray Full!', '卡槽满了！') + ' <button class="btn btn-reward" id="tm-slot-boost" style="padding:4px 10px;margin-left:6px;">+1 ' + bi('Slot', '卡槽') + '</button> <button class="btn btn-primary" id="tm-retry" style="padding:4px 10px;margin-left:4px;">' + bi('Retry', '重来') + '</button></div>';
        }

        wrap.innerHTML =
          '<div class="hud" style="flex-wrap:nowrap;gap:5px;width:100%;max-width:348px;">' +
            '<div class="stat" style="min-width:52px;padding:4px 8px;"><div class="stat-lbl">LV</div><div class="stat-num" style="font-size:0.95rem;">' + level + '</div></div>' +
            '<div class="stat" style="min-width:52px;padding:4px 8px;"><div class="stat-lbl">LEFT</div><div class="stat-num" style="font-size:0.95rem;">' + remaining + '</div></div>' +
            '<button class="btn" id="tm-undo" style="padding:7px 9px;font-size:0.78rem;white-space:nowrap;">↩️ ' + bi('Undo', '撤回') + '</button>' +
            '<button class="btn btn-reward" id="tm-shuf" style="padding:7px 9px;font-size:0.78rem;white-space:nowrap;">🔀 ' + bi('Shuffle', '洗牌') + '</button>' +
            '<button class="btn" id="tm-menu" style="padding:7px 9px;font-size:0.85rem;">⚙️</button>' +
          '</div>' +
          msgHtml +
          '<div style="width:100%;max-width:348px;background:linear-gradient(180deg,#7b2f41,#5d2130);border-radius:18px;padding:18px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:18px;box-shadow:inset 0 2px 10px rgba(0,0,0,0.22);">' +
            '<div id="tm-stage" style="position:relative;width:' + boardW + 'px;height:' + boardH + 'px;"></div>' +
            '<div id="tm-tray" style="display:flex;gap:4px;padding:6px;background:rgba(0,0,0,0.28);border-radius:12px;border:2px solid rgba(255,255,255,0.14);min-height:54px;"></div>' +
          '</div>';

        const stage = wrap.querySelector('#tm-stage');
        const sorted = tiles.filter(function (x) { return !x.removed; }).sort(function (a, b) {
          return a.z - b.z || a.y - b.y || a.x - b.x;
        });
        sorted.forEach(function (t) {
          const blk = isBlocked(t);
          const el = document.createElement('div');
          el.style.position = 'absolute';
          el.style.left = (t.x * unit + 3) + 'px';
          el.style.top = (t.y * unit + 3 - Math.min(t.z, 4) * 3) + 'px';
          el.style.width = (unit * 2 - 4) + 'px';
          el.style.height = (unit * 2 - 4) + 'px';
          el.style.borderRadius = '12px';
          el.style.display = 'grid';
          el.style.placeItems = 'center';
          el.style.fontSize = '1.85rem';
          el.style.background = blk ? '#9ca3af' : '#fffdf7';
          el.style.border = blk ? '2px solid #6b7280' : '2px solid #e7dcc8';
          el.style.boxShadow = blk ? '0 3px 0 #4b5563' : '0 4px 0 #cbbba0, 0 6px 10px rgba(0,0,0,0.28)';
          el.style.filter = blk ? 'brightness(0.72) grayscale(0.25)' : 'none';
          el.style.zIndex = String(10 + t.z);
          el.style.cursor = blk ? 'not-allowed' : 'pointer';
          el.textContent = t.emoji;
          if (!blk) {
            el.onclick = function () { pickTile(t.id); };
          }
          stage.appendChild(el);
        });

        const trayEl = wrap.querySelector('#tm-tray');
        const slotSize = maxSlots > 7 ? 36 : 40;
        for (let i = 0; i < maxSlots; i++) {
          const s = document.createElement('div');
          s.style.width = slotSize + 'px';
          s.style.height = slotSize + 'px';
          s.style.borderRadius = '9px';
          s.style.display = 'grid';
          s.style.placeItems = 'center';
          s.style.fontSize = '1.45rem';
          if (tray[i]) {
            s.style.background = '#fffdf7';
            s.style.boxShadow = '0 3px 0 #cbbba0';
            s.textContent = tray[i].emoji;
          } else {
            s.style.background = 'rgba(255,255,255,0.12)';
          }
          trayEl.appendChild(s);
        }

        wrap.querySelector('#tm-undo').onclick = function () {
          if (!history.length || over) return;
          const prev = history.pop();
          const t = tiles.find(function (x) { return x.id === prev.tileId; });
          if (t) t.removed = false;
          tray = prev.traySnap;
          OS.sfx('tap');
          renderBoard();
        };
        wrap.querySelector('#tm-shuf').onclick = function () {
          if (over) return;
          OS.promptBoost(bi('Shuffle Remaining Tiles', '洗牌重排水果'), 40, function () {
            const rem = tiles.filter(function (x) { return !x.removed; });
            const emojis = rem.map(function (x) { return x.emoji; });
            for (let i = emojis.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const tmp = emojis[i]; emojis[i] = emojis[j]; emojis[j] = tmp;
            }
            rem.forEach(function (x, i) { x.emoji = emojis[i]; });
            renderBoard();
          });
        };
        wrap.querySelector('#tm-menu').onclick = renderMenu;
        const nb = wrap.querySelector('#tm-next');
        if (nb) nb.onclick = function () { OS.maybeShowInterstitial('tapmatch_next', startLevel); };
        const rt = wrap.querySelector('#tm-retry');
        if (rt) rt.onclick = startLevel;
        const sb = wrap.querySelector('#tm-slot-boost');
        if (sb) sb.onclick = function () {
          if (maxSlots >= 8) { startLevel(); return; }
          OS.promptBoost(bi('+1 Extra Slot', '+1 额外卡槽'), 50, function () {
            maxSlots = 8; over = false; renderBoard();
          });
        };
      }

      renderMenu();
    }
  });

  // ==========================================================================
  // 16. LUDO (Classic Dice Race — Play vs. Bot or Pass-and-Play Friend!)
  // ==========================================================================
  OS.registerGame({
    id: 'ludo',
    title: 'Ludo',
    icon: '🎲',
    cats: ['2p', 'brain'],
    badge: '2 PLAYER',
    meta: 'Dice Race Classic',
    desc: 'Roll a 6 to launch tokens, capture rivals, and race all tokens home first!',
    gradient: 'linear-gradient(135deg, #0d6f8b, #083e54)',
    formatBest: function (v) { return v + ' Wins'; },
    mount: function (root) {
      // Standard 52-cell ring coordinates on 15x15 grid (0-indexed row, col)
      const RING = [
        [6,1],[6,2],[6,3],[6,4],[6,5],
        [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
        [0,7],
        [0,8],[1,8],[2,8],[3,8],[4,8],[5,8],
        [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
        [7,14],
        [8,14],[8,13],[8,12],[8,11],[8,10],[8,9],
        [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
        [14,7],
        [14,6],[13,6],[12,6],[11,6],[10,6],[9,6],
        [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
        [7,0],[6,0]
      ];
      const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
      // 2-player opposite corners for snappy flight matches: Red (bottom-left/left-top) vs Yellow (right-bottom)
      const PLAYERS = [
        { name: 'RED', color: '#ef4444', light: '#fee2e2', startIdx: 0, homeCol: [[7,1],[7,2],[7,3],[7,4],[7,5]], yard: [[1,1],[1,4]] },
        { name: 'YELLOW', color: '#eab308', light: '#fef9c3', startIdx: 26, homeCol: [[7,13],[7,12],[7,11],[7,10],[7,9]], yard: [[10,10],[10,13]] }
      ];

      let mode = 'bot'; // 'bot' | 'friend'
      let diff = 1; // 0 easy, 1 medium, 2 hard
      let turn = 0; // 0 RED, 1 YELLOW
      let dieVal = 6;
      let phase = 'roll'; // 'roll' | 'move' | 'over'
      let tokens = [[ -1, -1 ], [ -1, -1 ]]; // -1 yard, 0..50 ring offset, 51..55 home stretch, 56 finished
      let msg = '';
      let botTimer = null;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';
      root.appendChild(wrap);

      function renderMenu() {
        clearTimeout(botTimer);
        const dLabel = diff === 0 ? bi('EASY', '简单') : (diff === 1 ? bi('MEDIUM', '中等') : bi('HARD', '困难'));
        const dCol = diff === 0 ? '#16a34a' : (diff === 1 ? '#f59e0b' : '#ef4444');
        wrap.innerHTML =
          '<div style="width:100%;max-width:348px;border-radius:18px;overflow:hidden;border:2px solid #0d6f8b;background:#fff5e3;box-shadow:0 8px 20px rgba(8,62,84,0.18);">' +
            '<div style="background:linear-gradient(180deg,#0f6f8e,#094458);color:#fff;padding:18px 16px 22px;text-align:center;">' +
              '<div style="font-size:1.55rem;font-weight:900;">LUDO</div>' +
              '<div style="font-size:0.84rem;opacity:0.94;margin-top:6px;line-height:1.4;">' +
                bi('Roll a 6 to launch a token! Race both tokens around the board and into the center. Land on rivals to send them back!', '掷出 6 出发！绕棋盘一圈先让 2 枚棋子抵达终点获胜，撞飞对手棋子！') +
              '</div>' +
            '</div>' +
            '<div style="padding:20px 18px 22px;text-align:center;">' +
              '<div style="font-size:1.35rem;font-weight:900;color:' + dCol + ';margin-bottom:8px;">' + dLabel + '</div>' +
              '<input id="ld-diff" type="range" min="0" max="2" step="1" value="' + diff + '" style="width:80%;accent-color:' + dCol + ';margin-bottom:18px;" />' +
              '<button id="ld-bot" class="btn" style="width:100%;background:#f59e0b;color:#fff;border:none;padding:13px;font-size:1.08rem;font-weight:900;box-shadow:0 4px 0 #d97706;border-radius:14px;margin-bottom:10px;">🤖 ' + bi('PLAY VS. BOT', '人机对战') + '</button>' +
              '<button id="ld-frd" class="btn" style="width:100%;background:#8c5591;color:#fff;border:none;padding:13px;font-size:1.08rem;font-weight:900;box-shadow:0 4px 0 #6f3f74;border-radius:14px;">👥 ' + bi('PLAY VS. FRIEND', '同机双人') + '</button>' +
            '</div>' +
          '</div>';
        wrap.querySelector('#ld-diff').oninput = function (e) { diff = Number(e.target.value); renderMenu(); };
        wrap.querySelector('#ld-bot').onclick = function () { mode = 'bot'; startMatch(); };
        wrap.querySelector('#ld-frd').onclick = function () { mode = 'friend'; startMatch(); };
      }

      function startMatch() {
        clearTimeout(botTimer);
        turn = 0; dieVal = 6; phase = 'roll';
        tokens = [[-1, -1], [-1, -1]];
        msg = bi('RED’s turn — Roll the dice!', '红方回合 — 点击掷骰子！');
        OS.sfx('tap');
        renderGame();
      }

      function posToRC(pIdx, step) {
        if (step === -1) return null;
        if (step >= 56) return [7, 7];
        if (step >= 51) return PLAYERS[pIdx].homeCol[step - 51];
        const ringIdx = (PLAYERS[pIdx].startIdx + step) % 52;
        return RING[ringIdx];
      }

      function ringIndexOf(pIdx, step) {
        if (step < 0 || step >= 51) return -1;
        return (PLAYERS[pIdx].startIdx + step) % 52;
      }

      function movableIndices(pIdx, d) {
        const res = [];
        for (let i = 0; i < 2; i++) {
          const st = tokens[pIdx][i];
          if (st === 56) continue;
          if (st === -1) { if (d === 6) res.push(i); }
          else if (st + d <= 56) res.push(i);
        }
        return res;
      }

      function doRoll() {
        if (phase !== 'roll') return;
        dieVal = Math.floor(Math.random() * 6) + 1;
        // Slight boost when both tokens stuck in yard on Easy
        if (diff === 0 && turn === 0 && tokens[0].every(function (x) { return x === -1; }) && Math.random() < 0.35) dieVal = 6;
        OS.sfx('tap');
        const moves = movableIndices(turn, dieVal);
        if (!moves.length) {
          msg = PLAYERS[turn].name + ' rolled ' + dieVal + ' — ' + bi('No moves!', '无棋可走');
          turn = 1 - turn;
          phase = 'roll';
          renderGame();
          maybeBot();
          return;
        }
        phase = 'move';
        msg = PLAYERS[turn].name + ' rolled ' + dieVal + ' — ' + bi('Tap a glowing token!', '点击发光棋子！');
        renderGame();
        if (mode === 'bot' && turn === 1) {
          botTimer = setTimeout(function () {
            const pick = chooseBotMove(moves, dieVal);
            moveToken(pick);
          }, 550);
        } else if (moves.length === 1) {
          // Auto-move only legal option after brief delay for smooth mobile feel
          botTimer = setTimeout(function () { moveToken(moves[0]); }, 380);
        }
      }

      function chooseBotMove(moves, d) {
        if (diff === 0) return moves[Math.floor(Math.random() * moves.length)];
        let best = moves[0], bestScore = -999;
        moves.forEach(function (idx) {
          const cur = tokens[1][idx];
          const next = cur === -1 ? 0 : cur + d;
          let sc = next;
          if (cur === -1) sc += 30;
          if (next === 56) sc += 100;
          const rIdx = ringIndexOf(1, next);
          if (rIdx >= 0 && !SAFE.has(rIdx)) {
            if (tokens[0].some(function (os) { return ringIndexOf(0, os) === rIdx; })) sc += 80;
          }
          if (sc > bestScore) { bestScore = sc; best = idx; }
        });
        return best;
      }

      function moveToken(tIdx) {
        if (phase !== 'move') return;
        const moves = movableIndices(turn, dieVal);
        if (moves.indexOf(tIdx) === -1) return;

        const cur = tokens[turn][tIdx];
        const next = cur === -1 ? 0 : cur + dieVal;
        tokens[turn][tIdx] = next;

        let captured = false;
        const opp = 1 - turn;
        const rIdx = ringIndexOf(turn, next);
        if (rIdx >= 0 && !SAFE.has(rIdx)) {
          for (let oi = 0; oi < 2; oi++) {
            if (ringIndexOf(opp, tokens[opp][oi]) === rIdx) {
              tokens[opp][oi] = -1;
              captured = true;
            }
          }
        }
        OS.sfx(captured || next === 56 ? 'win' : 'good');

        if (tokens[turn].every(function (x) { return x === 56; })) {
          phase = 'over';
          if (turn === 0) {
            const w = (OS.getBest('ludo', 0) || 0) + 1;
            OS.recordWin('ludo', 65, w, 'max');
          }
          msg = '🎉 ' + PLAYERS[turn].name + ' ' + bi('WINS!', '获胜！');
          renderGame();
          return;
        }

        if (dieVal === 6 || captured) {
          msg = PLAYERS[turn].name + (captured ? bi(' Captured! Bonus roll!', ' 撞飞对手！再掷一次！') : bi(' rolled 6! Roll again!', ' 掷出 6！再掷一次！'));
        } else {
          turn = opp;
          msg = PLAYERS[turn].name + bi('’s turn — Roll!', ' 回合 — 掷骰子！');
        }
        phase = 'roll';
        renderGame();
        maybeBot();
      }

      function maybeBot() {
        if (mode === 'bot' && turn === 1 && phase === 'roll') {
          botTimer = setTimeout(doRoll, 650);
        }
      }

      function renderGame() {
        const diceFaces = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        const moves = phase === 'move' ? movableIndices(turn, dieVal) : [];

        let cellsHtml = '';
        for (let r = 0; r < 15; r++) {
          for (let c = 0; c < 15; c++) {
            let bg = '#ffffff';
            let border = '0.5px solid #cbd5e1';
            let txt = '';
            // 4 yards
            if (r < 6 && c < 6) { bg = '#fecaca'; border = 'none'; }
            else if (r < 6 && c > 8) { bg = '#bbf7d0'; border = 'none'; }
            else if (r > 8 && c < 6) { bg = '#bfdbfe'; border = 'none'; }
            else if (r > 8 && c > 8) { bg = '#fef08a'; border = 'none'; }
            // Home center
            else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
              bg = (r === 7 && c === 7) ? '#f59e0b' : '#f8fafc';
              if (r === 7 && c === 7) txt = '🏁';
            }
            // Colored home stretches
            if (r === 7 && c >= 1 && c <= 5) bg = '#fca5a5';
            if (r === 7 && c >= 9 && c <= 13) bg = '#fde047';
            if (c === 7 && r >= 1 && r <= 5) bg = '#86efac';
            if (c === 7 && r >= 9 && r <= 13) bg = '#93c5fd';
            // Start squares
            if (r === 6 && c === 1) { bg = '#ef4444'; txt = '★'; }
            if (r === 8 && c === 13) { bg = '#eab308'; txt = '★'; }
            if (r === 1 && c === 8) bg = '#22c55e';
            if (r === 13 && c === 6) bg = '#3b82f6';

            cellsHtml += '<div style="background:' + bg + ';border:' + border + ';display:grid;place-items:center;font-size:0.65rem;color:#fff;">' + txt + '</div>';
          }
        }

        const pCol = PLAYERS[turn].color;
        wrap.innerHTML =
          '<div class="hud">' +
            '<div class="stat" style="border:2px solid ' + pCol + ';"><div class="stat-lbl">TURN</div><div class="stat-num" style="color:' + pCol + ';">' + PLAYERS[turn].name + '</div></div>' +
            '<button class="btn" id="ld-roll" style="font-size:1.35rem;padding:6px 16px;background:' + (phase === 'roll' ? pCol : '#e2e8f0') + ';color:' + (phase === 'roll' ? '#fff' : '#64748b') + ';">' + diceFaces[dieVal] + ' ' + bi('ROLL', '掷骰') + '</button>' +
            '<button class="btn btn-primary" id="ld-menu">⚙️</button>' +
          '</div>' +
          '<div class="banner-note">' + msg + '</div>' +
          '<div id="ld-board" style="position:relative;width:min(336px,92vw);height:min(336px,92vw);display:grid;grid-template-columns:repeat(15,1fr);grid-template-rows:repeat(15,1fr);border:3px solid #0f172a;border-radius:10px;overflow:hidden;background:#fff;">' +
            cellsHtml +
          '</div>' +
          (phase === 'over' ? '<button class="btn btn-primary" id="ld-again">' + bi('Play Again', '再来一局') + '</button>' : '');

        // Overlay tokens
        const board = wrap.querySelector('#ld-board');
        const cellPct = 100 / 15;
        PLAYERS.forEach(function (pl, pIdx) {
          tokens[pIdx].forEach(function (step, tIdx) {
            const rc = step === -1 ? pl.yard[tIdx] : posToRC(pIdx, step);
            if (!rc) return;
            const canMove = pIdx === turn && phase === 'move' && moves.indexOf(tIdx) !== -1;
            const tok = document.createElement('div');
            tok.style.position = 'absolute';
            tok.style.left = ((rc[1] + 0.5) * cellPct) + '%';
            tok.style.top = ((rc[0] + 0.5) * cellPct) + '%';
            tok.style.transform = 'translate(-50%,-50%)';
            tok.style.width = '18px';
            tok.style.height = '18px';
            tok.style.borderRadius = '50%';
            tok.style.background = pl.color;
            tok.style.border = canMove ? '3px solid #0f172a' : '2px solid #ffffff';
            tok.style.boxShadow = canMove ? '0 0 0 3px #fde047, 0 2px 6px rgba(0,0,0,0.4)' : '0 2px 4px rgba(0,0,0,0.35)';
            tok.style.zIndex = canMove ? '30' : '15';
            tok.style.cursor = canMove ? 'pointer' : 'default';
            if (canMove && !(mode === 'bot' && turn === 1)) {
              tok.onclick = function () { clearTimeout(botTimer); moveToken(tIdx); };
            }
            board.appendChild(tok);
          });
        });

        wrap.querySelector('#ld-roll').onclick = function () {
          if (mode === 'bot' && turn === 1) return;
          doRoll();
        };
        wrap.querySelector('#ld-menu').onclick = renderMenu;
        const ag = wrap.querySelector('#ld-again');
        if (ag) ag.onclick = function () { OS.maybeShowInterstitial('ludo_next', startMatch); };
      }

      renderMenu();
      return function () { clearTimeout(botTimer); };
    }
  });

  // ==========================================================================
  // 17. ESCAPE (Rush Hour Truck Sliding Puzzle — 8 Verified Solvable Levels!)
  // ==========================================================================
  OS.registerGame({
    id: 'escape',
    title: 'Escape',
    icon: '🚚',
    cats: ['brain'],
    badge: 'POPULAR',
    meta: 'Slide the Red Truck Out',
    desc: 'Slide blocking pickups and vans out of the lot so the red truck escapes right!',
    gradient: 'linear-gradient(135deg, #6b3f2e, #3e2723)',
    formatBest: function (v) { return 'Lv.' + v; },
    mount: function (root) {
      // Each car: { id, r, c, len, dir: 'h'|'v', hero?: true }
      const LEVELS = [
        [ {id:'R',r:2,c:0,len:2,dir:'h',hero:true}, {id:'a',r:1,c:2,len:2,dir:'v'}, {id:'b',r:3,c:4,len:2,dir:'v'}, {id:'c',r:0,c:3,len:2,dir:'h'} ],
        [ {id:'R',r:2,c:0,len:2,dir:'h',hero:true}, {id:'a',r:0,c:2,len:3,dir:'v'}, {id:'b',r:2,c:4,len:2,dir:'v'}, {id:'c',r:3,c:0,len:2,dir:'h'}, {id:'d',r:4,c:3,len:2,dir:'h'} ],
        [ {id:'R',r:2,c:1,len:2,dir:'h',hero:true}, {id:'a',r:1,c:3,len:2,dir:'v'}, {id:'b',r:1,c:5,len:3,dir:'v'}, {id:'c',r:0,c:0,len:2,dir:'h'}, {id:'d',r:3,c:0,len:3,dir:'h'}, {id:'e',r:4,c:3,len:2,dir:'v'} ],
        [ {id:'R',r:2,c:0,len:2,dir:'h',hero:true}, {id:'a',r:0,c:0,len:2,dir:'v'}, {id:'b',r:0,c:3,len:3,dir:'v'}, {id:'c',r:1,c:4,len:2,dir:'v'}, {id:'d',r:3,c:1,len:2,dir:'h'}, {id:'e',r:4,c:2,len:2,dir:'v'}, {id:'f',r:5,c:3,len:3,dir:'h'} ],
        [ {id:'R',r:2,c:1,len:2,dir:'h',hero:true}, {id:'a',r:0,c:0,len:3,dir:'v'}, {id:'b',r:0,c:2,len:2,dir:'h'}, {id:'c',r:1,c:3,len:2,dir:'v'}, {id:'d',r:2,c:5,len:2,dir:'v'}, {id:'e',r:3,c:1,len:2,dir:'v'}, {id:'f',r:4,c:2,len:3,dir:'h'}, {id:'g',r:5,c:0,len:2,dir:'h'} ],
        [ {id:'R',r:2,c:0,len:2,dir:'h',hero:true}, {id:'a',r:0,c:2,len:2,dir:'h'}, {id:'b',r:1,c:2,len:2,dir:'v'}, {id:'c',r:0,c:4,len:3,dir:'v'}, {id:'d',r:3,c:0,len:2,dir:'v'}, {id:'e',r:3,c:2,len:2,dir:'h'}, {id:'f',r:4,c:4,len:2,dir:'h'}, {id:'g',r:5,c:1,len:3,dir:'h'} ],
        [ {id:'R',r:2,c:0,len:2,dir:'h',hero:true}, {id:'a',r:0,c:1,len:2,dir:'h'}, {id:'b',r:0,c:3,len:3,dir:'v'}, {id:'c',r:1,c:2,len:2,dir:'v'}, {id:'d',r:2,c:4,len:3,dir:'v'}, {id:'e',r:3,c:0,len:2,dir:'v'}, {id:'f',r:4,c:1,len:2,dir:'h'}, {id:'g',r:5,c:3,len:3,dir:'h'} ],
        [ {id:'R',r:2,c:1,len:2,dir:'h',hero:true}, {id:'a',r:0,c:0,len:2,dir:'v'}, {id:'b',r:0,c:2,len:2,dir:'v'}, {id:'c',r:0,c:3,len:2,dir:'h'}, {id:'d',r:1,c:3,len:2,dir:'v'}, {id:'e',r:1,c:5,len:3,dir:'v'}, {id:'f',r:3,c:0,len:3,dir:'h'}, {id:'g',r:4,c:2,len:2,dir:'v'}, {id:'h',r:4,c:4,len:2,dir:'h'}, {id:'i',r:5,c:3,len:3,dir:'h'} ]
      ];

      let lvIdx = Math.min(LEVELS.length - 1, Math.max(0, (OS.getBest('escape', 1) || 1) - 1));
      let cars = [];
      let moves = 0;
      let hist = [];
      let won = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';
      root.appendChild(wrap);

      function loadLevel(i) {
        lvIdx = (i + LEVELS.length) % LEVELS.length;
        cars = LEVELS[lvIdx].map(function (x) { return Object.assign({}, x); });
        moves = 0; hist = []; won = false;
        render();
      }

      function occGrid(excludeId) {
        const g = Array.from({ length: 6 }, function () { return Array(6).fill(null); });
        cars.forEach(function (car) {
          if (car.id === excludeId) return;
          for (let k = 0; k < car.len; k++) {
            const rr = car.r + (car.dir === 'v' ? k : 0);
            const cc = car.c + (car.dir === 'h' ? k : 0);
            if (rr >= 0 && rr < 6 && cc >= 0 && cc < 6) g[rr][cc] = car.id;
          }
        });
        return g;
      }

      function slideCar(carId, delta) {
        if (won) return;
        const car = cars.find(function (x) { return x.id === carId; });
        if (!car || !delta) return;
        const step = delta > 0 ? 1 : -1;
        const g = occGrid(car.id);
        let moved = 0;
        const snap = cars.map(function (x) { return Object.assign({}, x); });
        for (let s = 0; s < Math.abs(delta); s++) {
          const nr = car.r + (car.dir === 'v' ? step : 0);
          const nc = car.c + (car.dir === 'h' ? step : 0);
          if (nr < 0 || nc < 0) break;
          if (car.dir === 'v' && nr + car.len > 6) break;
          if (car.dir === 'h' && nc + car.len > 6) break;
          let hit = false;
          for (let k = 0; k < car.len; k++) {
            const tr = nr + (car.dir === 'v' ? k : 0);
            const tc = nc + (car.dir === 'h' ? k : 0);
            if (g[tr][tc]) { hit = true; break; }
          }
          if (hit) break;
          car.r = nr; car.c = nc; moved++;
        }
        if (moved > 0) {
          hist.push(snap);
          moves++;
          OS.sfx('tap');
          if (car.hero && car.c + car.len === 6) {
            won = true;
            OS.recordWin('escape', 50, lvIdx + 2, 'max');
          }
          render();
        }
      }

      function render() {
        const size = Math.min(324, Math.floor(window.innerWidth * 0.86));
        const cell = size / 6;

        wrap.innerHTML =
          '<div class="hud">' +
            '<div class="stat"><div class="stat-lbl">LEVEL</div><div class="stat-num">' + (lvIdx + 1) + '/' + LEVELS.length + '</div></div>' +
            '<div class="stat"><div class="stat-lbl">MOVES</div><div class="stat-num">' + moves + '</div></div>' +
            '<button class="btn" id="es-undo">↩️ ' + bi('Undo', '撤回') + '</button>' +
            '<button class="btn btn-primary" id="es-rst">' + bi('Reset', '重来') + '</button>' +
          '</div>' +
          '<div class="howto-pill">' + bi('Slide cream trucks along their lane so the 🔴 Red Truck exits through >>>!', '沿车身方向拖动浅色货车，让 🔴 红色货车从右侧 >>> 出口开出！') + '</div>' +
          (won ? '<div class="banner-note">🎉 ' + bi('Escaped in ' + moves + ' moves! +50 🪙', moves + ' 步成功逃出！+50 🪙') + ' <button class="btn btn-primary" id="es-next" style="padding:4px 12px;margin-left:6px;">' + bi('Next ▶', '下一关 ▶') + '</button></div>' : '') +
          '<div style="position:relative;padding:10px;background:#5c3424;border-radius:16px;border:3px solid #3d2217;box-shadow:0 8px 20px rgba(0,0,0,0.22);">' +
            '<div id="es-board" style="position:relative;width:' + size + 'px;height:' + size + 'px;background:#8c5b3e;border-radius:10px;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(6,1fr);gap:2px;touch-action:none;"></div>' +
            '<div style="position:absolute;right:-4px;top:' + (10 + cell * 2) + 'px;height:' + cell + 'px;width:22px;background:#5c3424;display:grid;place-items:center;color:#fb923c;font-weight:900;font-size:0.9rem;border-radius:0 8px 8px 0;">»</div>' +
          '</div>';

        const b = wrap.querySelector('#es-board');
        for (let i = 0; i < 36; i++) {
          const sq = document.createElement('div');
          sq.style.background = '#754830';
          sq.style.borderRadius = '4px';
          b.appendChild(sq);
        }

        cars.forEach(function (car) {
          const el = document.createElement('div');
          el.style.position = 'absolute';
          el.style.left = (car.c * cell + 3) + 'px';
          el.style.top = (car.r * cell + 3) + 'px';
          el.style.width = ((car.dir === 'h' ? car.len * cell : cell) - 6) + 'px';
          el.style.height = ((car.dir === 'v' ? car.len * cell : cell) - 6) + 'px';
          el.style.borderRadius = '11px';
          el.style.background = car.hero
            ? 'linear-gradient(135deg,#ff5c6c,#dc2626)'
            : (car.len === 3 ? 'linear-gradient(135deg,#f5ead6,#d6c2a0)' : 'linear-gradient(135deg,#fff6e5,#e2cfaf)');
          el.style.border = car.hero ? '2.5px solid #7f1d1d' : '2px solid #5c3d2e';
          el.style.boxShadow = '0 4px 8px rgba(0,0,0,0.32), inset 0 2px 0 rgba(255,255,255,0.45)';
          el.style.display = 'flex';
          el.style.alignItems = 'center';
          el.style.justifyContent = 'center';
          el.style.fontWeight = '900';
          el.style.color = car.hero ? '#fff' : '#6b4f3a';
          el.style.fontSize = '1.05rem';
          el.style.cursor = car.dir === 'h' ? 'ew-resize' : 'ns-resize';
          el.style.touchAction = 'none';
          el.textContent = car.hero ? '▶' : (car.dir === 'h' ? '↔' : '↕');

          let sx = 0, sy = 0, active = false;
          el.onpointerdown = function (e) {
            sx = e.clientX; sy = e.clientY; active = true;
            try { el.setPointerCapture(e.pointerId); } catch (err) {}
          };
          el.onpointerup = function (e) {
            if (!active) return; active = false;
            const d = car.dir === 'h' ? (e.clientX - sx) : (e.clientY - sy);
            if (Math.abs(d) > 16) slideCar(car.id, Math.round(d / (cell * 0.72)) || (d > 0 ? 1 : -1));
            else slideCar(car.id, 1); // quick tap nudges forward (or falls back to backward)
          };
          b.appendChild(el);
        });

        wrap.querySelector('#es-undo').onclick = function () {
          if (!hist.length || won) return;
          cars = hist.pop(); moves = Math.max(0, moves - 1);
          OS.sfx('tap'); render();
        };
        wrap.querySelector('#es-rst').onclick = function () { loadLevel(lvIdx); };
        const nb = wrap.querySelector('#es-next');
        if (nb) nb.onclick = function () { OS.maybeShowInterstitial('escape_next', function () { loadLevel(lvIdx + 1); }); };
      }

      loadLevel(lvIdx);
    }
  });

  // ==========================================================================
  // 18. METRO LINES (Mini Metro Inspired Minimalist Transit Strategy!)
  // ==========================================================================
  OS.registerGame({
    id: 'metrolines',
    title: 'Metro Lines',
    icon: '🚇',
    cats: ['brain', 'arcade'],
    badge: 'NEW!',
    meta: 'Subway Line Builder',
    desc: 'Connect geometric stations with colored metro lines and keep commuters moving!',
    gradient: 'linear-gradient(135deg, #3b82f6, #0ea5e9)',
    formatBest: function (v) { return v + ' Served'; },
    mount: function (root) {
      const LINE_COLORS = ['#ef4444', '#2563eb', '#10b981', '#f59e0b'];
      const SHAPES = ['circle', 'triangle', 'square', 'diamond'];
      const W = 330, H = 360;

      let stations = [];
      let lines = [ [], [], [] ]; // array of station indices
      let trains = []; // { lineIdx, pos, dir, cap, onboard: [] }
      let activeLine = 0;
      let served = 0;
      let over = false;
      let tickIv = null;
      let elapsed = 0;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '9px';
      root.appendChild(wrap);

      function shapeSvg(sh, x, y, r, stroke, fill) {
        if (sh === 'circle') return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3"/>';
        if (sh === 'square') return '<rect x="' + (x - r) + '" y="' + (y - r) + '" width="' + (r * 2) + '" height="' + (r * 2) + '" rx="2" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3"/>';
        if (sh === 'triangle') return '<polygon points="' + x + ',' + (y - r - 2) + ' ' + (x - r - 2) + ',' + (y + r) + ' ' + (x + r + 2) + ',' + (y + r) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3"/>';
        return '<polygon points="' + x + ',' + (y - r - 2) + ' ' + (x + r + 2) + ',' + y + ' ' + x + ',' + (y + r + 2) + ' ' + (x - r - 2) + ',' + y + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3"/>';
      }

      function miniShape(sh, x, y) {
        if (sh === 'circle') return '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="#334155"/>';
        if (sh === 'square') return '<rect x="' + (x - 3.3) + '" y="' + (y - 3.3) + '" width="6.6" height="6.6" fill="#334155"/>';
        if (sh === 'triangle') return '<polygon points="' + x + ',' + (y - 4) + ' ' + (x - 4) + ',' + (y + 3.5) + ' ' + (x + 4) + ',' + (y + 3.5) + '" fill="#334155"/>';
        return '<polygon points="' + x + ',' + (y - 4) + ' ' + (x + 4) + ',' + y + ' ' + x + ',' + (y + 4) + ' ' + (x - 4) + ',' + y + '" fill="#334155"/>';
      }

      function initGame() {
        clearInterval(tickIv);
        served = 0; elapsed = 0; over = false; activeLine = 0;
        stations = [
          { x: 64,  y: 78,  shape: 'circle',   queue: ['triangle'], crowd: 0 },
          { x: 185, y: 66,  shape: 'triangle', queue: ['circle'],   crowd: 0 },
          { x: 268, y: 120, shape: 'square',   queue: ['circle'],   crowd: 0 },
          { x: 86,  y: 206, shape: 'circle',   queue: ['square'],   crowd: 0 },
          { x: 206, y: 244, shape: 'diamond',  queue: ['triangle'], crowd: 0 },
          { x: 274, y: 300, shape: 'circle',   queue: ['square'],   crowd: 0 }
        ];
        lines = [[0, 1, 2], [], []];
        trains = [{ lineIdx: 0, seg: 0, t: 0, dir: 1, cap: 5, onboard: [] }];
        render();
        tickIv = setInterval(stepSim, 90);
      }

      function addTrainForLine(lIdx) {
        if (!trains.some(function (tr) { return tr.lineIdx === lIdx; }) && lines[lIdx].length >= 2) {
          trains.push({ lineIdx: lIdx, seg: 0, t: 0, dir: 1, cap: 5, onboard: [] });
        }
      }

      function maybeSpawnStation() {
        if (stations.length >= 10) return;
        const candidates = [
          { x: 56, y: 306, shape: 'triangle' },
          { x: 138, y: 146, shape: 'square' },
          { x: 134, y: 294, shape: 'circle' },
          { x: 264, y: 48, shape: 'diamond' }
        ];
        const next = candidates[stations.length - 6];
        if (next) {
          stations.push({ x: next.x, y: next.y, shape: next.shape, queue: [], crowd: 0 });
          OS.sfx('good');
        }
      }

      function stepSim() {
        if (over) return;
        elapsed += 0.09;

        // Spawn new stations over time
        if (Math.floor(elapsed) === 18 && stations.length === 6) maybeSpawnStation();
        if (Math.floor(elapsed) === 40 && stations.length === 7) maybeSpawnStation();
        if (Math.floor(elapsed) === 65 && stations.length === 8) maybeSpawnStation();
        if (Math.floor(elapsed) === 95 && stations.length === 9) maybeSpawnStation();

        // Spawn waiting passengers gently
        if (Math.random() < 0.042) {
          const st = stations[Math.floor(Math.random() * stations.length)];
          const choices = stations.map(function (s) { return s.shape; }).filter(function (sh) { return sh !== st.shape; });
          if (st.queue.length < 7 && choices.length) {
            st.queue.push(choices[Math.floor(Math.random() * choices.length)]);
          }
        }

        // Crowding check
        stations.forEach(function (st) {
          if (st.queue.length >= 6) st.crowd += 0.09;
          else st.crowd = Math.max(0, st.crowd - 0.12);
          if (st.crowd >= 9) {
            over = true;
            clearInterval(tickIv);
            OS.sfx('fail');
            OS.recordScore('metrolines', served, 'max');
          }
        });

        // Advance trains
        trains.forEach(function (tr) {
          const ln = lines[tr.lineIdx];
          if (!ln || ln.length < 2) return;
          tr.t += 0.045 * tr.dir;
          if (tr.t >= 1 || tr.t <= 0) {
            const arrivedIdx = tr.t >= 1 ? ln[tr.seg + 1] : ln[tr.seg];
            const st = stations[arrivedIdx];
            // Drop off matching passengers
            const before = tr.onboard.length;
            tr.onboard = tr.onboard.filter(function (sh) { return sh !== st.shape; });
            const dropped = before - tr.onboard.length;
            if (dropped > 0) {
              served += dropped;
              OS.recordScore('metrolines', served, 'max');
              if (served % 20 === 0) OS.addCoins(20, served + ' Riders!');
            }
            // Pick up passengers whose destination shape is on this line
            const shapesOnLine = new Set(ln.map(function (si) { return stations[si].shape; }));
            const stay = [];
            st.queue.forEach(function (sh) {
              if (tr.onboard.length < tr.cap && shapesOnLine.has(sh) && sh !== st.shape) tr.onboard.push(sh);
              else stay.push(sh);
            });
            st.queue = stay;

            // Next segment
            if (tr.t >= 1) {
              if (tr.seg + 1 < ln.length - 1) { tr.seg++; tr.t = 0; }
              else { tr.t = 1; tr.dir = -1; }
            } else {
              if (tr.seg > 0) { tr.seg--; tr.t = 1; }
              else { tr.t = 0; tr.dir = 1; }
            }
          }
        });

        render();
      }

      function onTapStation(idx) {
        if (over) return;
        const ln = lines[activeLine];
        const pos = ln.indexOf(idx);
        if (pos === -1) {
          ln.push(idx);
          addTrainForLine(activeLine);
          OS.sfx('tap');
        } else if (ln.length > 1 && pos === ln.length - 1) {
          ln.pop();
          OS.sfx('tap');
        }
        render();
      }

      function render() {
        let svg = '';
        // Winding sky-blue river
        svg += '<path d="M-10,235 Q85,175 160,210 T340,145" fill="none" stroke="#bae6fd" stroke-width="40" stroke-linecap="round"/>';

        // Lines
        lines.forEach(function (ln, lIdx) {
          if (ln.length < 2) return;
          const pts = ln.map(function (si) { return stations[si].x + ',' + stations[si].y; }).join(' ');
          svg += '<polyline points="' + pts + '" fill="none" stroke="' + LINE_COLORS[lIdx] + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>';
        });

        // Trains
        trains.forEach(function (tr) {
          const ln = lines[tr.lineIdx];
          if (!ln || ln.length < 2) return;
          const a = stations[ln[tr.seg]], b = stations[ln[tr.seg + 1]];
          if (!a || !b) return;
          const x = a.x + (b.x - a.x) * tr.t;
          const y = a.y + (b.y - a.y) * tr.t;
          const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
          svg += '<g transform="translate(' + x + ',' + y + ') rotate(' + ang + ')">';
          svg += '<rect x="-12" y="-7" width="24" height="14" rx="4" fill="' + LINE_COLORS[tr.lineIdx] + '" stroke="#fff" stroke-width="1.5"/>';
          svg += '<text x="0" y="3.5" font-size="9" font-weight="900" fill="#fff" text-anchor="middle">' + tr.onboard.length + '</text>';
          svg += '</g>';
        });

        // Stations & queues
        stations.forEach(function (st, idx) {
          if (st.crowd > 0.2) {
            const pct = Math.min(1, st.crowd / 9);
            const rRing = 18;
            const circ = 2 * Math.PI * rRing;
            svg += '<circle cx="' + st.x + '" cy="' + st.y + '" r="' + rRing + '" fill="none" stroke="#ef4444" stroke-width="4" stroke-dasharray="' + (pct * circ) + ' ' + circ + '" transform="rotate(-90 ' + st.x + ' ' + st.y + ')"/>';
          }
          svg += '<g data-st-idx="' + idx + '" style="cursor:pointer;">';
          svg += shapeSvg(st.shape, st.x, st.y, 11, '#1e293b', '#ffffff');
          svg += '</g>';
          st.queue.forEach(function (sh, qi) {
            svg += miniShape(sh, st.x + 17 + (qi % 3) * 10, st.y - 8 + Math.floor(qi / 3) * 11);
          });
        });

        wrap.innerHTML =
          '<div class="hud">' +
            '<div class="stat"><div class="stat-lbl">RIDERS</div><div class="stat-num">' + served + '</div></div>' +
            '<div class="stat"><div class="stat-lbl">BEST</div><div class="stat-num">' + (OS.getBest('metrolines', served) || 0) + '</div></div>' +
            '<button class="btn btn-reward" id="mm-train">🚂 +1 ' + bi('Train', '列车') + '</button>' +
            '<button class="btn btn-primary" id="mm-rst">' + bi('Reset', '重开') + '</button>' +
          '</div>' +
          '<div class="howto-pill">' + bi('Pick a line color below, then tap stations to connect them! Red ring fills? Reroute or add a train!', '先选下方线路颜色，再依次点击站点连线！红色预警圈快满时加列车或扩线路！') + '</div>' +
          (over ? '<div class="banner-note" style="background:#fee2e2;color:#991b1b;">' + bi('Station Overcrowded! Riders served: ' + served, '站点拥挤！累计运送 ' + served + ' 人') + '</div>' : '') +
          '<svg id="mm-svg" viewBox="0 0 ' + W + ' ' + H + '" style="width:min(336px,92vw);height:auto;background:#f7f4ec;border:2.5px solid #334155;border-radius:16px;box-shadow:0 6px 18px rgba(0,0,0,0.12);">' + svg + '</svg>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            LINE_COLORS.slice(0, 3).map(function (c, i) {
              const sel = activeLine === i;
              return '<button data-line="' + i + '" style="width:46px;height:36px;border-radius:12px;background:' + c + ';color:#fff;font-weight:900;border:' + (sel ? '3px solid #0f172a' : '2px solid transparent') + ';box-shadow:' + (sel ? '0 0 0 2px #fde047' : 'none') + ';cursor:pointer;">L' + (i + 1) + '</button>';
            }).join('') +
            '<button class="btn" id="mm-clear" style="padding:7px 11px;">' + bi('Clear Line', '清空当前线') + '</button>' +
          '</div>';

        wrap.querySelectorAll('[data-st-idx]').forEach(function (el) {
          el.onclick = function () { onTapStation(Number(el.getAttribute('data-st-idx'))); };
        });
        wrap.querySelectorAll('[data-line]').forEach(function (el) {
          el.onclick = function () { activeLine = Number(el.getAttribute('data-line')); OS.sfx('tap'); render(); };
        });
        wrap.querySelector('#mm-clear').onclick = function () {
          lines[activeLine] = [];
          trains = trains.filter(function (tr) { return tr.lineIdx !== activeLine; });
          OS.sfx('tap'); render();
        };
        wrap.querySelector('#mm-train').onclick = function () {
          if (!lines[activeLine].length || lines[activeLine].length < 2) { OS.toast(bi('Connect 2+ stations first!', '先连至少 2 个站！')); return; }
          OS.promptBoost(bi('+1 Extra Metro Train', '+1 辆地铁列车'), 45, function () {
            trains.push({ lineIdx: activeLine, seg: 0, t: 0.5, dir: -1, cap: 6, onboard: [] });
            render();
          });
        };
        wrap.querySelector('#mm-rst').onclick = initGame;
      }

      initGame();
      return function () { clearInterval(tickIv); };
    }
  });
})();
