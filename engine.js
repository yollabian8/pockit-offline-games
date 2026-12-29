// ============================================================================
// POCKIT CORE ENGINE: Live-Ops Retention, 3-Format Ad Mediation & IAP Store
// ============================================================================
(function () {
  const CFG = window.POCKIT_CONFIG;
  const SAVE_KEY = 'pockit_western_save_v1';

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function defaultSave() {
    return {
      theme: 'light', // JindoBlu defaults to clean bright pastel card UI, with 1-tap Dark toggle!
      sound: true,
      simulateOffline: false,
      coins: CFG.economy.startingCoins,
      noAds: false,
      vip: false,
      unlocked: {},
      best: {},
      totalWins: 0,
      roundsSinceAd: 0,
      lastInterstitialTs: 0,
      streak: {
        day: 1,
        lastClaimDate: '',
        claimedToday: false
      },
      quests: {
        date: todayStr(),
        playedIds: [],
        winsToday: 0,
        highScoreHit: false,
        claimed: {}
      },
      analytics: {
        bannerImps: 0,
        interstitialImps: 0,
        rewardedImps: 0,
        iapOrders: 0,
        iapRevenue: 0
      },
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
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const p = JSON.parse(raw);
      const merged = Object.assign({}, base, p, {
        unlocked: Object.assign({}, base.unlocked, p.unlocked || {}),
        best: Object.assign({}, base.best, p.best || {}),
        streak: Object.assign({}, base.streak, p.streak || {}),
        quests: Object.assign({}, base.quests, p.quests || {}),
        analytics: Object.assign({}, base.analytics, p.analytics || {}),
        customConfig: Object.assign({}, base.customConfig, p.customConfig || {})
      });
      // Daily rollover check
      const td = todayStr();
      if (merged.quests.date !== td) {
        merged.quests = { date: td, playedIds: [], winsToday: 0, highScoreHit: false, claimed: {} };
      }
      if (merged.streak.lastClaimDate !== td) {
        merged.streak.claimedToday = false;
      }
      return merged;
    } catch (e) {
      return base;
    }
  }

  const state = loadSave();

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function isOfflineNow() {
    return state.simulateOffline || (typeof navigator !== 'undefined' && navigator.onLine === false);
  }

  // Synthesized crisp mobile game UI audio (100% zero external asset files)
  let ac = null;
  function sfx(kind) {
    if (!state.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ac) ac = new AC();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.connect(g); g.connect(ac.destination);
      const t = ac.currentTime;
      if (kind === 'tap') {
        o.type = 'sine'; o.frequency.setValueAtTime(560, t);
        g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        o.start(t); o.stop(t + 0.05);
      } else if (kind === 'coin' || kind === 'good') {
        o.type = 'triangle';
        o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(990, t + 0.06);
        g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.start(t); o.stop(t + 0.18);
      } else if (kind === 'win') {
        o.type = 'triangle';
        [523, 659, 784, 1046].forEach(function (f, i) { o.frequency.setValueAtTime(f, t + i * 0.08); });
        g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        o.start(t); o.stop(t + 0.42);
      } else if (kind === 'fail') {
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(210, t); o.frequency.linearRampToValueAtTime(125, t + 0.2);
        g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.start(t); o.stop(t + 0.22);
      }
    } catch (e) {}
  }

  function toast(msg) {
    const el = document.getElementById('pockit-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function addCoins(n, reason) {
    state.coins = Math.max(0, state.coins + n);
    save();
    refreshHeader();
    if (n > 0) {
      sfx('coin');
      toast('+' + n + ' 🪙 ' + (reason || 'Coins Earned!'));
    }
  }

  function spendCoins(n) {
    if (state.coins < n) return false;
    state.coins -= n;
    save();
    refreshHeader();
    return true;
  }

  // Player Rank Progression (Rookie -> Grandmaster)
  function getRankInfo() {
    const w = state.totalWins;
    if (w >= 30) return { title: 'Grandmaster', icon: '👑', next: 'Max Rank' };
    if (w >= 15) return { title: 'Gold Pro', icon: '🥇', next: (30 - w) + ' wins to Grandmaster' };
    if (w >= 7)  return { title: 'Silver Ace', icon: '🥈', next: (15 - w) + ' wins to Gold' };
    if (w >= 3)  return { title: 'Bronze Solver', icon: '🥉', next: (7 - w) + ' wins to Silver' };
    return { title: 'Pocket Rookie', icon: '⭐', next: (3 - w) + ' wins to Bronze' };
  }

  // ==========================================================================
  // DAILY QUESTS & RECORDING GAME EVENTS
  // ==========================================================================
  const QUEST_DEFS = [
    {
      id: 'q_variety',
      title: 'Toybox Explorer',
      desc: 'Play 3 different mini-games today',
      reward: 75,
      progress: function () { return [Math.min(3, state.quests.playedIds.length), 3]; }
    },
    {
      id: 'q_wins',
      title: 'Puzzle Champion',
      desc: 'Win or complete 2 game rounds today',
      reward: 90,
      progress: function () { return [Math.min(2, state.quests.winsToday), 2]; }
    },
    {
      id: 'q_score',
      title: 'Brain Streak',
      desc: 'Score 100+ pts or beat a puzzle today',
      reward: 110,
      progress: function () { return [state.quests.highScoreHit ? 1 : 0, 1]; }
    }
  ];

  function countClaimableQuests() {
    let c = 0;
    QUEST_DEFS.forEach(function (q) {
      const p = q.progress();
      if (p[0] >= p[1] && !state.quests.claimed[q.id]) c++;
    });
    return c;
  }

  function recordGameStart(gameId) {
    if (state.quests.playedIds.indexOf(gameId) === -1) {
      state.quests.playedIds.push(gameId);
      save();
      refreshHeader();
    }
  }

  function recordWin(gameId, coinReward, bestValue, bestMode) {
    state.totalWins++;
    state.quests.winsToday++;
    state.quests.highScoreHit = true;
    state.roundsSinceAd++;
    if (bestValue !== undefined && bestValue !== null) {
      setBest(gameId, bestValue, bestMode || 'max');
    }
    if (coinReward && coinReward > 0) {
      addCoins(coinReward, 'Victory Bonus!');
    } else {
      save();
      refreshHeader();
    }
  }

  function recordScore(gameId, scoreVal, bestMode) {
    if (scoreVal >= 100) state.quests.highScoreHit = true;
    setBest(gameId, scoreVal, bestMode || 'max');
    save();
    refreshHeader();
  }

  function setBest(id, val, mode) {
    const cur = state.best[id];
    if (cur === undefined || cur === null) state.best[id] = val;
    else if (mode === 'min' && val < cur) state.best[id] = val;
    else if (mode !== 'min' && val > cur) state.best[id] = val;
    save();
  }

  function getBest(id, fallback) {
    return state.best[id] !== undefined ? state.best[id] : (fallback !== undefined ? fallback : null);
  }

  // ==========================================================================
  // 3-FORMAT AD MEDIATION ENGINE (Banner + Interstitial + Rewarded Video)
  // ==========================================================================
  const SAMPLE_ADS = [
    { brand: 'JetStream eSIM', headline: 'Travel 140+ Countries Without Roaming Fees — From $3.99', cta: 'Learn More' },
    { brand: 'CloudRest Mask', headline: '100% Blackout Silk Sleep Mask — Boost Your Sleep Score Tonight', cta: 'Shop Now' },
    { brand: 'BrainSpark Pro', headline: 'Can You Beat IQ Level 140? Free Daily Logic Test', cta: 'Try Free' }
  ];
  let bannerIdx = 0;

  function updateBannerVisibility() {
    const bar = document.getElementById('sticky-ad-banner');
    if (!bar) return;
    if (state.noAds || state.vip || !CFG.monetization.ads.enabled) {
      bar.classList.add('hidden');
      document.body.classList.remove('has-banner');
      return;
    }
    bar.classList.remove('hidden');
    document.body.classList.add('has-banner');
    rotateBannerCreative();
  }

  function rotateBannerCreative() {
    if (state.noAds || state.vip) return;
    const slot = document.getElementById('ad-banner-text');
    if (!slot) return;
    state.analytics.bannerImps++;
    save();
    if (isOfflineNow()) {
      slot.innerHTML = '<span class="ad-tag">OFFLINE</span><strong>Hate interruptions?</strong> Go 100% Ad-Free Forever + Unlock All Games!';
    } else {
      const ad = SAMPLE_ADS[bannerIdx % SAMPLE_ADS.length];
      bannerIdx++;
      slot.innerHTML = '<span class="ad-tag">AD</span><strong>' + ad.brand + ':</strong> ' + ad.headline;
    }
  }

  // Natural transition Interstitial (JindoBlu frequency cap: every N rounds + 75s cooldown)
  function maybeShowInterstitial(placement, onDone, forceTest) {
    const finish = typeof onDone === 'function' ? onDone : function () {};
    if (!forceTest) {
      if (state.noAds || state.vip || !CFG.monetization.ads.enabled) { finish(); return; }
      const now = Date.now();
      const elapsedSec = (now - (state.lastInterstitialTs || 0)) / 1000;
      if (state.roundsSinceAd < CFG.monetization.ads.interstitialEveryNRounds || elapsedSec < CFG.monetization.ads.interstitialCooldownSec) {
        finish();
        return;
      }
    }

    state.roundsSinceAd = 0;
    state.lastInterstitialTs = Date.now();
    state.analytics.interstitialImps++;
    save();

    // Production Google H5 Games Ad Placement API hook if configured & online
    if (!isOfflineNow() && state.customConfig.mode === 'production' && typeof window.adBreak === 'function') {
      window.adBreak({
        type: 'next',
        name: placement || 'game_transition',
        adBreakDone: function () { finish(); }
      });
      return;
    }

    // Visual Interactive Interstitial (Online Sponsor or Offline Cached VIP House Card)
    showAdModal({
      kind: 'interstitial',
      offline: isOfflineNow(),
      seconds: 3,
      onComplete: finish
    });
  }

  // Opt-In Rewarded Video Ad
  function showRewardedAd(rewardLabel, onRewarded) {
    if (state.vip) {
      toast('👑 VIP Instant Free Boost!');
      if (onRewarded) onRewarded();
      return;
    }

    if (isOfflineNow()) {
      toast('✈️ Offline Mode: No video network! Use Coins 🪙 or unlock VIP.');
      openStoreModal();
      return;
    }

    // Production Google H5 adBreak rewarded hook
    if (state.customConfig.mode === 'production' && typeof window.adBreak === 'function') {
      window.adBreak({
        type: 'reward',
        name: rewardLabel || 'powerup',
        beforeReward: function (showAdFn) { showAdFn(); },
        adViewed: function () {
          state.analytics.rewardedImps++;
          save();
          if (onRewarded) onRewarded();
        },
        adDismissed: function () {
          toast('Video skipped — watch until the end to claim reward.');
        }
      });
      return;
    }

    showAdModal({
      kind: 'rewarded',
      rewardLabel: rewardLabel,
      offline: false,
      seconds: CFG.monetization.ads.rewardedDurationSec || 5,
      onComplete: function (completed) {
        if (completed) {
          state.analytics.rewardedImps++;
          save();
          sfx('win');
          if (onRewarded) onRewarded();
        }
      }
    });
  }

  function showAdModal(opts) {
    const modal = document.getElementById('modal-ad');
    const body = document.getElementById('modal-ad-body');
    if (!modal || !body) { if (opts.onComplete) opts.onComplete(true); return; }

    let left = opts.seconds;
    const isRewarded = opts.kind === 'rewarded';
    const ad = SAMPLE_ADS[Math.floor(Math.random() * SAMPLE_ADS.length)];

    function renderFrame() {
      body.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<span class="ad-tag" style="font-size:0.7rem;padding:4px 8px;">' +
            (opts.offline ? 'OFFLINE PROMO' : (isRewarded ? 'REWARDED VIDEO AD' : 'SPONSORED INTERSTITIAL')) +
          '</span>' +
          (left > 0
            ? '<span style="font-weight:900;font-size:0.85rem;color:var(--text-muted);">' + (isRewarded ? 'Reward in ' : 'Skip in ') + left + 's</span>'
            : '<button class="btn btn-primary" id="ad-close-btn">' + (isRewarded ? '🎁 Claim Reward ✕' : 'Skip Ad ✕') + '</button>') +
        '</div>' +
        '<div style="border-radius:18px;padding:26px 18px;text-align:center;color:#fff;background:linear-gradient(135deg,#4f46e5,#ec4899);margin-bottom:14px;">' +
          '<div style="font-size:2.6rem;margin-bottom:8px;">' + (opts.offline ? '👑' : '🚀') + '</div>' +
          '<div style="font-weight:900;font-size:1.18rem;margin-bottom:6px;">' +
            (opts.offline ? 'Playing in Airplane Mode?' : ad.brand) +
          '</div>' +
          '<div style="font-size:0.88rem;opacity:0.93;line-height:1.45;margin-bottom:14px;">' +
            (opts.offline
              ? 'Upgrade to VIP All-Access for 100% zero interruptions, all 14 games unlocked & unlimited hints offline!'
              : ad.headline) +
          '</div>' +
          (isRewarded
            ? '<div style="font-size:0.8rem;font-weight:800;background:rgba(0,0,0,0.25);display:inline-block;padding:5px 12px;border-radius:999px;">Reward: ' + (opts.rewardLabel || 'Free Boost') + '</div>'
            : '') +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<button class="btn" id="ad-upsell-noads" style="flex:1;">🚫 Remove All Ads Forever ($5.99)</button>' +
          (isRewarded && left > 0 ? '<button class="btn" id="ad-cancel-rw">Cancel</button>' : '') +
        '</div>';

      const closeBtn = body.querySelector('#ad-close-btn');
      if (closeBtn) {
        closeBtn.onclick = function () {
          clearInterval(iv);
          modal.classList.remove('open');
          if (opts.onComplete) opts.onComplete(true);
        };
      }
      const cancelBtn = body.querySelector('#ad-cancel-rw');
      if (cancelBtn) {
        cancelBtn.onclick = function () {
          clearInterval(iv);
          modal.classList.remove('open');
          toast('Reward cancelled.');
          if (opts.onComplete) opts.onComplete(false);
        };
      }
      const upsell = body.querySelector('#ad-upsell-noads');
      if (upsell) {
        upsell.onclick = function () {
          clearInterval(iv);
          modal.classList.remove('open');
          openStoreModal();
        };
      }
    }

    modal.classList.add('open');
    renderFrame();
    const iv = setInterval(function () {
      left--;
      if (left <= 0) {
        left = 0;
        clearInterval(iv);
      }
      renderFrame();
    }, 1000);
  }

  // Unified Power-Up Choice Dialog (VIP = instant free; otherwise Coins OR Watch Ad!)
  function promptBoost(boostTitle, coinCost, onGranted) {
    if (state.vip) {
      sfx('good');
      toast('👑 VIP Free Boost: ' + boostTitle);
      onGranted();
      return;
    }

    const modal = document.getElementById('modal-generic');
    const titleEl = document.getElementById('modal-generic-title');
    const bodyEl = document.getElementById('modal-generic-body');
    titleEl.textContent = '⚡ ' + boostTitle;

    const canAfford = state.coins >= coinCost;
    const offline = isOfflineNow();

    bodyEl.innerHTML =
      '<p style="margin-top:0;color:var(--text-muted);font-size:0.88rem;">Choose how to activate <strong>' + boostTitle + '</strong> (You have <strong>' + state.coins + ' 🪙</strong>):</p>' +
      '<div style="display:flex;flex-direction:column;gap:10px;margin:14px 0;">' +
        '<button class="btn btn-primary" id="bst-coin" style="padding:13px;justify-content:space-between;">' +
          '<span>🪙 Spend ' + coinCost + ' Coins (Works Offline)</span>' +
          '<span>' + (canAfford ? 'Use Now →' : 'Need More 🪙') + '</span>' +
        '</button>' +
        '<button class="btn btn-reward" id="bst-ad" style="padding:13px;justify-content:space-between;">' +
          '<span>🎬 Watch Short Video</span>' +
          '<span>' + (offline ? 'Offline' : 'FREE →') + '</span>' +
        '</button>' +
        '<button class="btn" id="bst-vip" style="padding:11px;justify-content:space-between;">' +
          '<span>👑 Get Unlimited Free Boosts (VIP Pass)</span>' +
          '<span>$9.99</span>' +
        '</button>' +
      '</div>';

    modal.classList.add('open');

    bodyEl.querySelector('#bst-coin').onclick = function () {
      if (!spendCoins(coinCost)) {
        modal.classList.remove('open');
        toast('Not enough coins! Watch a video or grab a Coin Pack.');
        openStoreModal();
        return;
      }
      modal.classList.remove('open');
      sfx('good');
      onGranted();
    };

    bodyEl.querySelector('#bst-ad').onclick = function () {
      modal.classList.remove('open');
      showRewardedAd(boostTitle, onGranted);
    };

    bodyEl.querySelector('#bst-vip').onclick = function () {
      modal.classList.remove('open');
      openStoreModal();
    };
  }

  // ==========================================================================
  // IAP STORE, CHECKOUT FULFILLMENT & LICENSE KEY REDEMPTION
  // ==========================================================================
  function fulfillProduct(skuKey) {
    const prod = CFG.monetization.iap.products[skuKey];
    if (!prod) return;

    if (skuKey === 'no_ads') {
      state.noAds = true;
      state.coins += 500;
      games.forEach(function (g) { state.unlocked[g.id] = true; });
      toast('🎉 Ads Removed Forever + All 14 Games Unlocked + 500 🪙!');
    } else if (skuKey === 'vip_pass') {
      state.noAds = true;
      state.vip = true;
      state.coins += 1000;
      games.forEach(function (g) { state.unlocked[g.id] = true; });
      toast('👑 VIP All-Access Activated! Unlimited Boosts & Zero Ads Forever!');
    } else if (skuKey === 'coins_1000') {
      state.coins += 1000;
      toast('🪙 +1,000 Coins Added to Your Pocket!');
    } else if (skuKey === 'coins_3500') {
      state.coins += 3500;
      toast('🪙 +3,500 Coins Added to Your Vault!');
    }

    state.analytics.iapOrders++;
    state.analytics.iapRevenue = Number((state.analytics.iapRevenue + prod.priceNum).toFixed(2));
    save();
    sfx('win');
    updateBannerVisibility();
    refreshHeader();
    renderLobbyGrid();
  }

  function buyProduct(skuKey) {
    const prod = CFG.monetization.iap.products[skuKey];
    if (!prod) return;
    const liveUrl = skuKey === 'no_ads' ? state.customConfig.noAdsUrl : (skuKey === 'vip_pass' ? state.customConfig.vipUrl : prod.checkoutUrl);

    if (state.customConfig.mode === 'production' && liveUrl) {
      window.open(liveUrl, '_blank');
      return;
    }
    // Sandbox 1-tap realistic Apple Pay / Google Pay / Stripe simulation sheet
    fulfillProduct(skuKey);
    document.getElementById('modal-generic').classList.remove('open');
  }

  function openStoreModal() {
    const modal = document.getElementById('modal-generic');
    const titleEl = document.getElementById('modal-generic-title');
    const bodyEl = document.getElementById('modal-generic-body');
    titleEl.textContent = '🛍️ Pockit Shop & No-Ads Upgrade';

    const prods = CFG.monetization.iap.products;
    const isSandbox = state.customConfig.mode !== 'production';

    bodyEl.innerHTML =
      (isSandbox
        ? '<div style="font-size:0.74rem;background:rgba(16,185,129,0.13);color:var(--accent-green);padding:7px 11px;border-radius:10px;margin-bottom:12px;font-weight:700;">⚡ Sandbox Test Checkout Active: Tap any tier below to test instant fulfillment & revenue tracking.</div>'
        : '') +
      renderTierHTML('no_ads', prods.no_ads, true, state.noAds && !state.vip ? 'OWNED ✓' : null) +
      renderTierHTML('vip_pass', prods.vip_pass, true, state.vip ? 'VIP ACTIVE ✓' : null) +
      renderTierHTML('coins_1000', prods.coins_1000, false, null) +
      renderTierHTML('coins_3500', prods.coins_3500, false, null) +
      '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;gap:6px;">' +
        '<input id="license-input" type="text" placeholder="Have a License Code? (e.g. POCKIT-VIP99)" style="flex:1;padding:8px 11px;border-radius:10px;border:1px solid var(--border);background:var(--bg-soft);color:var(--text);font-size:0.8rem;" />' +
        '<button class="btn" id="license-btn">Redeem</button>' +
      '</div>' +
      '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;font-size:0.75rem;color:var(--text-muted);">' +
        '<span>🎬 Need free coins?</span>' +
        '<button class="btn btn-reward" id="store-free-coins" style="padding:5px 11px;font-size:0.75rem;">Watch Video (+' + CFG.economy.rewardedCoinGrant + ' 🪙)</button>' +
      '</div>';

    modal.classList.add('open');

    bodyEl.querySelectorAll('[data-buy-sku]').forEach(function (el) {
      el.onclick = function () {
        const sku = el.getAttribute('data-buy-sku');
        if ((sku === 'no_ads' && state.noAds) || (sku === 'vip_pass' && state.vip)) {
          toast('Already unlocked on this device!');
          return;
        }
        buyProduct(sku);
      };
    });

    bodyEl.querySelector('#license-btn').onclick = function () {
      const code = (bodyEl.querySelector('#license-input').value || '').trim().toUpperCase();
      const mapped = CFG.monetization.iap.licenseCodes[code];
      if (mapped) {
        fulfillProduct(mapped);
        modal.classList.remove('open');
      } else {
        sfx('fail');
        toast('Invalid code. Try POCKIT-NOADS or POCKIT-VIP99');
      }
    };

    bodyEl.querySelector('#store-free-coins').onclick = function () {
      modal.classList.remove('open');
      showRewardedAd('+' + CFG.economy.rewardedCoinGrant + ' Free Coins', function () {
        addCoins(CFG.economy.rewardedCoinGrant, 'Video Reward');
      });
    };
  }

  function renderTierHTML(key, p, featured, ownedLabel) {
    return (
      '<div class="store-tier' + (featured ? ' featured' : '') + '" data-buy-sku="' + key + '">' +
        '<div>' +
          '<span class="tier-badge" style="background:' + (key === 'vip_pass' ? '#7c3aed' : (featured ? '#f43f5e' : '#0ea5e9')) + ';">' + p.badge + '</span>' +
          '<div style="font-weight:900;font-size:0.98rem;">' + p.title + '</div>' +
          '<div style="font-size:0.76rem;color:var(--text-muted);margin-top:2px;">' + p.desc + '</div>' +
        '</div>' +
        '<button class="btn btn-primary" style="min-width:86px;">' + (ownedLabel || p.priceText) + '</button>' +
      '</div>'
    );
  }

  // ==========================================================================
  // DAILY STREAK MODAL & DAILY QUESTS MODAL & OWNER LIVE-OPS CONSOLE
  // ==========================================================================
  function openStreakModal() {
    const modal = document.getElementById('modal-generic');
    document.getElementById('modal-generic-title').textContent = '🔥 7-Day Offline Streak';
    const bodyEl = document.getElementById('modal-generic-body');
    const rewards = CFG.economy.dailyStreakRewards;
    const curDay = ((state.streak.day - 1) % 7) + 1;
    const todayAmt = rewards[curDay - 1];

    let cells = '';
    for (let i = 1; i <= 7; i++) {
      const isDone = i < curDay || (i === curDay && state.streak.claimedToday);
      const isToday = i === curDay && !state.streak.claimedToday;
      cells +=
        '<div class="streak-day' + (isDone ? ' done' : '') + (isToday ? ' today' : '') + '">' +
          '<div>D' + i + '</div>' +
          '<div style="font-size:1.1rem;margin:3px 0;">' + (i === 7 ? '🎁' : '🪙') + '</div>' +
          '<div>+' + rewards[i - 1] + '</div>' +
        '</div>';
    }

    bodyEl.innerHTML =
      '<p style="margin-top:0;font-size:0.86rem;color:var(--text-muted);">Come back daily (even without Wi-Fi!) to stack free Pocket Coins.</p>' +
      '<div class="streak-grid">' + cells + '</div>' +
      (state.streak.claimedToday
        ? '<div class="banner-note">✅ Today\'s Streak Claimed! Come back tomorrow.</div>'
        : '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button class="btn btn-primary" id="stk-claim" style="flex:1;padding:12px;">Claim +' + todayAmt + ' 🪙</button>' +
            '<button class="btn btn-reward" id="stk-double" style="flex:1;padding:12px;">🎬 2× Claim (+' + (todayAmt * 2) + ' 🪙)</button>' +
          '</div>');

    modal.classList.add('open');

    const c1 = bodyEl.querySelector('#stk-claim');
    if (c1) {
      c1.onclick = function () {
        state.streak.claimedToday = true;
        state.streak.lastClaimDate = todayStr();
        state.streak.day++;
        addCoins(todayAmt, 'Daily Streak!');
        openStreakModal();
      };
    }
    const c2 = bodyEl.querySelector('#stk-double');
    if (c2) {
      c2.onclick = function () {
        modal.classList.remove('open');
        showRewardedAd('2× Daily Streak (+' + (todayAmt * 2) + ' 🪙)', function () {
          state.streak.claimedToday = true;
          state.streak.lastClaimDate = todayStr();
          state.streak.day++;
          addCoins(todayAmt * 2, '2× Daily Streak!');
        });
      };
    }
  }

  function openQuestsModal() {
    const modal = document.getElementById('modal-generic');
    document.getElementById('modal-generic-title').textContent = '🎯 Daily Pocket Quests';
    const bodyEl = document.getElementById('modal-generic-body');

    let html = '<p style="margin-top:0;font-size:0.84rem;color:var(--text-muted);">JindoBlu-style cross-game missions reset every midnight.</p>';
    QUEST_DEFS.forEach(function (q) {
      const p = q.progress();
      const done = p[0] >= p[1];
      const claimed = !!state.quests.claimed[q.id];
      html +=
        '<div class="store-tier" style="cursor:default;">' +
          '<div style="flex:1;">' +
            '<div style="font-weight:900;font-size:0.94rem;">' + q.title + ' <span style="color:var(--primary);">(' + p[0] + '/' + p[1] + ')</span></div>' +
            '<div style="font-size:0.76rem;color:var(--text-muted);">' + q.desc + '</div>' +
          '</div>' +
          (claimed
            ? '<span style="font-weight:800;color:var(--accent-green);font-size:0.8rem;">Claimed ✓</span>'
            : (done
                ? '<button class="btn btn-reward" data-claim-q="' + q.id + '">Claim +' + q.reward + ' 🪙</button>'
                : '<span style="font-weight:800;color:var(--text-muted);font-size:0.8rem;">+' + q.reward + ' 🪙</span>')) +
        '</div>';
    });

    bodyEl.innerHTML = html;
    modal.classList.add('open');

    bodyEl.querySelectorAll('[data-claim-q]').forEach(function (btn) {
      btn.onclick = function () {
        const qid = btn.getAttribute('data-claim-q');
        const q = QUEST_DEFS.find(function (x) { return x.id === qid; });
        if (q && !state.quests.claimed[qid]) {
          state.quests.claimed[qid] = true;
          addCoins(q.reward, 'Quest Complete!');
          openQuestsModal();
        }
      };
    });
  }

  // Owner Monetization & Live-Ops Dashboard (For the non-technical founder!)
  function openOwnerModal() {
    const modal = document.getElementById('modal-generic');
    document.getElementById('modal-generic-title').textContent = '🛠️ Owner Ad & IAP Console (运营与变现后台)';
    const bodyEl = document.getElementById('modal-generic-body');

    // Estimated Ad eCPM calculation ($1.20 banner eCPM, $9.50 interstitial eCPM, $22.00 rewarded eCPM)
    const estAdRev = (
      (state.analytics.bannerImps * 0.0012) +
      (state.analytics.interstitialImps * 0.0095) +
      (state.analytics.rewardedImps * 0.022)
    ).toFixed(2);
    const totalEst = (Number(estAdRev) + Number(state.analytics.iapRevenue)).toFixed(2);

    bodyEl.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:14px;">' +
        '<div class="stat"><div class="stat-lbl">Banner / Interstitial</div><div class="stat-num">' + state.analytics.bannerImps + ' / ' + state.analytics.interstitialImps + '</div></div>' +
        '<div class="stat"><div class="stat-lbl">Rewarded Videos</div><div class="stat-num">' + state.analytics.rewardedImps + '</div></div>' +
        '<div class="stat"><div class="stat-lbl">IAP Orders</div><div class="stat-num">' + state.analytics.iapOrders + ' ($' + state.analytics.iapRevenue.toFixed(2) + ')</div></div>' +
        '<div class="stat"><div class="stat-lbl">Total Est. Revenue</div><div class="stat-num" style="color:var(--accent-green);">$' + totalEst + '</div></div>' +
      '</div>' +
      '<div style="font-weight:800;font-size:0.82rem;margin-bottom:6px;">🧪 1-Click Funnel Testers (一键测试广告与断网防逃单):</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">' +
        '<button class="btn" id="adm-test-int">Test Interstitial Ad</button>' +
        '<button class="btn btn-reward" id="adm-test-rw">Test Rewarded Video</button>' +
        '<button class="btn' + (state.simulateOffline ? ' selected' : '') + '" id="adm-toggle-off">' +
          (state.simulateOffline ? '✈️ Simulating Offline: ON' : '🌐 Simulate Airplane Offline') +
        '</button>' +
        '<button class="btn" id="adm-reset-vip">Reset Purchases (Test Free User)</button>' +
      '</div>' +
      '<div style="font-weight:800;font-size:0.82rem;margin-bottom:6px;">🔑 Live Production Keys (上线时粘贴即可切换真收款):</div>' +
      '<div style="display:flex;flex-direction:column;gap:7px;font-size:0.78rem;">' +
        '<input id="cfg-adsense" type="text" placeholder="Google AdSense Client ID (ca-pub-...)" value="' + (state.customConfig.googleAdClient || '') + '" style="padding:8px;border-radius:8px;border:1px solid var(--border);background:var(--bg-soft);color:var(--text);" />' +
        '<input id="cfg-noads-url" type="text" placeholder="Stripe / LemonSqueezy $5.99 Remove Ads URL" value="' + (state.customConfig.noAdsUrl || '') + '" style="padding:8px;border-radius:8px;border:1px solid var(--border);background:var(--bg-soft);color:var(--text);" />' +
        '<input id="cfg-vip-url" type="text" placeholder="Stripe / LemonSqueezy $9.99 VIP Pass URL" value="' + (state.customConfig.vipUrl || '') + '" style="padding:8px;border-radius:8px;border:1px solid var(--border);background:var(--bg-soft);color:var(--text);" />' +
        '<button class="btn btn-primary" id="cfg-save-btn">Save Monetization Config</button>' +
      '</div>';

    modal.classList.add('open');

    bodyEl.querySelector('#adm-test-int').onclick = function () {
      modal.classList.remove('open');
      maybeShowInterstitial('owner_test', null, true);
    };
    bodyEl.querySelector('#adm-test-rw').onclick = function () {
      modal.classList.remove('open');
      showRewardedAd('+100 Test Coins', function () { addCoins(100, 'Owner Test'); });
    };
    bodyEl.querySelector('#adm-toggle-off').onclick = function () {
      state.simulateOffline = !state.simulateOffline;
      save();
      updateBannerVisibility();
      refreshHeader();
      openOwnerModal();
    };
    bodyEl.querySelector('#adm-reset-vip').onclick = function () {
      state.noAds = false;
      state.vip = false;
      state.unlocked = {};
      save();
      updateBannerVisibility();
      refreshHeader();
      renderLobbyGrid();
      toast('Reset to Free Ad-Supported Player!');
      openOwnerModal();
    };
    bodyEl.querySelector('#cfg-save-btn').onclick = function () {
      state.customConfig.googleAdClient = bodyEl.querySelector('#cfg-adsense').value.trim();
      state.customConfig.noAdsUrl = bodyEl.querySelector('#cfg-noads-url').value.trim();
      state.customConfig.vipUrl = bodyEl.querySelector('#cfg-vip-url').value.trim();
      state.customConfig.mode = (state.customConfig.noAdsUrl || state.customConfig.googleAdClient) ? 'production' : 'sandbox';
      save();
      toast('✅ Saved! Mode: ' + state.customConfig.mode.toUpperCase());
      modal.classList.remove('open');
    };
  }

  // ==========================================================================
  // GAME REGISTRY, SOFT-LOCK UNLOCKING & ROUTING
  // ==========================================================================
  const games = [];
  let activeCat = 'all';
  let activeCleanup = null;
  let activeGame = null;

  function registerGame(def) {
    games.push(def);
  }

  function isGameUnlocked(g) {
    return !g.lockedByDefault || state.noAds || state.vip || !!state.unlocked[g.id];
  }

  function promptUnlockGame(g) {
    const cost = CFG.economy.unlockGameCost;
    const modal = document.getElementById('modal-generic');
    document.getElementById('modal-generic-title').textContent = '🔓 Unlock ' + g.title;
    const bodyEl = document.getElementById('modal-generic-body');

    bodyEl.innerHTML =
      '<div style="text-align:center;padding:12px 0;">' +
        '<div style="font-size:3rem;">' + g.icon + '</div>' +
        '<div style="font-weight:900;font-size:1.1rem;margin:6px 0;">' + g.title + '</div>' +
        '<div style="font-size:0.84rem;color:var(--text-muted);">' + g.desc + '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:9px;margin-top:10px;">' +
        '<button class="btn btn-primary" id="ulk-coins" style="padding:12px;">🪙 Unlock Permanently (' + cost + ' Coins)</button>' +
        '<button class="btn btn-reward" id="ulk-ad" style="padding:12px;">🎬 Watch 1 Short Video to Unlock FREE</button>' +
        '<button class="btn" id="ulk-noads" style="padding:11px;">🚫 Unlock ALL 14 Games + Remove Ads ($5.99)</button>' +
      '</div>';

    modal.classList.add('open');

    bodyEl.querySelector('#ulk-coins').onclick = function () {
      if (!spendCoins(cost)) {
        modal.classList.remove('open');
        toast('Need ' + cost + ' 🪙! Watch a video or grab a Coin Pack.');
        openStoreModal();
        return;
      }
      state.unlocked[g.id] = true;
      save();
      modal.classList.remove('open');
      sfx('win');
      renderLobbyGrid();
      launchGame(g.id);
    };

    bodyEl.querySelector('#ulk-ad').onclick = function () {
      modal.classList.remove('open');
      showRewardedAd('Unlock ' + g.title, function () {
        state.unlocked[g.id] = true;
        save();
        renderLobbyGrid();
        launchGame(g.id);
      });
    };

    bodyEl.querySelector('#ulk-noads').onclick = function () {
      modal.classList.remove('open');
      openStoreModal();
    };
  }

  function renderCategories() {
    const el = document.getElementById('cat-bar');
    if (!el) return;
    const cats = [
      { id: 'all', label: '🔥 All Games (' + games.length + ')' },
      { id: 'brain', label: '🧠 Brain & Logic' },
      { id: 'word', label: '🔤 Words & Cards' },
      { id: '2p', label: '👥 2-Player Board' },
      { id: 'arcade', label: '🕹️ Retro Arcade' }
    ];
    el.innerHTML = '';
    cats.forEach(function (c) {
      const b = document.createElement('button');
      b.className = 'cat-chip' + (activeCat === c.id ? ' active' : '');
      b.textContent = c.label;
      b.onclick = function () {
        sfx('tap');
        activeCat = c.id;
        renderCategories();
        renderLobbyGrid();
      };
      el.appendChild(b);
    });
  }

  function renderLobbyGrid() {
    const grid = document.getElementById('toybox-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const list = games.filter(function (g) {
      return activeCat === 'all' || (g.cats && g.cats.indexOf(activeCat) !== -1);
    });

    list.forEach(function (g) {
      const unlocked = isGameUnlocked(g);
      const best = getBest(g.id, null);
      const card = document.createElement('div');
      card.className = 'toy-card';
      card.setAttribute('data-game-card', g.id);

      card.innerHTML =
        '<div>' +
          '<div class="toy-banner" style="background:' + g.gradient + ';">' +
            '<span class="toy-emoji">' + g.icon + '</span>' +
            '<span class="toy-tag">' + g.badge + '</span>' +
            (!unlocked ? '<span class="toy-lock-pill">🔒 150🪙 / AD</span>' : '') +
          '</div>' +
          '<div class="toy-title" style="margin-top:10px;">' + g.title + '</div>' +
          '<div class="toy-desc">' + g.desc + '</div>' +
        '</div>' +
        '<div class="toy-meta">' +
          '<span>' + (best !== null ? ('🏆 Best: ' + (g.formatBest ? g.formatBest(best) : best)) : g.meta) + '</span>' +
          '<span class="toy-play">' + (unlocked ? 'PLAY ▶' : 'UNLOCK 🔓') + '</span>' +
        '</div>';

      card.onclick = function () {
        sfx('tap');
        if (!unlocked) {
          promptUnlockGame(g);
          return;
        }
        launchGame(g.id);
      };
      grid.appendChild(card);
    });
  }

  function launchGame(id) {
    const g = games.find(function (x) { return x.id === id; });
    if (!g) return;
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch (e) {}
    }
    activeCleanup = null;
    activeGame = g;
    recordGameStart(g.id);

    document.getElementById('lobby-wrap').classList.add('hidden');
    const st = document.getElementById('stage-wrap');
    st.classList.add('open');
    document.getElementById('stage-name').innerHTML = '<span>' + g.icon + '</span><span>' + g.title + '</span>';

    const area = document.getElementById('stage-canvas-area');
    area.innerHTML = '';
    const clean = g.mount(area, window.PockitOS);
    if (typeof clean === 'function') activeCleanup = clean;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function exitToLobby() {
    if (typeof activeCleanup === 'function') {
      try { activeCleanup(); } catch (e) {}
    }
    activeCleanup = null;
    activeGame = null;
    state.roundsSinceAd++;
    save();

    maybeShowInterstitial('exit_to_lobby', function () {
      document.getElementById('stage-wrap').classList.remove('open');
      document.getElementById('lobby-wrap').classList.remove('hidden');
      refreshHeader();
      renderLobbyGrid();
    });
  }

  function refreshHeader() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const coinEl = document.getElementById('hdr-coins');
    if (coinEl) coinEl.textContent = '🪙 ' + state.coins;

    const noAdsBtn = document.getElementById('hdr-noads');
    const vipBadge = document.getElementById('hdr-vip-badge');
    if (noAdsBtn) {
      if (state.vip) {
        noAdsBtn.textContent = '👑 VIP Active';
        noAdsBtn.className = 'pill-btn';
      } else if (state.noAds) {
        noAdsBtn.textContent = '✨ Upgrade VIP';
        noAdsBtn.className = 'pill-btn';
      } else {
        noAdsBtn.textContent = '🚫 No Ads';
        noAdsBtn.className = 'pill-btn pill-noads';
      }
    }
    if (vipBadge) {
      vipBadge.style.display = (state.noAds || state.vip) ? 'inline-block' : 'none';
      vipBadge.textContent = state.vip ? '👑 VIP' : 'AD-FREE';
    }

    const wifiEl = document.getElementById('hdr-wifi');
    if (wifiEl) {
      wifiEl.textContent = isOfflineNow() ? '✈️ Airplane Offline' : '✓ Offline Ready';
    }

    const sndEl = document.getElementById('hdr-sound');
    if (sndEl) sndEl.textContent = state.sound ? '🔊' : '🔇';

    const thmEl = document.getElementById('hdr-theme');
    if (thmEl) thmEl.textContent = state.theme === 'dark' ? '☀️' : '🌙';

    // Live-Ops Strip updates
    const stkSub = document.getElementById('ops-streak-sub');
    const stkCta = document.getElementById('ops-streak-cta');
    if (stkSub) stkSub.textContent = 'Day ' + state.streak.day + ' Streak';
    if (stkCta) {
      stkCta.textContent = state.streak.claimedToday ? 'Claimed ✓' : 'Claim Gift!';
      stkCta.classList.toggle('claimable', !state.streak.claimedToday);
    }

    const qClaimable = countClaimableQuests();
    const qSub = document.getElementById('ops-quest-sub');
    const qCta = document.getElementById('ops-quest-cta');
    if (qSub) qSub.textContent = state.quests.playedIds.length + '/3 Games Played';
    if (qCta) {
      qCta.textContent = qClaimable > 0 ? ('Claim (' + qClaimable + ')!') : 'View 3';
      qCta.classList.toggle('claimable', qClaimable > 0);
    }

    const rk = getRankInfo();
    const rTitle = document.getElementById('ops-rank-title');
    const rSub = document.getElementById('ops-rank-sub');
    const rIcon = document.getElementById('ops-rank-icon');
    const rCta = document.getElementById('ops-rank-cta');
    if (rIcon) rIcon.textContent = rk.icon;
    if (rTitle) rTitle.textContent = rk.title;
    if (rSub) rSub.textContent = rk.next;
    if (rCta) rCta.textContent = state.totalWins + ' Wins';
  }

  function checkUrlCheckoutReturn() {
    try {
      const params = new URLSearchParams(window.location.search);
      const sku = params.get('unlocked');
      if (sku && CFG.monetization.iap.products[sku]) {
        fulfillProduct(sku);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch (e) {}
  }

  function boot() {
    document.getElementById('hdr-coins').onclick = openStoreModal;
    document.getElementById('hdr-noads').onclick = openStoreModal;
    document.getElementById('hdr-owner').onclick = openOwnerModal;
    document.getElementById('hdr-sound').onclick = function () {
      state.sound = !state.sound;
      save();
      if (state.sound) sfx('tap');
      refreshHeader();
    };
    document.getElementById('hdr-theme').onclick = function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      save();
      sfx('tap');
      refreshHeader();
    };

    document.getElementById('ops-streak-card').onclick = function () { sfx('tap'); openStreakModal(); };
    document.getElementById('ops-quest-card').onclick = function () { sfx('tap'); openQuestsModal(); };
    document.getElementById('ops-rank-card').onclick = function () { sfx('tap'); openStoreModal(); };

    document.getElementById('btn-exit-stage').onclick = function () { sfx('tap'); exitToLobby(); };
    document.getElementById('btn-stage-shop').onclick = function () { sfx('tap'); openStoreModal(); };
    document.getElementById('banner-remove-btn').onclick = function () { sfx('tap'); openStoreModal(); };
    document.getElementById('modal-generic-close').onclick = function () {
      document.getElementById('modal-generic').classList.remove('open');
    };

    checkUrlCheckoutReturn();
    refreshHeader();
    renderCategories();
    renderLobbyGrid();
    updateBannerVisibility();
    setInterval(rotateBannerCreative, 18000);
  }

  window.PockitOS = {
    cfg: CFG,
    state: state,
    save: save,
    sfx: sfx,
    toast: toast,
    addCoins: addCoins,
    spendCoins: spendCoins,
    promptBoost: promptBoost,
    showRewardedAd: showRewardedAd,
    maybeShowInterstitial: maybeShowInterstitial,
    openStoreModal: openStoreModal,
    openOwnerModal: openOwnerModal,
    registerGame: registerGame,
    recordWin: recordWin,
    recordScore: recordScore,
    getBest: getBest,
    setBest: setBest,
    boot: boot
  };
})();
