# 蟹蟹你

一款 3D 海岸跑酷游戏：主打**无尽跑酷 · 看你能跑多远**，沿途在 5 片海岸新景与海底奇境之间不断换景，冲击全服里程排行榜；另有五站海岸精选关卡（11-1..11-5）与 50 关闯关、章鱼王 Boss、每日挑战、壳铺与伙伴收集。

## 立即游玩

- 介绍页：<https://hhxpoint.github.io/games/xiexieni/>
- 直接游玩：<https://hhxpoint.github.io/play/xiexieni/>（支持 `?stage=11-5` 等参数直达指定海岸关）
- 本机运行：纯静态网页、零构建步骤，Three.js r160 已内置于 `lib/`：
  ```bash
  npx serve .
  # 或 python -m http.server 8080
  ```

## 无尽跑酷与多变场景

- **核心指标是里程**：无尽模式不再以分数为主视觉，标题页主按钮「开始无尽奔跑」一键开跑，HUD 大字展示当前距离、个人最远距离、当前景观与下一片景观进度条。
- **12 区循环换景池**（`js/config.js` 的 `CFG.ENDLESS`）：破浪浅滩(10) → 潮间镜沙(11) → 椰影金沙(12) → 金沙滩(8) → 冰晶峡(4) → 珊瑚街(0) → 夕照渔港(13) → 蓝眼泪海(14) → 水母星河(7) → 火山灶(5) → 龙宫城(6) → 夕阳码头(9)。
- `CFG.ZONE_LEN = 480`：每约 480 米平滑过渡天空、雾、海水色与路面生态并弹出景观名提示；每跑完一圈循环里程圈数 +1。
- 集字奖励改为「蟹蟹有你」（`G.WORD`），集满触发狂潮与珍珠奖励。
- **里程排行榜**：小程序端接 `hhxpoint.me/couple-api/crab` 全服里程榜（按个人历史最远里程排名，同里程先达成者靠前），同时提供离线可用的本机历史 Top 10。

## 五站海岸关卡（第 11 章）

五站都可从首页海岸胶囊直接进入，不必先打通前面的关卡；过关星星存进 `localStorage`（键名 `jieke.v1`），不影响关卡地图原有解锁进度。

| 关卡 | 名称 | 生态区 | 场景特色 | 第三颗星条件 |
|---|---|---|---|---|
| 11-1 | 破浪上岸 | `surf` 破浪浅滩 | 晴空蓝与青绿碎浪、海玻璃与冲浪板 | 无伤过关 |
| 11-2 | 潮间镜沙 | `tide` 潮间镜沙 | 镜面湿沙反射天空（`uMirror`）与水洼 | 连击 ×5 |
| 11-3 | 椰影金沙 | `dune` 椰影金沙 | 金色沙丘、芒草花簇、椰影与彩旗门 | 擦身而过 4 次 |
| 11-4 | 夕照渔港 | `pier` 夕照渔港 | 日落橘紫、渔网灯串与远处烟火（`uDusk`） | 发动狂潮 2 次 |
| 11-5 | 蓝眼泪海 | `glow` 蓝眼泪海 | 蓝月夜海、发光浪线、萤光珊瑚与发光足迹（`uBio`） | 连击 ×6 |

## 操作

- `←` / `→` 或 `A` / `D`：左右转向／换道；`↑` / `W` / 空格：跳跃；`↓` / `S`：缩壳滚动。
- 手机／小程序：左右滑换道转向、上滑跳跃、下滑滚动。
- `Esc` 暂停／继续，`M` 静音。

## 代码结构

- `js/xiexie.js`：5 个海岸 `ZONES`（索引 10–14）、`LOOK`／`DECOR`、5 套合成配乐 Kit、海岸关卡资料与 `G.LAND` 扩展。五个海岸区设 `land: true` 与 `profile: 'beach' | 'dusk'`，借用岸景管线时用 `try/finally` 还原进入前的 `savedId`。
- `js/xiexie-main.js`：接管首页五站胶囊、11 章解锁放行、首页海岸背景与 `XX.manual()` 测试步进开关。
- 所有模型与贴图均由 `G.paint.Build` 程序几何、Canvas 程序贴图与着色器生成，不使用外部 AI 点阵图。

## 测试

```bash
cd tools && npm install && cd ..
node tests/e2e.mjs
```

- 可用环境变量 `CHROME_PATH` 指定 Chrome／Edge 可执行文件。
- E2E 共 7 组、要求全程 0 `pageerror` / `console.error`，覆盖：首页与五站直达、11-1 自动驾驶过关与存档持久化、11-5 通关结算、50 关与章鱼王及无尽循环池回归、轻量模式、手机直向与横向布局。
- 截图输出在 `tests/out/`（已 gitignore）。
- **改中文文案后必须重跑字体子集**：`python tools/fonts.py .`；小程序 WXML 的额外用字可追加文件路径，例如 `python tools/fonts.py . fonts path/to/play.wxml path/to/play.js`。

## 微信小程序竖版分包（`packageCrab`）

通过 `mp/` 浏览器环境垫片 + `MpUI` 视图桥，让网页版核心玩法代码不改主结构地跑在小程序 `<canvas type="webgl">` 上：

- `mp/dom-shim.js`：补齐 `window` / `document` / `navigator` / `location` / `localStorage` / 2D 离屏画布 / WebAudio / `URLSearchParams` 等最小 DOM 契约，并处理小程序预置只读 `undefined` 全局属性。
- `mp/mp-ui.js`：实现 `G.UI` 契约的 `MpUI`（构建时替换 `js/ui.js`），通过 `globalThis.__xxUiSink(patch)` 把界面补丁推给页面 `setData`。
- `mp/entry.js` + `tools/build-miniprogram.mjs`：esbuild 打包为单文件 CJS `packageCrab/engine/bundle.js`，保留 three.js MIT 许可头、拒绝 `eval`/`new Function`、超 1750KB 报错；同时复制 `game-900.woff2` 与 `OFL.txt`。
- **渲染上下文为 WebGL 1.0**（微信画布不支持 WebGL2）：构建脚本自动替换骨骼贴图采样为 `texture2D` 版本，着色器 `transpose` 已改为 GLSL 1.00 兼容写法；手机端走轻量模式（关闭后制与阴影）。

构建与发布：

```bash
node tools/build-miniprogram.mjs --out D:/path/to/answer
# 然后在小程序仓库运行守卫测试：
# node tests/crab-play.test.js && node tests/profile-guard.test.js && node tests/dusk-canvas-query.test.js
```

移植细节与踩坑最佳实践见：
- 本仓 [docs/miniprogram-best-practices.md](docs/miniprogram-best-practices.md)
- 小程序仓 `docs/wechat-webgl-best-practices.md` 与 `docs/crab-port-notes.md`

## 许可说明

- 字体：Chiron GoRound TC 子集，采用 SIL Open Font License 1.1（全文见 `fonts/OFL.txt` 与 [docs/attribution.md](docs/attribution.md)）。
- Three.js：r160（`lib/three.min.js`），MIT License，许可头随 `legalComments: 'inline'` 保留在小程序 bundle 中。
