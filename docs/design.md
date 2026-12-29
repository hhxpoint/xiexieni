# 蟹蟹你 · 設計與實作筆記

## 1. 設計目標與邊界

使用者原話核心：「基於這個小螃蟹，就是他能上海灘，延申這一個場景，其他都不要動……命名蟹蟹你」。

因此把邊界定成硬約束：
1. 原作 50 關（`1-1`..`10-5`，`idx` 0..49）的關卡定義、`track.js` 路線生成、`config.js` 的 `ENDLESS` 池、`meta.js` 的章節 `CH` 對照，全部不動。
2. 原作章節區索引在 `meta.js` 本來就不是連續順序（`0,1,4,2,5,3,6,7,8,9`），所以新區**一律 append 在 `G.ZONES` 尾端**（索引 10–14），絕不插入中段。關卡的 `zone` 欄位一律用 `zi(id)` 以字串 id 反查索引，避免寫死索引後對錯區。
3. 原作鎖關（`main.js` `play(stage)` 要求 `stage.idx <= nextStage().idx`）對原作關卡維持不變；只有 `stage.xx` 的 5 個新關卡在 `game.play` 包裝中繞過 idx 鎖，讓玩家一下載／打開就能體驗五站海岸。
4. 新關卡過關後呼叫原作 `settle` / `ui.win` 流程存星星，但 `show()` 寫入的 `open` 仍由 `nextStage()`（原作第一關未過者）決定，所以過 11-1 不會解鎖 1-2 或改變原作進度。

## 2. 海岸生態區的視覺語言

沿用原作「大色塊晴空 + 奶油色瓷磚路面 + 珊瑚橘螃蟹 + 高飽和青綠海水」的高明度玩具感，五站各自有一個主視覺母題，形成一條「從正午衝上岸 → 走到深夜藍眼淚」的一日海岸旅程：

- **`surf` 破浪淺灘（11-1）**：藍天 `#0a7be8` → `#b5ebff`，海 `mid` `#0ec4cc`、`top` `#8ff8e4`。起跑段在碎浪水花裡（`uBio=0`、`mirror=0.28` 微濕沙反光），兩側放衝浪板 `surf`、救生圈 `ring`、海玻璃 `seaglass` 與海鷗。
- **`tide` 潮間鏡沙（11-2）**：粉橘粉藍的天空 `#1c76e8` → `#ffd8be`。招牌是 `uMirror = 1` 的鏡面濕沙與潮池 `mirrorpool`：路面／濕沙反射天空與周圍色，讓整片沙地像天空的鏡子。
- **`dune` 椰影金沙（11-3）**：金黃陽光 `#ffd98e`，沙色 `#f3c879`。大量程序化芒草葉片 `pampas`（`PlaneGeometry` 逐頂點彎曲成弧線）隨 GPU 風場搖曳成「金色的浪」，搭配花簇 `blossom` 與椰樹彩旗。
- **`pier` 夕照漁港（11-4）**：`profile: 'dusk'` 借用原作夕照曲線（`uDusk` 維持 `uDuskT = 1`，並在 `L_.update` 中先設定好 `preD` 再呼叫 `origUpdate`，避免被原作 lerp 拉回 0），紫紅天空 `#38267e` → 橘 `#ff9450`、星星 `0.38`，兩側木樁 `pile`、漁網 `net`、燈串與煙火。
- **`glow` 藍眼淚海（11-5）**：全暗夜空 `#020818` → `#0c2f5c`、月光冷藍 `sun` `#a8dcff`（`sunI` 降到 1.05）、星 `1`、環境發光 `glow: 2.0`。`uBio` 驅動青色生物發光：
  - 海浪泡沫線發青色光；
  - 地面外圈光環（`biostone` 周圍的擴散圓環）與晶珊瑚 `biocoral` 發光；
  - **螃蟹腳步足跡**：在 `L_.scatter` 建立 `w.__xxFeet` 足跡池與 `L_.xxMotes` 光點（`THREE.Points`），在 `Wp.update` 隨螃蟹落腳位置生成發光足跡與微粒，踩出「每一步都是藍色星星」的效果；
  - 11-5 的 `mirror` 設為 `0.45`，讓深色濕沙同時映出青色反光，不會黑成一片。

## 3. 渲染與後製管線接法

- 完全沿用原作 Three.js r160 + `G.LAND` Uber `onBeforeCompile` 著色器 + HDR HalfFloat 後製（bloom）+ PMREM 環境貼圖。沒有另開渲染器或後製 pass。
- `L_.init` 包裝：呼叫 `origInit` 後用 `extendShaders` 注入 `uMirror`（`G.XX.uMirror`）與 `uBio`（`G.XX.uBio`）uniform 分支；用 `driftRoad` 幫 `surf`、`tide`、`dune`、`glow` 註冊 `L_.road.<id>` 路面材質，`pier` 直接共用 `L_.road.dusk`。`SegView.ground()`（`world.js:363`）會依 `this.zone`（字串 id）自動挑到對應路面材質。
- `L_.warm` 包裝：預先編譯五區路面與自訂模型材質，避免跑到半路才編譯著色器造成卡頓（原作 `CLAUDE.md` 明列的規矩）。
- 離開新區回到原作海底關卡時，`uBio` 與 `uMirror` 在 `L_.update` 中平滑衰減回 0；E2E 明確驗證 1-1 海底兩者 `< 0.01` 無殘留。
- `G.LOOK`（`track.js`）提供各新區的障礙圖案外觀映射，`G.WORLD_DECOR`（`world.js` `DECOR`）提供路邊佈景權重表（`side` / `over` 拱門 / 密度 `n`）。

## 4. `z.id` 暫時借名與巢狀呼叫安全性

原作 `beach.js` 的幾個關鍵分支是看字串 id 的：
- `beach.js:192` 首段岸線起點：`G.ZONES[seg.zone].id === 'beach' ? 31 : 4`（`'beach'` 讓第一段有 31m 的水上岸線，才有「破浪上岸」的感覺）。
- `beach.js:483` 與 `558`：`dusk = G.ZONES[seg.zone].id === 'dusk'`（決定夕照區道具與配色組）。

因此 `L_.build` / `L_.scatter` 包裝在呼叫 `origBuild` / `origScatter` 期間，將 `z.id` 設成 `z.profile || savedId`。這裡有一個容易踩的坑：`beach.js` 的 `L_.build` 內部會在 `beach.js:264` **巢狀呼叫 `L_.scatter`**。如果外層 `finally` 寫 `z.id = id`（`view.zone`）而內層 `finally` 也寫 `z.id = id`，內層結束時就會提前把 `z.id` 還原掉，讓 `origBuild` 後半段拿到未替換的 id。正確做法是每一層都記錄**自己進入時的 `savedId`** 並在 `finally` 還原 `savedId`（內層進入時拿到的 `savedId` 本來就是外層換好的 `'beach'`，所以還原後仍是 `'beach'`，外層結束才真正還原成 `'dune'`）。而自訂海岸物件的 `if (id === 'surf')` 分支用的是區域本身的字串 `view.zone`，不受 `z.id` 借名影響。E2E 最後會比對整張 15 區 `G.ZONES.map(z => z.id)` 清單確保零污染。

## 5. 關卡長度與三星目標調校

- 五關 `len` 680 → 960m，`v0` 13.5 → 15.5 m/s，`h0..h1`（高低差／坡度相關參數）0.03–0.12 → 0.22–0.32。固定種子 `94011`..`94053` 保證每條海岸路線可重現。
- 星星三條件必須是「自動駕駛可達且對一般玩家也有挑戰但不刁鑽」。第一輪試過 `near: 12` / `near: 8`（擦身而過次數），結果 `BOT` 跑完全程只拿到 2–5 次，三星直接失敗。用純 `G.Run`（不開 GPU）跑 3 輪統計實際 `pearls / near / mult / fever` 後，把五關目標定為：
  - 11-1：珍珠 70、無傷過關（bot 珍珠 200）
  - 11-2：珍珠 110、連擊 ×5（bot 珍珠 270）
  - 11-3：珍珠 90、擦身 4 次（bot `near` 4）
  - 11-4：珍珠 120、狂潮 2 次（bot 珍珠 568、狂潮 2）
  - 11-5：珍珠 100、連擊 ×6（bot `mult` 8，避開原本 11-5 第二、第三條件重複設成珍珠的錯誤）
- 11-5 是最後一關（`idx = 54 = G.STAGES.length - 1`），原作 `ui.win` 會自動觸發「全部通關」的星星總和動畫與彩帶；番外包裝只把標題換成「蟹蟹你！」、`b-next` 改成回標題（SVG 圖示取自 `#b-home1` 的 `ICON.home`，因為 `#b-home2` 原本是空的），不覆寫 `w-stage`，保留原作結算節奏。

## 6. 已知的環境／測試陷阱（後人接手必看）

1. **Puppeteer 改 `isMobile` 會觸發頁面 reload**：`p.setViewport` 若在 `goto` 之後改變 `isMobile`/`hasTouch`，頁面會重新載入，造成 `G.game` 被重建、`bot.js` 消失。測試務必「每個裝置開新 page（或新 context），`setViewport` 後再 `goto`」。
2. **多 tab 共用 localStorage**：同 origin 不同 page 共用 localStorage。測試若只 `if (!localStorage.getItem('jieke.v1'))` 種子存檔，前一組測試過關存下的星星會讓後一組的 `recommended()`、`nextStage()` 改變（例如 `9-1` 因 `main.js:134` 鎖關而拒絕進入，停留在 11-3）。本專案 E2E 用每組獨立 `browser.createBrowserContext()` 解決，reload 持久化測試在同一 context 內進行所以不受影響。
3. **WebGL context loss 會 reload 整頁**：`main.js` 監聽 `webglcontextrestored` 後直接 `location.reload()`。長時間同步狂燒 GPU 的快轉測試若觸發顯卡驅動重置，會悄悄換掉整個 `G.game`。因此大量模擬用純 `G.Run`；畫面測試用 60–180 tick 小塊步進並 `await sleep()` 讓出主執行緒。
4. **字型子集**：`python tools/fonts.py .` 只掃 `js/*.js` 與 `index.html`（去掉註解），新加繁體中文文案後要記得重跑，否則缺字會退回系統字型造成粗細不一。
