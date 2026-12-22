'use strict';
// Visual Academy 0.3.0 — Eye trainer (Silmätreeni).
// A perception game: the left half of the picture shows a target edit, the right half shows yours.
// Move the same sliders every photo editor has until the seam disappears. The score is measured
// from real pixel differences, and every round ends with what each tool did and why.
// The pure functions at the top have no DOM access so tests can run them in Node.

const VT_KEY = 'visual-academy-trainer-01';
const VT_W = 480, VT_H = 270, VT_ROUNDS = 5, VT_UNLOCK = 7;

// Ranges follow common editors loosely: exposure in EV stops, the rest in -100…100 style units.
// `range` = magnitude used for targets, `snap` = targets land on round values (+0.75 EV, +30) so they are
// findable by eye, `tol` = "spot on" tolerance in the round feedback.
const VT_TOOLS = {
  exposure:   { min: -2,  max: 2,  step: 0.05, range: [0.5, 1.25], snap: 0.25, tol: 0.15 },
  contrast:   { min: -50, max: 50, step: 1,    range: [20, 45],    snap: 10,   tol: 7 },
  temp:       { min: -60, max: 60, step: 1,    range: [15, 40],    snap: 10,   tol: 7 },
  saturation: { min: -80, max: 80, step: 1,    range: [30, 60],    snap: 10,   tol: 10 },
};
const VT_TOOL_ORDER = ['exposure', 'contrast', 'temp', 'saturation'];

// Scene indices are part of saved runs. Keep the three original slots and append new ones.
const VT_SCENES = [
  { draw: vtHarbor }, { draw: vtMarket }, { draw: vtForest },
  { photo: 'snow' }, { photo: 'interior' }, { photo: 'lake' },
  { photo: 'portrait' }, { photo: 'food' }, { photo: 'city' },
];
function vtPhotos(...names) {
  return names.map(name => VT_SCENES.findIndex(scene => scene.photo === name));
}

// One phenomenon first, then combinations (APP-SPEC: "Yksi ilmiö ensin, sitten yhdistäminen").
const VT_LEVELS = [
  { id: 'exposure',   tools: ['exposure'], scenes: vtPhotos('snow', 'interior', 'lake', 'city') },
  { id: 'contrast',   tools: ['contrast'], scenes: vtPhotos('city', 'snow', 'portrait', 'interior') },
  { id: 'light',      tools: ['exposure', 'contrast'], scenes: vtPhotos('interior', 'lake', 'city', 'snow') },
  { id: 'temp',       tools: ['temp'], scenes: vtPhotos('interior', 'food', 'portrait', 'lake') },
  { id: 'saturation', tools: ['saturation'], scenes: vtPhotos('food', 'portrait', 'lake') },
  { id: 'color',      tools: ['temp', 'saturation'], scenes: vtPhotos('food', 'portrait', 'lake', 'interior') },
  // In the final level some tools are left untouched on purpose: knowing what NOT to adjust is a skill.
  { id: 'all',        tools: VT_TOOL_ORDER, scenes: vtPhotos('food', 'portrait', 'lake', 'interior', 'city'), zeroChance: 0.3 },
];
function vtScenePool(level, round) {
  return level === 0 && round < 2 ? [0, 1, 2] : VT_LEVELS[level].scenes;
}
function vtPickScene(level, round, rnd, previous) {
  const pool = vtScenePool(level, round).filter(i => i !== previous);
  return pool[Math.floor(rnd() * pool.length)];
}

const VT_LIN = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});
function vtEncode(l) {
  l = Math.max(0, Math.min(1, l));
  return l <= 0.0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
}
// Contrast blends towards a smoothstep S-curve around middle gray. |k| <= 0.5 keeps the curve monotonic,
// so tonal order never reverses; positive values push tones apart, negative values compress them.
function vtContrast(x, c) {
  const k = c / 100, s = x * x * (3 - 2 * x);
  return x + 2 * k * (s - x);
}
function vtOutLut(contrast) {
  const n = 4096, lut = new Uint8ClampedArray(n + 1);
  for (let i = 0; i <= n; i++) lut[i] = Math.round(255 * vtContrast(vtEncode(i / n), contrast));
  return lut;
}
// White balance and exposure act on linear light (like a raw converter); contrast and
// saturation act on display values. Highlights clip when exposure pushes them past white.
function vtApply(src, p) {
  const out = new Uint8ClampedArray(src.length), n = 4096, lut = vtOutLut(p.contrast || 0);
  const ev = Math.pow(2, p.exposure || 0), t = (p.temp || 0) / 100;
  const rm = ev * Math.pow(2, 1.0 * t), gm = ev * Math.pow(2, 0.15 * t), bm = ev * Math.pow(2, -1.1 * t);
  const sat = 1 + (p.saturation || 0) / 100;
  for (let i = 0; i < src.length; i += 4) {
    let r = lut[Math.min(n, Math.round(VT_LIN[src[i]] * rm * n))];
    let g = lut[Math.min(n, Math.round(VT_LIN[src[i + 1]] * gm * n))];
    let b = lut[Math.min(n, Math.round(VT_LIN[src[i + 2]] * bm * n))];
    if (sat !== 1) {
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = y + (r - y) * sat; g = y + (g - y) * sat; b = y + (b - y) * sat;
    }
    out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 255;
  }
  return out;
}
// Mean absolute difference per channel (0–255), sampled on every second pixel.
function vtDifference(a, b) {
  let sum = 0, count = 0;
  for (let i = 0; i < a.length; i += 8) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    count += 3;
  }
  return count ? sum / count : 0;
}
// A difference of ~2 levels is invisible on a phone and still scores 100. Calibrated (after Teemu's
// first play: "hankalaa") so that missing exposure by 0.1 EV or the other tools by ~10 earns three stars,
// and 0.3 EV still earns two.
function vtScore(diff) {
  return Math.max(0, Math.min(100, Math.round(100 * Math.exp(-Math.max(0, diff - 2) / 28))));
}
function vtStars(score) { return score >= 80 ? 3 : score >= 60 ? 2 : score >= 35 ? 1 : 0; }
// Hint: which way each tool still has to go. Using it caps the round at two stars.
function vtHintDirection(tool, yours, target) {
  const d = (target || 0) - (yours || 0);
  return Math.abs(d) <= VT_TOOLS[tool].tol ? 'near' : d > 0 ? 'up' : 'down';
}

function vtRandom(seed) {
  seed = seed >>> 0;
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}
function vtMakeTarget(level, rnd) {
  const target = { exposure: 0, contrast: 0, temp: 0, saturation: 0 };
  let changed = 0;
  for (const tool of level.tools) {
    if (level.zeroChance && rnd() < level.zeroChance) continue;
    const def = VT_TOOLS[tool], [lo, hi] = def.range;
    const v = (lo + rnd() * (hi - lo)) * (rnd() < 0.5 ? -1 : 1);
    target[tool] = Math.round(Math.round(v / def.snap) * def.snap * 100) / 100;
    changed++;
  }
  if (!changed) { // Never a round where nothing changed.
    const tool = level.tools[Math.floor(rnd() * level.tools.length)];
    const def = VT_TOOLS[tool];
    target[tool] = Math.floor(def.range[1] / def.snap) * def.snap * (rnd() < 0.5 ? -1 : 1);
  }
  return target;
}
// 'ok' = within tolerance, otherwise direction ('high' = you went further up than the target).
function vtToolVerdict(tool, yours, target) {
  const d = (yours || 0) - (target || 0), tol = VT_TOOLS[tool].tol;
  if (Math.abs(d) <= tol) return target === 0 && yours !== 0 ? 'okUntouched' : 'ok';
  if (target === 0) return 'untouched';
  return d > 0 ? (Math.abs(d) > 3 * tol ? 'farHigh' : 'high') : (Math.abs(d) > 3 * tol ? 'farLow' : 'low');
}
function vtUnlockedCount(best) {
  let n = 1;
  for (let i = 0; i < VT_LEVELS.length - 1; i++) {
    if ((best[VT_LEVELS[i].id] || 0) >= VT_UNLOCK) n = i + 2; else break;
  }
  return n;
}
function vtValidParams(p) {
  if (!p || typeof p !== 'object') return null;
  const out = {};
  for (const tool of VT_TOOL_ORDER) {
    const v = Number(p[tool] || 0), d = VT_TOOLS[tool];
    if (!Number.isFinite(v)) return null;
    out[tool] = Math.max(d.min, Math.min(d.max, v));
  }
  return out;
}
function vtValidState(raw) {
  const state = { v: 1, best: {}, xp: 0, bestStreak: 0, mode: 'path', run: null };
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return state;
  for (const level of VT_LEVELS) {
    const b = Number(raw.best?.[level.id]);
    if (Number.isFinite(b)) state.best[level.id] = Math.max(0, Math.min(VT_ROUNDS * 3, Math.round(b)));
  }
  state.xp = Math.max(0, Math.round(Number(raw.xp) || 0));
  state.bestStreak = Math.max(0, Math.round(Number(raw.bestStreak) || 0));
  state.mode = ['lessons', 'trainer', 'studio'].includes(raw.mode) ? raw.mode : 'path';
  const run = raw.run;
  if (run && Number.isInteger(run.level) && run.level >= 0 && run.level < VT_LEVELS.length &&
      Number.isInteger(run.round) && run.round >= 0 && run.round <= VT_ROUNDS && (run.round < VT_ROUNDS || run.done === true) &&
      Array.isArray(run.stars) && run.stars.length === run.round && run.stars.every(s => [0, 1, 2, 3].includes(s)) &&
      Number.isInteger(run.scene) && run.scene >= 0 && Number.isFinite(run.seed)) {
    const target = vtValidParams(run.target), params = vtValidParams(run.params);
    // Older runs may refer to a drawing outside the intro. Keep the same target, edits and progress.
    const pool = vtScenePool(run.level, run.round);
    const scene = run.done || pool.includes(run.scene) ? run.scene : pool[(run.seed >>> 0) % pool.length];
    if (target && params) state.run = { level: run.level, round: run.round, stars: run.stars.slice(), scene,
      seed: run.seed >>> 0, target, params, done: run.done === true, hinted: run.hinted === true, streak: Math.max(0, Math.round(Number(run.streak) || 0)) };
  }
  return state;
}

// ---------------------------------------------------------------- text
const VT_TEXT = {
  en: {
    modeLessons: 'Lessons', modeTrainer: 'Eye trainer', modeStudio: 'My photo', modePath: 'Path',
    mapKicker: 'GAME · EYE TRAINER', mapTitle: 'Match the edit',
    mapLead: 'The left half is the target, the right half is your edit. Move the sliders until the seam disappears. These are the same tools every photo editor has.',
    xp: 'XP', bestStreak: 'Best streak', continueRun: (r, n) => `▶ Continue ${r}/${n}`, locked: n => `Unlocks with ${n}★ from the previous level`, play: 'Play', replay: 'Play again',
    level: 'Level', round: (r, n) => `Round ${r}/${n}`, back: '← Levels',
    target: 'TARGET', yours: 'YOU', holdTarget: 'Hold: whole target', holdYours: 'Hold: whole yours', histTarget: 'Target', histYours: 'You',
    practice: '🔧 Fix it yourself (stars stay the same)', practiceScore: s => `Now ${s}/100: drag each slider onto its yellow mark`,
    practiceNote: done => done ? 'All tools match. Compare the halves: this is the target.' : 'Practice: the yellow marks show the target values. Watch what changes in the picture.',
    lock: 'Lock in my guess', next: 'Next round →', finish: 'See results →', reset: '↺ Reset',
    newTools: 'Your tools in this level', start: 'Start level',
    perfect: 'Spot on!', great: 'Great eye!', good: 'Close!', meh: 'Getting there', miss: 'Not quite',
    scoreLine: (s, d) => `Match ${s}/100 · average difference ${d.toFixed(1)} levels of 255`,
    you: 'you', goal: 'target', streak: n => `🔥 ${n} in a row`,
    summaryTitle: 'Level complete', summaryStars: (s, m) => `${s} / ${m} stars`, unlocked: 'New level unlocked!',
    needMore: n => `Get ${n}★ to unlock the next level.`, retry: 'Play again', nextLevel: 'Next level →', toMap: 'All levels',
    resumed: 'Your unfinished round was restored.',
    hint: '💡 Hint (max 2★)', hintUsed: 'Hint used: this round gives at most 2★.',
    hintDir: { exposure: { up: 'The target is brighter', down: 'The target is darker', near: 'Exposure is already close' },
      contrast: { up: 'The target has more contrast', down: 'The target is flatter', near: 'Contrast is already close' },
      temp: { up: 'The target is warmer', down: 'The target is cooler', near: 'Temperature is already close' },
      saturation: { up: 'The target has stronger colors', down: 'The target has paler colors', near: 'Saturation is already close' } },
    honest: 'Score = measured pixel difference to this target, not a judgement of taste. Several looks can be good in your own photos.',
    levels: { exposure: 'Exposure', contrast: 'Contrast', light: 'Light & contrast', temp: 'White balance', saturation: 'Saturation', color: 'Color together', all: 'All tools' },
    levelTags: { exposure: 'Brightness and where the histogram sits', contrast: 'Tonal separation and histogram width', light: 'Two tools at once', temp: 'Cool or warm?', saturation: 'How strong the colors are', color: 'Temperature + saturation', all: 'Four tools, some are traps' },
    tools: {
      exposure: { name: 'Exposure', fmt: v => `${v > 0 ? '+' : ''}${v.toFixed(2)} EV`,
        what: 'Brightens or darkens the whole picture. One step (1 EV) doubles or halves the light.',
        see: 'In the histogram the whole mountain slides left or right. Pushed too far, bright areas clip to pure white.',
        where: 'Lightroom: Exposure · Snapseed: Brightness · Phone: Exposure' },
      contrast: { name: 'Contrast', fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)}`,
        what: 'Pushes darks darker and lights lighter (or pulls them together). Middle gray stays put.',
        see: 'More contrast spreads the histogram wider, less contrast squeezes it towards the middle.',
        where: 'Lightroom: Contrast · Snapseed: Contrast · Phone: Contrast' },
      temp: { name: 'Temperature', fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)}`,
        what: 'White balance: shifts colors between cool blue and warm yellow-orange.',
        see: 'Look at white and gray surfaces: house walls, signs, clouds. Their tint tells you the temperature.',
        where: 'Lightroom: Temp · Snapseed: Warmth · Phone: Warmth' },
      saturation: { name: 'Saturation', fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)}`,
        what: 'How strong the colors are. Grays do not change at all, only colored surfaces.',
        see: 'Compare a strongly colored object, like fruit or a painted wall. Brightness barely changes.',
        where: 'Lightroom: Saturation · Snapseed: Saturation · Phone: Saturation' },
    },
    verdict: {
      ok: 'spot on', okUntouched: 'fine, barely moved', untouched: 'this one did not need changing at all',
      exposure: { high: 'a bit too bright', farHigh: 'much too bright', low: 'a bit too dark', farLow: 'much too dark' },
      contrast: { high: 'a bit too punchy', farHigh: 'far too harsh', low: 'a bit too flat', farLow: 'much too flat' },
      temp: { high: 'a bit too warm', farHigh: 'far too yellow', low: 'a bit too cool', farLow: 'far too blue' },
      saturation: { high: 'colors a bit too strong', farHigh: 'colors far too loud', low: 'colors a bit too pale', farLow: 'colors far too pale' },
    },
    tips: {
      exposure: 'Tip: compare where the histogram mountains sit left to right.',
      contrast: 'Tip: compare how wide the histograms are, and the darkest shadows.',
      temp: 'Tip: judge white walls, signs and clouds, not the colorful parts.',
      saturation: 'Tip: watch the most colorful object; grays never change.',
      untouched: 'Knowing what to leave alone is part of editing.',
    },
  },
  fi: {
    modeLessons: 'Oppitunnit', modeTrainer: 'Silmätreeni', modeStudio: 'Oma kuva', modePath: 'Polku',
    mapKicker: 'PELI · SILMÄTREENI', mapTitle: 'Osu samaan säätöön',
    mapLead: 'Vasen puolisko on tavoite, oikea on sinun säätösi. Liikuta liukusäätimiä, kunnes sauma katoaa. Samat työkalut löytyvät jokaisesta kuvankäsittelyohjelmasta.',
    xp: 'XP', bestStreak: 'Paras putki', continueRun: (r, n) => `▶ Jatka ${r}/${n}`, locked: n => `Avautuu, kun edellisestä tasosta on ${n}★`, play: 'Pelaa', replay: 'Pelaa uudelleen',
    level: 'Taso', round: (r, n) => `Kierros ${r}/${n}`, back: '← Tasot',
    target: 'TAVOITE', yours: 'SINÄ', holdTarget: 'Pidä: koko tavoite', holdYours: 'Pidä: koko oma', histTarget: 'Tavoite', histYours: 'Sinä',
    practice: '🔧 Korjaa itse (tähdet eivät muutu)', practiceScore: s => `Nyt ${s}/100: vedä jokainen liukusäädin keltaiseen merkkiin`,
    practiceNote: done => done ? 'Kaikki säädöt osuvat. Vertaa puoliskoja: tältä tavoite näyttää.' : 'Harjoittelu: keltaiset merkit näyttävät tavoitearvot. Katso, mikä kuvassa muuttuu.',
    lock: 'Lukitse arvaus', next: 'Seuraava kierros →', finish: 'Katso tulos →', reset: '↺ Nollaa',
    newTools: 'Tämän tason työkalut', start: 'Aloita taso',
    perfect: 'Napakymppi!', great: 'Tarkka silmä!', good: 'Lähellä!', meh: 'Suunta on oikea', miss: 'Ei vielä',
    scoreLine: (s, d) => `Osuma ${s}/100 · keskimääräinen ero ${d.toFixed(1).replace('.', ',')} sävyporrasta 255:stä`,
    you: 'sinä', goal: 'tavoite', streak: n => `🔥 ${n} putkeen`,
    summaryTitle: 'Taso pelattu', summaryStars: (s, m) => `${s} / ${m} tähteä`, unlocked: 'Uusi taso auki!',
    needMore: n => `Seuraava taso aukeaa ${n} tähdellä.`, retry: 'Pelaa uudelleen', nextLevel: 'Seuraava taso →', toMap: 'Kaikki tasot',
    resumed: 'Keskeneräinen kierros palautettiin.',
    hint: '💡 Vihje (enintään 2★)', hintUsed: 'Vihje käytetty: tästä kierroksesta saa enintään 2★.',
    hintDir: { exposure: { up: 'Tavoite on kirkkaampi', down: 'Tavoite on tummempi', near: 'Valotus on jo lähellä' },
      contrast: { up: 'Tavoitteessa on enemmän kontrastia', down: 'Tavoite on latteampi', near: 'Kontrasti on jo lähellä' },
      temp: { up: 'Tavoite on lämpimämpi', down: 'Tavoite on kylmempi', near: 'Lämpötila on jo lähellä' },
      saturation: { up: 'Tavoitteen värit ovat voimakkaammat', down: 'Tavoitteen värit ovat haaleammat', near: 'Kylläisyys on jo lähellä' } },
    honest: 'Pisteet = pikseleistä mitattu ero tähän tavoitteeseen, ei makuarvio. Omissa kuvissa moni ratkaisu voi olla hyvä.',
    levels: { exposure: 'Valotus', contrast: 'Kontrasti', light: 'Valo ja kontrasti', temp: 'Valkotasapaino', saturation: 'Kylläisyys', color: 'Värit yhdessä', all: 'Kaikki työkalut' },
    levelTags: { exposure: 'Kirkkaus ja histogrammin paikka', contrast: 'Sävyjen erot ja histogrammin leveys', light: 'Kaksi työkalua yhtä aikaa', temp: 'Kylmä vai lämmin?', saturation: 'Kuinka voimakkaat värit', color: 'Lämpötila + kylläisyys', all: 'Neljä työkalua, osa on ansoja' },
    tools: {
      exposure: { name: 'Valotus', fmt: v => `${v > 0 ? '+' : ''}${v.toFixed(2).replace('.', ',')} EV`,
        what: 'Kirkastaa tai tummentaa koko kuvaa. Yksi askel (1 EV) tuplaa tai puolittaa valon määrän.',
        see: 'Histogrammissa koko vuori liukuu oikealle tai vasemmalle. Liikaa nostettuna vaaleat kohdat palavat puhtaaksi valkoiseksi.',
        where: 'Lightroom: Exposure · Snapseed: Kirkkaus · Puhelin: Valotus' },
      contrast: { name: 'Kontrasti', fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)}`,
        what: 'Tummentaa tummia ja vaalentaa vaaleita (tai tuo niitä lähemmäs toisiaan). Keskiharmaa pysyy paikallaan.',
        see: 'Lisää kontrastia levittää histogrammia leveämmäksi, vähemmän puristaa sitä keskelle.',
        where: 'Lightroom: Contrast · Snapseed: Kontrasti · Puhelin: Kontrasti' },
      temp: { name: 'Lämpötila', fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)}`,
        what: 'Valkotasapaino: siirtää värejä kylmän sinisen ja lämpimän keltaoranssin välillä.',
        see: 'Katso valkoisia ja harmaita pintoja: talon seiniä, kylttejä, pilviä. Niiden sävy paljastaa lämpötilan.',
        where: 'Lightroom: Temp · Snapseed: Lämpö · Puhelin: Lämpö' },
      saturation: { name: 'Kylläisyys', fmt: v => `${v > 0 ? '+' : ''}${Math.round(v)}`,
        what: 'Värien voimakkuus. Harmaat eivät muutu lainkaan, vain värilliset pinnat.',
        see: 'Vertaa voimakasväristä kohdetta, kuten hedelmiä tai maalattua seinää. Kirkkaus pysyy lähes samana.',
        where: 'Lightroom: Saturation · Snapseed: Kylläisyys · Puhelin: Kylläisyys' },
    },
    verdict: {
      ok: 'osui', okUntouched: 'hyvä, lähes koskematta', untouched: 'tätä ei olisi tarvinnut säätää lainkaan',
      exposure: { high: 'hieman liian kirkas', farHigh: 'reilusti liian kirkas', low: 'hieman liian tumma', farLow: 'reilusti liian tumma' },
      contrast: { high: 'hieman liian jyrkkä', farHigh: 'reilusti liian kova', low: 'hieman liian latea', farLow: 'reilusti liian latea' },
      temp: { high: 'hieman liian lämmin', farHigh: 'reilusti liian keltainen', low: 'hieman liian kylmä', farLow: 'reilusti liian sininen' },
      saturation: { high: 'värit hieman liian voimakkaat', farHigh: 'värit reilusti liian räikeät', low: 'värit hieman liian haaleat', farLow: 'värit reilusti liian haaleat' },
    },
    tips: {
      exposure: 'Vinkki: vertaa, missä kohtaa histogrammien vuoret ovat vaakasuunnassa.',
      contrast: 'Vinkki: vertaa histogrammien leveyttä ja tummimpia varjoja.',
      temp: 'Vinkki: arvioi valkoisia seiniä, kylttejä ja pilviä, älä värikkäitä kohtia.',
      saturation: 'Vinkki: katso värikkäintä kohdetta; harmaat eivät muutu koskaan.',
      untouched: 'Kuvankäsittelyssä on taito tietää, mihin ei kosketa.',
    },
  },
};

// ---------------------------------------------------------------- scenes (drawn into real pixels)
function vtHarbor(c, r) {
  const W = VT_W, H = VT_H;
  let g = c.createLinearGradient(0, 0, 0, 150);
  g.addColorStop(0, '#4f86c6'); g.addColorStop(0.65, '#a9c3dc'); g.addColorStop(1, '#f2cfa6');
  c.fillStyle = g; c.fillRect(0, 0, W, 150);
  const sun = c.createRadialGradient(250, 112, 4, 250, 112, 70);
  sun.addColorStop(0, '#fffbe8'); sun.addColorStop(0.18, '#ffe7b3'); sun.addColorStop(1, 'rgba(255,220,170,0)');
  c.fillStyle = sun; c.fillRect(168, 40, 170, 120);
  for (let i = 0; i < 5; i++) { // soft clouds with gray undersides: a white-balance reference
    const x = 40 + i * 95 + r() * 30, y = 30 + r() * 40;
    for (let j = 0; j < 4; j++) { c.fillStyle = j < 2 ? '#e9eef3' : '#f9fbfc'; c.beginPath(); c.ellipse(x + j * 16, y - j * 2 + (j < 2 ? 5 : 0), 24, 9, 0, 0, Math.PI * 2); c.fill(); }
  }
  c.fillStyle = '#35546b'; c.beginPath(); c.moveTo(0, 150);
  for (let x = 0; x <= W; x += 20) c.lineTo(x, 132 + Math.sin(x / 50) * 7 + r() * 4);
  c.lineTo(W, 150); c.fill();
  g = c.createLinearGradient(0, 150, 0, H);
  g.addColorStop(0, '#5f8aa6'); g.addColorStop(1, '#1d3a4e');
  c.fillStyle = g; c.fillRect(0, 150, W, H - 150);
  for (let i = 0; i < 60; i++) { // sun glitter on the water
    const y = 155 + r() * 110, w = 6 + r() * 26;
    c.fillStyle = `rgba(255,230,180,${0.25 + r() * 0.5})`; c.fillRect(250 - w / 2 + (r() - 0.5) * (y - 140) * 0.9, y, w, 1.5);
  }
  const colors = ['#c3423a', '#e7be45', '#f1efe8', '#3d6ea8', '#5c9b69', '#d8763b'];
  let x = 6;
  // Houses span the full width so both halves of the split view share the same kinds of surfaces.
  for (let i = 0; x < W - 20; i++) {
    const w = 40 + r() * 10, h = 44 + r() * 34, base = 178, col = colors[i % colors.length];
    c.fillStyle = col; c.fillRect(x, base - h, w, h);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + w - 6, base - h, 6, h);
    c.fillStyle = i % 6 === 2 ? '#7d8a95' : '#4a2f2b'; c.beginPath(); c.moveTo(x - 3, base - h); c.lineTo(x + w / 2, base - h - 18); c.lineTo(x + w + 3, base - h); c.fill();
    for (let wy = base - h + 8; wy < base - 18; wy += 16) for (let wx = x + 6; wx < x + w - 10; wx += 13) {
      c.fillStyle = '#f7f4ea'; c.fillRect(wx, wy, 8, 9); c.fillStyle = '#26323d'; c.fillRect(wx + 1.5, wy + 1.5, 5, 6);
    }
    c.fillStyle = '#3a2a22'; c.fillRect(x + w / 2 - 5, base - 16, 10, 16);
    // reflection
    const rg = c.createLinearGradient(0, base + 10, 0, base + 10 + h * 0.8);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(30,60,80,0)');
    c.globalAlpha = 0.35; c.fillStyle = rg; c.fillRect(x, base + 10, w, h * 0.8); c.globalAlpha = 1;
    x += w + 4;
  }
  c.fillStyle = '#8d8b85'; c.fillRect(0, 178, x, 10);
  c.fillStyle = '#5f5d58'; c.fillRect(0, 186, x, 3);
  const boat = (bx, by, s, hull) => {
    c.fillStyle = hull; c.beginPath(); c.moveTo(bx - 30 * s, by); c.lineTo(bx + 34 * s, by); c.lineTo(bx + 24 * s, by + 11 * s); c.lineTo(bx - 24 * s, by + 11 * s); c.fill();
    c.fillStyle = '#f4f2ec'; c.fillRect(bx - 10 * s, by - 10 * s, 18 * s, 10 * s);
    c.strokeStyle = '#d9d4c6'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by - 10 * s); c.lineTo(bx, by - 46 * s); c.stroke();
  };
  boat(330, 222, 1, '#f3f1ea'); boat(130, 238, 1.2, '#b8322e');
}
function vtMarket(c, r) {
  const W = VT_W, H = VT_H;
  c.fillStyle = '#b49f86'; c.fillRect(0, 0, W, H);
  for (let y = 0; y < 200; y += 12) for (let x = (y / 12) % 2 ? -12 : 0; x < W; x += 24) {
    c.fillStyle = `rgba(90,60,40,${0.08 + r() * 0.12})`; c.fillRect(x + 1, y + 1, 22, 10);
  }
  // bright doorway on the right: highlight detail that clips if exposure goes too high
  let g = c.createLinearGradient(0, 30, 0, 200);
  g.addColorStop(0, '#eef6fb'); g.addColorStop(1, '#cfe0ea');
  c.fillStyle = '#5a4636'; c.fillRect(392, 52, 76, 150); c.fillStyle = g; c.fillRect(398, 58, 64, 144);
  c.fillStyle = '#9fb8a0'; c.fillRect(398, 150, 64, 52);
  for (let i = 0; i < 12; i++) { const s = 8 + i * 5; c.fillStyle = i % 2 ? '#f5f4f0' : '#c8312f'; c.fillRect(s * 0 + i * 32, 18, 32, 40); }
  for (let i = 0; i < 15; i++) { c.fillStyle = i % 2 ? '#f5f4f0' : '#c8312f'; c.beginPath(); c.arc(i * 32 + 16, 58, 16, 0, Math.PI); c.fill(); }
  c.fillStyle = '#6b5a49'; c.fillRect(0, 10, 380, 8);
  g = c.createLinearGradient(0, 74, 0, 140); g.addColorStop(0, 'rgba(20,12,8,0.55)'); g.addColorStop(1, 'rgba(20,12,8,0)');
  c.fillStyle = g; c.fillRect(0, 74, 390, 66);
  c.fillStyle = '#7d7a76'; c.fillRect(0, 226, W, H - 226);
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,40,40' : '200,200,200'},0.15)`; c.fillRect(r() * W, 228 + r() * 40, 10 + r() * 14, 2); }
  const fruit = [['#f08a24', '#ffc27a'], ['#c3262c', '#f27a72'], ['#71b83b', '#c4ec8c'], ['#f1d43a', '#fff3a6']];
  for (let k = 0; k < 4; k++) {
    const cx = 14 + k * 94, cy = 152, w = 86;
    c.fillStyle = '#8b5a33'; c.fillRect(cx, cy, w, 64); c.fillStyle = '#6c4324'; for (let y = cy + 14; y < cy + 64; y += 16) c.fillRect(cx, y, w, 3);
    const [base, hi] = fruit[k];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const fx = cx + 9 + i * 14 + (row % 2) * 6 + (r() - 0.5) * 2, fy = cy + 2 - row * 9 + (r() - 0.5) * 2;
      c.fillStyle = base; c.beginPath(); c.arc(fx, fy, 8, 0, Math.PI * 2); c.fill();
      c.fillStyle = hi; c.beginPath(); c.arc(fx - 3, fy - 3, 2.5, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#fbfaf6'; c.fillRect(cx + 26, cy + 30, 34, 20);
    c.fillStyle = '#2a2a2a'; c.fillRect(cx + 30, cy + 35, 22, 3); c.fillRect(cx + 30, cy + 42, 14, 3);
  }
  c.fillStyle = '#2f6b45'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(28 + i * 40, 120 + (i % 2) * 6, 14, 9, 0.3, 0, Math.PI * 2); c.fill(); }
}
function vtForest(c) {
  // Reuse the lesson forest when app.js is loaded: the same pixels learners already know.
  if (typeof drawForest === 'function' && typeof source !== 'undefined') { drawForest(); c.drawImage(source, 0, 0, VT_W, VT_H); return true; }
  return false;
}

// ---------------------------------------------------------------- UI
if (typeof document !== 'undefined' && document.getElementById('trainer')) (() => {
  const $t = id => document.getElementById(id);
  const canvas = $t('vtCanvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  const histCanvas = $t('vtHist'), hctx = histCanvas.getContext('2d');
  const scratch = document.createElement('canvas'); scratch.width = VT_W; scratch.height = VT_H;
  const sctx = scratch.getContext('2d', { willReadFrequently: true });
  let state = vtValidState(null);
  try { state = vtValidState(JSON.parse(localStorage.getItem(VT_KEY) || 'null')); } catch (e) { /* keep defaults */ }
  let run = state.run, sourcePx = null, targetPx = null, yoursPx = null, locked = false, practice = false, hold = null, pending = false, resumed = !!run;
  let introShown = !!run;
  // A round that was already scored is never replayed after a reload: move on to a fresh round,
  // or bank the level result if it was the last round.
  if (run && run.done) {
    if (run.round >= VT_ROUNDS) {
      const id = VT_LEVELS[run.level].id, total = run.stars.reduce((a, b) => a + b, 0);
      state.best[id] = Math.max(state.best[id] || 0, total); run = null; resumed = false;
    }
  }
  const L = () => VT_TEXT[(typeof lang !== 'undefined' && lang === 'fi') ? 'fi' : 'en'];
  const save = () => { state.run = run; try { localStorage.setItem(VT_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } };
  let saveTimer = null;
  const queueSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 350); };

  // Start loading during the tool intro. Only request photos selected for play.
  const photos = new Map();
  function loadPhoto(index) {
    const { photo } = VT_SCENES[index];
    if (!photo) return null;
    if (!photos.has(index)) {
      const image = new Image();
      photos.set(index, image);
      image.onload = () => {
        // A late response must not change another round, its sliders or an already scored result.
        if (run && !locked && run.scene === index && canvas.dataset.round === String(run.seed)) {
          buildScene(index, run.seed);
          render();
        }
      };
      image.onerror = () => photos.delete(index);
      image.src = './assets/trainer/' + photo + '.webp';
    }
    return photos.get(index);
  }
  function buildScene(index, seed) {
    sctx.clearRect(0, 0, VT_W, VT_H);
    const image = loadPhoto(index);
    if (image?.complete && image.naturalWidth) {
      sctx.drawImage(image, 0, 0, VT_W, VT_H);
    } else {
      const draw = VT_SCENES[index].draw || vtMarket;
      if (draw(sctx, vtRandom(seed)) === false) vtHarbor(sctx, vtRandom(seed));
    }
    sourcePx = sctx.getImageData(0, 0, VT_W, VT_H).data;
    targetPx = vtApply(sourcePx, run.target);
  }
  function lumaBins(px) {
    const bins = new Uint32Array(64);
    for (let i = 0; i < px.length; i += 8) bins[Math.min(63, Math.floor((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 4))]++;
    return bins;
  }
  function drawHist() {
    const a = lumaBins(targetPx), b = lumaBins(yoursPx), w = histCanvas.width, h = histCanvas.height, bw = w / 64;
    const max = Math.max(1, ...a, ...b);
    hctx.fillStyle = '#0f1b29'; hctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) {
      const h1 = Math.sqrt(a[i] / max) * (h - 4), h2 = Math.sqrt(b[i] / max) * (h - 4);
      hctx.fillStyle = 'rgba(244,190,120,.55)'; hctx.fillRect(i * bw, h - h1, bw - 0.6, h1);
      hctx.fillStyle = 'rgba(91,216,205,.7)'; hctx.fillRect(i * bw + 1, h - h2, Math.max(1, bw - 2), h2);
    }
  }
  function paint() {
    if (!targetPx || !yoursPx) return;
    const t = new ImageData(new Uint8ClampedArray(targetPx), VT_W, VT_H), y = new ImageData(yoursPx, VT_W, VT_H);
    if (hold === 'target') ctx.putImageData(t, 0, 0);
    else if (hold === 'yours') ctx.putImageData(y, 0, 0);
    else { ctx.putImageData(t, 0, 0); ctx.putImageData(y, 0, 0, VT_W / 2, 0, VT_W / 2, VT_H); }
    $t('vtSeam').hidden = !!hold;
    $t('vtLabelL').textContent = hold === 'yours' ? L().yours : L().target;
    $t('vtLabelR').textContent = hold === 'target' ? L().target : L().yours;
    $t('vtLabelR').hidden = !!hold;
  }
  function render() {
    pending = false;
    yoursPx = vtApply(sourcePx, run.params);
    paint(); drawHist();
    if (practice) renderPracticeScore();
  }
  const requestRender = () => { if (!pending) { pending = true; requestAnimationFrame(render); } };

  function level() { return VT_LEVELS[run.level]; }
  function newRound() {
    run.seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const rnd = vtRandom(run.seed);
    run.scene = vtPickScene(run.level, run.round, rnd, run.scene);
    loadPhoto(run.scene);
    run.target = vtMakeTarget(level(), rnd);
    run.params = { exposure: 0, contrast: 0, temp: 0, saturation: 0 };
    run.done = false; run.hinted = false;
  }
  function startLevel(i) {
    run = { level: i, round: 0, stars: [], streak: 0 };
    newRound(); locked = false; practice = false; introShown = false; resumed = false; save(); showPlay();
  }
  function prepareRound() {
    buildScene(run.scene, run.seed);
    buildSliders(); render();
  }

  function toolHeading(el, tool) {
    const icon = document.createElement('span');
    icon.className = 'vt-icon';
    icon.setAttribute('aria-hidden', 'true');
    const file = tool === 'temp' ? 'temperature' : tool;
    icon.style.setProperty('--icon', 'url("./assets/trainer/icons/' + file + '.svg")');
    el.append(icon, L().tools[tool].name);
  }

  // Three small illustrations of the same view at low, neutral and high settings.
  function toolPreview(tool) {
    const preview = document.createElement('canvas');
    preview.className = 'vt-preview';
    preview.setAttribute('aria-hidden', 'true');
    preview.width = VT_W; preview.height = VT_H / 3;
    const c = preview.getContext('2d'), w = VT_W / 3, h = VT_H / 3;
    const draw = tool === 'saturation' ? vtMarket : vtHarbor;
    draw(sctx, vtRandom(42));
    c.drawImage(scratch, 0, 0, w, h);
    const pixels = c.getImageData(0, 0, w, h);
    const strength = VT_TOOLS[tool].range[1];
    [-strength, 0, strength].forEach((value, i) => {
      c.putImageData(new ImageData(vtApply(pixels.data, { [tool]: value }), w, h), i * w, 0);
    });
    return preview;
  }

  function buildSliders() {
    const box = $t('vtSliders'); box.replaceChildren();
    for (const tool of level().tools) {
      const def = VT_TOOLS[tool];
      const row = document.createElement('div'); row.className = 'vt-slider';
      row.innerHTML = `<div class="vt-slider-head"><label for="vt-${tool}"></label><output id="vtOut-${tool}"></output></div>
        <div class="vt-track"><input type="range" id="vt-${tool}" min="${def.min}" max="${def.max}" step="${def.step}"><span class="vt-goal" id="vtGoal-${tool}" hidden></span></div>`;
      toolHeading(row.querySelector('label'), tool);
      const input = row.querySelector('input');
      input.value = run.params[tool];
      input.disabled = locked && !practice;
      input.addEventListener('input', () => {
        run.params[tool] = Number(input.value); updateOutputs(); queueSave(); requestRender();
        if (practice) renderResult();
      });
      input.addEventListener('dblclick', () => { if (locked && !practice) return; input.value = 0; run.params[tool] = 0; updateOutputs(); queueSave(); requestRender(); });
      box.appendChild(row);
    }
    updateOutputs();
  }
  function renderHint() {
    const box = $t('vtHintText'), T = L();
    $t('vtHint').hidden = locked || run.hinted;
    box.hidden = !run.hinted || locked;
    if (run.hinted && !locked) box.textContent = level().tools
      .map(tool => T.hintDir[tool][vtHintDirection(tool, run.params[tool], run.target[tool])]).join(' · ') + '. ' + T.hintUsed;
  }
  function updateOutputs() {
    for (const tool of level().tools) {
      const t = L().tools[tool], out = $t('vtOut-' + tool);
      if (out) out.textContent = t.fmt(run.params[tool]);
      const goal = $t('vtGoal-' + tool), def = VT_TOOLS[tool];
      if (goal) {
        goal.hidden = !locked;
        goal.style.left = `${((run.target[tool] - def.min) / (def.max - def.min)) * 100}%`;
        goal.title = `${L().goal}: ${t.fmt(run.target[tool])}`;
      }
    }
    renderHint();
  }

  function lockIn() {
    if (locked) return;
    locked = true; render();
    const diff = vtDifference(yoursPx, targetPx), score = vtScore(diff), stars = Math.min(run.hinted ? 2 : 3, vtStars(score));
    run.stars.push(stars);
    run.streak = stars >= 2 ? (run.streak || 0) + 1 : 0;
    state.xp += score;
    state.bestStreak = Math.max(state.bestStreak, run.streak);
    lastResult = { score, diff, stars, last: run.round === VT_ROUNDS - 1 };
    // Completed rounds advance immediately in storage so a reload never replays a scored round.
    run.round++; run.done = true; save();
    showPlay();
  }
  // Result texts are rebuilt from stored numbers, so a language switch also translates them.
  let lastResult = null, lastSummary = null;
  function renderResult() {
    if (!lastResult || !run) return;
    const T = L(), { score, diff, stars, last } = lastResult;
    const head = score >= 97 ? T.perfect : stars === 3 ? T.great : stars === 2 ? T.good : stars === 1 ? T.meh : T.miss;
    $t('vtResultHead').textContent = head;
    $t('vtResultStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $t('vtResultScore').textContent = T.scoreLine(score, diff);
    const list = $t('vtResultList'); list.replaceChildren();
    let tipTool = null;
    for (const tool of level().tools) {
      const v = vtToolVerdict(tool, run.params[tool], run.target[tool]), t = T.tools[tool];
      const li = document.createElement('li'); li.className = v.startsWith('ok') ? 'ok' : 'off';
      const words = T.verdict[v] || T.verdict[tool][v];
      li.textContent = `${t.name}: ${words} (${T.you} ${t.fmt(run.params[tool])}, ${T.goal} ${t.fmt(run.target[tool])})`;
      list.appendChild(li);
      if (!tipTool && !v.startsWith('ok')) tipTool = v === 'untouched' ? 'untouched' : tool;
    }
    $t('vtResultTip').textContent = tipTool ? T.tips[tipTool] : '';
    $t('vtStreak').textContent = run.streak >= 2 ? T.streak(run.streak) : '';
    $t('vtNext').textContent = last ? T.finish : T.next;
    const fix = $t('vtPractice');
    fix.hidden = practice || !tipTool;
    fix.textContent = T.practice;
    $t('vtPracticeNote').hidden = !practice;
    $t('vtPracticeNote').textContent = practice ? T.practiceNote(tipTool === null) : '';
  }
  // After locking in, the player may drag the sliders onto the goal marks and watch the picture change.
  // Stars and XP are already counted, so this is pure practice for seeing the difference.
  function renderPracticeScore() {
    const score = vtScore(vtDifference(yoursPx, targetPx));
    $t('vtResultScore').textContent = L().practiceScore(score);
  }
  function startPractice() {
    if (!locked || practice) return;
    practice = true; $t('vtReset').disabled = false; buildSliders(); renderResult(); render();
  }
  function renderSummary() {
    if (!lastSummary) return;
    const T = L(), { levelIndex, total, unlocked, nextLocked } = lastSummary;
    $t('vtSummaryTitle').textContent = `${T.summaryTitle}: ${T.levels[VT_LEVELS[levelIndex].id]}`;
    $t('vtSummaryStars').textContent = T.summaryStars(total, VT_ROUNDS * 3);
    $t('vtSummaryNote').textContent = unlocked ? T.unlocked : nextLocked ? T.needMore(VT_UNLOCK) : '';
  }
  function nextRound() {
    if (run.round >= VT_ROUNDS) return finishLevel();
    newRound(); locked = false; practice = false; resumed = false; save(); showPlay();
  }
  function finishLevel() {
    const total = run.stars.reduce((a, b) => a + b, 0), lv = level();
    const before = vtUnlockedCount(state.best);
    state.best[lv.id] = Math.max(state.best[lv.id] || 0, total);
    const after = vtUnlockedCount(state.best);
    lastSummary = { levelIndex: run.level, total, unlocked: after > before, nextLocked: run.level < VT_LEVELS.length - 1 && after <= run.level + 1 };
    renderSummary();
    $t('vtSummaryNextLevel').hidden = !(run.level + 1 < VT_LEVELS.length && run.level + 1 < after);
    $t('vtSummaryNextLevel').dataset.level = run.level + 1;
    $t('vtSummaryRetry').dataset.level = run.level;
    run = null; locked = false; save();
    show('summary');
  }

  function show(view) {
    $t('vtMap').hidden = view !== 'map';
    $t('vtPlay').hidden = view !== 'play';
    $t('vtSummary').hidden = view !== 'summary';
    if (view === 'map') renderMap();
  }
  function showPlay() {
    show('play');
    const T = L(), lv = level();
    $t('vtLevelName').textContent = `${T.level} ${run.level + 1} · ${T.levels[lv.id]}`;
    const shownRound = locked ? run.round : run.round + 1;
    $t('vtRound').textContent = T.round(Math.min(VT_ROUNDS, shownRound), VT_ROUNDS);
    $t('vtRunStars').textContent = '★ ' + run.stars.reduce((a, b) => a + b, 0);
    $t('vtIntro').hidden = introShown;
    $t('vtGame').hidden = !introShown;
    $t('vtResumed').textContent = resumed ? T.resumed : '';
    if (!introShown) {
      const box = $t('vtIntroCards'); box.replaceChildren();
      for (const tool of lv.tools) {
        const t = T.tools[tool], card = document.createElement('article'); card.className = 'vt-card';
        card.innerHTML = '<h4></h4><p class="what"></p><p class="see"></p><p class="where"></p>';
        toolHeading(card.querySelector('h4'), tool);
        card.querySelector('h4').after(toolPreview(tool));
        card.querySelector('.what').textContent = t.what;
        card.querySelector('.see').textContent = t.see; card.querySelector('.where').textContent = t.where;
        box.appendChild(card);
      }
      return;
    }
    $t('vtResult').hidden = !locked;
    if (locked) renderResult();
    $t('vtLock').hidden = locked;
    $t('vtReset').disabled = locked && !practice;
    if (!sourcePx || canvas.dataset.round !== `${run.seed}`) { canvas.dataset.round = `${run.seed}`; prepareRound(); }
    else { buildSliders(); render(); }
  }
  function renderMap() {
    const T = L(), box = $t('vtLevels'), open = vtUnlockedCount(state.best);
    $t('vtXp').textContent = `${T.xp} ${state.xp}`;
    $t('vtBestStreak').textContent = `${T.bestStreak} ${state.bestStreak}`;
    box.replaceChildren();
    VT_LEVELS.forEach((lv, i) => {
      const best = state.best[lv.id] || 0, isOpen = i < open;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'vt-level' + (isOpen ? '' : ' locked');
      b.disabled = !isOpen; b.dataset.level = i;
      b.innerHTML = '<span class="vt-num"></span><span class="vt-level-main"><strong></strong><small></small></span><span class="vt-best"></span>';
      b.querySelector('.vt-num').textContent = isOpen ? String(i + 1).padStart(2, '0') : '🔒';
      b.querySelector('strong').textContent = T.levels[lv.id];
      b.querySelector('small').textContent = isOpen ? T.levelTags[lv.id] : T.locked(VT_UNLOCK);
      const resumable = isOpen && run && run.level === i;
      b.querySelector('.vt-best').textContent = resumable ? T.continueRun(Math.min(VT_ROUNDS, run.round + 1), VT_ROUNDS) : isOpen ? `${best}/${VT_ROUNDS * 3}★` : '';
      b.classList.toggle('resumable', !!resumable);
      box.appendChild(b);
    });
  }
  function texts() {
    const T = L();
    document.querySelectorAll('[data-vt]').forEach(el => { const v = T[el.dataset.vt]; if (typeof v === 'string') el.textContent = v; });
    if (!$t('trainer').hidden) {
      if (!$t('vtPlay').hidden && run) showPlay();
      else if (!$t('vtMap').hidden) renderMap();
      else if (!$t('vtSummary').hidden) renderSummary();
    }
  }
  function setMode(mode) {
    if (!['path', 'lessons', 'trainer', 'studio'].includes(mode) || (mode === 'studio' && !$t('studio')) || (mode === 'path' && !$t('path'))) mode = $t('path') ? 'path' : 'lessons';
    state.mode = mode; save();
    const trainer = mode === 'trainer';
    // The tone lessons are part of the learning path, so the Path tab stays lit while they are open.
    const tab = mode === 'lessons' && $t('path') ? 'path' : mode;
    document.querySelectorAll('.mode-tab').forEach(b => { b.classList.toggle('active', b.dataset.mode === tab); b.setAttribute('aria-pressed', String(b.dataset.mode === tab)); });
    for (const sel of ['.intro', '.module00', '.lesson-tabs', '.workspace', '.footnote']) document.querySelectorAll(sel).forEach(el => { el.hidden = mode !== 'lessons'; });
    $t('trainer').hidden = !trainer;
    if ($t('studio')) $t('studio').hidden = mode !== 'studio';
    if ($t('path')) $t('path').hidden = mode !== 'path';
    document.dispatchEvent(new CustomEvent('va:mode', { detail: mode }));
    if (trainer) { if (run) showPlay(); else show('map'); }
  }

  // events
  // Delegated: learning-path nodes that open a mode are drawn after this script runs.
  document.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b && !b.disabled) setMode(b.dataset.mode); });
  window.vaSetMode = setMode;
  window.vaMode = () => state.mode;
  $t('vtLevels').addEventListener('click', e => { const b = e.target.closest('[data-level]'); if (!b || b.disabled) return;
    const i = Number(b.dataset.level);
    // Picking the level that is in progress continues it; restarting is "Play again" on the summary.
    if (run && run.level === i) { introShown = true; resumed = false; showPlay(); } else startLevel(i); });
  $t('vtStart').addEventListener('click', () => { introShown = true; showPlay(); });
  $t('vtLock').addEventListener('click', lockIn);
  $t('vtHint').addEventListener('click', () => { if (locked || !run) return; run.hinted = true; save(); renderHint(); });
  $t('vtNext').addEventListener('click', nextRound);
  $t('vtPractice').addEventListener('click', startPractice);
  $t('vtReset').addEventListener('click', () => { if (locked && !practice) return; run.params = { exposure: 0, contrast: 0, temp: 0, saturation: 0 }; buildSliders(); queueSave(); requestRender(); if (practice) renderResult(); });
  $t('vtBack').addEventListener('click', () => { if (locked) nextRoundSilently(); save(); show('map'); });
  function nextRoundSilently() { if (run.round >= VT_ROUNDS) { finishLevel(); return; } newRound(); locked = false; }
  $t('vtSummaryRetry').addEventListener('click', e => startLevel(Number(e.currentTarget.dataset.level)));
  $t('vtSummaryNextLevel').addEventListener('click', e => startLevel(Number(e.currentTarget.dataset.level)));
  $t('vtSummaryMap').addEventListener('click', () => show('map'));
  for (const [id, which] of [['vtHoldTarget', 'target'], ['vtHoldYours', 'yours']]) {
    const b = $t(id);
    b.addEventListener('pointerdown', e => { hold = which; paint(); b.setPointerCapture(e.pointerId); e.preventDefault(); });
    for (const typ of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(typ, () => { if (hold) { hold = null; paint(); } });
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { hold = which; paint(); e.preventDefault(); } });
    b.addEventListener('keyup', () => { hold = null; paint(); });
  }
  $t('langSelect').addEventListener('change', () => texts());
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });

  if (run && run.done) { newRound(); resumed = false; }
  texts();
  setMode(state.mode);
})();
