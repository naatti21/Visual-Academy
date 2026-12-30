'use strict';
// Light direction lesson. Every picture is a real photograph: one lamp at a time, camera and subject fixed.
// Angles are degrees round the subject seen from above: 0 = lamp at the camera, 90 = right in the picture,
// 180 = behind the subject, 270 = left in the picture. Photos exist every 30°.

const LD_KEY = 'visual-academy-light-01'; // own key: other lessons' progress is never read or written here
const LD_STEP = 30;
const LD_ALL = Array.from({ length: 12 }, (_, i) => i * LD_STEP);
const LD_CARDINAL = [0, 90, 180, 270];
const LD_PHOTOS = { head: LD_ALL, mushroom: LD_ALL, hat: LD_ALL, pumpkin: LD_ALL, cloth: LD_ALL, whale: LD_CARDINAL, hedgehog: LD_CARDINAL, stack: LD_CARDINAL };
// Measured from the teaching photos: percent of the visible subject that is in shadow
// (same rule as markShadow below).
const LD_HEAD_SHADOW = { 0: 5, 30: 19, 60: 31, 90: 49, 120: 80, 150: 98, 180: 97, 210: 96, 240: 87, 270: 79, 300: 56, 330: 25 };
const LD_SPOT = [{ photo: 'stack', from: [90, 270] }, { photo: 'whale', from: [0] }, { photo: 'hedgehog', from: [180] }];
const LD_BUILD = [{ photo: 'mushroom', from: [60, 300] }, { photo: 'mushroom', from: [150, 210] }];
// Final pictures: subjects and angles that no earlier step has used.
const LD_FINAL = [{ photo: 'hat', from: [120, 240] }, { photo: 'pumpkin', from: [90, 270] }, { photo: 'cloth', from: [120, 240] }];

const ldNorm = a => ((Math.round(a / LD_STEP) * LD_STEP) % 360 + 360) % 360;
const ldDepth = a => Math.min(ldNorm(a), 360 - ldNorm(a));           // 0 front … 180 behind
const ldSide = a => (ldDepth(a) % 180 === 0 ? 'none' : ldNorm(a) < 180 ? 'right' : 'left');
const ldZone = a => (ldDepth(a) <= 30 ? 'front' : ldDepth(a) <= 120 ? 'side' : 'back');
const ldDiff = (a, b) => { const d = Math.abs(ldNorm(a) - ldNorm(b)); return Math.min(d, 360 - d); };
// What to change, read from the shadows: first the side, then how far behind.
function ldHint(mine, want) {
  if (ldDiff(mine, want) === 0) return 'same';
  if (ldSide(want) !== 'none' && ldSide(mine) !== ldSide(want)) return 'to-' + ldSide(want);
  return ldDepth(mine) < ldDepth(want) ? 'further-back' : 'closer-to-camera';
}
const ldJudge = (mine, want, why) => ({ dir: ldDiff(mine, want) <= LD_STEP, exact: ldDiff(mine, want) === 0, why: why === 'edge' });
function ldValidState(s) {
  const o = s && typeof s === 'object' ? s : {};
  const first = o.first && typeof o.first === 'object' ? { dir: !!o.first.dir, why: !!o.first.why } : null;
  return { v: 1, done: !!o.done, first, seen: Array.isArray(o.seen) ? LD_FINAL.map(f => f.photo).filter(p => o.seen.includes(p)) : [] };
}
const ldNextFinal = seen => LD_FINAL.find(f => !seen.includes(f.photo)) || null;

const LD_TEXT = {
  fi: {
    title: 'Valon suunta', back: '← Polku', steps: ['Katso', 'Tunnista', 'Rakenna', 'Uusi kuva'], next: 'Jatka', check: 'Tarkista',
    dial: 'Lampun paikka ylhäältä katsottuna', camera: 'kamera',
    pos: { 0: 'edestä', 30: 'edestä, hieman oikealta', 60: 'etuoikealta', 90: 'oikealta', 120: 'takaoikealta', 150: 'takaa, hieman oikealta', 180: 'takaa', 210: 'takaa, hieman vasemmalta', 240: 'takavasemmalta', 270: 'vasemmalta', 300: 'etuvasemmalta', 330: 'edestä, hieman vasemmalta' },
    from: p => `Valo tulee ${p}`,
    zones: { front: 'Etuvalo', side: 'Sivuvalo', back: 'Vastavalo' },
    see: 'Siirrä lamppua kohteen ympäri', seeText: 'Vedä keltaista lamppua ja seuraa varjoa. Kamera ei liiku.',
    zoneText: {
      front: 'Varjot jäävät pään taakse piiloon. Kasvot näkyvät, mutta näyttävät litteiltä.',
      side: 'Toinen puoli jää varjoon. Nenä, silmäkuopat ja muodot erottuvat.',
      back: 'Kameraan päin oleva puoli on varjossa. Vain reuna hohtaa.' },
    share: n => `Varjossa noin ${n} % näkyvästä pinnasta.`,
    seeLeft: 'Kokeile kaikki kolme valoa.', rule: 'Muista: varjo lankeaa aina lampusta poispäin.',
    spot: 'Mistä valo tulee?', spotText: n => `Kuva ${n}/3. Etsi valoisa reuna ja varjo. Vasen ja oikea ovat kuvan puolia.`,
    dirs: { 0: 'Edestä', 90: 'Oikealta', 180: 'Takaa', 270: 'Vasemmalta' },
    right: 'Oikein', wrong: 'Ei aivan', asked: 'Tehtävän kuva', yours: 'Näin valintasi näyttäisi',
    because: {
      front: 'Varjot jäävät kohteen taakse, joten kameran näkemä pinta on valaistu lähes tasaisesti.',
      left: 'Vasen puoli on valossa ja varjo on oikealla. Lamppu on siis valoisalla puolella, vasemmalla.',
      right: 'Oikea puoli on valossa ja varjo on vasemmalla. Lamppu on siis valoisalla puolella, oikealla.',
      back: 'Kameraan päin oleva pinta on varjossa ja vain ääriviiva hohtaa. Lamppu on siis kohteen takana.' },
    mark: 'Näytä varjo väritettynä',
    build: 'Rakenna sama valo', buildText: n => `Valo ${n}/2. Päättele mallikuvan varjoista, minne lamppu kuuluu. Ota sitten testikuva.`,
    target: 'Mallikuva', test: 'Testikuvasi', noTest: 'Testikuva ilmestyy tähän', shoot: 'Ota testikuva', solve: 'Näytä ratkaisu', solved: 'Ratkaisu',
    hints: {
      'to-left': 'Mallikuvassa valoisa reuna on vasemmalla. Siirrä lamppua vasemmalle.',
      'to-right': 'Mallikuvassa valoisa reuna on oikealla. Siirrä lamppua oikealle.',
      'further-back': 'Puoli on oikea, mutta mallikuvassa varjo peittää enemmän. Siirrä lamppua taaemmas.',
      'closer-to-camera': 'Puoli on oikea, mutta mallikuvassa varjoa on vähemmän. Siirrä lamppua lähemmäs kameraa.' },
    match: 'Valo täsmää', matchText: 'Varjon reuna on samassa kohdassa kummassakin kuvassa.', near: 'Lähes sama', off: 'Vertaa varjoja',
    nearMore: 'Voit hienosäätää tai jatkaa.',
    final: 'Uusi kuva', finalText: 'Et ole vielä nähnyt tätä kohdetta. Sijoita lamppu varjojen perusteella, ilman testikuvaa.', lock: 'Lukitse lampun paikka',
    whyQ: 'Mistä päättelit lampun paikan?',
    whys: { edge: 'Siitä, missä valoisa pinta vaihtuu varjoksi', dark: 'Siitä, miten tumma koko kuva on', colour: 'Kohteen väreistä' },
    whyFix: { edge: 'Perustelu on oikea: varjon raja kertoo suunnan.', dark: 'Tummuus ei kerro suuntaa. Myös edestä valaistu kuva on tumma, jos se on alivalottunut. Katso, millä puolella varjo on.', colour: 'Kohteen väri on sama lampun paikasta riippumatta. Katso, millä puolella varjo on.' },
    verdict: { both: 'Tunnistit valon suunnan uudesta kuvasta', dir: 'Suunta oikein, perustelu vielä horjuu', why: 'Tiedät mitä katsoa, mutta suunta meni ohi', none: 'Tämä kannattaa vielä kerrata' },
    dirOk: 'Lampun paikka oikein', dirNear: 'Lampun paikka riittävän lähellä', dirBad: 'Lampun paikka väärin', whyOk: 'Perustelu oikein', whyBad: 'Perustelu väärin',
    answer: 'Oikea paikka', time: (m, s) => `Aikaa kului ${m} min ${s} s.`,
    use: 'Omissa kuvissa: käännä kohde ikkunaan nähden tai kierrä sen ympäri. Etuvalo näyttää kaiken tasaisesti, sivuvalo tuo muodot esiin ja vastavalo piirtää ääriviivan. Ulkona taivas vaalentaa varjoja, mutta ne lankeavat silti valosta poispäin.',
    another: 'Kokeile uutta kuvaa', again: 'Aloita alusta', home: 'Valmis', usedUp: 'Olet nähnyt kaikki loppukuvat. Tämä kierros on kertausta, ei enää uusi mittaus.',
    error: 'Kuva ei latautunut. Tarkista yhteys ja avaa oppitunti uudelleen.',
    srcTitle: 'Kuvien lähde', srcText: 'Oikeita studiokuvia. Jokaisessa palaa yksi lamppu, ja kamera sekä kohde pysyvät paikoillaan. Lampun korkeus vaihtelee hieman. Kuvat on rajattu ja pienennetty, ja kameran mustataso on vähennetty. Saman kohteen kaikkia kuvia on kirkastettu yhtä paljon. Varjoja ei ole piirretty eikä tummennettu. Kun lamppu liikkuu, kuva sulautuu seuraavaan valokuvaan. Pysähtynyt kuva on aina yksi valokuva.',
    alt: { head: 'Mallipää', whale: 'Pehmovalas', hedgehog: 'Pehmosiili', stack: 'Kolme koristekurpitsaa päällekkäin', mushroom: 'Pehmeä punainen sieni', hat: 'Pilkullinen juhlahattu', pumpkin: 'Oranssi kurpitsa', cloth: 'Kankainen kurpitsa' }
  },
  en: {
    title: 'Light direction', back: '← Path', steps: ['Look', 'Recognise', 'Build', 'New photo'], next: 'Continue', check: 'Check',
    dial: 'Lamp position seen from above', camera: 'camera',
    pos: { 0: 'the front', 30: 'the front, slightly right', 60: 'the front right', 90: 'the right', 120: 'the back right', 150: 'behind, slightly right', 180: 'behind', 210: 'behind, slightly left', 240: 'the back left', 270: 'the left', 300: 'the front left', 330: 'the front, slightly left' },
    from: p => `Light from ${p}`,
    zones: { front: 'Front light', side: 'Side light', back: 'Backlight' },
    see: 'Move the lamp round the subject', seeText: 'Drag the yellow lamp and watch the shadow. The camera stays still.',
    zoneText: {
      front: 'The shadows hide behind the head. The face is visible but looks flat.',
      side: 'One side falls into shadow. The nose, eye sockets and shape stand out.',
      back: 'The side facing the camera is in shadow. Only the edge glows.' },
    share: n => `About ${n}% of the visible surface is in shadow.`,
    seeLeft: 'Try all three kinds of light.', rule: 'Remember: a shadow always falls away from the lamp.',
    spot: 'Where does the light come from?', spotText: n => `Photo ${n}/3. Find the bright edge and the shadow. Left and right are sides of the picture.`,
    dirs: { 0: 'Front', 90: 'Right', 180: 'Behind', 270: 'Left' },
    right: 'Correct', wrong: 'Not quite', asked: 'The photo in question', yours: 'Your choice would look like this',
    because: {
      front: 'The shadows fall behind the subject, so the surface the camera sees is lit almost evenly.',
      left: 'The left side is lit and the shadow is on the right. The lamp is on the bright side, the left.',
      right: 'The right side is lit and the shadow is on the left. The lamp is on the bright side, the right.',
      back: 'The surface facing the camera is in shadow and only the outline glows. The lamp is behind the subject.' },
    mark: 'Show the shadow in colour',
    build: 'Build the same light', buildText: n => `Light ${n}/2. Use the shadows in the target photo to work out where the lamp goes. Then take a test shot.`,
    target: 'Target photo', test: 'Your test shot', noTest: 'Your test shot appears here', shoot: 'Take a test shot', solve: 'Show the answer', solved: 'Answer',
    hints: {
      'to-left': 'The bright edge is on the left in the target. Move the lamp to the left.',
      'to-right': 'The bright edge is on the right in the target. Move the lamp to the right.',
      'further-back': 'The side is right, but the shadow covers more in the target. Move the lamp further back.',
      'closer-to-camera': 'The side is right, but there is less shadow in the target. Move the lamp closer to the camera.' },
    match: 'The light matches', matchText: 'The edge of the shadow is in the same place in both photos.', near: 'Almost the same', off: 'Compare the shadows',
    nearMore: 'You can fine-tune or continue.',
    final: 'A new photo', finalText: 'You have not seen this subject yet. Place the lamp by its shadows, without a test shot.', lock: 'Lock the lamp position',
    whyQ: 'What told you where the lamp is?',
    whys: { edge: 'Where the bright surface turns into shadow', dark: 'How dark the whole photo is', colour: 'The colours of the subject' },
    whyFix: { edge: 'Your reason is right: the edge of the shadow shows the direction.', dark: 'Darkness does not show direction. A front-lit photo is also dark when it is underexposed. Look at which side the shadow is on.', colour: 'The subject has the same colour wherever the lamp is. Look at which side the shadow is on.' },
    verdict: { both: 'You read the light in a new photo', dir: 'Right direction, but the reason needs work', why: 'You know what to look for, but missed the direction', none: 'This is worth another round' },
    dirOk: 'Lamp position correct', dirNear: 'Lamp position close enough', dirBad: 'Lamp position wrong', whyOk: 'Reason correct', whyBad: 'Reason wrong',
    answer: 'Correct position', time: (m, s) => `Time spent: ${m} min ${s} s.`,
    use: 'In your own photos: turn the subject relative to a window, or walk round it. Front light shows everything evenly, side light brings out shape and backlight draws the outline. Outdoors the sky brightens the shadows, but they still fall away from the light.',
    another: 'Try a new photo', again: 'Start over', home: 'Done', usedUp: 'You have seen every final photo. This round is practice, not a fresh measurement.',
    error: 'A photo did not load. Check your connection and open the lesson again.',
    srcTitle: 'Photo source', srcText: 'Real studio photographs. One lamp is lit in each, and the camera and the subject stay still. The height of the lamp varies slightly. The photos were cropped and resized, and the camera\'s black level was subtracted. All photos of one subject were brightened by the same amount. No shadow was drawn or darkened. While the lamp moves, the picture blends into the next photo. At rest it is always one single photo.',
    alt: { head: 'Model head', whale: 'Plush whale', hedgehog: 'Plush hedgehog', stack: 'Three decorative pumpkins stacked', mushroom: 'Soft red mushroom', hat: 'Spotted party hat', pumpkin: 'Orange pumpkin', cloth: 'Fabric pumpkin' }
  }
};

if (typeof document !== 'undefined') (() => {
  const $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search).get('lang');
  let lang = q === 'fi' || q === 'en' ? q : (navigator.language || '').toLowerCase().startsWith('fi') ? 'fi' : 'en';
  const T = () => LD_TEXT[lang];
  const bundled = window.LD_ASSETS || null; // the single-file test build carries the photos inside itself
  const src = (photo, a) => { const n = `${photo}-${String(a).padStart(3, '0')}`; return bundled ? bundled[n] : `../assets/light/${n}.webp`; };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const shuffled = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

  let state = ldValidState(null);
  try { state = ldValidState(JSON.parse(localStorage.getItem(LD_KEY) || 'null')); } catch (e) { /* private mode or broken data */ }
  const save = () => { try { localStorage.setItem(LD_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } };

  // ------------------------------------------------ photos
  const images = {}, ready = {};
  function load(photo, a) {
    const k = photo + a;
    if (!images[k]) images[k] = new Promise((ok, no) => { const i = new Image(); i.onload = () => { ready[k] = i; ok(i); }; i.onerror = () => { delete images[k]; no(new Error(k)); }; i.src = src(photo, a); });
    return images[k];
  }
  const fail = () => { $('error').textContent = T().error; $('error').hidden = false; };
  const preload = photo => Promise.all(LD_PHOTOS[photo].map(a => load(photo, a))).catch(fail);
  const shot = (photo, a, id) => `<div class="shot"${id ? ` id="${id}"` : ''} data-photo="${photo}" data-angle="${a}"><img src="${src(photo, a)}" alt="${T().alt[photo]}" draggable="false"></div>`;

  // While the lamp moves, the picture blends from one photo to the next. At rest it is always one single photo.
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function drawLive(box, photo, turn) {
    const c = box.querySelector('.live'), a = Math.floor(turn / LD_STEP) * LD_STEP, mix = turn / LD_STEP - Math.floor(turn / LD_STEP);
    const from = ready[photo + ldNorm(a)], to = ready[photo + ldNorm(a + LD_STEP)];
    if (!from || !to) return; // not loaded yet: the plain <img> underneath shows the nearest photo
    const g = c.getContext('2d'); g.globalAlpha = 1; g.drawImage(from, 0, 0, c.width, c.height);
    if (mix > .001) { g.globalAlpha = mix; g.drawImage(to, 0, 0, c.width, c.height); }
  }

  // Colours the part of the subject that is in shadow in this very photo. A spot is in shadow when it gets under
  // 30 % of the brightness it reaches in the other photos, so dark cloth is not mistaken for shadow and the black
  // background is not marked. Photos with the lamp behind are left out of the maximum: they can hold lens flare.
  const SIZE = 160;
  async function pixels(photo, a) {
    const c = document.createElement('canvas'); c.width = c.height = SIZE;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(await load(photo, a), 0, 0, SIZE, SIZE);
    const d = g.getImageData(0, 0, SIZE, SIZE).data, l = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < l.length; i++) l[i] = (d[i * 4] * .2126 + d[i * 4 + 1] * .7152 + d[i * 4 + 2] * .0722) / 255;
    return l;
  }
  const peaks = {};
  const peak = photo => peaks[photo] = peaks[photo] || Promise.all(LD_PHOTOS[photo].filter(a => ldDepth(a) <= 120).map(a => pixels(photo, a))).then(all => {
    const m = new Float32Array(SIZE * SIZE); for (const l of all) for (let i = 0; i < m.length; i++) if (l[i] > m[i]) m[i] = l[i]; return m;
  }).catch(e => { delete peaks[photo]; throw e; });
  async function markShadow(box) {
    const { photo, angle } = box.dataset;
    try {
      const [max, l] = await Promise.all([peak(photo), pixels(photo, Number(angle))]);
      const c = document.createElement('canvas'); c.width = c.height = SIZE; c.className = 'shade';
      const g = c.getContext('2d'), out = g.createImageData(SIZE, SIZE);
      for (let i = 0; i < l.length; i++) if (max[i] > .1 && l[i] < max[i] * .3) out.data.set([255, 138, 112, 120], i * 4);
      g.putImageData(out, 0, 0); box.querySelectorAll('.shade').forEach(o => o.remove()); box.appendChild(c);
      c.hidden = !showMark;
    } catch (e) { fail(); }
  }
  let showMark = true;
  const markKey = () => `<label class="key"><input type="checkbox" id="mark"${showMark ? ' checked' : ''}><i aria-hidden="true"></i>${T().mark}</label>`;
  function bindMarks() {
    $('stage').querySelectorAll('.shot[data-mark]').forEach(markShadow);
    const m = $('mark'); if (m) m.addEventListener('change', () => { showMark = m.checked; $('stage').querySelectorAll('.shade').forEach(c => { c.hidden = !showMark; }); });
  }
  const figure = (photo, a, head, text = '') => `<figure>${shot(photo, a).replace('<div class="shot"', '<div class="shot" data-mark="1"')}<figcaption><b>${head}</b>${text}</figcaption></figure>`;

  // ------------------------------------------------ lamp dial, seen from above
  const at = (a, r) => [80 + r * Math.sin(a * Math.PI / 180), 80 + r * Math.cos(a * Math.PI / 180)];
  function dialHtml(a, { want = null, fixed = false } = {}) {
    const [x, y] = at(a, 60), [bx, by] = at(a + 90, 15), w = want === null ? null : at(want, 60);
    const beam = `${x},${y} ${bx},${by} ${160 - bx},${160 - by}`;
    const role = fixed ? `role="img" aria-label="${T().from(T().pos[a])}"` : `role="slider" tabindex="0" aria-label="${T().dial}" aria-valuemin="0" aria-valuemax="330" aria-valuenow="${a}" aria-valuetext="${T().from(T().pos[a])}"`;
    return `<svg class="dial" id="dial" viewBox="0 0 160 160" ${role}><circle class="ring" cx="80" cy="80" r="76"/>${LD_ALL.map(s => { const p = at(s, 60); return `<circle class="stop" cx="${p[0]}" cy="${p[1]}" r="3"/>`; }).join('')}<polygon class="beam" points="${beam}"/><circle class="thing" cx="80" cy="80" r="14"/><g class="cam" transform="translate(80 121)"><rect x="-10" y="-5" width="20" height="13" rx="3"/><rect x="-4" y="-10" width="8" height="6"/></g>${w ? `<circle class="want" cx="${w[0]}" cy="${w[1]}" r="14"/>` : ''}<circle class="lamp" cx="${x}" cy="${y}" r="10"/></svg>`;
  }
  let lamp = 0;          // the stop that counts: a multiple of 30
  let glide = 0;         // running animation, 0 when still
  const shortest = d => ((d % 360) + 540) % 360 - 180;
  // onMove: the stop changed. onTurn: the lamp is drawn at this exact angle, also between stops.
  function bindDial(onMove, onTurn = () => {}) {
    const host = $('dialBox');
    cancelAnimationFrame(glide);
    host.innerHTML = dialHtml(lamp);
    const dial = $('dial'), knob = dial.querySelector('.lamp'), beam = dial.querySelector('.beam');
    let turn = lamp;
    const paint = a => {
      turn = ((a % 360) + 360) % 360;
      const [x, y] = at(turn, 60), [bx, by] = at(turn + 90, 15);
      knob.setAttribute('cx', x); knob.setAttribute('cy', y);
      beam.setAttribute('points', `${x},${y} ${bx},${by} ${160 - bx},${160 - by}`);
      onTurn(turn);
    };
    const glideTo = (target, ms = 380, then = null) => {
      cancelAnimationFrame(glide);
      const from = turn, d = shortest(target - from), t0 = performance.now();
      if (calm.matches || Math.abs(d) < .5) { paint(target); if (then) then(); return; }
      const frame = now => {
        if (!dial.isConnected) return;
        const p = Math.min(1, Math.max(0, now - t0) / ms), e = 1 - (1 - p) ** 3;
        paint(p < 1 ? from + d * e : target);
        if (p < 1) glide = requestAnimationFrame(frame); else if (then) then();
      };
      glide = requestAnimationFrame(frame);
    };
    const stop = a => {
      a = ldNorm(a); if (a === lamp) return;
      lamp = a;
      dial.setAttribute('aria-valuenow', a); dial.setAttribute('aria-valuetext', T().from(T().pos[a]));
      onMove();
    };
    const move = a => { stop(a); glideTo(lamp); };
    const fromEvent = e => { const r = dial.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; return Math.hypot(dx, dy) > 12 ? Math.atan2(dx, dy) * 180 / Math.PI : null; };
    let drag = false, dragged = false;
    dial.addEventListener('pointerdown', e => {
      drag = true; dragged = false; dial.setPointerCapture(e.pointerId); dial.classList.add('held');
      const a = fromEvent(e); if (a !== null) { stop(a); glideTo(a, 160); }
    });
    dial.addEventListener('pointermove', e => {
      const a = drag ? fromEvent(e) : null; if (a === null) return;
      if (!dragged && Math.abs(shortest(a - turn)) < 3) return;
      dragged = true; cancelAnimationFrame(glide); paint(a);
      const was = lamp; stop(a);
      if (was !== lamp && navigator.vibrate) navigator.vibrate(6); // a light tick at every photographed position
    });
    const release = () => { if (!drag) return; drag = false; dial.classList.remove('held'); glideTo(lamp, 220); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(n, release);
    dial.addEventListener('keydown', e => {
      const d = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30 }[e.key];
      if (d) { e.preventDefault(); move(lamp + d); } else if (e.key === 'Home') { e.preventDefault(); move(0); } else if (e.key === 'End') { e.preventDefault(); move(330); }
    });
    // A short swing that shows the lamp can be moved. It changes nothing, and any touch takes over.
    const invite = () => { if (!calm.matches && !drag && lamp === 0 && turn === 0) glideTo(75, 900, () => { if (!drag && lamp === 0) glideTo(0, 900); }); };
    return { move, invite };
  }

  // ------------------------------------------------ lesson run
  let run;
  function newRun(stage = 0) {
    lamp = 0;
    const fin = ldNextFinal(state.seen);
    const f = fin || pick(LD_FINAL);
    run = {
      stage, step: 0, visited: ['front'], choice: null, tests: 0, last: null, solved: false, why: null, locked: false, checked: false,
      spot: shuffled(LD_SPOT).map(s => ({ photo: s.photo, a: pick(s.from) })),
      build: LD_BUILD.map(s => ({ photo: s.photo, a: pick(s.from) })),
      final: { photo: f.photo, a: pick(f.from), fresh: !!fin }, whyOrder: shuffled(['edge', 'dark', 'colour'])
    };
    clock.ms = 0; clock.t = Date.now();
  }
  const clock = { ms: 0, t: Date.now() };
  const tick = () => { if (clock.t) clock.ms += Date.now() - clock.t; clock.t = document.hidden ? 0 : Date.now(); };
  document.addEventListener('visibilitychange', tick);

  const bar = (label, on, enabled = true, extra = null) => {
    $('bar').innerHTML = (extra ? `<button type="button" id="extra">${extra[0]}</button>` : '') + `<button type="button" class="go" id="go"${enabled ? '' : ' disabled'}>${label}</button>`;
    $('go').addEventListener('click', on); if (extra) $('extra').addEventListener('click', extra[1]);
  };
  const goStage = s => { run.stage = s; run.step = 0; run.choice = null; lamp = 0; run.tests = 0; run.last = null; run.solved = false; render(true); };
  const rig = (side = '') => `<div class="rig"><div id="dialBox"></div><div class="say" id="say" aria-live="polite">${side}</div></div>`;
  const reason = a => T().because[ldZone(a) === 'side' ? ldSide(a) : ldZone(a)];

  let first = true;
  function renderSee() {
    const t = T();
    $('stage').innerHTML = `<h1 tabindex="-1">${t.see}</h1><p>${t.seeText}</p>${shot('head', lamp, 'main').replace('class="shot"', 'class="shot solo"').replace('</div>', '<canvas class="live" width="640" height="640" aria-hidden="true"></canvas></div>')}${rig()}<div class="chips">${['front', 'side', 'back'].map(z => `<button type="button" data-zone="${z}">${t.zones[z]}</button>`).join('')}</div><p class="muted" id="rule" style="margin-top:8px"></p>`;
    const update = () => {
      const z = ldZone(lamp);
      if (!run.visited.includes(z)) run.visited.push(z);
      const box = $('main'); box.dataset.angle = lamp; box.querySelector('img').src = src('head', lamp);
      $('say').innerHTML = `<strong>${t.zones[z]}</strong><p>${t.zoneText[z]}</p><p class="muted">${t.share(LD_HEAD_SHADOW[lamp])}</p>`;
      document.querySelectorAll('[data-zone]').forEach(b => b.classList.toggle('seen', run.visited.includes(b.dataset.zone)));
      const all = run.visited.length === 3;
      $('rule').textContent = all ? t.rule : t.seeLeft; $('go').disabled = !all;
    };
    bar(t.next, () => goStage(1), false);
    const dial = bindDial(update, turn => drawLive($('main'), 'head', turn));
    document.querySelectorAll('[data-zone]').forEach(b => b.addEventListener('click', () => dial.move({ front: 0, side: 270, back: 180 }[b.dataset.zone])));
    update(); preload('head').then(() => { if (first) { first = false; dial.invite(); } LD_SPOT.forEach(s => preload(s.photo)); });
  }

  function renderSpot() {
    const t = T(), it = run.spot[run.step], done = run.choice !== null, ok = run.choice === it.a;
    let html = `<h1 tabindex="-1">${t.spot}</h1><p>${t.spotText(run.step + 1)}</p>`;
    if (!done) html += shot(it.photo, it.a, 'main').replace('class="shot"', 'class="shot solo"') + `<div class="cross">${LD_CARDINAL.map(d => `<button type="button" data-dir="${d}">${t.dirs[d]}</button>`).join('')}</div>`;
    else html += `<div class="pair${ok ? ' one' : ''}">${figure(it.photo, it.a, t.asked, t.from(t.pos[it.a]))}${ok ? '' : figure(it.photo, run.choice, t.yours, t.from(t.pos[run.choice]))}</div>${markKey()}<div class="note ${ok ? 'good' : 'bad'}" role="status"><strong>${ok ? t.right : t.wrong}</strong>${reason(it.a)}</div>`;
    $('stage').innerHTML = html;
    if (!done) {
      bar(t.next, () => {}, false);
      document.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => { run.choice = Number(b.dataset.dir); render(true); }));
      preload('mushroom');
    } else {
      bindMarks();
      bar(t.next, () => { if (run.step < 2) { run.step++; run.choice = null; render(true); } else goStage(2); });
    }
  }

  // The shutter: a flash over the new test shot, which then comes up from black.
  function snap() {
    const box = $('stage').querySelectorAll('.pair .shot')[1];
    if (box) box.classList.add('snap');
    if (navigator.vibrate) navigator.vibrate(15);
  }

  function renderBuild() {
    const t = T(), it = run.build[run.step];
    const shown = run.solved ? it.a : run.last;
    let html = `<h1 tabindex="-1">${t.build}</h1><p>${t.buildText(run.step + 1)}</p><div class="pair">`;
    if (shown === null) html += `<figure>${shot(it.photo, it.a)}<figcaption><b>${t.target}</b></figcaption></figure><figure><div class="shot"><div class="empty">${t.noTest}</div></div><figcaption><b>${t.test}</b></figcaption></figure></div>`;
    else html += figure(it.photo, it.a, t.target) + figure(it.photo, shown, run.solved ? t.solved : t.test, t.from(t.pos[shown])) + `</div>`;
    html += rig() + (shown === null ? '' : markKey());
    $('stage').innerHTML = html;
    const d = shown === null ? null : ldDiff(shown, it.a);
    const update = () => {
      const moved = run.last === null || lamp !== shown;
      let say = `<strong>${t.from(t.pos[lamp])}</strong>`;
      if (d !== null) {
        const head = d === 0 ? t.match : d <= LD_STEP ? t.near : t.off;
        const body = run.solved ? reason(it.a) : d === 0 ? t.matchText : t.hints[ldHint(shown, it.a)] + (d <= LD_STEP ? ' ' + t.nearMore : '');
        say = `<strong>${head}</strong><p>${body}</p>`;
      }
      $('say').innerHTML = say;
      const next = () => { if (run.step < 1) { run.step++; lamp = 0; run.last = null; run.tests = 0; run.solved = false; render(true); } else goStage(3); };
      const solve = [t.solve, () => { run.solved = true; run.last = lamp = it.a; render(); }];
      const passed = d !== null && d <= LD_STEP;
      if (run.solved || d === 0 || (passed && !moved)) bar(t.next, next);
      else bar(t.shoot, () => { run.last = lamp; run.tests++; render(); snap(); }, moved, run.tests >= 3 ? solve : null);
    };
    if (run.solved || d === 0) $('dialBox').innerHTML = dialHtml(lamp, { fixed: true }); else bindDial(update);
    update(); bindMarks();
    preload(run.final.photo);
  }

  function renderFinal() {
    const t = T(), it = run.final;
    if (run.checked) return renderResult();
    let html = `<h1 tabindex="-1">${t.final}</h1><p>${it.fresh ? t.finalText : t.usedUp}</p>${shot(it.photo, it.a, 'main').replace('class="shot"', 'class="shot solo"')}`;
    if (!run.locked) html += rig(`<strong>${t.from(t.pos[lamp])}</strong>`);
    else html += `<p style="margin-top:10px"><strong>${t.whyQ}</strong></p><div class="why">${run.whyOrder.map(w => `<button type="button" data-why="${w}" aria-pressed="${run.why === w}">${t.whys[w]}</button>`).join('')}</div>`;
    $('stage').innerHTML = html;
    if (!run.locked) {
      bar(t.lock, () => { run.locked = true; render(true); }, run.touched === true);
      bindDial(() => { run.touched = true; $('say').innerHTML = `<strong>${t.from(t.pos[lamp])}</strong>`; $('go').disabled = false; });
    } else {
      bar(t.check, () => {
        tick(); run.checked = true; run.result = ldJudge(lamp, it.a, run.why); run.ms = clock.ms;
        if (it.fresh) {
          state.seen.push(it.photo);
          if (!state.first) state.first = { dir: run.result.dir, why: run.result.why };
          if (run.result.dir && run.result.why) state.done = true;
          save();
        }
        render(true);
      }, run.why !== null);
      document.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => { run.why = b.dataset.why; document.querySelectorAll('[data-why]').forEach(o => o.setAttribute('aria-pressed', o === b)); $('go').disabled = false; }));
    }
  }

  function renderResult() {
    const t = T(), it = run.final, r = run.result, sec = Math.round(run.ms / 1000);
    const verdict = r.dir && r.why ? 'both' : r.dir ? 'dir' : r.why ? 'why' : 'none';
    $('stage').innerHTML = `<h1 tabindex="-1">${t.verdict[verdict]}</h1><ul class="score"><li>${r.dir ? '✓' : '✗'} ${r.exact ? t.dirOk : r.dir ? t.dirNear : t.dirBad}</li><li>${r.why ? '✓' : '✗'} ${r.why ? t.whyOk : t.whyBad}</li></ul>
      <div class="pair${r.exact ? ' one' : ''}">${figure(it.photo, it.a, t.answer, t.from(t.pos[it.a]))}${r.exact ? '' : figure(it.photo, lamp, t.yours, t.from(t.pos[lamp]))}</div>${markKey()}
      <div class="note ${r.dir ? 'good' : 'bad'}">${reason(it.a)}</div><div class="note ${r.why ? 'good' : 'bad'}">${t.whyFix[run.why]}</div><p>${t.use}</p><p class="muted">${it.fresh ? '' : t.usedUp + ' '}${run.short ? '' : t.time(Math.floor(sec / 60), sec % 60)}</p>`;
    bindMarks();
    const more = ldNextFinal(state.seen);
    const extra = more ? [t.another, () => { newRun(3); run.short = true; preload(run.final.photo); render(true); }] : [t.again, () => { newRun(0); render(true); }];
    if (bundled) bar(extra[0], extra[1]);
    else bar(t.home, () => { location.href = $('back').href; }, true, extra);
  }

  function render(top = false) {
    const t = T();
    document.documentElement.lang = lang; document.title = 'Visual Academy · ' + t.title;
    $('back').textContent = bundled ? t.title : t.back; if (bundled) $('back').removeAttribute('href'); else $('back').href = '../index.html?lang=' + lang;
    $('lang').value = lang; $('lang').setAttribute('aria-label', 'Kieli / Language');
    $('steps').innerHTML = t.steps.map((s, i) => `<li class="${i < run.stage || run.checked ? 'done' : i === run.stage ? 'now' : ''}"${i === run.stage ? ' aria-current="step"' : ''}>${s}</li>`).join('');
    $('srcTitle').textContent = t.srcTitle; $('srcText').textContent = t.srcText;
    [renderSee, renderSpot, renderBuild, renderFinal][run.stage]();
    if (top) { const st = $('stage'); st.classList.remove('enter'); void st.offsetWidth; st.classList.add('enter'); window.scrollTo(0, 0); $('stage').querySelector('h1').focus({ preventScroll: true }); }
  }
  $('stage').addEventListener('error', fail, true);
  $('lang').addEventListener('change', () => {
    lang = $('lang').value;
    try { const u = new URL(location.href); u.searchParams.set('lang', lang); history.replaceState(null, '', u); } catch (e) { /* opened as a file */ }
    render();
  });
  newRun(); render();
})();
