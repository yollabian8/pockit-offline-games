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

  // ==========================================================================
  // 19. SLIME SWALLOW (Original Cozy Jelly Swallow .io — Offline + AI Rivals)
  // ==========================================================================
  OS.registerGame({
    id: 'slimeswallow',
    title: 'Slime Swallow',
    icon: '💧',
    cats: ['arcade', 'brain'],
    badge: 'NEW HIT',
    meta: 'Cozy Swallow .io',
    desc: 'Swallow fruits, outgrow rival slimes & dominate the meadow before time runs out!',
    gradient: 'linear-gradient(135deg, #6366f1, #38bdf8)',
    formatBest: function (v) { return (v / 100).toFixed(2) + 'm'; },
    mount: function (root) {
      const WORLD_W = 1480;
      const WORLD_H = 1480;
      const ROUND_SEC = 120;
      const SKIN_KEY = 'pockit_slime_skins_v1';

      const SKINS = [
        { id: 'berry',  nameEn: 'Berry',  nameZh: '蓝莓冻', body: '#6366f1', inner: '#a5b4fc', rim: '#3730a3', cheek: '#f472b6', cost: 0 },
        { id: 'matcha', nameEn: 'Matcha', nameZh: '抹茶冻', body: '#22c55e', inner: '#bbf7d0', rim: '#15803d', cheek: '#fda4af', cost: 0 },
        { id: 'peach',  nameEn: 'Peach',  nameZh: '蜜桃冻', body: '#fb7185', inner: '#fecdd3', rim: '#be123c', cheek: '#fef08a', cost: 120 },
        { id: 'galaxy', nameEn: 'Galaxy', nameZh: '星空冻', body: '#7c3aed', inner: '#38bdf8', rim: '#4c1d95', cheek: '#fde047', cost: 180 }
      ];

      function loadSkinSave() {
        try {
          const raw = localStorage.getItem(SKIN_KEY);
          if (raw) return JSON.parse(raw);
        } catch (e) {}
        return { selected: 'berry', unlocked: { berry: true, matcha: true } };
      }
      function saveSkinSave(s) {
        try { localStorage.setItem(SKIN_KEY, JSON.stringify(s)); } catch (e) {}
      }
      const skinSave = loadSkinSave();
      let tempSkin = null;

      function getActiveSkin() {
        const id = tempSkin || skinSave.selected || 'berry';
        return SKINS.find(function (s) { return s.id === id; }) || SKINS[0];
      }

      const RIVAL_PALETTES = [
        { name: 'Mochi', body: '#f472b6', inner: '#fbcfe8', rim: '#be185d', cheek: '#fef08a' },
        { name: 'Boba',  body: '#f59e0b', inner: '#fde68a', rim: '#b45309', cheek: '#fb7185' },
        { name: 'Yuzu',  body: '#06b6d4', inner: '#a5f3fc', rim: '#0e7490', cheek: '#fda4af' },
        { name: 'Pip',   body: '#10b981', inner: '#a7f3d0', rim: '#047857', cheek: '#fca5a5' },
        { name: 'Taro',  body: '#a855f7', inner: '#e9d5ff', rim: '#6b21a8', cheek: '#fda4af' },
        { name: 'Sunny', body: '#fb923c', inner: '#fed7aa', rim: '#c2410c', cheek: '#f472b6' }
      ];

      const FOOD_TYPES = [
        { id: 'cherry',     tier: 1, minSize: 0.30, r: 9,  grow: 0.045, labelEn: 'Cherry',     labelZh: '樱桃' },
        { id: 'blueberry',  tier: 1, minSize: 0.30, r: 8,  grow: 0.040, labelEn: 'Berry',      labelZh: '蓝莓' },
        { id: 'strawberry', tier: 1, minSize: 0.34, r: 10, grow: 0.052, labelEn: 'Strawberry', labelZh: '草莓' },
        { id: 'orange',     tier: 2, minSize: 0.56, r: 14, grow: 0.072, labelEn: 'Orange',     labelZh: '橘子' },
        { id: 'lemon',      tier: 2, minSize: 0.62, r: 14, grow: 0.076, labelEn: 'Lemon',      labelZh: '柠檬' },
        { id: 'peach',      tier: 2, minSize: 0.70, r: 15, grow: 0.085, labelEn: 'Peach',      labelZh: '桃子' },
        { id: 'apple',      tier: 3, minSize: 0.88, r: 18, grow: 0.105, labelEn: 'Apple',      labelZh: '苹果' },
        { id: 'donut',      tier: 3, minSize: 0.98, r: 20, grow: 0.120, labelEn: 'Donut',      labelZh: '甜甜圈' },
        { id: 'watermelon', tier: 4, minSize: 1.25, r: 25, grow: 0.155, labelEn: 'Watermelon', labelZh: '西瓜' },
        { id: 'pumpkin',    tier: 4, minSize: 1.48, r: 27, grow: 0.175, labelEn: 'Pumpkin',    labelZh: '南瓜' },
        { id: 'cake',       tier: 5, minSize: 1.85, r: 32, grow: 0.230, labelEn: 'Cake',       labelZh: '蛋糕' },
        { id: 'cottage',    tier: 6, minSize: 2.35, r: 38, grow: 0.310, labelEn: 'House',      labelZh: '蘑菇屋' }
      ];

      const MILESTONES = [
        { size: 0.56, food: FOOD_TYPES[3] },  // Orange
        { size: 0.88, food: FOOD_TYPES[6] },  // Apple
        { size: 1.25, food: FOOD_TYPES[8] },  // Watermelon
        { size: 1.85, food: FOOD_TYPES[10] }, // Cake
        { size: 2.35, food: FOOD_TYPES[11] }  // Cottage
      ];

      // Pre-seeded meadow decor (stepping stones, daisies, clover)
      const decor = [];
      for (let i = 0; i < 65; i++) {
        decor.push({
          kind: i < 16 ? 'stone' : (i < 42 ? 'daisy' : 'tuft'),
          x: 60 + Math.random() * (WORLD_W - 120),
          y: 60 + Math.random() * (WORLD_H - 120),
          r: i < 16 ? (18 + Math.random() * 14) : (6 + Math.random() * 6),
          ang: Math.random() * Math.PI * 2,
          color: i % 3 === 0 ? '#fde047' : '#fbcfe8'
        });
      }

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '8px';
      root.appendChild(wrap);

      let mode = 'menu'; // menu | play | eaten | timeup
      let rafId = 0;
      let lastTs = 0;
      let timeLeft = ROUND_SEC;
      let extraTimeUsed = false;
      let startSizeBoost = false;
      let magnetTime = 0;
      let dashCd = 0;
      let dashActive = 0;
      let camX = WORLD_W / 2;
      let camY = WORLD_H / 2;
      let camZoom = 1.0;
      let wobbleT = 0;
      let destroyed = false;

      let player = null;
      let rivals = [];
      let foods = [];
      let particles = [];
      let popups = [];
      let ripples = [];
      let joy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
      let keys = {};
      let canvasEl = null;
      let ctx = null;
      let viewW = 348;
      let viewH = 440;

      function sizeToRadius(sz) {
        return 17 + sz * 21;
      }

      function nextMilestone(sz) {
        for (let i = 0; i < MILESTONES.length; i++) {
          if (sz < MILESTONES[i].size) return MILESTONES[i];
        }
        return null;
      }

      function spawnFood(nearX, nearY, tierCap) {
        let pool = FOOD_TYPES;
        if (tierCap) {
          pool = FOOD_TYPES.filter(function (f) { return f.tier <= tierCap; });
        }
        // Weighted toward smaller/common fruits so early game feels super snappy
        const weights = pool.map(function (f) { return Math.max(1, 7 - f.tier); });
        const total = weights.reduce(function (a, b) { return a + b; }, 0);
        let pick = Math.random() * total;
        let ft = pool[0];
        for (let i = 0; i < pool.length; i++) {
          pick -= weights[i];
          if (pick <= 0) { ft = pool[i]; break; }
        }
        let x, y;
        if (typeof nearX === 'number') {
          const ang = Math.random() * Math.PI * 2;
          const dist = 90 + Math.random() * 210;
          x = Math.max(55, Math.min(WORLD_W - 55, nearX + Math.cos(ang) * dist));
          y = Math.max(55, Math.min(WORLD_H - 55, nearY + Math.sin(ang) * dist));
        } else {
          x = 55 + Math.random() * (WORLD_W - 110);
          y = 55 + Math.random() * (WORLD_H - 110);
        }
        foods.push({
          ft: ft,
          x: x,
          y: y,
          bob: Math.random() * Math.PI * 2,
          scale: 0.1
        });
      }

      function makeBellyItem(typeId) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 0.15 + Math.random() * 0.42;
        return { id: typeId, ox: Math.cos(ang) * dist, oy: Math.sin(ang) * dist, ang: (Math.random() - 0.5) * 0.8 };
      }

      function makeRival(idx) {
        const pal = RIVAL_PALETTES[idx % RIVAL_PALETTES.length];
        const sz = 0.34 + Math.random() * 0.34;
        return {
          name: pal.name,
          skin: pal,
          x: 110 + Math.random() * (WORLD_W - 220),
          y: 110 + Math.random() * (WORLD_H - 220),
          vx: 0,
          vy: 0,
          ang: Math.random() * Math.PI * 2,
          size: sz,
          belly: [makeBellyItem('cherry'), makeBellyItem('orange')],
          shield: 1.2,
          aiTimer: 0,
          targetX: WORLD_W / 2,
          targetY: WORLD_H / 2
        };
      }

      function addBurst(x, y, color, count) {
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 55 + Math.random() * 140;
          particles.push({
            x: x, y: y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 3 + Math.random() * 4.5,
            color: color,
            life: 0.42 + Math.random() * 0.25,
            maxLife: 0.65
          });
        }
      }

      function addPopup(x, y, text, color) {
        popups.push({ x: x, y: y, text: text, color: color || '#ffffff', life: 0.9, maxLife: 0.9 });
      }

      function initMatch() {
        mode = 'play';
        timeLeft = ROUND_SEC;
        extraTimeUsed = false;
        magnetTime = 0;
        dashCd = 0;
        dashActive = 0;
        particles = [];
        popups = [];
        ripples = [];
        foods = [];

        const initSize = startSizeBoost ? 0.92 : 0.42;
        startSizeBoost = false;
        player = {
          name: bi('You', '你'),
          skin: getActiveSkin(),
          x: WORLD_W / 2,
          y: WORLD_H / 2,
          vx: 0,
          vy: 0,
          ang: 0,
          size: initSize,
          belly: [makeBellyItem('strawberry'), makeBellyItem('cherry')],
          shield: 2.0,
          squash: 0
        };
        camX = player.x;
        camY = player.y;
        camZoom = initSize > 0.7 ? 0.92 : 1.08;

        rivals = [];
        for (let i = 0; i < 6; i++) {
          const rv = makeRival(i);
          // Keep rivals away from spawn center
          if (Math.hypot(rv.x - player.x, rv.y - player.y) < 260) {
            rv.x = Math.max(90, Math.min(WORLD_W - 90, player.x + (i % 2 === 0 ? 340 : -340)));
          }
          rivals.push(rv);
        }

        // Seed meadow generously (plenty of starter berries around spawn!)
        for (let i = 0; i < 18; i++) spawnFood(player.x, player.y, 1);
        for (let i = 0; i < 62; i++) spawnFood(null, null, 6);

        renderPlayShell();
        lastTs = performance.now();
        startLoop();
      }

      function drawFoodIcon(c, id, r) {
        c.save();
        if (id === 'cherry') {
          c.strokeStyle = '#15803d'; c.lineWidth = Math.max(1.5, r * 0.16);
          c.beginPath(); c.moveTo(-r * 0.35, 0); c.quadraticCurveTo(0, -r * 1.1, r * 0.25, -r * 0.9);
          c.moveTo(r * 0.35, 0.1 * r); c.quadraticCurveTo(r * 0.1, -r * 0.9, r * 0.25, -r * 0.9); c.stroke();
          c.fillStyle = '#e11d48';
          c.beginPath(); c.arc(-r * 0.38, r * 0.25, r * 0.48, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(r * 0.35, r * 0.32, r * 0.46, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.65)';
          c.beginPath(); c.arc(-r * 0.52, r * 0.08, r * 0.14, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(r * 0.20, r * 0.16, r * 0.13, 0, Math.PI * 2); c.fill();
        } else if (id === 'blueberry') {
          c.fillStyle = '#3b82f6';
          c.beginPath(); c.arc(0, 0, r * 0.85, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#1d4ed8';
          c.beginPath(); c.arc(0, -r * 0.35, r * 0.28, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.6)';
          c.beginPath(); c.arc(-r * 0.3, -r * 0.22, r * 0.2, 0, Math.PI * 2); c.fill();
        } else if (id === 'strawberry') {
          c.fillStyle = '#ef4444';
          c.beginPath();
          c.moveTo(0, r * 0.95);
          c.bezierCurveTo(r * 0.95, r * 0.2, r * 0.85, -r * 0.65, 0, -r * 0.6);
          c.bezierCurveTo(-r * 0.85, -r * 0.65, -r * 0.95, r * 0.2, 0, r * 0.95);
          c.fill();
          c.fillStyle = '#22c55e';
          c.beginPath(); c.ellipse(-r * 0.25, -r * 0.6, r * 0.32, r * 0.16, -0.4, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(r * 0.25, -r * 0.6, r * 0.32, r * 0.16, 0.4, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fef08a';
          [[-0.28, -0.1], [0.28, -0.1], [0, 0.15], [-0.2, 0.42], [0.2, 0.42]].forEach(function (p) {
            c.beginPath(); c.arc(p[0] * r, p[1] * r, Math.max(1, r * 0.08), 0, Math.PI * 2); c.fill();
          });
        } else if (id === 'orange') {
          c.fillStyle = '#f97316';
          c.beginPath(); c.arc(0, 0, r * 0.88, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#16a34a';
          c.beginPath(); c.ellipse(r * 0.28, -r * 0.82, r * 0.34, r * 0.16, -0.35, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.45)';
          c.beginPath(); c.arc(-r * 0.28, -r * 0.28, r * 0.24, 0, Math.PI * 2); c.fill();
        } else if (id === 'lemon') {
          c.fillStyle = '#facc15';
          c.beginPath(); c.ellipse(0, 0, r * 0.96, r * 0.72, -0.3, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.55)';
          c.beginPath(); c.ellipse(-r * 0.22, -r * 0.22, r * 0.3, r * 0.14, -0.3, 0, Math.PI * 2); c.fill();
        } else if (id === 'peach') {
          c.fillStyle = '#fb7185';
          c.beginPath(); c.arc(0, r * 0.05, r * 0.86, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fdba74';
          c.beginPath(); c.arc(-r * 0.18, r * 0.1, r * 0.56, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#16a34a';
          c.beginPath(); c.ellipse(r * 0.26, -r * 0.8, r * 0.32, r * 0.15, -0.3, 0, Math.PI * 2); c.fill();
        } else if (id === 'apple') {
          c.fillStyle = '#dc2626';
          c.beginPath(); c.arc(-r * 0.25, r * 0.05, r * 0.65, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(r * 0.25, r * 0.05, r * 0.65, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#78350f'; c.fillRect(-r * 0.08, -r * 0.88, r * 0.16, r * 0.36);
          c.fillStyle = '#22c55e';
          c.beginPath(); c.ellipse(r * 0.3, -r * 0.72, r * 0.34, r * 0.16, -0.3, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,0.45)';
          c.beginPath(); c.arc(-r * 0.35, -r * 0.2, r * 0.18, 0, Math.PI * 2); c.fill();
        } else if (id === 'donut') {
          c.fillStyle = '#d97706';
          c.beginPath(); c.arc(0, 0, r * 0.92, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#f472b6';
          c.beginPath(); c.arc(0, -r * 0.04, r * 0.82, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#fef08a';
          c.fillRect(-r * 0.52, -r * 0.35, r * 0.22, r * 0.1);
          c.fillStyle = '#38bdf8';
          c.fillRect(r * 0.26, -r * 0.2, r * 0.22, r * 0.1);
          c.fillStyle = '#86efac';
          c.fillRect(-r * 0.15, r * 0.42, r * 0.24, r * 0.1);
          c.fillStyle = '#d9f99d';
          c.beginPath(); c.arc(0, 0, r * 0.3, 0, Math.PI * 2); c.fill();
        } else if (id === 'watermelon') {
          c.fillStyle = '#15803d';
          c.beginPath(); c.arc(0, 0, r * 0.94, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#4ade80'; c.lineWidth = r * 0.2;
          for (let s = -1; s <= 1; s++) {
            c.beginPath(); c.arc(s * r * 0.26, 0, r * 0.72, -1.1, 1.1); c.stroke();
          }
          c.fillStyle = 'rgba(255,255,255,0.35)';
          c.beginPath(); c.arc(-r * 0.28, -r * 0.3, r * 0.22, 0, Math.PI * 2); c.fill();
        } else if (id === 'pumpkin') {
          c.fillStyle = '#ea580c';
          c.beginPath(); c.ellipse(-r * 0.35, r * 0.06, r * 0.55, r * 0.76, 0, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(r * 0.35, r * 0.06, r * 0.55, r * 0.76, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#f97316';
          c.beginPath(); c.ellipse(0, r * 0.06, r * 0.52, r * 0.8, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#15803d'; c.fillRect(-r * 0.14, -r * 0.92, r * 0.28, r * 0.3);
        } else if (id === 'cake') {
          c.fillStyle = '#fde68a';
          c.beginPath(); c.roundRect(-r * 0.82, -r * 0.25, r * 1.64, r * 0.96, r * 0.22); c.fill();
          c.fillStyle = '#f472b6';
          c.beginPath(); c.roundRect(-r * 0.82, -r * 0.42, r * 1.64, r * 0.44, r * 0.22); c.fill();
          c.fillStyle = '#fff';
          c.beginPath(); c.arc(-r * 0.35, -r * 0.48, r * 0.2, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(r * 0.35, -r * 0.48, r * 0.2, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#ef4444';
          c.beginPath(); c.arc(0, -r * 0.62, r * 0.22, 0, Math.PI * 2); c.fill();
        } else {
          // cottage (mushroom house)
          c.fillStyle = '#fef3c7';
          c.beginPath(); c.roundRect(-r * 0.58, -r * 0.08, r * 1.16, r * 0.92, r * 0.2); c.fill();
          c.fillStyle = '#92400e';
          c.beginPath(); c.roundRect(-r * 0.2, r * 0.32, r * 0.4, r * 0.52, r * 0.16); c.fill();
          c.fillStyle = '#ef4444';
          c.beginPath(); c.ellipse(0, -r * 0.12, r * 0.95, r * 0.62, 0, Math.PI, Math.PI * 2); c.fill();
          c.beginPath(); c.ellipse(0, -r * 0.12, r * 0.95, r * 0.22, 0, 0, Math.PI); c.fill();
          c.fillStyle = '#fff';
          c.beginPath(); c.arc(-r * 0.42, -r * 0.35, r * 0.16, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(r * 0.35, -r * 0.4, r * 0.14, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(0, -r * 0.55, r * 0.12, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }

      function drawSlime(s, isLeader, isPlayer) {
        const rad = sizeToRadius(s.size);
        const sq = (s.squash || 0) * 0.16;
        const wob = Math.sin(wobbleT * 5.2 + s.x * 0.03) * 0.04;
        const sx = 1 + sq + wob;
        const sy = 1 - sq - wob * 0.8;

        ctx.save();
        ctx.translate(s.x, s.y);

        // Ground shadow
        ctx.fillStyle = 'rgba(20, 60, 28, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, rad * 0.62, rad * 0.95 * sx, rad * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        // Shield aura
        if (s.shield > 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, rad + 8, wobbleT * 2, wobbleT * 2 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Magnet ring on player
        if (isPlayer && magnetTime > 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 3;
          const mr = rad + 18 + Math.sin(wobbleT * 10) * 6;
          ctx.beginPath();
          ctx.arc(0, 0, mr, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.scale(sx, sy);

        // Translucent jelly body gradient
        const grad = ctx.createRadialGradient(-rad * 0.28, -rad * 0.35, rad * 0.12, 0, 0, rad * 1.05);
        grad.addColorStop(0, s.skin.inner);
        grad.addColorStop(0.55, s.skin.body);
        grad.addColorStop(1, s.skin.rim);

        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Swallowed fruits visibly bouncing inside the jelly belly!
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.86, 0, Math.PI * 2);
        ctx.clip();
        s.belly.forEach(function (biItem, idx) {
          const bx = biItem.ox * rad + Math.sin(wobbleT * 2.5 + idx) * (rad * 0.05);
          const by = biItem.oy * rad + Math.cos(wobbleT * 2.1 + idx * 1.7) * (rad * 0.05);
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(biItem.ang + Math.sin(wobbleT + idx) * 0.15);
          ctx.globalAlpha = 0.72;
          drawFoodIcon(ctx, biItem.id, Math.max(5.5, rad * 0.22));
          ctx.restore();
        });
        ctx.restore();

        // Glossy jelly highlight rim
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = Math.max(2, rad * 0.08);
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.92, Math.PI * 1.05, Math.PI * 1.85);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.ellipse(-rad * 0.34, -rad * 0.38, rad * 0.24, rad * 0.11, -0.55, 0, Math.PI * 2);
        ctx.fill();

        // Cute expressive face oriented gently along movement angle
        const fx = Math.cos(s.ang) * rad * 0.2;
        const fy = Math.sin(s.ang) * rad * 0.16;
        const eyeOff = rad * 0.32;
        const eyeR = Math.max(3, rad * 0.14);

        // Rosy cheeks
        ctx.fillStyle = s.skin.cheek;
        ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.ellipse(fx - eyeOff * 1.18, fy + rad * 0.06, eyeR * 0.9, eyeR * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(fx + eyeOff * 1.18, fy + rad * 0.06, eyeR * 0.9, eyeR * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;

        // Eyes
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(fx - eyeOff, fy - rad * 0.06, eyeR, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(fx + eyeOff, fy - rad * 0.06, eyeR, 0, Math.PI * 2); ctx.fill();
        // Sparkles
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(fx - eyeOff - eyeR * 0.3, fy - rad * 0.06 - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(fx + eyeOff - eyeR * 0.3, fy - rad * 0.06 - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2); ctx.fill();

        // Happy smile
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.5, rad * 0.065);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(fx, fy + rad * 0.04, rad * 0.14, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();

        // Crown on #1 leader!
        if (isLeader) {
          ctx.save();
          ctx.translate(0, -rad - 4);
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-10, 0); ctx.lineTo(-12, -11); ctx.lineTo(-5, -5);
          ctx.lineTo(0, -13); ctx.lineTo(5, -5); ctx.lineTo(12, -11); ctx.lineTo(10, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }

        ctx.restore();

        // Name & size pill under non-player or tiny tag
        ctx.save();
        ctx.font = 'bold ' + Math.max(10, Math.round(11 / Math.max(0.65, camZoom))) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15,23,42,0.72)';
        const lbl = (isPlayer ? '★ ' : '') + s.name + ' ' + s.size.toFixed(2) + 'm';
        ctx.fillText(lbl, s.x, s.y + rad + Math.max(14, 15 / Math.max(0.65, camZoom)));
        ctx.restore();
      }

      function swallowItem(slime, foodIdx) {
        const f = foods[foodIdx];
        foods.splice(foodIdx, 1);
        const mult = slime === player ? 1.0 : 0.55;
        const gain = f.ft.grow * (slime.size > 1.8 ? 0.82 : 1.0) * mult;
        slime.size = Math.min(4.2, slime.size + gain);
        slime.squash = 1.0;
        slime.belly.push(makeBellyItem(f.ft.id));
        if (slime.belly.length > 11) slime.belly.shift();

        if (slime === player) {
          OS.sfx('good');
          ripples.push({ x: f.x, y: f.y, r: f.ft.r, life: 0.35, maxLife: 0.35 });
          addBurst(f.x, f.y, '#fef08a', 6);
          addPopup(player.x, player.y - sizeToRadius(player.size) - 10, '+' + gain.toFixed(2) + 'm', '#fde047');
        }
        // Keep meadow lively
        if (foods.length < 72) spawnFood(null, null, 6);
      }

      function update(dt) {
        wobbleT += dt;
        if (mode !== 'play') return;

        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          OS.recordScore('slimeswallow', Math.round(player.size * 100));
          mode = 'timeup';
          renderResultOverlay();
          return;
        }

        if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
        if (dashActive > 0) dashActive = Math.max(0, dashActive - dt);
        if (magnetTime > 0) magnetTime = Math.max(0, magnetTime - dt);

        // Player input vector
        let ix = 0, iy = 0;
        if (joy.active) {
          const d = Math.hypot(joy.dx, joy.dy);
          if (d > 4) { ix = joy.dx / Math.max(26, d); iy = joy.dy / Math.max(26, d); }
        } else {
          if (keys['ArrowLeft'] || keys['a'] || keys['A']) ix -= 1;
          if (keys['ArrowRight'] || keys['d'] || keys['D']) ix += 1;
          if (keys['ArrowUp'] || keys['w'] || keys['W']) iy -= 1;
          if (keys['ArrowDown'] || keys['s'] || keys['S']) iy += 1;
          const m = Math.hypot(ix, iy);
          if (m > 1) { ix /= m; iy /= m; }
        }

        const baseSpeed = Math.max(135, 225 - player.size * 18);
        const spd = dashActive > 0 ? baseSpeed * 2.15 : baseSpeed;
        if (Math.hypot(ix, iy) > 0.05) {
          player.vx += (ix * spd - player.vx) * Math.min(1, dt * 11);
          player.vy += (iy * spd - player.vy) * Math.min(1, dt * 11);
          player.ang = Math.atan2(player.vy, player.vx);
        } else {
          player.vx *= Math.pow(0.06, dt);
          player.vy *= Math.pow(0.06, dt);
        }

        if (dashActive > 0 && Math.random() < 0.6) {
          particles.push({
            x: player.x, y: player.y,
            vx: -player.vx * 0.15 + (Math.random() - 0.5) * 40,
            vy: -player.vy * 0.15 + (Math.random() - 0.5) * 40,
            r: 5 + Math.random() * 5,
            color: player.skin.inner,
            life: 0.3, maxLife: 0.3
          });
        }

        player.x += player.vx * dt;
        player.y += player.vy * dt;
        const pRad = sizeToRadius(player.size);
        player.x = Math.max(pRad + 16, Math.min(WORLD_W - pRad - 16, player.x));
        player.y = Math.max(pRad + 16, Math.min(WORLD_H - pRad - 16, player.y));
        if (player.shield > 0) player.shield = Math.max(0, player.shield - dt);
        player.squash = Math.max(0, (player.squash || 0) - dt * 4.5);

        // Record best live
        const bestCm = OS.getBest('slimeswallow', 0) || 0;
        if (Math.round(player.size * 100) > bestCm) OS.recordScore('slimeswallow', Math.round(player.size * 100));

        // Update AI rivals
        rivals.forEach(function (rv) {
          if (rv.shield > 0) rv.shield = Math.max(0, rv.shield - dt);
          rv.squash = Math.max(0, (rv.squash || 0) - dt * 4.5);
          rv.aiTimer -= dt;
          if (rv.aiTimer <= 0) {
            rv.aiTimer = 0.6 + Math.random() * 0.6;
            // Flee bigger nearby player?
            const dp = Math.hypot(player.x - rv.x, player.y - rv.y);
            if (dp < 220 && player.size > rv.size * 1.18) {
              rv.targetX = Math.max(80, Math.min(WORLD_W - 80, rv.x - (player.x - rv.x)));
              rv.targetY = Math.max(80, Math.min(WORLD_H - 80, rv.y - (player.y - rv.y)));
            } else if (dp < 190 && rv.size > player.size * 1.2 && player.shield <= 0) {
              rv.targetX = player.x;
              rv.targetY = player.y;
            } else {
              // Find closest edible fruit
              let best = null, bestD = 9999;
              for (let i = 0; i < foods.length; i++) {
                const f = foods[i];
                if (rv.size < f.ft.minSize) continue;
                const d = Math.hypot(f.x - rv.x, f.y - rv.y);
                if (d < bestD) { bestD = d; best = f; }
              }
              if (best) { rv.targetX = best.x; rv.targetY = best.y; }
            }
          }
          const dx = rv.targetX - rv.x, dy = rv.targetY - rv.y;
          const dist = Math.hypot(dx, dy) || 1;
          const rSpd = Math.max(92, 165 - rv.size * 16);
          rv.vx += ((dx / dist) * rSpd - rv.vx) * Math.min(1, dt * 6);
          rv.vy += ((dy / dist) * rSpd - rv.vy) * Math.min(1, dt * 6);
          rv.x = Math.max(40, Math.min(WORLD_W - 40, rv.x + rv.vx * dt));
          rv.y = Math.max(40, Math.min(WORLD_H - 40, rv.y + rv.vy * dt));
          rv.ang = Math.atan2(rv.vy, rv.vx);
          // Slight gentle cap so player always has a fun chance to catch up
          if (rv.size > player.size + 1.0 && Math.random() < 0.01) rv.size *= 0.99;
        });

        // Food animations, magnet & swallowing
        for (let i = foods.length - 1; i >= 0; i--) {
          const f = foods[i];
          f.bob += dt * 3;
          f.scale = Math.min(1, f.scale + dt * 5);

          // Magnet pull for player
          if (magnetTime > 0 && player.size >= f.ft.minSize) {
            const mdx = player.x - f.x, mdy = player.y - f.y;
            const md = Math.hypot(mdx, mdy);
            if (md < pRad + 170 && md > 1) {
              f.x += (mdx / md) * 340 * dt;
              f.y += (mdy / md) * 340 * dt;
            }
          }

          if (player.size >= f.ft.minSize && Math.hypot(f.x - player.x, f.y - player.y) < pRad + f.ft.r * 0.45) {
            swallowItem(player, i);
            continue;
          }
          let eatenByRival = false;
          for (let j = 0; j < rivals.length; j++) {
            const rv = rivals[j];
            if (rv.size >= f.ft.minSize && Math.hypot(f.x - rv.x, f.y - rv.y) < sizeToRadius(rv.size) + f.ft.r * 0.35) {
              swallowItem(rv, i);
              eatenByRival = true;
              break;
            }
          }
          if (eatenByRival) continue;
        }

        // Slime vs Slime collisions
        for (let i = rivals.length - 1; i >= 0; i--) {
          const rv = rivals[i];
          const rr = sizeToRadius(rv.size);
          const d = Math.hypot(rv.x - player.x, rv.y - player.y);
          if (d < Math.max(pRad, rr) * 0.88) {
            if (player.size >= rv.size * 1.18 && rv.shield <= 0) {
              // Player swallows rival!
              const gain = Math.max(0.14, rv.size * 0.28);
              player.size = Math.min(4.2, player.size + gain);
              player.squash = 1.15;
              OS.sfx('win');
              addBurst(rv.x, rv.y, rv.skin.inner, 16);
              addPopup(player.x, player.y - pRad - 16, bi('YUM! +', '吞掉啦！+') + gain.toFixed(2) + 'm', '#4ade80');
              OS.addCoins(10);
              rivals[i] = makeRival(i);
            } else if (rv.size >= player.size * 1.18 && player.shield <= 0) {
              // Bigger rival catches player -> cozy Revive offer
              OS.sfx('fail');
              mode = 'eaten';
              renderResultOverlay();
              return;
            }
          }
        }

        // Smooth camera zoom out as you grow!
        camX += (player.x - camX) * Math.min(1, dt * 8);
        camY += (player.y - camY) * Math.min(1, dt * 8);
        const targetZoom = Math.max(0.46, Math.min(1.08, 1.18 - player.size * 0.22));
        camZoom += (targetZoom - camZoom) * Math.min(1, dt * 4);

        // Update particles, ripples, popups
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].life -= dt; ripples[i].r += dt * 75;
          if (ripples[i].life <= 0) ripples.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
          popups[i].y -= dt * 38; popups[i].life -= dt;
          if (popups[i].life <= 0) popups.splice(i, 1);
        }
      }

      function renderFrame() {
        if (!ctx || !canvasEl) return;
        const w = viewW, h = viewH;
        ctx.clearRect(0, 0, w, h);

        // Camera world transform
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(camZoom, camZoom);
        ctx.translate(-camX, -camY);

        // Meadow grass background
        ctx.fillStyle = '#86efac';
        ctx.fillRect(-400, -400, WORLD_W + 800, WORLD_H + 800);

        // Soft checkered sunlit lawn
        const tile = 92;
        for (let x = 0; x < WORLD_W; x += tile) {
          for (let y = 0; y < WORLD_H; y += tile) {
            if (((x / tile) + (y / tile)) % 2 === 0) {
              ctx.fillStyle = '#75e29d';
              ctx.fillRect(x, y, tile, tile);
            }
          }
        }

        // Cozy garden path cross
        ctx.fillStyle = '#f5deb3';
        ctx.beginPath(); ctx.roundRect(WORLD_W / 2 - 48, 30, 96, WORLD_H - 60, 40); ctx.fill();
        ctx.fillStyle = '#ead0a0';
        ctx.beginPath(); ctx.roundRect(30, WORLD_H / 2 - 40, WORLD_W - 60, 80, 36); ctx.fill();

        // Decor
        decor.forEach(function (d) {
          if (d.kind === 'stone') {
            ctx.fillStyle = 'rgba(180,165,135,0.55)';
            ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.72, d.ang, 0, Math.PI * 2); ctx.fill();
          } else if (d.kind === 'daisy') {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = d.color;
            ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.28, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4, d.y - 8);
            ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 4, d.y - 7); ctx.stroke();
          }
        });

        // Arena fence border
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 14;
        ctx.strokeRect(10, 10, WORLD_W - 20, WORLD_H - 20);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, WORLD_W - 20, WORLD_H - 20);

        // Ripples
        ripples.forEach(function (rp) {
          ctx.strokeStyle = 'rgba(255,255,255,' + (rp.life / rp.maxLife) * 0.8 + ')';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
        });

        // Foods
        foods.forEach(function (f) {
          const canEat = player && player.size >= f.ft.minSize;
          ctx.save();
          ctx.translate(f.x, f.y + Math.sin(f.bob) * 2.5);
          ctx.scale(f.scale, f.scale);
          // Shadow
          ctx.fillStyle = 'rgba(20,60,28,0.18)';
          ctx.beginPath(); ctx.ellipse(0, f.ft.r * 0.72, f.ft.r * 0.75, f.ft.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
          // Subtle white sparkle ring for edible items
          if (canEat) {
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(0, 0, f.ft.r * 1.05, 0, Math.PI * 2); ctx.stroke();
          } else {
            ctx.globalAlpha = 0.72;
          }
          drawFoodIcon(ctx, f.ft.id, f.ft.r);
          ctx.restore();
        });

        // Slimes sorted by size (bigger on top!)
        const all = rivals.concat([player]);
        all.sort(function (a, b) { return a.size - b.size; });
        const leader = all[all.length - 1];
        all.forEach(function (s) {
          drawSlime(s, s === leader, s === player);
        });

        // Particles
        particles.forEach(function (p) {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Popups
        popups.forEach(function (pp) {
          ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
          ctx.font = '900 16px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(15,23,42,0.75)';
          ctx.strokeText(pp.text, pp.x, pp.y);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, pp.x, pp.y);
        });
        ctx.globalAlpha = 1;

        ctx.restore();

        // Screen-space HUD: Timer, Size/Goal bar, Mini Top-3 Leaderboard, Virtual Joystick
        // 1. Timer pill (top-left)
        const mm = Math.floor(timeLeft / 60);
        const ss = String(Math.floor(timeLeft % 60)).padStart(2, '0');
        ctx.save();
        ctx.fillStyle = timeLeft < 15 ? 'rgba(220,38,38,0.88)' : 'rgba(15,23,42,0.68)';
        ctx.beginPath(); ctx.roundRect(10, 10, 68, 28, 14); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(mm + ':' + ss, 44, 29);

        // 2. Top-3 Leaderboard (top-right)
        const ranked = rivals.concat([player]).sort(function (a, b) { return b.size - a.size; });
        const pRank = ranked.indexOf(player) + 1;
        ctx.fillStyle = 'rgba(15,23,42,0.62)';
        ctx.beginPath(); ctx.roundRect(w - 118, 10, 108, 66, 12); ctx.fill();
        ctx.textAlign = 'left';
        ctx.font = 'bold 10.5px system-ui, sans-serif';
        for (let r = 0; r < 3; r++) {
          const item = ranked[r];
          ctx.fillStyle = item === player ? '#fde047' : '#ffffff';
          ctx.fillText((r + 1) + '. ' + item.name.slice(0, 6) + ' ' + item.size.toFixed(2) + 'm', w - 110, 26 + r * 14);
        }
        if (pRank > 3) {
          ctx.fillStyle = '#fde047';
          ctx.fillText('#' + pRank + ' ' + bi('You', '你') + ' ' + player.size.toFixed(2) + 'm', w - 110, 68);
        } else {
          ctx.fillStyle = '#a5f3fc';
          ctx.fillText(bi('Rank #' + pRank + '!', '第 ' + pRank + ' 名！'), w - 110, 68);
        }

        // 3. Size & next unlock bar (bottom-center-left)
        const nm = nextMilestone(player.size);
        ctx.fillStyle = 'rgba(15,23,42,0.66)';
        ctx.beginPath(); ctx.roundRect(10, h - 56, 186, 46, 12); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 15px system-ui, sans-serif';
        ctx.fillText(player.size.toFixed(2) + ' m', 20, h - 35);
        ctx.font = 'bold 10px system-ui, sans-serif';
        if (nm) {
          const need = Math.max(0, nm.size - player.size);
          ctx.fillStyle = '#fde68a';
          const lbl = bi('+' + need.toFixed(2) + 'm → ' + nm.food.labelEn, '再长 ' + need.toFixed(2) + 'm 吞' + nm.food.labelZh);
          ctx.fillText(lbl, 76, h - 36);
          const pct = Math.min(1, player.size / nm.size);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath(); ctx.roundRect(20, h - 25, 166, 9, 5); ctx.fill();
          ctx.fillStyle = '#4ade80';
          ctx.beginPath(); ctx.roundRect(20, h - 25, 166 * pct, 9, 5); ctx.fill();
        } else {
          ctx.fillStyle = '#4ade80';
          ctx.fillText(bi('MAX TIER! SWALLOW ALL!', '满级！通吃全场！'), 76, h - 36);
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.roundRect(20, h - 25, 166, 9, 5); ctx.fill();
        }

        // Virtual Joystick visual when dragging
        if (joy.active) {
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(joy.sx, joy.sy, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          const jlen = Math.hypot(joy.dx, joy.dy);
          const maxJ = 28;
          const kx = joy.sx + (jlen > maxJ ? (joy.dx / jlen) * maxJ : joy.dx);
          const ky = joy.sy + (jlen > maxJ ? (joy.dy / jlen) * maxJ : joy.dy);
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath(); ctx.arc(kx, ky, 14, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Sync dash cooldown badge
        const dashBtn = wrap.querySelector('#ss-dash-btn');
        if (dashBtn) {
          if (dashCd > 0) {
            dashBtn.textContent = '💨 ' + dashCd.toFixed(1) + 's';
            dashBtn.style.opacity = '0.68';
          } else {
            dashBtn.textContent = '💨 ' + bi('DASH', '冲刺');
            dashBtn.style.opacity = '1';
          }
        }
        const magBtn = wrap.querySelector('#ss-mag-btn');
        if (magBtn) {
          if (magnetTime > 0) magBtn.textContent = '🧲 ' + Math.ceil(magnetTime) + 's';
          else magBtn.textContent = '🧲 ' + bi('Magnet', '磁铁');
        }
      }

      function loop(ts) {
        if (destroyed) return;
        const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;
        update(dt);
        if (mode === 'play') renderFrame();
        rafId = requestAnimationFrame(loop);
      }

      function startLoop() {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(loop);
      }

      function triggerDash() {
        if (mode !== 'play' || dashCd > 0) return;
        dashActive = 0.28;
        dashCd = 2.0;
        player.squash = 1.25;
        OS.sfx('tap');
      }

      function onKeyDown(e) {
        keys[e.key] = true;
        if (e.key === ' ' && mode === 'play') { e.preventDefault(); triggerDash(); }
      }
      function onKeyUp(e) { keys[e.key] = false; }
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      function renderMenu() {
        mode = 'menu';
        cancelAnimationFrame(rafId);
        const bestCm = OS.getBest('slimeswallow', 0) || 0;
        const activeSkin = getActiveSkin();
        wrap.innerHTML =
          '<div style="width:100%;max-width:348px;border-radius:20px;overflow:hidden;border:2.5px solid #6366f1;background:#fff5e3;box-shadow:0 8px 22px rgba(79,70,229,0.2);">' +
            '<div style="background:linear-gradient(180deg,#6366f1,#38bdf8);color:#fff;padding:18px 16px 16px;text-align:center;">' +
              '<div style="font-size:1.45rem;font-weight:900;letter-spacing:0.4px;">💧 SLIME SWALLOW</div>' +
              '<div style="font-size:0.83rem;opacity:0.95;margin-top:5px;line-height:1.38;">' +
                bi('Drag to glide & swallow fruits! Outgrow rival slimes in 2:00!', '拖动摇杆吞水果变大！2分钟内比拼谁最大！') +
              '</div>' +
              (bestCm > 0 ? '<div style="display:inline-block;margin-top:8px;background:rgba(255,255,255,0.24);padding:3px 10px;border-radius:99px;font-size:0.78rem;font-weight:800;">🏆 ' + bi('Best: ', '最高: ') + (bestCm / 100).toFixed(2) + 'm</div>' : '') +
            '</div>' +
            '<div style="padding:14px 16px 18px;">' +
              '<div style="font-size:0.78rem;font-weight:900;color:#475569;margin-bottom:8px;text-align:center;">' + bi('PICK YOUR JELLY SKIN', '选择你的果冻皮肤') + '</div>' +
              '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;">' +
                SKINS.map(function (sk) {
                  const owned = !!skinSave.unlocked[sk.id] || tempSkin === sk.id;
                  const sel = activeSkin.id === sk.id;
                  return '<button data-skin="' + sk.id + '" style="border-radius:14px;padding:8px 4px;background:' + (sel ? '#eef2ff' : '#fff') + ';border:' + (sel ? '2.5px solid #6366f1' : '1.5px solid #e2e8f0') + ';cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;">' +
                    '<span style="width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 32% 30%,' + sk.inner + ',' + sk.body + ' 62%,' + sk.rim + ');display:block;box-shadow:0 3px 6px rgba(0,0,0,0.16);"></span>' +
                    '<span style="font-size:0.68rem;font-weight:900;color:#334155;">' + bi(sk.nameEn, sk.nameZh) + '</span>' +
                    '<span style="font-size:0.62rem;font-weight:800;color:' + (owned ? '#16a34a' : '#d97706') + ';">' + (owned ? (sel ? '✓' : bi('READY', '可用')) : '⚡' + sk.cost) + '</span>' +
                  '</button>';
                }).join('') +
              '</div>' +
              '<button id="ss-big-start" class="btn btn-reward" style="width:100%;padding:10px;margin-bottom:9px;font-size:0.86rem;border-radius:12px;">' +
                '🍉 ' + bi('Start BIG at 0.92m! (Skip tiny berries)', '开局直接 0.92m！(秒吞橘子苹果)') +
              '</button>' +
              '<button id="ss-play-btn" class="btn" style="width:100%;background:#10b981;color:#fff;border:none;padding:13px;font-size:1.1rem;font-weight:900;box-shadow:0 4px 0 #059669;border-radius:14px;">' +
                '▶ ' + bi('PLAY NOW', '立即开吞') +
              '</button>' +
            '</div>' +
          '</div>';

        wrap.querySelectorAll('[data-skin]').forEach(function (el) {
          el.onclick = function () {
            const id = el.getAttribute('data-skin');
            const sk = SKINS.find(function (x) { return x.id === id; });
            if (!sk) return;
            if (skinSave.unlocked[id]) {
              skinSave.selected = id;
              tempSkin = null;
              saveSkinSave(skinSave);
              OS.sfx('tap');
              renderMenu();
            } else {
              OS.promptBoost(bi('Unlock ' + sk.nameEn + ' Skin', '试用/解锁 ' + sk.nameZh), sk.cost, function () {
                tempSkin = id;
                if (OS.state.coins >= 0) {
                  skinSave.unlocked[id] = true;
                  skinSave.selected = id;
                  saveSkinSave(skinSave);
                }
                OS.toast(bi('Skin ready: ' + sk.nameEn + '!', '皮肤已就绪：' + sk.nameZh));
                renderMenu();
              });
            }
          };
        });
        wrap.querySelector('#ss-big-start').onclick = function () {
          OS.promptBoost(bi('Start BIG (0.92m)', '大体型开局 (0.92m)'), 35, function () {
            startSizeBoost = true;
            initMatch();
          });
        };
        wrap.querySelector('#ss-play-btn').onclick = function () { OS.sfx('tap'); initMatch(); };
      }

      function renderPlayShell() {
        wrap.innerHTML =
          '<div id="ss-stage" style="position:relative;width:100%;max-width:360px;">' +
            '<canvas id="ss-canvas" style="width:100%;height:390px;display:block;border-radius:18px;border:2.5px solid #4f46e5;box-shadow:0 8px 22px rgba(15,23,42,0.2);touch-action:none;cursor:grab;background:#86efac;"></canvas>' +
            '<div id="ss-overlay" style="display:none;position:absolute;inset:0;background:rgba(15,23,42,0.58);border-radius:18px;align-items:center;justify-content:center;padding:16px;"></div>' +
          '</div>' +
          '<div style="width:100%;max-width:360px;display:flex;gap:8px;align-items:center;justify-content:space-between;">' +
            '<button class="btn" id="ss-menu-btn" style="padding:10px 11px;font-size:0.78rem;">' + bi('Skins', '皮肤') + '</button>' +
            '<button class="btn btn-reward" id="ss-mag-btn" style="padding:10px 12px;font-size:0.8rem;">🧲 ' + bi('Magnet', '磁铁') + '</button>' +
            '<button class="btn" id="ss-dash-btn" style="flex:1;padding:11px 14px;background:#6366f1;color:#fff;border:none;font-size:0.9rem;font-weight:900;box-shadow:0 3px 0 #4338ca;border-radius:12px;">💨 ' + bi('DASH', '冲刺') + '</button>' +
          '</div>';

        canvasEl = wrap.querySelector('#ss-canvas');
        const rect = canvasEl.getBoundingClientRect();
        viewW = Math.max(300, Math.round(rect.width || 348));
        viewH = Math.max(320, Math.round(rect.height || 390));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvasEl.width = viewW * dpr;
        canvasEl.height = viewH * dpr;
        ctx = canvasEl.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        canvasEl.addEventListener('pointerdown', function (e) {
          if (mode !== 'play') return;
          const b = canvasEl.getBoundingClientRect();
          joy.active = true;
          joy.id = e.pointerId;
          joy.sx = e.clientX - b.left;
          joy.sy = e.clientY - b.top;
          joy.dx = 0; joy.dy = 0;
          try { canvasEl.setPointerCapture(e.pointerId); } catch (err) {}
        });
        canvasEl.addEventListener('pointermove', function (e) {
          if (!joy.active || e.pointerId !== joy.id) return;
          const b = canvasEl.getBoundingClientRect();
          joy.dx = (e.clientX - b.left) - joy.sx;
          joy.dy = (e.clientY - b.top) - joy.sy;
        });
        function endJoy(e) {
          if (e.pointerId === joy.id) { joy.active = false; joy.dx = 0; joy.dy = 0; }
        }
        canvasEl.addEventListener('pointerup', endJoy);
        canvasEl.addEventListener('pointercancel', endJoy);

        wrap.querySelector('#ss-dash-btn').onclick = triggerDash;
        wrap.querySelector('#ss-mag-btn').onclick = function () {
          if (mode !== 'play') return;
          if (magnetTime > 0) { OS.toast(bi('Magnet already active!', '磁铁正在生效！')); return; }
          OS.promptBoost(bi('Fruit Magnet (10s)', '水果磁铁 (10秒)'), 35, function () {
            magnetTime = 10;
            OS.sfx('good');
          });
        };
        wrap.querySelector('#ss-menu-btn').onclick = renderMenu;
      }

      function renderResultOverlay() {
        const ov = wrap.querySelector('#ss-overlay');
        if (!ov) return;
        const ranked = rivals.concat([player]).sort(function (a, b) { return b.size - a.size; });
        const rank = ranked.indexOf(player) + 1;
        ov.style.display = 'flex';
        if (mode === 'eaten') {
          ov.innerHTML =
            '<div style="width:100%;max-width:280px;background:#fff5e3;border-radius:18px;padding:18px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,0.28);">' +
              '<div style="font-size:2rem;">😵</div>' +
              '<div style="font-weight:900;font-size:1.18rem;color:#be123c;margin:4px 0;">' + bi('Swallowed by a Bigger Slime!', '被更大的史莱姆吞啦！') + '</div>' +
              '<div style="font-size:0.85rem;color:#475569;margin-bottom:12px;">' + bi('Size reached: ', '当前体型: ') + '<strong>' + player.size.toFixed(2) + 'm</strong></div>' +
              '<button id="ss-revive" class="btn btn-reward" style="width:100%;padding:11px;margin-bottom:8px;">🛡️ ' + bi('Keep Size & Revive', '保留体型复活') + '</button>' +
              '<button id="ss-respawn" class="btn btn-primary" style="width:100%;padding:10px;">↻ ' + bi('Respawn Free', '免费重生') + '</button>' +
            '</div>';
          ov.querySelector('#ss-revive').onclick = function () {
            OS.promptBoost(bi('Revive & Keep ' + player.size.toFixed(2) + 'm', '保留体型复活'), 40, function () {
              player.shield = 3.0;
              mode = 'play';
              ov.style.display = 'none';
            });
          };
          ov.querySelector('#ss-respawn').onclick = function () {
            player.size = 0.44;
            player.belly = [makeBellyItem('cherry')];
            player.x = WORLD_W / 2; player.y = WORLD_H / 2;
            player.shield = 2.5;
            mode = 'play';
            ov.style.display = 'none';
          };
        } else {
          const coinsEarned = Math.max(15, Math.round(player.size * 22) + (rank === 1 ? 35 : 0));
          OS.addCoins(coinsEarned);
          ov.innerHTML =
            '<div style="width:100%;max-width:290px;background:#fff5e3;border-radius:18px;padding:18px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,0.28);">' +
              '<div style="font-size:2.1rem;">' + (rank === 1 ? '👑' : '🎉') + '</div>' +
              '<div style="font-weight:900;font-size:1.25rem;color:#4f46e5;">' + bi('Rank #' + rank + ' · ' + player.size.toFixed(2) + 'm', '第 ' + rank + ' 名 · ' + player.size.toFixed(2) + 'm') + '</div>' +
              '<div style="font-size:0.84rem;color:#15803d;font-weight:800;margin:4px 0 12px;">+' + coinsEarned + ' ⚡ ' + bi('Coins earned!', '金币奖励！') + '</div>' +
              (!extraTimeUsed ? '<button id="ss-extratime" class="btn btn-reward" style="width:100%;padding:10px;margin-bottom:8px;">⏱ ' + bi('+30s Extra Time to Win #1!', '加时 30 秒冲第一！') + '</button>' : '') +
              '<button id="ss-again" class="btn btn-primary" style="width:100%;padding:11px;">▶ ' + bi('Play Again', '再来一局') + '</button>' +
            '</div>';
          const extBtn = ov.querySelector('#ss-extratime');
          if (extBtn) {
            extBtn.onclick = function () {
              OS.promptBoost(bi('+30s Extra Time', '加时 30 秒'), 35, function () {
                extraTimeUsed = true;
                timeLeft = 30;
                player.shield = 2.0;
                mode = 'play';
                ov.style.display = 'none';
              });
            };
          }
          ov.querySelector('#ss-again').onclick = initMatch;
        }
      }

      renderMenu();
      return function () {
        destroyed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }
  });
})();
