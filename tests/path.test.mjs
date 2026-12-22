import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ Math, Number, Object, Array, Float32Array, Uint8ClampedArray, Uint32Array, JSON, Date, String });
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
vm.runInContext(src('trainer.js') + '\n' + src('path.js') + '\n;globalThis.api={PATH_UNITS,PATH_LESSONS,PATH_EXTRAS,PATH_TEXT,pathToday,pathDayGap,pathStreakAfter,pathStreakShown,pathValidState,pathNextLesson,pathLessonStatus,pathLessonXp,pathCoverScale,pathCheck,pathAdvance,VT_TOOLS};', ctx);
const api = ctx.api;
const plain = v => JSON.parse(JSON.stringify(v));

test('streak grows on consecutive days, resets after a gap, and one day counts once', () => {
  let s = api.pathStreakAfter({ count: 0, last: '' }, '2026-12-22');
  assert.deepEqual(plain(s), { count: 1, last: '2026-12-22' });
  s = api.pathStreakAfter(s, '2026-12-22');
  assert.equal(s.count, 1);
  s = api.pathStreakAfter(s, '2026-12-23');
  assert.equal(s.count, 2);
  s = api.pathStreakAfter(s, '2027-01-01');
  assert.equal(s.count, 2 + 1 - 2); // gap: starts again at 1
  assert.equal(api.pathStreakShown({ count: 5, last: '2026-12-31' }, '2027-01-01'), 5);
  assert.equal(api.pathStreakShown({ count: 5, last: '2026-12-30' }, '2027-01-01'), 0);
  assert.equal(api.pathDayGap('2026-03-28', '2026-03-30'), 2); // across a DST change
  assert.equal(api.pathToday(new Date(2026, 0, 5)), '2026-01-05');
});

test('stored progress is validated', () => {
  assert.deepEqual(plain(api.pathValidState(null)), { v: 1, done: {}, xp: 0, streak: { count: 0, last: '' } });
  const s = api.pathValidState({ v: 1, done: { exposure: true, nope: true, histogram: 'yes' }, xp: '25', streak: { count: 3, last: '2026-12-22' } });
  assert.deepEqual(plain(s.done), { exposure: true });
  assert.equal(s.xp, 25);
  assert.equal(api.pathValidState({ v: 1, streak: { count: 3, last: 'yesterday' } }).streak.count, 0);
});

test('lessons unlock in order', () => {
  const s = api.pathValidState(null);
  assert.equal(api.pathNextLesson(s), 'exposure');
  assert.equal(api.pathLessonStatus(s, 'exposure'), 'current');
  assert.equal(api.pathLessonStatus(s, 'histogram'), 'locked');
  s.done.exposure = true;
  assert.equal(api.pathLessonStatus(s, 'exposure'), 'done');
  assert.equal(api.pathLessonStatus(s, 'histogram'), 'current');
  for (const l of api.PATH_LESSONS) s.done[l.id] = true;
  assert.equal(api.pathNextLesson(s), null);
});

test('XP, answer checks, queue and rotation cover', () => {
  assert.equal(api.pathLessonXp(0, false), 15);
  assert.equal(api.pathLessonXp(2, false), 10);
  assert.equal(api.pathLessonXp(0, true), 5);
  assert.equal(api.pathCheck({ k: 'quiz', a: 1 }, 1), true);
  assert.equal(api.pathCheck({ k: 'quiz', a: 1 }, 0), false);
  assert.equal(api.pathCheck({ k: 'level', angle: 4 }, -4.5), true);
  assert.equal(api.pathCheck({ k: 'level', angle: 4 }, -3), false);
  assert.equal(api.pathCheck({ k: 'match' }, 60), true);
  assert.equal(api.pathCheck({ k: 'match' }, 59), false);
  assert.deepEqual(plain(api.pathAdvance([3, 4, 5], true)), [4, 5]);
  assert.deepEqual(plain(api.pathAdvance([3, 4, 5], false)), [4, 5, 3]);
  assert.equal(api.pathCoverScale(320, 180, 0), 1);
  const k = api.pathCoverScale(320, 180, 4);
  assert.ok(k > 1.1 && k < 1.15, String(k));
});

test('every exercise is complete in both languages and points at real photos and tools', () => {
  const ids = new Set();
  const both = (o, where) => { assert.equal(typeof o.fi, 'string', where); assert.equal(typeof o.en, 'string', where); assert.ok(o.fi && o.en, where); };
  for (const unit of api.PATH_UNITS) {
    both(unit.title, unit.id);
    for (const l of unit.lessons) {
      assert.ok(!ids.has(l.id), 'duplicate ' + l.id); ids.add(l.id);
      both(l.title, l.id);
      assert.ok(l.ex.length >= 4 && l.ex.length <= 7, l.id);
      l.ex.forEach((ex, i) => {
        const where = `${l.id}[${i}] ${ex.k}`;
        if (ex.photo) assert.ok(existsSync(new URL(`../assets/trainer/${ex.photo}.webp`, import.meta.url)), where);
        if (ex.k === 'learn') { both(ex.title, where); both(ex.text, where); if (ex.tool && ex.tool !== 'angle') assert.ok(api.VT_TOOLS[ex.tool], where); return; }
        both(ex.why, where);
        if (['pick', 'quiz', 'hist', 'crop'].includes(ex.k)) {
          both(ex.q, where);
          assert.ok(Number.isInteger(ex.a) && ex.a >= 0 && ex.a < ex.opts.length, where);
        }
        if (ex.k === 'quiz') ex.opts.forEach(o => both(o, where));
        if (ex.k === 'which') { assert.ok(ex.a < ex.tools.length, where); ex.tools.forEach(t => assert.ok(api.VT_TOOLS[t], where)); }
        if (ex.k === 'match') { const d = api.VT_TOOLS[ex.tool]; assert.ok(ex.target >= d.min && ex.target <= d.max && ex.target !== 0, where); }
        if (ex.k === 'level') assert.ok(Math.abs(ex.angle) >= 1 && Math.abs(ex.angle) <= 10, where);
        if (ex.k === 'crop') ex.opts.forEach(r => { const [x, y, w, h] = r; assert.ok(x >= 0 && y >= 0 && x + w <= 1.0001 && y + h <= 1.0001, where); });
        if (ex.k === 'crop') { const asp = ex.opts.map(([, , w, h]) => (w * 16) / (h * 9)); assert.ok(Math.max(...asp) - Math.min(...asp) < 0.02, where + ' crops share one aspect'); }
      });
    }
  }
  assert.deepEqual(Object.keys(api.PATH_TEXT.fi).sort(), Object.keys(api.PATH_TEXT.en).sort());
  for (const extras of Object.values(api.PATH_EXTRAS)) extras.forEach(e => both(e.title, 'extra'));
});
