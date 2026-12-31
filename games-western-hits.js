// Western Viral Hits (1-5): Water Sort, 2248 Number Link, Word Guess, Simon Pulse, Block Blast
(function () {
  const OS = window.PockitOS;

  // ==========================================================================
  // 1. WATER SORT PUZZLE (JindoBlu's #1 Viral Color Tube Game + "+1 Tube" Ad Hook)
  // ==========================================================================
  OS.registerGame({
    id: 'watersort',
    title: 'Water Sort',
    icon: '🧪',
    cats: ['brain'],
    badge: '#1 HIT',
    meta: 'Relaxing Color Logic',
    desc: 'Pour colored liquids until every tube holds a single pure color.',
    gradient: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
    formatBest: function (v) { return 'Lv.' + v; },
    mount: function (root) {
      const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
      let level = OS.getBest('watersort', 1) || 1;
      let tubes = [];
      let selected = -1;
      let history = [];
      let extraAdded = false;
      let won = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '12px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">LEVEL</div><div class="stat-num" id="ws-lv">1</div></div>' +
          '<button class="btn" id="ws-undo">↩️ Undo</button>' +
          '<button class="btn btn-reward" id="ws-tube">⚡ +1 Tube</button>' +
          '<button class="btn btn-primary" id="ws-reset">Restart</button>' +
        '</div>' +
        '<div id="ws-msg" class="banner-note" style="display:none;"></div>' +
        '<div id="ws-area" style="display:flex;flex-wrap:wrap;justify-content:center;gap:14px;max-width:440px;padding:18px 8px;"></div>' +
        '<div class="tip-text">Tap a tube to pick it up, then tap another tube with matching top color (or empty) to pour. Stuck? Add +1 Empty Tube!</div>';
      root.appendChild(wrap);

      const areaEl = wrap.querySelector('#ws-area');
      const lvEl = wrap.querySelector('#ws-lv');
      const msgEl = wrap.querySelector('#ws-msg');

      function startLevel() {
        const numColors = Math.min(7, 4 + Math.floor((level - 1) / 2));
        const pool = [];
        for (let c = 0; c < numColors; c++) {
          for (let k = 0; k < 4; k++) pool.push(COLORS[c]);
        }
        // Shuffle pool
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
        }
        tubes = [];
        for (let c = 0; c < numColors; c++) {
          tubes.push(pool.slice(c * 4, c * 4 + 4));
        }
        // Avoid accidental pre-solved tube
        if (tubes.every(function (tb) { return tb.every(function (x) { return x === tb[0]; }); })) {
          const tmp = tubes[0][3]; tubes[0][3] = tubes[1][3]; tubes[1][3] = tmp;
        }
        tubes.push([]);
        tubes.push([]);
        selected = -1;
        history = [];
        extraAdded = false;
        won = false;
        msgEl.style.display = 'none';
        render();
      }

      function isComplete() {
        return tubes.every(function (tb) {
          return tb.length === 0 || (tb.length === 4 && tb.every(function (c) { return c === tb[0]; }));
        });
      }

      function tapTube(idx) {
        if (won) return;
        if (selected === -1) {
          if (tubes[idx].length === 0) return;
          selected = idx;
          OS.sfx('tap');
          render();
          return;
        }
        if (selected === idx) {
          selected = -1;
          OS.sfx('tap');
          render();
          return;
        }

        const src = tubes[selected];
        const dst = tubes[idx];
        if (!src.length || dst.length >= 4) {
          selected = tubes[idx].length ? idx : -1;
          OS.sfx('tap');
          render();
          return;
        }

        const topColor = src[src.length - 1];
        if (dst.length > 0 && dst[dst.length - 1] !== topColor) {
          selected = idx;
          OS.sfx('tap');
          render();
          return;
        }

        // Valid pour! Save snapshot
        history.push(tubes.map(function (t) { return t.slice(); }));
        while (src.length > 0 && src[src.length - 1] === topColor && dst.length < 4) {
          dst.push(src.pop());
        }
        selected = -1;
        OS.sfx('good');

        if (isComplete()) {
          won = true;
          level++;
          OS.recordWin('watersort', 45, level, 'max');
          msgEl.innerHTML = '🎉 Level Cleared! +45 🪙 &nbsp; <button class="btn btn-primary" id="ws-next" style="padding:4px 12px;">Next Level ▶</button>';
          msgEl.style.display = 'block';
          msgEl.querySelector('#ws-next').onclick = function () {
            OS.maybeShowInterstitial('watersort_next', startLevel);
          };
        }
        render();
      }

      function render() {
        lvEl.textContent = level;
        areaEl.innerHTML = '';
        tubes.forEach(function (tb, idx) {
          const el = document.createElement('div');
          const lifted = idx === selected;
          el.style.width = '50px';
          el.style.height = '154px';
          el.style.border = lifted ? '3px solid var(--primary)' : '2.5px solid var(--text-muted)';
          el.style.borderTop = 'none';
          el.style.borderRadius = '0 0 22px 22px';
          el.style.padding = '4px';
          el.style.display = 'flex';
          el.style.flexDirection = 'column-reverse';
          el.style.gap = '3px';
          el.style.background = 'var(--bg-soft)';
          el.style.cursor = 'pointer';
          el.style.transform = lifted ? 'translateY(-14px)' : 'none';
          el.style.transition = 'transform 0.14s ease';

          for (let i = 0; i < tb.length; i++) {
            const seg = document.createElement('div');
            seg.style.height = '32px';
            seg.style.background = tb[i];
            seg.style.borderRadius = i === 0 ? '4px 4px 16px 16px' : '4px';
            el.appendChild(seg);
          }
          el.onclick = function () { tapTube(idx); };
          areaEl.appendChild(el);
        });
      }

      wrap.querySelector('#ws-undo').onclick = function () {
        if (!history.length || won) return;
        tubes = history.pop();
        selected = -1;
        OS.sfx('tap');
        render();
      };

      wrap.querySelector('#ws-tube').onclick = function () {
        if (won) return;
        if (extraAdded) { OS.toast('Max +1 extra tube per level!'); return; }
        OS.promptBoost('+1 Empty Tube', 40, function () {
          tubes.push([]);
          extraAdded = true;
          render();
        });
      };

      wrap.querySelector('#ws-reset').onclick = function () { OS.sfx('tap'); startLevel(); };
      startLevel();
    }
  });

  // ==========================================================================
  // 2. 2248 NUMBER LINK (Soft-Locked VIP / Coin Game + Hammer Boost)
  // ==========================================================================
  OS.registerGame({
    id: 'link2248',
    title: '2248 Link',
    icon: '🔗',
    cats: ['brain'],
    badge: 'ADDICTIVE',
    meta: 'Number Chain Merge',
    desc: 'Connect matching & doubling number tiles in 8 directions for mega merges!',
    gradient: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
    lockedByDefault: true,
    mount: function (root) {
      const ROWS = 6, COLS = 5;
      const COLORS = {
        2: '#3b82f6', 4: '#10b981', 8: '#f59e0b', 16: '#ef4444',
        32: '#8b5cf6', 64: '#ec4899', 128: '#06b6d4', 256: '#eab308',
        512: '#14b8a6', 1024: '#f97316', 2048: '#6366f1'
      };
      let grid = [];
      let chain = [];
      let dragging = false;
      let hammerMode = false;
      let score = 0;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">SCORE</div><div class="stat-num" id="lk-score">0</div></div>' +
          '<div class="stat"><div class="stat-lbl">BEST</div><div class="stat-num" id="lk-best">0</div></div>' +
          '<button class="btn btn-reward" id="lk-hammer">🔨 Smash Tile</button>' +
          '<button class="btn btn-primary" id="lk-new">New</button>' +
        '</div>' +
        '<div id="lk-preview" class="banner-note">Drag across matching numbers (e.g. 2 → 2 → 4 → 8)!</div>' +
        '<div id="lk-grid" style="width:min(320px,88vw);display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:12px;background:var(--bg-soft);border-radius:18px;touch-action:none;"></div>';
      root.appendChild(wrap);

      const gridEl = wrap.querySelector('#lk-grid');
      const scoreEl = wrap.querySelector('#lk-score');
      const bestEl = wrap.querySelector('#lk-best');
      const prevEl = wrap.querySelector('#lk-preview');

      function randTile() {
        const pool = [2, 2, 4, 4, 8, 16];
        return pool[Math.floor(Math.random() * pool.length)];
      }

      function init() {
        grid = Array.from({ length: ROWS }, function () {
          return Array.from({ length: COLS }, randTile);
        });
        chain = [];
        score = 0;
        hammerMode = false;
        prevEl.textContent = 'Drag across matching numbers (e.g. 2 → 2 → 4 → 8)!';
        render();
      }

      function nextPowerOf2(sum) {
        let p = 2;
        while (p * 2 <= sum) p *= 2;
        return p;
      }

      function canAppend(r, c) {
        if (!chain.length) return true;
        const last = chain[chain.length - 1];
        if (Math.abs(last[0] - r) > 1 || Math.abs(last[1] - c) > 1) return false;
        if (chain.some(function (pt) { return pt[0] === r && pt[1] === c; })) return false;
        const lastVal = grid[last[0]][last[1]];
        const curVal = grid[r][c];
        if (chain.length === 1) return curVal === lastVal;
        return curVal === lastVal || curVal === lastVal * 2;
      }

      function commitChain() {
        if (chain.length < 2) {
          chain = [];
          render();
          return;
        }
        let sum = 0;
        chain.forEach(function (pt) { sum += grid[pt[0]][pt[1]]; });
        const mergedVal = nextPowerOf2(sum);
        const endPt = chain[chain.length - 1];

        chain.forEach(function (pt, idx) {
          if (idx === chain.length - 1) grid[pt[0]][pt[1]] = mergedVal;
          else grid[pt[0]][pt[1]] = 0;
        });

        // Gravity drop per column
        for (let c = 0; c < COLS; c++) {
          const colVals = [];
          for (let r = ROWS - 1; r >= 0; r--) {
            if (grid[r][c] !== 0) colVals.push(grid[r][c]);
          }
          while (colVals.length < ROWS) colVals.push(randTile());
          for (let r = ROWS - 1; r >= 0; r--) {
            grid[r][c] = colVals[ROWS - 1 - r];
          }
        }

        score += mergedVal;
        OS.recordScore('link2248', score, 'max');
        if (mergedVal >= 128) OS.addCoins(15, mergedVal + ' Merge!');
        else OS.sfx('good');

        chain = [];
        prevEl.textContent = 'Merged into ' + mergedVal + '!';
        render();
      }

      function render() {
        scoreEl.textContent = score;
        bestEl.textContent = OS.getBest('link2248', score) || 0;
        gridEl.innerHTML = '';

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const v = grid[r][c];
            const inChain = chain.some(function (pt) { return pt[0] === r && pt[1] === c; });
            const el = document.createElement('div');
            el.setAttribute('data-lk-rc', r + ',' + c);
            el.style.aspectRatio = '1 / 1';
            el.style.borderRadius = '12px';
            el.style.display = 'grid';
            el.style.placeItems = 'center';
            el.style.fontWeight = '900';
            el.style.fontSize = v >= 1024 ? '0.95rem' : '1.15rem';
            el.style.color = '#fff';
            el.style.background = COLORS[v] || '#4f46e5';
            el.style.transform = inChain ? 'scale(1.1)' : 'scale(1)';
            el.style.outline = inChain ? '3px solid #ffffff' : 'none';
            el.style.cursor = 'pointer';
            el.textContent = v;
            gridEl.appendChild(el);
          }
        }
      }

      function cellFromEvent(e) {
        const t = document.elementFromPoint(e.clientX, e.clientY);
        if (!t || !t.hasAttribute('data-lk-rc')) return null;
        return t.getAttribute('data-lk-rc').split(',').map(Number);
      }

      gridEl.addEventListener('pointerdown', function (e) {
        const rc = cellFromEvent(e);
        if (!rc) return;
        if (hammerMode) {
          hammerMode = false;
          grid[rc[0]][rc[1]] = 0;
          for (let r = rc[0]; r > 0; r--) grid[r][rc[1]] = grid[r - 1][rc[1]];
          grid[0][rc[1]] = randTile();
          prevEl.textContent = '💥 Tile Smashed!';
          OS.sfx('good');
          render();
          return;
        }
        dragging = true;
        chain = [rc];
        OS.sfx('tap');
        render();
      });

      gridEl.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const rc = cellFromEvent(e);
        if (!rc) return;
        // Backtrack if moving back to previous tile
        if (chain.length >= 2 && chain[chain.length - 2][0] === rc[0] && chain[chain.length - 2][1] === rc[1]) {
          chain.pop();
          render();
          return;
        }
        if (canAppend(rc[0], rc[1])) {
          chain.push(rc);
          let sum = 0;
          chain.forEach(function (pt) { sum += grid[pt[0]][pt[1]]; });
          prevEl.textContent = 'Chain Merge → ' + nextPowerOf2(sum);
          OS.sfx('tap');
          render();
        }
      });

      function onUp() {
        if (!dragging) return;
        dragging = false;
        commitChain();
      }
      window.addEventListener('pointerup', onUp);

      wrap.querySelector('#lk-hammer').onclick = function () {
        OS.promptBoost('Hammer Smash Any Tile', 40, function () {
          hammerMode = true;
          prevEl.textContent = '🔨 Tap any blocking tile to smash it!';
        });
      };
      wrap.querySelector('#lk-new').onclick = function () { OS.sfx('tap'); init(); };
      init();

      return function () { window.removeEventListener('pointerup', onUp); };
    }
  });

  // ==========================================================================
  // 3. WORD GUESS (5-Letter Western Wordle Classic + Reveal Letter Hook)
  // ==========================================================================
  OS.registerGame({
    id: 'wordle',
    title: 'Word Guess',
    icon: '🔤',
    cats: ['word', 'brain'],
    badge: 'US/UK FAVORITE',
    meta: '5-Letter Brain Teaser',
    desc: 'Guess the hidden 5-letter English word in 6 tries. Unlimited offline rounds!',
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    formatBest: function (v) { return v + ' Solved'; },
    mount: function (root) {
      const WORDS = [
        'PLANE','CLOUD','SMART','BRAIN','DREAM','LIGHT','MUSIC','OCEAN','SMILE','TRAIN',
        'HEART','WATER','EARTH','STONE','FLAME','GRACE','POWER','MAGIC','SPACE','STORM',
        'BEACH','FRUIT','BREAD','GRAPE','LEMON','MELON','PEACH','PIZZA','SALAD','SUGAR',
        'CHAIR','TABLE','CLOCK','PHONE','WATCH','CROWN','GHOST','ROBOT','TIGER','EAGLE',
        'SHARK','WHALE','ZEBRA','KOALA','PANDA','HORSE','SHEEP','PLANT','GREEN','BLACK',
        'WHITE','AMBER','CORAL','PEARL','LUCKY','HAPPY','BRAVE','QUIET','FRESH','CLEAN',
        'SHARP','QUICK','SWEET','SOUND','VOICE','STORY','MOVIE','STAGE','DANCE','PARTY',
        'GAMES','SCORE','PRIZE','COINS','VAULT','MATCH','BOARD','CARDS','CHESS','CHECK'
      ];

      let target = '';
      let guesses = [];
      let current = '';
      let over = false;
      let solvedCount = OS.getBest('wordle', 0) || 0;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">SOLVED</div><div class="stat-num" id="wd-solved">' + solvedCount + '</div></div>' +
          '<button class="btn btn-reward" id="wd-hint">💡 Reveal Letter</button>' +
          '<button class="btn btn-primary" id="wd-next">New Word</button>' +
        '</div>' +
        '<div class="howto-pill">' + (OS.state.lang === 'zh' ? '6 次机会猜 5 字母英文词（如 PLANE）<br/>🟩 字母和位置都对 · 🟨 有此字母但位置错 · ⬜ 没有' : 'Type any 5-letter word (e.g. PLANE) &amp; hit ENTER<br/>🟩 Right spot · 🟨 Wrong spot · ⬜ Not in word') + '</div>' +
        '<div id="wd-msg" class="banner-note" style="display:none;"></div>' +
        '<div id="wd-board" style="display:grid;grid-template-rows:repeat(6,1fr);gap:6px;width:min(276px,80vw);"></div>' +
        '<div id="wd-kb" style="display:flex;flex-direction:column;gap:6px;width:100%;max-width:348px;margin-top:4px;"></div>';
      root.appendChild(wrap);

      const boardEl = wrap.querySelector('#wd-board');
      const kbEl = wrap.querySelector('#wd-kb');
      const msgEl = wrap.querySelector('#wd-msg');
      const solvedEl = wrap.querySelector('#wd-solved');

      function newWord() {
        target = WORDS[Math.floor(Math.random() * WORDS.length)];
        guesses = [];
        current = '';
        over = false;
        msgEl.style.display = 'none';
        render();
      }

      function scoreGuess(word) {
        const res = ['absent','absent','absent','absent','absent'];
        const rem = target.split('');
        for (let i = 0; i < 5; i++) {
          if (word[i] === target[i]) { res[i] = 'correct'; rem[i] = null; }
        }
        for (let i = 0; i < 5; i++) {
          if (res[i] === 'correct') continue;
          const idx = rem.indexOf(word[i]);
          if (idx !== -1) { res[i] = 'present'; rem[idx] = null; }
        }
        return res;
      }

      function pressKey(k) {
        if (over) return;
        if (k === 'BACK') {
          current = current.slice(0, -1);
          OS.sfx('tap');
          render();
          return;
        }
        if (k === 'ENTER') {
          if (current.length < 5) {
            OS.toast('Enter 5 letters!');
            return;
          }
          guesses.push(current);
          const won = current === target;
          current = '';
          if (won) {
            over = true;
            solvedCount++;
            solvedEl.textContent = solvedCount;
            OS.recordWin('wordle', 50, solvedCount, 'max');
            msgEl.textContent = '🎉 Brilliant! Word was ' + target + ' (+50 🪙)';
            msgEl.style.display = 'block';
          } else if (guesses.length >= 6) {
            over = true;
            OS.sfx('fail');
            msgEl.textContent = 'Word was: ' + target + ' — Tap New Word!';
            msgEl.style.display = 'block';
          } else {
            OS.sfx('tap');
          }
          render();
          return;
        }
        if (current.length < 5 && /^[A-Z]$/.test(k)) {
          current += k;
          OS.sfx('tap');
          render();
        }
      }

      function render() {
        boardEl.innerHTML = '';
        const keyStates = {};

        for (let r = 0; r < 6; r++) {
          const row = document.createElement('div');
          row.style.display = 'grid';
          row.style.gridTemplateColumns = 'repeat(5, 1fr)';
          row.style.gap = '6px';

          const word = r < guesses.length ? guesses[r] : (r === guesses.length ? current : '');
          const evals = r < guesses.length ? scoreGuess(guesses[r]) : null;

          for (let c = 0; c < 5; c++) {
            const box = document.createElement('div');
            box.style.aspectRatio = '1 / 1';
            box.style.borderRadius = '10px';
            box.style.display = 'grid';
            box.style.placeItems = 'center';
            box.style.fontWeight = '900';
            box.style.fontSize = '1.3rem';
            const ch = word[c] || '';
            box.textContent = ch;

            if (evals) {
              const st = evals[c];
              box.style.color = '#fff';
              if (st === 'correct') { box.style.background = '#10b981'; keyStates[ch] = 'correct'; }
              else if (st === 'present') {
                box.style.background = '#f59e0b';
                if (keyStates[ch] !== 'correct') keyStates[ch] = 'present';
              } else {
                box.style.background = '#475569';
                if (!keyStates[ch]) keyStates[ch] = 'absent';
              }
            } else {
              box.style.background = '#ffffff';
              box.style.color = '#1e293b';
              box.style.border = ch ? '2.5px solid var(--primary)' : '2px solid #cbd5e1';
            }
            row.appendChild(box);
          }
          boardEl.appendChild(row);
        }

        const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
        kbEl.innerHTML = '';
        rows.forEach(function (rStr, rIdx) {
          const rEl = document.createElement('div');
          rEl.style.display = 'flex';
          rEl.style.justifyContent = 'center';
          rEl.style.gap = '4px';
          rEl.style.width = '100%';
          if (rIdx === 1) { rEl.style.padding = '0 14px'; }

          if (rIdx === 2) rEl.appendChild(makeKey('OK', 1.5, null, 'ENTER'));
          rStr.split('').forEach(function (ch) {
            rEl.appendChild(makeKey(ch, 1, keyStates[ch]));
          });
          if (rIdx === 2) rEl.appendChild(makeKey('⌫', 1.5, null, 'BACK'));
          kbEl.appendChild(rEl);
        });
      }

      function makeKey(label, flexVal, st, code) {
        const b = document.createElement('button');
        b.style.flex = String(flexVal || 1);
        b.style.minWidth = '0';
        b.style.padding = '0';
        b.style.height = '42px';
        b.style.borderRadius = '8px';
        b.style.border = '1.5px solid #cbd5e1';
        b.style.fontWeight = '900';
        b.style.fontSize = code === 'ENTER' ? '0.78rem' : '0.9rem';
        b.style.cursor = 'pointer';
        if (st === 'correct') { b.style.background = '#10b981'; b.style.color = '#fff'; b.style.borderColor = '#059669'; }
        else if (st === 'present') { b.style.background = '#f59e0b'; b.style.color = '#fff'; b.style.borderColor = '#d97706'; }
        else if (st === 'absent') { b.style.background = '#64748b'; b.style.color = '#fff'; b.style.borderColor = '#475569'; }
        else { b.style.background = '#f8fafc'; b.style.color = '#1e293b'; }
        b.textContent = label;
        b.onclick = function () { pressKey(code || label); };
        return b;
      }

      wrap.querySelector('#wd-hint').onclick = function () {
        if (over) return;
        OS.promptBoost('Reveal Next Letter', 40, function () {
          const pos = Math.min(4, current.length);
          current = target.slice(0, pos + 1);
          msgEl.textContent = '💡 Hint: Position ' + (pos + 1) + ' is "' + target[pos] + '"!';
          msgEl.style.display = 'block';
          render();
        });
      };

      wrap.querySelector('#wd-next').onclick = function () {
        OS.sfx('tap');
        OS.maybeShowInterstitial('wordle_next', newWord);
      };

      function onKey(e) {
        if (e.key === 'Backspace') pressKey('BACK');
        else if (e.key === 'Enter') pressKey('ENTER');
        else if (/^[a-zA-Z]$/.test(e.key)) pressKey(e.key.toUpperCase());
      }
      window.addEventListener('keydown', onKey);
      newWord();
      return function () { window.removeEventListener('keydown', onKey); };
    }
  });

  // ==========================================================================
  // 4. SIMON PULSE (80s Western Electronic Memory Pad + Revive Hook)
  // ==========================================================================
  OS.registerGame({
    id: 'simon',
    title: 'Simon Pulse',
    icon: '💡',
    cats: ['arcade', 'brain'],
    badge: 'RETRO MEMORY',
    meta: 'Follow the Lights',
    desc: 'Watch the glowing color sequence and tap it back! How far can your memory go?',
    gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)',
    formatBest: function (v) { return 'Round ' + v; },
    mount: function (root) {
      const PADS = [
        { base: '#059669', lit: '#6ee7b7' },
        { base: '#e11d48', lit: '#fda4af' },
        { base: '#d97706', lit: '#fde047' },
        { base: '#2563eb', lit: '#93c5fd' }
      ];
      let seq = [];
      let stepIdx = 0;
      let playingSeq = false;
      let litPad = -1;
      let failed = false;
      let alive = true;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '12px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">ROUND</div><div class="stat-num" id="sm-rnd">1</div></div>' +
          '<div class="stat"><div class="stat-lbl">BEST</div><div class="stat-num" id="sm-best">0</div></div>' +
          '<button class="btn btn-reward" id="sm-revive" style="display:none;">❤️ Second Chance</button>' +
          '<button class="btn btn-primary" id="sm-start">Start New</button>' +
        '</div>' +
        '<div id="sm-msg" class="banner-note">Watch the sequence carefully...</div>' +
        '<div id="sm-pads" style="width:min(290px,82vw);height:min(290px,82vw);display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:14px;background:var(--bg-soft);border-radius:50%;"></div>';
      root.appendChild(wrap);

      const padsEl = wrap.querySelector('#sm-pads');
      const rndEl = wrap.querySelector('#sm-rnd');
      const bestEl = wrap.querySelector('#sm-best');
      const msgEl = wrap.querySelector('#sm-msg');
      const revBtn = wrap.querySelector('#sm-revive');

      function renderPads() {
        rndEl.textContent = Math.max(1, seq.length);
        bestEl.textContent = OS.getBest('simon', 0) || 0;
        padsEl.innerHTML = '';
        const radii = ['100% 16px 16px 16px', '16px 100% 16px 16px', '16px 16px 16px 100%', '16px 16px 100% 16px'];
        PADS.forEach(function (p, i) {
          const d = document.createElement('div');
          d.style.borderRadius = radii[i];
          d.style.background = litPad === i ? p.lit : p.base;
          d.style.boxShadow = litPad === i ? ('0 0 26px ' + p.lit) : 'none';
          d.style.cursor = 'pointer';
          d.style.transition = 'background 0.08s ease';
          d.onpointerdown = function () { onTapPad(i); };
          padsEl.appendChild(d);
        });
      }

      function playSequence() {
        if (!alive) return;
        playingSeq = true;
        stepIdx = 0;
        msgEl.textContent = '👀 Watch the pattern...';
        renderPads();
        let i = 0;
        function next() {
          if (!alive) return;
          if (i >= seq.length) {
            litPad = -1;
            playingSeq = false;
            msgEl.textContent = '👆 Your turn! Repeat ' + seq.length + ' steps';
            renderPads();
            return;
          }
          litPad = seq[i];
          OS.sfx('tap');
          renderPads();
          setTimeout(function () {
            litPad = -1;
            renderPads();
            i++;
            setTimeout(next, 180);
          }, 380);
        }
        setTimeout(next, 350);
      }

      function onTapPad(idx) {
        if (playingSeq || failed) return;
        litPad = idx;
        renderPads();
        setTimeout(function () { litPad = -1; renderPads(); }, 160);

        if (idx === seq[stepIdx]) {
          OS.sfx('good');
          stepIdx++;
          if (stepIdx >= seq.length) {
            OS.recordScore('simon', seq.length, 'max');
            if (seq.length % 4 === 0) OS.addCoins(25, 'Round ' + seq.length + ' Streak!');
            seq.push(Math.floor(Math.random() * 4));
            setTimeout(playSequence, 500);
          }
        } else {
          failed = true;
          OS.sfx('fail');
          msgEl.textContent = '❌ Oops! Wrong color at Round ' + seq.length;
          revBtn.style.display = 'inline-flex';
        }
      }

      function startNew() {
        seq = [Math.floor(Math.random() * 4)];
        failed = false;
        revBtn.style.display = 'none';
        playSequence();
      }

      revBtn.onclick = function () {
        OS.promptBoost('Second Chance Replay', 50, function () {
          failed = false;
          revBtn.style.display = 'none';
          playSequence();
        });
      };
      wrap.querySelector('#sm-start').onclick = startNew;
      startNew();

      return function () { alive = false; };
    }
  });

  // ==========================================================================
  // 5. BLOCK BLAST 9x9 (With "Reroll 3 Pieces" Boost Hook!)
  // ==========================================================================
  OS.registerGame({
    id: 'blockblast',
    title: 'Block Blast 9×9',
    icon: '🧱',
    cats: ['brain', 'arcade'],
    badge: 'ZEN PUZZLE',
    meta: 'No Timer Block Clear',
    desc: 'Place blocks on the 9×9 board to clear full rows and columns. Stuck? Reroll tray!',
    gradient: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
    mount: function (root) {
      const SHAPES = [
        { c: '#3b82f6', pts: [[0,0]] },
        { c: '#3b82f6', pts: [[0,0],[0,1]] },
        { c: '#0ea5e9', pts: [[0,0],[1,0]] },
        { c: '#6366f1', pts: [[0,0],[0,1],[0,2]] },
        { c: '#6366f1', pts: [[0,0],[1,0],[2,0]] },
        { c: '#10b981', pts: [[0,0],[0,1],[1,0],[1,1]] },
        { c: '#f59e0b', pts: [[0,0],[1,0],[1,1]] },
        { c: '#f43f5e', pts: [[0,0],[0,1],[0,2],[0,3]] },
        { c: '#f43f5e', pts: [[0,0],[1,0],[2,0],[3,0]] },
        { c: '#a855f7', pts: [[0,0],[0,1],[0,2],[1,1]] },
        { c: '#14b8a6', pts: [[0,0],[1,0],[2,0],[2,1]] }
      ];
      let board = [];
      let tray = [null, null, null];
      let sel = 0;
      let score = 0;
      let over = false;

      const wrap = document.createElement('div');
      wrap.style.width = '100%';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '10px';

      wrap.innerHTML =
        '<div class="hud">' +
          '<div class="stat"><div class="stat-lbl">SCORE</div><div class="stat-num" id="bb-score">0</div></div>' +
          '<div class="stat"><div class="stat-lbl">BEST</div><div class="stat-num" id="bb-best">0</div></div>' +
          '<button class="btn btn-reward" id="bb-reroll">🔄 Reroll Tray</button>' +
          '<button class="btn btn-primary" id="bb-new">Restart</button>' +
        '</div>' +
        '<div class="howto-pill">' + (OS.state.lang === 'zh' ? '① 点选下面紫框方块 → ② 点棋盘空格放下 → ③ 铺满一整行或整列即消除得分！' : '① Tap a piece below → ② Tap the board to place → ③ Fill a full row or column to clear!') + '</div>' +
        '<div id="bb-msg" class="banner-note" style="display:none;"></div>' +
        '<div id="bb-board" style="width:min(334px,90vw);height:min(334px,90vw);display:grid;grid-template-columns:repeat(9,1fr);grid-template-rows:repeat(9,1fr);gap:3px;padding:7px;background:#cbd5e1;border:2.5px solid #475569;border-radius:14px;"></div>' +
        '<div id="bb-tray" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:min(334px,90vw);"></div>';
      root.appendChild(wrap);

      const boardEl = wrap.querySelector('#bb-board');
      const trayEl = wrap.querySelector('#bb-tray');
      const scoreEl = wrap.querySelector('#bb-score');
      const bestEl = wrap.querySelector('#bb-best');
      const msgEl = wrap.querySelector('#bb-msg');

      function rollTray() {
        for (let i = 0; i < 3; i++) tray[i] = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        sel = 0;
      }

      function canFit(p, r0, c0) {
        if (!p) return false;
        return p.pts.every(function (pt) {
          const r = r0 + pt[0], c = c0 + pt[1];
          return r >= 0 && r < 9 && c >= 0 && c < 9 && !board[r][c];
        });
      }

      function anyValid() {
        for (let i = 0; i < 3; i++) {
          if (!tray[i]) continue;
          for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (canFit(tray[i], r, c)) return true;
        }
        return false;
      }

      function place(r0, c0) {
        if (over) return;
        const p = tray[sel];
        if (!canFit(p, r0, c0)) { OS.sfx('fail'); return; }
        p.pts.forEach(function (pt) { board[r0 + pt[0]][c0 + pt[1]] = p.c; });
        score += p.pts.length * 5;
        tray[sel] = null;

        const rows = [], cols = [];
        for (let r = 0; r < 9; r++) if (board[r].every(Boolean)) rows.push(r);
        for (let c = 0; c < 9; c++) {
          let full = true;
          for (let r = 0; r < 9; r++) if (!board[r][c]) full = false;
          if (full) cols.push(c);
        }
        rows.forEach(function (r) { for (let c = 0; c < 9; c++) board[r][c] = null; });
        cols.forEach(function (c) { for (let r = 0; r < 9; r++) board[r][c] = null; });

        const lines = rows.length + cols.length;
        if (lines > 0) {
          score += lines * 40 * lines;
          if (lines >= 2) OS.addCoins(15, lines + 'x Line Combo!');
          else OS.sfx('good');
        } else {
          OS.sfx('tap');
        }
        OS.recordScore('blockblast', score, 'max');

        if (tray.every(function (x) { return !x; })) rollTray();
        else for (let i = 0; i < 3; i++) if (tray[i]) { sel = i; break; }

        if (!anyValid()) {
          over = true;
          msgEl.textContent = 'No moves left! Use "🔄 Reroll Tray" to survive or Restart.';
          msgEl.style.display = 'block';
        }
        render();
      }

      function render() {
        scoreEl.textContent = score;
        bestEl.textContent = OS.getBest('blockblast', score) || 0;
        boardEl.innerHTML = '';
        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 9; c++) {
            const cell = document.createElement('div');
            cell.style.borderRadius = '5px';
            cell.style.cursor = 'pointer';
            const shade = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 0;
            cell.style.background = board[r][c] || (shade ? '#f8fafc' : '#e2e8f0');
            if (board[r][c]) cell.style.boxShadow = 'inset 0 -3px 0 rgba(0,0,0,0.22)';
            else cell.style.border = '1px solid #cbd5e1';
            cell.onclick = function () { place(r, c); };
            boardEl.appendChild(cell);
          }
        }
        trayEl.innerHTML = '';
        for (let i = 0; i < 3; i++) {
          const isSelected = sel === i && !!tray[i];
          const box = document.createElement('div');
          box.style.height = '88px';
          box.style.borderRadius = '14px';
          box.style.background = isSelected ? '#f3e8ff' : '#f8fafc';
          box.style.border = isSelected ? '3px solid var(--primary)' : '2px solid #cbd5e1';
          box.style.boxShadow = isSelected ? '0 0 0 3px rgba(140,85,145,0.2)' : 'none';
          box.style.display = 'flex';
          box.style.flexDirection = 'column';
          box.style.alignItems = 'center';
          box.style.justifyContent = 'center';
          box.style.gap = '4px';
          box.style.cursor = 'pointer';
          if (tray[i]) {
            const p = tray[i];
            let mr = 0, mc = 0;
            p.pts.forEach(function (pt) { if (pt[0] > mr) mr = pt[0]; if (pt[1] > mc) mc = pt[1]; });
            const mini = document.createElement('div');
            mini.style.display = 'grid';
            mini.style.gridTemplateColumns = 'repeat(' + (mc + 1) + ', 15px)';
            mini.style.gridTemplateRows = 'repeat(' + (mr + 1) + ', 15px)';
            mini.style.gap = '2px';
            const set = {};
            p.pts.forEach(function (pt) { set[pt[0] + ',' + pt[1]] = true; });
            for (let rr = 0; rr <= mr; rr++) {
              for (let cc = 0; cc <= mc; cc++) {
                const d = document.createElement('div');
                d.style.borderRadius = '3px';
                d.style.background = set[rr + ',' + cc] ? p.c : 'transparent';
                if (set[rr + ',' + cc]) d.style.boxShadow = 'inset 0 -2px 0 rgba(0,0,0,0.2)';
                mini.appendChild(d);
              }
            }
            box.appendChild(mini);
            if (isSelected) {
              const lbl = document.createElement('div');
              lbl.style.fontSize = '0.62rem';
              lbl.style.fontWeight = '900';
              lbl.style.color = 'var(--primary)';
              lbl.textContent = OS.state.lang === 'zh' ? '已选中' : 'SELECTED';
              box.appendChild(lbl);
            }
            box.onclick = function () { sel = i; OS.sfx('tap'); render(); };
          }
          trayEl.appendChild(box);
        }
      }

      function init() {
        board = Array.from({ length: 9 }, function () { return Array(9).fill(null); });
        score = 0;
        over = false;
        msgEl.style.display = 'none';
        rollTray();
        render();
      }

      wrap.querySelector('#bb-reroll').onclick = function () {
        OS.promptBoost('Reroll 3 Fresh Pieces', 40, function () {
          rollTray();
          over = false;
          msgEl.style.display = 'none';
          render();
        });
      };
      wrap.querySelector('#bb-new').onclick = function () { OS.sfx('tap'); init(); };
      init();
    }
  });
})();
