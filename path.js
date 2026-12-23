'use strict';
// Visual Academy 0.6.0 — Learning path engine (Polku): modules → units → lessons with three levels.
// Content lives in path-content.js. Exercises are generated fresh every time from generators, so a lesson
// never plays the same twice, and higher levels make the differences subtler and add options.
// Pixel work runs on the six trainer photos with the Eye trainer engine (vtApply) plus a few effects below.

const PATH_KEY = 'visual-academy-path-01';
const PATH_W = 320, PATH_H = 180, PATH_LEVELS = 3;
const PATH_XP = 10, PATH_XP_PERFECT = 5, PATH_XP_REPEAT = 5;
const PATH_GRADED = [4, 5, 6];          // graded exercises per level 1–3 (level 1 also gets the learn cards)
const PATH_REVIEW_SIZE = 6;

const PATH_LESSONS = PATH_MODULES.flatMap(m => m.units.flatMap(u => u.lessons.map(l => Object.assign(l, { module: m.id }))));
const PATH_TONE = ['exposure', 'contrast', 'temp', 'saturation'];
// Where each control is practised. Aperture needs a photo with a clear subject.
const PATH_PHOTOS = {
  exposure: ['snow', 'interior', 'lake', 'portrait', 'food', 'city', 'backlit', 'beach', 'harbour', 'market', 'taxi'],
  contrast: ['lake', 'city', 'portrait', 'snow', 'interior', 'beach', 'harbour', 'backlit', 'waterfall'],
  temp: ['snow', 'interior', 'food', 'portrait', 'kitchen', 'beach', 'cafe', 'harbour'],
  saturation: ['food', 'portrait', 'city', 'lake', 'interior', 'tulips', 'market', 'flower', 'taxi'],
  aperture: ['portrait', 'food', 'flower', 'cafe', 'umbrella', 'taxi'],
  shutter: ['city', 'lake', 'snow', 'interior', 'waterfall', 'cyclist', 'harbour', 'beach'],
  iso: ['interior', 'city', 'lake', 'portrait', 'kitchen', 'cafe', 'market'],
};
// How far apart options are at levels 1–3 (tone tools).
const PATH_STEP = { exposure: [1.2, 0.6, 0.35], contrast: [40, 22, 13], temp: [40, 22, 13], saturation: [60, 32, 20] };
const PATH_GAP = [3, 2, 1];             // stop distance between options for camera settings
const PATH_MATCH_PASS = [55, 65, 75];   // vtScore needed in a tone match
const PATH_HUE_TOL = [35, 25, 18];      // degrees for colour matches
const PATH_LEVEL_TOL = [1, 0.75, 0.5];  // degrees for straightening

// ---------------------------------------------------------------- pure helpers
function pathToday(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function pathDayGap(from, to) {
  const ms = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((ms(to) - ms(from)) / 86400000);
}
function pathStreakAfter(streak, today) {
  if (!streak.last) return { count: 1, last: today };
  const gap = pathDayGap(streak.last, today);
  if (gap <= 0) return { count: Math.max(1, streak.count), last: streak.last };
  return { count: gap === 1 ? streak.count + 1 : 1, last: today };
}
function pathStreakShown(streak, today) {
  return streak.last && pathDayGap(streak.last, today) <= 1 ? streak.count : 0;
}
// v1 (0.5.0) stored done[id] = true; that becomes level 1.
function pathValidState(raw) {
  const state = { v: 2, level: {}, weak: {}, xp: 0, streak: { count: 0, last: '' }, module: 'core' };
  if (!raw || typeof raw !== 'object' || (raw.v !== 1 && raw.v !== 2)) return state;
  for (const lesson of PATH_LESSONS) {
    const lv = raw.v === 1 ? (raw.done && raw.done[lesson.id] === true ? 1 : 0) : Number(raw.level && raw.level[lesson.id]);
    if (Number.isFinite(lv) && lv > 0) state.level[lesson.id] = Math.min(PATH_LEVELS, Math.round(lv));
    const wk = Number(raw.weak && raw.weak[lesson.id]);
    if (Number.isFinite(wk) && wk > 0) state.weak[lesson.id] = Math.min(9, Math.round(wk));
  }
  state.xp = Math.max(0, Math.round(Number(raw.xp) || 0));
  const s = raw.streak || {};
  if (typeof s.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.last)) state.streak = { count: Math.max(0, Math.round(Number(s.count) || 0)), last: s.last };
  if (PATH_MODULES.some(m => m.id === raw.module)) state.module = raw.module;
  return state;
}
function pathModuleLessons(moduleId) { return PATH_LESSONS.filter(l => l.module === moduleId); }
function pathNextLesson(state, moduleId) {
  const next = pathModuleLessons(moduleId).find(l => !state.level[l.id]);
  return next ? next.id : null;
}
// locked → current → started (levels 1–2) → done (all three levels). The next lesson opens after level 1.
function pathLessonStatus(state, id) {
  const lesson = PATH_LESSONS.find(l => l.id === id), list = pathModuleLessons(lesson.module), i = list.indexOf(lesson);
  const lv = state.level[id] || 0;
  if (lv >= PATH_LEVELS) return 'done';
  if (lv > 0) return 'started';
  return i === 0 || state.level[list[i - 1].id] ? 'current' : 'locked';
}
function pathLessonXp(mistakes, repeat) {
  return repeat ? PATH_XP_REPEAT : PATH_XP + (mistakes === 0 ? PATH_XP_PERFECT : 0);
}
function pathCoverScale(w, h, deg) {
  const a = Math.abs(deg) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return Math.max((w * c + h * s) / w, (w * s + h * c) / h);
}
function pathHueDist(a, b) { const d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); }
function pathCheck(ex, answer) {
  if (ex.k === 'learn') return true;
  if (ex.k === 'level') return Math.abs(ex.angle + answer) <= ex.tol;
  if (ex.k === 'match') return ex.hue ? pathHueDist(answer, ex.target) <= ex.tol : answer >= ex.pass;
  return answer === ex.a;
}
function pathAdvance(queue, correct) {
  const [head, ...rest] = queue;
  return correct ? rest : [...rest, head];
}

// ---------------------------------------------------------------- pixel effects
function pathHue(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return { h: 0, s: 0 };
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return { h, s: d / mx };
}
// 1 inside the hue band, 0 outside, soft edges; greys (low saturation) never count.
function pathHueWeight(r, g, b, hue, width) {
  const { h, s } = pathHue(r, g, b), dist = pathHueDist(h, hue);
  const wh = Math.max(0, Math.min(1, (width - dist) / (width * 0.4)));
  return wh * Math.max(0, Math.min(1, (s - 0.12) / 0.18));
}
function pathBoxBlur(src, w, h, rx, ry) {
  const tmp = new Float32Array(src.length), out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let k = -rx; k <= rx; k++) { const xx = Math.min(w - 1, Math.max(0, x + k)), i = (y * w + xx) * 4; r += src[i]; g += src[i + 1]; b += src[i + 2]; n++; }
    const o = (y * w + x) * 4; tmp[o] = r / n; tmp[o + 1] = g / n; tmp[o + 2] = b / n;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let k = -ry; k <= ry; k++) { const yy = Math.min(h - 1, Math.max(0, y + k)), i = (yy * w + x) * 4; r += tmp[i]; g += tmp[i + 1]; b += tmp[i + 2]; n++; }
    const o = (y * w + x) * 4; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
  return out;
}
// Tone tools first (same maths as the Eye trainer), then colour and camera effects.
function pathApply(src, params, w, h, photo) {
  params = params || {};
  let px = PATH_TONE.some(t => params[t]) ? vtApply(src, params) : new Uint8ClampedArray(src);
  const k = w / PATH_W;
  if (params.isolate || params.satHue) {
    const iso = params.isolate, sh = params.satHue;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2], y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const f = iso ? pathHueWeight(r, g, b, iso.hue, iso.width || 28) : 1 + sh.amount / 100 * pathHueWeight(r, g, b, sh.hue, sh.width || 32);
      px[i] = y + (r - y) * f; px[i + 1] = y + (g - y) * f; px[i + 2] = y + (b - y) * f;
    }
  }
  if (params.blur && params.blur.r > 0) {
    const r = Math.max(1, Math.round(params.blur.r * k)), soft = pathBoxBlur(pathBoxBlur(px, w, h, r, r), w, h, r, r);
    const m = params.blur.mask === 'subject' && PATH_SUBJECT[photo];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let keep = 0;
      if (m) { const dx = (x / w - m[0]) / m[2], dy = (y / h - m[1]) / m[3], d = Math.sqrt(dx * dx + dy * dy); keep = Math.max(0, Math.min(1, (1.15 - d) / 0.3)); }
      px[i] = px[i] * keep + soft[i] * (1 - keep); px[i + 1] = px[i + 1] * keep + soft[i + 1] * (1 - keep); px[i + 2] = px[i + 2] * keep + soft[i + 2] * (1 - keep);
    }
  }
  if (params.motion > 0) px = pathBoxBlur(px, w, h, Math.max(1, Math.round(params.motion * k)), 0);
  if (params.noise > 0) {
    const rnd = vtRandom(7), sd = params.noise;
    for (let i = 0; i < px.length; i += 4) {
      const n = (rnd() + rnd() + rnd() - 1.5) * 2 * sd, c = (rnd() - 0.5) * sd;
      px[i] += n + c; px[i + 1] += n; px[i + 2] += n - c;
    }
  }
  return px;
}

// ---------------------------------------------------------------- generators
function pathPick(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }
function pathShuffle(rnd, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function pathRound(ctl, v) { return ctl === 'exposure' ? Math.round(v * 20) / 20 : Math.round(v); }
function pathParams(ctl, v) { return PATH_CTL[ctl] ? PATH_CTL[ctl].params(v) : { [ctl]: v }; }
function pathFx(ctl, v) { return PATH_CTL[ctl] ? PATH_CTL[ctl].fx(v) : v; }
// n evenly spaced values for a tone tool (within its slider range) or n stop indices for a camera setting.
function pathSpread(rnd, ctl, n, lvl) {
  if (PATH_CTL[ctl] && PATH_CTL[ctl].stops) {
    const len = PATH_CTL[ctl].stops.length, gap = Math.max(1, Math.min(PATH_GAP[lvl - 1], Math.floor((len - 1) / (n - 1))));
    const start = Math.floor(rnd() * (len - (n - 1) * gap));
    return Array.from({ length: n }, (_, i) => start + i * gap);
  }
  const def = VT_TOOLS[ctl], step = PATH_STEP[ctl][lvl - 1], span = step * (n - 1);
  const lo = Math.max(def.min, -span / 2 - step / 2), hi = Math.min(def.max - span, -span / 2 + step / 2);
  const start = lo + rnd() * Math.max(0, hi - lo);
  return Array.from({ length: n }, (_, i) => pathRound(ctl, start + i * step));
}
function pathColour(id) { return PATH_COLOURS.find(c => c.id === id); }
function pathColourOptions(rnd, target, n) {
  const others = pathShuffle(rnd, PATH_COLOURS.filter(c => c.id !== target.id)).slice(0, n - 1);
  const opts = pathShuffle(rnd, [target, ...others]);
  return { opts: opts.map(c => c.name), a: opts.indexOf(target) };
}

const PATH_GEN = {
  pick(rnd, lvl, s) {
    const n = lvl + 1, vals = pathShuffle(rnd, pathSpread(rnd, s.ctl, n, lvl)), fx = vals.map(v => pathFx(s.ctl, v));
    const best = s.dir === 'most' ? Math.max(...fx) : Math.min(...fx);
    return { k: 'pick', photo: pathPick(rnd, PATH_PHOTOS[s.ctl]), ctl: s.ctl, vals, opts: vals.map(v => pathParams(s.ctl, v)),
      a: fx.indexOf(best), q: PATH_Q[s.ctl][s.dir], why: PATH_Q[s.ctl].why };
  },
  hist(rnd, lvl, s) {
    const n = Math.min(3, lvl + 1), vals = pathShuffle(rnd, pathSpread(rnd, s.ctl, n, lvl)), a = Math.floor(rnd() * n);
    return { k: 'hist', photo: pathPick(rnd, PATH_PHOTOS[s.ctl]), ctl: s.ctl, vals, show: pathParams(s.ctl, vals[a]), opts: vals.map(v => pathParams(s.ctl, v)), a, q: PATH_Q.hist, why: PATH_Q.histWhy };
  },
  which(rnd, lvl, s) {
    const pool = s.tools.slice(0, Math.min(s.tools.length, lvl + 1)), tool = pathPick(rnd, pool);
    const camera = !!PATH_CTL[tool], sign = rnd() < 0.5 ? -1 : 1;
    let before = {}, after;
    if (camera) {
      const base = { aperture: 6, shutter: 0, iso: 0 }, far = { aperture: [0, 1, 3], shutter: [5, 4, 3], iso: [4, 3, 2] };
      for (const t of pool) Object.assign(before, PATH_CTL[t].params(base[t]));
      after = Object.assign({}, before, PATH_CTL[tool].params(far[tool][lvl - 1]));
    } else {
      const mag = VT_TOOLS[tool].range[1] * [1.25, 0.9, 0.6][lvl - 1];
      after = { [tool]: pathRound(tool, sign * Math.min(VT_TOOLS[tool].max, mag)) };
    }
    const photo = pathPick(rnd, camera ? PATH_PHOTOS.aperture : PATH_PHOTOS[tool]);
    return { k: 'quiz', photo, imgs: [{ params: before, cap: 'before' }, { params: after, cap: 'after' }],
      q: camera ? PATH_Q.whichCam : PATH_Q.which, opts: pool.map(t => PATH_CTL[t] ? PATH_CTL[t].name : { tool: t }), a: pool.indexOf(tool), why: PATH_Q.whichWhy[tool] };
  },
  match(rnd, lvl, s) {
    if (s.ctl === 'hue' || s.ctl === 'mute') {
      const photo = pathPick(rnd, Object.keys(PATH_PHOTO_COLOURS)), c = pathColour(pathPick(rnd, PATH_PHOTO_COLOURS[photo]));
      const start = Math.round(((c.hue + 150 + rnd() * 60) % 360) / 5) * 5;
      return { k: 'match', photo, ctl: s.ctl, hue: true, target: c.hue, start, tol: PATH_HUE_TOL[lvl - 1], why: s.ctl === 'hue' ? PATH_Q.isolateWhy : PATH_Q.muteWhy };
    }
    const tool = s.ctl === 'any' ? pathPick(rnd, PATH_TONE) : s.ctl, def = VT_TOOLS[tool];
    const maxMag = Math.min(def.max, def.range[1] * [1, 1.3, 1.5][lvl - 1]);
    const steps = Math.max(1, Math.floor(maxMag / def.snap)), mag = def.snap * (1 + Math.floor(rnd() * steps));
    return { k: 'match', photo: pathPick(rnd, PATH_PHOTOS[tool]), ctl: tool, target: pathRound(tool, (rnd() < 0.5 ? -1 : 1) * mag), start: 0, pass: PATH_MATCH_PASS[lvl - 1], why: PATH_Q.matchWhy };
  },
  flaw(rnd, lvl, s) {
    const n = lvl + 1, a = Math.floor(rnd() * n), sev = lvl - 1;
    const spec = {
      clipHigh: { photos: ['snow', 'interior', 'lake', 'beach', 'umbrella'], bad: () => ({ exposure: [1.6, 1.25, 0.95][sev] }), ok: () => ({ exposure: pathRound('exposure', rnd() * 0.5 - 0.35) }) },
      clipLow: { photos: ['city', 'interior', 'portrait', 'waterfall', 'cafe'], bad: () => ({ exposure: -[1.9, 1.5, 1.2][sev] }), ok: () => ({ exposure: pathRound('exposure', rnd() * 0.5 - 0.15) }) },
      oversat: { photos: ['portrait', 'food', 'city', 'tulips', 'market', 'taxi'], bad: () => ({ saturation: [80, 65, 52][sev] }), ok: () => ({ saturation: Math.round(rnd() * 30 - 20) }) },
      cast: { photos: ['snow', 'interior', 'food', 'beach', 'harbour', 'kitchen'], bad: () => ({ temp: (rnd() < 0.5 ? -1 : 1) * [55, 42, 32][sev] }), ok: () => ({ temp: Math.round(rnd() * 12 - 6) }) },
    }[s.flaw];
    return { k: 'pick', photo: pathPick(rnd, spec.photos), opts: Array.from({ length: n }, (_, i) => i === a ? spec.bad() : spec.ok()), a, q: PATH_Q.flaw[s.flaw], why: PATH_Q.flawWhy[s.flaw] };
  },
  crop(rnd) {
    const set = pathPick(rnd, PATH_CROPS), swap = rnd() < 0.5;
    return { k: 'crop', photo: set.photo, opts: swap ? set.opts.slice().reverse() : set.opts, a: swap ? set.opts.length - 1 - set.a : set.a, q: set.q, why: set.why };
  },
  level(rnd, lvl) {
    const [lo, hi] = [[5, 8], [3, 5], [1.5, 3]][lvl - 1], mag = Math.round((lo + rnd() * (hi - lo)) * 2) / 2;
    return { k: 'level', photo: pathPick(rnd, ['lake', 'city', 'snow', 'harbour', 'beach']), angle: (rnd() < 0.5 ? -1 : 1) * mag, tol: PATH_LEVEL_TOL[lvl - 1], why: PATH_Q.levelWhy };
  },
  isolateName(rnd, lvl) {
    const photo = pathPick(rnd, Object.keys(PATH_PHOTO_COLOURS)), c = pathColour(pathPick(rnd, PATH_PHOTO_COLOURS[photo]));
    const { opts, a } = pathColourOptions(rnd, c, lvl + 2);
    return { k: 'quiz', photo, imgs: [{ params: { isolate: { hue: c.hue } } }], q: PATH_Q.isolateName, opts, a, why: PATH_Q.isolateWhy };
  },
  isolatePick(rnd, lvl) {
    const photo = pathPick(rnd, Object.keys(PATH_PHOTO_COLOURS)), c = pathColour(pathPick(rnd, PATH_PHOTO_COLOURS[photo]));
    const present = PATH_PHOTO_COLOURS[photo].filter(id => id !== c.id).map(pathColour);
    const others = [...present, ...pathShuffle(rnd, PATH_COLOURS.filter(o => o.id !== c.id && !present.includes(o)))].slice(0, Math.min(3, lvl + 1) - 1);
    const hues = pathShuffle(rnd, [c, ...others]);
    return { k: 'pick', photo, opts: hues.map(o => ({ isolate: { hue: o.hue } })), a: hues.indexOf(c), q: PATH_Q.isolatePick(c.name), why: PATH_Q.isolateWhy };
  },
  muteName(rnd, lvl) {
    const photo = pathPick(rnd, Object.keys(PATH_PHOTO_COLOURS)), c = pathColour(pathPick(rnd, PATH_PHOTO_COLOURS[photo]));
    const { opts, a } = pathColourOptions(rnd, c, lvl + 2);
    return { k: 'quiz', photo, imgs: [{ params: {}, cap: 'before' }, { params: { satHue: { hue: c.hue, amount: -100 } }, cap: 'after' }], q: PATH_Q.muteName, opts, a, why: PATH_Q.muteWhy };
  },
};
function pathQuizItem(rnd, item) {
  const order = pathShuffle(rnd, item.opts.map((_, i) => i));
  return { k: 'quiz', q: item.q, opts: order.map(i => item.opts[i]), a: order.indexOf(0), why: item.why };
}
function pathGenItem(rnd, lesson, lvl, spec) {
  return Object.assign(spec === 'quiz' ? pathQuizItem(rnd, pathPick(rnd, lesson.quiz)) : PATH_GEN[spec.g](rnd, lvl, spec), { lesson: lesson.id });
}
// One play of a lesson at a level: learn cards (level 1), then a shuffled mix of quiz and generated items.
function pathBuildLesson(lesson, lvl, rnd) {
  const n = PATH_GRADED[lvl - 1], gens = lesson.gens.filter(s => (s.from || 1) <= lvl);
  const quizN = gens.length ? Math.min(lesson.quiz.length, lvl === 1 ? 1 : 2) : Math.min(lesson.quiz.length, n);
  const bank = pathShuffle(rnd, lesson.quiz).slice(0, quizN).map(q => Object.assign(pathQuizItem(rnd, q), { lesson: lesson.id }));
  const made = [];
  let order = pathShuffle(rnd, gens);
  while (gens.length && made.length < n - bank.length) {
    if (!order.length) order = pathShuffle(rnd, gens);
    made.push(pathGenItem(rnd, lesson, lvl, order.shift()));
  }
  const learn = lvl === 1 ? lesson.learn.map(c => Object.assign({ k: 'learn', lesson: lesson.id }, c)) : [];
  return [...learn, ...pathShuffle(rnd, [...bank, ...made])];
}
// Review: items from lessons already started in a module, weighted towards past mistakes.
function pathBuildReview(state, moduleId, rnd) {
  const pool = pathModuleLessons(moduleId).filter(l => state.level[l.id]);
  if (!pool.length) return [];
  const weights = pool.map(l => 1 + 2 * (state.weak[l.id] || 0)), total = weights.reduce((a, b) => a + b, 0);
  return Array.from({ length: PATH_REVIEW_SIZE }, () => {
    let x = rnd() * total, i = 0;
    while (x >= weights[i] && i < pool.length - 1) { x -= weights[i]; i++; }
    const lesson = pool[i], lvl = Math.min(PATH_LEVELS, state.level[lesson.id]);
    const gens = lesson.gens.filter(s => (s.from || 1) <= lvl), specs = [...gens, ...(lesson.quiz.length ? ['quiz'] : [])];
    return pathGenItem(rnd, lesson, lvl, pathPick(rnd, specs));
  });
}

const PATH_TEXT = {
  en: {
    kicker: 'LEARNING PATH', title: 'Learn photo editing step by step', lead: 'Short lessons, one idea at a time. Every play is different, and each lesson has three levels.',
    streak: n => `${n} day${n === 1 ? '' : 's'}`, streakTitle: 'Daily streak', xp: 'XP', unit: n => `UNIT ${n}`,
    start: 'Start', locked: 'Finish level 1 of the previous lesson first', extra: 'Extra practice', levelOf: (n, m) => `Level ${n}/${m}`, practise: 'Practise',
    todayDone: 'Today’s lesson is done. Keep the streak going tomorrow!', todayTodo: 'Do one lesson today to keep your streak.',
    review: '🔁 Review: practise what you have learned', reviewHint: 'Finish a lesson first.',
    check: 'Check', next: 'Continue', close: 'Close lesson', correct: 'Correct!', wrong: 'Not quite', learnNext: 'Got it',
    again: 'This one comes back at the end of the lesson.', target: 'TARGET', yours: 'YOU', before: 'BEFORE', after: 'AFTER',
    matchQ: tool => `Make the right picture match the target with: ${tool}.`, levelQ: 'Straighten the picture.',
    matchScore: s => `Match ${s}/100`, angle: v => `${v > 0 ? '+' : ''}${v.toFixed(1)}°`, rotate: 'Rotate', goal: 'target',
    doneTitle: 'Lesson complete!', doneReview: 'Review complete!', doneXp: n => `+${n} XP`, doneAcc: n => `Accuracy ${n} %`, doneStreak: n => `🔥 Streak: ${n}`, doneBack: 'Continue',
    doneLevel: (n, m) => `Level ${n}/${m} reached`, allDone: 'Every lesson in this module has level 3. Try another module or keep reviewing!',
    progress: (a, b) => `${a}/${b} levels`,
  },
  fi: {
    kicker: 'OPPIMISPOLKU', title: 'Opi kuvankäsittely askel kerrallaan', lead: 'Lyhyitä oppitunteja, yksi asia kerrallaan. Tehtävät vaihtuvat joka kerta, ja jokaisessa oppitunnissa on kolme tasoa.',
    streak: n => `${n} pv`, streakTitle: 'Päiväputki', xp: 'XP', unit: n => `YKSIKKÖ ${n}`,
    start: 'Aloita', locked: 'Tee ensin edellisen oppitunnin taso 1', extra: 'Lisäharjoitus', levelOf: (n, m) => `Taso ${n}/${m}`, practise: 'Harjoittele',
    todayDone: 'Päivän oppitunti on tehty. Jatka putkea huomenna!', todayTodo: 'Tee tänään yksi oppitunti, niin putki jatkuu.',
    review: '🔁 Kertaus: harjoittele oppimaasi', reviewHint: 'Tee ensin yksi oppitunti.',
    check: 'Tarkista', next: 'Jatka', close: 'Sulje oppitunti', correct: 'Oikein!', wrong: 'Ei aivan', learnNext: 'Selvä',
    again: 'Tämä tehtävä tulee uudelleen oppitunnin lopussa.', target: 'TAVOITE', yours: 'SINÄ', before: 'ENNEN', after: 'JÄLKEEN',
    matchQ: tool => `Säädä oikea kuva tavoitteen näköiseksi: ${tool}.`, levelQ: 'Suorista kuva.',
    matchScore: s => `Osuma ${s}/100`, angle: v => `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')}°`, rotate: 'Kierto', goal: 'tavoite',
    doneTitle: 'Oppitunti valmis!', doneReview: 'Kertaus valmis!', doneXp: n => `+${n} XP`, doneAcc: n => `Tarkkuus ${n} %`, doneStreak: n => `🔥 Putki: ${n}`, doneBack: 'Jatka',
    doneLevel: (n, m) => `Taso ${n}/${m} saavutettu`, allDone: 'Kaikki tämän moduulin oppitunnit ovat tasolla 3. Kokeile toista moduulia tai kertaa!',
    progress: (a, b) => `${a}/${b} tasoa`,
  },
};

// ---------------------------------------------------------------- UI
if (typeof document !== 'undefined' && document.getElementById('path')) (() => {
  const $p = id => document.getElementById(id);
  const L = () => (typeof lang !== 'undefined' && lang === 'fi') ? 'fi' : 'en';
  const toolName = t => VT_TEXT[L()].tools[t] ? VT_TEXT[L()].tools[t].name : PATH_CTL[t] ? PATH_CTL[t].name[L()] : t;
  const P = () => PATH_TEXT[L()], tx = o => typeof o === 'string' ? o : o.tool ? toolName(o.tool) : o[L()];
  const fmt = (ctl, v) => PATH_CTL[ctl] ? (PATH_CTL[ctl].stops ? PATH_CTL[ctl].stops[v] : `${Math.round(v)}°`) : VT_TEXT[L()].tools[ctl].fmt(v);
  let state;
  const stored = (() => { try { return localStorage.getItem(PATH_KEY); } catch (e) { return null; } })();
  try { state = pathValidState(JSON.parse(stored || 'null')); } catch (e) { state = pathValidState(null); }
  const firstVisit = stored === null;
  const save = () => { try { localStorage.setItem(PATH_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } };
  const rnd = vtRandom((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);

  const photos = new Map();
  function photo(name) {
    if (!photos.has(name)) photos.set(name, new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = PATH_W; c.height = PATH_H;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, PATH_W, PATH_H);
        ok({ img, px: x.getImageData(0, 0, PATH_W, PATH_H).data });
      };
      img.onerror = () => { photos.delete(name); fail(new Error(name)); };
      img.src = './assets/trainer/' + name + '.webp';
    }));
    return photos.get(name);
  }
  function canvas(cls) { const c = document.createElement('canvas'); c.width = PATH_W; c.height = PATH_H; c.className = cls || 'pl-img'; return c; }
  function paint(c, pic, params, name) {
    const px = pathApply(pic.px, params, PATH_W, PATH_H, name);
    c.getContext('2d').putImageData(new ImageData(px, PATH_W, PATH_H), 0, 0);
    return px;
  }
  function histCanvas(px) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72; c.className = 'pl-hist';
    const x = c.getContext('2d'), bins = new Uint32Array(64);
    for (let i = 0; i < px.length; i += 4) bins[Math.min(63, (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) >> 2)]++;
    let max = 1; for (const b of bins) max = Math.max(max, b);
    x.fillStyle = '#0a1320'; x.fillRect(0, 0, 256, 72); x.fillStyle = '#67d9ca';
    bins.forEach((b, i) => { const h = Math.max(b ? 1 : 0, b / max * 66); x.fillRect(i * 4, 72 - h, 3.4, h); });
    return c;
  }
  function drawCrop(c, img, r) {
    const [fx, fy, fw, fh] = r, sw = fw * img.naturalWidth, sh = fh * img.naturalHeight;
    c.width = Math.round(PATH_H * sw / sh); c.height = PATH_H;
    c.getContext('2d').drawImage(img, fx * img.naturalWidth, fy * img.naturalHeight, sw, sh, 0, 0, c.width, c.height);
  }
  function drawGrid(c) {
    const x = c.getContext('2d'), w = c.width, h = c.height;
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath();
    for (const f of [1 / 3, 2 / 3]) { x.moveTo(w * f, 0); x.lineTo(w * f, h); x.moveTo(0, h * f); x.lineTo(w, h * f); }
    x.stroke();
  }
  function drawRotated(c, img, deg) {
    const x = c.getContext('2d'), w = c.width, h = c.height, k = pathCoverScale(w, h, deg);
    x.save(); x.fillStyle = '#080e16'; x.fillRect(0, 0, w, h);
    x.translate(w / 2, h / 2); x.rotate(deg * Math.PI / 180); x.scale(k, k);
    x.drawImage(img, -w / 2, -h / 2, w, h); x.restore();
    drawGrid(c);
  }
  function drawWheel() {
    const c = document.createElement('canvas'); c.width = 240; c.height = 240; c.className = 'pl-wheel';
    c.setAttribute('role', 'img');
    const x = c.getContext('2d');
    for (let a = 0; a < 360; a += 2) {
      x.beginPath(); x.moveTo(120, 120); x.arc(120, 120, 112, (a - 91) * Math.PI / 180, (a - 88) * Math.PI / 180);
      x.fillStyle = `hsl(${a},85%,55%)`; x.fill();
    }
    x.beginPath(); x.arc(120, 120, 50, 0, Math.PI * 2); x.fillStyle = '#0c1520'; x.fill();
    x.font = 'bold 12px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const col of PATH_COLOURS) {
      const r = (col.hue - 90) * Math.PI / 180; x.fillStyle = '#071a21';
      x.fillText(tx(col.name), 120 + Math.cos(r) * 82, 120 + Math.sin(r) * 82);
    }
    c.setAttribute('aria-label', PATH_COLOURS.map(col => tx(col.name)).join(', '));
    return c;
  }

  // ------------------------------------------------ home
  function moduleProgress(m) {
    const ls = pathModuleLessons(m.id);
    return [ls.reduce((a, l) => a + (state.level[l.id] || 0), 0), ls.length * PATH_LEVELS];
  }
  function renderHome() {
    const T = P(), today = pathToday(new Date());
    $p('plStreak').textContent = '🔥 ' + T.streak(pathStreakShown(state.streak, today));
    $p('plStreak').title = T.streakTitle;
    $p('plXp').textContent = '⚡ ' + state.xp + ' ' + T.xp;
    $p('plToday').textContent = state.streak.last === today ? T.todayDone : T.todayTodo;
    const mods = $p('plModules'); mods.replaceChildren();
    for (const m of PATH_MODULES) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-module' + (m.id === state.module ? ' active' : '');
      b.dataset.module = m.id; b.setAttribute('aria-pressed', String(m.id === state.module));
      const [a, all] = moduleProgress(m);
      b.innerHTML = '<span class="pl-module-icon" aria-hidden="true"></span><span class="pl-module-text"><small></small><strong></strong><span class="pl-module-bar"><i></i></span><small class="pl-module-count"></small></span>';
      b.querySelector('.pl-module-icon').textContent = m.icon;
      b.querySelector('small').textContent = tx(m.tag);
      b.querySelector('strong').textContent = tx(m.title);
      b.querySelector('i').style.width = `${Math.round(a / all * 100)}%`;
      b.querySelector('.pl-module-count').textContent = T.progress(a, all);
      mods.appendChild(b);
    }
    const mod = PATH_MODULES.find(m => m.id === state.module), anyStarted = pathModuleLessons(mod.id).some(l => state.level[l.id]);
    $p('plReview').textContent = T.review;
    $p('plReview').disabled = !anyStarted;
    $p('plReview').title = anyStarted ? '' : T.reviewHint;
    const box = $p('plUnits'); box.replaceChildren();
    let n = 0;
    mod.units.forEach((unit, ui) => {
      const sec = document.createElement('section'); sec.className = 'pl-unit';
      const head = document.createElement('div'); head.className = 'pl-unit-head';
      head.innerHTML = '<span class="kicker"></span><h3></h3>';
      head.querySelector('.kicker').textContent = T.unit(ui + 1);
      head.querySelector('h3').textContent = tx(unit.title);
      sec.appendChild(head);
      const nodes = document.createElement('div'); nodes.className = 'pl-nodes';
      for (const lesson of unit.lessons) {
        const status = pathLessonStatus(state, lesson.id), lv = state.level[lesson.id] || 0;
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'pl-node ' + status + ' pos' + (n++ % 4);
        b.dataset.pathLesson = lesson.id;
        b.disabled = status === 'locked';
        b.innerHTML = '<span class="pl-node-icon" aria-hidden="true"></span><span class="pl-node-dots" aria-hidden="true"></span><span class="pl-node-label"></span>';
        b.querySelector('.pl-node-icon').textContent = status === 'done' ? '👑' : lesson.icon;
        b.querySelector('.pl-node-dots').textContent = '●'.repeat(lv) + '○'.repeat(PATH_LEVELS - lv);
        const action = status === 'current' ? T.start : status === 'done' ? T.practise : status === 'started' ? T.levelOf(lv + 1, PATH_LEVELS) : '';
        b.querySelector('.pl-node-label').textContent = tx(lesson.title) + (status === 'current' ? ' · ' + T.start : '');
        b.setAttribute('aria-label', `${tx(lesson.title)}: ${status === 'locked' ? T.locked : T.levelOf(lv, PATH_LEVELS) + ' · ' + action}`);
        if (status === 'locked') b.title = T.locked;
        nodes.appendChild(b);
      }
      sec.appendChild(nodes);
      for (const extra of unit.extras || []) {
        const el = document.createElement(extra.href ? 'a' : 'button');
        el.className = 'pl-extra';
        if (extra.href) el.href = extra.href + '?lang=' + L(); else { el.type = 'button'; el.dataset.open = extra.mode; }
        el.innerHTML = '<span aria-hidden="true"></span><span></span><small></small>';
        el.children[0].textContent = extra.icon; el.children[1].textContent = tx(extra.title); el.children[2].textContent = T.extra;
        sec.appendChild(el);
      }
      box.appendChild(sec);
    });
    const allDone = pathModuleLessons(mod.id).every(l => (state.level[l.id] || 0) >= PATH_LEVELS);
    $p('plAllDone').hidden = !allDone;
    $p('plAllDone').textContent = T.allDone;
  }

  // ------------------------------------------------ playing
  let run = null;
  function startRun(items, info) {
    run = Object.assign({ items, queue: items.map((_, i) => i), total: items.length, passed: 0, mistakes: 0, missed: new Set(), answer: null, checked: false }, info);
    for (const ex of items) if (ex.photo) photo(ex.photo).catch(() => {});
    show('lesson');
    renderExercise();
  }
  function startLesson(id) {
    const lesson = PATH_LESSONS.find(l => l.id === id);
    if (!lesson || pathLessonStatus(state, id) === 'locked') return;
    const lv = state.level[id] || 0, level = Math.min(PATH_LEVELS, lv + 1);
    startRun(pathBuildLesson(lesson, level, rnd), { lesson, level, repeat: lv >= PATH_LEVELS, review: false });
  }
  function startReview() {
    const items = pathBuildReview(state, state.module, rnd);
    if (items.length) startRun(items, { lesson: null, level: 0, repeat: true, review: true });
  }
  function show(view) {
    $p('plHome').hidden = view !== 'home';
    $p('plLesson').hidden = view !== 'lesson';
    $p('plDone').hidden = view !== 'done';
    window.scrollTo(0, 0);
    if (view === 'home') {
      renderHome();
      const cur = $p('plUnits').querySelector('.pl-node.current, .pl-node.started');
      if (cur && cur.getBoundingClientRect().bottom > innerHeight && !$p('path').hidden) cur.scrollIntoView({ block: 'center' });
    }
  }
  function setAnswer(v) { run.answer = v; $p('plCheck').disabled = v === null; }
  function optionButton(label, content, i) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-opt'; b.dataset.opt = i;
    if (label) { const s = document.createElement('span'); s.className = 'pl-opt-key'; s.textContent = label; b.appendChild(s); }
    if (content) b.appendChild(content);
    b.addEventListener('click', () => {
      if (run.checked) return;
      b.parentElement.querySelectorAll('.pl-opt').forEach(o => o.classList.toggle('selected', o === b));
      setAnswer(i);
    });
    return b;
  }
  function question(text) { const h = document.createElement('h3'); h.className = 'pl-q'; h.textContent = text; return h; }
  function figure(c, cap) {
    const f = document.createElement('figure'); f.appendChild(c);
    if (cap) { const fc = document.createElement('figcaption'); fc.textContent = cap; f.appendChild(fc); }
    return f;
  }
  function slider(id, labelText, r, value, onInput) {
    const out = document.createElement('output'), input = document.createElement('input');
    input.type = 'range'; input.min = r.min; input.max = r.max; input.step = r.step; input.value = value; input.id = id;
    const label = document.createElement('label'); label.className = 'pl-slider-head'; label.htmlFor = id;
    label.append(labelText, out);
    input.addEventListener('input', () => onInput(Number(input.value), out));
    return { label, input, out };
  }
  function ctlRange(ctl) {
    if (ctl === 'angle') return { min: -10, max: 10, step: 0.5 };
    const c = PATH_CTL[ctl];
    if (c) return c.stops ? { min: 0, max: c.stops.length - 1, step: 1 } : { min: c.min, max: c.max, step: c.step };
    return VT_TOOLS[ctl];
  }

  async function renderExercise() {
    const ex = run.items[run.queue[0]], T = P(), body = $p('plBody');
    run.answer = null; run.checked = false;
    const pct = Math.round(run.passed / run.total * 100);
    $p('plBar').style.width = `${pct}%`;
    $p('plBar').parentElement.setAttribute('aria-valuenow', String(pct));
    $p('plFeedback').hidden = true; $p('plFeedback').className = 'pl-feedback';
    $p('plCheck').textContent = ex.k === 'learn' ? T.learnNext : T.check;
    $p('plCheck').disabled = ex.k !== 'learn';
    body.replaceChildren();
    body.dataset.kind = ex.k;
    body.dataset.ex = String(run.queue[0]);
    body.vaExercise = ex; // read by the end-to-end tests
    const token = run, slot = run.queue[0];
    let pic = null;
    try { pic = ex.photo ? await photo(ex.photo) : null; } catch (e) { pic = null; }
    if (run !== token || run.queue[0] !== slot || run.checked || body.childElementCount) return;
    if (ex.photo && !pic) { body.appendChild(question('…')); return; }
    const letters = 'ABCDE', grid = document.createElement('div'); grid.className = 'pl-grid';
    if (ex.k === 'learn') {
      body.append(question(tx(ex.title)));
      const p = document.createElement('p'); p.className = 'pl-text'; p.textContent = tx(ex.text); body.appendChild(p);
      if (ex.wheel) { body.appendChild(drawWheel()); return; }
      if (!ex.photo) return;
      const c = canvas(); body.appendChild(c);
      if (ex.grid) { paint(c, pic, {}, ex.photo); drawGrid(c); return; }
      const start = ex.ctl === 'aperture' ? 6 : 0;
      let hist = null, s = null;
      const draw = (v, out) => {
        if (ex.ctl === 'angle') { drawRotated(c, pic.img, v); out.textContent = T.angle(v); return; }
        const px = paint(c, pic, pathParams(ex.ctl, v), ex.photo);
        out.textContent = fmt(ex.ctl, v);
        if (ex.hist) { const nh = histCanvas(px); if (hist) hist.replaceWith(nh); else body.insertBefore(nh, s.label); hist = nh; }
      };
      s = slider('plDemo', ex.ctl === 'angle' ? T.rotate : toolName(ex.ctl), ctlRange(ex.ctl), start, draw);
      body.append(s.label, s.input);
      draw(start, s.out);
      return;
    }
    if (ex.k === 'quiz') {
      body.appendChild(question(tx(ex.q)));
      if (ex.imgs) {
        const pair = document.createElement('div'); pair.className = ex.imgs.length > 1 ? 'pl-pair' : 'pl-single';
        for (const im of ex.imgs) { const c = canvas(); paint(c, pic, im.params, ex.photo); pair.appendChild(figure(c, im.cap ? T[im.cap] : '')); }
        body.appendChild(pair);
      }
      const list = document.createElement('div'); list.className = 'pl-list' + (ex.opts.length > 3 ? ' pl-tools' : '');
      ex.opts.forEach((o, i) => { const s = document.createElement('span'); s.textContent = tx(o); list.appendChild(optionButton(ex.imgs ? null : letters[i], s, i)); });
      body.appendChild(list);
      return;
    }
    if (ex.k === 'pick') {
      body.appendChild(question(tx(ex.q)));
      ex.opts.forEach((params, i) => { const c = canvas(); paint(c, pic, params, ex.photo); grid.appendChild(optionButton(letters[i], c, i)); });
      body.appendChild(grid);
      return;
    }
    if (ex.k === 'crop') {
      body.appendChild(question(tx(ex.q)));
      grid.classList.add('pl-crops');
      ex.opts.forEach((r, i) => { const c = canvas(); drawCrop(c, pic.img, r); grid.appendChild(optionButton(letters[i], c, i)); });
      body.appendChild(grid);
      return;
    }
    if (ex.k === 'hist') {
      body.appendChild(question(tx(ex.q)));
      const c = canvas(); paint(c, pic, ex.show, ex.photo); body.appendChild(c);
      grid.classList.add('pl-hists');
      ex.opts.forEach((params, i) => grid.appendChild(optionButton(letters[i], histCanvas(pathApply(pic.px, params, PATH_W, PATH_H, ex.photo)), i)));
      body.appendChild(grid);
      return;
    }
    if (ex.k === 'match') {
      body.appendChild(question(T.matchQ(toolName(ex.ctl))));
      const pair = document.createElement('div'); pair.className = 'pl-pair';
      const tc = canvas(), yours = canvas();
      const target = paint(tc, pic, pathParams(ex.ctl, ex.target), ex.photo);
      pair.append(figure(tc, T.target), figure(yours, T.yours));
      body.appendChild(pair);
      const draw = (v, out) => {
        const px = paint(yours, pic, pathParams(ex.ctl, v), ex.photo);
        out.textContent = fmt(ex.ctl, v);
        return ex.hue ? v : vtScore(vtDifference(px, target));
      };
      const s = slider('plMatch', toolName(ex.ctl), ctlRange(ex.ctl), ex.start, (v, out) => { if (!run.checked) setAnswer(draw(v, out)); });
      body.append(s.label, s.input);
      draw(ex.start, s.out);
      return;
    }
    if (ex.k === 'level') {
      body.appendChild(question(T.levelQ));
      const c = canvas('pl-img pl-level'); body.appendChild(c);
      const s = slider('plLevel', T.rotate, ctlRange('angle'), 0, (v, out) => { if (!run.checked) { drawRotated(c, pic.img, ex.angle + v); out.textContent = T.angle(v); setAnswer(v); } });
      body.append(s.label, s.input);
      drawRotated(c, pic.img, ex.angle); s.out.textContent = T.angle(0);
    }
  }

  function check() {
    const ex = run.items[run.queue[0]], T = P();
    if (run.checked) { next(); return; }
    if (ex.k === 'learn') { run.passed++; run.queue = pathAdvance(run.queue, true); finishOrNext(); return; }
    if (run.answer === null) return;
    const ok = pathCheck(ex, run.answer);
    run.checked = true; run.lastOk = ok;
    if (!ok) { run.mistakes++; run.missed.add(run.queue[0]); state.weak[ex.lesson] = Math.min(9, (state.weak[ex.lesson] || 0) + 1); }
    else if (run.review && state.weak[ex.lesson]) state.weak[ex.lesson]--;
    $p('plBody').querySelectorAll('.pl-opt').forEach(o => {
      const i = Number(o.dataset.opt);
      o.disabled = true;
      if (i === ex.a) o.classList.add('right'); else if (o.classList.contains('selected')) o.classList.add('wrong');
      // After answering, show what each picture really was: this is where the eye learns the scale.
      if (ex.vals) { const tag = document.createElement('span'); tag.className = 'pl-opt-val'; tag.textContent = fmt(ex.ctl, ex.vals[i]); o.appendChild(tag); }
    });
    $p('plBody').querySelectorAll('input[type=range]').forEach(i => { i.disabled = true; });
    const fb = $p('plFeedback');
    fb.hidden = false; fb.className = 'pl-feedback ' + (ok ? 'good' : 'bad');
    $p('plFeedbackHead').textContent = ok ? T.correct : T.wrong;
    let extra = '';
    if (ex.k === 'match') extra = (ex.hue ? '' : T.matchScore(run.answer) + ' · ') + `${T.goal}: ${fmt(ex.ctl, ex.target)}. `;
    if (ex.k === 'level' && !ok) extra = `${T.goal}: ${T.angle(-ex.angle)}. `;
    $p('plFeedbackText').textContent = extra + tx(ex.why) + (ok ? '' : ' ' + T.again);
    $p('plCheck').textContent = T.next;
    $p('plCheck').disabled = false;
    $p('plCheck').focus();
  }
  function next() {
    if (run.lastOk) run.passed++;
    run.queue = pathAdvance(run.queue, run.lastOk);
    finishOrNext();
  }
  function finishOrNext() {
    if (run.queue.length) { renderExercise(); return; }
    const T = P(), today = pathToday(new Date());
    const gained = run.review ? PATH_XP_REPEAT + (run.mistakes === 0 ? PATH_XP_PERFECT : 0) : pathLessonXp(run.mistakes, run.repeat);
    if (run.lesson && !run.repeat) state.level[run.lesson.id] = Math.max(state.level[run.lesson.id] || 0, run.level);
    state.xp += gained;
    state.streak = pathStreakAfter(state.streak, today);
    save();
    const graded = run.items.filter(e => e.k !== 'learn').length;
    const acc = graded ? Math.round((graded - run.missed.size) / graded * 100) : 100;
    $p('plDoneTitle').textContent = run.review ? T.doneReview : T.doneTitle;
    $p('plDoneLevel').textContent = run.lesson ? T.doneLevel(state.level[run.lesson.id], PATH_LEVELS) : '';
    $p('plDoneXp').textContent = T.doneXp(gained);
    $p('plDoneAcc').textContent = T.doneAcc(acc);
    $p('plDoneStreak').textContent = T.doneStreak(T.streak(state.streak.count));
    $p('plDoneBack').textContent = T.doneBack;
    run = null;
    show('done');
  }

  function texts() {
    const T = P();
    document.querySelectorAll('[data-pl]').forEach(el => { const v = T[el.dataset.pl]; if (typeof v === 'string') el.textContent = v; });
    $p('plClose').setAttribute('aria-label', T.close); $p('plClose').title = T.close;
    if (!$p('plHome').hidden) renderHome();
    else if (run && !$p('plLesson').hidden) {
      if (run.checked) { $p('plFeedbackHead').textContent = run.lastOk ? T.correct : T.wrong; $p('plCheck').textContent = T.next; }
      else { $p('plBody').replaceChildren(); renderExercise(); }
    }
  }

  $p('plUnits').addEventListener('click', e => {
    const b = e.target.closest('[data-path-lesson]'); if (b && !b.disabled) { startLesson(b.dataset.pathLesson); return; }
    const o = e.target.closest('[data-open]'); if (o && window.vaSetMode) window.vaSetMode(o.dataset.open);
  });
  $p('plModules').addEventListener('click', e => { const b = e.target.closest('[data-module]'); if (!b) return; state.module = b.dataset.module; save(); renderHome(); });
  $p('plReview').addEventListener('click', startReview);
  $p('plCheck').addEventListener('click', check);
  $p('plClose').addEventListener('click', () => { run = null; show('home'); });
  $p('plDoneBack').addEventListener('click', () => show('home'));
  $p('langSelect').addEventListener('change', () => texts());

  texts();
  show('home');
  // Returning players whose home was the old lessons view see the new path once.
  if (firstVisit && window.vaMode && window.vaMode() === 'lessons' && window.vaSetMode) window.vaSetMode('path');
  if (firstVisit) save();
})();
