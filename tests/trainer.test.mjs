import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// trainer.js keeps its game math free of the DOM, so the real production file runs here unchanged.
const ctx = vm.createContext({ Math, Number, Object, Array, Float32Array, Uint8ClampedArray, Uint32Array, JSON });
vm.runInContext(readFileSync(new URL('../trainer.js', import.meta.url), 'utf8') + '\n;globalThis.api={vtHintDirection,vtApply,vtDifference,vtScore,vtStars,vtRandom,vtMakeTarget,vtToolVerdict,vtUnlockedCount,vtValidState,vtPickScene,VT_SCENES,VT_LEVELS,VT_TOOLS,VT_ROUNDS,VT_UNLOCK,VT_TEXT};', ctx);
const api = ctx.api;
const zero = { exposure: 0, contrast: 0, temp: 0, saturation: 0 };
function image() { // gray ramp plus a few saturated colors
  const px = [];
  for (let i = 0; i < 256; i++) px.push(i, i, i, 255);
  for (const c of [[200, 40, 30], [30, 160, 60], [40, 70, 200], [240, 200, 60]]) for (let k = 0; k < 32; k++) px.push(...c, 255);
  return new Uint8ClampedArray(px);
}

test('neutral settings leave the pixels unchanged', () => {
  const src = image(), out = api.vtApply(src, zero);
  assert.ok(api.vtDifference(src, out) < 0.6);
  assert.equal(api.vtScore(api.vtDifference(src, out)), 100);
});
test('exposure brightens, keeps tonal order and clips highlights to white', () => {
  const src = image(), out = api.vtApply(src, { ...zero, exposure: 1 });
  for (let i = 4; i < 256 * 4; i += 4) assert.ok(out[i] >= out[i - 4], 'monotonic');
  assert.ok(out[128 * 4] > 160);
  assert.equal(out[230 * 4], 255);
});
test('contrast keeps middle gray and never reverses tonal order', () => {
  for (const c of [-50, 50]) {
    const out = api.vtApply(image(), { ...zero, contrast: c });
    for (let i = 4; i < 256 * 4; i += 4) assert.ok(out[i] >= out[i - 4]);
    assert.ok(Math.abs(out[128 * 4] - 128) <= 2);
  }
  const hi = api.vtApply(image(), { ...zero, contrast: 40 });
  assert.ok(hi[40 * 4] < 40 && hi[215 * 4] > 215);
});
test('temperature shifts red against blue, saturation leaves grays alone', () => {
  const warm = api.vtApply(image(), { ...zero, temp: 40 });
  assert.ok(warm[128 * 4] > warm[128 * 4 + 2] + 20);
  const sat = api.vtApply(image(), { ...zero, saturation: 60 });
  assert.ok(Math.abs(sat[100 * 4] - 100) <= 1 && Math.abs(sat[100 * 4 + 2] - 100) <= 1);
  const red = 256 * 4;
  assert.ok(sat[red] - sat[red + 1] > 200 - 40);
});
test('score falls with difference and stars follow the score', () => {
  assert.equal(api.vtScore(0), 100);
  assert.ok(api.vtScore(4) > api.vtScore(10));
  assert.equal(api.vtStars(100), 3);
  assert.equal(api.vtStars(70), 2);
  assert.equal(api.vtStars(45), 1);
  assert.equal(api.vtStars(10), 0);
});
test('targets only touch the tools of the level and are never all zero', () => {
  for (let seed = 1; seed < 200; seed++) {
    const level = api.VT_LEVELS[seed % api.VT_LEVELS.length], t = api.vtMakeTarget(level, api.vtRandom(seed));
    for (const tool of Object.keys(t)) {
      if (!level.tools.includes(tool)) assert.equal(t[tool], 0);
      else assert.ok(Math.abs(t[tool]) <= api.VT_TOOLS[tool].max);
    }
    assert.ok(level.tools.some(tool => t[tool] !== 0));
  }
});
test('verdicts name direction and untouched traps', () => {
  assert.equal(api.vtToolVerdict('exposure', 0.5, 0.55), 'ok');
  assert.equal(api.vtToolVerdict('exposure', 0.5, 1.2), 'farLow');
  assert.equal(api.vtToolVerdict('temp', 20, 8), 'high');
  assert.equal(api.vtToolVerdict('saturation', 40, 0), 'untouched');
  for (const lang of ['en', 'fi']) for (const tool of Object.keys(api.VT_TOOLS))
    for (const v of ['high', 'farHigh', 'low', 'farLow']) assert.ok(api.VT_TEXT[lang].verdict[tool][v]);
});
test('levels unlock in order with enough stars', () => {
  assert.equal(api.vtUnlockedCount({}), 1);
  assert.equal(api.vtUnlockedCount({ exposure: api.VT_UNLOCK }), 2);
  assert.equal(api.vtUnlockedCount({ exposure: api.VT_UNLOCK - 1, contrast: 15 }), 1);
});
test('stored trainer state is validated and never trusted blindly', () => {
  assert.equal(api.vtValidState(null).mode, 'path'); // new players start on the learning path
  assert.equal(api.vtValidState({ v: 1, mode: 'lessons' }).mode, 'lessons');
  assert.equal(api.vtValidState({ v: 1, mode: 'nope' }).mode, 'path');
  assert.equal(api.vtValidState({ v: 2, xp: 5 }).xp, 0);
  const s = api.vtValidState({ v: 1, xp: 120, bestStreak: 3, mode: 'trainer', best: { exposure: 99, nope: 3 },
    run: { level: 0, round: 1, stars: [2], scene: 1, seed: 9, target: { exposure: 9 }, params: { exposure: 0.5 } } });
  assert.equal(s.best.exposure, api.VT_ROUNDS * 3);
  assert.equal(s.best.nope, undefined);
  assert.equal(s.run.target.exposure, 2);
  assert.equal(api.vtValidState({ v: 1, run: { level: 0, round: 5, stars: [1, 1, 1, 1, 1], scene: 0, seed: 1, target: {}, params: {} } }).run, null);
  assert.equal(api.vtValidState({ v: 1, run: { level: 0, round: 5, done: true, stars: [1, 1, 1, 1, 1], scene: 0, seed: 1, target: {}, params: {} } }).run.round, 5);
});

test('targets land on round, findable values', () => {
  for (let seed = 1; seed < 100; seed++) {
    const t = api.vtMakeTarget(api.VT_LEVELS[6], api.vtRandom(seed));
    assert.equal(Math.round(t.exposure * 4), t.exposure * 4);
    for (const tool of ['contrast', 'temp', 'saturation']) assert.equal(Math.abs(t[tool] % 10), 0);
  }
});
test('hint tells which way the target is', () => {
  assert.equal(api.vtHintDirection('exposure', 0, 1), 'up');
  assert.equal(api.vtHintDirection('temp', 30, -10), 'down');
  assert.equal(api.vtHintDirection('saturation', 25, 30), 'near');
  assert.equal(api.vtStars(api.vtScore(3.8)), 3, '0.1 EV miss still three stars');
});

test('all levels have distinct photos, with drawings only in the first two tutorial rounds', () => {
  const photos = new Set();
  for (const [level, { id, tools, scenes }] of api.VT_LEVELS.entries()) {
    assert.ok(new Set(scenes).size >= 2, id);
    for (const index of scenes) {
      const photo = api.VT_SCENES[index]?.photo;
      assert.ok(photo, id);
      photos.add(photo);
      if (tools.includes('temp') || tools.includes('saturation')) assert.notEqual(photo, 'snow');
    }
    let previous;
    for (let round = 0; round < api.VT_ROUNDS; round++) {
      const scene = api.vtPickScene(level, round, () => 0, previous);
      if (!level && round < 2) assert.equal(typeof api.VT_SCENES[scene].draw, 'function');
      else assert.ok(scenes.includes(scene), id);
      assert.notEqual(scene, previous);
      previous = scene;
    }
  }
  assert.deepEqual([...photos].sort(), ['city', 'food', 'interior', 'lake', 'portrait', 'snow']);
});

test('older drawings outside the tutorial resume on a stable photo without losing edits or stars', () => {
  const saved = { v: 1, run: { level: 4, round: 2, stars: [3, 1], seed: 56, scene: 1,
    params: { saturation: 17 }, target: { saturation: 30 } } };
  const intro = { ...saved.run, level: 0, round: 1, stars: [3], scene: 2 };
  assert.equal(api.vtValidState({ v: 1, run: intro }).run.scene, 2);
  const { run } = api.vtValidState(saved);
  assert.ok(api.VT_LEVELS[4].scenes.includes(run.scene));
  assert.equal(api.vtValidState({ v: 1, run }).run.scene, run.scene);
  assert.equal(run.params.saturation, 17);
  assert.equal(run.target.saturation, 30);
  assert.deepEqual([...run.stars], [3, 1]);
});

test('trainer assets are local, small, credited and included in the offline cache', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url));
  const sw = read('sw.js').toString(), credits = read('assets/trainer/CREDITS.md').toString();
  for (const { photo } of api.VT_SCENES.filter(scene => scene.photo)) {
    const path = 'assets/trainer/' + photo + '.webp', file = read(path);
    assert.ok(file.length <= 250000, path);
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
    assert.ok(credits.includes(photo + '.webp | AI-generated'));
    assert.ok(sw.includes('./' + path), path);
  }
  for (const name of ['exposure', 'contrast', 'temperature', 'saturation']) {
    const path = 'assets/trainer/icons/' + name + '.svg', file = read(path);
    assert.ok(file.length < 5000 && file.includes('currentColor'), path);
    assert.ok(sw.includes('./' + path), path);
  }
});
