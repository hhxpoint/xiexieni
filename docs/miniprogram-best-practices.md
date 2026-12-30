# 《蟹蟹你》小程序 WebGL 移植最佳实践（游戏源侧）

本文沉淀从网页 three.js 移植到微信小程序 `packageCrab` 并稳定上线过程中验证过的做法，与 `mp/` 和 `tools/build-miniprogram.mjs` 的实际实现对齐。小程序页面侧（WXML/WXSS/页面生命周期/上传发布）见小程序仓 `docs/wechat-webgl-best-practices.md`。

## 1. 不改主玩法代码的分层桥接

- **游戏核心原样复用**：`js/*.js` 由网页与小程序共用；构建脚本 `tools/build-miniprogram.mjs` 把 `ui.js` 替换为 `G.UI = MpUI;`，其余脚本原样包进 `;(function(){ ... }).call(globalThis)`。
- **单向 patch 通信**：`MpUI.emit(patch)` 只调 `globalThis.__xxUiSink(patch)`，由页面侧 `setData`。HUD 限频 10Hz（100ms 窗口）+ `_hudKey` 脏键去重，只有数值或区域进度变化才推新 `hud`；`purse`/`gain` 浮字合并进下一次 HUD patch。
- **新增字段向后兼容**：给 `ui.hud` 多传 `along`/`zone`/`bestDist` 等字段时，网页 `ui.js` 只读取已知键，天然无回归；`MpUI` 读取 `G.CFG`/`G.ZONES` 时用 `||` 兜底，保证单测桩（可能没有 `CFG`）不崩。

## 2. 微信画布只给 WebGL 1.0

- `<canvas type="webgl">` 与 `wx.createOffscreenCanvas` 只开放 WebGL 1.0；调 `getContext('webgl2')` 会报 `Invalid context type [webgl2]` 并返回 `null`。页面必须先 `getContext('webgl', GL_ATTRS)`，把 `webgl2` 当兜底而不是首选。
- three.js r160 原生支持 WebGL1 回退，但自定义 GLSL 与内置 chunk 要过三关：
  1. **GLSL 内置函数名冲突/不支持**：如 `transpose` 在 GLSL ES 1.00 不存在，改为自定义 `xxTranspose`（见 `js/sea.js`）。
  2. **导数函数**：用 `fwidth` 的材质声明 `extensions: { derivatives: true }`。
  3. **骨骼动画采样**：r160 默认 `skinning_pars_vertex` 在 GLSL 3.00 分支用 `texelFetch`/`textureSize`，WebGL1 编译失败。构建脚本里的 `skinGl1Lines` 把 `ShaderChunk.skinning_pars_vertex` 换成 `texture2D` + 归一化 UV 版本，通过共享 uniform `xxBoneTexSize`（在 `SkinnedMesh.prototype.onBeforeRender` 里写入 `boneTexture.image.width`）传尺寸，避免每次编译材质绑定不同 uniform 对象。
- **轻量画质更稳**：`dom-shim` 固定 `navigator.deviceMemory = 2` 与 `pointer: coarse` 媒体查询，使 `main.js` 自动进入 `low` 模式（关后制管线和阴影），规避 WebGL1 半浮点 FBO 真机差异并省电。

## 3. 小程序只读 `undefined` 全局属性：双保险

微信小程序逻辑层预置了 `window`、`document`、`requestAnimationFrame`、`cancelAnimationFrame` 等值为 `undefined` 且不可写的全局属性。普通赋值 `globalThis.window = ...` **静默失败**，随后 three 或游戏代码读到原生 `undefined` 全局即报 `requestAnimationFrame is not a function`。

两层防护缺一不可：
1. `mp/dom-shim.js` 的 `setGlobal`：先赋值再校验 `G[k] === v`，不一致则 `Object.defineProperty`（`configurable: true`），并镜像到 shim 对象；
2. `tools/build-miniprogram.mjs` 的 `bootOriginals(env)`：把 three 和全部游戏脚本包进同一个内层 IIFE，通过形参列表 `(window, document, ..., requestAnimationFrame, cancelAnimationFrame, ..., URLSearchParams)` 从 `env` 传入 shim 值，用词法形参直接屏蔽只读全局绑定。
   - 注意 IIFE 内的 `var module = undefined, exports = undefined, define = undefined;` 是为了防止 three UMD 检测到外层 CommonJS 的 `module` 后走 exports 分支而不挂 `globalThis.THREE`。

另外，小程序 JS 引擎**没有内置 `URLSearchParams`**，必须在 `dom-shim.js` 提供最小实现（`get`/`has`/`append`/`toString`）并加入 IIFE 形参，否则 `?stage=11-4` 分享直达逻辑直接 `ReferenceError`。

## 4. 打包红线

- 产物为 CJS（`format: 'cjs'`, `platform: 'neutral'`, `target: 'es2017'`），便于 `require('../../engine/bundle.js')`。
- 源脚本与产物都检查**禁止 `eval` 与 `new Function`**（微信审核与运行限制），构建脚本会自动抛错。
- `legalComments: 'inline'` 必须保留，用于留存 `three.min.js` 的 MIT 许可头；字体 `fonts/OFL.txt` 与 `game-900.woff2` 一起拷入分包。
- 体积守卫：脚本内建 1750KB 上限（微信分包上限 2MB）。当前整包约 1.2MB。
- 每次 `models2.js` 加载后清掉 `G.models.icons = null;`，避免打包不必要的模型图标引用。

## 5. 字体子集别漏了小程序 WXML 的字

`fonts/` 是 Chiron GoRound TC（SIL OFL 1.1）的按需子集，缺字会静默回退系统字体（竖版排版高宽不一致）。`tools/fonts.py` 默认扫 `js/*.js`、`mp/*.js` 与 `index.html`，**不自动扫小程序仓的 `play.wxml`**。新增 WXML 文案后执行：

```bash
python tools/fonts.py . fonts \
  D:/path/to/answer/packageCrab/pages/play/play.wxml \
  D:/path/to/answer/packageCrab/pages/play/play.js
node tools/build-miniprogram.mjs --out D:/path/to/answer
```

把生成的 `fonts/game-900.woff2` 同步进小程序分包（构建脚本已自动拷贝）。

## 6. 改 bundle 后必须重启模拟器或重新编译

小程序运行时的 CommonJS `require` 有缓存，`wx.reLaunch` / `navigateBack` 只重开页面，**不会重新执行已缓存的 `bundle.js`**。调试时以为改了游戏逻辑没生效，多半是这个缓存；重启模拟器或在开发者工具点「编译」才加载新 bundle。

## 7. 无尽场景扩展约定

- 新增无尽景观：`G.ZONES` 推入新区 → 配 `LOOK` / `WORLD_DECOR` / `AUDIO_KIT` → 把索引加进 `CFG.ENDLESS`。海岸区设 `land: true` 与 `profile: 'beach' | 'dusk'`，借岸景管线时 `try { ... } finally { z.id = savedId }` 还原。
- 区域推进按 `zi = Math.floor((d0 + 40) / C.ZONE_LEN)` 对 `ENDLESS.length` 取模，`lap = Math.floor(zi / C.ENDLESS.length)`；`run.js` 在进入新段时 emit `zone` 事件，`main.js` 调 `world.setZone` 平滑换色并弹 `toast`。因此 HUD 的「当前景观」应直接用 `run.zone`（`h.zone`），不要用 `dist / ZONE_LEN` 硬除，避免段长取整带来的边界偏差。
- 网页 E2E 若涉及无尽断言，写 `G.CFG.ENDLESS.includes(zone)` 而不是写死 `<= 9`。

## 8. 排行榜弹层与模拟器验收的新坑（1.65.0 实测）

- **`<block>` 不支持 `hidden`**：`<block>` 是编译期包装节点，`hidden` 属性会被忽略，导致条件面板同时显示。互斥页签必须用真实 `<view class="rk-pane" hidden="...">`，并配 `.xx-root [hidden]{display:none!important}` 与 `.rk-pane[hidden]{display:none!important}`。写完用 `selectAll('.rk-pane').boundingClientRect` 断言非当前页签高度为 `0`，再人工看图。
- **`hidden` 条件极性别写反**：空态框应为 `hidden="{{list.length > 0}}"`，写成 `hidden="{{!list.length}}"` 会出现「有数据时显示空态、空数据时隐藏空态」。这类错误单测不容易看出，必须截图目视核对。
- **无尽结算与闯关结算分离**：无尽 `over.isEndless` 只展示里程大字、个人最远、全服名次、核心四项数据与里程榜入口；闯关任务列表（`过 2 关` 等）在无尽结算隐藏，否则语义突兀。
- **模拟器截 WXML 的精确条件**：画布在启动时就被 `left:-2000px` 或隐藏会阻塞 `routeDone`（报错 `routeDone with a webviewId N is not found`，页面路径变了但逻辑栈留在首页）。可靠做法是：`play.wxss` 在干净样式基础上**只**追加 `.xx-canvas { left: -2000px !important; }`（**不要**加 `.ov, .ov * { transition:none!important; animation:none!important }` 这类全通配选择器，实测会让渲染层 CPU 打满卡死路由），然后用 `cli quit` 优雅退出再 `cli auto` 冷启，再调页面 `goCrab()` 进分包。UI 截完后恢复干净 `play.wxss` 再冷启一次，截真实 3D 多景观画面。
- **路由调用桥超时不等于失败**：部分开发者工具实例里 `wx.reLaunch` / automator `mp.reLaunch` / `mp.navigateTo` 会报 `timeout` 或 `reLaunch:fail timeout`，但页面有时已经切过去。优先调页面自有方法（如 `goCrab()`，内部 `wx.navigateTo` 同步发起即返回）并轮询 `getCurrentPages().pop().route` 与 `data.screen`，不要对路由回调 Promise 死等。
- **字体子集输出目录参数是 `fonts` 不是 `.`**：`python tools/fonts.py . fonts <wxml> <js>` 第二个参数是输出目录，误传 `.` 会把 `game-*.woff2` 写到仓根目录而漏拷进分包。

