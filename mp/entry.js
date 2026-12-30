'use strict';

import { installDom } from './dom-shim.js';

export function start(opts, bootOriginals) {
  let disposed = false;
  const rafHandles = new Set();

  const raf = fn => {
    if (disposed) return 0;
    let handle = 0;
    handle = opts.raf(now => {
      rafHandles.delete(handle);
      if (disposed) return;
      fn(typeof now === 'number' ? now : Date.now());
    });
    rafHandles.add(handle);
    return handle;
  };
  const cancelRaf = id => {
    rafHandles.delete(id);
    if (opts.cancelRaf) opts.cancelRaf(id);
  };

  globalThis.G = {};
  const dom = installDom({ ...opts, raf, cancelRaf });
  try { if (dom.loadFont && dom.env.document) dom.env.document.fonts = { load: () => dom.loadFont() }; } catch (e) {}
  globalThis.__xxUiSink = patch => {
    if (disposed || typeof opts.onUi !== 'function') return;
    opts.onUi(patch);
  };

  bootOriginals(dom.env);
  const game = globalThis.G && globalThis.G.game;
  if (!game) throw new Error('游戏主程序没有启动');

  return {
    game,
    ui: game.ui,
    dom,
    pointer: dom.pointer,
    setHidden: dom.setHidden,
    resize: () => { try { game.resize(); } catch (e) {} },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const id of rafHandles) { try { if (opts.cancelRaf) opts.cancelRaf(id); } catch (e) {} }
      rafHandles.clear();
      try { game.ui && game.ui.dispose && game.ui.dispose(); } catch (e) {}
      try {
        const a = game.audio;
        if (a) {
          if (a.timer) { clearInterval(a.timer); a.timer = null; }
          if (a.sleep) clearTimeout(a.sleep);
          if (a.ctx) { try { a.ctx.suspend(); } catch (e) {} }
        }
      } catch (e) {}
      try { dom.dispose(); } catch (e) {}
      if (globalThis.__xxUiSink) globalThis.__xxUiSink = null;
    },
  };
}
