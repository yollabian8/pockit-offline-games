// Western Board, Card & Word Classics (6-10):
// 6. Four in a Row (Connect 4), 7. American Checkers, 8. TriPeaks Quick Solitaire,
// 9. Dots & Boxes, 10. Word Rescue (Family Hangman)
(function () {
  const OS = window.PockitOS;

  // ==========================================================================
  // 6. FOUR IN A ROW (CONNECT 4 — vs SMART AI & 2-PLAYER)
  // ==========================================================================
  OS.registerGame({
    id: 'connect4',
    title: 'Four in a Row',
    icon: '🔴',
    cats: ['2p', 'brain'],
    badge: '1P / 2P CLASSIC',
    meta: 'Drop & Connect 4',
    desc: 'Drop discs into the 7×6 rack to connect 4! Challenge Smart AI or a friend.',
    gradient: 'linear-gradient(135deg, #ef4444, #f59e0b)',
    formatBest: function (v) { return v + ' Wins'; },
    mount: function (root) {
      const ROWS = 6, COLS = 7;
      let board = [];
      let turn = 1; // 1 = Red, 2 = Yellow (AI or P2)
      let vsAi = true;
      let over = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<button class="btn selected" id="c4-ai">🤖 vs AI</button>' +
          '<button class="btn" id="c4-2p">👥 2 Players</button>' +
          '<button class="btn btn-primary" id="c4-new">New Match</button>' +
        '</div>' +
        '<div id="c4-msg" class="banner-note">🔴 Your Turn (Tap any column)</div>' +
        '<div id="c4-rack" style="width:min(350px,92vw);background:#1d4ed8;padding:10px;border-radius:18px;display:grid;grid-template-columns:repeat(7,1fr);gap:7px;box-shadow:inset 0 4px 12px rgba(0,0,0,0.28);"></div>';
      root.appendChild(wrap);

      const rackEl = wrap.querySelector('#c4-rack');
      const msgEl = wrap.querySelector('#c4-msg');

      function init() {
        board = Array.from({ length: ROWS }, function () { return Array(COLS).fill(0); });
        turn = 1;
        over = false;
        msgEl.textContent = '🔴 Red\'s Turn — Tap a column!';
        render();
      }

      function lowestRow(b, col) {
        for (let r = ROWS - 1; r >= 0; r--) if (b[r][col] === 0) return r;
        return -1;
      }

      function checkWin(b, p) {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (b[r][c] !== p) continue;
            if (c + 3 < COLS && b[r][c+1] === p && b[r][c+2] === p && b[r][c+3] === p) return true;
            if (r + 3 < ROWS && b[r+1][c] === p && b[r+2][c] === p && b[r+3][c] === p) return true;
            if (r + 3 < ROWS && c + 3 < COLS && b[r+1][c+1] === p && b[r+2][c+2] === p && b[r+3][c+3] === p) return true;
            if (r + 3 < ROWS && c - 3 >= 0 && b[r+1][c-1] === p && b[r+2][c-2] === p && b[r+3][c-3] === p) return true;
          }
        }
        return false;
      }

      function aiChooseCol() {
        const valid = [];
        for (let c = 0; c < COLS; c++) if (lowestRow(board, c) !== -1) valid.push(c);
        // 1. Win immediately
        for (let i = 0; i < valid.length; i++) {
          const c = valid[i], r = lowestRow(board, c);
          board[r][c] = 2;
          const w = checkWin(board, 2);
          board[r][c] = 0;
          if (w) return c;
        }
        // 2. Block Red immediate win
        for (let i = 0; i < valid.length; i++) {
          const c = valid[i], r = lowestRow(board, c);
          board[r][c] = 1;
          const w = checkWin(board, 1);
          board[r][c] = 0;
          if (w) return c;
        }
        // 3. Avoid gifting Red a win on the row directly above
        const safe = valid.filter(function (c) {
          const r = lowestRow(board, c);
          if (r <= 0) return true;
          board[r][c] = 2;
          board[r - 1][c] = 1;
          const bad = checkWin(board, 1);
          board[r - 1][c] = 0;
          board[r][c] = 0;
          return !bad;
        });
        const pool = safe.length ? safe : valid;
        pool.sort(function (a, b) { return Math.abs(a - 3) - Math.abs(b - 3); });
        return Math.random() < 0.75 ? pool[0] : pool[Math.floor(Math.random() * pool.length)];
      }

      function dropCol(col) {
        if (over) return;
        const r = lowestRow(board, col);
        if (r === -1) return;
        board[r][col] = turn;

        if (checkWin(board, turn)) {
          over = true;
          if (turn === 1) {
            const wins = (OS.getBest('connect4', 0) || 0) + 1;
            OS.recordWin('connect4', 45, wins, 'max');
            msgEl.textContent = '🎉 Red Connects 4! (+45 🪙)';
          } else {
            OS.sfx(vsAi ? 'fail' : 'win');
            msgEl.textContent = vsAi ? '🤖 Yellow AI Connects 4! Rematch?' : '🎉 Yellow Connects 4!';
          }
          render();
          return;
        }

        const full = board[0].every(function (v) { return v !== 0; });
        if (full) {
          over = true;
          msgEl.textContent = 'Draw! Board is full.';
          render();
          return;
        }

        OS.sfx('tap');
        turn = turn === 1 ? 2 : 1;
        msgEl.textContent = turn === 1 ? '🔴 Red\'s Turn' : (vsAi ? '🟡 AI thinking...' : '🟡 Yellow\'s Turn');
        render();

        if (vsAi && turn === 2 && !over) {
          setTimeout(function () { dropCol(aiChooseCol()); }, 260);
        }
      }

      function render() {
        rackEl.innerHTML = '';
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const hole = document.createElement('div');
            hole.style.aspectRatio = '1 / 1';
            hole.style.borderRadius = '50%';
            hole.style.cursor = 'pointer';
            const v = board[r][c];
            hole.style.background = v === 1 ? '#ef4444' : (v === 2 ? '#facc15' : '#0f172a');
            hole.style.boxShadow = v ? 'inset 0 -3px 6px rgba(0,0,0,0.28)' : 'inset 0 3px 6px rgba(0,0,0,0.5)';
            hole.onclick = function () {
              if (vsAi && turn === 2) return;
              dropCol(c);
            };
            rackEl.appendChild(hole);
          }
        }
      }

      const bAi = wrap.querySelector('#c4-ai'), b2p = wrap.querySelector('#c4-2p');
      bAi.onclick = function () { vsAi = true; bAi.classList.add('selected'); b2p.classList.remove('selected'); init(); };
      b2p.onclick = function () { vsAi = false; b2p.classList.add('selected'); bAi.classList.remove('selected'); init(); };
      wrap.querySelector('#c4-new').onclick = function () { OS.sfx('tap'); init(); };
      init();
    }
  });

  // ==========================================================================
  // 7. AMERICAN CHECKERS / DRAUGHTS (Soft-Locked Game #2 — vs AI & 2P)
  // ==========================================================================
  OS.registerGame({
    id: 'checkers',
    title: 'Checkers',
    icon: '👑',
    cats: ['2p', 'brain'],
    badge: 'BOARD CLASSIC',
    meta: 'Jumps & Kings',
    desc: 'Classic 8×8 American Checkers! Jump opponent pieces and crown Kings.',
    gradient: 'linear-gradient(135deg, #b91c1c, #475569)',
    lockedByDefault: true,
    formatBest: function (v) { return v + ' Wins'; },
    mount: function (root) {
      // Piece codes: 0 empty, 1 Red man, 2 Red King, -1 Black man, -2 Black King
      let b = [];
      let turn = 1; // 1 = Red (bottom, moves up), -1 = Black (top, moves down)
      let vsAi = true;
      let sel = null;
      let lockPiece = null; // For multi-jump continuation
      let over = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<button class="btn selected" id="ck-ai">🤖 vs AI</button>' +
          '<button class="btn" id="ck-2p">👥 2 Players</button>' +
          '<button class="btn btn-primary" id="ck-new">New Board</button>' +
        '</div>' +
        '<div id="ck-msg" class="banner-note">🔴 Red\'s Turn</div>' +
        '<div id="ck-board" style="width:min(344px,92vw);height:min(344px,92vw);display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border:4px solid #334155;border-radius:12px;overflow:hidden;"></div>';
      root.appendChild(wrap);

      const boardEl = wrap.querySelector('#ck-board');
      const msgEl = wrap.querySelector('#ck-msg');

      function init() {
        b = Array.from({ length: 8 }, function () { return Array(8).fill(0); });
        for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = -1;
        for (let r = 5; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) b[r][c] = 1;
        turn = 1;
        sel = null;
        lockPiece = null;
        over = false;
        msgEl.textContent = '🔴 Red\'s Turn — Tap a piece to move!';
        render();
      }

      function dirsFor(val) {
        if (Math.abs(val) === 2) return [[-1,-1],[-1,1],[1,-1],[1,1]];
        return val > 0 ? [[-1,-1],[-1,1]] : [[1,-1],[1,1]];
      }

      function movesForPiece(r, c, jumpsOnly) {
        const val = b[r][c];
        if (!val) return [];
        const side = val > 0 ? 1 : -1;
        const out = [];
        dirsFor(val).forEach(function (d) {
          const r1 = r + d[0], c1 = c + d[1];
          const r2 = r + d[0] * 2, c2 = c + d[1] * 2;
          if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && b[r1][c1] * side < 0 && b[r2][c2] === 0) {
            out.push({ from: [r, c], to: [r2, c2], jump: [r1, c1] });
          } else if (!jumpsOnly && r1 >= 0 && r1 < 8 && c1 >= 0 && c1 < 8 && b[r1][c1] === 0) {
            out.push({ from: [r, c], to: [r1, c1], jump: null });
          }
        });
        return out;
      }

      function allMoves(side) {
        let jumps = [], steps = [];
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if (b[r][c] * side <= 0) continue;
            if (lockPiece && (lockPiece[0] !== r || lockPiece[1] !== c)) continue;
            movesForPiece(r, c, false).forEach(function (m) {
              if (m.jump) jumps.push(m); else if (!lockPiece) steps.push(m);
            });
          }
        }
        return jumps.length ? jumps : steps;
      }

      function applyMove(m) {
        const fr = m.from[0], fc = m.from[1];
        const tr = m.to[0], tc = m.to[1];
        let piece = b[fr][fc];
        b[fr][fc] = 0;
        if (m.jump) b[m.jump[0]][m.jump[1]] = 0;

        let crowned = false;
        if (piece === 1 && tr === 0) { piece = 2; crowned = true; }
        if (piece === -1 && tr === 7) { piece = -2; crowned = true; }
        b[tr][tc] = piece;

        if (m.jump && !crowned) {
          const followJumps = movesForPiece(tr, tc, true);
          if (followJumps.length > 0) {
            lockPiece = [tr, tc];
            sel = [tr, tc];
            OS.sfx('good');
            render();
            if (vsAi && turn === -1) {
              setTimeout(function () { applyMove(followJumps[0]); }, 280);
            }
            return;
          }
        }

        lockPiece = null;
        sel = null;
        turn = -turn;
        const nextLegal = allMoves(turn);
        if (!nextLegal.length) {
          over = true;
          if (turn === -1) {
            const w = (OS.getBest('checkers', 0) || 0) + 1;
            OS.recordWin('checkers', 60, w, 'max');
            msgEl.textContent = '🎉 Red Wins Checkers! (+60 🪙)';
          } else {
            OS.sfx(vsAi ? 'fail' : 'win');
            msgEl.textContent = vsAi ? '🤖 Black AI Wins!' : '🎉 Black Wins!';
          }
          render();
          return;
        }

        OS.sfx(m.jump ? 'good' : 'tap');
        msgEl.textContent = turn === 1 ? '🔴 Red\'s Turn' : (vsAi ? '⚫ AI thinking...' : '⚫ Black\'s Turn');
        render();

        if (vsAi && turn === -1 && !over) {
          setTimeout(function () {
            const opts = allMoves(-1);
            // Prefer kinging or jumping
            opts.sort(function (a, b2) {
              const sa = (a.jump ? 10 : 0) + (a.to[0] === 7 ? 5 : 0);
              const sb = (b2.jump ? 10 : 0) + (b2.to[0] === 7 ? 5 : 0);
              return sb - sa;
            });
            applyMove(opts[0]);
          }, 300);
        }
      }

      function render() {
        const legal = over ? [] : allMoves(turn);
        const selTargets = {};
        if (sel) {
          legal.forEach(function (m) {
            if (m.from[0] === sel[0] && m.from[1] === sel[1]) {
              selTargets[m.to[0] + ',' + m.to[1]] = m;
            }
          });
        }

        boardEl.innerHTML = '';
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const sq = document.createElement('div');
            const dark = (r + c) % 2 === 1;
            const isSel = sel && sel[0] === r && sel[1] === c;
            const targetMove = selTargets[r + ',' + c];

            sq.style.background = targetMove ? 'rgba(16,185,129,0.45)' : (dark ? '#334155' : '#e2e8f0');
            sq.style.display = 'grid';
            sq.style.placeItems = 'center';
            sq.style.cursor = dark ? 'pointer' : 'default';

            const val = b[r][c];
            if (val !== 0) {
              const disc = document.createElement('div');
              disc.style.width = '76%';
              disc.style.height = '76%';
              disc.style.borderRadius = '50%';
              disc.style.background = val > 0 ? '#ef4444' : '#0f172a';
              disc.style.border = isSel ? '3px solid #facc15' : '2px solid rgba(255,255,255,0.45)';
              disc.style.display = 'grid';
              disc.style.placeItems = 'center';
              disc.style.fontSize = '0.95rem';
              if (Math.abs(val) === 2) disc.textContent = '👑';
              sq.appendChild(disc);
            } else if (targetMove) {
              const dot = document.createElement('div');
              dot.style.width = '30%';
              dot.style.height = '30%';
              dot.style.borderRadius = '50%';
              dot.style.background = '#10b981';
              sq.appendChild(dot);
            }

            sq.onclick = function () {
              if (over || (vsAi && turn === -1)) return;
              if (targetMove) { applyMove(targetMove); return; }
              if (val * turn > 0) {
                if (lockPiece && (lockPiece[0] !== r || lockPiece[1] !== c)) return;
                sel = [r, c];
                OS.sfx('tap');
                render();
              }
            };
            boardEl.appendChild(sq);
          }
        }
      }

      const bAi = wrap.querySelector('#ck-ai'), b2p = wrap.querySelector('#ck-2p');
      bAi.onclick = function () { vsAi = true; bAi.classList.add('selected'); b2p.classList.remove('selected'); init(); };
      b2p.onclick = function () { vsAi = false; b2p.classList.add('selected'); bAi.classList.remove('selected'); init(); };
      wrap.querySelector('#ck-new').onclick = function () { OS.sfx('tap'); init(); };
      init();
    }
  });

  // ==========================================================================
  // 8. QUICK SOLITAIRE (TRIPEAKS / GOLF ±1 CARD CLEAR + WILD JOKER BOOST)
  // ==========================================================================
  OS.registerGame({
    id: 'solitaire',
    title: 'Quick Solitaire',
    icon: '🃏',
    cats: ['word', 'brain'],
    badge: 'CARD CLASSIC',
    meta: '±1 Rank Streak Clear',
    desc: 'Clear all 5 columns by tapping cards 1 higher or 1 lower than your active card!',
    gradient: 'linear-gradient(135deg, #059669, #0284c7)',
    lockedByDefault: true,
    formatBest: function (v) { return v + ' Cleared'; },
    mount: function (root) {
      const SUITS = ['♠', '♥', '♣', '♦'];
      const LABELS = ['', 'A','2','3','4','5','6','7','8','9','10','J','Q','K'];
      let cols = [];
      let stock = [];
      let active = null; // { r: 1..13, s: '♠' } or { wild: true }
      let over = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '12px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<button class="btn btn-reward" id="so-joker">🃏 Wild Joker</button>' +
          '<button class="btn btn-primary" id="so-deal">New Deal</button>' +
        '</div>' +
        '<div id="so-msg" class="banner-note">Tap any bottom card ±1 from the active card (K ↔ A wraps!)</div>' +
        '<div id="so-cols" style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;width:min(360px,94vw);min-height:210px;"></div>' +
        '<div style="display:flex;align-items:center;gap:16px;margin-top:6px;">' +
          '<div id="so-stock" style="width:66px;height:92px;border-radius:10px;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;display:grid;place-items:center;font-weight:900;cursor:pointer;box-shadow:var(--shadow);"></div>' +
          '<div id="so-active" style="width:66px;height:92px;border-radius:10px;background:#fff;color:#111827;border:2px solid var(--primary);display:grid;place-items:center;font-weight:900;font-size:1.25rem;box-shadow:var(--shadow);"></div>' +
        '</div>';
      root.appendChild(wrap);

      const colsEl = wrap.querySelector('#so-cols');
      const stockEl = wrap.querySelector('#so-stock');
      const activeEl = wrap.querySelector('#so-active');
      const msgEl = wrap.querySelector('#so-msg');

      function deal() {
        const deck = [];
        for (let s = 0; s < 4; s++) {
          for (let r = 1; r <= 13; r++) deck.push({ r: r, s: SUITS[s] });
        }
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
        }
        cols = [];
        for (let c = 0; c < 5; c++) cols.push(deck.splice(0, 5)); // 25 cards in 5 columns
        active = deck.pop();
        stock = deck.slice(0, 16); // 16 draw cards for balanced difficulty
        over = false;
        msgEl.textContent = 'Tap a bottom card ±1 from ' + LABELS[active.r] + active.s + ' (K ↔ A wraps!)';
        render();
      }

      function canMatch(card) {
        if (active.wild) return true;
        const diff = Math.abs(card.r - active.r);
        return diff === 1 || diff === 12;
      }

      function anyPlayable() {
        if (stock.length > 0) return true;
        return cols.some(function (col) { return col.length > 0 && canMatch(col[col.length - 1]); });
      }

      function tapCol(cIdx) {
        if (over) return;
        const col = cols[cIdx];
        if (!col.length) return;
        const top = col[col.length - 1];
        if (!canMatch(top)) { OS.sfx('fail'); return; }
        active = col.pop();
        OS.sfx('good');

        if (cols.every(function (c) { return c.length === 0; })) {
          over = true;
          const wins = (OS.getBest('solitaire', 0) || 0) + 1;
          OS.recordWin('solitaire', 65, wins, 'max');
          msgEl.textContent = '🎉 Tableau Cleared! Solitaire Win (+65 🪙)';
        } else if (!anyPlayable()) {
          msgEl.textContent = 'No moves left! Use "🃏 Wild Joker" or New Deal.';
        } else {
          msgEl.textContent = 'Nice! Match ±1 from ' + LABELS[active.r] + active.s;
        }
        render();
      }

      function renderCardFace(c) {
        if (c.wild) return '<span style="color:#d97706;">🃏 WILD</span>';
        const red = c.s === '♥' || c.s === '♦';
        return '<span style="color:' + (red ? '#e11d48' : '#0f172a') + ';">' + LABELS[c.r] + c.s + '</span>';
      }

      function render() {
        colsEl.innerHTML = '';
        cols.forEach(function (col, cIdx) {
          const stack = document.createElement('div');
          stack.style.position = 'relative';
          stack.style.height = '200px';
          col.forEach(function (card, idx) {
            const isFront = idx === col.length - 1;
            const el = document.createElement('div');
            el.style.position = 'absolute';
            el.style.top = (idx * 26) + 'px';
            el.style.left = '0';
            el.style.right = '0';
            el.style.height = '82px';
            el.style.borderRadius = '10px';
            el.style.background = '#ffffff';
            el.style.border = isFront && canMatch(card) ? '2px solid #10b981' : '1px solid #cbd5e1';
            el.style.boxShadow = '0 3px 8px rgba(0,0,0,0.12)';
            el.style.padding = '5px 7px';
            el.style.fontWeight = '900';
            el.style.fontSize = '0.95rem';
            el.style.cursor = isFront ? 'pointer' : 'default';
            el.innerHTML = renderCardFace(card);
            if (isFront) el.onclick = function () { tapCol(cIdx); };
            stack.appendChild(el);
          });
          colsEl.appendChild(stack);
        });

        stockEl.innerHTML = stock.length > 0 ? ('Draw<br>' + stock.length) : 'Empty';
        stockEl.style.opacity = stock.length > 0 ? '1' : '0.4';
        activeEl.innerHTML = renderCardFace(active);
      }

      stockEl.onclick = function () {
        if (over || !stock.length) return;
        active = stock.pop();
        OS.sfx('tap');
        if (!anyPlayable()) msgEl.textContent = 'Out of cards! Use "🃏 Wild Joker" to keep clearing!';
        render();
      };

      wrap.querySelector('#so-joker').onclick = function () {
        if (over) return;
        OS.promptBoost('Wild Joker Card', 40, function () {
          active = { wild: true };
          msgEl.textContent = '🃏 Wild Joker Active — Tap ANY column card!';
          render();
        });
      };
      wrap.querySelector('#so-deal').onclick = function () { OS.sfx('tap'); deal(); };
      deal();
    }
  });

  // ==========================================================================
  // 9. DOTS & BOXES (CLASSIC WESTERN PAPER-AND-PENCIL STRATEGY: 1P AI & 2P)
  // ==========================================================================
  OS.registerGame({
    id: 'dotsboxes',
    title: 'Dots & Boxes',
    icon: '✏️',
    cats: ['2p', 'brain'],
    badge: '1P / 2P STRATEGY',
    meta: 'Claim the Grid',
    desc: 'Connect adjacent dots! Closing a box scores a point AND grants an extra turn.',
    gradient: 'linear-gradient(135deg, #6366f1, #0ea5e9)',
    mount: function (root) {
      const N = 4; // 4x4 boxes
      let hEdges = [];
      let vEdges = [];
      let boxes = [];
      let turn = 1; // 1 = Blue, 2 = Rose (AI or P2)
      let vsAi = true;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<button class="btn selected" id="db-ai">🤖 vs AI</button>' +
          '<button class="btn" id="db-2p">👥 2 Players</button>' +
          '<div class="stat"><div class="stat-lbl">BLUE : ROSE</div><div class="stat-num" id="db-sc">0 : 0</div></div>' +
          '<button class="btn btn-primary" id="db-new">Restart</button>' +
        '</div>' +
        '<div id="db-msg" class="banner-note">🔵 Your Turn — Tap any gray line!</div>' +
        '<svg id="db-svg" viewBox="0 0 300 300" style="width:min(320px,88vw);height:min(320px,88vw);background:var(--bg-soft);border-radius:18px;"></svg>';
      root.appendChild(wrap);

      const svg = wrap.querySelector('#db-svg');
      const scEl = wrap.querySelector('#db-sc');
      const msgEl = wrap.querySelector('#db-msg');

      function init() {
        hEdges = Array.from({ length: N + 1 }, function () { return Array(N).fill(0); });
        vEdges = Array.from({ length: N }, function () { return Array(N + 1).fill(0); });
        boxes = Array.from({ length: N }, function () { return Array(N).fill(0); });
        turn = 1;
        msgEl.textContent = '🔵 Blue\'s Turn — Tap a line!';
        render();
      }

      function countSides(r, c) {
        return (hEdges[r][c] ? 1 : 0) + (hEdges[r+1][c] ? 1 : 0) + (vEdges[r][c] ? 1 : 0) + (vEdges[r][c+1] ? 1 : 0);
      }

      function claimEdge(kind, r, c) {
        if (kind === 'h') { if (hEdges[r][c]) return; hEdges[r][c] = turn; }
        else { if (vEdges[r][c]) return; vEdges[r][c] = turn; }

        let claimed = 0;
        for (let br = 0; br < N; br++) {
          for (let bc = 0; bc < N; bc++) {
            if (boxes[br][bc] === 0 && countSides(br, bc) === 4) {
              boxes[br][bc] = turn;
              claimed++;
            }
          }
        }

        let s1 = 0, s2 = 0;
        for (let br = 0; br < N; br++) for (let bc = 0; bc < N; bc++) {
          if (boxes[br][bc] === 1) s1++; else if (boxes[br][bc] === 2) s2++;
        }
        scEl.textContent = s1 + ' : ' + s2;

        if (s1 + s2 === N * N) {
          if (s1 > s2) {
            OS.recordWin('dotsboxes', 45, s1, 'max');
            msgEl.textContent = '🎉 Blue Wins ' + s1 + ' to ' + s2 + '! (+45 🪙)';
          } else if (s2 > s1) {
            OS.sfx(vsAi ? 'fail' : 'win');
            msgEl.textContent = (vsAi ? '🤖 AI Wins ' : '🎉 Rose Wins ') + s2 + ' to ' + s1 + '!';
          } else {
            msgEl.textContent = 'Tie Game ' + s1 + ':' + s2 + '!';
          }
          render();
          return;
        }

        if (claimed === 0) {
          turn = turn === 1 ? 2 : 1;
          OS.sfx('tap');
        } else {
          OS.sfx('good');
        }

        msgEl.textContent = turn === 1 ? '🔵 Blue\'s Turn' : (vsAi ? '🔴 AI Turn...' : '🔴 Rose\'s Turn');
        render();

        if (vsAi && turn === 2) {
          setTimeout(aiStep, 260);
        }
      }

      function aiStep() {
        const all = [];
        for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) if (!hEdges[r][c]) all.push(['h', r, c]);
        for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) if (!vEdges[r][c]) all.push(['v', r, c]);
        if (!all.length) return;

        // 1. Complete any 3-sided box!
        for (let i = 0; i < all.length; i++) {
          const m = all[i];
          if (wouldClose(m)) { claimEdge(m[0], m[1], m[2]); return; }
        }
        // 2. Avoid creating a 3rd side if possible
        const safe = all.filter(function (m) { return !wouldGiveThirdSide(m); });
        const pick = safe.length ? safe[Math.floor(Math.random() * safe.length)] : all[Math.floor(Math.random() * all.length)];
        claimEdge(pick[0], pick[1], pick[2]);
      }

      function adjBoxes(m) {
        const out = [];
        const k = m[0], r = m[1], c = m[2];
        if (k === 'h') {
          if (r > 0) out.push([r - 1, c]);
          if (r < N) out.push([r, c]);
        } else {
          if (c > 0) out.push([r, c - 1]);
          if (c < N) out.push([r, c]);
        }
        return out;
      }
      function wouldClose(m) { return adjBoxes(m).some(function (b) { return countSides(b[0], b[1]) === 3; }); }
      function wouldGiveThirdSide(m) { return adjBoxes(m).some(function (b) { return countSides(b[0], b[1]) === 2; }); }

      function render() {
        const OFF = 34, GAP = 58;
        let out = '';

        // Filled boxes
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            if (!boxes[r][c]) continue;
            const col = boxes[r][c] === 1 ? 'rgba(59,130,246,0.28)' : 'rgba(244,63,94,0.28)';
            const lbl = boxes[r][c] === 1 ? 'P1' : (vsAi ? 'AI' : 'P2');
            out += '<rect x="' + (OFF + c * GAP + 5) + '" y="' + (OFF + r * GAP + 5) + '" width="' + (GAP - 10) + '" height="' + (GAP - 10) + '" rx="8" fill="' + col + '"/>';
            out += '<text x="' + (OFF + c * GAP + GAP / 2) + '" y="' + (OFF + r * GAP + GAP / 2 + 5) + '" text-anchor="middle" font-weight="900" font-size="14" fill="currentColor">' + lbl + '</text>';
          }
        }

        // Horizontal edges
        for (let r = 0; r <= N; r++) {
          for (let c = 0; c < N; c++) {
            const x1 = OFF + c * GAP, y1 = OFF + r * GAP, x2 = x1 + GAP;
            const v = hEdges[r][c];
            const stroke = v === 1 ? '#3b82f6' : (v === 2 ? '#f43f5e' : 'rgba(148,163,184,0.35)');
            out += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y1 + '" stroke="' + stroke + '" stroke-width="7" stroke-linecap="round"/>';
            if (!v) out += '<rect data-db="h,' + r + ',' + c + '" x="' + (x1 + 4) + '" y="' + (y1 - 13) + '" width="' + (GAP - 8) + '" height="26" fill="transparent" style="cursor:pointer;"/>';
          }
        }

        // Vertical edges
        for (let r = 0; r < N; r++) {
          for (let c = 0; c <= N; c++) {
            const x1 = OFF + c * GAP, y1 = OFF + r * GAP, y2 = y1 + GAP;
            const v = vEdges[r][c];
            const stroke = v === 1 ? '#3b82f6' : (v === 2 ? '#f43f5e' : 'rgba(148,163,184,0.35)');
            out += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="7" stroke-linecap="round"/>';
            if (!v) out += '<rect data-db="v,' + r + ',' + c + '" x="' + (x1 - 13) + '" y="' + (y1 + 4) + '" width="26" height="' + (GAP - 8) + '" fill="transparent" style="cursor:pointer;"/>';
          }
        }

        // Dots
        for (let r = 0; r <= N; r++) {
          for (let c = 0; c <= N; c++) {
            out += '<circle cx="' + (OFF + c * GAP) + '" cy="' + (OFF + r * GAP) + '" r="5.5" fill="currentColor"/>';
          }
        }

        svg.innerHTML = out;
        svg.querySelectorAll('[data-db]').forEach(function (el) {
          el.onclick = function () {
            if (vsAi && turn === 2) return;
            const p = el.getAttribute('data-db').split(',');
            claimEdge(p[0], Number(p[1]), Number(p[2]));
          };
        });
      }

      const bAi = wrap.querySelector('#db-ai'), b2p = wrap.querySelector('#db-2p');
      bAi.onclick = function () { vsAi = true; bAi.classList.add('selected'); b2p.classList.remove('selected'); scEl.textContent = '0 : 0'; init(); };
      b2p.onclick = function () { vsAi = false; b2p.classList.add('selected'); bAi.classList.remove('selected'); scEl.textContent = '0 : 0'; init(); };
      wrap.querySelector('#db-new').onclick = function () { scEl.textContent = '0 : 0'; init(); };
      init();
    }
  });

  // ==========================================================================
  // 10. WORD RESCUE (FAMILY-SAFE BALLOON HANGMAN + REVEAL LETTER HOOK)
  // ==========================================================================
  OS.registerGame({
    id: 'hangman',
    title: 'Word Rescue',
    icon: '🎈',
    cats: ['word'],
    badge: 'TRIVIA WORDS',
    meta: 'Pop-Culture Hangman',
    desc: 'Save the balloons by guessing the secret word across Animals, Countries & Food!',
    gradient: 'linear-gradient(135deg, #f43f5e, #ec4899)',
    lockedByDefault: true,
    formatBest: function (v) { return v + ' Saved'; },
    mount: function (root) {
      const BANK = [
        { cat: '🌍 Country', w: 'AUSTRALIA' }, { cat: '🌍 Country', w: 'CANADA' }, { cat: '🌍 Country', w: 'GERMANY' },
        { cat: '🌍 Country', w: 'BRAZIL' }, { cat: '🌍 Country', w: 'PORTUGAL' }, { cat: '🦁 Animal', w: 'DOLPHIN' },
        { cat: '🦁 Animal', w: 'PENGUIN' }, { cat: '🦁 Animal', w: 'ELEPHANT' }, { cat: '🦁 Animal', w: 'CHEETAH' },
        { cat: '🍔 Food', w: 'PANCAKE' }, { cat: '🍔 Food', w: 'AVOCADO' }, { cat: '🍔 Food', w: 'BURRITO' },
        { cat: '🍔 Food', w: 'CROISSANT' }, { cat: '🚀 Space', w: 'GALAXY' }, { cat: '🚀 Space', w: 'JUPITER' },
        { cat: '🚀 Space', w: 'ASTRONAUT' }
      ];
      let item = null;
      let picked = {};
      let lives = 6;
      let over = false;
      let wins = OS.getBest('hangman', 0) || 0;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '12px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">CATEGORY</div><div class="stat-num" id="hm-cat">-</div></div>' +
          '<button class="btn btn-reward" id="hm-hint">💡 Free Letter</button>' +
          '<button class="btn btn-primary" id="hm-next">Next Word</button>' +
        '</div>' +
        '<div id="hm-balloons" style="font-size:1.8rem;letter-spacing:4px;"></div>' +
        '<div id="hm-word" style="font-size:1.7rem;font-weight:900;letter-spacing:6px;text-align:center;"></div>' +
        '<div id="hm-msg" class="banner-note" style="display:none;"></div>' +
        '<div id="hm-letters" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;width:min(350px,94vw);"></div>';
      root.appendChild(wrap);

      function start() {
        item = BANK[Math.floor(Math.random() * BANK.length)];
        picked = {};
        lives = 6;
        over = false;
        wrap.querySelector('#hm-msg').style.display = 'none';
        render();
      }

      function guess(ch) {
        if (over || picked[ch]) return;
        picked[ch] = true;
        if (item.w.indexOf(ch) === -1) {
          lives--;
          OS.sfx('fail');
          if (lives <= 0) {
            over = true;
            const m = wrap.querySelector('#hm-msg');
            m.textContent = 'Word was: ' + item.w + ' — Tap Next Word!';
            m.style.display = 'block';
          }
        } else {
          OS.sfx('good');
          const solved = item.w.split('').every(function (c) { return !!picked[c]; });
          if (solved) {
            over = true;
            wins++;
            OS.recordWin('hangman', 40, wins, 'max');
            const m = wrap.querySelector('#hm-msg');
            m.textContent = '🎉 Rescued! +40 🪙';
            m.style.display = 'block';
          }
        }
        render();
      }

      function render() {
        wrap.querySelector('#hm-cat').textContent = item.cat;
        wrap.querySelector('#hm-balloons').textContent = '🎈'.repeat(lives) + '💨'.repeat(6 - lives);
        wrap.querySelector('#hm-word').textContent = item.w.split('').map(function (c) {
          return (picked[c] || over) ? c : '_';
        }).join(' ');

        const box = wrap.querySelector('#hm-letters');
        box.innerHTML = '';
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (ch) {
          const b = document.createElement('button');
          b.className = 'btn';
          b.style.padding = '9px 0';
          if (picked[ch]) {
            b.style.opacity = '0.35';
            b.style.background = item.w.indexOf(ch) !== -1 ? 'var(--accent-green)' : 'var(--bg-soft)';
          }
          b.textContent = ch;
          b.onclick = function () { guess(ch); };
          box.appendChild(b);
        });
      }

      wrap.querySelector('#hm-hint').onclick = function () {
        if (over) return;
        const missing = item.w.split('').filter(function (c) { return !picked[c]; });
        if (!missing.length) return;
        OS.promptBoost('Reveal Secret Letter', 35, function () {
          guess(missing[0]);
        });
      };
      wrap.querySelector('#hm-next').onclick = function () { OS.sfx('tap'); start(); };
      start();
    }
  });
})();
