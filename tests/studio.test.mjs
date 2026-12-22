import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// studio.js keeps its measurements free of the DOM; it runs here on top of the real trainer.js.
const ctx = vm.createContext({ Math, Number, Object, Array, Float32Array, Uint8ClampedArray, Uint32Array, JSON });
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
vm.runInContext(src('trainer.js') + '\n' + src('studio.js') + '\n;globalThis.api={stFit,stAnalyze,stAdvice,ST_TEXT,vtApply,VT_TEXT};', ctx);
const api = ctx.api;
const ids = a => [...api.stAdvice(a).map(t => t.id)];

function photo(fn, n = 4000) { // n pixels, fn(i, n) -> [r,g,b]
  const px = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) { const [r, g, b] = fn(i, n); px.set([r, g, b, 255], i * 4); }
  return px;
}
const ramp = (lo, hi) => (i, n) => { const v = Math.round(lo + (hi - lo) * i / (n - 1)); return [v, v, v]; };
// Alternating warm and cool pixels: moderately colourful, no overall cast.
const tinted = (i, n) => { const v = Math.round(25 + 190 * i / (n - 1)); return (i >> 1) % 2 ? [v + 30, v, Math.max(0, v - 10)] : [Math.max(0, v - 10), v, v + 30]; };

test('stFit keeps the aspect ratio and never upscales', () => {
  assert.deepEqual({ ...api.stFit(4000, 3000, 1080) }, { w: 1080, h: 810 });
  assert.deepEqual({ ...api.stFit(3000, 4000, 1080) }, { w: 810, h: 1080 });
  assert.deepEqual({ ...api.stFit(640, 480, 1080) }, { w: 640, h: 480 });
});

test('a well spread neutral picture gets no fixes', () => {
  const a = api.stAnalyze(photo(tinted));
  assert.ok(a.clipHigh < 1.5 && a.clipLow < 3);
  assert.deepEqual(ids(a), []);
});

test('clipped highlights ask for less exposure, and the exposure tool fixes it', () => {
  const px = photo(ramp(40, 255));
  const bright = api.vtApply(px, { exposure: 1 });
  const a = api.stAnalyze(bright);
  assert.ok(a.clipHigh > 1.5);
  assert.equal(api.stAdvice(a)[0].id, 'clipHigh');
  assert.equal(api.stAdvice(a)[0].tool, 'exposure');
  assert.equal(api.stAdvice(a)[0].dir, 'down');
  assert.ok(api.stAnalyze(api.vtApply(bright, { exposure: -1 })).clipHigh < a.clipHigh);
});

test('a single clipped colour channel is not called burnt to white', () => {
  const red = api.stAnalyze(photo(() => [255, 0, 0]));
  assert.equal(red.clipHigh, 0);
  assert.equal(api.stAnalyze(photo(() => [255, 255, 255])).clipHigh, 100);
});

test('dark, bright, flat and both-ends-clipped pictures get the matching tip', () => {
  assert.ok(ids(api.stAnalyze(photo(ramp(10, 120)))).includes('dark'));
  assert.ok(ids(api.stAnalyze(photo(ramp(150, 250)))).includes('bright'));
  assert.ok(ids(api.stAnalyze(photo(ramp(95, 165)))).includes('flat'));
  const hard = photo((i, n) => { const v = i < n * 0.1 ? 0 : i > n * 0.9 ? 255 : 128; return [v, v, v]; });
  assert.deepEqual(ids(api.stAnalyze(hard)).slice(0, 3), ['clipHigh', 'clipLow', 'tooHard']);
});

test('colour cast and saturation tips point to temperature and saturation', () => {
  const warm = photo((i, n) => { const v = Math.round(30 + 190 * i / (n - 1)); return [Math.min(255, v + 40), v, Math.max(0, v - 30)]; });
  assert.ok(ids(api.stAnalyze(warm)).includes('warm'));
  const cool = photo((i, n) => { const v = Math.round(30 + 190 * i / (n - 1)); return [Math.max(0, v - 25), v, Math.min(255, v + 25)]; });
  assert.ok(ids(api.stAnalyze(cool)).includes('cool'));
  assert.ok(ids(api.stAnalyze(photo(ramp(20, 230)))).includes('pale'));
  const loud = photo((i, n) => { const v = 60 + Math.round(180 * i / (n - 1)); return (i >> 1) % 2 ? [v, 20, 20] : [20, v, 30]; });
  assert.ok(ids(api.stAnalyze(loud)).includes('loud'));
});

test('at most three tips, each with text in both languages', () => {
  for (const lang of ['en', 'fi']) for (const id of Object.keys(api.ST_TEXT.en.tips)) {
    assert.equal(typeof api.ST_TEXT[lang].tips[id](2.5), 'string', `${lang}.${id}`);
  }
  assert.deepEqual(Object.keys(api.ST_TEXT.fi).sort(), Object.keys(api.ST_TEXT.en).sort());
  const worst = photo((i, n) => i % 3 === 0 ? [255, 255, 255] : i % 3 === 1 ? [0, 0, 0] : [250, 120, 40]);
  assert.ok(api.stAdvice(api.stAnalyze(worst)).length <= 3);
  assert.match(api.ST_TEXT.fi.tips.clipHigh(2.5), /^2,5 %/);
});
