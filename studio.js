'use strict';
// Visual Academy 0.4.0 — My photo (Oma kuva): use the four Eye trainer tools on your own photo.
// Uses vtApply, VT_TOOLS and VT_TEXT from trainer.js (loaded first). The photo never leaves the device
// and is not stored: only the slider values of the open session live in memory.

const ST_PREVIEW_MAX = 1080;   // long side of the live preview canvas
const ST_EXPORT_MAX = 4096;    // long side of the saved JPEG
const ST_SAMPLES = ['snow', 'interior', 'lake', 'portrait', 'food', 'city'];

// Fit (w, h) inside a square of side max, keeping the aspect ratio. Never upscales.
function stFit(w, h, max) {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

// Measurements the coach uses. Luma is Rec. 709 on 8-bit values; every 2nd pixel is enough.
function stAnalyze(px) {
  const bins = new Uint32Array(256);
  let n = 0, hi = 0, lo = 0, warm = 0, warmN = 0, satSum = 0;
  for (let i = 0; i < px.length; i += 8) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    const y = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    bins[y]++; n++;
    // Burnt to white = every channel at the top. A single clipped channel (pure red) is not white.
    if (r >= 250 && g >= 250 && b >= 250) hi++;
    if (y <= 3) lo++;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx > 0) satSum += (mx - mn) / mx;
    // Colour cast is judged on midtones only: shadows are noisy and highlights may be clipped.
    if (y > 40 && y < 215) { warm += r - b; warmN++; }
  }
  const pct = q => { let acc = 0; for (let v = 0; v < 256; v++) { acc += bins[v]; if (acc >= q * n) return v; } return 255; };
  let mean = 0; for (let v = 0; v < 256; v++) mean += v * bins[v];
  return {
    bins, n,
    clipHigh: n ? hi / n * 100 : 0, clipLow: n ? lo / n * 100 : 0,
    mean: n ? mean / n : 0, p5: pct(0.05), p95: pct(0.95),
    warmth: warmN ? warm / warmN : 0, saturation: n ? satSum / n : 0,
  };
}

// Tips in priority order, at most three. Each names the tool that fixes it and the direction.
// These are measurements, not taste: the coach says so in the UI.
function stAdvice(a) {
  const tips = [];
  if (a.clipHigh > 1.5) tips.push({ id: 'clipHigh', tool: 'exposure', dir: 'down', value: a.clipHigh });
  if (a.clipLow > 3) tips.push({ id: 'clipLow', tool: 'exposure', dir: 'up', value: a.clipLow });
  if (a.clipHigh > 1.5 && a.clipLow > 3) tips.push({ id: 'tooHard', tool: 'contrast', dir: 'down' });
  else if (a.mean < 75 && a.clipHigh <= 1.5) tips.push({ id: 'dark', tool: 'exposure', dir: 'up' });
  else if (a.mean > 185 && a.clipLow <= 3) tips.push({ id: 'bright', tool: 'exposure', dir: 'down' });
  if (a.p95 - a.p5 < 110 && a.clipHigh <= 1.5 && a.clipLow <= 3) tips.push({ id: 'flat', tool: 'contrast', dir: 'up' });
  if (a.warmth > 22) tips.push({ id: 'warm', tool: 'temp', dir: 'down' });
  else if (a.warmth < -14) tips.push({ id: 'cool', tool: 'temp', dir: 'up' });
  if (a.saturation > 0.55) tips.push({ id: 'loud', tool: 'saturation', dir: 'down' });
  else if (a.saturation < 0.1) tips.push({ id: 'pale', tool: 'saturation', dir: 'up' });
  return tips.slice(0, 3);
}

const ST_TEXT = {
  en: {
    kicker: 'MY PHOTO · USE WHAT YOU LEARNED', title: 'Edit your own photo',
    lead: 'Open a photo from your phone and use the same four tools as in the Eye trainer. The coach measures the picture as you go.',
    pick: '📷 Choose a photo', samples: 'Or practise with one of these:',
    private: 'Your photo stays on this device. It is not uploaded or saved in the app.',
    hold: 'Hold: original', reset: '↺ Reset', change: 'Change photo', save: '⬇ Save copy (JPEG)', saving: 'Saving…',
    saved: 'Saved a copy. Your original photo is untouched.', saveFail: 'Saving failed. Try a smaller photo.',
    loadFail: 'This file could not be opened as a picture. Try a JPEG or PNG.',
    coachTitle: 'Coach: what the pixels say', coachHonest: 'Measurements, not a judgement of taste. A dark, moody or very colourful look can be exactly right.',
    toolHelp: 'What does it do?', original: 'ORIGINAL', histogram: 'Histogram', clipMarks: 'Red edge = clipped pixels',
    tips: {
      clipHigh: v => `${v.toFixed(1)} % of the picture is burnt to pure white. Detail there is gone. Lower exposure until the red mark on the right of the histogram disappears.`,
      clipLow: v => `${v.toFixed(1)} % of the picture is pure black. Raise exposure a little, or check whether the shadows are meant to be black.`,
      tooHard: () => 'Both ends clip at once: the contrast is harder than the picture can hold. Try lowering contrast.',
      dark: () => 'The picture is dark overall (the histogram sits on the left). Try exposure +0.3 to +0.7 EV.',
      bright: () => 'The picture is very bright overall (the histogram sits on the right). Try lowering exposure a little.',
      flat: () => 'The tones are bunched in the middle, so the picture looks flat or hazy. Try contrast +10 to +25.',
      warm: () => 'The midtones lean orange. If the light was not really that warm, move temperature towards cool.',
      cool: () => 'The midtones lean blue. If the scene was not really that cold, move temperature towards warm.',
      loud: () => 'The colours are very strong. Check skin and sky: if they look unnatural, lower saturation.',
      pale: () => 'The colours are almost grey. If you want colour, raise saturation; if you like it muted, keep it.',
      ok: () => 'Technically in good shape: no clipping, tones spread out, no strong cast. The rest is taste: hold “original” to compare.',
    },
    dir: { up: '↑', down: '↓' },
  },
  fi: {
    kicker: 'OMA KUVA · KÄYTÄ OPPIMAASI', title: 'Muokkaa omaa kuvaasi',
    lead: 'Avaa kuva puhelimestasi ja käytä samoja neljää työkalua kuin Silmätreenissä. Valmentaja mittaa kuvaa sitä mukaa kuin säädät.',
    pick: '📷 Valitse kuva', samples: 'Tai harjoittele jollakin näistä:',
    private: 'Kuva pysyy tässä laitteessa. Sitä ei lähetetä minnekään eikä tallenneta sovellukseen.',
    hold: 'Pidä: alkuperäinen', reset: '↺ Nollaa', change: 'Vaihda kuva', save: '⬇ Tallenna kopio (JPEG)', saving: 'Tallennetaan…',
    saved: 'Kopio tallennettu. Alkuperäinen kuvasi on ennallaan.', saveFail: 'Tallennus epäonnistui. Kokeile pienempää kuvaa.',
    loadFail: 'Tiedostoa ei voitu avata kuvana. Kokeile JPEG- tai PNG-kuvaa.',
    coachTitle: 'Valmentaja: mitä pikselit kertovat', coachHonest: 'Mittauksia, ei makutuomioita. Tumma, tunnelmallinen tai hyvin värikäs kuva voi olla juuri oikein.',
    toolHelp: 'Mitä tämä tekee?', original: 'ALKUPERÄINEN', histogram: 'Histogrammi', clipMarks: 'Punainen reuna = puhki palaneet tai tukkeutuneet pikselit',
    tips: {
      clipHigh: v => `${v.toFixed(1).replace('.', ',')} % kuvasta on palanut puhtaaksi valkoiseksi, eikä siinä ole enää yksityiskohtia. Laske valotusta, kunnes histogrammin oikean reunan punainen merkki katoaa.`,
      clipLow: v => `${v.toFixed(1).replace('.', ',')} % kuvasta on täysin mustaa. Nosta valotusta hieman tai mieti, kuuluvatko varjot olla mustia.`,
      tooHard: () => 'Kumpikin pää leikkautuu yhtä aikaa: kontrasti on kovempi kuin kuva kestää. Kokeile laskea kontrastia.',
      dark: () => 'Kuva on kokonaisuutena tumma (histogrammi on vasemmalla). Kokeile valotusta +0,3…+0,7 EV.',
      bright: () => 'Kuva on kokonaisuutena hyvin vaalea (histogrammi on oikealla). Kokeile laskea valotusta hieman.',
      flat: () => 'Sävyt ovat kasautuneet keskelle, joten kuva näyttää lattealta tai utuiselta. Kokeile kontrastia +10…+25.',
      warm: () => 'Keskisävyt kallistuvat oranssiin. Jos valo ei oikeasti ollut noin lämmin, siirrä lämpötilaa viileämmäksi.',
      cool: () => 'Keskisävyt kallistuvat siniseen. Jos paikka ei oikeasti ollut noin kylmä, siirrä lämpötilaa lämpimämmäksi.',
      loud: () => 'Värit ovat hyvin voimakkaat. Katso ihoa ja taivasta: jos ne näyttävät epäluonnollisilta, laske kylläisyyttä.',
      pale: () => 'Värit ovat lähes harmaat. Jos haluat värejä, nosta kylläisyyttä. Jos hillitty ilme miellyttää, jätä se.',
      ok: () => 'Tekniset perusasiat ovat kunnossa: ei puhki palaneita kohtia, sävyt levittäytyvät eikä kuvassa ole vahvaa värisävyä. Loppu on makuasia: pidä ”alkuperäinen” pohjassa ja vertaa.',
    },
    dir: { up: '↑', down: '↓' },
  },
};

if (typeof document !== 'undefined' && document.getElementById('studio')) (() => {
  const $s = id => document.getElementById(id);
  const L = () => (typeof lang !== 'undefined' && lang === 'fi') ? 'fi' : 'en';
  const S = () => ST_TEXT[L()], V = () => VT_TEXT[L()];
  const canvas = $s('stCanvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  const hist = $s('stHist'), hctx = hist.getContext('2d');
  let openId = 0, image = null, sourcePx = null, editedPx = null, params = null, holding = false, pending = false, name = 'photo', objectUrl = null;
  const zero = () => ({ exposure: 0, contrast: 0, temp: 0, saturation: 0 });

  function status(text) { $s('stStatus').textContent = text || ''; }

  function showEditor(on) {
    $s('stPicker').hidden = on;
    $s('stEditor').hidden = !on;
  }

  function open(src, label) {
    // Only the latest request may open: an earlier photo finishing late must not replace it.
    const id = ++openId, img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (id !== openId) return;
      image = img; name = label;
      const { w, h } = stFit(img.naturalWidth, img.naturalHeight, ST_PREVIEW_MAX);
      canvas.width = w; canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      sourcePx = ctx.getImageData(0, 0, w, h).data;
      params = zero();
      buildSliders(); showEditor(true); status(''); render();
    };
    img.onerror = () => { if (id !== openId) return; status(S().loadFail); showEditor(false); };
    img.src = src;
  }

  function render() {
    if (pending || !sourcePx) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      editedPx = vtApply(sourcePx, params);
      paint();
      coach();
    });
  }
  function paint() {
    if (!sourcePx) return;
    ctx.putImageData(new ImageData(holding ? new Uint8ClampedArray(sourcePx) : editedPx, canvas.width, canvas.height), 0, 0);
    $s('stOriginalBadge').hidden = !holding;
  }

  function drawHist(a) {
    const w = hist.width, h = hist.height;
    hctx.clearRect(0, 0, w, h);
    hctx.fillStyle = '#0a1320'; hctx.fillRect(0, 0, w, h);
    let max = 1; for (let v = 2; v < 254; v++) max = Math.max(max, a.bins[v]);
    hctx.fillStyle = '#67d9ca';
    for (let v = 0; v < 256; v++) {
      const bh = Math.min(h, a.bins[v] / max * (h - 4));
      hctx.fillRect(v / 256 * w, h - bh, w / 256 + 0.5, bh);
    }
    hctx.fillStyle = '#ff5a5a';
    if (a.clipLow > 3) hctx.fillRect(0, 0, 5, h);
    if (a.clipHigh > 1.5) hctx.fillRect(w - 5, 0, 5, h);
  }

  function coach() {
    const a = stAnalyze(editedPx), T = S(), tips = stAdvice(a);
    drawHist(a);
    const list = $s('stTips'); list.replaceChildren();
    document.querySelectorAll('.st-slider').forEach(row => row.classList.remove('st-suggest'));
    if (!tips.length) {
      const li = document.createElement('li'); li.className = 'st-ok'; li.textContent = T.tips.ok(); list.appendChild(li);
    }
    for (const tip of tips) {
      const li = document.createElement('li');
      const tag = document.createElement('span'); tag.className = 'st-tag';
      tag.textContent = `${V().tools[tip.tool].name} ${T.dir[tip.dir]}`;
      li.append(tag, ' ', T.tips[tip.id](tip.value));
      list.appendChild(li);
      const row = $s('stRow-' + tip.tool); if (row) row.classList.add('st-suggest');
    }
  }

  function buildSliders() {
    const box = $s('stSliders'); box.replaceChildren();
    for (const tool of VT_TOOL_ORDER) {
      const def = VT_TOOLS[tool], t = V().tools[tool];
      const row = document.createElement('div'); row.className = 'vt-slider st-slider'; row.id = 'stRow-' + tool;
      row.innerHTML = `<div class="vt-slider-head"><label for="st-${tool}"></label><output id="stOut-${tool}"></output></div>
        <div class="vt-track"><input type="range" id="st-${tool}" min="${def.min}" max="${def.max}" step="${def.step}"></div>
        <details class="st-help"><summary></summary><p></p></details>`;
      const label = row.querySelector('label'), icon = document.createElement('span');
      icon.className = 'vt-icon'; icon.setAttribute('aria-hidden', 'true');
      icon.style.setProperty('--icon', 'url("./assets/trainer/icons/' + (tool === 'temp' ? 'temperature' : tool) + '.svg")');
      label.append(icon, t.name);
      row.querySelector('summary').textContent = S().toolHelp;
      row.querySelector('.st-help p').textContent = `${t.what} ${t.see}`;
      const input = row.querySelector('input');
      input.value = params[tool];
      input.addEventListener('input', () => { params[tool] = Number(input.value); outputs(); render(); });
      input.addEventListener('dblclick', () => { input.value = 0; params[tool] = 0; outputs(); render(); });
      box.appendChild(row);
    }
    outputs();
  }
  function outputs() {
    for (const tool of VT_TOOL_ORDER) { const out = $s('stOut-' + tool); if (out) out.textContent = V().tools[tool].fmt(params[tool]); }
  }

  function texts() {
    const T = S();
    document.querySelectorAll('[data-st]').forEach(el => { const v = T[el.dataset.st]; if (typeof v === 'string') el.textContent = v; });
    if (sourcePx) { buildSliders(); coach(); }
  }

  async function saveCopy() {
    if (!image) return;
    const btn = $s('stSave'); btn.disabled = true; btn.textContent = S().saving; status('');
    try {
      const { w, h } = stFit(image.naturalWidth, image.naturalHeight, ST_EXPORT_MAX);
      const big = document.createElement('canvas'); big.width = w; big.height = h;
      const bctx = big.getContext('2d');
      bctx.drawImage(image, 0, 0, w, h);
      const data = bctx.getImageData(0, 0, w, h);
      data.data.set(vtApply(data.data, params));
      bctx.putImageData(data, 0, 0);
      const blob = await new Promise((ok, fail) => big.toBlob(b => b ? ok(b) : fail(new Error('toBlob')), 'image/jpeg', 0.92));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name.replace(/\.[a-z0-9]+$/i, '') + '-visual-academy.jpg';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      status(S().saved);
    } catch (e) {
      status(S().saveFail);
    } finally {
      btn.disabled = false; btn.textContent = S().save;
    }
  }

  // samples
  const samples = $s('stSamples');
  for (const id of ST_SAMPLES) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'st-sample'; b.dataset.sample = id;
    b.style.backgroundImage = `url("./assets/trainer/${id}.webp")`;
    b.setAttribute('aria-label', id);
    b.addEventListener('click', () => open('./assets/trainer/' + id + '.webp', id));
    samples.appendChild(b);
  }

  $s('stFile').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    open(objectUrl, file.name || 'photo');
    e.target.value = '';
  });
  $s('stPick').addEventListener('click', () => $s('stFile').click());
  $s('stReset').addEventListener('click', () => { params = zero(); buildSliders(); render(); });
  $s('stChange').addEventListener('click', () => { showEditor(false); status(''); });
  $s('stSave').addEventListener('click', saveCopy);
  const holdBtn = $s('stHold');
  holdBtn.addEventListener('pointerdown', e => { holding = true; paint(); holdBtn.setPointerCapture(e.pointerId); e.preventDefault(); });
  for (const typ of ['pointerup', 'pointercancel', 'lostpointercapture']) holdBtn.addEventListener(typ, () => { if (holding) { holding = false; paint(); } });
  holdBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { holding = true; paint(); e.preventDefault(); } });
  holdBtn.addEventListener('keyup', () => { holding = false; paint(); });
  $s('langSelect').addEventListener('change', () => texts());

  texts();
  showEditor(false);
})();
