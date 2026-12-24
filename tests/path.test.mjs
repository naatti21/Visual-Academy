import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ Math, Number, Object, Array, Float32Array, Uint8ClampedArray, Uint32Array, JSON, Date, String, Set });
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
vm.runInContext(src('trainer.js') + '\n' + src('path-content.js') + '\n' + src('path.js') + `
;globalThis.api={PATH_MODULES,PATH_LESSONS,PATH_TEXT,PATH_CTL,PATH_COLOURS,PATH_PHOTO_COLOURS,PATH_CROPS,PATH_TERMS,pathFixed,pathGloss,pathRetry,pathBoxBlur,PATH_GRADED,PATH_LEVELS,
pathToday,pathDayGap,pathStreakAfter,pathStreakShown,pathValidState,pathNextLesson,pathLessonStatus,pathLessonXp,pathCoverScale,
pathCheck,pathAdvance,pathBuildLesson,pathBuildReview,pathApply,pathHue,pathFx,vtRandom,VT_TOOLS};`, ctx);
const api = ctx.api;
const plain = v => JSON.parse(JSON.stringify(v));
const both = (o, where) => { assert.ok(o && typeof o.fi === 'string' && typeof o.en === 'string' && o.fi && o.en, where); };

test('streak grows on consecutive days, resets after a gap, and one day counts once', () => {
  let s = api.pathStreakAfter({ count: 0, last: '' }, '2026-12-22');
  assert.deepEqual(plain(s), { count: 1, last: '2026-12-22' });
  assert.equal(api.pathStreakAfter(s, '2026-12-22').count, 1);
  s = api.pathStreakAfter(s, '2026-12-23');
  assert.equal(s.count, 2);
  assert.equal(api.pathStreakAfter(s, '2027-01-01').count, 1);
  assert.equal(api.pathStreakShown({ count: 5, last: '2026-12-31' }, '2027-01-01'), 5);
  assert.equal(api.pathStreakShown({ count: 5, last: '2026-12-30' }, '2027-01-01'), 0);
  assert.equal(api.pathDayGap('2026-03-28', '2026-03-30'), 2);
  assert.equal(api.pathToday(new Date(2026, 0, 5)), '2026-01-05');
});

test('stored progress is validated, and 0.5.0 progress becomes level 1', () => {
  assert.deepEqual(plain(api.pathValidState(null)), { v: 2, level: {}, weak: {}, xp: 0, streak: { count: 0, last: '' }, module: 'core' });
  const old = api.pathValidState({ v: 1, done: { exposure: true, nope: true, histogram: 'yes' }, xp: 25, streak: { count: 3, last: '2026-12-22' } });
  assert.deepEqual(plain(old.level), { exposure: 1 });
  assert.equal(old.xp, 25);
  assert.equal(old.streak.count, 3);
  const s = api.pathValidState({ v: 2, level: { exposure: 7, histogram: 2, iso: -1 }, weak: { exposure: 3, nope: 4 }, module: 'colour' });
  assert.deepEqual(plain(s.level), { exposure: 3, histogram: 2 });
  assert.deepEqual(plain(s.weak), { exposure: 3 });
  assert.equal(s.module, 'colour');
  assert.equal(api.pathValidState({ v: 2, module: 'nope' }).module, 'core');
});

test('lessons open in order inside each module; level 1 opens the next one', () => {
  const s = api.pathValidState(null);
  for (const m of api.PATH_MODULES) {
    const first = m.units[0].lessons[0].id;
    assert.equal(api.pathLessonStatus(s, first), 'current', m.id);
  }
  assert.equal(api.pathLessonStatus(s, 'histogram'), 'locked');
  s.level.exposure = 1;
  assert.equal(api.pathLessonStatus(s, 'exposure'), 'started');
  assert.equal(api.pathLessonStatus(s, 'histogram'), 'current');
  s.level.exposure = 3;
  assert.equal(api.pathLessonStatus(s, 'exposure'), 'done');
  assert.equal(api.pathNextLesson(s, 'core'), 'histogram');
});

test('XP and answer checks', () => {
  assert.equal(api.pathLessonXp(0, false), 15);
  assert.equal(api.pathLessonXp(2, false), 10);
  assert.equal(api.pathLessonXp(0, true), 5);
  assert.equal(api.pathCheck({ k: 'quiz', a: 1 }, 1), true);
  assert.equal(api.pathCheck({ k: 'quiz', a: 1 }, 0), false);
  assert.equal(api.pathCheck({ k: 'level', angle: 4, tol: 0.5 }, -4.5), true);
  assert.equal(api.pathCheck({ k: 'level', angle: 4, tol: 0.5 }, -3), false);
  assert.equal(api.pathCheck({ k: 'match', pass: 65 }, 65), true);
  assert.equal(api.pathCheck({ k: 'match', pass: 65 }, 64), false);
  assert.equal(api.pathCheck({ k: 'match', hue: true, target: 2, tol: 20 }, 350), true); // wraps around red
  assert.equal(api.pathCheck({ k: 'match', hue: true, target: 2, tol: 20 }, 40), false);
  assert.deepEqual(plain(api.pathAdvance([3, 4, 5], false)), [4, 5, 3]);
  assert.ok(api.pathCoverScale(320, 180, 4) > 1.1);
});

test('every lesson builds valid, varied exercises at every level', () => {
  const kinds = new Set();
  for (const lesson of api.PATH_LESSONS) {
    both(lesson.title, lesson.id);
    const seen = new Set();
    for (let lvl = 1; lvl <= api.PATH_LEVELS; lvl++) for (let seed = 1; seed <= 25; seed++) {
      const items = api.pathBuildLesson(lesson, lvl, api.vtRandom(seed * 97 + lvl));
      const graded = items.filter(e => e.k !== 'learn');
      assert.equal(items.length - graded.length, lvl === 1 ? lesson.learn.length : 0, lesson.id);
      assert.equal(graded.length, api.PATH_GRADED[lvl - 1], `${lesson.id} L${lvl}`);
      for (const ex of items) {
        const where = `${lesson.id} L${lvl} ${ex.k}`;
        kinds.add(ex.k);
        assert.equal(ex.lesson, lesson.id, where);
        if (ex.photo) assert.ok(existsSync(new URL(`../assets/trainer/${ex.photo}.webp`, import.meta.url)), where);
        if (ex.k === 'learn') { both(ex.title, where); both(ex.text, where); continue; }
        both(ex.why, where);
        seen.add(JSON.stringify([ex.photo, ex.opts, ex.imgs, ex.show, ex.target, ex.angle, ex.a, ex.after, ex.flaw, ex.order]));
        if (ex.k === 'match') { assert.ok(Number.isFinite(ex.target) && ex.target !== 0, where); continue; }
        if (ex.k === 'level') { assert.ok(Math.abs(ex.angle) >= 1 && ex.tol > 0, where); continue; }
        both(ex.q, where);
        if (ex.k === 'order') {
          const fx = ex.order.map(i => api.pathFx(ex.ctl, ex.vals[i]));
          assert.ok(fx.length >= 3 && fx.every((v, i) => !i || v > fx[i - 1]), where + ' strictly rising');
          continue;
        }
        if (ex.k === 'fix') {
          assert.ok(ex.tools.length >= 1 && ex.pass >= 60 && Object.keys(ex.flaw).every(t => ex.tools.includes(t)), where);
          for (const [t, v] of Object.entries(ex.flaw)) assert.ok(v !== 0 && -v >= api.VT_TOOLS[t].min && -v <= api.VT_TOOLS[t].max, where + ' reachable');
          continue;
        }
        assert.equal(new Set(ex.opts.map(o => JSON.stringify(o))).size, ex.opts.length, where + ' options differ');
        if (ex.alts) assert.equal(ex.alts.length, ex.opts.length, where);
        if (ex.demo) assert.ok(existsSync(new URL(`../assets/trainer/${ex.demo.photo}.webp`, import.meta.url)), where);
        assert.ok(Number.isInteger(ex.a) && ex.a >= 0 && ex.a < ex.opts.length, where);
        assert.ok(ex.opts.length >= 2, where);
        if (ex.k === 'quiz') ex.opts.forEach(o => assert.ok(o.tool || (o.fi && o.en), where));
        if (ex.k === 'pick' && ex.vals) {
          // the right answer really has the strongest (or weakest) effect, and all options differ
          const fx = ex.vals.map(v => api.pathFx(ex.ctl, v));
          assert.equal(new Set(fx).size, fx.length, where + ' distinct');
          assert.ok(fx[ex.a] === Math.max(...fx) || fx[ex.a] === Math.min(...fx), where);
        }
        if (ex.k === 'crop') ex.opts.forEach(([x, y, w, h]) => assert.ok(x >= 0 && y >= 0 && x + w <= 1.0001 && y + h <= 1.0001, where));
      }
    }
    assert.ok(seen.size >= 5, `${lesson.id} varies between plays (${seen.size})`);
  }
  for (const k of ['learn', 'pick', 'hist', 'quiz', 'match', 'level', 'crop', 'compare', 'predict', 'order', 'fix']) assert.ok(kinds.has(k), k);
});

test('higher levels are harder: options get closer and more numerous', () => {
  const lesson = api.PATH_LESSONS.find(l => l.id === 'exposure');
  const spread = lvl => {
    const gaps = [], counts = [];
    for (let seed = 1; seed < 40; seed++) for (const ex of api.pathBuildLesson(lesson, lvl, api.vtRandom(seed))) {
      if (ex.k !== 'pick') continue;
      const v = ex.vals.slice().sort((a, b) => a - b); gaps.push(v[1] - v[0]); counts.push(v.length);
    }
    return [gaps.reduce((a, b) => a + b, 0) / gaps.length, Math.max(...counts)];
  };
  const [g1, n1] = spread(1), [g3, n3] = spread(3);
  assert.ok(g3 < g1 / 2, `${g3} < ${g1}/2`);
  assert.ok(n3 > n1);
});

test('repairs and matches are judged by the error removed, so doing nothing never passes', () => {
  assert.equal(api.pathFixed(10, 10), 0);
  assert.equal(api.pathFixed(0, 10), 100);
  assert.equal(api.pathFixed(20, 10), 0);
  assert.equal(api.pathFixed(2, 10), 80);
  assert.equal(api.pathCheck({ k: 'fix', pass: 70 }, 69), false);
  assert.equal(api.pathCheck({ k: 'fix', pass: 70 }, 70), true);
  assert.equal(api.pathCheck({ k: 'order', order: [2, 0, 1] }, [2, 0, 1]), true);
  assert.equal(api.pathCheck({ k: 'order', order: [2, 0, 1] }, [0, 2, 1]), false);
});

test('a failed exercise comes back as a new one of the same kind', () => {
  const rnd = api.vtRandom(5);
  for (const lesson of api.PATH_LESSONS) for (const ex of api.pathBuildLesson(lesson, 2, rnd)) {
    const again = api.pathRetry(rnd, ex);
    assert.equal(again.k, ex.k, lesson.id); assert.equal(again.lesson, ex.lesson); assert.equal(again.lvl, ex.lvl);
  }
});

test('glossary: complete, definitions never name the term, and words are found in running text', () => {
  const ids = new Set(api.PATH_TERMS.map(t => t.id));
  assert.equal(ids.size, api.PATH_TERMS.length);
  for (const t of api.PATH_TERMS) {
    both(t.term, t.id); both(t.short, t.id); both(t.text, t.id);
    for (const l of ['fi', 'en']) {
      assert.ok(plain(api.pathGloss(t.term[l], l)).some(p => p.t && p.t.id === t.id), `${t.id} ${l} finds itself`);
      assert.ok(!plain(api.pathGloss(t.short[l], l)).some(p => p.t && p.t.id === t.id), `${t.id} ${l} definition gives it away`);
    }
    if (t.demo) assert.ok(existsSync(new URL(`../assets/trainer/${t.demo.photo}.webp`, import.meta.url)), t.id);
  }
  for (const l of api.PATH_LESSONS) for (const g of l.gens) (g.terms || []).forEach(id => assert.ok(ids.has(id), id));
  const parts = plain(api.pathGloss('Iso aukko ja matala ISO. Aukon koko.', 'fi'));
  assert.deepEqual(parts.map(p => p.t ? p.t.id + ':' + p.s : p), ['Iso ', 'aperture:aukko', ' ja matala ', 'iso:ISO', '. Aukon koko.']);
});

test('every path photo is in the app, the offline cache and the credits', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url)), sw = read('sw.js').toString(), html = read('index.html').toString();
  const own = ['snow', 'interior', 'lake', 'portrait', 'food', 'city'];
  const names = new Set([...Object.keys(api.PATH_PHOTO_COLOURS), ...api.PATH_CROPS.map(c => c.photo), 'street', 'cup']);
  for (const n of names) {
    assert.ok(read(`assets/trainer/${n}.webp`).length <= 250000, n);
    assert.ok(sw.includes(`./assets/trainer/${n}.webp`), n);
    assert.ok(own.includes(n) || html.includes(`rel="noopener">${n}</a>`), n + ' credited');
  }
});

test('nothing is asked before it is taught: words in questions, answers and term exercises come from this or earlier lessons', () => {
  const missing = [];
  for (const m of api.PATH_MODULES) for (const l of ['fi', 'en']) {
    const taught = new Set(), words = t => plain(api.pathGloss(t[l], l)).filter(p => p.t).map(p => p.t.id);
    for (const lesson of m.units.flatMap(u => u.lessons)) {
      assert.ok(lesson.learn.length, lesson.id + ' teaches first');
      for (const c of lesson.learn) [...words(c.title), ...words(c.text)].forEach(w => taught.add(w));
      for (const q of lesson.quiz) for (const w of [q.q, ...q.opts].flatMap(words)) if (!taught.has(w)) missing.push(`${lesson.id} ${l}: ${w} in "${q.q[l]}"`);
      for (const g of lesson.gens) for (const w of g.terms || []) if (!taught.has(w)) missing.push(`${lesson.id} ${l}: term ${w}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('review favours lessons with mistakes and only uses started lessons', () => {
  const s = api.pathValidState({ v: 2, level: { exposure: 2, histogram: 1 }, weak: { histogram: 6 } });
  const items = Array.from({ length: 30 }, (_, i) => api.pathBuildReview(s, 'core', api.vtRandom(i + 1))).flat();
  assert.equal(items.length, 180);
  assert.ok(items.every(e => e.lesson === 'exposure' || e.lesson === 'histogram'));
  const hist = items.filter(e => e.lesson === 'histogram').length;
  assert.ok(hist > items.length * 0.75, String(hist));
  assert.deepEqual(plain(api.pathBuildReview(api.pathValidState(null), 'core', api.vtRandom(1))), []);
});

function image(w, h, fn) { const px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set([...fn(x, y), 255], (y * w + x) * 4); return px; }
test('colour isolation keeps one hue and turns the rest grey; muting one hue leaves others', () => {
  const px = image(320, 4, x => x < 160 ? [220, 30, 30] : [40, 180, 60]); // red left, green right
  const out = api.pathApply(px, { isolate: { hue: 2 } }, 320, 4, 'food');
  const at = (p, x) => [p[x * 4], p[x * 4 + 1], p[x * 4 + 2]];
  const [r1, g1, b1] = at(out, 10), [r2, g2, b2] = at(out, 300);
  assert.ok(r1 - g1 > 150, 'red stays red');
  assert.ok(Math.abs(r2 - g2) < 2 && Math.abs(g2 - b2) < 2, 'green turns grey');
  const leaf = image(320, 4, x => x < 160 ? [220, 30, 30] : [90, 170, 40]); // red and a lettuce green
  const muted = api.pathApply(leaf, { satHue: { hue: 85, amount: -100 } }, 320, 4, 'food');
  assert.ok(at(muted, 10)[0] - at(muted, 10)[1] > 150, 'red untouched');
  const [mr, mg, mb] = at(muted, 300);
  assert.ok(Math.abs(mr - mg) < 2 && Math.abs(mg - mb) < 2, 'green muted');
});

test('aperture blur keeps the subject sharp; shutter smears; ISO adds noise', () => {
  const stripes = image(320, 180, x => (x % 8 < 4 ? [255, 255, 255] : [0, 0, 0]));
  const contrastAt = (p, x0, y) => { let mx = 0, mn = 255; for (let x = x0; x < x0 + 8; x++) { const v = p[(y * 320 + x) * 4]; mx = Math.max(mx, v); mn = Math.min(mn, v); } return mx - mn; };
  const dof = api.pathApply(stripes, api.PATH_CTL.aperture.params(0), 320, 180, 'portrait');
  assert.ok(contrastAt(dof, 156, 85) > 200, 'subject sharp');
  assert.ok(contrastAt(dof, 8, 10) < 60, 'background blurred');
  const shake = api.pathApply(stripes, api.PATH_CTL.shutter.params(5), 320, 180, 'city');
  assert.ok(contrastAt(shake, 156, 85) < 60, 'motion blur');
  const flat = image(320, 180, () => [128, 128, 128]);
  const noisy = api.pathApply(flat, api.PATH_CTL.iso.params(4), 320, 180, 'city');
  let dev = 0; for (let i = 0; i < noisy.length; i += 4) dev += Math.abs(noisy[i + 1] - 128);
  assert.ok(dev / (noisy.length / 4) > 10, 'noise visible');
  assert.deepEqual(Array.from(api.pathApply(flat, api.PATH_CTL.iso.params(4), 320, 180, 'city').slice(0, 40)), Array.from(noisy.slice(0, 40)), 'deterministic');
});

test('modules and texts are complete in both languages', () => {
  for (const m of api.PATH_MODULES) {
    both(m.title, m.id); both(m.tag, m.id);
    for (const u of m.units) { both(u.title, u.id); (u.extras || []).forEach(e => both(e.title, u.id)); }
  }
  for (const l of api.PATH_LESSONS) { both(l.goal, l.id); both(l.tip, l.id); }
  for (const l of api.PATH_LESSONS) l.quiz.forEach(q => { both(q.q, l.id); both(q.why, l.id); q.opts.forEach(o => both(o, l.id)); });
  assert.deepEqual(Object.keys(api.PATH_TEXT.fi).sort(), Object.keys(api.PATH_TEXT.en).sort());
  for (const [photo, ids] of Object.entries(api.PATH_PHOTO_COLOURS)) ids.forEach(id => assert.ok(api.PATH_COLOURS.some(c => c.id === id), photo));
  for (const set of api.PATH_CROPS) { const asp = set.opts.map(([, , w, h]) => w * 16 / (h * 9)); assert.ok(Math.max(...asp) - Math.min(...asp) < 0.02, set.photo); }
});
