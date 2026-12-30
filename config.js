// ============================================================================
// POCKIT: OFFLINE NO WIFI GAMES — OWNER MONETIZATION & LIVE-OPS CONFIG
// Non-technical setup: Simply paste your real IDs/URLs below when going live!
// When Mode is "sandbox", realistic interactive simulated Ads & Checkout run
// automatically so you can test the entire revenue funnel immediately.
// ============================================================================
window.POCKIT_CONFIG = {
  brand: {
    name: 'Pockit',
    asoTitle: 'Pockit: Offline No Wifi Games',
    tagline: 'No Wi-Fi? No Problem. 14 Classic & Brain Games in Your Pocket.',
    supportEmail: 'support@pockitgames.com'
  },

  monetization: {
    // 'sandbox' = Visual interactive simulated ads & 1-click test checkout
    // 'production' = Calls Google H5 Games Ads / Capacitor AdMob & live Stripe/LemonSqueezy URLs
    mode: 'sandbox',

    ads: {
      enabled: true,
      // Google AdSense / H5 Games Ad Placement API Publisher ID (ca-pub-XXXXXXXXXXXXXXXX)
      googleAdClient: '',
      // Native AdMob Unit IDs (used automatically if wrapped in Capacitor for iOS/Android)
      admobBannerId: 'ca-app-pub-3940256099942544/6300978111',
      admobInterstitialId: 'ca-app-pub-3940256099942544/1033173712',
      admobRewardedId: 'ca-app-pub-3940256099942544/5224354917',

      // JindoBlu-style retention-safe frequency capping:
      interstitialEveryNRounds: 2,     // Show interstitial every 2 completed rounds/exits
      interstitialCooldownSec: 75,     // Minimum 75s between interstitials so players don't churn
      rewardedDurationSec: 5           // Sandbox rewarded video countdown seconds
    },

    iap: {
      // Paste Stripe Payment Links or Lemon Squeezy Checkout URLs for Web/PWA monetization.
      // Redirect success URL format: https://yourdomain.com/?unlocked=no_ads (or vip_pass / coins_1000)
      products: {
        no_ads: {
          id: 'pockit_remove_ads',
          title: 'Remove Ads Forever',
          badge: 'MOST POPULAR',
          priceText: '$5.99',
          priceNum: 5.99,
          desc: 'Zero banner & pop-up ads forever + Unlock all 14 games + 500 Bonus Coins',
          checkoutUrl: ''
        },
        vip_pass: {
          id: 'pockit_vip_pass',
          title: 'VIP All-Access Pass',
          badge: 'BEST VALUE',
          priceText: '$9.99',
          priceNum: 9.99,
          desc: 'Remove Ads Forever + All Games Unlocked + Unlimited Free Hints, Extra Tubes & Revives!',
          checkoutUrl: ''
        },
        coins_1000: {
          id: 'pockit_coins_1000',
          title: 'Pocket Coin Pouch',
          badge: '+1,000 COINS',
          priceText: '$1.99',
          priceNum: 1.99,
          desc: '1,000 Coins for Hints, Extra Water Tubes, Hammers & Revives',
          checkoutUrl: ''
        },
        coins_3500: {
          id: 'pockit_coins_3500',
          title: 'Mega Coin Vault',
          badge: '+3,500 COINS',
          priceText: '$4.99',
          priceNum: 4.99,
          desc: '3,500 Coins (40% Bonus!) for heavy puzzle solvers',
          checkoutUrl: ''
        }
      },
      // Offline Gumroad / LemonSqueezy universal unlock promo codes
      licenseCodes: {
        'POCKIT-NOADS': 'no_ads',
        'POCKIT-VIP99': 'vip_pass'
      }
    }
  },

  economy: {
    startingCoins: 200,
    hintCost: 40,
    reviveCost: 60,
    unlockGameCost: 150,
    rewardedCoinGrant: 75,
    dailyStreakRewards: [50, 75, 100, 125, 150, 200, 350]
  }
};
