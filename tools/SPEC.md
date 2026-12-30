> 这是 2026-12-23 扩充时的分工规格，留作参考；介面约定以程式码为准。

# 《借壳逃生》扩充：共同规格
专案：专案根目录 （纯静态网页，three.js r150+ 全域 THREE，非模组 script，直接开 index.html 就能玩；不是 git 专案，**绝对不要动别人负责的档案**）
使用者的要求：「关卡可以增多点，并且奖励反馈增强，让人越玩越爽。玩法也可以增加」。
现有品质很高（陶瓷、海洋、手作童趣的美术；文案是繁体中文、口语、不夸张）。新东西要像同一个人做的：同样的配色逻辑、材质、程式风格（紧凑、注解用繁体中文说明「为什么」）。

## 分工（档案所有权）
- 主代理：config.js（A 可改 ZONES 后四笔的颜色）、meta.js、track.js、run.js、main.js、fonts/
- A 海域与障碍：models2.js
- B 道具、头目、特效：fx.js、world.js、sea.js、crab.js、post.js
- C 声音：audio.js
- D 介面：ui.js、index.html
规则（config/meta/track/run）已经完成而且通过测试，请直接读那几个档案了解资料。需要别人的档案改动时，写在最后的回报里，不要自己改。

## 资料（run = G.game.run, seg = run.seg）
- G.ZONES 八个海域：0 reef 1 wreck 2 night 3 bone 4 ice 5 vent 6 palace 7 bloom。
- G.STAGES 40 关、G.CHAPTERS 8 章、G.goalText(goal)、G.POWERS、G.UPGRADES、G.WORD、G.SHELLS（8 种，新增 drum 太鼓、lamp 纸灯笼、ingot 金元宝）。
- seg.items：{kind:'shell'|'power'|'letter'|'chest'|'ammo', type, s, x, y, got}。power 的 type = magnet/double/bubble/slow；letter = 'L0'..'L3'（借壳逃生）；chest = 'chest'；ammo = 'ammo'（海胆砲弹，捡到自动射向章鱼王）。
- seg.pads：{type:'spring'|'surge', s, x, lane, used}。spring 水母弹床（圆的，直径约 2 公尺，贴地高 ≤ .5）；surge 加速水流（一条车道宽 2.2、长约 4 公尺的发光箭头水流，贴地）。
- seg.pearls：{s,x,y,got,pull,big,fever}。**执行中会变长**（狂潮、过关时 push 新的进来）。big = 大珍珠，值 10 颗。
- seg.goal：终点线在这一段的 s（只有最后一段有）。
- 新障碍 type（碰撞盒见 track.js 的 TYPES，原点在底部中央，x 横向、y 向上、路往 -Z 前进，玩家从 +Z 方向看过来）：iceblock icebar icicle / lavarock lavabar chimney / goldpot archway lion / mushroom vine crystal / puffer（可踩）slider（位置用 run.obX(o)）tentacle（X，o.from 是从哪一侧伸进来 ±1）tentlow（J，横扫在地上）。RR 类（icebar lavabar archway vine）一律横跨三车道，底缘要在 1.12 以上、看得出要滚过去；J 类高约 .9 单车道；X 类单车道宽 ≤1.96。
- run 状态：mult(1–8) chain chainT(剩余秒，满 G.CFG.COMBO_T) gauge(0–1) fever(剩余秒) feverMax surge won wonT pow{magnet,double,bubble,slow}(剩余秒) powMax letters[4](0/1) hpBoss maxBoss stage flying mighty rate near stomps fevers…
- run.events 丢出的事件（main.js 的 react 会接，再呼叫各模组）：原本的 + combo{mult} comboend fever{t} feverend surge{p} surgeend spring{p} stomp{o} perfect{o} near{o} quake{n,wide} power{type,it} powerend{type} shield big{p} letter{i,got,again,it} word{pearls} chest{it} ammo{it} bosshit{hp,max} win{why:'goal'|'boss'} land{hard}

## 介面约定（main.js 会照这些名称呼叫，全部要存在、缺资料时不能丢错）
### B：World 要新增
- `w.boss(on)`：章鱼王出场／退场。出场后 world.update 每格自己依 run 决定位置（浮在前方约 30–38 公尺、路的上方，转弯时平滑移到新的路上；转角前浮在水墙之上），有呼吸、眨眼、触手摆动；`w.bossHit(k)`（k=剩余血量比例，被砲弹打中：闪白、缩一下、换表情）；`w.bossDown()`（打倒：翻白眼、旋转、往水里沉、大量水花珍珠）。
- `w.shoot(x,y,z,done)`：海胆砲弹从螃蟹飞向章鱼王的抛物线＋尾迹，命中时呼叫 done()（约 .45 秒；没有头目就直接 done）。
- `w.pickup(kind,type,x,y,z,col)`：捡到东西的爆开特效（比珍珠华丽：光环＋彩色碎光）。
- `w.ring(x,y,z,col,r)`：贴地扩散的震波环（落地、震波、踩扁用）。
- `w.fountain(x,y,z)`：庆祝喷泉（彩纸＋珍珠），过关、集满字、头目倒下时用。
- `w.aura(state)`：每格呼叫，state={x,y,z,yaw,fever:0–1,magnet:0–1,bubble:0–1,double:0–1,surge:0–1,slow:0–1,mult}（世界座标已扣 base；0 就隐藏）：狂潮时金色光焰与拖尾、吸珠光圈、泡泡盾包住螃蟹、水流拖尾。
- 终点线 seg.goal：一座横跨路面的彩旗贝壳拱门＋格子地线，远远就看得到、会招手。冲线特效由 main 触发 fountain。
- Crab：`crab.big`（0–1，狂潮时放大到约 1.45 倍，main 会设定目标值，内部自己平滑）与 `crab.cheer`（0–1，过关时面向镜头跳舞挥钳）。crab.setShell 支援新壳。
- Post.u 新增 `gold`（0–1，狂潮：边缘金光、稍微提高饱和与泛光）、`flash`（0–1，一瞬间的亮闪）、`cool`（0–1，慢动作：偏冷、轻微暗角）、`dim`（0–1，「dark」关卡：边缘明显变暗但前方路面看得清楚）。
### C：audio
- 每海域一套编制（KIT 变 8 组，zone 0–7，不能再用 &3）。`audio.fever=true/false`：配乐加速感／加层（例如升八度的主奏、四四拍大鼓、亮钹），退出时自然收回。`audio.boss=true/false`：头目战版本（更紧迫的低音与鼓）。`audio.mode='win'`：过关曲（短、开心、循环也不烦）。
- fx 名称：combo（呼叫 `fx('combo', mult)`，mult 越高音越高）、comboend、fever、feverend、surge、spring、stomp、perfect、quake、power、powerend、shield、big、letter（`fx('letter', 第几个)` 0–3 依序往上）、word、chest、ammo、bosshit、bossdown、win、star（`fx('star', 0|1|2)`）、chestopen、mission、count（结算数字跳动的短滴答，可高频呼叫）、unlock、gift。原有的都保留。fx 要多接第二个参数。
### D：UI
- ui.show 新增画面 'map'（关卡地图）、'win'（过关结算）、'quest'（任务＋升级）。标题主按钮「开跑」直接玩下一个还没过的关卡（按钮上标出关卡编号与名称），另有「关卡」「无尽」「壳铺」「任务」。
- 建构时的回呼 on 新增：play(stageId)、endless()、map()、quest()、next()（下一关）、upgrade(key)、claim()（领每日奖励）。既有 start/again/home/pause/resume/shop/closeShop/buy/pick/mute/click 保留；从 map/quest 返回用 back()。
- `ui.setSave(save)`：save 会多出 stars:{'1-1':[true,false,true]}（每关曾拿过的星，布林阵列）、next:'1-3'（下一个没过的关卡 id；全破时是 null）、open:number（最远可玩的关卡 idx，≤ open 的都能玩）、bestStage:{'1-1':分数}、missions:[{text,have,n,prize}]×3、up:{magnet:0..5,double,bubble,slow,fever}、gift:{day:连续天数,pearls:数量}|null（有值＝今天还没领，在标题显示可领的礼物）。栏位可能缺，要有预设值。
- `ui.intro(stage)`：开场卡片（关卡编号、名称、三个目标、news 新玩法说明），约 2.4 秒自动消失，不挡操作、不挡住路面中央下方；`ui.intro(null)` 立刻收掉。
- `ui.hud(h)` 多收：mult, chain(0–1 倍率的剩余时间比例), gauge(0–1), fever(0–1 剩余比例，0=没发动), pows:[{type,k}](k=剩余比例), letters:[0/1×4]|null, goal:{have,len}|null（关卡进度条，剩多少公尺）, boss:{hp,max}|null, rate(目前总倍率), chests。
- `ui.gain(text, kind)`：分数飞字（跟 pop 分开，靠近螃蟹的位置、快速上飘、可同时多个、有上限 6 个）；`ui.bang(text, sub, kind)`：画面中央的大字庆祝（「狂潮！」「×5」「借壳逃生！」「章鱼王倒下！」），kind = fever|combo|word|boss|goal；`ui.flash(color)`：全萤幕闪一下（淡，尊重 reduced-motion）；`ui.purse(n)`：珍珠数字弹一下。
- `ui.win(r)`：r={stage, score, isBest, best, dist, pearls, prize, total, stars:[b,b,b], old:[b,b,b], near, topMult, fevers, missions:[{text,n,was,have,prize,done}], chests:[{kind,pearls}], next:下一关 stage|null, newShell:null}。演出顺序：标题→星星一颗颗盖章（每颗呼叫 on.sfx('star',i)）→分数跳动（on.sfx('count')）→宝箱让玩家点开（不点 2 秒自动开；on.sfx('chestopen')）→任务进度条→按钮。任何时候再按一次就快转到底；按钮从一开始就能按（节奏不能拖慢想连玩的人），Enter／空白键＝下一关。
- `ui.over(r)`（失败／无尽结束）r 多了：stage|null, togo（离终点还差几公尺，头目关是剩余血量）, len, topMult, fevers, missions, chests。关卡失败要显示「只差 xx 公尺」和进度条，主按钮是「再试一次」。
- on.sfx(name, arg)：UI 要播音效时呼叫。

## 测试工具（都在 tools）
- `node shot.mjs <输出前缀的绝对路径> <脚本.js> [宽x高]`：无头 Chrome 开游戏、跑脚本、截图、列出主控台错误（three.min.js 弃用警告可忽略）。范例 demo.js：`play({stage:'3-1', at:200})` 会快转到 200 公尺并交给自动驾驶，`await sleep(ms)`、`await shot('a')`、`await run('页面内的 JS')`。直接 `node shot.mjs` 每次约 10–20 秒，一次只开一个，脚本里一次拍多张比较省。自己的脚本写在 暂存资料夹/<你的代号>/，截图也放那里。
- 其他代理同时在改自己的档案，若出现不是你档案造成的错误，先等一下再试；仍有就回报，不要去修。main.js 正由主代理改写，还没接上的功能请在脚本里直接呼叫你的方法测试。
- 截图要用 Read 打开亲眼看，不好看就改到好。不要发布、不要上网、不要再开子代理。
- 效能：手机也要跑得动。几何合并、InstancedMesh、共用材质；每格不要配置大量物件；不要在跑步途中第一次建立新著色器（要在 warm() 时就编好）。
- 尊重 prefers-reduced-motion（闪光、震动减弱）。

最后回报（精简）：做了什么、对外的函式名称、需要主代理处理的事、已知问题。没测过的要说没测过。

# 追加（使用者中途提出）：跑出海底之后上岸，到沙滩继续跑
- 现在共 10 个海域／50 关／10 章：ZONES 多了 8 beach「金沙滩」、9 dusk「夕阳码头」，两者 `land: true`：**两旁没有水墙**，是开阔的沙滩与天空。第 8 章打完（8-5）＝跑出海面，9-1 是上岸第一步。无尽模式的顺序也接上这两区。
- 新障碍 type：sandcastle（J）netbar（R，单车道也会用、也会横跨三车道）parasol（X）／cooler（J）bunting（R，单车道与三车道）icecart（X）。
- 新代理 E 负责 js/beach.js（已在 index.html 载入，顺序 models2.js → beach.js → fx.js → world.js）。E 透过 `G.LAND`、`G.DECOR_MORE`、`G.OB_VIEW` 等挂钩加东西，不改 world.js。
- B 在 world.js 的 SegView 加挂钩：`const land = G.ZONES[seg.zone].land && G.LAND.build;` 为真时，不呼叫 seabed()／water()／swim() 以及 ground() 里的 swash 浪花，改呼叫 `G.LAND.build(view)`；view 提供既有的 mesh/inst/hill/own/live/walls/at/s0/s1/first/seg/w/R。`G.LAND.init(world)` 在 World 建构完材质与模型后呼叫一次（E 在里面建共用材质、几何与固定背景，例如海平线），`G.LAND.update(world, dt, run, cam)` 每格呼叫一次，`G.LAND.warm(world, on)` 在 warmFx／coolFx 里呼叫。decor() 照常执行（路边布景换成沙滩的）；corner() 照常。`G.LAND.sand`（若有）取代沙岸材质、`G.LAND.road[zoneId]`（若有）取代路面材质。这些挂钩都要容忍 G.LAND 是空物件。
- 转角处镜头 confine 仍照旧（W 范围内），所以 W 之外的东西只要好看，不会撞到。

# 追加二（使用者：「你来丰富东西就行」）
规则与资料已写好（config.js 的 G.PETS、G.HATS；meta.js 的 G.ACHIEVE、G.dailyStage、G.starCount、G.hatOpen；run.js 的 ride／pet；main.js 已接线）。档案所有权不变。
- **骑鲸鱼**：seg.pads 多一种 type 'whale'（踩上去就起飞）。run.ride = 剩余秒数，骑乘时 run.y 约 5 公尺，空中珍珠在 y≈5.7（用 seg.pearls，会途中加入）。结束时从空中落下并 quake。事件：ride{t} rideend petpop{o}。
- **伙伴** run.pet：seahorse turtle jelly ray puffy。**帽子** straw flower party chef goggle santa pirate crown。
### A（models2.js）提供模型
- `G.models.pets(mats)` 回传 {seahorse,turtle,jelly,ray,puffy} 五个 Group（直径约 .55，正面朝 -Z，可爱、轮廓分明；可动的部位用 name = 'finL'／'finR'／'tail' 的子物件，没有就省略）。
- `G.models.hats(mats)` 回传 8 顶帽子的 Group：原点是帽子底部中央，宽约 .5，要戴在螃蟹两根眼柄之间的头顶、从背后和正面都看得出是什么（goggle 是推到头顶的潜水镜）。
- `G.models.extraIcons` 不用做；图示由 D 画 SVG。
### B（world.js、crab.js、fx.js）
- whale 起飞点：路面上一圈会呼吸发光的水圈，有小鲸鱼尾巴或喷水柱招手，远远看得到、跟弹床分得开。
- 骑乘：aura state 多了 ride（剩余秒数，0＝没骑）。>0 时一只可爱版鲸鱼（可用 models.whale 缩小调整，宽约 2.6 公尺）从下方冲上来托住螃蟹，尾巴上下摆、身体随左右移动倾斜、尾端洒水；快结束（<1 秒）时下沉，结束后往旁边潜走。螃蟹站在牠背上（run.y 是螃蟹脚的高度）。不能挡住前方的空中珍珠。头顶的拱门、灯笼等大型布景会不会穿过镜头也请检查，必要时骑乘时淡出或略过。
- `w.setPet(type|null)`：伙伴跟在螃蟹侧后方 .9 公尺处漂浮（换道时稍微落后再跟上、狂潮时兴奋转圈、骑鲸鱼时一起上去、标题画面也在旁边）；`w.petPop(o)`：小河豚冲向障碍 o 的小动画。
- `crab.setHat(type|null)`：戴帽子，随身体晃动，缩壳滚动时缩小或收起，跳舞时跟著动。
- warmFx 要涵盖新东西。模型由 A 提供 G.models.pets／hats，还没好之前要能容忍不存在。
### C（audio.js）新音效
ride（鲸鱼叫＋往上冲的大场面）、rideend（下落）、petpop（小小的啵）、ach（成就解锁，比 mission 隆重）。audio.fever 之外不用新的配乐。
### D（ui.js、index.html）
- setSave 多收：pets[]、pet、hats[]、hat、starCount、total{}、ach[]（已达成 id）、daily:{done,stage}。回呼多了 daily()、buyPet(k)、pickPet(k|null)、buyHat(k)、pickHat(k|null)。
- 壳铺改成三个分页：壳／伙伴／帽子（帽子可用星星解锁的要显示「还差几颗星」）。任务画面多一个「成就」分页（G.ACHIEVE，进度＝total[key]／n，已达成打勾）。标题或地图放「每日挑战」入口（没完成时有提示点，显示今天的海域名称）。
- win／over 的 r.ach=[{name,text,prize}]：结算时跳出成就卡（on.sfx('ach')），不拖慢节奏。每日挑战（r.stage.daily）过关时 next 为 null，主按钮改成「回标题」，仍呼叫 on.next()。
- HUD：骑鲸鱼时（hud 的 ride 0–1 剩余比例，已传）显示剩余时间。

# 追加三（使用者原话："avoid unnecessary labels and descriptions. let the layout do the explaining"）
版面、图示、大小、颜色、动作自己说明；拿掉不必要的标签与说明文字。看得懂就不要写字。必要的文字：关卡名、按钮动词、价格、数字、第一次操作教学。图示按钮仍要有 aria-label。
