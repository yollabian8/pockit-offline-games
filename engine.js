// ============================================================================
// POCKIT CORE ENGINE v2: App-Store Visual Toybox, Full Settings & Plum Paywall
// ============================================================================
(function () {
  const CFG = window.POCKIT_CONFIG;
  const SAVE_KEY = 'pockit_western_save_v2';

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function defaultSave() {
    return {
      lang: 'en',            // 'en' | 'zh'
      theme: 'light',        // Cream App Store default, Dark Mode toggle inside Settings
      volume: 70,            // 0..100 slider
      music: false,          // Gentle ambient cabin chord loop toggle
      vibration: true,       // Haptic feedback toggle
      targetedAds: true,     // Ad privacy toggle
      resolution: 100,       // 50..100 slider
      maxFps: 60,            // 30 | 45 | 60 slider
      simulateOffline: false,
      coins: CFG.economy.startingCoins,
      noAds: false,
      vip: false,
      unlocked: {},
      best: {},
      totalWins: 0,
      roundsSinceAd: 0,
      lastInterstitialTs: 0,
      streak: { day: 1, lastClaimDate: '', claimedToday: false },
      quests: { date: todayStr(), playedIds: [], winsToday: 0, highScoreHit: false, claimed: {} },
      analytics: { bannerImps: 0, interstitialImps: 0, rewardedImps: 0, iapOrders: 0, iapRevenue: 0 },
      customConfig: {
        mode: CFG.monetization.mode,
        googleAdClient: CFG.monetization.ads.googleAdClient,
        noAdsUrl: CFG.monetization.iap.products.no_ads.checkoutUrl,
        vipUrl: CFG.monetization.iap.products.vip_pass.checkoutUrl
      }
    };
  }

  function loadSave() {
    const base = defaultSave();
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('pockit_western_save_v1');
      if (!raw) return base;
      const p = JSON.parse(raw);
      const m = Object.assign({}, base, p, {
        unlocked: Object.assign({}, base.unlocked, p.unlocked || {}),
        best: Object.assign({}, base.best, p.best || {}),
        streak: Object.assign({}, base.streak, p.streak || {}),
        quests: Object.assign({}, base.quests, p.quests || {}),
        analytics: Object.assign({}, base.analytics, p.analytics || {}),
        customConfig: Object.assign({}, base.customConfig, p.customConfig || {})
      });
      const td = todayStr();
      if (m.quests.date !== td) m.quests = { date: td, playedIds: [], winsToday: 0, highScoreHit: false, claimed: {} };
      if (m.streak.lastClaimDate !== td) m.streak.claimedToday = false;
      return m;
    } catch (e) {
      return base;
    }
  }

  const state = loadSave();
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  function isOfflineNow() { return state.simulateOffline || (typeof navigator !== 'undefined' && navigator.onLine === false); }
  function bi(en, zh) { return state.lang === 'zh' ? zh : en; }

  // Game Poster Artwork & Sticker Mapping (pure high-impact App Store cards!)
  const POSTER_META = {
    watersort:  { img: './assets/watersort.jpg',   titleColor: '#38bdf8', bar: '#38bdf8', darkBg: true,  sticker: 'popular' },
    link2248:   { img: './assets/link2248.jpg',    titleColor: '#db2777', bar: '#ec4899', darkBg: false, sticker: 'new' },
    wordle:     { img: './assets/wordle.jpg',      titleColor: '#059669', bar: '#10b981', darkBg: false },
    connect4:   { img: './assets/connect4.jpg',    titleColor: '#ffffff', bar: '#fde047', darkBg: true },
    checkers:   { img: './assets/checkers.jpg',    titleColor: '#b91c1c', bar: '#dc2626', darkBg: false },
    solitaire:  { img: './assets/solitaire.jpg',   titleColor: '#fde68a', bar: '#34d399', darkBg: true },
    blockblast: { img: './assets/blockblast.jpg',  titleColor: '#c084fc', bar: '#a855f7', darkBg: true },
    dotsboxes:  { img: './assets/dotsboxes.jpg',   titleColor: '#2563eb', bar: '#3b82f6', darkBg: false },
    hangman:    { img: './assets/hangman.jpg',     titleColor: '#e11d48', bar: '#fb7185', darkBg: false },
    simon:      { img: './assets/simon.jpg',       titleColor: '#facc15', bar: '#f59e0b', darkBg: true },
    sudoku:     { img: './assets/sudoku.jpg',      titleColor: '#1d4ed8', bar: '#3b82f6', darkBg: false },
    mines:      { img: './assets/mines.jpg',       titleColor: '#f87171', bar: '#ef4444', darkBg: true },
    g2048:      { img: './assets/g2048.jpg',       titleColor: '#fbbf24', bar: '#f59e0b', darkBg: true },
    brick:      { img: './assets/brick.jpg',       titleColor: '#22d3ee', bar: '#06b6d4', darkBg: true },
    tapmatch:   { img: './assets/tapmatch.jpg',    titleColor: '#fde68a', bar: '#fb7185', darkBg: true,  sticker: 'new' },
    ludo:       { img: './assets/ludo.jpg',        titleColor: '#fde047', bar: '#38bdf8', darkBg: true },
    escape:     { img: './assets/escape.jpg',      titleColor: '#fb7185', bar: '#f97316', darkBg: true },
    metrolines: { img: './assets/metrolines.jpg',  titleColor: '#1e293b', bar: '#ef4444', darkBg: false, sticker: 'popular' },
    slimeswallow: { img: './assets/slimeswallow.jpg?v=13', titleColor: '#3730a3', bar: '#6366f1', darkBg: false, sticker: 'new' }
  };

  // Synthesized Audio + Gentle Ambient Flight Music Pad
  let ac = null;
  let musicIv = null;
  function ensureAC() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }

  function sfx(kind) {
    if (state.vibration && navigator.vibrate) {
      try {
        if (kind === 'tap') navigator.vibrate(10);
        else if (kind === 'good' || kind === 'coin') navigator.vibrate(18);
        else if (kind === 'win') navigator.vibrate([22, 30, 30]);
        else if (kind === 'fail') navigator.vibrate([40, 25, 40]);
      } catch (e) {}
    }
    const vol = (state.volume !== undefined ? state.volume : 70) / 100;
    if (vol <= 0.01) return;
    try {
      const ctx = ensureAC();
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      const t = ctx.currentTime;
      if (kind === 'tap') {
        o.type = 'sine'; o.frequency.setValueAtTime(560, t);
        g.gain.setValueAtTime(0.06 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        o.start(t); o.stop(t + 0.05);
      } else if (kind === 'coin' || kind === 'good') {
        o.type = 'triangle';
        o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(990, t + 0.06);
        g.gain.setValueAtTime(0.09 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.start(t); o.stop(t + 0.18);
      } else if (kind === 'win') {
        o.type = 'triangle';
        [523, 659, 784, 1046].forEach(function (f, i) { o.frequency.setValueAtTime(f, t + i * 0.08); });
        g.gain.setValueAtTime(0.1 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        o.start(t); o.stop(t + 0.42);
      } else if (kind === 'fail') {
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(210, t); o.frequency.linearRampToValueAtTime(125, t + 0.2);
        g.gain.setValueAtTime(0.055 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.start(t); o.stop(t + 0.22);
      }
    } catch (e) {}
  }

  function syncAmbientMusic() {
    clearInterval(musicIv);
    musicIv = null;
    if (!state.music) return;
    const notes = [261.6, 329.6, 392.0, 493.9, 392.0, 329.6];
    let idx = 0;
    musicIv = setInterval(function () {
      const vol = (state.volume !== undefined ? state.volume : 70) / 100;
      if (!state.music || vol <= 0.01) return;
      try {
        const ctx = ensureAC(); if (!ctx) return;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(notes[idx % notes.length], ctx.currentTime);
        idx++;
        g.gain.setValueAtTime(0.001, ctx.currentTime);
        g.gain.linearRampToValueAtTime(0.025 * vol, ctx.currentTime + 0.6);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.4);
        o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 2.5);
      } catch (e) {}
    }, 2600);
  }

  function toast(msg) {
    const el = document.getElementById('pockit-toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function addCoins(n, reason) {
    state.coins = Math.max(0, state.coins + n); save(); refreshHeader();
    if (n > 0) { sfx('coin'); toast('+' + n + ' ⚡ ' + (reason || 'Coins Earned!')); }
  }
  function spendCoins(n) {
    if (state.coins < n) return false;
    state.coins -= n; save(); refreshHeader(); return true;
  }

  const QUEST_DEFS = [
    { id: 'q_variety', title: 'Toybox Explorer', desc: 'Play 3 different mini-games today', reward: 75, progress: function () { return [Math.min(3, state.quests.playedIds.length), 3]; } },
    { id: 'q_wins', title: 'Puzzle Champion', desc: 'Win or complete 2 game rounds today', reward: 90, progress: function () { return [Math.min(2, state.quests.winsToday), 2]; } },
    { id: 'q_score', title: 'Brain Streak', desc: 'Score 100+ pts or beat a puzzle today', reward: 110, progress: function () { return [state.quests.highScoreHit ? 1 : 0, 1]; } }
  ];

  function recordGameStart(gid) {
    if (state.quests.playedIds.indexOf(gid) === -1) { state.quests.playedIds.push(gid); save(); }
  }
  function setBest(id, val, mode) {
    const cur = state.best[id];
    if (cur === undefined || cur === null) state.best[id] = val;
    else if (mode === 'min' && val < cur) state.best[id] = val;
    else if (mode !== 'min' && val > cur) state.best[id] = val;
    save();
  }
  function getBest(id, fb) { return state.best[id] !== undefined ? state.best[id] : (fb !== undefined ? fb : null); }
  function recordWin(gid, coinReward, bv, bm) {
    state.totalWins++; state.quests.winsToday++; state.quests.highScoreHit = true; state.roundsSinceAd++;
    if (bv !== undefined && bv !== null) setBest(gid, bv, bm || 'max');
    if (coinReward > 0) addCoins(coinReward, 'Victory!'); else save();
  }
  function recordScore(gid, sv, bm) { if (sv >= 100) state.quests.highScoreHit = true; setBest(gid, sv, bm || 'max'); save(); }

  // ==========================================================================
  // AD MEDIATION + PAYWALL + STORE
  // ==========================================================================
  const SAMPLE_ADS = [
    { brand: 'JetStream eSIM', headline: 'Travel 140+ Countries Without Roaming Fees — From $3.99' },
    { brand: 'CloudRest Mask', headline: '100% Blackout Silk Sleep Mask — Boost Your Sleep Score Tonight' },
    { brand: 'BrainSpark Pro', headline: 'Can You Beat IQ Level 140? Free Daily Logic Test' }
  ];
  let bannerIdx = 0;

  function updateBannerVisibility() {
    const bar = document.getElementById('sticky-ad-banner'); if (!bar) return;
    if (state.noAds || state.vip || !CFG.monetization.ads.enabled) {
      bar.classList.add('hidden'); document.body.classList.remove('has-banner'); return;
    }
    bar.classList.remove('hidden'); document.body.classList.add('has-banner'); rotateBannerCreative();
  }

  function rotateBannerCreative() {
    if (state.noAds || state.vip) return;
    const slot = document.getElementById('ad-banner-text'); if (!slot) return;
    state.analytics.bannerImps++; save();
    if (isOfflineNow()) slot.innerHTML = '<span class="ad-tag">OFFLINE</span><strong>Hate ads?</strong> Remove forever ($5.99)!';
    else {
      const ad = SAMPLE_ADS[bannerIdx % SAMPLE_ADS.length]; bannerIdx++;
      slot.innerHTML = '<span class="ad-tag">AD</span><strong>' + ad.brand + ':</strong> ' + ad.headline;
    }
  }

  function openPaywall() {
    document.getElementById('paywall-screen').classList.add('open');
  }
  function closePaywall() {
    document.getElementById('paywall-screen').classList.remove('open');
  }

  function showAdModal(opts) {
    const modal = document.getElementById('modal-ad'), body = document.getElementById('modal-ad-body');
    if (!modal || !body) { if (opts.onComplete) opts.onComplete(true); return; }
    let left = opts.seconds;
    const isRw = opts.kind === 'rewarded';
    const ad = SAMPLE_ADS[Math.floor(Math.random() * SAMPLE_ADS.length)];
    function draw() {
      body.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<span class="ad-tag" style="font-size:0.7rem;padding:4px 8px;">' + (opts.offline ? 'OFFLINE PROMO' : (isRw ? 'REWARDED VIDEO' : 'SPONSORED AD')) + '</span>' +
          (left > 0 ? '<span style="font-weight:900;font-size:0.85rem;color:var(--text-muted);">' + (isRw ? 'Reward in ' : 'Skip in ') + left + 's</span>' : '<button class="btn btn-primary" id="ad-close-btn">' + (isRw ? '🎁 Claim ✕' : 'Skip ✕') + '</button>') +
        '</div>' +
        '<div style="border-radius:18px;padding:24px 16px;text-align:center;color:#fff;background:linear-gradient(135deg,#8c5591,#ec4899);margin-bottom:12px;">' +
          '<div style="font-size:2.4rem;margin-bottom:6px;">' + (opts.offline ? '👑' : '🚀') + '</div>' +
          '<div style="font-weight:900;font-size:1.14rem;margin-bottom:6px;">' + (opts.offline ? 'Playing in Airplane Mode?' : ad.brand) + '</div>' +
          '<div style="font-size:0.86rem;opacity:0.94;">' + (opts.offline ? 'Upgrade for 100% zero interruptions & all 14 games unlocked!' : ad.headline) + '</div>' +
        '</div>' +
        '<button class="btn" id="ad-upsell-noads" style="width:100%;">🚫 Play Without Interruptions (US$5.99)</button>';
      const cb = body.querySelector('#ad-close-btn');
      if (cb) cb.onclick = function () { clearInterval(iv); modal.classList.remove('open'); if (opts.onComplete) opts.onComplete(true); };
      body.querySelector('#ad-upsell-noads').onclick = function () { clearInterval(iv); modal.classList.remove('open'); openPaywall(); };
    }
    modal.classList.add('open'); draw();
    const iv = setInterval(function () { left--; if (left <= 0) { left = 0; clearInterval(iv); } draw(); }, 1000);
  }

  function maybeShowInterstitial(placement, onDone, forceTest) {
    const finish = typeof onDone === 'function' ? onDone : function () {};
    if (!forceTest) {
      if (state.noAds || state.vip || !CFG.monetization.ads.enabled) { finish(); return; }
      const elapsed = (Date.now() - (state.lastInterstitialTs || 0)) / 1000;
      if (state.roundsSinceAd < CFG.monetization.ads.interstitialEveryNRounds || elapsed < CFG.monetization.ads.interstitialCooldownSec) { finish(); return; }
    }
    state.roundsSinceAd = 0; state.lastInterstitialTs = Date.now(); state.analytics.interstitialImps++; save();
    if (!isOfflineNow() && state.customConfig.mode === 'production' && typeof window.adBreak === 'function') {
      window.adBreak({ type: 'next', name: placement || 'game_transition', adBreakDone: finish }); return;
    }
    showAdModal({ kind: 'interstitial', offline: isOfflineNow(), seconds: 3, onComplete: finish });
  }

  function showRewardedAd(label, onRw) {
    if (state.vip) { toast('👑 VIP Free Boost!'); if (onRw) onRw(); return; }
    if (isOfflineNow()) { toast('✈️ Offline: Use Coins ⚡ or upgrade!'); openPaywall(); return; }
    if (state.customConfig.mode === 'production' && typeof window.adBreak === 'function') {
      window.adBreak({ type: 'reward', name: label || 'powerup', beforeReward: function (fn) { fn(); }, adViewed: function () { state.analytics.rewardedImps++; save(); if (onRw) onRw(); }, adDismissed: function () {} });
      return;
    }
    showAdModal({ kind: 'rewarded', rewardLabel: label, offline: false, seconds: CFG.monetization.ads.rewardedDurationSec || 5, onComplete: function (ok) { if (ok) { state.analytics.rewardedImps++; save(); sfx('win'); if (onRw) onRw(); } } });
  }

  function promptBoost(title, cost, onOk) {
    if (state.vip) { sfx('good'); toast('👑 VIP Free Boost!'); onOk(); return; }
    const modal = document.getElementById('modal-generic'), bodyEl = document.getElementById('modal-generic-body');
    document.getElementById('modal-generic-title').textContent = '⚡ ' + title;
    const can = state.coins >= cost;
    bodyEl.innerHTML =
      '<div style="display:flex;flex-direction:column;gap:10px;">' +
        '<button class="btn btn-primary" id="bst-coin" style="padding:13px;justify-content:space-between;"><span>⚡ Spend ' + cost + ' Coins</span><span>' + (can ? 'Use →' : 'Need More') + '</span></button>' +
        '<button class="btn btn-reward" id="bst-ad" style="padding:13px;justify-content:space-between;"><span>🎬 Watch Optional Ad</span><span>' + (isOfflineNow() ? 'Offline' : 'FREE →') + '</span></button>' +
        '<button class="btn" id="bst-vip" style="padding:11px;justify-content:space-between;"><span>👑 VIP Unlimited Boosts</span><span>$9.99</span></button>' +
      '</div>';
    modal.classList.add('open');
    bodyEl.querySelector('#bst-coin').onclick = function () { if (!spendCoins(cost)) { modal.classList.remove('open'); toast('Need ' + cost + ' ⚡'); openStoreModal(); return; } modal.classList.remove('open'); sfx('good'); onOk(); };
    bodyEl.querySelector('#bst-ad').onclick = function () { modal.classList.remove('open'); showRewardedAd(title, onOk); };
    bodyEl.querySelector('#bst-vip').onclick = function () { modal.classList.remove('open'); openStoreModal(); };
  }

  function fulfill(sku) {
    const p = CFG.monetization.iap.products[sku]; if (!p) return;
    if (sku === 'no_ads') { state.noAds = true; state.coins += 500; games.forEach(function (g) { state.unlocked[g.id] = true; }); toast('🎉 Obligatory Ads Removed Forever + 500 ⚡!'); }
    else if (sku === 'vip_pass') { state.noAds = true; state.vip = true; state.coins += 1000; games.forEach(function (g) { state.unlocked[g.id] = true; }); toast('👑 VIP All-Access Unlocked!'); }
    else if (sku === 'coins_1000') { state.coins += 1000; toast('⚡ +1,000 Coins Added!'); }
    else if (sku === 'coins_3500') { state.coins += 3500; toast('⚡ +3,500 Coins Added!'); }
    state.analytics.iapOrders++; state.analytics.iapRevenue = Number((state.analytics.iapRevenue + p.priceNum).toFixed(2));
    save(); sfx('win'); closePaywall(); updateBannerVisibility(); refreshHeader(); renderLobbyGrid();
  }

  function openStoreModal() {
    const modal = document.getElementById('modal-generic'), bodyEl = document.getElementById('modal-generic-body');
    document.getElementById('modal-generic-title').textContent = '🛍️ ' + bi('Pockit Shop', 'Pockit 商城');
    const ps = CFG.monetization.iap.products;
    function tRow(k, p) {
      return '<div class="store-tier" data-buy-sku="' + k + '"><div><div style="font-weight:900;">' + p.title + '</div><div style="font-size:0.74rem;color:var(--text-muted);">' + p.desc + '</div></div><button class="btn btn-primary">' + p.priceText + '</button></div>';
    }
    bodyEl.innerHTML =
      tRow('no_ads', ps.no_ads) + tRow('vip_pass', ps.vip_pass) + tRow('coins_1000', ps.coins_1000) + tRow('coins_3500', ps.coins_3500) +
      '<div style="margin-top:10px;display:flex;gap:6px;"><input id="license-input" type="text" placeholder="Code: POCKIT-VIP99" style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--cream-pill);color:var(--text);" /><button class="btn" id="license-btn">Redeem</button></div>';
    modal.classList.add('open');
    bodyEl.querySelectorAll('[data-buy-sku]').forEach(function (el) {
      el.onclick = function () {
        const s = el.getAttribute('data-buy-sku');
        const lu = s === 'no_ads' ? state.customConfig.noAdsUrl : (s === 'vip_pass' ? state.customConfig.vipUrl : ps[s].checkoutUrl);
        if (state.customConfig.mode === 'production' && lu) { window.open(lu, '_blank'); return; }
        fulfill(s); modal.classList.remove('open');
      };
    });
    bodyEl.querySelector('#license-btn').onclick = function () {
      const code = (bodyEl.querySelector('#license-input').value || '').trim().toUpperCase();
      const mp = CFG.monetization.iap.licenseCodes[code];
      if (mp) { fulfill(mp); modal.classList.remove('open'); } else { sfx('fail'); toast('Try POCKIT-NOADS or POCKIT-VIP99'); }
    };
  }

  function openStreakModal() {
    const modal = document.getElementById('modal-generic'), bodyEl = document.getElementById('modal-generic-body');
    document.getElementById('modal-generic-title').textContent = '🔥 ' + bi('7-Day Streak', '7 日签到奖励');
    const rw = CFG.economy.dailyStreakRewards, cd = ((state.streak.day - 1) % 7) + 1, ta = rw[cd - 1];
    let cells = '';
    for (let i = 1; i <= 7; i++) {
      const dn = i < cd || (i === cd && state.streak.claimedToday), td = i === cd && !state.streak.claimedToday;
      cells += '<div class="streak-day' + (dn ? ' done' : '') + (td ? ' today' : '') + '"><div>D' + i + '</div><div style="font-size:1.1rem;">' + (i === 7 ? '🎁' : '⚡') + '</div><div>+' + rw[i - 1] + '</div></div>';
    }
    bodyEl.innerHTML = '<div class="streak-grid">' + cells + '</div>' +
      (state.streak.claimedToday ? '<div class="banner-note">✅ Claimed today! Come back tomorrow.</div>' :
      '<div style="display:flex;gap:8px;"><button class="btn btn-primary" id="stk-claim" style="flex:1;">Claim +' + ta + '</button><button class="btn btn-reward" id="stk-double" style="flex:1;">🎬 2× (+' + (ta * 2) + ')</button></div>');
    modal.classList.add('open');
    const c1 = bodyEl.querySelector('#stk-claim'); if (c1) c1.onclick = function () { state.streak.claimedToday = true; state.streak.lastClaimDate = todayStr(); state.streak.day++; addCoins(ta, 'Daily Gift!'); openStreakModal(); };
    const c2 = bodyEl.querySelector('#stk-double'); if (c2) c2.onclick = function () { modal.classList.remove('open'); showRewardedAd('2× Daily Gift', function () { state.streak.claimedToday = true; state.streak.lastClaimDate = todayStr(); state.streak.day++; addCoins(ta * 2, '2× Gift!'); }); };
  }

  function openQuestsModal() {
    const modal = document.getElementById('modal-generic'), bodyEl = document.getElementById('modal-generic-body');
    document.getElementById('modal-generic-title').textContent = '🎯 ' + bi('Daily Quests', '每日任务');
    let html = '';
    QUEST_DEFS.forEach(function (q) {
      const p = q.progress(), dn = p[0] >= p[1], cl = !!state.quests.claimed[q.id];
      html += '<div class="store-tier" style="cursor:default;"><div><div style="font-weight:900;">' + q.title + ' (' + p[0] + '/' + p[1] + ')</div><div style="font-size:0.74rem;color:var(--text-muted);">' + q.desc + '</div></div>' + (cl ? '✅' : (dn ? '<button class="btn btn-reward" data-claim-q="' + q.id + '">+' + q.reward + '</button>' : '<span style="font-weight:800;font-size:0.8rem;">+' + q.reward + '</span>')) + '</div>';
    });
    bodyEl.innerHTML = html; modal.classList.add('open');
    bodyEl.querySelectorAll('[data-claim-q]').forEach(function (b) {
      b.onclick = function () {
        const id = b.getAttribute('data-claim-q'), q = QUEST_DEFS.find(function (x) { return x.id === id; });
        if (q && !state.quests.claimed[id]) { state.quests.claimed[id] = true; addCoins(q.reward, 'Quest Done!'); openQuestsModal(); }
      };
    });
  }

  function openOwnerModal() {
    const modal = document.getElementById('modal-generic'), bodyEl = document.getElementById('modal-generic-body');
    document.getElementById('modal-generic-title').textContent = '🛠️ Owner Ad & IAP Console';
    const estAd = (state.analytics.bannerImps * 0.0012 + state.analytics.interstitialImps * 0.0095 + state.analytics.rewardedImps * 0.022).toFixed(2);
    const total = (Number(estAd) + Number(state.analytics.iapRevenue)).toFixed(2);
    bodyEl.innerHTML =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">' +
        '<div class="stat"><div class="stat-lbl">Banner / Interstitial</div><div class="stat-num">' + state.analytics.bannerImps + ' / ' + state.analytics.interstitialImps + '</div></div>' +
        '<div class="stat"><div class="stat-lbl">Rewarded / Orders</div><div class="stat-num">' + state.analytics.rewardedImps + ' / ' + state.analytics.iapOrders + '</div></div>' +
      '</div>' +
      '<div class="banner-note" style="margin-bottom:10px;">Total Est. Revenue: $' + total + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<button class="btn" id="adm-test-int">Test Interstitial</button>' +
        '<button class="btn btn-reward" id="adm-test-rw">Test Video</button>' +
        '<button class="btn" id="adm-toggle-off">' + (state.simulateOffline ? '✈️ Offline: ON' : '🌐 Sim Offline') + '</button>' +
        '<button class="btn" id="adm-reset-vip">Reset Free User</button>' +
      '</div>';
    modal.classList.add('open');
    bodyEl.querySelector('#adm-test-int').onclick = function () { modal.classList.remove('open'); maybeShowInterstitial('owner_test', null, true); };
    bodyEl.querySelector('#adm-test-rw').onclick = function () { modal.classList.remove('open'); showRewardedAd('+100 Coins', function () { addCoins(100, 'Test'); }); };
    bodyEl.querySelector('#adm-toggle-off').onclick = function () { state.simulateOffline = !state.simulateOffline; save(); updateBannerVisibility(); openOwnerModal(); };
    bodyEl.querySelector('#adm-reset-vip').onclick = function () { state.noAds = false; state.vip = false; state.unlocked = {}; save(); updateBannerVisibility(); refreshHeader(); renderLobbyGrid(); toast('Reset to Free User'); openOwnerModal(); };
  }

  // ==========================================================================
  // SETTINGS SCREEN BINDING (Volume, Music, Dark Mode, Vibration, Ads, FPS, Lang)
  // ==========================================================================
  function syncSettingsUI() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const set = function (id, txt) { const e = document.getElementById(id); if (e) e.textContent = txt; };
    set('st-heading', bi('SETTINGS', '设置'));
    set('lbl-volume', bi('Volume', '音量'));
    set('lbl-music', bi('Music', '舒缓背景音'));
    set('lbl-dark', bi('Dark Mode', '深色护眼模式'));
    set('lbl-vib', bi('Vibration', '震动反馈'));
    set('lbl-targeted', bi('Targeted Ads', '个性化广告'));
    set('lbl-res', bi('Resolution', '清晰度'));
    set('lbl-fps', bi('Maximum FPS', '最高帧率'));
    set('lbl-lang', bi('Language', '语言'));
    set('set-lang-txt', state.lang === 'zh' ? '中文 (Simplified)' : 'System Language (EN)');
    set('btn-restore-iap', bi('RESTORE PURCHASING', '恢复已购买项目'));
    set('hdr-noads-txt', state.vip ? 'VIP' : (state.noAds ? 'AD-FREE' : bi('REMOVE ADS', '去广告')));

    document.getElementById('set-volume').value = state.volume;
    document.getElementById('set-res').value = state.resolution;
    document.getElementById('set-fps').value = state.maxFps;
    document.getElementById('fps-display').textContent = state.maxFps;
    const ball = document.getElementById('fps-ball');
    if (ball) ball.style.animationDuration = state.maxFps >= 60 ? '0.65s' : (state.maxFps >= 45 ? '1.0s' : '1.45s');

    document.getElementById('tog-music').classList.toggle('on', !!state.music);
    document.getElementById('tog-dark').classList.toggle('on', state.theme === 'dark');
    document.getElementById('tog-vib').classList.toggle('on', !!state.vibration);
    document.getElementById('tog-targeted').classList.toggle('on', !!state.targetedAds);
  }

  function refreshHeader() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const numEl = document.getElementById('hdr-coins-num'); if (numEl) numEl.textContent = state.coins;
    const btn = document.getElementById('hdr-noads');
    const txt = document.getElementById('hdr-noads-txt');
    if (btn && txt) {
      btn.classList.toggle('vip-on', state.noAds || state.vip);
      txt.textContent = state.vip ? 'VIP ACTIVE' : (state.noAds ? 'AD-FREE' : bi('REMOVE ADS', '去广告'));
    }
  }

  // ==========================================================================
  // PURE VISUAL 2-COLUMN POSTER LOBBY (ZERO CLUTTER, INSTANT RECOGNITION)
  // ==========================================================================
  const games = []; let activeCat = 'all', activeCleanup = null;
  function registerGame(def) { games.push(def); }
  function isUnlocked(g) { return !g.lockedByDefault || state.noAds || state.vip || !!state.unlocked[g.id]; }

  function renderCategories() {
    const el = document.getElementById('cat-bar'); if (!el) return;
    const cats = [
      { id: 'all', label: bi('ALL (' + games.length + ')', '全部 (' + games.length + ')') },
      { id: 'brain', label: bi('BRAIN', '益智') },
      { id: 'word', label: bi('WORDS & CARDS', '猜词与纸牌') },
      { id: '2p', label: bi('2 PLAYER', '双人同屏') },
      { id: 'arcade', label: bi('ARCADE', '街机') }
    ];
    el.innerHTML = '';
    cats.forEach(function (c) {
      const b = document.createElement('button');
      b.className = 'cat-chip' + (activeCat === c.id ? ' active' : '');
      b.textContent = c.label;
      b.onclick = function () { sfx('tap'); activeCat = c.id; renderCategories(); renderLobbyGrid(); };
      el.appendChild(b);
    });
  }

  function renderLobbyGrid() {
    const grid = document.getElementById('toybox-grid'); if (!grid) return;
    grid.innerHTML = '';

    games.filter(function (g) {
      return activeCat === 'all' || (g.cats && g.cats.indexOf(activeCat) !== -1);
    }).forEach(function (g) {
      const meta = POSTER_META[g.id] || { img: '', titleColor: '#ffffff', bar: '#38bdf8', darkBg: true };
      const un = isUnlocked(g);
      const best = getBest(g.id, null);

      const card = document.createElement('div');
      card.className = 'poster-card';
      card.setAttribute('data-game-card', g.id);

      let artLayer = '';
      if (meta.fallback === 'simon') {
        artLayer = '<div class="simon-art-wrap"><div class="simon-art-disc"><div class="sa-q1"></div><div class="sa-q2"></div><div class="sa-q3"></div><div class="sa-q4"></div><div class="sa-center"></div></div></div>';
      } else if (meta.fallback === 'solitaire') {
        artLayer =
          '<div class="vec-art-wrap vec-solitaire">' +
            '<svg viewBox="0 0 240 310" class="vec-art-svg" aria-hidden="true">' +
              '<defs>' +
                '<radialGradient id="sfelt" cx="50%" cy="62%" r="72%"><stop offset="0%" stop-color="#16a34a"/><stop offset="65%" stop-color="#0f7a38"/><stop offset="100%" stop-color="#094a24"/></radialGradient>' +
                '<filter id="csh"><feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#052e16" flood-opacity="0.55"/></filter>' +
              '</defs>' +
              '<rect width="240" height="310" fill="url(#sfelt)"/>' +
              '<circle cx="120" cy="205" r="95" fill="rgba(255,255,255,0.06)"/>' +
              '<g transform="translate(26,120) rotate(-18 48 70)" filter="url(#csh)">' +
                '<rect width="96" height="136" rx="14" fill="#fff" stroke="#e2e8f0" stroke-width="2"/>' +
                '<text x="14" y="30" font-size="24" font-weight="900" fill="#dc2626" font-family="Arial">K</text>' +
                '<text x="14" y="52" font-size="20" fill="#dc2626">♥</text>' +
                '<text x="48" y="92" font-size="48" text-anchor="middle" fill="#dc2626">♥</text>' +
              '</g>' +
              '<g transform="translate(116,122) rotate(17 48 70)" filter="url(#csh)">' +
                '<rect width="96" height="136" rx="14" fill="#fff" stroke="#e2e8f0" stroke-width="2"/>' +
                '<text x="14" y="30" font-size="24" font-weight="900" fill="#1e293b" font-family="Arial">Q</text>' +
                '<text x="14" y="52" font-size="20" fill="#1e293b">♣</text>' +
                '<text x="48" y="92" font-size="48" text-anchor="middle" fill="#1e293b">♣</text>' +
              '</g>' +
              '<g transform="translate(70,114) rotate(-2 50 74)" filter="url(#csh)">' +
                '<rect width="100" height="146" rx="15" fill="#fffcf5" stroke="#fbbf24" stroke-width="3"/>' +
                '<text x="15" y="32" font-size="26" font-weight="900" fill="#0f172a" font-family="Arial">A</text>' +
                '<text x="15" y="55" font-size="22" fill="#0f172a">♠</text>' +
                '<text x="50" y="99" font-size="56" text-anchor="middle" fill="#0f172a">♠</text>' +
                '<text x="85" y="130" font-size="22" text-anchor="end" fill="#dc2626">♦</text>' +
              '</g>' +
              '<circle cx="42" cy="112" r="5" fill="#fde047"/><circle cx="198" cy="108" r="4" fill="#fde047"/>' +
              '<path d="M188 128 l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4z" fill="#fef08a"/>' +
              '<path d="M40 245 l3 8 8 3 -8 3 -3 8 -3-8 -8-3 8-3z" fill="#fef08a"/>' +
            '</svg>' +
          '</div>';
      } else if (meta.fallback === 'sudoku') {
        artLayer =
          '<div class="vec-art-wrap vec-sudoku">' +
            '<svg viewBox="0 0 240 310" class="vec-art-svg" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="sdkbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient>' +
                '<filter id="ssh"><feDropShadow dx="0" dy="10" stdDeviation="7" flood-color="#1e3a8a" flood-opacity="0.24"/></filter>' +
              '</defs>' +
              '<rect width="240" height="310" fill="url(#sdkbg)"/>' +
              '<g transform="translate(26,112) rotate(-6 94 94)" filter="url(#ssh)">' +
                '<rect width="188" height="188" rx="22" fill="#1e40af"/>' +
                '<rect x="7" y="7" width="174" height="174" rx="16" fill="#eff6ff"/>' +
                '<rect x="13" y="13" width="50" height="50" rx="11" fill="#3b82f6"/>' +
                '<rect x="69" y="13" width="50" height="50" rx="11" fill="#ffffff" stroke="#bfdbfe" stroke-width="2"/>' +
                '<rect x="125" y="13" width="50" height="50" rx="11" fill="#fbbf24"/>' +
                '<rect x="13" y="69" width="50" height="50" rx="11" fill="#ffffff" stroke="#bfdbfe" stroke-width="2"/>' +
                '<rect x="69" y="69" width="50" height="50" rx="11" fill="#10b981"/>' +
                '<rect x="125" y="69" width="50" height="50" rx="11" fill="#ffffff" stroke="#bfdbfe" stroke-width="2"/>' +
                '<rect x="13" y="125" width="50" height="50" rx="11" fill="#ec4899"/>' +
                '<rect x="69" y="125" width="50" height="50" rx="11" fill="#ffffff" stroke="#bfdbfe" stroke-width="2"/>' +
                '<rect x="125" y="125" width="50" height="50" rx="11" fill="#6366f1"/>' +
                '<text x="38" y="48" font-size="30" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">9</text>' +
                '<text x="94" y="48" font-size="30" font-weight="900" text-anchor="middle" fill="#1e3a8a" font-family="Arial">3</text>' +
                '<text x="150" y="48" font-size="30" font-weight="900" text-anchor="middle" fill="#78350f" font-family="Arial">7</text>' +
                '<text x="38" y="104" font-size="30" font-weight="900" text-anchor="middle" fill="#1e3a8a" font-family="Arial">4</text>' +
                '<text x="94" y="104" font-size="30" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">5</text>' +
                '<text x="150" y="104" font-size="30" font-weight="900" text-anchor="middle" fill="#1e3a8a" font-family="Arial">2</text>' +
                '<text x="38" y="160" font-size="30" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">1</text>' +
                '<text x="94" y="160" font-size="30" font-weight="900" text-anchor="middle" fill="#1e3a8a" font-family="Arial">8</text>' +
                '<text x="150" y="160" font-size="30" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">6</text>' +
              '</g>' +
              '<circle cx="206" cy="118" r="7" fill="#fbbf24"/><path d="M24 252 l4 9 9 4 -9 4 -4 9 -4-9 -9-4 9-4z" fill="#3b82f6"/>' +
            '</svg>' +
          '</div>';
      } else if (meta.fallback === 'brick') {
        artLayer =
          '<div class="vec-art-wrap vec-brick">' +
            '<svg viewBox="0 0 240 310" class="vec-art-svg" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="brkbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#17153b"/><stop offset="65%" stop-color="#2e1065"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>' +
                '<linearGradient id="btrail" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#22d3ee" stop-opacity="0"/><stop offset="100%" stop-color="#22d3ee" stop-opacity="0.85"/></linearGradient>' +
              '</defs>' +
              '<rect width="240" height="310" fill="url(#brkbg)"/>' +
              '<rect x="18" y="96" width="46" height="20" rx="6" fill="#f43f5e"/><rect x="70" y="96" width="46" height="20" rx="6" fill="#fb923c"/>' +
              '<rect x="122" y="96" width="46" height="20" rx="6" fill="#facc15"/><rect x="174" y="96" width="46" height="20" rx="6" fill="#4ade80"/>' +
              '<rect x="18" y="122" width="46" height="20" rx="6" fill="#38bdf8"/><rect x="70" y="122" width="46" height="20" rx="6" fill="#818cf8"/>' +
              '<rect x="122" y="122" width="46" height="20" rx="6" fill="#e879f9" opacity="0.25"/><rect x="174" y="122" width="46" height="20" rx="6" fill="#f43f5e"/>' +
              '<rect x="18" y="148" width="46" height="20" rx="6" fill="#facc15"/><rect x="70" y="148" width="46" height="20" rx="6" fill="#4ade80"/>' +
              '<rect x="174" y="148" width="46" height="20" rx="6" fill="#38bdf8"/>' +
              '<polygon points="104,256 144,144 155,151 116,259" fill="url(#btrail)"/>' +
              '<circle cx="148" cy="146" r="17" fill="#22d3ee" opacity="0.32"/><circle cx="148" cy="146" r="11" fill="#ffffff"/>' +
              '<rect x="132" y="126" width="12" height="12" rx="3" fill="#e879f9" transform="rotate(25 138 132)"/>' +
              '<rect x="158" y="130" width="9" height="9" rx="2" fill="#facc15" transform="rotate(-18 162 134)"/>' +
              '<circle cx="166" cy="158" r="4" fill="#fb7185"/>' +
              '<rect x="64" y="256" width="112" height="18" rx="9" fill="#22d3ee"/>' +
              '<rect x="70" y="259" width="100" height="6" rx="3" fill="#cffafe" opacity="0.8"/>' +
              '<circle cx="36" cy="212" r="3" fill="#fff" opacity="0.6"/><circle cx="204" cy="198" r="3.5" fill="#fde047" opacity="0.8"/>' +
            '</svg>' +
          '</div>';
      } else {
        artLayer = '<img class="poster-img" src="' + meta.img + '" alt="' + g.title + '" decoding="async" />';
      }

      let stickerHtml = '';
      if (meta.sticker === 'popular') stickerHtml = '<div class="sticker-ribbon sticker-popular">MOST<br/>POPULAR!</div>';
      if (meta.sticker === 'new') stickerHtml = '<div class="sticker-ribbon sticker-new">NEW!</div>';

      const bottomChip = !un
        ? '<div class="poster-lock-chip">🔒 150⚡ / AD</div>'
        : (best !== null ? '<div class="poster-best-chip">🏆 ' + (g.formatBest ? g.formatBest(best) : best) + '</div>' : '');

      card.innerHTML =
        stickerHtml +
        '<div class="poster-inner" style="background:' + (meta.darkBg ? '#1e1b2e' : '#fff7eb') + ';">' +
          artLayer +
          '<div class="poster-top-overlay ' + (meta.darkBg ? 'dark-bg' : 'light-bg') + '">' +
            '<div class="poster-title" style="color:' + meta.titleColor + ';">' + g.title + '</div>' +
            '<div class="poster-accent-bar" style="background:' + meta.bar + ';"></div>' +
          '</div>' +
          bottomChip +
        '</div>';

      card.onclick = function () {
        sfx('tap');
        if (!un) { promptUnlock(g); return; }
        launchGame(g.id);
      };
      grid.appendChild(card);
    });

    // Special Share Card & Coming Soon Card (just like the App Store reference!)
    if (activeCat === 'all') {
      const shareCard = document.createElement('div');
      shareCard.className = 'poster-card poster-share';
      shareCard.innerHTML =
        '<div class="poster-inner">' +
          '<div class="share-logo-box"><div class="share-logo-txt">POCKIT GAMES</div><div class="share-logo-bar"></div><div style="font-size:0.62rem;font-weight:900;color:#475569;">NO WIFI GAMES</div></div>' +
          '<div class="share-copy">' + bi('TELL YOUR<br/>FRIENDS ABOUT<br/>THE FUN!', '分享给同机朋友<br/>一起断网解压！') + '</div>' +
          '<div class="share-cta-pill">' + bi('SHARE<br/>NOW', '立即<br/>分享') + '</div>' +
        '</div>';
      shareCard.onclick = function () {
        sfx('good');
        const url = window.location.href;
        if (navigator.share) {
          navigator.share({ title: 'Pockit: Offline No Wifi Games', text: '19 fun offline games for flights!', url: url }).catch(function () {});
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () { toast('✅ Link copied! Share with friends!'); }).catch(function () {});
        }
      };
      grid.appendChild(shareCard);

      const soonCard = document.createElement('div');
      soonCard.className = 'poster-card poster-soon';
      soonCard.innerHTML = '<div class="poster-inner"><div style="font-size:2.4rem;">👑</div><div>' + bi('MORE<br/>COMING<br/>SOON!', '更多新游戏<br/>即将上线！') + '</div></div>';
      grid.appendChild(soonCard);
    }
  }

  function promptUnlock(g) {
    const cost = CFG.economy.unlockGameCost, modal = document.getElementById('modal-generic'), bodyEl = document.getElementById('modal-generic-body');
    document.getElementById('modal-generic-title').textContent = '🔓 Unlock ' + g.title;
    bodyEl.innerHTML =
      '<div style="text-align:center;padding:8px 0 14px;"><div style="font-size:3rem;">' + g.icon + '</div><div style="font-weight:900;font-size:1.1rem;">' + g.title + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:9px;">' +
        '<button class="btn btn-primary" id="ulk-coins" style="padding:12px;">⚡ Unlock (' + cost + ' Coins)</button>' +
        '<button class="btn btn-reward" id="ulk-ad" style="padding:12px;">🎬 Watch 1 Ad to Unlock FREE</button>' +
        '<button class="btn" id="ulk-noads" style="padding:11px;">🚫 Unlock ALL + Remove Ads (US$5.99)</button>' +
      '</div>';
    modal.classList.add('open');
    bodyEl.querySelector('#ulk-coins').onclick = function () { if (!spendCoins(cost)) { modal.classList.remove('open'); toast('Need ' + cost + ' ⚡!'); openStoreModal(); return; } state.unlocked[g.id] = true; save(); modal.classList.remove('open'); sfx('win'); renderLobbyGrid(); launchGame(g.id); };
    bodyEl.querySelector('#ulk-ad').onclick = function () { modal.classList.remove('open'); showRewardedAd('Unlock ' + g.title, function () { state.unlocked[g.id] = true; save(); renderLobbyGrid(); launchGame(g.id); }); };
    bodyEl.querySelector('#ulk-noads').onclick = function () { modal.classList.remove('open'); openPaywall(); };
  }

  function launchGame(id) {
    const g = games.find(function (x) { return x.id === id; }); if (!g) return;
    if (typeof activeCleanup === 'function') try { activeCleanup(); } catch (e) {}
    activeCleanup = null; recordGameStart(g.id);
    document.getElementById('lobby-wrap').classList.add('hidden');
    document.getElementById('stage-wrap').classList.add('open');
    document.getElementById('stage-name').innerHTML = '<span>' + g.icon + '</span><span>' + g.title + '</span>';
    const area = document.getElementById('stage-canvas-area'); area.innerHTML = '';
    const cl = g.mount(area, window.PockitOS);
    if (typeof cl === 'function') activeCleanup = cl;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function exitToLobby() {
    if (typeof activeCleanup === 'function') try { activeCleanup(); } catch (e) {}
    activeCleanup = null; state.roundsSinceAd++; save();
    maybeShowInterstitial('exit_to_lobby', function () {
      document.getElementById('stage-wrap').classList.remove('open');
      document.getElementById('lobby-wrap').classList.remove('hidden');
      refreshHeader(); renderLobbyGrid();
    });
  }

  function runSplash() {
    const sp = document.getElementById('splash-screen');
    const bar = document.getElementById('splash-bar-fill');
    const pct = document.getElementById('splash-bar-pct');
    if (!sp) return;
    let v = 0;
    const iv = setInterval(function () {
      v = Math.min(100, v + 34);
      if (bar) bar.style.width = v + '%';
      if (pct) pct.textContent = v + '%';
      if (v >= 100) {
        clearInterval(iv);
        setTimeout(function () { sp.classList.add('done'); }, 120);
      }
    }, 60);
  }

  function boot() {
    runSplash();
    document.getElementById('btn-open-settings').onclick = function () { sfx('tap'); syncSettingsUI(); document.getElementById('settings-screen').classList.add('open'); };
    document.getElementById('settings-back-btn').onclick = function () { sfx('tap'); document.getElementById('settings-screen').classList.remove('open'); };
    document.getElementById('hdr-coins').onclick = function () { sfx('tap'); openStreakModal(); };
    document.getElementById('hdr-noads').onclick = function () { sfx('tap'); openPaywall(); };
    document.getElementById('banner-remove-btn').onclick = function () { sfx('tap'); openPaywall(); };
    document.getElementById('paywall-close-btn').onclick = function () { sfx('tap'); closePaywall(); };
    document.getElementById('paywall-buy-btn').onclick = function () {
      const url = state.customConfig.noAdsUrl;
      if (state.customConfig.mode === 'production' && url) { window.open(url, '_blank'); return; }
      fulfill('no_ads');
    };
    document.getElementById('paywall-more-btn').onclick = function () { closePaywall(); openStoreModal(); };
    document.getElementById('btn-exit-stage').onclick = function () { sfx('tap'); exitToLobby(); };
    document.getElementById('btn-stage-shop').onclick = function () { sfx('tap'); openStoreModal(); };
    document.getElementById('modal-generic-close').onclick = function () { document.getElementById('modal-generic').classList.remove('open'); };

    // Settings Controls
    document.getElementById('st-op-gift').onclick = function () { sfx('tap'); openStreakModal(); };
    document.getElementById('st-op-quests').onclick = function () { sfx('tap'); openQuestsModal(); };
    document.getElementById('st-op-owner').onclick = function () { sfx('tap'); openOwnerModal(); };
    document.getElementById('set-volume').oninput = function (e) { state.volume = Number(e.target.value); save(); };
    document.getElementById('tog-music').onclick = function () { state.music = !state.music; save(); sfx('tap'); syncSettingsUI(); syncAmbientMusic(); };
    document.getElementById('tog-dark').onclick = function () { state.theme = state.theme === 'dark' ? 'light' : 'dark'; save(); sfx('tap'); syncSettingsUI(); };
    document.getElementById('tog-vib').onclick = function () { state.vibration = !state.vibration; save(); sfx('tap'); syncSettingsUI(); };
    document.getElementById('tog-targeted').onclick = function () { state.targetedAds = !state.targetedAds; save(); sfx('tap'); syncSettingsUI(); toast(state.targetedAds ? 'Personalized Ads ON' : 'Non-personalized Ads only'); };
    document.getElementById('set-res').oninput = function (e) { state.resolution = Number(e.target.value); save(); };
    document.getElementById('set-fps').oninput = function (e) { state.maxFps = Number(e.target.value); save(); syncSettingsUI(); };
    document.getElementById('btn-set-lang').onclick = function () { state.lang = state.lang === 'en' ? 'zh' : 'en'; save(); sfx('tap'); syncSettingsUI(); renderCategories(); renderLobbyGrid(); refreshHeader(); };
    document.getElementById('btn-restore-iap').onclick = function () {
      sfx('tap');
      toast(state.noAds || state.vip ? '✅ Purchases Restored!' : 'No prior purchases found on this device.');
    };
    // Terms & Privacy links navigate directly to ./terms.html and ./privacy.html

    try {
      const pr = new URLSearchParams(window.location.search), sku = pr.get('unlocked');
      if (sku && CFG.monetization.iap.products[sku]) { fulfill(sku); window.history.replaceState({}, document.title, window.location.pathname); }
    } catch (e) {}

    syncSettingsUI();
    refreshHeader();
    renderCategories();
    renderLobbyGrid();
    updateBannerVisibility();
    setInterval(rotateBannerCreative, 18000);
  }

  window.PockitOS = {
    cfg: CFG, state: state, save: save, sfx: sfx, toast: toast,
    addCoins: addCoins, spendCoins: spendCoins, promptBoost: promptBoost,
    showRewardedAd: showRewardedAd, maybeShowInterstitial: maybeShowInterstitial,
    openStoreModal: openStoreModal, openPaywall: openPaywall, openOwnerModal: openOwnerModal,
    registerGame: registerGame, recordWin: recordWin, recordScore: recordScore,
    getBest: getBest, setBest: setBest, boot: boot
  };
})();
