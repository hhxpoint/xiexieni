# 蟹蟹你 · 借壳逃生番外

寄居蟹上岸了。把《借壳逃生》的海岸线再往前延伸五站——从碎浪里冲上沙滩，跑过天空的镜子、金色的芒草浪、灯笼与夕阳的渔港，最后踩进会发光的蓝眼泪夜海。

这是原作的海岸番外篇：**螃蟹、操作、物理、海底 10 区、原作 50 关、第 10 章章鱼王、无尽模式池与原作锁关规则全部原封不动**，只新增第 11 章「蟹蟹你 · 海岸」的 5 个海岸关卡与对应海岸生态。游戏名「蟹蟹你」取「谢谢你」的谐音，也是对原作作者的谢意。

## 立即游玩

- 线上版（完整个人网站介绍页与游戏）：<https://hhxpoint.github.io/games/xiexieni/>
- 直接游玩：<https://hhxpoint.github.io/play/xiexieni/>（可用 `?stage=11-5` 等参数直达任一站，如 `11-2` 镜沙、`11-5` 蓝眼泪海）
- 本机执行：纯静态网页、零打包、零外部依赖（Three.js r160 已收在 `lib/`）。直接用静态伺服器开启根目录即可，例如：
  ```bash
  npx serve .
  # 或 python -m http.server 8080
  ```

## 新增的五站海岸（第 11 章）

五站都可以从首页下方的五站胶囊（破浪／镜沙／椰影／夕港／蓝泪）直接进入，不必先打通原作 50 关；在关卡地图最下方的第 11 章也可以选关。过关星星会正常存进 localStorage（`jieke.v1`），但不会改动原作 `open` 进度或提前解锁原作关卡。

| 关卡 | 名称 | 生态区 | 场景与美学 | 第三颗星条件（调校后） |
|---|---|---|---|---|
| 11-1 | 破浪上岸 | `surf` 破浪浅滩 | 高饱和晴空蓝与青绿碎浪，沙滩起跑段冲破海浪上岸，海玻璃与冲浪板 | 无伤过关（`whole`） |
| 11-2 | 潮间镜沙 | `tide` 潮间镜沙 | 整片潮间沙地反射天空（`uMirror` 镜面湿沙 + 水洼），海玻璃折射 | 连击 ×5 |
| 11-3 | 椰影金沙 | `dune` 椰影金沙 | 金色沙丘、成浪摇曳的芒草与花簇、椰影与彩旗门 | 擦身而过 4 次 |
| 11-4 | 夕照渔港 | `pier` 夕照渔港 | 日落橘紫渐层、渔网浮球与木桩、灯串与远处烟火，走 `dusk` 光影曲线 | 发动狂潮 2 次 |
| 11-5 | 蓝眼泪海 | `glow` 蓝眼泪海 | 深夜蓝月海、青色发光浪线、萤光晶珊瑚、随步伐扩散的发光足迹与涟漪（`uBio` 夜光 Uniform） | 连击 ×6 |

五站的长度、初末速度与坡度曲线（`v0/v1`、`h0/h1`）循序推进，并配了五套各自调性的即时合成配乐 Kit（延续原作 `audio.js` 的即时合成器，无任何音档）。

## 操作与原作一致

- `←` / `→` 或 `A` / `D`：左右转向／换道；`↑` / `W` / 空白键：跳跃；`↓` / `S`：滚动。
- 手机：左右滑转向、上滑跳跃、下滑滚动（沿用原作滑动手势）。
- `Esc` 暂停／继续，`M` 静音。
- 支援原作全部系统：壳铺、伙伴、帽子、任务、成就、每日挑战（每日挑战若抽到海岸新区也可正常游玩）、无尽模式（维持原作 10 区池，不塞入新区以保原作手感）。

## 怎么做的（不改原作核心的扩充方式）

- **仅 3 行原作程式改动**：在 `js/audio.js` 的 `KIT`、`js/track.js` 的 `LOOK`、`js/world.js` 的 `DECOR` 后各加一行唯读汇出（`G.AUDIO_KIT`、`G.LOOK`、`G.WORLD_DECOR`）。另外改动 `index.html` 标题／首页文案与载入两个新脚本和一个新 CSS。
- **新逻辑全部收在两个外挂档**：
  - `js/xiexie.js`：5 个新 `ZONES`（索引 10–14）、5 个 `LOOK`／`DECOR`、5 套音乐 Kit、5 个关卡资料、纯 `Build` 几何路边模型（海玻璃、镜池、芒草、花簇、发光石、晶珊瑚、生态拱门等）、`G.LAND` 包装（路面 `driftRoad`、撒布器 `scatter` 扩充、`uMirror`/`uBio`/`uDusk`  uniform 控制、脚印与粒子）、地图第 11 章与结算文案包装。
  - `js/xiexie-main.js`：在 `main.js` 建立 `G.game` 后接管首页五站胶囊、`game.play` 对 `xx` 关卡的放行（原作 50 关仍走原锁关检查）、11-5 终点「回标题」、首页海岸展示背景（`stageTitleBackdrop`）与 `XX.manual()` 测试步进开关。
- **借用原作岸景管线而非重写**：五个新区都设 `land: true` 与 `profile: 'beach' | 'dusk'`。呼叫原作 `L_.build` / `L_.scatter` 时暂时把 `z.id` 借给它们认得的 `'beach'` 或 `'dusk'`，`finally` 还原进入前的 `savedId`（支援 `origBuild` 内部巢状呼叫 `L_.scatter`），所以原作 `beach.js` 的潮汐、地形坡面、夕照光影可以原样复用，不会污染 `G.ZONES` 的 id 表。
- **零 AI 点阵图**：所有新增模型与贴图均由程式几何（`G.paint.Build`）、Canvas 程序贴图与着色器产生，与原作美学一致。
- 更完整的设计与着色器笔记见 [docs/design.md](docs/design.md)。

## 测试

```bash
cd tools && npm install && cd ..
node tests/e2e.mjs
```

- 可用环境变数 `CHROME_PATH` 指定 Chrome／Edge 执行档（预设自动寻找常见安装路径）。
- E2E 涵盖 7 组、全过程 0 `pageerror` / `console.error`：
  1. 首页标题、五站直达、键盘换道／跳／滚／暂停／静音、原作 1-2 锁关未被破坏。
  2. 地图第 11 章、11-1 完整自动驾驶过关 → 11-2 衔接 → reload 持久化 → 重玩，且原作 `open` 维持 0。
  3. 11-5 完整过关出现「蟹蟹你！」，主按钮为回标题图示并回到 `蟹蟹你` 首页（不进无尽）。
  4. 原作回归：1-1 海底（无海岸 uniform 残留）、9-1 原作金沙滩、10-5 章鱼王、无尽模式 10 区池、每日挑战（含抽到 `zone >= 10` 海岸区的日期），并验证 15 个 `G.ZONES` id 完全未被污染。
  5. `lite: true` 轻量模式（无后制管线）渲染 11-5。
  6. 手机直向 `390×844` 首页无水平溢出。
  7. 手机横向 `844×390` 首页排版。
- 截图输出在 `tests/out/`（已 gitignore）。
- 五关星等目标以原作自动驾驶 `BOT.tick` 在纯 `G.Run` 模拟中调校：五关皆 `won: true` 且三星 `judge` 全为 `true`（目标参数见 `js/xiexie.js` 的 `STAGE_DEF`）。
- 若增改了含中文字的 `js/*.js` 或 `index.html`，请重跑 `python tools/fonts.py .` 更新字型子集（`fonts/` 为 Chiron GoRound TC OFL 字型子集）。

## 微信小程序竖版分包（同步进「answer」项目）

本仓库同时提供把《蟹蟹你》以原生 `<canvas type="webgl">` 竖版页移植进现有微信小程序（一路向晚所在项目，分包目录 `packageCrab/`）的桥接层与构建脚本：

- `mp/dom-shim.js`：在小程序逻辑层补齐 `window` / `document` / `navigator` / `location` / `localStorage`（走 `wx.getStorageSync`）/ 2D 离屏画布（`wx.createOffscreenCanvas`）/ WebAudio（`wx.createWebAudioContext`）等最小 DOM 契约；真机 `location` 不可覆写时安全跳过。渲染必须走 WebGL2（自定义着色器使用 `textureSize`、`transpose`）。
- `mp/mp-ui.js`：实现 `G.UI` 契约的视图桥 `MpUI`，把首页、HUD（10Hz 限频 + 脏键去重）、暂停、过关、失败、地图、壳铺、任务补丁推给小程序页面 `setData`（由 `globalThis.__xxUiSink` 转发），界面文案均为简体中文。
- `mp/entry.js` + `tools/build-miniprogram.mjs`：入口与 esbuild 打包脚本（CJS、`es2017`、`legalComments: 'inline'` 保留 three.js 许可头），把运行时打成单文件 `packageCrab/engine/bundle.js`（约 1.14 MB，连同字体整个分包约 1.28 MB，远低于 2 MB 分包上限），同时复制简体子集字体 `game-900.woff2` 与 `OFL.txt`。

```bash
# 默认输出到 ../_live/answer，也可用 --out 指定小程序项目根目录
node tools/build-miniprogram.mjs
node tools/build-miniprogram.mjs --out D:/path/to/miniprogram
```

小程序页面侧（`packageCrab/pages/play/`）负责 WXML 遮罩层（统一用 `hidden` 切换、不销毁 canvas）、双通道 RAF 看门狗、`webgl2` 上下文创建与滑动手势转发；改动 `mp/` 或游戏逻辑后重跑构建脚本即可同步进小程序项目。

## 来源、致谢与授权说明

- 原作：《借壳逃生》—— 作者 [fuzeliang1](https://github.com/fuzeliang1/-)（`https://github.com/fuzeliang1/-`）。
- 开发基础：我的 fork [hhxpoint/-](https://github.com/hhxpoint/-)，番外独立为本仓库 [hhxpoint/xiexieni](https://github.com/hhxpoint/xiexieni)。
- 字型：Chiron GoRound TC（SIL Open Font License 1.1，全文见 `fonts/OFL.txt`）。
- **重要授权声明**：上游《借壳逃生》仓库未附带开源 LICENSE 档。本番外作为对原作的延伸与致谢而公开分享，并明确标注原作者；本仓库不宣称拥有上游程式码的著作权，也不将上游程式码以 MIT 等授权重新授权。如需转用原作部分，请先洽询原作者 `fuzeliang1`。详见 [docs/attribution.md](docs/attribution.md)。
