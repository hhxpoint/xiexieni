# 蟹蟹你 · 借殼逃生番外

寄居蟹上岸了。把《借殼逃生》的海岸線再往前延伸五站——從碎浪裡衝上沙灘，跑過天空的鏡子、金色的芒草浪、燈籠與夕陽的漁港，最後踩進會發光的藍眼淚夜海。

這是原作的海岸番外篇：**螃蟹、操作、物理、海底 10 區、原作 50 關、第 10 章章魚王、無盡模式池與原作鎖關規則全部原封不動**，只新增第 11 章「蟹蟹你 · 海岸」的 5 個海岸關卡與對應海岸生態。遊戲名「蟹蟹你」取「謝謝你」的諧音，也是對原作作者的謝意。

## 立即遊玩

- 線上版（完整個人網站介紹頁與遊戲）：<https://hhxpoint.github.io/games/xiexieni/>
- 直接遊玩：<https://hhxpoint.github.io/play/xiexieni/>（可用 `?stage=11-5` 等參數直達任一站，如 `11-2` 鏡沙、`11-5` 藍眼淚海）
- 本機執行：純靜態網頁、零打包、零外部依賴（Three.js r160 已收在 `lib/`）。直接用靜態伺服器開啟根目錄即可，例如：
  ```bash
  npx serve .
  # 或 python -m http.server 8080
  ```

## 新增的五站海岸（第 11 章）

五站都可以從首頁下方的五站膠囊（破浪／鏡沙／椰影／夕港／藍淚）直接進入，不必先打通原作 50 關；在關卡地圖最下方的第 11 章也可以選關。過關星星會正常存進 localStorage（`jieke.v1`），但不會改動原作 `open` 進度或提前解鎖原作關卡。

| 關卡 | 名稱 | 生態區 | 場景與美學 | 第三顆星條件（調校後） |
|---|---|---|---|---|
| 11-1 | 破浪上岸 | `surf` 破浪淺灘 | 高飽和晴空藍與青綠碎浪，沙灘起跑段衝破海浪上岸，海玻璃與衝浪板 | 無傷過關（`whole`） |
| 11-2 | 潮間鏡沙 | `tide` 潮間鏡沙 | 整片潮間沙地反射天空（`uMirror` 鏡面濕沙 + 水窪），海玻璃折射 | 連擊 ×5 |
| 11-3 | 椰影金沙 | `dune` 椰影金沙 | 金色沙丘、成浪搖曳的芒草與花簇、椰影與彩旗門 | 擦身而過 4 次 |
| 11-4 | 夕照漁港 | `pier` 夕照漁港 | 日落橘紫漸層、漁網浮球與木樁、燈串與遠處煙火，走 `dusk` 光影曲線 | 發動狂潮 2 次 |
| 11-5 | 藍眼淚海 | `glow` 藍眼淚海 | 深夜藍月海、青色發光浪線、螢光晶珊瑚、隨步伐擴散的发光足跡與漣漪（`uBio` 夜光 Uniform） | 連擊 ×6 |

五站的長度、初末速度與坡度曲線（`v0/v1`、`h0/h1`）循序推進，並配了五套各自調性的即時合成配樂 Kit（延續原作 `audio.js` 的即時合成器，無任何音檔）。

## 操作與原作一致

- `←` / `→` 或 `A` / `D`：左右換道；`↑` / `W` / 空白鍵：跳躍；`↓` / `S`：滾動；`Z` / `C` 或左右急轉：轉彎（同原作）。
- 手機：滑動換道、跳躍、滾動。
- `Esc` 暫停／繼續，`M` 靜音。
- 支援原作全部系統：殼鋪、夥伴、帽子、任務、成就、每日挑戰（每日挑戰若抽到海岸新區也可正常遊玩）、無盡模式（維持原作 10 區池，不塞入新區以保原作手感）。

## 怎麼做的（不改原作核心的擴充方式）

- **僅 3 行原作程式改動**：在 `js/audio.js` 的 `KIT`、`js/track.js` 的 `LOOK`、`js/world.js` 的 `DECOR` 後各加一行唯讀匯出（`G.AUDIO_KIT`、`G.LOOK`、`G.WORLD_DECOR`）。另外改動 `index.html` 標題／首頁文案與載入兩個新腳本和一個新 CSS。
- **新邏輯全部收在兩個外掛檔**：
  - `js/xiexie.js`：5 個新 `ZONES`（索引 10–14）、5 個 `LOOK`／`DECOR`、5 套音樂 Kit、5 個關卡資料、純 `Build` 幾何路邊模型（海玻璃、鏡池、芒草、花簇、發光石、晶珊瑚、生態拱門等）、`G.LAND` 包裝（路面 `driftRoad`、撒佈器 `scatter` 擴充、`uMirror`/`uBio`/`uDusk`  uniform 控制、腳印與粒子）、地圖第 11 章與結算文案包裝。
  - `js/xiexie-main.js`：在 `main.js` 建立 `G.game` 後接管首頁五站膠囊、`game.play` 對 `xx` 關卡的放行（原作 50 關仍走原鎖關檢查）、11-5 終點「回標題」、首頁海岸展示背景（`stageTitleBackdrop`）與 `XX.manual()` 測試步進開關。
- **借用原作岸景管線而非重寫**：五個新區都設 `land: true` 與 `profile: 'beach' | 'dusk'`。呼叫原作 `L_.build` / `L_.scatter` 時暫時把 `z.id` 借給它們認得的 `'beach'` 或 `'dusk'`，`finally` 還原進入前的 `savedId`（支援 `origBuild` 內部巢狀呼叫 `L_.scatter`），所以原作 `beach.js` 的潮汐、地形坡面、夕照光影可以原樣複用，不會污染 `G.ZONES` 的 id 表。
- **零 AI 點陣圖**：所有新增模型與貼圖均由程式幾何（`G.paint.Build`）、Canvas 程序貼圖與著色器產生，與原作美學一致。
- 更完整的設計與著色器筆記見 [docs/design.md](docs/design.md)。

## 測試

```bash
cd tools && npm install && cd ..
node tests/e2e.mjs
```

- 可用環境變數 `CHROME_PATH` 指定 Chrome／Edge 執行檔（預設自動尋找常見安裝路徑）。
- E2E 涵蓋 7 組、全過程 0 `pageerror` / `console.error`：
  1. 首頁標題、五站直達、鍵盤換道／跳／滾／暫停／靜音、原作 1-2 鎖關未被破壞。
  2. 地圖第 11 章、11-1 完整自動駕駛過關 → 11-2 銜接 → reload 持久化 → 重玩，且原作 `open` 維持 0。
  3. 11-5 完整過關出現「蟹蟹你！」，主按鈕為回標題圖示並回到 `蟹蟹你` 首頁（不進無盡）。
  4. 原作回歸：1-1 海底（無海岸 uniform 殘留）、9-1 原作金沙灘、10-5 章魚王、無盡模式 10 區池、每日挑戰（含抽到 `zone >= 10` 海岸區的日期），並驗證 15 個 `G.ZONES` id 完全未被污染。
  5. `lite: true` 輕量模式（無後製管線）渲染 11-5。
  6. 手機直向 `390×844` 首頁無水平溢出。
  7. 手機橫向 `844×390` 首頁排版。
- 截圖輸出在 `tests/out/`（已 gitignore）。
- 五關星等目標以原作自動駕駛 `BOT.tick` 在純 `G.Run` 模擬中調校：五關皆 `won: true` 且三星 `judge` 全為 `true`（目標參數見 `js/xiexie.js` 的 `STAGE_DEF`）。
- 若增改了含中文字的 `js/*.js` 或 `index.html`，請重跑 `python tools/fonts.py .` 更新字型子集（`fonts/` 為 Chiron GoRound TC OFL 字型子集）。

## 來源、致謝與授權說明

- 原作：《借殼逃生》—— 作者 [fuzeliang1](https://github.com/fuzeliang1/-)（`https://github.com/fuzeliang1/-`）。
- 開發基礎：我的 fork [hhxpoint/-](https://github.com/hhxpoint/-)，番外獨立為本倉庫 [hhxpoint/xiexieni](https://github.com/hhxpoint/xiexieni)。
- 字型：Chiron GoRound TC（SIL Open Font License 1.1，全文見 `fonts/OFL.txt`）。
- **重要授權聲明**：上游《借殼逃生》倉庫未附帶開源 LICENSE 檔。本番外作為對原作的延伸與致謝而公開分享，並明確標註原作者；本倉庫不宣稱擁有上游程式碼的著作權，也不將上游程式碼以 MIT 等授權重新授權。如需轉用原作部分，請先洽詢原作者 `fuzeliang1`。詳見 [docs/attribution.md](docs/attribution.md)。
