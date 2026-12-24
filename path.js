'use strict';
// Visual Academy 0.7.1 — Learning path engine (Polku): modules → units → lessons with three levels.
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
  exposure: ['snow', 'interior', 'lake', 'portrait', 'food', 'city', 'backlit', 'beach', 'harbour', 'market', 'taxi', 'cup', 'dog', 'flowerbed'],
  contrast: ['lake', 'city', 'portrait', 'snow', 'interior', 'beach', 'harbour', 'backlit', 'waterfall', 'cup', 'mountain'],
  temp: ['snow', 'interior', 'food', 'portrait', 'kitchen', 'beach', 'cafe', 'harbour', 'mountain', 'dog'],
  saturation: ['food', 'portrait', 'city', 'lake', 'interior', 'tulips', 'market', 'flower', 'taxi', 'flowerbed', 'dog', 'mountain'],
  aperture: ['portrait', 'food', 'flower', 'cafe', 'umbrella', 'taxi', 'cup', 'dog'],
  shutter: ['city', 'lake', 'snow', 'interior', 'waterfall', 'cyclist', 'harbour', 'beach', 'street', 'flowerbed'],
  iso: ['interior', 'city', 'lake', 'portrait', 'kitchen', 'cafe', 'market', 'street', 'cup'],
};
// How far apart options are at levels 1–3 (tone tools).
const PATH_STEP = { exposure: [1.2, 0.6, 0.35], contrast: [40, 22, 13], temp: [40, 22, 13], saturation: [60, 32, 20] };
const PATH_GAP = [3, 2, 1];             // stop distance between options for camera settings
const PATH_MATCH_PASS = [60, 70, 78];   // % of the starting error removed in a tone match or a repair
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
// How much of the starting error an edit removed, 0–100. A plain similarity score would pass subtle edits untouched.
function pathFixed(diff, start) {
  if (!(start > 0)) return 100;
  return Math.max(0, Math.min(100, Math.round(100 * (1 - diff / start))));
}
function pathCheck(ex, answer) {
  if (ex.k === 'learn') return true;
  if (ex.k === 'level') return Math.abs(ex.angle + answer) <= ex.tol;
  if (ex.k === 'match') return ex.hue ? pathHueDist(answer, ex.target) <= ex.tol : answer >= ex.pass;
  if (ex.k === 'fix') return answer >= ex.pass;
  if (ex.k === 'order') return Array.isArray(answer) && answer.length === ex.order.length && answer.every((v, i) => v === ex.order[i]);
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
// Box blur with a running sum: the cost does not grow with the radius. Edges repeat the border pixel.
function pathBoxBlur(src, w, h, rx, ry) {
  const tmp = new Float32Array(src.length), out = new Uint8ClampedArray(src.length);
  const pass = (from, to, len, lines, step, lineStep, r) => {
    const n = 2 * r + 1;
    for (let l = 0; l < lines; l++) for (let c = 0; c < 3; c++) {
      const at = i => from[l * lineStep + Math.min(len - 1, Math.max(0, i)) * step + c];
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += at(k);
      for (let i = 0; i < len; i++) { to[l * lineStep + i * step + c] = sum / n; sum += at(i + r + 1) - at(i - r); }
    }
  };
  pass(src, tmp, w, h, 4, w * 4, rx);
  pass(tmp, out, h, w, w * 4, 4, ry);
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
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

// Strong enough to see at a glance on level 1, subtler later.
function pathBig(tool, dir, lvl) {
  const v = Math.min(VT_TOOLS[tool].max, VT_TOOLS[tool].range[1] * [1.2, 0.95, 0.75][lvl - 1]);
  return pathRound(tool, dir === 'up' ? v : -v);
}
const PATH_CAMERA_BASE = { aperture: 6, shutter: 0, iso: 0 }, PATH_CAMERA_FAR = { aperture: 0, shutter: 5, iso: 4 };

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
      alts: pool.map(t => camera ? Object.assign({}, before, PATH_CTL[t].params(PATH_CAMERA_FAR[t])) : { [t]: pathBig(t, sign > 0 ? 'up' : 'down', 1) }),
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
    const steps = Math.max(2, Math.floor(maxMag / def.snap)), mag = def.snap * (2 + Math.floor(rnd() * (steps - 1)));
    return { k: 'match', photo: pathPick(rnd, PATH_PHOTOS[tool]), ctl: tool, target: pathRound(tool, (rnd() < 0.5 ? -1 : 1) * mag), start: 0, pass: PATH_MATCH_PASS[lvl - 1], why: PATH_Q.matchWhy };
  },
  flaw(rnd, lvl, s) {
    const n = lvl + 1, a = Math.floor(rnd() * n), sev = lvl - 1;
    const spec = {
      clipHigh: { photos: ['snow', 'interior', 'lake', 'beach', 'umbrella'], bad: () => ({ exposure: [1.6, 1.25, 0.95][sev] }), ok: () => ({ exposure: pathRound('exposure', rnd() * 0.5 - 0.35) }) },
      clipLow: { photos: ['city', 'interior', 'portrait', 'waterfall', 'cafe', 'cup'], bad: () => ({ exposure: -[1.9, 1.5, 1.2][sev] }), ok: () => ({ exposure: pathRound('exposure', rnd() * 0.5 - 0.15) }) },
      oversat: { photos: ['portrait', 'food', 'city', 'tulips', 'market', 'taxi', 'flowerbed', 'dog'], bad: () => ({ saturation: [80, 65, 52][sev] }), ok: () => ({ saturation: Math.round(rnd() * 30 - 20) }) },
      cast: { photos: ['snow', 'interior', 'food', 'beach', 'harbour', 'kitchen', 'mountain', 'dog'], bad: () => ({ temp: (rnd() < 0.5 ? -1 : 1) * [55, 42, 32][sev] }), ok: () => ({ temp: Math.round(rnd() * 12 - 6) }) },
    }[s.flaw];
    const opts = [], seen = new Set();
    while (opts.length < n) { const o = opts.length === a ? spec.bad() : spec.ok(), key = JSON.stringify(o); if (!seen.has(key)) { seen.add(key); opts.push(o); } }
    return { k: 'pick', flaw: s.flaw, photo: pathPick(rnd, spec.photos), opts, a, q: PATH_Q.flaw[s.flaw], why: PATH_Q.flawWhy[s.flaw] };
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
    return { k: 'quiz', photo, imgs: [{ params: { isolate: { hue: c.hue } } }], q: PATH_Q.isolateName, opts, a, alts: opts.map(o => ({ isolate: { hue: PATH_COLOURS.find(x => x.name === o).hue } })), why: PATH_Q.isolateWhy };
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
    return { k: 'quiz', photo, imgs: [{ params: {}, cap: 'before' }, { params: { satHue: { hue: c.hue, amount: -100 } }, cap: 'after' }], q: PATH_Q.muteName, opts, a, alts: opts.map(o => ({ satHue: { hue: PATH_COLOURS.find(x => x.name === o).hue, amount: -100 } })), why: PATH_Q.muteWhy };
  },
  // Before/after with a draggable divider: which tool, and in which direction?
  compare(rnd, lvl, s) {
    const all = s.tools.flatMap(t => ['up', 'down'].map(dir => ({ t, dir }))), hit = pathPick(rnd, all);
    const twin = all.find(o => o.t === hit.t && o.dir !== hit.dir), rest = pathShuffle(rnd, all.filter(o => o !== hit && o !== twin));
    const opts = pathShuffle(rnd, [hit, twin, ...rest.slice(0, lvl)]);
    return { k: 'compare', photo: pathPick(rnd, PATH_PHOTOS[hit.t]), after: { [hit.t]: pathBig(hit.t, hit.dir, lvl) }, opts: opts.map(o => PATH_CHANGE[o.t][o.dir]),
      alts: opts.map(o => ({ [o.t]: pathBig(o.t, o.dir, lvl) })), a: opts.indexOf(hit), q: PATH_Q.compare, why: PATH_Q.whichWhy[hit.t] };
  },
  // What happens if…? Options are the possible results, as pictures or as histograms.
  predict(rnd, lvl, s) {
    const ctl = s.ctl === 'any' ? pathPick(rnd, PATH_TONE) : s.ctl;
    if (PATH_CTL[ctl]) {
      const from = {}; for (const t of Object.keys(PATH_CAMERA_BASE)) Object.assign(from, PATH_CTL[t].params(PATH_CAMERA_BASE[t]));
      const tools = pathShuffle(rnd, [ctl, ...pathShuffle(rnd, Object.keys(PATH_CAMERA_BASE).filter(t => t !== ctl)).slice(0, Math.min(2, lvl))]);
      return { k: 'predict', photo: pathPick(rnd, PATH_PHOTOS.aperture), ctl, from, opts: tools.map(t => Object.assign({}, from, PATH_CTL[t].params(PATH_CAMERA_FAR[t]))),
        labels: tools.map(t => ({ ctl: t, v: PATH_CAMERA_FAR[t] })), a: tools.indexOf(ctl), q: PATH_PREDICT[ctl].up, why: PATH_PREDICT_WHY[ctl] };
    }
    const dir = rnd() < 0.5 ? 'up' : 'down', opp = dir === 'up' ? 'down' : 'up';
    const pool = s.as === 'hist' ? ['exposure', 'contrast'] : PATH_TONE, other = pathPick(rnd, pool.filter(t => t !== ctl));
    const res = pathShuffle(rnd, [{ ctl, v: pathBig(ctl, dir, lvl), hit: true }, { ctl, v: pathBig(ctl, opp, lvl) }, { ctl: other, v: pathBig(other, rnd() < 0.5 ? 'up' : 'down', lvl) }].slice(0, lvl + 1));
    return { k: 'predict', as: s.as, photo: pathPick(rnd, PATH_PHOTOS[ctl]), ctl, from: {}, opts: res.map(o => ({ [o.ctl]: o.v })), labels: res.map(o => ({ ctl: o.ctl, v: o.v })),
      a: res.findIndex(o => o.hit), q: PATH_PREDICT[ctl][dir], why: PATH_PREDICT_WHY[ctl] };
  },
  // Tap 3–4 versions into order. `order` lists option indices from the weakest effect to the strongest.
  order(rnd, lvl, s) {
    const stops = PATH_CTL[s.ctl], n = lvl < 3 || stops ? 3 : 4;
    const vals = pathShuffle(rnd, pathSpread(rnd, s.ctl, n, Math.min(2, lvl))), fx = vals.map(v => pathFx(s.ctl, v));
    return { k: 'order', photo: pathPick(rnd, PATH_PHOTOS[s.ctl]), ctl: s.ctl, vals, opts: vals.map(v => pathParams(s.ctl, v)),
      order: vals.map((_, i) => i).sort((a, b) => fx[a] - fx[b]), q: PATH_ORDER[s.ctl], why: PATH_Q[s.ctl].why };
  },
  // Repair a faulty picture with no target to copy. Level 1 names the symptom; later the learner finds the tool,
  // and on level 3 both sliders are needed.
  fix(rnd, lvl, s) {
    const pool = s.tools === 'any' ? PATH_TONE : s.tools, tool = pathPick(rnd, pool), dir = rnd() < 0.5 ? 'up' : 'down';
    const flaw = { [tool]: pathBig(tool, dir, Math.min(2, lvl)) }, tools = [tool];
    if (lvl > 1 && pool.length > 1) {
      const extra = pathPick(rnd, pool.filter(t => t !== tool)); tools.push(extra);
      if (lvl > 2) flaw[extra] = pathBig(extra, rnd() < 0.5 ? 'up' : 'down', 3);
      tools.sort((a, b) => PATH_TONE.indexOf(a) - PATH_TONE.indexOf(b));
    }
    return { k: 'fix', photo: pathPick(rnd, PATH_PHOTOS[tool]), flaw, tools, pass: PATH_MATCH_PASS[lvl - 1], q: tools.length > 1 ? PATH_Q.fixAny : PATH_FIX[tool][dir], why: PATH_Q.fixWhy };
  },
  term(rnd, lvl, s) {
    const id = pathPick(rnd, s.terms), hit = PATH_TERMS.find(t => t.id === id), others = pathShuffle(rnd, PATH_TERMS.filter(t => t !== hit)).slice(0, lvl + 1);
    const opts = pathShuffle(rnd, [hit, ...others]);
    return { k: 'quiz', q: PATH_Q.term(hit.short), opts: opts.map(t => t.term), a: opts.indexOf(hit), why: hit.text, demo: hit.demo };
  },
};
// Recognise first, then reason, then do: a lesson climbs even though its content is random.
const PATH_STAGE = { quiz: 0, pick: 0, hist: 1, crop: 1, compare: 1, predict: 1, order: 2, level: 2, match: 3, fix: 3 };
// Splits text into plain strings and { t: term, s: text } for words found in the glossary (each term once).
function pathGloss(text, lng) {
  const hits = [];
  for (const t of PATH_TERMS) {
    const re = new RegExp(t.re[lng], t.cs ? 'gu' : 'giu');
    for (let m; (m = re.exec(text));) {
      const end = m.index + m[0].length;
      if (/\p{L}/u.test(text[m.index - 1] || '') || /\p{L}/u.test(text[end] || '')) continue;
      hits.push({ t, i: m.index, end }); break;
    }
  }
  hits.sort((a, b) => a.i - b.i || b.end - a.end);
  const out = []; let pos = 0;
  for (const h of hits) { if (h.i < pos) continue; if (h.i > pos) out.push(text.slice(pos, h.i)); out.push({ t: h.t, s: text.slice(h.i, h.end) }); pos = h.end; }
  if (pos < text.length) out.push(text.slice(pos));
  return out;
}
function pathQuizItem(rnd, item) {
  const order = pathShuffle(rnd, item.opts.map((_, i) => i));
  return { k: 'quiz', q: item.q, opts: order.map(i => item.opts[i]), a: order.indexOf(0), why: item.why, demo: item.demo,
    ...(item.show ? { photo: item.show.photo, imgs: [{ params: item.show.params }] } : {}) };
}
function pathGenItem(rnd, lesson, lvl, spec) {
  return Object.assign(spec === 'quiz' ? pathQuizItem(rnd, pathPick(rnd, lesson.quiz)) : PATH_GEN[spec.g](rnd, lvl, spec), { lesson: lesson.id, lvl, spec });
}
// A new version of an exercise that went wrong, so that it has to be understood and not remembered.
function pathRetry(rnd, ex) {
  const lesson = PATH_LESSONS.find(l => l.id === ex.lesson);
  return ex.spec === 'quiz' ? Object.assign(pathQuizItem(rnd, lesson.quiz.find(q => q.q === ex.q)), { lesson: ex.lesson, lvl: ex.lvl, spec: 'quiz' }) : pathGenItem(rnd, lesson, ex.lvl, ex.spec);
}
// One play of a lesson at a level: learn cards (level 1), then a shuffled mix of quiz and generated items.
function pathBuildLesson(lesson, lvl, rnd) {
  const n = PATH_GRADED[lvl - 1], gens = lesson.gens.filter(s => (s.from || 1) <= lvl);
  const quizN = gens.length ? Math.min(lesson.quiz.length, lvl === 1 ? 1 : 2) : Math.min(lesson.quiz.length, n);
  const bank = pathShuffle(rnd, lesson.quiz).slice(0, quizN).map(q => Object.assign(pathQuizItem(rnd, q), { lesson: lesson.id, lvl, spec: 'quiz' }));
  const made = [], used = new Set();
  // Different exercise kinds first, and a fresh photo for each when there is a choice.
  const mix = () => { const all = pathShuffle(rnd, gens), kinds = new Set(), first = [], later = []; for (const g of all) { (kinds.has(g.g) ? later : first).push(g); kinds.add(g.g); } return [...first, ...later]; };
  let order = mix();
  while (gens.length && made.length < n - bank.length) {
    if (!order.length) order = mix();
    const spec = order.shift();
    let ex = pathGenItem(rnd, lesson, lvl, spec);
    for (let i = 0; i < 8 && ex.photo && used.has(ex.photo); i++) ex = pathGenItem(rnd, lesson, lvl, spec);
    if (ex.photo) used.add(ex.photo);
    made.push(ex);
  }
  const learn = lvl === 1 ? lesson.learn.map(c => Object.assign({ k: 'learn', lesson: lesson.id }, c)) : [];
  return [...learn, ...pathShuffle(rnd, [...bank, ...made]).sort((a, b) => PATH_STAGE[a.k] - PATH_STAGE[b.k])];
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
    again: 'You get a new one like this at the end.', target: 'TARGET', yours: 'YOU', before: 'BEFORE', after: 'AFTER',
    matchQ: tool => `Make the right picture match the target with: ${tool}.`, levelQ: 'Straighten the picture with the guide lines.',
    matchScore: s => `Match ${s} %`, angle: v => `${v > 0 ? '+' : ''}${v.toFixed(1)}°`, rotate: 'Rotate', goal: 'target',
    doneTitle: 'Lesson complete!', doneReview: 'Review complete!', doneXp: n => `+${n} XP`, doneAcc: n => `Accuracy ${n} %`, doneStreak: n => `🔥 Streak: ${n}`, doneBack: 'Continue',
    doneLevel: (n, m) => `Level ${n}/${m} reached`, allDone: 'Every lesson in this module has level 3. Try another module or keep reviewing!',
    progress: (a, b) => `${a}/${b} levels`,
    heroNew: 'START HERE', heroNext: 'CONTINUE', heroPractise: 'KEEP IT FRESH', heroGo: 'Start lesson', reviewShort: '🔁 Review', glossary: '📖 Glossary', glossaryTitle: 'Glossary', glossaryLead: 'Tap a word. The same words are underlined in the lessons.', allTerms: 'All words', closeGloss: 'Close', recall: 'Teaching',
    step: (a, b) => `${a}/${b}`, tapCompare: 'Tap the options to compare them in the same spot.', now: 'NOW', result: 'RESULT', holdNow: 'Hold the picture to see where you started.', start0: 'START', divider: 'Before and after divider',
    yourPick: 'YOUR ANSWER', rightPick: 'RIGHT', otherPick: 'COMPARE', lookHere: 'LOOK HERE', original: 'ORIGINAL', picked: (a, b) => `You chose ${a}, the right one is ${b}. `, clipped: (p, high) => `${p} % ${high ? 'burnt out' : 'blocked'}`,
    fixScore: s => `You removed ${s} % of the error. `, orderRight: 'The right order is shown above. ', undo: 'Tap a picture again to take it back.', remember: 'REMEMBER THIS', nextLesson: t => `Next: ${t}`, toPath: 'Back to the path',
  },
  fi: {
    kicker: 'OPPIMISPOLKU', title: 'Opi kuvankäsittely askel kerrallaan', lead: 'Lyhyitä oppitunteja, yksi asia kerrallaan. Tehtävät vaihtuvat joka kerta, ja jokaisessa oppitunnissa on kolme tasoa.',
    streak: n => `${n} pv`, streakTitle: 'Päiväputki', xp: 'XP', unit: n => `YKSIKKÖ ${n}`,
    start: 'Aloita', locked: 'Tee ensin edellisen oppitunnin taso 1', extra: 'Lisäharjoitus', levelOf: (n, m) => `Taso ${n}/${m}`, practise: 'Harjoittele',
    todayDone: 'Päivän oppitunti on tehty. Jatka putkea huomenna!', todayTodo: 'Tee tänään yksi oppitunti, niin putki jatkuu.',
    review: '🔁 Kertaus: harjoittele oppimaasi', reviewHint: 'Tee ensin yksi oppitunti.',
    check: 'Tarkista', next: 'Jatka', close: 'Sulje oppitunti', correct: 'Oikein!', wrong: 'Ei aivan', learnNext: 'Selvä',
    again: 'Saat samasta asiasta uuden tehtävän lopussa.', target: 'TAVOITE', yours: 'SINÄ', before: 'ENNEN', after: 'JÄLKEEN',
    matchQ: tool => `Säädä oikea kuva tavoitteen näköiseksi: ${tool}.`, levelQ: 'Suorista kuva apuviivojen avulla.',
    matchScore: s => `Osuma ${s} %`, angle: v => `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')}°`, rotate: 'Kierto', goal: 'tavoite',
    doneTitle: 'Oppitunti valmis!', doneReview: 'Kertaus valmis!', doneXp: n => `+${n} XP`, doneAcc: n => `Tarkkuus ${n} %`, doneStreak: n => `🔥 Putki: ${n}`, doneBack: 'Jatka',
    doneLevel: (n, m) => `Taso ${n}/${m} saavutettu`, allDone: 'Kaikki tämän moduulin oppitunnit ovat tasolla 3. Kokeile toista moduulia tai kertaa!',
    progress: (a, b) => `${a}/${b} tasoa`,
    heroNew: 'ALOITA TÄSTÄ', heroNext: 'JATKA TÄSTÄ', heroPractise: 'PIDÄ TAITO YLLÄ', heroGo: 'Aloita oppitunti', reviewShort: '🔁 Kertaus', glossary: '📖 Sanasto', glossaryTitle: 'Sanasto', glossaryLead: 'Napauta sanaa. Samat sanat on alleviivattu oppitunneilla.', allTerms: 'Kaikki sanat', closeGloss: 'Sulje', recall: 'Opetus',
    step: (a, b) => `${a}/${b}`, tapCompare: 'Napauta vaihtoehtoja ja vertaa niitä samassa kohdassa.', now: 'NYT', result: 'TULOS', holdNow: 'Pidä kuvaa pohjassa, niin näet lähtötilanteen.', start0: 'ALKU', divider: 'Ennen ja jälkeen -jakoviiva',
    yourPick: 'VASTAUKSESI', rightPick: 'OIKEA', otherPick: 'VERTAA', lookHere: 'KATSO TÄSTÄ', original: 'ALKUPERÄINEN', picked: (a, b) => `Valitsit ${a}, oikea on ${b}. `, clipped: (p, high) => `${p} % ${high ? 'puhki' : 'tukossa'}`,
    fixScore: s => `Poistit virheestä ${s} %. `, orderRight: 'Oikea järjestys näkyy yllä. ', undo: 'Napauta kuvaa uudelleen, jos haluat perua.', remember: 'MUISTA TÄMÄ', nextLesson: t => `Seuraava: ${t}`, toPath: 'Takaisin polulle',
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

  // Each photo is kept at two sizes: small for options, big for the picture being studied.
  const PATH_BIG = 480, photos = new Map();
  function photo(name) {
    if (!photos.has(name)) photos.set(name, new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => {
        const read = w => {
          const c = document.createElement('canvas'); c.width = w; c.height = w * PATH_H / PATH_W;
          const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
          return x.getImageData(0, 0, c.width, c.height).data;
        };
        ok({ img, px: read(PATH_W), big: read(PATH_BIG) });
      };
      img.onerror = () => { photos.delete(name); fail(new Error(name)); };
      img.src = './assets/trainer/' + name + '.webp';
    }));
    return photos.get(name);
  }
  function canvas(cls, big) { const c = document.createElement('canvas'); c.width = big ? PATH_BIG : PATH_W; c.height = c.width * PATH_H / PATH_W; c.className = cls || 'pl-img'; return c; }
  function paint(c, pic, params, name) {
    const px = pathApply(c.width === PATH_BIG ? pic.big : pic.px, params, c.width, c.height, name);
    c.getContext('2d').putImageData(new ImageData(px, c.width, c.height), 0, 0);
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
  function renderHero(mod) {
    const T = P(), next = pathNextLesson(state, mod.id), list = pathModuleLessons(mod.id);
    const lesson = list.find(l => l.id === next) || list.find(l => state.level[l.id] < PATH_LEVELS) || list[0], lv = state.level[lesson.id] || 0;
    const hero = $p('plHero'), withPhoto = lesson.learn.find(c => c.photo);
    hero.innerHTML = '<img alt="" loading="lazy"><div class="pl-hero-text"><span class="kicker"></span><h2></h2><p></p><button type="button" class="primary-btn"></button></div>';
    hero.querySelector('img').src = `./assets/trainer/${withPhoto ? withPhoto.photo : 'tulips'}.webp`;
    hero.querySelector('.kicker').textContent = (!list.some(l => state.level[l.id]) ? T.heroNew : next ? T.heroNext : T.heroPractise) + (lv ? ' · ' + T.levelOf(Math.min(PATH_LEVELS, lv + 1), PATH_LEVELS).toUpperCase() : '');
    hero.querySelector('h2').textContent = tx(lesson.title);
    hero.querySelector('p').textContent = tx(lesson.goal);
    const go = hero.querySelector('button'); go.textContent = T.heroGo; go.dataset.heroLesson = lesson.id;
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
      b.innerHTML = '<span class="pl-module-icon" aria-hidden="true"></span><strong></strong><span class="pl-module-bar"><i></i></span><small class="pl-module-count"></small>';
      b.querySelector('.pl-module-icon').textContent = m.icon;
      b.querySelector('strong').textContent = tx(m.short);
      b.title = tx(m.title);
      b.querySelector('i').style.width = `${Math.round(a / all * 100)}%`;
      b.querySelector('.pl-module-count').textContent = T.progress(a, all);
      mods.appendChild(b);
    }
    const mod = PATH_MODULES.find(m => m.id === state.module), anyStarted = pathModuleLessons(mod.id).some(l => state.level[l.id]);
    renderHero(mod);
    $p('plReview').textContent = T.reviewShort;
    $p('plReview').disabled = !anyStarted;
    $p('plReview').title = anyStarted ? T.review : T.reviewHint;
    $p('plGlossary').textContent = T.glossary;
    const box = $p('plUnits'); box.replaceChildren();
    mod.units.forEach((unit, ui) => {
      const sec = document.createElement('section'); sec.className = 'pl-unit';
      const head = document.createElement('div'); head.className = 'pl-unit-head';
      head.innerHTML = '<div><span class="kicker"></span><h3></h3></div><span class="pl-unit-count"></span>';
      head.querySelector('.kicker').textContent = T.unit(ui + 1);
      head.querySelector('h3').textContent = tx(unit.title);
      head.querySelector('.pl-unit-count').textContent = T.progress(unit.lessons.reduce((n, l) => n + (state.level[l.id] || 0), 0), unit.lessons.length * PATH_LEVELS);
      sec.appendChild(head);
      const nodes = document.createElement('div'); nodes.className = 'pl-nodes';
      for (const lesson of unit.lessons) {
        const status = pathLessonStatus(state, lesson.id), lv = state.level[lesson.id] || 0;
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'pl-node ' + status;
        b.dataset.pathLesson = lesson.id;
        b.disabled = status === 'locked';
        b.innerHTML = '<span class="pl-node-icon" aria-hidden="true"></span><span class="pl-node-text"><strong class="pl-node-label"></strong><small></small></span><span class="pl-node-side"><span class="pl-node-dots" aria-hidden="true"></span><span class="pl-node-action"></span></span>';
        b.querySelector('.pl-node-icon').textContent = status === 'done' ? '👑' : status === 'locked' ? '🔒' : lesson.icon;
        b.querySelector('.pl-node-dots').textContent = '●'.repeat(lv) + '○'.repeat(PATH_LEVELS - lv);
        const action = status === 'current' ? T.start : status === 'done' ? T.practise : status === 'started' ? T.levelOf(lv + 1, PATH_LEVELS) : '';
        b.querySelector('.pl-node-label').textContent = tx(lesson.title);
        b.querySelector('small').textContent = tx(lesson.goal);
        b.querySelector('.pl-node-action').textContent = action;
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

  // ------------------------------------------------ glossary and before/after divider
  // Text with glossary words as tappable, underlined buttons.
  function rich(el, text) {
    el.replaceChildren(...pathGloss(text, L()).map(p => {
      if (typeof p === 'string') return document.createTextNode(p);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-term'; b.dataset.term = p.t.id; b.textContent = p.s;
      b.addEventListener('click', () => openTerm(p.t));
      return b;
    }));
    return el;
  }
  // Two pictures in the same spot with a divider: drag on the picture or use the arrow keys.
  function wipe(left, right, capL, capR) {
    const box = document.createElement('div'), range = document.createElement('input'), bar = document.createElement('span');
    box.className = 'pl-wipe'; left.className = 'pl-wipe-a'; right.className = 'pl-wipe-b'; bar.className = 'pl-wipe-bar';
    const cap = (t, c) => { const s = document.createElement('span'); s.className = 'pl-cap ' + c; s.textContent = t; return s; };
    range.type = 'range'; range.min = 0; range.max = 100; range.value = 50; range.className = 'pl-wipe-range'; range.setAttribute('aria-label', P().divider);
    const set = v => { v = Math.max(0, Math.min(100, v)); range.value = v; box.style.setProperty('--cut', v + '%'); };
    const drag = e => { const r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    range.addEventListener('input', () => set(Number(range.value)));
    box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); drag(e); });
    box.addEventListener('pointermove', e => { if (box.hasPointerCapture(e.pointerId)) drag(e); });
    box.append(right, left, bar, cap(capL, 'left'), cap(capR, 'right'), range);
    set(50);
    return box;
  }
  function wipeOf(pic, name, a, b, capL, capR) {
    const l = canvas('', true), r = canvas('', true); paint(l, pic, a, name); paint(r, pic, b, name);
    return wipe(l, r, capL, capR);
  }
  // The teaching cards of the current exercise's lesson, for when something was missed.
  async function openRecall() {
    if (!run) return;
    const lesson = PATH_LESSONS.find(l => l.id === run.items[run.queue[0]].lesson), T = P(), dlg = $p('plTerm'), body = $p('plTermBody');
    $p('plTermTitle').textContent = tx(lesson.title);
    $p('plTermClose').setAttribute('aria-label', T.closeGloss); $p('plTermAll').hidden = true;
    body.replaceChildren(); body.dataset.term = 'lesson-' + lesson.id;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    for (const card of lesson.learn) {
      const h = document.createElement('p'), p = document.createElement('p'), slot = document.createElement('div');
      h.className = 'pl-term-short'; h.textContent = tx(card.title); p.className = 'pl-term-text'; rich(p, tx(card.text));
      body.append(h, p, slot);
      if (card.wheel) { slot.appendChild(drawWheel()); continue; }
      const tone = PATH_TONE.includes(card.ctl) && !card.start && VT_TOOLS[card.ctl].range[1], demo = card.demo || (card.start ? { photo: card.photo, a: { [card.ctl]: card.start }, b: {} } : null) || (tone ? { photo: card.photo, a: { [card.ctl]: -tone }, b: { [card.ctl]: tone } } : null);
      const name = demo ? demo.photo : card.photo;
      if (!name) continue;
      photo(name).then(pic => {
        if (!slot.isConnected) return;
        if (demo) { slot.appendChild(card.demo || card.start ? wipeOf(pic, name, demo.a, demo.b, T.before, T.after) : wipeOf(pic, name, demo.a, demo.b, fmt(card.ctl, -tone), fmt(card.ctl, tone))); return; }
        const c = canvas('pl-img', true); paint(c, pic, {}, name); if (card.grid) drawGrid(c); slot.appendChild(c);
      }).catch(() => {});
    }
  }
  async function openTerm(term) {
    const T = P(), dlg = $p('plTerm'), body = $p('plTermBody');
    $p('plTermTitle').textContent = term ? tx(term.term) : T.glossaryTitle;
    $p('plTermClose').setAttribute('aria-label', T.closeGloss);
    $p('plTermAll').textContent = T.allTerms; $p('plTermAll').hidden = !term;
    body.replaceChildren();
    const p = (cls, text) => { const e = document.createElement('p'); e.className = cls; e.textContent = text; body.appendChild(e); };
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    if (!term) {
      p('pl-term-text', T.glossaryLead);
      const list = document.createElement('div'); list.className = 'pl-term-list';
      for (const t of PATH_TERMS.slice().sort((a, b) => tx(a.term).localeCompare(tx(b.term), L()))) {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.term = t.id;
        const s = document.createElement('strong'), d = document.createElement('small'); s.textContent = tx(t.term); d.textContent = tx(t.short); b.append(s, d);
        b.addEventListener('click', () => openTerm(t)); list.appendChild(b);
      }
      body.appendChild(list);
      return;
    }
    p('pl-term-short', tx(term.short) + '.'); p('pl-term-text', tx(term.text));
    body.dataset.term = term.id;
    if (!term.demo) return;
    try {
      const pic = await photo(term.demo.photo);
      if (body.dataset.term === term.id && !body.querySelector('.pl-wipe') && body.querySelector('.pl-term-short')) body.appendChild(wipeOf(pic, term.demo.photo, term.demo.a, term.demo.b, T.before, T.after));
    } catch (e) { /* the definition is enough without the picture */ }
  }

  // ------------------------------------------------ playing
  let run = null;
  function startRun(items, info) {
    run = Object.assign({ items, queue: items.map((_, i) => i), total: items.length, passed: 0, mistakes: 0, missed: new Set(), answer: null, checked: false }, info);
    for (const ex of items) if (ex.photo) photo(ex.photo).catch(() => {});
    // The phone's back button closes the lesson. Embedded viewers may refuse history changes; ✕ works without them.
    try { if (!(history.state && history.state.plLesson)) history.pushState({ plLesson: true }, ''); } catch (e) { /* no back button support */ }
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
    document.body.classList.toggle('pl-focus', view !== 'home'); // a lesson fills the screen
    window.scrollTo(0, 0);
    if (view === 'home') renderHome();
  }
  function goHome() {
    run = null;
    show('home');
    if (history.state && history.state.plLesson) history.back(); // drop the lesson's history entry
  }
  function setAnswer(v) { run.answer = v; $p('plCheck').disabled = v === null; }
  function optionButton(label, content, i, onSelect) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-opt'; b.dataset.opt = i;
    if (label) { const s = document.createElement('span'); s.className = 'pl-opt-key'; s.textContent = label; b.appendChild(s); }
    if (content) b.appendChild(content);
    b.addEventListener('click', () => {
      if (run.checked) return;
      b.parentElement.querySelectorAll('.pl-opt').forEach(o => { o.classList.toggle('selected', o === b); o.setAttribute('aria-pressed', String(o === b)); });
      if (onSelect) onSelect(i);
      setAnswer(i);
    });
    return b;
  }
  function question(text) { const h = document.createElement('h3'); h.className = 'pl-q'; h.textContent = text; return h; }
  function note(text) { const p = document.createElement('p'); p.className = 'pl-note'; p.textContent = text; return p; }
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
  // One big picture that shows whichever option was tapped, so differences are compared in the same spot.
  // Holding it shows `held` (the starting point) when given.
  function stage(pic, name, first, cap, held, heldCap) {
    const c = canvas('pl-img', true), f = figure(c, cap), fc = f.querySelector('figcaption');
    let now = first, nowCap = cap;
    f.className = 'pl-stage';
    const set = (params, text) => { now = params; nowCap = text; paint(c, pic, params, name); fc.textContent = text; };
    if (held) {
      c.addEventListener('pointerdown', () => { paint(c, pic, held, name); fc.textContent = heldCap; });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(t, () => { if (fc.textContent === heldCap) set(now, nowCap); });
      c.addEventListener('contextmenu', e => e.preventDefault());
      c.classList.add('holdable');
    }
    set(first, cap);
    return { el: f, set, canvas: c };
  }
  const LETTERS = 'ABCDE';

  // Each exercise kind draws itself into the body. `pic` is the loaded photo.
  const DRAW = {
    learn(ex, pic, body) {
      const p = document.createElement('p'); p.className = 'pl-text'; rich(p, tx(ex.text));
      body.append(question(tx(ex.title)), p);
      if (ex.wheel) { body.appendChild(drawWheel()); return; }
      if (ex.demo) { body.appendChild(wipeOf(pic, ex.demo.photo, ex.demo.a, ex.demo.b, P().before, P().after)); return; }
      if (!ex.photo) return;
      const c = canvas('', true); body.appendChild(c);
      if (!ex.grid && !ex.ctl) { paint(c, pic, {}, ex.photo); return; }
      if (ex.grid) { paint(c, pic, {}, ex.photo); drawGrid(c); return; }
      const start = ex.start || (ex.ctl === 'aperture' ? 6 : 0);
      let hist = null, s = null;
      const draw = (v, out) => {
        if (ex.ctl === 'angle') { drawRotated(c, pic.img, v); out.textContent = P().angle(v); return; }
        const px = paint(c, pic, pathParams(ex.ctl, v), ex.photo);
        out.textContent = fmt(ex.ctl, v);
        if (ex.hist) { const nh = histCanvas(px); if (hist) hist.replaceWith(nh); else body.insertBefore(nh, s.label); hist = nh; }
      };
      s = slider('plDemo', ex.ctl === 'angle' ? P().rotate : toolName(ex.ctl), ctlRange(ex.ctl), start, draw);
      body.append(s.label, s.input);
      draw(start, s.out);
    },
    quiz(ex, pic, body) {
      const q = question(''); body.appendChild(q);
      if (ex.photo) rich(q, tx(ex.q)); else q.textContent = tx(ex.q);
      if (ex.imgs && ex.imgs.length > 1) body.appendChild(wipeOf(pic, ex.photo, ex.imgs[0].params, ex.imgs[1].params, P().before, P().after));
      else if (ex.imgs) { const c = canvas('', true); paint(c, pic, ex.imgs[0].params, ex.photo); body.appendChild(c); }
      list(ex, body);
    },
    compare(ex, pic, body) {
      body.append(question(tx(ex.q)), wipeOf(pic, ex.photo, {}, ex.after, P().before, P().after));
      list(ex, body);
    },
    pick(ex, pic, body, grid) {
      rich(body.appendChild(question('')), tx(ex.q));
      const st = ex.opts.length > 2 ? stage(pic, ex.photo, ex.opts[0], LETTERS[0]) : null;
      if (st) body.append(st.el, note(P().tapCompare));
      grid.classList.add('n' + ex.opts.length);
      ex.opts.forEach((params, i) => { const c = canvas(); paint(c, pic, params, ex.photo); grid.appendChild(optionButton(LETTERS[i], c, i, st && (() => st.set(params, LETTERS[i])))); });
      body.appendChild(grid);
    },
    crop(ex, pic, body, grid) {
      body.appendChild(question(tx(ex.q)));
      grid.classList.add('pl-crops');
      ex.opts.forEach((r, i) => { const c = canvas(); drawCrop(c, pic.img, r); grid.appendChild(optionButton(LETTERS[i], c, i)); });
      body.appendChild(grid);
      run.reveal = () => grid.querySelectorAll('canvas').forEach(drawGrid); // the thirds show why
    },
    hist(ex, pic, body, grid) {
      rich(body.appendChild(question('')), tx(ex.q));
      const c = canvas('', true); paint(c, pic, ex.show, ex.photo); body.appendChild(c);
      grid.classList.add('pl-hists');
      ex.opts.forEach((params, i) => grid.appendChild(optionButton(LETTERS[i], histCanvas(pathApply(pic.px, params, PATH_W, PATH_H, ex.photo)), i)));
      body.appendChild(grid);
    },
    predict(ex, pic, body, grid) {
      const T = P();
      rich(body.appendChild(question('')), tx(ex.q));
      const st = stage(pic, ex.photo, ex.from, T.now, ex.from, T.now); body.append(st.el);
      if (ex.as !== 'hist') body.appendChild(note(T.tapCompare + ' ' + T.holdNow));
      grid.classList.add(ex.as === 'hist' ? 'pl-hists' : 'pl-thumbs');
      ex.opts.forEach((params, i) => {
        const small = ex.as === 'hist' ? histCanvas(pathApply(pic.px, params, PATH_W, PATH_H, ex.photo)) : canvas();
        if (ex.as !== 'hist') paint(small, pic, params, ex.photo);
        grid.appendChild(optionButton(LETTERS[i], small, i, ex.as === 'hist' ? null : () => st.set(params, LETTERS[i])));
      });
      body.appendChild(grid);
      run.reveal = () => play(st, ex);
    },
    order(ex, pic, body, grid) {
      const st = stage(pic, ex.photo, ex.opts[0], '1.'), picked = [];
      body.append(question(tx(ex.q)), st.el, note(P().undo));
      st.set(ex.opts[0], '…');
      grid.classList.add('pl-thumbs', 'n' + ex.opts.length);
      ex.opts.forEach((params, i) => {
        const c = canvas(), b = document.createElement('button'), n = document.createElement('span');
        paint(c, pic, params, ex.photo);
        b.type = 'button'; b.className = 'pl-opt'; b.dataset.opt = i; n.className = 'pl-opt-num'; b.append(c, n);
        b.addEventListener('click', () => {
          if (run.checked) return;
          const at = picked.indexOf(i);
          if (at >= 0) picked.splice(at, 1); else picked.push(i);
          grid.querySelectorAll('.pl-opt').forEach(o => {
            const k = picked.indexOf(Number(o.dataset.opt));
            o.classList.toggle('selected', k >= 0); o.querySelector('.pl-opt-num').textContent = k >= 0 ? k + 1 : '';
            o.setAttribute('aria-pressed', String(k >= 0));
          });
          st.set(params, at >= 0 ? '…' : `${picked.length}.`);
          setAnswer(picked.length === ex.opts.length ? picked.slice() : null);
        });
        grid.appendChild(b);
      });
      body.appendChild(grid);
      // The pictures move into the right order, so the scale can be read from left to right.
      run.reveal = () => {
        st.el.remove();
        ex.order.forEach((opt, k) => {
          const o = grid.querySelector(`[data-opt="${opt}"]`), good = run.answer[k] === opt;
          o.classList.remove('selected'); o.classList.add(good ? 'right' : 'wrong'); o.querySelector('.pl-opt-num').textContent = k + 1;
          grid.appendChild(o);
        });
      };
    },
    match(ex, pic, body) {
      const T = P();
      body.appendChild(question(T.matchQ(toolName(ex.ctl))));
      const pair = document.createElement('div'); pair.className = 'pl-pair';
      const tc = canvas(), yours = canvas();
      const target = paint(tc, pic, pathParams(ex.ctl, ex.target), ex.photo);
      pair.append(figure(tc, T.target), figure(yours, T.yours));
      body.appendChild(pair);
      let d0 = 0;
      const draw = (v, out) => {
        const px = paint(yours, pic, pathParams(ex.ctl, v), ex.photo);
        out.textContent = fmt(ex.ctl, v);
        run.values = { [ex.ctl]: v };
        if (ex.hue) return v;
        const done = pathFixed(vtDifference(px, target), d0);
        return Math.abs(v - ex.target) <= VT_TOOLS[ex.ctl].tol ? Math.max(done, ex.pass) : done;
      };
      if (!ex.hue) d0 = vtDifference(pathApply(pic.px, {}, PATH_W, PATH_H, ex.photo), target);
      const s = slider('plMatch', toolName(ex.ctl), ctlRange(ex.ctl), ex.start, (v, out) => { if (!run.checked) setAnswer(draw(v, out)); });
      body.append(s.label, s.input);
      draw(ex.start, s.out);
    },
    fix(ex, pic, body) {
      const T = P(), values = Object.fromEntries(ex.tools.map(t => [t, 0]));
      const mix = () => { const p = Object.assign({}, ex.flaw); for (const t of ex.tools) p[t] = (p[t] || 0) + values[t]; return p; };
      const st = stage(pic, ex.photo, ex.flaw, T.yours, ex.flaw, T.start0);
      body.append(question(tx(ex.q)), st.el);
      const base = pathApply(pic.px, {}, PATH_W, PATH_H, ex.photo), px0 = pathApply(pic.px, ex.flaw, PATH_W, PATH_H, ex.photo), d0 = vtDifference(px0, base);
      let hist = ex.tools.some(t => t === 'exposure' || t === 'contrast') ? histCanvas(px0) : null;
      if (hist) body.appendChild(hist);
      body.appendChild(note(T.holdNow));
      run.values = values; run.mix = mix;
      for (const t of ex.tools) {
        const s = slider('plFix-' + t, toolName(t), ctlRange(t), 0, (v, out) => {
          if (run.checked) return;
          values[t] = v; out.textContent = fmt(t, v);
          st.set(mix(), T.yours);
          const px = pathApply(pic.px, mix(), PATH_W, PATH_H, ex.photo), done = pathFixed(vtDifference(px, base), d0);
          if (hist) { const nh = histCanvas(px); hist.replaceWith(nh); hist = nh; }
          const near = ex.tools.every(k => Math.abs(values[k] + (ex.flaw[k] || 0)) <= VT_TOOLS[k].tol);
          setAnswer(near ? Math.max(done, ex.pass) : done);
        });
        s.out.textContent = fmt(t, 0);
        body.append(s.label, s.input);
      }
    },
    level(ex, pic, body) {
      const c = canvas('pl-img pl-level', true); body.append(question(P().levelQ), c);
      const s = slider('plLevel', P().rotate, ctlRange('angle'), 0, (v, out) => { if (!run.checked) { drawRotated(c, pic.img, ex.angle + v); out.textContent = P().angle(v); setAnswer(v); } });
      body.append(s.label, s.input);
      drawRotated(c, pic.img, ex.angle); s.out.textContent = P().angle(0);
      run.reveal = () => { if (!run.lastOk) drawRotated(c, pic.img, 0); };
    },
  };
  function list(ex, body) {
    const el = document.createElement('div'); el.className = 'pl-list' + (ex.opts.length > 3 && ex.photo ? ' pl-tools' : '');
    ex.opts.forEach((o, i) => { const s = document.createElement('span'); s.textContent = tx(o); el.appendChild(optionButton(ex.photo ? null : LETTERS[i], s, i)); });
    body.appendChild(el);
  }
  // Plays the asked change on the big picture, from the start to the result.
  function play(st, ex) {
    const to = ex.opts[ex.a], T = P(), token = run, slot = run.queue[0];
    if (PATH_CTL[ex.ctl] || matchMedia('(prefers-reduced-motion: reduce)').matches) { st.set(to, T.result); return; }
    const t0 = performance.now(), step = t => {
      if (run !== token || run.queue[0] !== slot || !st.canvas.isConnected) return;
      const k = Math.max(0, Math.min(1, (t - t0 - 250) / 1000)), e = k * k * (3 - 2 * k);
      st.set({ [ex.ctl]: to[ex.ctl] * e }, k < 1 ? T.now + ' → ' + T.result : T.result);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  async function renderExercise() {
    const ex = run.items[run.queue[0]], T = P(), body = $p('plBody');
    run.answer = null; run.checked = false; run.reveal = null; run.values = null; run.mix = null;
    const pct = Math.round(run.passed / run.total * 100);
    $p('plBar').style.width = `${pct}%`;
    $p('plBar').parentElement.setAttribute('aria-valuenow', String(pct));
    $p('plRecall').hidden = ex.k === 'learn';
    $p('plRecall').textContent = '💡 ' + T.recall;
    $p('plStep').textContent = T.step(Math.min(run.total, run.passed + 1), run.total);
    $p('plFeedback').hidden = true; $p('plFeedback').className = 'pl-feedback';
    $p('plCheck').textContent = ex.k === 'learn' ? T.learnNext : T.check;
    $p('plCheck').disabled = ex.k !== 'learn';
    body.replaceChildren();
    body.classList.remove('answered');
    body.dataset.kind = ex.k;
    body.dataset.ex = String(run.queue[0]);
    body.vaExercise = ex; // read by the end-to-end tests
    window.scrollTo(0, 0);
    const token = run, slot = run.queue[0];
    const src = ex.photo || (ex.k === 'learn' && ex.demo && ex.demo.photo);
    let pic = null;
    try { pic = src ? await photo(src) : null; } catch (e) { pic = null; }
    if (run !== token || run.queue[0] !== slot || run.checked || body.childElementCount) return;
    if (src && !pic) { body.appendChild(question('…')); return; }
    const grid = document.createElement('div'); grid.className = 'pl-grid';
    DRAW[ex.k](ex, pic, body, grid);
  }

  // ------------------------------------------------ picture evidence after an answer
  function clipMap(pic, name, params, high) {
    const c = canvas(), px = paint(c, pic, params, name); let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (high ? Math.min(px[i], px[i + 1], px[i + 2]) < 252 : Math.max(px[i], px[i + 1], px[i + 2]) > 6) continue;
      n++; px[i] = high ? 255 : 40; px[i + 1] = high ? 50 : 120; px[i + 2] = high ? 60 : 255;
    }
    c.getContext('2d').putImageData(new ImageData(px, PATH_W, PATH_H), 0, 0);
    return { el: c, text: P().clipped(Math.round(n / (px.length / 4) * 100), high) };
  }
  function swatch(pic, name, params, vivid) {
    const px = pathApply(pic.px, params, PATH_W, PATH_H, name), src = pic.px, sum = [0, 0, 0], el = document.createElement('span'); let n = 0;
    const chroma = i => Math.max(src[i], src[i + 1], src[i + 2]) - Math.min(src[i], src[i + 1], src[i + 2]);
    let cut = 0;
    if (vivid) { const all = []; for (let i = 0; i < src.length; i += 16) all.push(chroma(i)); all.sort((a, b) => b - a); cut = all[Math.floor(all.length * 0.05)]; }
    for (let i = 0; i < px.length; i += 4) if (!vivid || chroma(i) >= cut) { sum[0] += px[i]; sum[1] += px[i + 1]; sum[2] += px[i + 2]; n++; }
    el.className = 'pl-swatch'; el.style.background = `rgb(${sum.map(v => Math.round(v / Math.max(1, n))).join(',')})`;
    return { el };
  }
  function loupe(pic, name, params, ctl) {
    const big = canvas('', true); paint(big, pic, params, name);
    const c = canvas(), w = big.width / 3, h = big.height / 3, x = ctl === 'aperture' ? 0.02 : 0.36, y = ctl === 'aperture' ? 0.12 : 0.42;
    c.getContext('2d').drawImage(big, big.width * x, big.height * y, w, h, 0, 0, c.width, c.height);
    return { el: c };
  }
  function tiles(pairs, text) {
    const box = document.createElement('section'), h = document.createElement('span'), row = document.createElement('div'), p = note(tx(text));
    box.className = 'pl-why'; h.className = 'section-label'; h.textContent = P().lookHere; row.className = 'pl-pair';
    for (const [cap, t] of pairs) { const f = figure(t.el, cap); if (t.text) { const s = document.createElement('small'); s.textContent = t.text; f.appendChild(s); } row.appendChild(f); }
    box.append(h, row, p);
    return box;
  }
  function evidence(ex, pic, answer, ok) {
    const T = P(), name = ex.photo;
    const shown = params => { const c = canvas(); paint(c, pic, params, name); return { el: c }; };
    const pair = (make, text) => {
      const other = ok ? (ex.a + 1) % ex.opts.length : answer;
      const one = i => [`${LETTERS[i]} · ${i === ex.a ? T.rightPick : ok ? T.otherPick : T.yourPick}`, make(ex.opts[i])];
      return tiles([one(other), one(ex.a)], text);
    };
    if (ex.k === 'pick') {
      const kind = ex.flaw === 'cast' ? 'temp' : ex.flaw === 'oversat' ? 'saturation' : ex.flaw || ex.ctl;
      if (kind === 'exposure' || kind === 'contrast') return pair(p => ({ el: histCanvas(pathApply(pic.px, p, PATH_W, PATH_H, name)) }), PATH_LOOK[kind]);
      if (kind === 'clipHigh' || kind === 'clipLow') return pair(p => clipMap(pic, name, p, kind === 'clipHigh'), PATH_LOOK[kind]);
      if (kind === 'temp' || kind === 'saturation') return pair(p => swatch(pic, name, p, kind === 'saturation'), PATH_LOOK[kind]);
      if (PATH_LOOK[kind]) return pair(p => loupe(pic, name, p, kind), PATH_LOOK[kind]);
      return null;
    }
    if (ex.k === 'hist') return pair(shown, PATH_LOOK.hist);
    if (ex.alts && !ok) return tiles([[T.yourPick, shown(ex.alts[answer])], [T.rightPick, shown(ex.k === 'compare' ? ex.after : ex.imgs[ex.imgs.length - 1].params)]], PATH_LOOK.chosen);
    if (ex.k === 'order' && ex.opts.length < 4) return wipeOf(pic, name, ex.opts[ex.order[0]], ex.opts[ex.order[ex.order.length - 1]], '1', String(ex.order.length));
    if (ex.k === 'fix') return wipeOf(pic, name, run.mix(), {}, T.yours, T.original);
    if (ex.k === 'match' && !ok) return wipeOf(pic, name, pathParams(ex.ctl, run.values[ex.ctl]), pathParams(ex.ctl, ex.target), T.yours, T.target);
    return null;
  }

  async function check() {
    const ex = run.items[run.queue[0]], T = P(), body = $p('plBody');
    if (run.checked) { next(); return; }
    if (ex.k === 'learn') { run.passed++; run.queue = pathAdvance(run.queue, true); finishOrNext(); return; }
    if (run.answer === null) return;
    const ok = pathCheck(ex, run.answer), answer = run.answer;
    run.checked = true; run.lastOk = ok;
    if (!ok) { run.mistakes++; run.missed.add(run.queue[0]); state.weak[ex.lesson] = Math.min(9, (state.weak[ex.lesson] || 0) + 1); }
    else if (run.review && state.weak[ex.lesson]) state.weak[ex.lesson]--;
    body.classList.add('answered');
    body.querySelectorAll('.pl-opt').forEach(o => {
      const i = Number(o.dataset.opt);
      o.disabled = true;
      if (ex.k !== 'order') { if (i === ex.a) o.classList.add('right'); else if (o.classList.contains('selected')) o.classList.add('wrong'); }
      // After answering, show what each picture really was: this is where the eye learns the scale.
      const was = ex.vals ? fmt(ex.ctl, ex.vals[i]) : ex.labels ? (PATH_CTL[ex.labels[i].ctl] ? '' : toolName(ex.labels[i].ctl) + ' ') + fmt(ex.labels[i].ctl, ex.labels[i].v) : '';
      if (was) { const tag = document.createElement('span'); tag.className = 'pl-opt-val'; tag.textContent = was; o.appendChild(tag); }
    });
    body.querySelectorAll('input[type=range]:not(.pl-wipe-range)').forEach(i => { i.disabled = true; });
    if (run.reveal) run.reveal();
    const fb = $p('plFeedback');
    fb.hidden = false; fb.className = 'pl-feedback ' + (ok ? 'good' : 'bad');
    $p('plFeedbackHead').textContent = ok ? T.correct : T.wrong;
    let extra = '';
    if (ex.k === 'match') extra = (ex.hue ? '' : T.matchScore(answer) + ' · ') + `${T.goal}: ${fmt(ex.ctl, ex.target)}. `;
    if (ex.k === 'fix') extra = T.fixScore(answer) + ex.tools.map(t => `${toolName(t)}, ${T.goal}: ${fmt(t, -(ex.flaw[t] || 0))}. `).join('');
    if (ex.k === 'order' && !ok) extra = T.orderRight;
    if (ex.k === 'level' && !ok) extra = `${T.goal}: ${T.angle(-ex.angle)}. `;
    if (!ok && (ex.k === 'pick' || ex.k === 'hist' || ex.k === 'predict')) extra = T.picked(LETTERS[answer], LETTERS[ex.a]);
    rich($p('plFeedbackText'), extra + tx(ex.why) + (ok ? '' : ' ' + T.again));
    $p('plCheck').textContent = T.next;
    $p('plCheck').disabled = false;
    $p('plCheck').focus({ preventScroll: true });
    // Pictures behind the explanation. A text question may bring its own before/after pair.
    const token = run, slot = run.queue[0], src = ex.demo ? ex.demo.photo : ex.photo;
    if (!src) return;
    let pic = null; try { pic = await photo(src); } catch (e) { return; }
    if (run !== token || !run.checked || run.queue[0] !== slot) return;
    const el = !ex.demo ? evidence(ex, pic, answer, ok) : wipeOf(pic, src, ex.demo.a, ex.demo.b, T.before, T.after);
    if (!el) return;
    el.classList.add('pl-evidence');
    if (ex.k === 'match') body.querySelector('.pl-pair').replaceWith(el);
    else if (ex.k === 'fix') body.querySelector('.pl-stage').replaceWith(el);
    else if (ex.k === 'pick' && body.querySelector('.pl-stage')) {
      const other = ok ? (ex.a + 1) % ex.opts.length : answer;
      body.querySelector('.pl-stage').replaceWith(wipeOf(pic, src, ex.opts[other], ex.opts[ex.a], ok ? `${LETTERS[other]} · ${T.otherPick}` : `${LETTERS[other]} · ${T.yourPick}`, `${LETTERS[ex.a]} · ${T.rightPick}`));
      body.appendChild(el);
    }
    else body.appendChild(el);
    const over = el.getBoundingClientRect().bottom - $p('plFoot').getBoundingClientRect().top;
    if (over > 0) window.scrollBy({ top: over + 10, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function next() {
    if (run.lastOk) run.passed++;
    else { const slot = run.queue[0]; run.items[slot] = pathRetry(rnd, run.items[slot]); }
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
    // One thing to remember: this lesson's rule, or in a review the rule of the lesson that went wrong.
    const missed = [...run.missed].map(i => run.items[i].lesson), about = run.lesson || PATH_LESSONS.find(l => l.id === (missed[0] || run.items[0].lesson));
    $p('plDoneTipHead').textContent = T.remember; rich($p('plDoneTip'), tx(about.tip));
    const nextId = run.lesson && pathNextLesson(state, run.lesson.module), nextLesson = PATH_LESSONS.find(l => l.id === nextId);
    $p('plDoneNext').hidden = !nextLesson;
    if (nextLesson) { $p('plDoneNext').textContent = T.nextLesson(tx(nextLesson.title)); $p('plDoneNext').dataset.next = nextId; }
    $p('plDoneBack').textContent = T.toPath;
    $p('plDoneBack').className = nextLesson ? 'secondary-btn' : 'primary-btn';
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
  $p('plHero').addEventListener('click', e => { const b = e.target.closest('[data-hero-lesson]'); if (b) startLesson(b.dataset.heroLesson); });
  $p('plClose').addEventListener('click', goHome);
  $p('plDoneBack').addEventListener('click', goHome);
  $p('plDoneNext').addEventListener('click', () => startLesson($p('plDoneNext').dataset.next));
  $p('plGlossary').addEventListener('click', () => openTerm(null));
  $p('plRecall').addEventListener('click', openRecall);
  $p('plTermClose').addEventListener('click', () => $p('plTerm').close());
  $p('plTermAll').addEventListener('click', () => openTerm(null));
  $p('plTerm').addEventListener('click', e => { if (e.target === $p('plTerm')) $p('plTerm').close(); });
  window.addEventListener('popstate', () => { if ($p('plHome').hidden) { run = null; if ($p('plTerm').open) $p('plTerm').close(); show('home'); } });
  $p('langSelect').addEventListener('change', () => texts());

  texts();
  show('home');
  // Returning players whose home was the old lessons view see the new path once.
  if (firstVisit && window.vaMode && window.vaMode() === 'lessons' && window.vaSetMode) window.vaSetMode('path');
  if (firstVisit) save();
})();
