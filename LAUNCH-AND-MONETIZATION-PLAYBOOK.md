# 🚀 Pockit: Offline No Wifi Games — 欧美商业化运营与真收款配置手册

这套系统完全对标意大利团队 **JindoBlu** 旗下千万日活爆款 **《Offline Games - No Wifi Games》** 的产品与混变（Hybrid Monetization）打法设计。

---

## 一、欧美品牌命名与 App Store / Google Play ASO 方案（直接可抄）

苹果 App Store 标题严格限制 **30 字符以内**，最吃自然搜索流量的黄金公式是 **`短品牌词: 核心高搜索量关键词`**：

- **App 主标题（29 字符，精准卡位）**：`Pockit: Offline No Wifi Games`
  - *为什么叫 Pockit*：谐音 `Pocket + Kit`（口袋里的百宝箱），欧美母语者一眼能懂、发音清脆好记，且同时吃满 `Offline` + `No Wifi` + `Games` 三个最大自然流量词。
- **iOS 副标题（28 字符）**：`Brain Puzzles & Retro Arcade`
- **iOS 100 字符隐藏关键词池（逗号分隔不加空格）**：
  `internet,free,mini,bundle,water,sort,word,solitaire,checkers,connect,travel,airplane,bored,logic,2p`
- **Google Play 简短描述（78 字符）**：
  `14 fun no-wifi mini games, brain puzzles, word games & 2P classics in one app!`

---

## 二、复刻 JindoBlu 的 4 大商业运营机制（已全部写进代码）

1. **玩具盒聚合留存（Toybox Aggregation）**
   - 换成欧美人最上瘾的 **14 款国民级玩法**：`Water Sort`（倒水）、`Word Guess`（5字母猜词）、`Four in a Row`（美式四子棋 Connect 4）、`Checkers`（西洋跳棋）、`Quick Solitaire`（纸牌消除）、`2248 Link`、`Dots & Boxes`（点格棋）、`Word Rescue`（气球猜词）、`Simon Pulse`（80年代记忆灯盘）等。
   - **每日任务（Daily Quests）** 引导玩家每天至少打开 3 款不同游戏，拉升次留与 7 日留存。
2. **7 日签到 + 看激励视频翻倍（2× Daily Streak）**
   - 顶部首屏卡片每天吸引点击，提供「普通领取」与「看短视频领双倍金币」两个按钮，纯自愿高转化。
3. **软锁解锁漏斗（Soft-Lock Content Progression）**
   - 10 款游戏免费直玩，4 款高人气游戏（`2248 Link`、`Checkers`、`Quick Solitaire`、`Word Rescue`）带软锁：玩家可**攒 150 金币免费开**、**看 1 条激励广告秒开**，或直接**买 `$5.99` 去广告永久全解锁**。
4. **高转化三层广告 + 防“开飞行模式白嫖”设计**
   - **底部常驻 Banner**：带一键 `Remove Ads ✕` 按钮，直接把嫌烦的用户推进付费框；
   - **克制频控插屏（Interstitial）**：绝不在玩到一半弹广告！仅在返回大厅或切换关卡、且满足 **每 2 局 + 75 秒冷却** 时触发，保护留存；
   - **痛点救急激励视频（Rewarded Boosts）**：倒水卡关 `+1 空管`、扫雷踩雷 `🛡️ 拆弹复活`、纸牌死局 `🃏 万能小丑牌`、打砖块掉球 `❤️ 双球复活`、猜词 `💡 揭秘字母`；
   - **✈️ 断网防逃单（Offline Promo Fallback）**：当用户断网/开飞行模式躲避广告时，自然过场会展示离线预缓存的 **VIP 全解锁内推卡**，激励道具则自动引导消耗金币或购买 `$9.99 VIP Pass`（无限免费道具）。

---

## 三、怎么切换成真收钱？（两种上线路径）

你随时可以点击游戏右上角的 **`🛠️`（站长后台按钮）** 查看广告曝光、激励完播、预估收益，或一键模拟断网与广告弹窗。

### 路径 1：Web / PWA 独立站变现（最快，无需苹果审核）
1. 把 `dist/` 文件夹免费部署到 **Cloudflare Pages**，绑一个自己的域名（如 `pockitgames.app`）；
2. 在 **Lemon Squeezy** 或 **Stripe** 创建两个付款链接（Payment Links）：
   - `$5.99 Remove Ads Forever` → 支付成功跳转填：`https://你的域名/?unlocked=no_ads`
   - `$9.99 VIP All-Access Pass` → 支付成功跳转填：`https://你的域名/?unlocked=vip_pass`
3. 申请 **Google AdSense（H5 Games Ads）**，拿到 `ca-pub-XXXX` ID；
4. 打开 `src/config.js`（或直接在右上角 `🛠️` 后台粘贴保存），把 `mode` 设为 `'production'` 即可自动发真广告、收真美金！

### 路径 2：打包上架 Apple App Store / Google Play（吃应用商店 ASO 搜索红利）
这套 `dist/` 纯前端工程天生兼容 **Capacitor** 跨平台封装：
1. 注册 Apple Developer（`$99/年`）或 Google Play Console（`$25 一次性`）；
2. 用 Capacitor 将 `dist/` 一键包成原生 iOS / Android 工程；
3. 接入官方插件 `@capacitor-community/admob`（填你在 AdMob 后台建的 3 个广告位 ID，配置表里已预留好字段）和 **RevenueCat**（对应 `pockit_remove_ads` `$5.99` 与 `pockit_vip_pass` `$9.99` 两个内购商品 ID）即可正式提审全球发行！
