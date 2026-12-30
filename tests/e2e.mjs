// 蟹蟹你：真 Chrome 端到端回归测试（含原作 50 关／沙滩／头目／无尽／每日不受影响检查）
// 前置：先在 tools/ 执行 npm install（puppeteer-core）。
// 用法：node tests/e2e.mjs   （可用 CHROME_PATH 指定 Chrome/Chromium 执行档）
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'tools', 'package.json'));
const puppeteer = (await import(pathToFileURL(require.resolve('puppeteer-core')).href)).default;

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const executablePath = candidates.find(p => fs.existsSync(p));
assert(executablePath, '找不到 Chrome，请设 CHROME_PATH');

const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const p = path.resolve(root, '.' + (u === '/' ? '/index.html' : u));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/index.html`;

const browser = await puppeteer.launch({
  executablePath, headless: true,
  args: ['--no-proxy-server', '--use-angle=default', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const allErrors = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let passed = 0;

async function newSession({ viewport = { width: 1280, height: 720 }, save = null, lite = false } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.__ctx = ctx;
  await page.setViewport(viewport);
  const errs = [];
  page.on('pageerror', e => { errs.push('PAGEERR ' + e.message); console.log('PAGEERR', e.message); });
  page.on('console', m => { if (m.type() === 'error') { errs.push('CERR ' + m.text().slice(0, 240)); console.log('CERR', m.text().slice(0, 240)); } });
  const seed = { learned: true, runs: 5, pearls: 2000, open: 0, ...(lite ? { lite: true } : {}), ...(save || {}) };
  await page.evaluateOnNewDocument(s => { try { if (!localStorage.getItem('jieke.v1')) localStorage.setItem('jieke.v1', JSON.stringify(s)); } catch {} }, seed);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.addScriptTag({ path: path.join(root, 'tools', 'bot.js') });
  await page.waitForFunction(() => window.G && G.game && G.game.state === 'title' && !document.getElementById('s-title').hidden, { timeout: 90000 });
  await page.evaluate(() => XX.manual(true));
  page.__errs = errs;
  return page;
}
async function closeSession(page, name) {
  assert.equal(page.__errs.length, 0, `${name} 发生浏览器错误：${page.__errs.join('\n')}`);
  allErrors.push(...page.__errs);
  await page.close();
  if (page.__ctx) await page.__ctx.close();
  passed++;
  console.log(`PASS [${passed}] ${name}`);
}
const shot = (page, file) => page.screenshot({ path: path.join(outDir, file) });
const key = (page, code) => page.evaluate(c => window.dispatchEvent(new KeyboardEvent('keydown', { code: c, key: c.replace('Key', ''), bubbles: true })), code);

async function tickUntilWin(page) {
  for (let chunk = 0; chunk < 150; chunk++) {
    const st = await page.evaluate(() => {
      const g = G.game;
      for (let i = 0; i < 180 && g.state === 'run'; i++) { BOT.tick(g.run, 1 / 60); g.tick(1 / 60); }
      g.draw();
      return g.state;
    });
    if (st !== 'run') break;
    await sleep(15);
  }
  for (let chunk = 0; chunk < 25; chunk++) {
    const st = await page.evaluate(() => {
      const g = G.game;
      for (let i = 0; i < 60 && g.state === 'won'; i++) g.tick(1 / 60);
      return g.state;
    });
    if (st === 'win') break;
    await sleep(10);
  }
  assert.equal(await page.evaluate(() => G.game.state), 'win');
  await sleep(1500);
  await page.evaluate(() => G.game.draw());
}

try {
  // 1. 标题、五站直达、键盘操作、暂停与静音、原作锁关不被破坏
  {
    const p = await newSession();
    const t = await p.evaluate(() => ({
      h1: document.querySelector('h1').getAttribute('aria-label'), spans: document.querySelectorAll('h1 span').length,
      nextAt: document.getElementById('next-at').textContent, stops: [...document.querySelectorAll('.xx-stop')].map(b => b.dataset.id),
      nStages: G.STAGES.length, orig50: G.STAGES.slice(0, 50).every((s, i) => !s.xx && s.idx === i), chapters: G.CHAPTERS.length,
      origNext: G.STAGES.find(s => !s.xx && !(G.game.ui.save.stars[s.id] || [])[0]).id,
      sub: document.querySelector('.xx-sub').textContent,
    }));
    assert.equal(t.h1, '蟹蟹你'); assert.equal(t.spans, 3); assert.equal(t.nextAt, '11-1');
    assert.deepEqual(t.stops, ['11-1', '11-2', '11-3', '11-4', '11-5']);
    assert.equal(t.nStages, 55); assert.equal(t.orig50, true); assert.equal(t.chapters, 11); assert.equal(t.origNext, '1-1');
    assert.match(t.sub, /无尽/);
    for (let i = 0; i < 120; i++) await p.evaluate(() => { G.game.tick(1 / 60); }); await p.evaluate(() => G.game.draw());
    await shot(p, 'e2e-title.png');

    // 原作未过 1-1 时，原作 1-2 依然锁住；五站可以直接玩
    assert.equal(await p.evaluate(() => { G.game.play(G.stage('1-2')); return G.game.state; }), 'title');
    for (const [id, zoneId] of [['11-1', 'surf'], ['11-2', 'tide'], ['11-3', 'dune'], ['11-4', 'pier'], ['11-5', 'glow']]) {
      const r = await p.evaluate(id => {
        document.querySelector(`.xx-stop[data-id="${id}"]`).click();
        const g = G.game; for (let i = 0; i < 20; i++) g.tick(1 / 60); g.draw();
        return { state: g.state, stage: g.stage.id, zid: G.ZONES[g.run.zone].id, on: [...document.querySelectorAll('.xx-stop.on')].map(b => b.dataset.id), runStage: g.run.stage && g.run.stage.id };
      }, id);
      assert.equal(r.state, 'run'); assert.equal(r.stage, id); assert.equal(r.runStage, id); assert.equal(r.zid, zoneId); assert.deepEqual(r.on, [id]);
      await sleep(40);
    }

    // 键盘左右跳滚、Esc 暂停恢复、M 静音
    await p.evaluate(() => { XX.play('11-1'); for (let i = 0; i < 30; i++) G.game.tick(1 / 60); });
    const lane0 = await p.evaluate(() => G.game.run.lane);
    await key(p, 'ArrowLeft'); await p.evaluate(() => { for (let i = 0; i < 20; i++) G.game.tick(1 / 60); });
    assert.equal(await p.evaluate(() => G.game.run.lane), lane0 - 1);
    await p.evaluate(() => { G.game.run.lane = 1; for (let i = 0; i < 10; i++) G.game.tick(1 / 60); });
    await key(p, 'ArrowUp'); await p.evaluate(() => { for (let i = 0; i < 8; i++) G.game.tick(1 / 60); });
    assert.equal(await p.evaluate(() => G.game.run.ground), false);
    await p.evaluate(() => { for (let i = 0; i < 90; i++) G.game.tick(1 / 60); });
    await key(p, 'ArrowDown'); await p.evaluate(() => { for (let i = 0; i < 4; i++) G.game.tick(1 / 60); });
    assert.equal(await p.evaluate(() => G.game.run.roll > 0 || G.game.run.rolling), true);
    await key(p, 'Escape');
    assert.equal(await p.evaluate(() => G.game.state), 'pause');
    await key(p, 'Escape');
    assert.equal(await p.evaluate(() => G.game.state), 'run');
    const m0 = await p.evaluate(() => G.game.ui.save.muted);
    await key(p, 'KeyM');
    assert.equal(await p.evaluate(() => G.game.ui.save.muted), !m0);
    await key(p, 'KeyM');
    await closeSession(p, '标题、五站直达、键盘控制、原作锁关');
  }

  // 2. 地图第 11 章、11-1 完整过关→11-2 衔接→重玩→星星持久化且不开原作锁
  {
    const p = await newSession();
    await p.click('#b-map'); await sleep(120);
    assert.equal(await p.evaluate(() => G.game.state), 'map');
    await p.evaluate(() => G.game.ui.reveal(document.getElementById('n-11-1'), true));
    await sleep(350);
    await shot(p, 'e2e-map-ch11.png');
    await p.click('#n-11-3'); await sleep(60);
    assert.equal(await p.evaluate(() => G.game.ui.sel), 52);
    assert.equal(await p.evaluate(() => document.getElementById('b-play').disabled), false);
    await p.click('#b-play'); await sleep(60);
    assert.equal(await p.evaluate(() => [G.game.state, G.game.stage.id, G.game.run.stage.id].join('/')), 'run/11-3/11-3');

    // 从标题重来，完整跑 11-1
    await p.evaluate(() => G.game.toTitle());
    await p.click('#b-start');
    assert.equal(await p.evaluate(() => [G.game.state, G.game.stage.id].join('/')), 'run/11-1');
    await tickUntilWin(p);
    const win1 = await p.evaluate(() => ({
      title: document.getElementById('w-title').textContent, nextAria: document.getElementById('b-next').getAttribute('aria-label'),
      stars: G.game.result.stars, saved: JSON.parse(localStorage.getItem('jieke.v1')).stars['11-1'], origOpen: G.game.ui.save.open,
    }));
    assert.equal(win1.title, '上岸了！'); assert.equal(win1.nextAria, '下一关 11-2'); assert.equal(win1.saved[0], true); assert.equal(win1.origOpen, 0);
    await shot(p, 'e2e-win-11-1.png');

    // 地图节点画出星星后重开页面验证持久化
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.addScriptTag({ path: path.join(root, 'tools', 'bot.js') });
    await p.waitForFunction(() => window.G && G.game && G.game.state === 'title' && !document.getElementById('s-title').hidden, { timeout: 90000 });
    await p.evaluate(() => XX.manual(true));
    const after = await p.evaluate(() => ({ stage: G.game.stage.id, nextAt: document.getElementById('next-at').textContent, open: G.game.ui.save.open }));
    assert.deepEqual(after, { stage: '11-2', nextAt: '11-2', open: 0 });
    await p.click('#b-start');
    assert.equal(await p.evaluate(() => G.game.run.stage.id), '11-2');
    await p.click('#b-pause'); await sleep(40);
    await p.click('#b-home1'); await sleep(80);
    assert.equal(await p.evaluate(() => G.game.state), 'title');
    // 结算 11-2 画面再玩一次（again）
    await p.evaluate(() => { const g = G.game; g.play(G.stage('11-2')); g.run.won = true; g.victory('goal'); });
    await p.evaluate(() => { const g = G.game; for (let j = 0; j < 200 && g.state === 'won'; j++) g.tick(1 / 60); });
    await sleep(200);
    await p.click('#b-again2'); await sleep(60);
    assert.equal(await p.evaluate(() => [G.game.state, G.game.stage.id, G.game.run.won].join('/')), 'run/11-2/false');
    await closeSession(p, '地图第 11 章、11-1 过关、星星持久化、原作 open 不变、下一关与重玩');
  }

  // 3. 11-5 最终站结算与回标题（不进入无尽）
  {
    const p = await newSession();
    await p.evaluate(() => { G.game.play(G.stage('11-5')); });
    await tickUntilWin(p);
    const w = await p.evaluate(() => ({ title: document.getElementById('w-title').textContent, aria: document.getElementById('b-next').getAttribute('aria-label'), kids: document.getElementById('b-next').childElementCount, svg: document.querySelectorAll('#b-next svg').length }));
    assert.equal(w.title, '蟹蟹你！'); assert.equal(w.aria, '回标题'); assert.ok(w.svg >= 1, '11-5 b-next 有 home 图示');
    await shot(p, 'e2e-win-11-5.png');
    await p.click('#b-next'); await sleep(100);
    const home = await p.evaluate(() => ({ state: G.game.state, xx: G.game.stage.xx, h1: document.querySelector('h1').getAttribute('aria-label') }));
    assert.deepEqual(home, { state: 'title', xx: true, h1: '蟹蟹你' });
    await closeSession(p, '11-5 终点「蟹蟹你！」与回标题');
  }

  // 4. 原作回归：1-1 海底、9-1 原作金沙滩、10-5 章鱼王、无尽模式、每日挑战（含抽到新海岸区的日期）
  {
    const fullStars = {};
    for (let c = 1; c <= 10; c++) for (let n = 1; n <= 5; n++) { const id = `${c}-${n}`; if (id !== '10-5') fullStars[id] = [true, false, false]; }
    const p = await newSession({ save: { stars: fullStars } });

    await p.evaluate(() => { G.game.play(G.stage('1-1')); for (let i = 0; i < 150; i++) { BOT.tick(G.game.run, 1 / 60); G.game.tick(1 / 60); } G.game.draw(); });
    let r = await p.evaluate(() => ({ id: G.game.stage.id, zid: G.ZONES[G.game.run.zone].id, szone: G.game.stage.zone, bio: G.XX.uBio.value, mir: G.XX.uMirror.value }));
    assert.equal(r.id, '1-1'); assert.ok(r.szone < 10); assert.ok(r.bio < 0.01 && r.mir < 0.01, '海底关卡不残留海岸 uniform');
    await shot(p, 'e2e-orig-1-1.png');
    await sleep(60);

    await p.evaluate(() => { G.game.toTitle(); G.game.play(G.stage('9-1')); for (let i = 0; i < 180; i++) { BOT.tick(G.game.run, 1 / 60); G.game.tick(1 / 60); } G.game.draw(); });
    r = await p.evaluate(() => ({ zid: G.ZONES[G.game.run.zone].id, stageZone: G.ZONES[G.game.stage.zone].id }));
    assert.equal(r.stageZone, 'beach'); assert.equal(r.zid, 'beach');
    await shot(p, 'e2e-orig-9-1.png');
    await sleep(60);

    await p.evaluate(() => { G.game.toTitle(); G.game.play(G.stage('10-5')); for (let i = 0; i < 150; i++) { G.game.run.hpBoss = Math.max(1, G.game.run.hpBoss); BOT.tick(G.game.run, 1 / 60); G.game.tick(1 / 60); } G.game.draw(); });
    assert.equal(await p.evaluate(() => [G.game.stage.id, G.game.stage.boss, G.game.state].join('/')), '10-5/true/run');
    await shot(p, 'e2e-orig-10-5.png');
    await sleep(60);

    await p.evaluate(() => { G.game.toTitle(); G.game.play(null); for (let i = 0; i < 400; i++) { BOT.tick(G.game.run, 1 / 60); G.game.tick(1 / 60); } G.game.draw(); });
    r = await p.evaluate(() => ({ st: G.game.stage, state: G.game.state, zone: G.game.run.zone, inEndless: G.CFG.ENDLESS.includes(G.game.run.zone), endlessMax: Math.max(...G.CFG.ENDLESS) }));
    assert.equal(r.st, null); assert.ok(r.inEndless, '无尽模式海域来自 CFG.ENDLESS'); assert.ok(r.endlessMax >= 14, '无尽池包含海岸新区');
    await sleep(60);

    const days = await p.evaluate(() => {
      const found = { newZone: null, oldZone: null };
      for (let d = 1; d <= 80 && (!found.newZone || !found.oldZone); d++) {
        const s = `2026-12-${String(d).padStart(2, '0')}`;
        const st = G.dailyStage(s); if (st.zone >= 10 && !found.newZone) found.newZone = s; if (st.zone < 10 && !found.oldZone) found.oldZone = s;
      }
      return found;
    });
    for (const d of [days.oldZone, days.newZone].filter(Boolean)) {
      await p.evaluate(d => { G.game.toTitle(); G.game.play(G.dailyStage(d)); for (let i = 0; i < 180; i++) { BOT.tick(G.game.run, 1 / 60); G.game.tick(1 / 60); } G.game.draw(); }, d);
      r = await p.evaluate(() => ({ daily: G.game.stage.daily, state: G.game.state, zid: G.ZONES[G.game.run.zone].id }));
      assert.equal(r.daily, true); assert.ok(['run', 'dying'].includes(r.state), `daily ${d} state ${r.state}`);
      await sleep(60);
    }
    assert.deepEqual(await p.evaluate(() => G.ZONES.map(z => z.id)),
      ['reef', 'wreck', 'night', 'bone', 'ice', 'vent', 'palace', 'bloom', 'beach', 'dusk', 'surf', 'tide', 'dune', 'pier', 'glow'], 'G.ZONES id 表不可被游戏过程污染');
    await closeSession(p, '原作海底／金沙滩／章鱼王／无尽／每日挑战回归');
  }

  // 5. 轻量模式（lite=true 不走后制）与手机三种版面
  {
    const p = await newSession({ lite: true });
    assert.equal(await p.evaluate(() => G.game.post), null);
    await p.evaluate(() => { G.game.play(G.stage('11-5')); for (let i = 0; i < 120; i++) { BOT.tick(G.game.run, 1 / 60); G.game.tick(1 / 60); } G.game.draw(); });
    assert.equal(await p.evaluate(() => G.game.state), 'run');
    await closeSession(p, '轻量模式 lite=true 11-5 渲染');
  }
  {
    const p = await newSession({ viewport: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } });
    await p.evaluate(() => { for (let i = 0; i < 120; i++) G.game.tick(1 / 60); G.game.draw(); });
    await sleep(200);
    await shot(p, 'e2e-mobile-title.png');
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    assert.equal(overflow, false);
    await closeSession(p, '手机直向 390×844 标题版面');
  }
  {
    const p = await newSession({ viewport: { width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } });
    await p.evaluate(() => { for (let i = 0; i < 120; i++) G.game.tick(1 / 60); G.game.draw(); });
    await sleep(200);
    await shot(p, 'e2e-mobile-land-title.png');
    await closeSession(p, '手机横向 844×390 标题版面');
  }

  console.log(`\nALL E2E PASSED (${passed} groups), browser errors: ${allErrors.length}`);
} finally {
  await browser.close();
  srv.close();
}
