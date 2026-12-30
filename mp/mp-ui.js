'use strict';

const HEAT = ['#bff5ea', '#bff5ea', '#8ff5e4', '#a8f08a', '#ffe06a', '#ffb93a', '#ff9147', '#ff7469', '#ff7fc0'];
const CAUSE = {
  J: '脚没抬高，绊了一大跤', R: '忘了缩头，撞个正着', X: '一头撞上去，眼冒金星', L: '跟船底硬碰硬，船底赢了',
  gap: '一脚踩空，掉进海沟', wall: '忘了转弯，一路冲回海里', bump: '左摇右晃，被大浪追上',
};
const HINT_WORD = { lane: '左右滑 · 换道', jump: '向上滑 · 跳', roll: '向下滑 · 缩壳滚', turn: '左右滑 · 转弯' };
const POW_LABEL = { ride: '骑鲸鱼', magnet: '吸珠贝', double: '双倍海星', bubble: '泡泡盾', slow: '慢慢沙漏', fever: '狂潮' };
const POW_COLOR = { ride: '#4f8fe0', magnet: '#ff5f8f', double: '#ffc21a', bubble: '#6fe3ff', slow: '#b48bff', fever: '#ff6a2c' };
const SHELL_EMOJI = { teapot: '🫖', conch: '🐚', float: '🎈', bell: '🔔', can: '🥤', drum: '🥁', lamp: '🏮', ingot: '💰' };

const num = n => {
  const s = String(Math.max(0, Math.floor(n || 0)));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};
const pct = k => Math.round(Math.min(1, Math.max(0, k || 0)) * 100);

function goalsView(s, got) {
  return (s.goals || []).map((g, i) => ({
    k: g.k, text: G.goalText(g), n: g.n || 0, got: !!(got && got[i]),
  }));
}

class MpUI {
  constructor(on = {}) {
    this.on = on;
    this.name = 'load';
    this.sel = 0;
    this.tabName = 'shells';
    this.mapCh = 10;
    this.questTab = 'missions';
    this.nodes = [];
    this.chaps = [];
    this.at = null;
    this.overHasStage = false;
    this._timers = new Set();
    this._pops = [];
    this._popId = 1;
    this._hudLastAt = 0;
    this._hudKey = '';
    this._gain = '';
    this._purseAdd = 0;
    this._purseT = 0;
    this._bangOn = false;
    this._introOn = false;
    this.save = {
      pearls: 0, owned: ['teapot'], sel: 'teapot', muted: false, stars: {}, bestStage: {},
      missions: [], up: {}, gift: null, next: '11-1', open: 0, pets: [], hats: [], total: {}, ach: [],
      pet: '', hat: '', best: 0, bestDist: 0, runs: 0, starCount: 0,
    };
    this.call = (k, ...a) => { if (this.on[k]) this.on[k](...a); };
  }

  emit(patch) {
    try { if (typeof globalThis.__xxUiSink === 'function') globalThis.__xxUiSink(patch); } catch (e) {}
  }

  later(ms, fn) {
    const t = setTimeout(() => { this._timers.delete(t); fn(); }, ms);
    this._timers.add(t);
    return t;
  }

  laterClear(t) {
    if (t) { clearTimeout(t); this._timers.delete(t); }
  }

  dispose() {
    for (const t of this._timers) clearTimeout(t);
    this._timers.clear();
    this.on = {};
  }

  load(p) {
    this.emit({ loadPct: Math.round(Math.max(0, Math.min(1, p)) * 100) });
  }

  fail(msg) {
    this.emit({ screen: 'load', loadFail: String(msg || '加载失败'), loadPct: 100 });
  }

  setIcons() {}

  setMuted(m) { this.save.muted = !!m; }

  show(name) {
    const was = this.name;
    this.name = name;
    if (name === 'run') {
      if (was !== 'pause') this.wipe();
      this.emit({ screen: 'run', intro: null, bang: null, toastOn: false, pops: [], hintText: '' });
      return;
    }
    const patch = { screen: name };
    if (name === 'map') {
      if (was !== 'map') {
        this.sel = this.pickInitial();
        this.mapCh = (G.STAGES[this.sel] || G.STAGES[0]).ch;
      }
      this.rebuildMap(patch);
    } else if (name === 'shop') {
      this.rebuildShop(patch);
    } else if (name === 'quest') {
      this.rebuildQuest(patch);
    }
    this.emit(patch);
  }

  pickInitial() {
    const v = this.save;
    if (this.at != null && (this.at >= 50 || this.at <= v.open)) return this.at;
    const next = G.STAGES.findIndex(s => s.xx && s.id === v.next);
    if (next >= 0) return next;
    const rec = G.STAGES.find(s => s.xx && !((v.stars[s.id] || [])[0]));
    return rec ? rec.idx : 50;
  }

  setSave(s) {
    const v = this.save = { ...this.save, ...s };
    for (const [k, d] of [['stars', {}], ['bestStage', {}], ['up', {}], ['missions', []], ['pets', []], ['hats', []], ['total', {}], ['ach', []], ['owned', ['teapot']]]) if (!v[k]) v[k] = d;
    if (v.next === undefined || v.next === null) v.next = '11-1';
    if (!(v.open >= 0)) v.open = 0;
    v.starCount = G.starCount(v.stars);

    const rec = G.STAGES.find(st => st.xx && !((v.stars[st.id] || [])[0])) || G.stage('11-1');
    const startSt = G.stage(v.next && v.next.indexOf('11-') === 0 ? v.next : '') || rec;
    const coastSt = (G.game && G.game.stage && G.game.stage.xx) ? G.game.stage : startSt;

    const items = Object.values(v.missions || {}).filter(m => m && typeof m === 'object').slice(0, 3);
    const affShell = Object.entries(G.SHELLS).some(([t, i]) => i.price && !v.owned.includes(t) && i.price <= v.pearls);
    const affPet = Object.entries(G.PETS).some(([t, i]) => !v.pets.includes(t) && i.price <= v.pearls);
    const affHat = Object.entries(G.HATS).some(([t, i]) => i.price && !v.hats.includes(t) && i.price <= v.pearls);

    const saveView = {
      pearls: v.pearls,
      pearlsText: num(v.pearls),
      starCount: v.starCount,
      muted: !!v.muted,
      nextId: coastSt ? coastSt.id : '11-1',
      nextName: coastSt ? coastSt.name : '破浪上岸',
      bestText: num(v.best),
      hasBest: v.best > 0,
      bestDistText: num(v.bestDist || 0) + ' m',
      gift: v.gift ? { pearlsText: '+' + num(v.gift.pearls), day: v.gift.day } : null,
      shopDot: affShell || affPet || affHat,
      questDot: Object.keys(G.UPGRADES).some(k => (v.up[k] || 0) < G.UP_MAX && G.upPrice(v.up[k] || 0) <= v.pearls),
      mapDot: !!(v.daily && v.daily.stage && !v.daily.done && v.open >= 1),
    };

    const patch = { saveView };
    if (this.name === 'shop') this.rebuildShop(patch);
    if (this.name === 'map') this.rebuildMap(patch);
    if (this.name === 'quest') this.rebuildQuest(patch);
    this.emit(patch);
  }

  claim() { this.call('claim'); }

  // ───────── HUD：每帧会被呼叫，这里限频到 10Hz，只有面板开着才推送 ─────────
  hud(h) {
    if (this.name !== 'run') return;
    const now = Date.now();
    if (now - this._hudLastAt < 100) return;
    this._hudLastAt = now;

    const goal = h.goal, boss = h.boss;
    const mode = goal ? 'stage' : boss ? 'boss' : 'endless';
    const m = h.mult || 1, more = Math.round((h.rate || m) / m), fever = h.fever || 0;
    const g = fever > 0 ? fever : h.gauge || 0;
    const prog = goal ? pct(goal.have / goal.len) : 0;
    const danger = Math.round((h.danger || 0) * 20) / 20;
    const shellType = h.shell || 'bare';
    const shellInfo = G.SHELLS[shellType];
    const P = h.ride > 0 ? [{ type: 'ride', k: h.ride }, ...(h.pows || [])] : (h.pows || []);
    const letters = h.letters || null;

    const zoneLen = (G.CFG && G.CFG.ZONE_LEN) || 480;
    const zonePct = mode === 'endless' ? pct((((h.along || h.dist || 0) % zoneLen) + zoneLen) % zoneLen / zoneLen) : 0;

    const key = [
      Math.floor(h.score), Math.floor(h.dist), h.pearls, prog, boss ? boss.hp : -1, m, more,
      Math.round(g * 50), mode, shellType, h.hp, Math.round((h.dash || 0) * 30),
      danger * 20, fever > 0, P.map(p => p.type).join(','), letters ? letters.join('') : 'none', h.chests || 0,
      Math.floor(h.bestDist || 0), h.zone || 0, mode === 'endless' ? zonePct : -1,
    ].join('|');

    const pows = P.map(p => ({
      type: p.type,
      name: POW_LABEL[p.type] || p.type,
      color: POW_COLOR[p.type] || '#8fd0ff',
      k: Math.round(p.k * 50) / 50,
    }));
    const letterOn = [0, 1, 2, 3].map(i => !!(letters && (letters[i] === true || Number(letters[i]) === 1)));
    const endlessList = (G.CFG && G.CFG.ENDLESS) || [];
    const zi = endlessList.indexOf(h.zone);
    const zCur = mode === 'endless' && G.ZONES && G.ZONES[h.zone] ? G.ZONES[h.zone] : null;
    const zNextIdx = zi >= 0 && endlessList.length ? endlessList[(zi + 1) % endlessList.length] : -1;
    const zNext = mode === 'endless' && G.ZONES && G.ZONES[zNextIdx] ? G.ZONES[zNextIdx] : null;

    const hud = {
      scoreText: num(h.score),
      mode,
      distText: num(h.dist) + ' m',
      bestDistText: num(h.bestDist || 0),
      zoneName: zCur ? zCur.name : '',
      nextZoneName: zNext ? zNext.name : '',
      zonePct,
      progPct: prog,
      close: prog > 85,
      bossHp: boss ? boss.hp : 0,
      bossMax: boss ? boss.max : 0,
      bossPct: boss && boss.max ? pct(boss.hp / boss.max) : 0,
      pearlsText: num(h.pearls),
      multShow: m >= 2,
      multText: '×' + m,
      multColor: HEAT[Math.min(8, m)],
      moreText: more > 1 ? '×' + more : '',
      chainPct: Math.round((h.chain || 0) * 40) / 40 * 100,
      gaugePct: Math.round(g * 60) / 60 * 100,
      feverOn: fever > 0,
      gaugeNear: fever <= 0 && g >= 0.8,
      pows,
      lettersShow: !!letters,
      letters: G.WORD.map((c, i) => ({ c, on: letterOn[i] })),
      chests: h.chests || 0,
      shellName: shellInfo ? shellInfo.name : '没有壳',
      shellTag: shellInfo ? shellInfo.tag : '无壳分数 ×2',
      shellIcon: SHELL_EMOJI[shellType] || '🦀',
      isBare: !shellInfo,
      isBell: shellType === 'bell',
      hpPips: [0, 1, 2].map(i => i < (h.hp || 0)),
      isCan: shellType === 'can',
      fuelPct: Math.round((h.dash || 0) * 60) / 60 * 100,
      dangerOpacity: (danger * 0.42).toFixed(3),
      dangerHot: danger > 0.5,
    };

    const patch = {};
    if (key !== this._hudKey) { this._hudKey = key; patch.hud = hud; }
    if (this._purseAdd > 0 || this._gain) {
      patch.purseAdd = this._purseAdd > 0 ? '+' + this._purseAdd : '';
      patch.gainText = this._gain || '';
      this._purseAdd = 0; this._gain = '';
    }
    if (Object.keys(patch).length) this.emit(patch);
  }

  purse(n = 1) {
    if (n >= 5) { this._purseAdd += n; }
  }

  gain(text) { if (text) this._gain = text; }

  toast(title, sub) {
    clearTimeout(this._toastT);
    this.emit({ toastOn: true, toast: { title: String(title || ''), sub: String(sub || '') } });
    this._toastT = this.later(2200, () => { this._toastT = null; this.emit({ toastOn: false }); });
  }

  pop(text, kind = 'info') {
    const id = this._popId++;
    this._pops = [...this._pops.slice(-2), { id, text: String(text), kind }];
    this.emit({ pops: this._pops });
    this.later(1700, () => {
      this._pops = this._pops.filter(p => p.id !== id);
      this.emit({ pops: this._pops });
    });
  }

  flash(color) {
    const now = Date.now();
    if (now - (this._flashAt || 0) < 350) return;
    this._flashAt = now;
    this.emit({ flashColor: color || '#fff', flashOn: true });
    this.later(200, () => this.emit({ flashOn: false }));
  }

  intro(s) {
    clearTimeout(this._introT);
    if (!s) {
      this._introOn = false;
      this.emit({ intro: null });
      return;
    }
    const got = this.save.stars[s.id] || [];
    this._introOn = true;
    this.emit({
      intro: {
        id: s.daily ? '' : s.id,
        name: s.daily ? G.ZONES[s.zone].name : s.name,
        zoneName: G.ZONES[s.zone].name,
        boss: !!s.boss,
        goals: goalsView(s, got),
        news: s.news && !got[0] ? s.news : '',
      },
    });
    this._introT = this.later(2400, () => { this._introT = null; this._introOn = false; this.emit({ intro: null }); });
  }

  bang(text, sub = '', kind = 'goal') {
    if (kind === 'combo' && (this._bangKind && this._bangKind !== 'combo' || this._introOn)) return;
    this.intro(null);
    clearTimeout(this._bangT);
    this._bangOn = true;
    this._bangKind = kind;
    const hold = kind === 'combo' ? 620 : 1350;
    this.emit({ bang: { text: String(text), sub: String(sub || ''), kind, hold } });
    this._bangT = this.later(hold, () => { this._bangT = null; this._bangOn = false; this._bangKind = ''; this.emit({ bang: null }); });
  }

  hint(key, dirs = []) {
    const id = key ? key + ':' + dirs.join(',') : '';
    if (this._hintId === id) return;
    this._hintId = id;
    this.emit({ hintText: key ? (HINT_WORD[key] || '滑动屏幕') : '' });
  }

  wipe() {
    clearTimeout(this._bangT); this._bangT = null; this._bangOn = false; this._bangKind = '';
    this._pops = [];
  }

  sfx(n, a) { this.call('sfx', n, a); }

  // ───────── 壳铺 ─────────
  setShopTab(tab) {
    if (!['shells', 'pets', 'hats'].includes(tab)) return;
    this.tabName = tab;
    this.call('click');
    const patch = {};
    this.rebuildShop(patch);
    this.emit(patch);
  }

  shopItemAction(kind, key) {
    if (this.name !== 'shop') return;
    const v = this.save;
    if (kind === 'shell') {
      const s = G.SHELLS[key]; if (!s) return;
      const own = v.owned.includes(key);
      if (own && v.sel === key) return;
      if (own || v.pearls >= s.price) { this.call('click'); this.call(own ? 'pick' : 'buy', key); }
      else { this.pop(`还差 ${num(s.price - v.pearls)} 颗珍珠`, 'bad'); this.call('sfx', 'no'); }
    } else if (kind === 'pet') {
      const s = G.PETS[key]; if (!s) return;
      const own = v.pets.includes(key);
      if (own) { this.call('click'); this.call('pickPet', v.pet === key ? null : key); }
      else if (v.pearls >= s.price) { this.call('click'); this.call('buyPet', key); }
      else { this.pop(`还差 ${num(s.price - v.pearls)} 颗珍珠`, 'bad'); this.call('sfx', 'no'); }
    } else if (kind === 'hat') {
      const s = G.HATS[key]; if (!s) return;
      const own = G.hatOpen(key, v);
      if (own) { this.call('click'); this.call('pickHat', v.hat === key ? null : key); }
      else if (s.stars) { this.pop(`再拿 ${Math.max(0, s.stars - v.starCount)} 颗星解锁`, 'info'); this.call('sfx', 'no'); }
      else if (v.pearls >= s.price) { this.call('click'); this.call('buyHat', key); }
      else { this.pop(`还差 ${num(s.price - v.pearls)} 颗珍珠`, 'bad'); this.call('sfx', 'no'); }
    }
  }

  rebuildShop(patch) {
    const v = this.save, tab = this.tabName;
    const items = [];
    if (tab === 'shells') {
      for (const [k, s] of Object.entries(G.SHELLS)) {
        const own = v.owned.includes(k), sel = v.sel === k;
        items.push({
          key: k, kind: 'shell', name: s.name, tag: s.tag, desc: s.desc, icon: SHELL_EMOJI[k] || '🐚',
          own, sel, price: s.price, priceText: num(s.price), poor: !own && v.pearls < s.price,
          btnText: sel ? '正背着' : own ? '换上' : num(s.price), starCost: 0,
        });
      }
    } else if (tab === 'pets') {
      for (const [k, s] of Object.entries(G.PETS)) {
        const own = v.pets.includes(k), sel = v.pet === k;
        items.push({
          key: k, kind: 'pet', name: s.name, tag: s.tag, desc: s.desc, icon: '🐠',
          own, sel, price: s.price, priceText: num(s.price), poor: !own && v.pearls < s.price,
          btnText: sel ? '跟着你' : own ? '带上' : num(s.price), starCost: 0,
        });
      }
    } else {
      for (const [k, s] of Object.entries(G.HATS)) {
        const own = G.hatOpen(k, v), sel = v.hat === k;
        items.push({
          key: k, kind: 'hat', name: s.name, tag: s.stars ? '集星送' : '装饰', desc: s.stars ? `集满 ${s.stars} 颗星自动获得` : '给螃蟹戴上，纯好看',
          icon: '🎩', own, sel, price: s.price || 0, priceText: s.price ? num(s.price) : '', poor: !own && !!s.stars || (!own && v.pearls < (s.price || 0)),
          btnText: sel ? '戴着呢' : own ? '戴上' : s.stars ? `${s.stars} 星` : num(s.price), starCost: s.stars || 0,
        });
      }
    }
    patch.shopView = {
      tab, pearlsText: num(v.pearls), selName: (G.SHELLS[v.sel] || {}).name || '',
      items,
      tabs: [
        { key: 'shells', label: '壳', on: tab === 'shells' },
        { key: 'pets', label: '伙伴', on: tab === 'pets' },
        { key: 'hats', label: '帽子', on: tab === 'hats' },
      ],
    };
  }

  // ───────── 地图 ─────────
  setMapChapter(ch) {
    ch = Math.max(0, Math.min(G.CHAPTERS.length - 1, ch | 0));
    this.mapCh = ch;
    const list = G.STAGES.map((s, idx) => ({ s, idx })).filter(x => x.s.ch === ch);
    const cur = list.find(x => x.idx === this.sel) || list.find(x => x.s.xx || x.idx <= this.save.open) || list[0];
    if (cur) this.sel = cur.idx;
    const patch = {};
    this.rebuildMap(patch);
    this.emit(patch);
  }

  pick(i, focus, quiet) {
    const s = G.STAGES[i];
    if (!s) return;
    this.sel = i;
    if (this.mapCh !== s.ch) this.mapCh = s.ch;
    if (!quiet) this.call('click');
    const patch = {};
    this.rebuildMap(patch);
    this.emit(patch);
  }

  tapNode(i) {
    if (this.name !== 'map') return;
    if (this.sel === i) { this.go(); return; }
    this.pick(i);
  }

  drawMap() {
    const patch = {};
    this.rebuildMap(patch);
    this.emit(patch);
  }

  go() {
    const s = G.STAGES[this.sel];
    if (!s) return;
    if (!s.xx && s.idx > this.save.open) { this.call('click'); this.call('sfx', 'no'); return; }
    this.call('click');
    this.call('play', s.id);
  }

  openDaily() {
    if (this.name !== 'map') return;
    this.call('daily');
  }

  rebuildMap(patch) {
    const v = this.save, chIdx = this.mapCh;
    let totalStars = 0;
    const chapters = G.CHAPTERS.map((c, i) => {
      const all = G.STAGES.filter(s => s.ch === i);
      let gotN = 0;
      for (const s of all) gotN += (v.stars[s.id] || []).filter(Boolean).length;
      totalStars += gotN;
      const lockedCh = all.length > 0 && all[0].idx > v.open && !all[0].xx;
      return { i, n: c.n, name: c.name, on: i === chIdx, starsText: lockedCh ? '未解锁' : `${gotN}/${all.length * 3}`, locked: lockedCh };
    });

    const nodes = G.STAGES.map((s, idx) => ({ s, idx })).filter(x => x.s.ch === chIdx).map(({ s, idx }) => {
      const got = v.stars[s.id] || [], shut = !s.xx && s.idx > v.open;
      return {
        idx, id: s.id, n: s.n, name: s.name, sel: idx === this.sel, shut,
        isNext: v.next === s.id, boss: !!s.boss, xx: !!s.xx,
        star1: !shut && !!got[0], star2: !shut && !!got[1], star3: !shut && !!got[2],
        nStars: shut ? 0 : got.filter(Boolean).length,
      };
    });

    const s = G.STAGES[this.sel] || G.STAGES[50], idx = s.idx;
    const got = v.stars[s.id] || [];
    const shut = !s.xx && s.idx > v.open;
    const z = G.ZONES[s.zone];
    const detail = {
      id: s.daily ? '每日挑战' : s.id,
      name: s.name,
      zoneName: z.name,
      xx: !!s.xx,
      boss: !!s.boss,
      shut,
      nextOpenId: (G.STAGES[v.open] || G.STAGES[0]).id,
      playBtnLabel: shut ? '先过 ' + (G.STAGES[v.open] || G.STAGES[0]).id : (s.xx ? '出发 ' + s.id : '开跑 ' + s.id),
      stars: [0, 1, 2].map(i => !!got[i]),
      goals: goalsView(s, got),
      news: s.news && !got[0] ? s.news : '',
      bestText: v.bestStage[s.id] ? num(v.bestStage[s.id]) : '',
      prizeText: num(s.prize),
      bg: z.land ? `linear-gradient(180deg, ${z.skyA}, ${z.skyB})` : `linear-gradient(180deg, ${z.top}, ${z.mid}, ${z.deep})`,
    };

    const d = v.daily, daySt = d && d.stage;
    patch.mapView = {
      chapters,
      curCh: chIdx,
      curChAnchor: 'chap-' + chIdx,
      curChName: (G.CHAPTERS[chIdx] || G.CHAPTERS[0]).name,
      nodes,
      detail,
      totalStars: G.starCount(v.stars),
      allStarsMax: G.STAGES.length * 3,
      daily: daySt && v.open >= 1 ? {
        zoneName: G.ZONES[daySt.zone].name, done: !!d.done, prizeText: num(daySt.prize),
      } : null,
    };
  }

  // ───────── 任务 / 强化 / 成就 ─────────
  setQuestTab(tab) {
    if (!['missions', 'up', 'ach'].includes(tab)) return;
    this.questTab = tab;
    this.call('click');
    const patch = {};
    this.rebuildQuest(patch);
    this.emit(patch);
  }

  upgrade(key) {
    if (this.name !== 'quest') return;
    const lv = this.save.up[key] || 0;
    if (lv >= G.UP_MAX) return;
    const cost = G.upPrice(lv);
    if (this.save.pearls < cost) { this.call('sfx', 'no'); return; }
    this.call('upgrade', key);
  }

  rebuildQuest(patch) {
    const v = this.save, tab = this.questTab;
    const missions = (v.missions || []).map(m => ({
      text: m.text, haveText: num(m.have), nText: num(m.n), pct: pct(m.have / m.n), prizeText: num(m.prize), done: false,
    }));
    const ups = Object.entries(G.UPGRADES).map(([k, u]) => {
      const lv = Math.min(G.UP_MAX, v.up[k] || 0), full = lv >= G.UP_MAX, cost = full ? 0 : G.upPrice(lv);
      return {
        key: k, name: u.name, desc: u.desc, lv, max: G.UP_MAX, full,
        nowText: u.at(lv).toFixed(1).replace(/\.0$/, '') + u.unit,
        nextText: full ? '' : u.at(lv + 1).toFixed(1).replace(/\.0$/, '') + u.unit,
        priceText: num(cost), poor: !full && v.pearls < cost, canUp: !full && v.pearls >= cost,
        pips: [0, 1, 2, 3, 4].map(i => i < lv),
      };
    });
    const ach = G.ACHIEVE.map(a => {
      const got = (v.ach || []).includes(a.id), have = Math.min(a.n, Math.floor((v.total || {})[a.key] || 0));
      return { id: a.id, name: a.name, text: a.text, got, haveText: num(have), nText: num(a.n), pct: pct(have / a.n), ratio: have / a.n, prizeText: num(a.prize) };
    }).sort((a, b) => (a.got - b.got) || (b.ratio - a.ratio));

    patch.questView = {
      tab,
      tabs: [
        { key: 'missions', label: '任务', on: tab === 'missions' },
        { key: 'up', label: '强化', on: tab === 'up' },
        { key: 'ach', label: '成就', on: tab === 'ach' },
      ],
      missions, ups, ach,
    };
  }

  // ───────── 结算 ─────────
  resultView(r) {
    const chests = (r.chests || []).map(c => ({ pearlsText: '+' + num(c.pearls), big: c.pearls >= 60 }));
    const missions = (r.missions || []).map(m => ({
      text: m.text, haveText: num(m.have), nText: num(m.n), done: !!m.done, prizeText: num(m.prize), pct: pct(m.have / m.n),
    }));
    const ach = (r.ach || []).slice(0, 3).map(a => ({ name: a.name, prizeText: '+' + num(a.prize) }));
    return {
      scoreText: num(r.score),
      bestText: num(r.best),
      isBest: !!r.isBest,
      showBest: !r.isBest && r.best > r.score,
      pearlsText: '+' + num(r.pearls || 0),
      multText: '×' + (r.topMult || 1),
      nearText: num(r.near),
      distText: num(r.dist) + ' m',
      bestDistText: num(r.bestDist || 0),
      isDistBest: !!r.isDistBest,
      far: !r.stage,
      prizeText: r.prize ? '+' + num(r.prize) : '',
      chests, chestTotal: (r.chests || []).reduce((a, c) => a + (c.pearls || 0), 0),
      missions, ach, newShell: r.newShell ? (G.SHELLS[r.newShell] || {}).name || '' : '',
    };
  }

  win(r) {
    const s = r.stage || G.STAGES[0], got = r.stars || [], old = r.old || [], n = [0, 1, 2].filter(i => got[i]).length;
    const next = r.next, isLast = !s.daily && s.idx === G.STAGES.length - 1;
    const title = s.xx
      ? (s.id === '11-5' ? '蟹蟹你！' : s.id === '11-1' ? '上岸了！' : '到下一站！')
      : (isLast ? '全部通关！' : s.id === '8-5' ? '跑出海面了！' : s.boss ? '章鱼王倒下了！' : n === 3 ? '三星过关！' : '过关！');
    const nextLabel = next ? next.id : s.xx ? '回标题' : s.daily ? '回标题' : '无尽模式';
    const base = this.resultView(r);
    this.at = s.daily ? null : (next && (next.xx || next.idx <= this.save.open) ? next.idx : s.idx);
    this.wipe();
    const win = {
      ...base,
      title,
      idText: s.daily ? G.ZONES[s.zone].name : `${s.id} ${s.name}`,
      starCount: n,
      starsArr: [0, 1, 2].map(i => i < n),
      goals: (s.goals || []).map((g, i) => ({ text: G.goalText(g), on: !!got[i], had: !!old[i] })),
      nextLabel,
      nextShowArrow: !!next,
      hasStage: !s.daily,
      homeLabel: s && !s.daily ? '关卡地图' : '回标题',
      gold: n === 3 || isLast,
    };
    this.name = 'win';
    this.emit({ screen: 'win', win, bang: null, intro: null });
  }

  over(r) {
    const s = r.stage, base = this.resultView(r);
    this.overAt = !!s;
    this.overHasStage = !!s;
    if (s) this.at = s.daily ? null : s.idx;
    this.wipe();
    const left = Math.max(0, Math.ceil(r.togo || 0)), len = r.len || 1;
    const over = {
      ...base,
      title: CAUSE[r.cause] || '被大浪卷走了',
      idText: s ? (s.daily ? '每日挑战' : `${s.id} ${s.name}`) : '无尽海岸',
      hasStage: !!s,
      isEndless: !s,
      isBoss: !!(s && s.boss),
      togoText: s ? (s.boss ? `章鱼王还剩 ${left} 格血` : `离终点还差 ${left} 米`) : '',
      togoPct: pct(Math.min(1, Math.max(0, 1 - left / len))),
      homeLabel: s ? '关卡地图' : '回标题',
    };
    this.name = 'over';
    this.emit({ screen: 'over', over, bang: null, intro: null });
  }
}

module.exports = { MpUI };
