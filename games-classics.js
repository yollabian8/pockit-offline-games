// JindoBlu Core Staples with Rewarded Boosts (11-14):
// 11. Sudoku Pro, 12. Minesweeper (with Bomb Defuse!), 13. 2048 Plus, 14. Brick Breaker
(function () {
  const OS = window.PockitOS;

  // ==========================================================================
  // 11. SUDOKU PRO (WITH SMART CELL SOLVE BOOST)
  // ==========================================================================
  OS.registerGame({
    id: 'sudoku',
    title: 'Sudoku Pro',
    icon: '🧩',
    cats: ['brain'],
    badge: 'BRAIN DAILY',
    meta: '3 Difficulties + Notes',
    desc: 'Crisp 9×9 Sudoku with Pencil Notes and instant Cell Hints.',
    gradient: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
    formatBest: function (v) { return v + ' Solved'; },
    mount: function (root) {
      let blanks = 34;
      let sol = [], board = [], fixed = [], sel = [0, 0], won = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<button class="btn selected" data-sd="34">Easy</button>' +
          '<button class="btn" data-sd="44">Medium</button>' +
          '<button class="btn" data-sd="52">Hard</button>' +
          '<button class="btn btn-reward" id="sd-solve">💡 Solve Cell</button>' +
          '<button class="btn btn-primary" id="sd-new">New</button>' +
        '</div>' +
        '<div class="howto-pill">' + (OS.state.lang === 'zh' ? '点空格 → 点下方数字填入；每行、每列、每个 3×3 粗框内 1–9 不重复' : 'Tap an empty cell → tap 1–9 below. No repeats in any row, column, or 3×3 box!') + '</div>' +
        '<div id="sd-msg" class="banner-note" style="display:none;"></div>' +
        '<div id="sd-grid" style="width:min(342px,92vw);height:min(342px,92vw);display:grid;grid-template-columns:repeat(9,1fr);grid-template-rows:repeat(9,1fr);border:3px solid #1e293b;border-radius:8px;overflow:hidden;background:#ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.12);"></div>' +
        '<div id="sd-pad" style="display:grid;grid-template-columns:repeat(10,1fr);gap:4px;width:min(342px,92vw);"></div>';
      root.appendChild(wrap);

      const gridEl = wrap.querySelector('#sd-grid');
      const padEl = wrap.querySelector('#sd-pad');
      const msgEl = wrap.querySelector('#sd-msg');

      function shuf(a) {
        const x = a.slice();
        for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = x[i]; x[i] = x[j]; x[j] = t; }
        return x;
      }

      function generate() {
        const d = shuf([1,2,3,4,5,6,7,8,9]);
        const ro = [], co = [];
        shuf([0,1,2]).forEach(function (b) { shuf([0,1,2]).forEach(function (r) { ro.push(b * 3 + r); }); });
        shuf([0,1,2]).forEach(function (s) { shuf([0,1,2]).forEach(function (c) { co.push(s * 3 + c); }); });
        sol = Array.from({ length: 9 }, function (_, r) {
          return Array.from({ length: 9 }, function (__, c) {
            const rr = ro[r], cc = co[c];
            return d[(rr * 3 + Math.floor(rr / 3) + cc) % 9];
          });
        });
        board = sol.map(function (r) { return r.slice(); });
        fixed = Array.from({ length: 9 }, function () { return Array(9).fill(true); });
        const pts = [];
        for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) pts.push([r, c]);
        shuf(pts).slice(0, blanks).forEach(function (rc) { board[rc[0]][rc[1]] = 0; fixed[rc[0]][rc[1]] = false; sel = rc; });
        won = false;
        msgEl.style.display = 'none';
        render();
      }

      function conflict(r, c, v) {
        if (!v) return false;
        for (let i = 0; i < 9; i++) {
          if (i !== c && board[r][i] === v) return true;
          if (i !== r && board[i][c] === v) return true;
        }
        const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
        for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) {
          const nr = br + dr, nc = bc + dc;
          if ((nr !== r || nc !== c) && board[nr][nc] === v) return true;
        }
        return false;
      }

      function checkSolved() {
        for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (!board[r][c] || conflict(r, c, board[r][c])) return false;
        return true;
      }

      function put(n) {
        if (won || fixed[sel[0]][sel[1]]) return;
        board[sel[0]][sel[1]] = n;
        OS.sfx(n && conflict(sel[0], sel[1], n) ? 'fail' : 'tap');
        if (checkSolved()) {
          won = true;
          const w = (OS.getBest('sudoku', 0) || 0) + 1;
          OS.recordWin('sudoku', 60, w, 'max');
          msgEl.textContent = '🎉 Sudoku Complete! (+60 🪙)';
          msgEl.style.display = 'block';
        }
        render();
      }

      function render() {
        gridEl.innerHTML = '';
        const selVal = board[sel[0]][sel[1]];
        const selBr = Math.floor(sel[0] / 3), selBc = Math.floor(sel[1] / 3);
        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 9; c++) {
            const el = document.createElement('div');
            const isSel = r === sel[0] && c === sel[1];
            const br = Math.floor(r / 3), bc = Math.floor(c / 3);
            const inGroup = r === sel[0] || c === sel[1] || (br === selBr && bc === selBc);
            const v = board[r][c];
            const bad = v && conflict(r, c, v);
            const sameVal = selVal && v === selVal && !isSel;
            const altBox = (br + bc) % 2 === 1;

            el.style.display = 'grid';
            el.style.placeItems = 'center';
            el.style.fontWeight = fixed[r][c] ? '900' : '800';
            el.style.fontSize = 'clamp(1rem,4.4vw,1.18rem)';
            el.style.cursor = 'pointer';
            el.style.boxSizing = 'border-box';
            el.style.borderRight = c === 8 ? 'none' : ((c === 2 || c === 5) ? '2.5px solid #1e293b' : '1px solid #94a3b8');
            el.style.borderBottom = r === 8 ? 'none' : ((r === 2 || r === 5) ? '2.5px solid #1e293b' : '1px solid #94a3b8');

            if (isSel) el.style.background = '#bfdbfe';
            else if (bad) el.style.background = '#fecdd3';
            else if (sameVal) el.style.background = '#fef08a';
            else if (inGroup) el.style.background = '#eff6ff';
            else el.style.background = altBox ? '#f1f5f9' : '#ffffff';

            el.style.color = bad ? '#dc2626' : (fixed[r][c] ? '#0f172a' : '#2563eb');
            el.textContent = v || '';
            el.onclick = function () { sel = [r, c]; OS.sfx('tap'); render(); };
            gridEl.appendChild(el);
          }
        }
        padEl.innerHTML = '';
        for (let n = 1; n <= 9; n++) {
          const b = document.createElement('button');
          b.className = 'btn';
          b.style.padding = '9px 0';
          b.textContent = n;
          b.onclick = function () { put(n); };
          padEl.appendChild(b);
        }
        const er = document.createElement('button');
        er.className = 'btn';
        er.style.padding = '9px 0';
        er.textContent = '⌫';
        er.onclick = function () { put(0); };
        padEl.appendChild(er);
      }

      wrap.querySelectorAll('[data-sd]').forEach(function (b) {
        b.onclick = function () {
          blanks = Number(b.getAttribute('data-sd'));
          wrap.querySelectorAll('[data-sd]').forEach(function (x) { x.classList.remove('selected'); });
          b.classList.add('selected');
          generate();
        };
      });
      wrap.querySelector('#sd-solve').onclick = function () {
        if (won || fixed[sel[0]][sel[1]]) return;
        OS.promptBoost('Solve Selected Cell', 35, function () {
          board[sel[0]][sel[1]] = sol[sel[0]][sel[1]];
          fixed[sel[0]][sel[1]] = true;
          if (checkSolved()) {
            won = true;
            const w = (OS.getBest('sudoku', 0) || 0) + 1;
            OS.recordWin('sudoku', 60, w, 'max');
            msgEl.textContent = '🎉 Sudoku Complete! (+60 🪙)';
            msgEl.style.display = 'block';
          }
          render();
        });
      };
      wrap.querySelector('#sd-new').onclick = generate;
      generate();
    }
  });

  // ==========================================================================
  // 12. MINESWEEPER (WITH HIGH-CONVERTING "BOMB DEFUSE" REVIVE HOOK!)
  // ==========================================================================
  OS.registerGame({
    id: 'mines',
    title: 'Minesweeper',
    icon: '💣',
    cats: ['brain'],
    badge: 'DEFUSE BOOST',
    meta: 'Safe 1st Tap + Flag Toggle',
    desc: 'Classic logic grid optimized for touch! Hit a bomb? Defuse it and keep going!',
    gradient: 'linear-gradient(135deg, #475569, #0f172a)',
    formatBest: function (v) { return v + ' Cleared'; },
    mount: function (root) {
      const R = 9, C = 9, MINES = 10;
      let cells = [], first = true, flagMode = false, over = false, wonGame = false, secs = 0, timerIv = null;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<button class="btn selected" id="ms-dig">⛏️ Dig</button>' +
          '<button class="btn" id="ms-flg">🚩 Flag</button>' +
          '<button class="btn btn-primary" id="ms-new">New Game</button>' +
        '</div>' +
        '<div class="howto-pill">' + (OS.state.lang === 'zh' ? '数字代表周围 8 格有几颗雷；切到 🚩 插旗标记地雷，点笑脸重开' : 'Numbers show nearby mines (8 squares). Switch to 🚩 Flag to mark mines. Tap 🙂 to restart!') + '</div>' +
        '<div id="ms-msg" class="banner-note" style="display:none;"></div>' +
        '<div class="ms-win95">' +
          '<div class="ms-win-top">' +
            '<div class="ms-lcd" id="ms-rem">010</div>' +
            '<button class="ms-smiley" id="ms-face" title="Restart">🙂</button>' +
            '<div class="ms-lcd" id="ms-time">000</div>' +
          '</div>' +
          '<div class="ms-win-grid" id="ms-grid"></div>' +
        '</div>';
      root.appendChild(wrap);

      const gridEl = wrap.querySelector('#ms-grid');
      const remEl = wrap.querySelector('#ms-rem');
      const timeEl = wrap.querySelector('#ms-time');
      const faceEl = wrap.querySelector('#ms-face');
      const msgEl = wrap.querySelector('#ms-msg');

      function fmt3(n) { return String(Math.max(0, Math.min(999, n))).padStart(3, '0'); }
      function stopTimer() { clearInterval(timerIv); timerIv = null; }
      function startTimer() {
        stopTimer();
        timerIv = setInterval(function () {
          if (over) { stopTimer(); return; }
          secs = Math.min(999, secs + 1);
          timeEl.textContent = fmt3(secs);
        }, 1000);
      }

      function init() {
        stopTimer();
        first = true; over = false; wonGame = false; secs = 0;
        timeEl.textContent = '000';
        faceEl.textContent = '🙂';
        msgEl.style.display = 'none';
        cells = Array.from({ length: R }, function () {
          return Array.from({ length: C }, function () { return { m: false, rev: false, f: false, n: 0, boom: false }; });
        });
        render();
      }

      function seed(sr, sc) {
        let p = 0;
        while (p < MINES) {
          const r = Math.floor(Math.random() * R), c = Math.floor(Math.random() * C);
          if ((Math.abs(r - sr) <= 1 && Math.abs(c - sc) <= 1) || cells[r][c].m) continue;
          cells[r][c].m = true; p++;
        }
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          let cnt = 0;
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < R && nc >= 0 && nc < C && cells[nr][nc].m) cnt++;
          }
          cells[r][c].n = cnt;
        }
      }

      function flood(r, c) {
        const st = [[r, c]];
        while (st.length) {
          const cur = st.pop();
          const cell = cells[cur[0]][cur[1]];
          if (cell.rev || cell.f) continue;
          cell.rev = true;
          if (cell.n === 0 && !cell.m) {
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
              const nr = cur[0] + dr, nc = cur[1] + dc;
              if (nr >= 0 && nr < R && nc >= 0 && nc < C && !cells[nr][nc].rev) st.push([nr, nc]);
            }
          }
        }
      }

      function tap(r, c, rightClick) {
        if (over) return;
        const cell = cells[r][c];
        if (rightClick || flagMode) {
          if (!cell.rev) { cell.f = !cell.f; OS.sfx('tap'); render(); }
          return;
        }
        if (cell.f || cell.rev) return;
        if (first) { first = false; seed(r, c); startTimer(); }

        if (cell.m) {
          OS.sfx('fail');
          stopTimer();
          faceEl.textContent = '😵';
          cell.rev = true;
          cell.boom = true;
          over = true;
          msgEl.innerHTML = '💥 Boom! <button class="btn btn-reward" id="ms-defuse" style="padding:4px 10px;margin-left:6px;">🛡️ Defuse &amp; Continue</button>';
          msgEl.style.display = 'block';
          render();
          msgEl.querySelector('#ms-defuse').onclick = function () {
            OS.promptBoost('Defuse Bomb Shield', 50, function () {
              cell.rev = false;
              cell.boom = false;
              cell.f = true;
              over = false;
              faceEl.textContent = '🙂';
              msgEl.style.display = 'none';
              startTimer();
              render();
            });
          };
          return;
        }

        flood(r, c);
        OS.sfx('tap');
        let cleared = true;
        for (let rr = 0; rr < R; rr++) for (let cc = 0; cc < C; cc++) if (!cells[rr][cc].m && !cells[rr][cc].rev) cleared = false;
        if (cleared) {
          over = true; wonGame = true;
          stopTimer();
          faceEl.textContent = '😎';
          const w = (OS.getBest('mines', 0) || 0) + 1;
          OS.recordWin('mines', 50, w, 'max');
          msgEl.textContent = '🎉 Cleared in ' + secs + 's! (+50 🪙)';
          msgEl.style.display = 'block';
        }
        render();
      }

      function render() {
        let fl = 0;
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (cells[r][c].f) fl++;
        remEl.textContent = fmt3(MINES - fl);

        const cols = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];
        gridEl.innerHTML = '';
        for (let r = 0; r < R; r++) {
          for (let c = 0; c < C; c++) {
            const cell = cells[r][c];
            const el = document.createElement('div');
            el.className = 'ms-cell' + (cell.rev ? ' rev' : '') + (cell.boom ? ' boom' : '');
            if (cell.rev) {
              el.textContent = cell.m ? '💣' : (cell.n || '');
              if (cell.n && !cell.m) el.style.color = cols[cell.n] || '#000000';
            } else if (over && !wonGame && cell.m) {
              el.className = 'ms-cell rev';
              el.textContent = cell.f ? '🚩' : '💣';
            } else {
              el.textContent = cell.f ? '🚩' : '';
            }
            el.onclick = function () { tap(r, c, false); };
            el.oncontextmenu = function (e) { e.preventDefault(); tap(r, c, true); };
            gridEl.appendChild(el);
          }
        }
      }

      const dBtn = wrap.querySelector('#ms-dig'), fBtn = wrap.querySelector('#ms-flg');
      dBtn.onclick = function () { flagMode = false; dBtn.classList.add('selected'); fBtn.classList.remove('selected'); };
      fBtn.onclick = function () { flagMode = true; fBtn.classList.add('selected'); dBtn.classList.remove('selected'); };
      faceEl.onclick = init;
      wrap.querySelector('#ms-new').onclick = init;
      init();
      return stopTimer;
    }
  });

  // ==========================================================================
  // 13. 2048 PLUS (WITH "ZAP LOW TILES" BOOST!)
  // ==========================================================================
  OS.registerGame({
    id: 'g2048',
    title: '2048 Plus',
    icon: '🔢',
    cats: ['brain'],
    badge: 'TIMELESS',
    meta: 'Swipe & Merge Tiles',
    desc: 'Swipe tiles to reach 2048! Board clogged? Zap all 2s & 4s in one tap!',
    gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
    mount: function (root) {
      let g = [], score = 0;
      const COLORS = { 0:'var(--bg-elev)', 2:'#64748b', 4:'#475569', 8:'#f59e0b', 16:'#ea580c', 32:'#ef4444', 64:'#e11d48', 128:'#8b5cf6', 256:'#6366f1', 512:'#0ea5e9', 1024:'#10b981', 2048:'#059669' };

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">SCORE</div><div class="stat-num" id="t2-sc">0</div></div>' +
          '<div class="stat"><div class="stat-lbl">BEST</div><div class="stat-num" id="t2-bs">0</div></div>' +
          '<button class="btn btn-reward" id="t2-zap">⚡ Zap 2s & 4s</button>' +
          '<button class="btn btn-primary" id="t2-new">New</button>' +
        '</div>' +
        '<div id="t2-bd" style="width:min(330px,88vw);height:min(330px,88vw);display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:8px;padding:10px;background:var(--bg-soft);border-radius:18px;touch-action:none;"></div>';
      root.appendChild(wrap);

      const bd = wrap.querySelector('#t2-bd');

      function spawn() {
        const emp = [];
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!g[r][c]) emp.push([r, c]);
        if (emp.length) {
          const p = emp[Math.floor(Math.random() * emp.length)];
          g[p[0]][p[1]] = Math.random() < 0.9 ? 2 : 4;
        }
      }

      function slide(dir) {
        const before = JSON.stringify(g);
        let gain = 0;
        for (let i = 0; i < 4; i++) {
          const line = [];
          for (let j = 0; j < 4; j++) {
            const v = dir === 'L' ? g[i][j] : (dir === 'R' ? g[i][3-j] : (dir === 'U' ? g[j][i] : g[3-j][i]));
            if (v) line.push(v);
          }
          const merged = [];
          for (let k = 0; k < line.length; k++) {
            if (line[k] === line[k + 1]) { merged.push(line[k] * 2); gain += line[k] * 2; k++; }
            else merged.push(line[k]);
          }
          while (merged.length < 4) merged.push(0);
          for (let j = 0; j < 4; j++) {
            if (dir === 'L') g[i][j] = merged[j];
            else if (dir === 'R') g[i][3-j] = merged[j];
            else if (dir === 'U') g[j][i] = merged[j];
            else g[3-j][i] = merged[j];
          }
        }
        if (JSON.stringify(g) !== before) {
          score += gain;
          OS.recordScore('g2048', score, 'max');
          spawn();
          OS.sfx(gain ? 'good' : 'tap');
          render();
        }
      }

      function render() {
        wrap.querySelector('#t2-sc').textContent = score;
        wrap.querySelector('#t2-bs').textContent = OS.getBest('g2048', score) || 0;
        bd.innerHTML = '';
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          const v = g[r][c];
          const el = document.createElement('div');
          el.style.borderRadius = '12px';
          el.style.display = 'grid';
          el.style.placeItems = 'center';
          el.style.fontWeight = '900';
          el.style.fontSize = v >= 1024 ? '1.1rem' : '1.45rem';
          el.style.background = COLORS[v] || '#059669';
          el.style.color = '#fff';
          el.textContent = v || '';
          bd.appendChild(el);
        }
      }

      function init() {
        g = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
        score = 0;
        spawn(); spawn();
        render();
      }

      let sx = 0, sy = 0;
      bd.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
      bd.addEventListener('pointerup', function (e) {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
        if (Math.abs(dx) > Math.abs(dy)) slide(dx > 0 ? 'R' : 'L');
        else slide(dy > 0 ? 'D' : 'U');
      });
      function onKey(e) {
        const m = { ArrowLeft:'L', ArrowRight:'R', ArrowUp:'U', ArrowDown:'D' };
        if (m[e.key]) { e.preventDefault(); slide(m[e.key]); }
      }
      window.addEventListener('keydown', onKey);

      wrap.querySelector('#t2-zap').onclick = function () {
        OS.promptBoost('Zap All 2 & 4 Tiles', 45, function () {
          let left = 0;
          for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
            if (g[r][c] === 2 || g[r][c] === 4) g[r][c] = 0;
            if (g[r][c]) left++;
          }
          if (left === 0) spawn();
          render();
        });
      };
      wrap.querySelector('#t2-new').onclick = init;
      init();
      return function () { window.removeEventListener('keydown', onKey); };
    }
  });

  // ==========================================================================
  // 14. BRICK BREAKER ARCADE (WITH MULTI-BALL REVIVE HOOK!)
  // ==========================================================================
  OS.registerGame({
    id: 'brick',
    title: 'Brick Breaker',
    icon: '🪐',
    cats: ['arcade'],
    badge: 'ARCADE ACTION',
    meta: 'Smash & Multi-Ball',
    desc: 'Drag the paddle to shatter neon bricks! Out of balls? Revive with Twin Balls!',
    gradient: 'linear-gradient(135deg, #7c3aed, #ec4899)',
    mount: function (root) {
      const W = 340, H = 400;
      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">SCORE</div><div class="stat-num" id="br-sc">0</div></div>' +
          '<div class="stat"><div class="stat-lbl">BEST</div><div class="stat-num" id="br-bs">0</div></div>' +
          '<button class="btn btn-reward" id="br-rev" style="display:none;">❤️ Revive (2x Balls)</button>' +
          '<button class="btn btn-primary" id="br-new">Restart</button>' +
        '</div>' +
        '<canvas id="br-cv" class="play-canvas" width="' + W + '" height="' + H + '"></canvas>';
      root.appendChild(wrap);

      const cv = wrap.querySelector('#br-cv');
      const ctx = cv.getContext('2d');
      const revBtn = wrap.querySelector('#br-rev');
      let raf = null, padX = 128, padW = 84, balls = [], bricks = [], score = 0, over = false;

      function makeBricks() {
        bricks = [];
        const cols = ['#f43f5e','#f59e0b','#eab308','#10b981','#38bdf8'];
        for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
          bricks.push({ x: 10 + c * 46, y: 36 + r * 20, w: 42, h: 15, c: cols[r] });
        }
      }

      function init() {
        score = 0; over = false;
        revBtn.style.display = 'none';
        makeBricks();
        balls = [{ x: W / 2, y: H - 40, vx: 2.6, vy: -3.4 }];
      }

      function tick() {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, W, H);

        if (!over) {
          for (let i = balls.length - 1; i >= 0; i--) {
            const b = balls[i];
            b.x += b.vx; b.y += b.vy;
            if (b.x < 6 || b.x > W - 6) b.vx = -b.vx;
            if (b.y < 6) b.vy = Math.abs(b.vy);
            if (b.vy > 0 && b.y >= H - 28 && b.y <= H - 14 && b.x >= padX - 4 && b.x <= padX + padW + 4) {
              b.vx = ((b.x - (padX + padW / 2)) / (padW / 2)) * 4;
              b.vy = -3.5;
              OS.sfx('tap');
            }
            for (let j = bricks.length - 1; j >= 0; j--) {
              const k = bricks[j];
              if (b.x > k.x && b.x < k.x + k.w && b.y > k.y && b.y < k.y + k.h) {
                b.vy = -b.vy;
                bricks.splice(j, 1);
                score += 15;
                OS.recordScore('brick', score, 'max');
                OS.sfx('good');
                break;
              }
            }
            if (b.y > H + 10) balls.splice(i, 1);
          }
          if (bricks.length === 0) {
            OS.recordWin('brick', 50, score, 'max');
            makeBricks();
          }
          if (balls.length === 0) {
            over = true;
            OS.sfx('fail');
            revBtn.style.display = 'inline-flex';
          }
        }

        wrap.querySelector('#br-sc').textContent = score;
        wrap.querySelector('#br-bs').textContent = OS.getBest('brick', score) || 0;

        bricks.forEach(function (k) { ctx.fillStyle = k.c; ctx.fillRect(k.x, k.y, k.w, k.h); });
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(padX, H - 24, padW, 10);
        ctx.fillStyle = '#ffffff';
        balls.forEach(function (b) { ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); });

        if (over) {
          ctx.fillStyle = 'rgba(15,23,42,0.82)';
          ctx.fillRect(28, 150, W - 56, 86);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Ball Lost! Score: ' + score, W / 2, 186);
          ctx.fillStyle = '#fbbf24';
          ctx.font = '13px sans-serif';
          ctx.fillText('Tap "❤️ Revive" above to keep score!', W / 2, 214);
        }
        raf = requestAnimationFrame(tick);
      }

      cv.addEventListener('pointermove', function (e) {
        const r = cv.getBoundingClientRect();
        padX = Math.max(4, Math.min(W - padW - 4, ((e.clientX - r.left) * (W / r.width)) - padW / 2));
      });
      revBtn.onclick = function () {
        OS.promptBoost('Twin-Ball Revive', 50, function () {
          over = false;
          revBtn.style.display = 'none';
          balls = [
            { x: padX + padW / 2, y: H - 36, vx: -2.4, vy: -3.4 },
            { x: padX + padW / 2, y: H - 36, vx: 2.4, vy: -3.4 }
          ];
        });
      };
      wrap.querySelector('#br-new').onclick = init;
      init();
      raf = requestAnimationFrame(tick);
      return function () { cancelAnimationFrame(raf); };
    }
  });
})();
