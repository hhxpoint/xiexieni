# 蟹蟹你：项目文件与进度

3D 三车道跑酷。寄居蟹背著借来的壳，赶在海水合起来之前往前跑。
纯静态网页，直接打开 `index.html` 就能玩。three.js 用全域 `THREE`，没有打包工具。

## 目前进度（2026-12-23）

扩充完成，可以玩。50 关、10 个海域（最后两个在沙滩和码头）、章鱼王、狂潮、骑鲸鱼、伙伴、帽子、成就、每日挑战都已接好。字型已补齐（571 字）。首页有一块道具说明（`#tips`，`ui.js` 的 `buildTips()`）。

用无头 Chrome 看过 1280x720、390x844、844x390 的主要画面，并点过买伙伴、戴帽子、每日挑战、过关、失败。

### 接下来要做
1. 请真人试玩，照感觉调难度和珍珠价格（使用者说不用再做模拟测试）。
2. 改完后更新 GitHub 就好。claude.ai 线上页面已依使用者要求删除（2026-12-23）。

### 还没确认
- 加了鲸鱼之后，50 关没有重跑自动驾驶。鲸鱼只用空的格子、用另一组乱数，照理不影响能不能过。
- 真手机的流畅度、触控、浏海安全区；减少动态模式；声音好不好听。
- 9-4 用脚本同时触发狂潮和骑鲸鱼时，音效出过一次「non-finite」错误，重跑 30 轮左右都没再出现，原因不明。现在单一音效出错只会略过那一声，并在主控台留下「音效略过」。

## 玩法与数字

- 10 章、每章 5 关，第 5 关是章鱼王。第 1–8 章在海底，第 9 章金沙滩、第 10 章夕阳码头在岸上。另有无尽模式，十区轮流。
- 每关三颗星：过关、捡够珍珠、一个特别条件。过完一关才开下一关。
- 新玩法：水母弹床、加速水流、踩河豚、滑动冰块、章鱼王触手、海胆砲弹、四种道具、集字「蟹蟹有你」（跨局保留）、宝箱（关卡要过关才带得回来）、三种新壳（太鼓、纸灯笼、金元宝）。
- 骑鲸鱼（第 2 章起）：踩上去飞 6 秒，左右移动捡空中珍珠，落地震碎障碍。
- 伙伴 5 只（`G.PETS`，各有能力）、帽子 8 顶（`G.HATS`，用珍珠买或用星星解锁）、成就 20 个（`G.ACHIEVE`）、每日挑战（`G.dailyStage`，每天一条路）。
- 回馈：连击倍率 ×1–×8；狂潮（集满自动发动，无敌、一路撞碎、分数两倍）；完美动作；命中停格；任务、升级、每日礼物。
- 可调的数字都在 `config.js`，关卡表、任务、升级和奖金在 `meta.js`。

## 档案

| 档案 | 内容 |
|---|---|
| `config.js` | 所有可调数字、壳、道具、海域颜色（`land: true` 是没有水墙的沙滩区） |
| `meta.js` | 50 关、任务、升级、宝箱、每日礼物，只有资料和计算 |
| `track.js` | 路线生成：障碍排法 `PATTERNS`、碰撞盒 `TYPES`、各海域障碍 `LOOK` |
| `run.js` | 一局的规则。不碰画面，只把事件丢进 `run.events` |
| `main.js` | 流程、镜头、存档；`react(e)` 把事件接到画面、声音、介面 |
| `world.js` `sea.js` `crab.js` `post.js` | 场景、水、主角、后制 |
| `fx.js` | 道具、章鱼王、庆祝特效的模型 |
| `models.js` `models2.js` `beach.js` | 原本的模型／后四个海域与新障碍／沙滩两区 |
| `audio.js` | 配乐与音效，全部即时合成，没有音档 |
| `ui.js` | 所有 DOM |

存档在浏览器 localStorage 的 `jieke.v1`，旧存档会自动并入。

## 改东西时要知道

- **路线必须公平**：每关的种子固定（`stage.seed`）。改了 `track.js`，每关的珍珠数就会变，`meta.js` 的 `PEARLS`（第二颗星的目标，约为路上珍珠的六成，大珍珠算 10 颗）要重算，50 关也要重测。
- 弹床落地前后不能有断路（`noGap`）；狂潮、水流和过关后都算 `run.mighty`：撞碎障碍、踏过断路、自动转弯。
- 新障碍要同时加在 `TYPES`、`LOOK` 和 `G.OB_VIEW`（画法）。新海域要加 `ZONES`、`LOOK`、`G.DECOR_MORE`、`audio.js` 的 `KIT`，以及 `CFG.ENDLESS`。
- `seg.pearls` 在途中会变长（狂潮、骑鲸鱼、过关时）。
- 事件的栏位不要叫 `t`，那是事件名称。
- 新效果要在 `warmFx()` 先显示一次，让著色器先编译，否则跑到一半会顿。
- 文案用繁体中文，简短口语。
- 少用标签和说明文字，让版面、图示和动作自己说明（使用者要求）。例外：道具的作用要在首页说明（也是使用者要求）。

### 字型
`fonts/` 是子集，只含用到的字；缺的字会退回系统字型。原始字型是 Chiron GoRound TC（OFL 授权，GitHub `chiron-fonts/chiron-go-round-tc` 的 `STATIC_TTF`，900H 与 600SB）。扫描 `js/*.js` 与 `index.html`（去掉注解）用到的字，再用 `fontTools.subset` 输出 `game-900.woff2`、`game-600.woff2`。

## 测试工具与旧版

- 扩充前的完整旧版是 git 的第一笔提交。
- `tools/bot-test.js`：自动驾驶测关卡。在 `tools/` 里执行 `node bot-test.js "$PWD/../js" stages 0 50` 或 `endless 0 12`。
- `tools/pearls.js`：重算并写回 `PEARLS`，`node pearls.js "$PWD/../js"`。
- `tools/shot.mjs`：无头 Chrome 截图，先在 `tools/` 执行 `npm install`。范例 `node shot.mjs /tmp/demo demo.js`；脚本里用 `play({stage:'3-1', at:200})` 快转到指定位置。
- `tools/fonts.py`：重做字型子集。
- `tools/SPEC.md`：这次分工用的规格与介面约定。

---

## 番外《蟹蟹你》（2026-12-29 新增，独立仓库 hhxpoint/xiexieni）

- **原则**：主打无尽跑酷（`CFG.ENDLESS` 为海岸 10–14 与海域 0–9 共 12 区循环池，`CFG.ZONE_LEN=480`），保留五站海岸关卡（11-1..11-5，第 11 章「蟹蟹你 · 海岸」）、50 关、章鱼王与锁关规则。无尽集字为 `G.WORD = [蟹,蟹,有,你]`。
- **新档案与载入顺序**：`xiexie.css` 接在 `</style>` 后；`js/xiexie.js` 在 `ui.js` 之后、`main.js` 之前（设定 `ZONES` 10–14、`LOOK`、`DECOR`、Kit、关卡，并包装 `G.LAND` 与 `ui`）；`js/xiexie-main.js` 在 `main.js` 之后（包装 `game.play`/`next`/`toTitle`、五站直达钮、`window.XX`）。
- **包装铁律**：
  - `L_.build`/`L_.scatter` 借用 `z.profile`（`'beach'`/`'dusk'`）暂改 `z.id` 时，`finally` 只能还原**进入时记下的 `savedId`**，不可写 `view.zone`（`origBuild` 内部会巢状呼叫 `L_.scatter`）。自订分支用 `view.zone` 判断是哪一站。
  - `game.toTitle` 必须同时换 `game.stage` 与 `game.newRun()` 并重铺展示场景（`main.js` 首页 `start()` 只是对现成 `game.run` 呼叫 `go()`）。
  - 11-5 结算按钮图示取自 `#b-home1`（`#b-home2` 的 innerHTML 是空的），不要覆写 `#w-stage`（会和原作 120ms 星星总和计时器打架）。
- **E2E**：`node tests/e2e.mjs`（需 `tools/` 里 `npm install`）。每组测试必须用独立 `browser.createBrowserContext()`（localStorage 在同 origin 多 tab 间共用），装置 `isMobile` viewport 必须在 `goto` 前设定（之后改会 reload），不要用长同步 GPU 循环避免触发 `webglcontextrestored` reload。
- 设计细节见 `docs/design.md`，字体与 Three.js 许可说明见 `docs/attribution.md`。小程序 WebGL1 移植与发布最佳实践见 `docs/miniprogram-best-practices.md`。改中文文案后重跑 `python tools/fonts.py .`。
