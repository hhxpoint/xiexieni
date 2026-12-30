import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function loadEsbuild() {
  for (const base of [
    path.join(root, 'package.json'),
    'D:/00-Workspace/Projects/toward-dusk/package.json',
    'D:/00-Workspace/Projects/xiexieni/tools/package.json',
  ]) {
    try {
      const r = createRequire(base);
      return r('esbuild');
    } catch (e) {}
  }
  throw new Error('找不到 esbuild：请先在 toward-dusk 或本仓库安装 esbuild');
}
const esbuild = loadEsbuild();

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const answerRoot = outIdx >= 0 ? path.resolve(args[outIdx + 1]) : 'D:/00-Workspace/Projects/_live/answer';
const outDir = args.includes('--standalone')
  ? path.join(root, 'packageCrab')
  : path.join(answerRoot, 'packageCrab');
const engineDir = path.join(outDir, 'engine');
const fontDir = path.join(outDir, 'fonts');
fs.mkdirSync(engineDir, { recursive: true });
fs.mkdirSync(fontDir, { recursive: true });

const SCRIPTS = [
  'config.js', 'meta.js', 'track.js', 'run.js', 'paint.js', 'build.js', 'tex-ground.js', 'tex-props.js',
  'models.js', 'models2.js', 'beach.js', 'sea.js', 'crab.js', 'fx.js', 'world.js', 'post.js', 'audio.js',
  'ui.js', 'xiexie.js', 'main.js', 'xiexie-main.js',
];

const threeCode = fs.readFileSync(path.join(root, 'lib/three.min.js'), 'utf8');

function readScript(name) {
  if (name === 'ui.js') {
    return 'G.UI = MpUI;';
  }
  const src = fs.readFileSync(path.join(root, 'js', name), 'utf8');
  if (/\beval\s*\(/.test(src) || /new\s+Function\s*\(/.test(src)) throw new Error(`${name} 包含 eval/new Function，小程序不可用`);
  return `;(function(){\n${src}\n}).call(globalThis);`;
}

const skinGl1Lines = [
  "  if (!env.glIs2 && globalThis.THREE) {",
  "    const T = globalThis.THREE, sizeU = { value: 8 };",
  "    T.ShaderChunk.skinning_pars_vertex = '#ifdef USE_SKINNING\\nuniform mat4 bindMatrix;\\nuniform mat4 bindMatrixInverse;\\nuniform highp sampler2D boneTexture;\\nuniform float xxBoneTexSize;\\nmat4 getBoneMatrix( const in float i ) {\\nfloat j = i * 4.0;\\nfloat x = mod(j, xxBoneTexSize);\\nfloat y = floor(j / xxBoneTexSize);\\nfloat inv = 1.0 / xxBoneTexSize;\\nvec4 v1 = texture2D(boneTexture, vec2(x + 0.5, y + 0.5) * inv);\\nvec4 v2 = texture2D(boneTexture, vec2(x + 1.5, y + 0.5) * inv);\\nvec4 v3 = texture2D(boneTexture, vec2(x + 2.5, y + 0.5) * inv);\\nvec4 v4 = texture2D(boneTexture, vec2(x + 3.5, y + 0.5) * inv);\\nreturn mat4(v1, v2, v3, v4);\\n}\\n#endif';",
  "    const prevCompile = T.Material.prototype.onBeforeCompile;",
  "    T.Material.prototype.onBeforeCompile = function (shader, renderer) { prevCompile.call(this, shader, renderer); if (shader.vertexShader && shader.vertexShader.indexOf('#include <skinning_pars_vertex>') !== -1) shader.uniforms.xxBoneTexSize = sizeU; };",
  "    T.SkinnedMesh.prototype.onBeforeRender = function () { const s = this.skeleton; if (s && s.boneTexture && s.boneTexture.image) sizeU.value = s.boneTexture.image.width; };",
  "  }",
];

const bodyLines = [
  'import { MpUI } from ' + JSON.stringify(path.join(root, 'mp/mp-ui.js').replace(/\\/g, '/')),
  'import { start } from ' + JSON.stringify(path.join(root, 'mp/entry.js').replace(/\\/g, '/')),
  'function bootOriginals(env) {',
  '  (function (window, document, screen, navigator, localStorage, location, matchMedia, innerWidth, innerHeight, devicePixelRatio, requestAnimationFrame, cancelAnimationFrame, ResizeObserver, addEventListener, removeEventListener, AudioContext, webkitAudioContext, AudioBuffer, URLSearchParams) {',
  '    var module = undefined, exports = undefined, define = undefined;',
  `    (${threeCode.trim().replace(/;+$/, '')}\n);`,
  ...skinGl1Lines,
  '  globalThis.G = globalThis.G || {};',
  '  window.G = globalThis.G; window.THREE = globalThis.THREE;',
];

for (const name of SCRIPTS) {
  bodyLines.push(readScript(name));
  if (name === 'models2.js') bodyLines.push('G.models.icons = null;');
}

bodyLines.push('  }).call(globalThis, env.window, env.document, env.screen, env.navigator, env.localStorage, env.location, env.matchMedia, env.innerWidth, env.innerHeight, env.devicePixelRatio, env.requestAnimationFrame, env.cancelAnimationFrame, env.ResizeObserver, env.addEventListener, env.removeEventListener, env.AudioContext, env.webkitAudioContext, env.AudioBuffer, env.URLSearchParams);');
bodyLines.push('}');
bodyLines.push('function __xxCrabStart(opts) { return start(opts, bootOriginals); }');
bodyLines.push('if (typeof GameGlobal !== "undefined") GameGlobal.__xxCrabStart = __xxCrabStart;');
bodyLines.push('globalThis.__xxCrabStart = __xxCrabStart;');
bodyLines.push('module.exports = { __xxCrabStart };');
const entryContents = bodyLines.join('\n');

const result = await esbuild.build({
  stdin: { contents: entryContents, resolveDir: root, loader: 'js', sourcefile: 'mp-entry.js' },
  bundle: true,
  format: 'cjs',
  platform: 'neutral',
  target: 'es2017',
  minify: true,
  charset: 'utf8',
  legalComments: 'inline',
  write: false,
  logLevel: 'warning',
});

const code = result.outputFiles[0].text;
if (/new\s+Function\s*\(/.test(code) || /\beval\s*\(/.test(code)) {
  throw new Error('产物里出现 eval / new Function，微信审核与运行都会失败');
}
if (!code.includes('__xxCrabStart')) throw new Error('产物缺少 __xxCrabStart 导出');

const bundlePath = path.join(engineDir, 'bundle.js');
fs.writeFileSync(bundlePath, code, 'utf8');
fs.copyFileSync(path.join(root, 'fonts/game-900.woff2'), path.join(fontDir, 'game-900.woff2'));
fs.copyFileSync(path.join(root, 'fonts/OFL.txt'), path.join(fontDir, 'OFL.txt'));

const sizeKb = (Buffer.byteLength(code, 'utf8') / 1024).toFixed(1);
console.log(`built ${bundlePath}`);
console.log(`bundle size: ${sizeKb} KB`);
if (Buffer.byteLength(code, 'utf8') > 1750 * 1024) throw new Error('bundle 超过 1750KB，接近微信 2MB 分包上限');
