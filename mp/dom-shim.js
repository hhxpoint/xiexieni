'use strict';

function installDom(opts) {
  const G = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;
  const W = Math.max(1, Math.round(opts.w || 375));
  const H = Math.max(1, Math.round(opts.h || 667));
  const gl = opts.gl;
  const wxApi = typeof wx !== 'undefined' ? wx : null;
  const timers = new Set();

  const winObj = {};
  const mirror = (k, v) => { try { winObj[k] = v; } catch (e) {} };
  const setGlobal = (k, v) => {
    mirror(k, v);
    try { G[k] = v; } catch (e) {}
    try { if (G[k] === v) return true; } catch (e) {}
    try { Object.defineProperty(G, k, { value: v, writable: true, configurable: true }); } catch (e) {}
    try { return G[k] === v; } catch (e) { return false; }
  };
  winObj.window = winObj; winObj.self = winObj; winObj.top = winObj; winObj.parent = winObj;

  setGlobal('window', G);
  setGlobal('self', G);
  setGlobal('top', G);
  setGlobal('parent', G);

  const nav = { userAgent: 'MiniProgram', deviceMemory: 2, maxTouchPoints: 5, platform: 'devtools', language: 'zh-CN', hardwareConcurrency: 4 };
  setGlobal('navigator', nav);
  try {
    nav.vibrate = p => {
      if (!wxApi || !wxApi.vibrateShort) return;
      try { wxApi.vibrateShort({ type: 'light', fail() {} }); } catch (e) {}
    };
  } catch (e) {}

  const screenObj = { width: W, height: H, availWidth: W, availHeight: H, orientation: { type: 'portrait-primary', angle: 0, addEventListener() {}, removeEventListener() {} } };
  setGlobal('screen', screenObj);
  setGlobal('innerWidth', W);
  setGlobal('innerHeight', H);
  setGlobal('devicePixelRatio', Math.min(2, opts.dpr || 1));
  const mm = q => ({
    matches: /pointer:\s*coarse/.test(q), media: String(q || ''), onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
  });
  setGlobal('matchMedia', mm);
  const loc = {
    href: 'https://xiexieni.local/' + (opts.stage ? '?stage=' + encodeURIComponent(opts.stage) : ''),
    origin: 'https://xiexieni.local', protocol: 'https:', host: 'xiexieni.local', hostname: 'xiexieni.local',
    pathname: '/', search: opts.stage ? '?stage=' + encodeURIComponent(opts.stage) : '', hash: '',
    reload() {}, assign() {}, replace() {}, toString() { return this.href; },
  };
  setGlobal('location', loc);

  class URLSearchParamsShim {
    constructor(init) {
      this._pairs = [];
      if (typeof init === 'string') {
        const s = init.replace(/^[?#]/, '');
        if (s) for (const part of s.split('&')) {
          if (!part) continue;
          const i = part.indexOf('=');
          const k = i < 0 ? part : part.slice(0, i), v = i < 0 ? '' : part.slice(i + 1);
          this._pairs.push([decodeURIComponent(k.replace(/\+/g, ' ')), decodeURIComponent(v.replace(/\+/g, ' '))]);
        }
      } else if (init && typeof init === 'object') {
        for (const k of Object.keys(init)) this._pairs.push([k, String(init[k])]);
      }
    }
    get(k) { for (const p of this._pairs) if (p[0] === k) return p[1]; return null; }
    has(k) { return this.get(k) !== null; }
    append(k, v) { this._pairs.push([String(k), String(v)]); }
    toString() { return this._pairs.map(p => encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1])).join('&'); }
  }
  setGlobal('URLSearchParams', URLSearchParamsShim);

  const memStore = Object.create(null);
  const lsObj = {
    getItem(k) {
      k = String(k);
      try {
        if (wxApi) {
          const v = wxApi.getStorageSync(k);
          if (v === '' || v === undefined || v === null) return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null;
          return typeof v === 'string' ? v : JSON.stringify(v);
        }
      } catch (e) {}
      return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null;
    },
    setItem(k, v) {
      k = String(k); v = String(v); memStore[k] = v;
      try { if (wxApi) wxApi.setStorageSync(k, v); } catch (e) {}
    },
    removeItem(k) {
      k = String(k); delete memStore[k];
      try { if (wxApi) wxApi.removeStorageSync(k); } catch (e) {}
    },
    clear() { for (const k of Object.keys(memStore)) delete memStore[k]; try { if (wxApi) wxApi.clearStorageSync(); } catch (e) {} },
  };
  setGlobal('localStorage', lsObj);

  if (!G.performance || typeof G.performance.now !== 'function') setGlobal('performance', { now: () => Date.now() });
  const rafFn = fn => opts.raf(fn);
  const cancelRafFn = id => opts.cancelRaf(id);
  const roFn = function () { return { observe() {}, unobserve() {}, disconnect() {} }; };
  setGlobal('requestAnimationFrame', rafFn);
  setGlobal('cancelAnimationFrame', cancelRafFn);
  setGlobal('ResizeObserver', roFn);

  const winListeners = Object.create(null);
  const docListeners = Object.create(null);
  const winAdd = (type, fn) => { (winListeners[type] = winListeners[type] || new Set()).add(fn); };
  const winRemove = (type, fn) => { if (winListeners[type]) winListeners[type].delete(fn); };
  setGlobal('addEventListener', winAdd);
  setGlobal('removeEventListener', winRemove);

  // ───────── WebAudio 包装 ─────────
  let wxAudio = null;
  let wxAudioTried = false;
  function rawAudio() {
    if (wxAudio || wxAudioTried) return wxAudio;
    wxAudioTried = true;
    try {
      if (wxApi && typeof wxApi.createWebAudioContext === 'function') wxAudio = wxApi.createWebAudioContext();
    } catch (e) { wxAudio = null; }
    return wxAudio;
  }

  function wrapParam(p, initVal = 0) {
    let fallback = initVal;
    const out = {};
    Object.defineProperty(out, 'value', {
      get() { try { return p ? p.value : fallback; } catch (e) { return fallback; } },
      set(v) { fallback = v; try { if (p) p.value = v; } catch (e) {} },
    });
    for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues']) {
      out[m] = (...a) => { try { if (p && typeof p[m] === 'function') p[m](...a); } catch (e) {} return out; };
    }
    Object.defineProperty(out, '__rawParam', { value: () => p });
    return out;
  }

  function dummyNode() {
    return {
      gain: wrapParam(null, 1), frequency: wrapParam(null, 440), Q: wrapParam(null, 1), detune: wrapParam(null, 0),
      delayTime: wrapParam(null, 0), pan: wrapParam(null, 0), playbackRate: wrapParam(null, 1),
      connect(d) { return d; }, disconnect() {}, start() {}, stop() {},
      type: 'sine', buffer: null, curve: null, loop: false,
    };
  }

  const nodeCache = new WeakMap();
  const paramCache = new WeakMap();
  function cachedParam(p, dv) {
    if (!p) return wrapParam(null, dv);
    try { if (paramCache.has(p)) return paramCache.get(p); } catch (e) {}
    const wp = wrapParam(p, dv);
    try { paramCache.set(p, wp); } catch (e) {}
    return wp;
  }
  function wrapNode(n) {
    if (!n) return dummyNode();
    try { if (nodeCache.has(n)) return nodeCache.get(n); } catch (e) {}
    const w = {};
    const prop = (name, def) => Object.defineProperty(w, name, {
      get() { try { return n[name] !== undefined ? n[name] : def; } catch (e) { return def; } },
      set(v) { try { n[name] = v; } catch (e) {} },
    });
    for (const [k, dv] of [['gain', 1], ['frequency', 440], ['Q', 1], ['detune', 0], ['delayTime', 0], ['pan', 0], ['playbackRate', 1]]) {
      let cachedP = null;
      Object.defineProperty(w, k, {
        get() { try { if (n[k]) return cachedP || (cachedP = cachedParam(n[k], dv)); } catch (e) {} return wrapParam(null, dv); },
      });
    }
    for (const k of ['type', 'buffer', 'curve', 'loop']) prop(k, k === 'loop' ? false : k === 'type' ? 'sine' : null);
    for (const m of ['start', 'stop']) w[m] = (...a) => { try { if (typeof n[m] === 'function') n[m](...a); } catch (e) {} };
    w.disconnect = (...a) => { try { if (typeof n.disconnect === 'function') n.disconnect(...a); } catch (e) {} };
    w.connect = (dest) => {
      let rawDest = dest;
      try {
        if (dest && typeof dest.__rawNode === 'function') rawDest = dest.__rawNode();
        else if (dest && typeof dest.__rawParam === 'function') rawDest = dest.__rawParam();
      } catch (e) { rawDest = null; }
      try { if (rawDest && typeof n.connect === 'function') n.connect(rawDest); } catch (e) {}
      return dest && typeof dest.connect === 'function' ? dest : w;
    };
    Object.defineProperty(w, '__rawNode', { value: () => n });
    try { nodeCache.set(n, w); } catch (e) {}
    return w;
  }

  let destWrap = null;
  class WrappedAudioContext {
    constructor() {
      this._c = rawAudio();
      if (!destWrap) destWrap = wrapNode(this._c.destination);
    }
    get currentTime() { try { return this._c.currentTime || 0; } catch (e) { return 0; } }
    get sampleRate() { try { return this._c.sampleRate || 44100; } catch (e) { return 44100; } }
    get state() { try { return this._c.state || 'running'; } catch (e) { return 'running'; } }
    get destination() { return destWrap; }
    resume() { try { const p = this._c.resume && this._c.resume(); return p && p.catch ? p.catch(() => {}) : Promise.resolve(); } catch (e) { return Promise.resolve(); } }
    suspend() { try { const p = this._c.suspend && this._c.suspend(); return p && p.catch ? p.catch(() => {}) : Promise.resolve(); } catch (e) { return Promise.resolve(); } }
    close() { try { if (this._c.close) this._c.close(); } catch (e) {} return Promise.resolve(); }
    createBuffer(ch, len, sr) {
      ch = Math.max(1, ch || 1); len = Math.max(1, len | 0); sr = sr || this.sampleRate || 32000;
      try { return this._c.createBuffer(ch, len, sr); } catch (e) {}
      const data = Array.from({ length: ch }, () => new Float32Array(len));
      return { numberOfChannels: ch, length: len, sampleRate: sr, duration: len / sr, getChannelData: i => data[Math.min(ch - 1, Math.max(0, i | 0))] };
    }
    _make(name, extraProps) {
      let node = null;
      try { if (typeof this._c[name] === 'function') node = this._c[name](); } catch (e) { node = null; }
      if (!node) { try { if (typeof this._c.createGain === 'function') node = this._c.createGain(); } catch (e) {} }
      const w = wrapNode(node || dummyNode());
      if (extraProps) for (const k of extraProps) if (!Object.getOwnPropertyDescriptor(w, k)) Object.defineProperty(w, k, { value: wrapParam(null, 0), writable: true });
      return w;
    }
    createGain() { return this._make('createGain'); }
    createBiquadFilter() { return this._make('createBiquadFilter'); }
    createOscillator() { return this._make('createOscillator'); }
    createBufferSource() { return this._make('createBufferSource'); }
    createWaveShaper() { return this._make('createWaveShaper'); }
    createConvolver() { return this._make('createConvolver'); }
    createDelay() { return this._make('createDelay'); }
    createStereoPanner() { return this._make('createStereoPanner'); }
    createDynamicsCompressor() { return this._make('createDynamicsCompressor'); }
    createPanner() { return this._make('createPanner'); }
  }

  const audioAvailable = !!rawAudio();
  let audioBufFn = null;
  if (audioAvailable) {
    setGlobal('AudioContext', WrappedAudioContext);
    setGlobal('webkitAudioContext', WrappedAudioContext);
    setGlobal('AudioBuffer', audioBufFn = function AudioBuffer(init) {
      const c = rawAudio();
      if (c) { try { return c.createBuffer(init.numberOfChannels || 1, init.length, init.sampleRate || 32000); } catch (e) {} }
      return new WrappedAudioContext().createBuffer(init.numberOfChannels || 1, init.length, init.sampleRate || 32000);
    });
  }

  // ───────── Canvas 2D 离屏与无操作兜底 ─────────
  function makeNoop2D() {
    const grad = { addColorStop() {} };
    return new Proxy({}, {
      get(t, k) {
        if (k in t) return t[k];
        if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') return () => grad;
        if (k === 'createPattern') return () => ({});
        if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w | 0) * (h | 0) * 4)), width: w | 0, height: h | 0 });
        if (k === 'measureText') return s => ({ width: String(s || '').length * 12 });
        if (k === 'isPointInPath') return () => false;
        return () => {};
      },
      set(t, k, v) { t[k] = v; return true; },
    });
  }

  function make2DCanvas(w = 300, h = 150) {
    let c = null;
    if (wxApi && typeof wxApi.createOffscreenCanvas === 'function') {
      try { c = wxApi.createOffscreenCanvas({ type: '2d', width: w, height: h }); } catch (e) { c = null; }
      if (c) {
        try { if (!c.getContext('2d')) c = null; } catch (e) { c = null; }
      }
    }
    if (!c) {
      return { width: w, height: h, style: {}, getContext: () => noopCtx, toDataURL: () => '', addEventListener() {}, removeEventListener() {} };
    }
    return c;
  }
  const noopCtx = makeNoop2D();

  // ───────── DOM 元素桩 ─────────
  function makeStyle() {
    const s = {};
    Object.defineProperty(s, 'setProperty', { value(k, v) { s[k] = v; } });
    Object.defineProperty(s, 'removeProperty', { value(k) { delete s[k]; } });
    Object.defineProperty(s, 'getPropertyValue', { value(k) { return s[k] || ''; } });
    return s;
  }

  function makeEl(tag = 'div') {
    const cls = new Set();
    const el = {
      tagName: String(tag).toUpperCase(), nodeType: 1, nodeName: String(tag).toUpperCase(),
      style: makeStyle(), dataset: {}, children: [], childNodes: [], childElementCount: 0,
      parentNode: null, parentElement: null, firstChild: null, lastChild: null, nextElementSibling: null, previousElementSibling: null,
      innerHTML: '', outerHTML: '<div></div>', textContent: '', innerText: '', className: '', id: '',
      hidden: false, disabled: false, inert: false, tabIndex: 0, value: '', checked: false, type: '',
      offsetTop: 0, offsetLeft: 0, offsetWidth: 0, offsetHeight: 0, clientWidth: 0, clientHeight: 0, scrollTop: 0,
      classList: {
        add(...a) { a.forEach(x => cls.add(x)); el.className = [...cls].join(' '); },
        remove(...a) { a.forEach(x => cls.delete(x)); el.className = [...cls].join(' '); },
        toggle(x, force) { const on = force === undefined ? !cls.has(x) : !!force; if (on) cls.add(x); else cls.delete(x); el.className = [...cls].join(' '); return on; },
        contains(x) { return cls.has(x); },
      },
      append() {}, prepend() {}, remove() {}, replaceWith() {},
      appendChild(c) { if (c) { el.children.push(c); el.childNodes.push(c); el.firstChild = el.children[0]; el.lastChild = el.children[el.children.length - 1]; el.childElementCount = el.children.length; c.parentNode = el; c.parentElement = el; } return c; },
      removeChild(c) { return c; },
      replaceChildren() { el.children.length = 0; el.childNodes.length = 0; el.childElementCount = 0; },
      setAttribute(k, v) { if (k === 'id') el.id = String(v); if (k === 'class') el.className = String(v); },
      getAttribute() { return null; }, hasAttribute() { return false; }, removeAttribute() {},
      addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
      focus() {}, blur() {}, click() {}, scrollIntoView() {}, scrollTo() {}, scrollBy() {},
      animate() { return { cancel() {}, finish() {}, onfinish: null, finished: Promise.resolve() }; },
      closest() { return null; }, contains(el2) { return !el2 || el2 === el; },
      matches() { return false; }, querySelector() { return null; }, querySelectorAll() { return []; },
      getBoundingClientRect() { return { left: 0, top: 0, right: W, bottom: H, width: W, height: H, x: 0, y: 0 }; },
      insertBefore(c) { return el.appendChild(c); },
      cloneNode() { return makeEl(tag); },
    };
    if (tag === 'template') {
      const content = makeEl('div');
      Object.defineProperty(el, 'content', { value: content });
    }
    return el;
  }

  function makeAudioEl() {
    return {
      muted: false, preload: 'auto', src: '', volume: 1, loop: false, currentTime: 0, paused: true, style: makeStyle(),
      play() { return Promise.resolve(); }, pause() { this.paused = true; }, load() {},
      setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {},
    };
  }

  const byId = new Map();
  const appListeners = Object.create(null);
  const appEl = makeEl('div');
  appEl.id = 'app';
  appEl.dataset.input = 'touch';
  appEl.addEventListener = (type, fn) => { (appListeners[type] = appListeners[type] || []).push(fn); };
  appEl.removeEventListener = (type, fn) => {
    if (appListeners[type]) appListeners[type] = appListeners[type].filter(f => f !== fn);
  };
  appEl.contains = () => true;
  byId.set('app', appEl);

  // 主 canvas 包装：原生节点拿绘图缓冲尺寸，样式/clientWidth 用 CSS 像素，getContext 按真实 GL 版本返回已建好的上下文
  const target = opts.canvas;
  const cvStyle = makeStyle();
  const cvListeners = Object.create(null);
  let glIs2 = false;
  try { glIs2 = !!(gl && gl.VERSION && /WebGL 2/i.test(String(gl.getParameter(gl.VERSION)))); } catch (e) { glIs2 = false; }
  const cv = {
    tagName: 'CANVAS', nodeName: 'CANVAS', clientWidth: W, clientHeight: H, offsetWidth: W, offsetHeight: H,
    style: cvStyle, dataset: {},
    getContext(type) {
      if (type === 'webgl2') return glIs2 ? gl : null;
      if (type === 'webgl' || type === 'experimental-webgl' || type === 'webgl1') return gl;
      return null;
    },
    addEventListener(t, fn) { (cvListeners[t] = cvListeners[t] || []).push(fn); },
    removeEventListener(t, fn) { if (cvListeners[t]) cvListeners[t] = cvListeners[t].filter(f => f !== fn); },
    dispatchEvent() { return true; },
    setAttribute() {}, removeAttribute() {}, getAttribute() { return null; },
    toDataURL() { return ''; },
  };
  for (const prop of ['width', 'height']) {
    Object.defineProperty(cv, prop, {
      get() { try { return target[prop]; } catch (e) { return W; } },
      set(v) { try { target[prop] = v; } catch (e) {} },
    });
  }

  const documentObj = {
    nodeType: 9, readyState: 'complete', hidden: false, visibilityState: 'visible', activeElement: null,
    fonts: null, title: '蟹蟹你', charset: 'UTF-8',
    documentElement: makeEl('html'), body: makeEl('body'), head: makeEl('head'),
    getElementById(id) {
      if (id === 'game') return cv;
      if (id === 'app') return appEl;
      if (!byId.has(id)) { const e = makeEl('div'); e.id = id; byId.set(id, e); }
      return byId.get(id);
    },
    createElement(tag) {
      const t = String(tag || 'div').toLowerCase();
      if (t === 'canvas') return make2DCanvas();
      if (t === 'audio') return makeAudioEl();
      return makeEl(t);
    },
    createElementNS(ns, tag) { return documentObj.createElement(tag); },
    createDocumentFragment() { return makeEl('fragment'); },
    createTextNode(text) { return { nodeType: 3, textContent: String(text || ''), nodeValue: String(text || '') }; },
    createEvent() { return { initEvent() {}, preventDefault() {} }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getElementsByTagName() { return []; },
    getElementsByClassName() { return []; },
    addEventListener(type, fn) { (docListeners[type] = docListeners[type] || new Set()).add(fn); },
    removeEventListener(type, fn) { if (docListeners[type]) docListeners[type].delete(fn); },
    dispatchEvent() { return true; },
    contains() { return true; },
    hasFocus() { return true; },
  };
  documentObj.documentElement.appendChild(documentObj.head);
  documentObj.documentElement.appendChild(documentObj.body);
  setGlobal('document', documentObj);

  // ───────── 外部控制接口 ─────────
  function firePointer(type, clientX, clientY, id) {
    const list = appListeners[type];
    if (!list || !list.length) return;
    const ev = {
      pointerId: id || 1, pointerType: 'touch', clientX, clientY, pageX: clientX, pageY: clientY,
      target: { closest: () => null, tagName: 'CANVAS' },
      preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {},
    };
    for (const fn of list.slice()) { try { fn(ev); } catch (e) {} }
  }

  return {
    cv, appEl,
    env: { window: winObj, document: documentObj, screen: screenObj, navigator: nav, localStorage: lsObj, location: loc, matchMedia: mm, innerWidth: W, innerHeight: H, devicePixelRatio: Math.min(2, opts.dpr || 1), requestAnimationFrame: rafFn, cancelAnimationFrame: cancelRafFn, ResizeObserver: roFn, addEventListener: winAdd, removeEventListener: winRemove, AudioContext: audioAvailable ? WrappedAudioContext : null, webkitAudioContext: audioAvailable ? WrappedAudioContext : null, AudioBuffer: audioBufFn, URLSearchParams: URLSearchParamsShim, glIs2 },
    pointer: {
      down(x, y, id) { firePointer('pointerdown', x, y, id); },
      move(x, y, id) { firePointer('pointermove', x, y, id); },
      up(x, y, id) { firePointer('pointerup', x, y, id); },
      cancel(x, y, id) { firePointer('pointercancel', x, y, id); },
    },
    setHidden(hidden) {
      documentObj.hidden = !!hidden;
      documentObj.visibilityState = hidden ? 'hidden' : 'visible';
      for (const fn of (docListeners.visibilitychange || [])) { try { fn({ type: 'visibilitychange' }); } catch (e) {} }
    },
    loadFont() {
      return new Promise(resolve => {
        if (!wxApi || typeof wxApi.loadFontFace !== 'function') { resolve(false); return; }
        let done = false;
        const finish = ok => { if (!done) { done = true; resolve(ok); } };
        const timer = setTimeout(() => finish(false), 1200);
        try {
          wxApi.loadFontFace({
            family: 'Game', global: true, source: 'url("/packageCrab/fonts/game-900.woff2")',
            success: () => { clearTimeout(timer); finish(true); },
            fail: () => { clearTimeout(timer); finish(false); },
          });
        } catch (e) { clearTimeout(timer); finish(false); }
      });
    },
    dispose() {
      for (const k of Object.keys(winListeners)) winListeners[k].clear();
      for (const k of Object.keys(docListeners)) docListeners[k].clear();
      for (const k of Object.keys(appListeners)) appListeners[k].length = 0;
      byId.clear();
    },
  };
}

module.exports = { installDom };
