# 蟹蟹你 · 设计与实作笔记

## 1. 设计目标与边界

使用者原话核心：「基于这个小螃蟹，就是他能上海滩，延申这一个场景，其他都不要动……命名蟹蟹你」。

因此把边界定成硬约束：
1. 原作 50 关（`1-1`..`10-5`，`idx` 0..49）的关卡定义、`track.js` 路线生成、`config.js` 的 `ENDLESS` 池、`meta.js` 的章节 `CH` 对照，全部不动。
2. 原作章节区索引在 `meta.js` 本来就不是连续顺序（`0,1,4,2,5,3,6,7,8,9`），所以新区**一律 append 在 `G.ZONES` 尾端**（索引 10–14），绝不插入中段。关卡的 `zone` 栏位一律用 `zi(id)` 以字串 id 反查索引，避免写死索引后对错区。
3. 原作锁关（`main.js` `play(stage)` 要求 `stage.idx <= nextStage().idx`）对原作关卡维持不变；只有 `stage.xx` 的 5 个新关卡在 `game.play` 包装中绕过 idx 锁，让玩家一下载／打开就能体验五站海岸。
4. 新关卡过关后呼叫原作 `settle` / `ui.win` 流程存星星，但 `show()` 写入的 `open` 仍由 `nextStage()`（原作第一关未过者）决定，所以过 11-1 不会解锁 1-2 或改变原作进度。

## 2. 海岸生态区的视觉语言

沿用原作「大色块晴空 + 奶油色瓷砖路面 + 珊瑚橘螃蟹 + 高饱和青绿海水」的高明度玩具感，五站各自有一个主视觉母题，形成一条「从正午冲上岸 → 走到深夜蓝眼泪」的一日海岸旅程：

- **`surf` 破浪浅滩（11-1）**：蓝天 `#0a7be8` → `#b5ebff`，海 `mid` `#0ec4cc`、`top` `#8ff8e4`。起跑段在碎浪水花里（`uBio=0`、`mirror=0.28` 微湿沙反光），两侧放冲浪板 `surf`、救生圈 `ring`、海玻璃 `seaglass` 与海鸥。
- **`tide` 潮间镜沙（11-2）**：粉橘粉蓝的天空 `#1c76e8` → `#ffd8be`。招牌是 `uMirror = 1` 的镜面湿沙与潮池 `mirrorpool`：路面／湿沙反射天空与周围色，让整片沙地像天空的镜子。
- **`dune` 椰影金沙（11-3）**：金黄阳光 `#ffd98e`，沙色 `#f3c879`。大量程序化芒草叶片 `pampas`（`PlaneGeometry` 逐顶点弯曲成弧线）随 GPU 风场摇曳成「金色的浪」，搭配花簇 `blossom` 与椰树彩旗。
- **`pier` 夕照渔港（11-4）**：`profile: 'dusk'` 借用原作夕照曲线（`uDusk` 维持 `uDuskT = 1`，并在 `L_.update` 中先设定好 `preD` 再呼叫 `origUpdate`，避免被原作 lerp 拉回 0），紫红天空 `#38267e` → 橘 `#ff9450`、星星 `0.38`，两侧木桩 `pile`、渔网 `net`、灯串与烟火。
- **`glow` 蓝眼泪海（11-5）**：全暗夜空 `#020818` → `#0c2f5c`、月光冷蓝 `sun` `#a8dcff`（`sunI` 降到 1.05）、星 `1`、环境发光 `glow: 2.0`。`uBio` 驱动青色生物发光：
  - 海浪泡沫线发青色光；
  - 地面外圈光环（`biostone` 周围的扩散圆环）与晶珊瑚 `biocoral` 发光；
  - **螃蟹脚步足迹**：在 `L_.scatter` 建立 `w.__xxFeet` 足迹池与 `L_.xxMotes` 光点（`THREE.Points`），在 `Wp.update` 随螃蟹落脚位置生成发光足迹与微粒，踩出「每一步都是蓝色星星」的效果；
  - 11-5 的 `mirror` 设为 `0.45`，让深色湿沙同时映出青色反光，不会黑成一片。

## 3. 渲染与后制管线接法

- 完全沿用原作 Three.js r160 + `G.LAND` Uber `onBeforeCompile` 着色器 + HDR HalfFloat 后制（bloom）+ PMREM 环境贴图。没有另开渲染器或后制 pass。
- `L_.init` 包装：呼叫 `origInit` 后用 `extendShaders` 注入 `uMirror`（`G.XX.uMirror`）与 `uBio`（`G.XX.uBio`）uniform 分支；用 `driftRoad` 帮 `surf`、`tide`、`dune`、`glow` 注册 `L_.road.<id>` 路面材质，`pier` 直接共用 `L_.road.dusk`。`SegView.ground()`（`world.js:363`）会依 `this.zone`（字串 id）自动挑到对应路面材质。
- `L_.warm` 包装：预先编译五区路面与自订模型材质，避免跑到半路才编译着色器造成卡顿（原作 `CLAUDE.md` 明列的规矩）。
- 离开新区回到原作海底关卡时，`uBio` 与 `uMirror` 在 `L_.update` 中平滑衰减回 0；E2E 明确验证 1-1 海底两者 `< 0.01` 无残留。
- `G.LOOK`（`track.js`）提供各新区的障碍图案外观映射，`G.WORLD_DECOR`（`world.js` `DECOR`）提供路边布景权重表（`side` / `over` 拱门 / 密度 `n`）。

## 4. `z.id` 暂时借名与巢状呼叫安全性

原作 `beach.js` 的几个关键分支是看字串 id 的：
- `beach.js:192` 首段岸线起点：`G.ZONES[seg.zone].id === 'beach' ? 31 : 4`（`'beach'` 让第一段有 31m 的水上岸线，才有「破浪上岸」的感觉）。
- `beach.js:483` 与 `558`：`dusk = G.ZONES[seg.zone].id === 'dusk'`（决定夕照区道具与配色组）。

因此 `L_.build` / `L_.scatter` 包装在呼叫 `origBuild` / `origScatter` 期间，将 `z.id` 设成 `z.profile || savedId`。这里有一个容易踩的坑：`beach.js` 的 `L_.build` 内部会在 `beach.js:264` **巢状呼叫 `L_.scatter`**。如果外层 `finally` 写 `z.id = id`（`view.zone`）而内层 `finally` 也写 `z.id = id`，内层结束时就会提前把 `z.id` 还原掉，让 `origBuild` 后半段拿到未替换的 id。正确做法是每一层都记录**自己进入时的 `savedId`** 并在 `finally` 还原 `savedId`（内层进入时拿到的 `savedId` 本来就是外层换好的 `'beach'`，所以还原后仍是 `'beach'`，外层结束才真正还原成 `'dune'`）。而自订海岸物件的 `if (id === 'surf')` 分支用的是区域本身的字串 `view.zone`，不受 `z.id` 借名影响。E2E 最后会比对整张 15 区 `G.ZONES.map(z => z.id)` 清单确保零污染。

## 5. 关卡长度与三星目标调校

- 五关 `len` 680 → 960m，`v0` 13.5 → 15.5 m/s，`h0..h1`（高低差／坡度相关参数）0.03–0.12 → 0.22–0.32。固定种子 `94011`..`94053` 保证每条海岸路线可重现。
- 星星三条件必须是「自动驾驶可达且对一般玩家也有挑战但不刁钻」。第一轮试过 `near: 12` / `near: 8`（擦身而过次数），结果 `BOT` 跑完全程只拿到 2–5 次，三星直接失败。用纯 `G.Run`（不开 GPU）跑 3 轮统计实际 `pearls / near / mult / fever` 后，把五关目标定为：
  - 11-1：珍珠 70、无伤过关（bot 珍珠 200）
  - 11-2：珍珠 110、连击 ×5（bot 珍珠 270）
  - 11-3：珍珠 90、擦身 4 次（bot `near` 4）
  - 11-4：珍珠 120、狂潮 2 次（bot 珍珠 568、狂潮 2）
  - 11-5：珍珠 100、连击 ×6（bot `mult` 8，避开原本 11-5 第二、第三条件重复设成珍珠的错误）
- 11-5 是最后一关（`idx = 54 = G.STAGES.length - 1`），原作 `ui.win` 会自动触发「全部通关」的星星总和动画与彩带；番外包装只把标题换成「蟹蟹你！」、`b-next` 改成回标题（SVG 图示取自 `#b-home1` 的 `ICON.home`，因为 `#b-home2` 原本是空的），不覆写 `w-stage`，保留原作结算节奏。

## 6. 已知的环境／测试陷阱（后人接手必看）

1. **Puppeteer 改 `isMobile` 会触发页面 reload**：`p.setViewport` 若在 `goto` 之后改变 `isMobile`/`hasTouch`，页面会重新载入，造成 `G.game` 被重建、`bot.js` 消失。测试务必「每个装置开新 page（或新 context），`setViewport` 后再 `goto`」。
2. **多 tab 共用 localStorage**：同 origin 不同 page 共用 localStorage。测试若只 `if (!localStorage.getItem('jieke.v1'))` 种子存档，前一组测试过关存下的星星会让后一组的 `recommended()`、`nextStage()` 改变（例如 `9-1` 因 `main.js:134` 锁关而拒绝进入，停留在 11-3）。本专案 E2E 用每组独立 `browser.createBrowserContext()` 解决，reload 持久化测试在同一 context 内进行所以不受影响。
3. **WebGL context loss 会 reload 整页**：`main.js` 监听 `webglcontextrestored` 后直接 `location.reload()`。长时间同步狂烧 GPU 的快转测试若触发显卡驱动重置，会悄悄换掉整个 `G.game`。因此大量模拟用纯 `G.Run`；画面测试用 60–180 tick 小块步进并 `await sleep()` 让出主执行绪。
4. **字型子集**：`python tools/fonts.py .` 只扫 `js/*.js` 与 `index.html`（去掉注解），新加繁体中文文案后要记得重跑，否则缺字会退回系统字型造成粗细不一。
