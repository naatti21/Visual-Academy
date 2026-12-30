import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ctx = vm.createContext({});
vm.runInContext(read('lessons/light-direction.js') + ';globalThis.api={LD_KEY,LD_PHOTOS,LD_SPOT,LD_BUILD,LD_FINAL,LD_TEXT,LD_HEAD_SHADOW,LD_ALL,ldNorm,ldDepth,ldSide,ldZone,ldDiff,ldHint,ldJudge,ldValidState,ldNextFinal};', ctx);
const api = ctx.api, plain = v => JSON.parse(JSON.stringify(v));
const file = (n, a) => `assets/light/${n}-${String(a).padStart(3, '0')}.webp`;

test('angles map to zones, sides and distances', () => {
  assert.equal(api.ldNorm(-31), 330); assert.equal(api.ldNorm(359), 0);
  assert.deepEqual([0, 30, 330, 60, 270, 120, 150, 180, 210].map(api.ldZone), ['front', 'front', 'front', 'side', 'side', 'side', 'back', 'back', 'back']);
  assert.deepEqual([0, 90, 180, 270].map(api.ldSide), ['none', 'right', 'none', 'left']);
  assert.equal(api.ldDiff(330, 30), 60);
});

test('following the hints reaches every target from every start', () => {
  for (const want of [60, 300, 150, 210]) for (const start of api.LD_ALL) {
    let a = start, n = 0;
    while (a !== want && n++ < 12) {
      const h = api.ldHint(a, want), right = api.ldSide(want) === 'right';
      if (h === 'to-left' || h === 'to-right') a = api.ldNorm(h === 'to-right' ? 90 : 270);
      else a = api.ldNorm(a + ((h === 'further-back') === right ? 30 : -30));
    }
    assert.equal(a, want, `${start} -> ${want}`);
  }
});

test('the final measurement needs the direction and the reason', () => {
  assert.deepEqual(plain(api.ldJudge(240, 240, 'edge')), { dir: true, exact: true, why: true });
  assert.deepEqual(plain(api.ldJudge(210, 240, 'dark')), { dir: true, exact: false, why: false });
  assert.equal(api.ldJudge(120, 240, 'edge').dir, false);
});

test('final subjects and angles are not used earlier in the lesson', () => {
  const earlier = ['head', ...api.LD_SPOT.map(s => s.photo), ...api.LD_BUILD.map(s => s.photo)];
  for (const f of api.LD_FINAL) assert.ok(!earlier.includes(f.photo), f.photo);
  assert.equal(api.ldNextFinal([]).photo, api.LD_FINAL[0].photo);
  assert.equal(api.ldNextFinal(api.LD_FINAL.map(f => f.photo)), null);
});

test('every photo exists, is credited and is cached for offline use', () => {
  const sw = read('sw.js');
  const core = vm.runInNewContext(sw.slice(sw.indexOf('const CORE='), sw.indexOf('self.addEventListener')) + ';CORE');
  const wanted = Object.entries(api.LD_PHOTOS).flatMap(([n, as]) => as.map(a => file(n, a)));
  for (const f of wanted) { assert.ok(existsSync(new URL('../' + f, import.meta.url)), f); assert.ok(core.includes('./' + f), f); }
  assert.equal(readdirSync(new URL('../assets/light', import.meta.url)).filter(f => f.endsWith('.webp')).length, wanted.length);
  for (const s of [...api.LD_SPOT, ...api.LD_BUILD, ...api.LD_FINAL]) for (const a of s.from) assert.ok(api.LD_PHOTOS[s.photo].includes(a));
  assert.ok(core.includes('./lessons/light-direction.html'));
  // The page must ask for exactly the script URL that the service worker stores.
  const script = read('lessons/light-direction.html').match(/src="\.\/(light-direction\.js\?v=[^"]+)"/)[1];
  assert.ok(core.includes('./lessons/' + script));
  assert.match(read('lessons/light-direction.html'), /CC BY 4\.0/);
  assert.match(read('assets/light/CREDITS.md'), /CC BY 4\.0/);
});

test('both languages have the same texts', () => {
  const keys = o => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? keys(v).map(x => k + '.' + x) : [k]).sort();
  assert.deepEqual(keys(api.LD_TEXT.fi), keys(api.LD_TEXT.en));
});

test('stored state is its own and survives broken data', () => {
  assert.equal(api.LD_KEY, 'visual-academy-light-01');
  assert.deepEqual(plain(api.ldValidState('x')), { v: 1, done: false, first: null, seen: [] });
  assert.deepEqual(plain(api.ldValidState({ done: 1, first: { dir: 1 }, seen: ['hat', 'zzz'] })), { v: 1, done: true, first: { dir: true, why: false }, seen: ['hat'] });
});
