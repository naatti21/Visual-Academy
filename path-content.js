'use strict';
// Visual Academy 0.6.0 — learning path content: modules, units, lessons, question banks and exercise
// generators. Pure data: path.js turns a lesson + level into fresh exercises every time it is played.
const T2 = (fi, en) => ({ fi, en });

// Camera settings and colour controls. Stop controls are discrete; `fx` gives the effect size so that
// "most" always means the strongest visible effect (most blur, most motion, most noise).
const PATH_CTL = {
  aperture: { name: T2('Aukko', 'Aperture'), stops: ['f/1.8', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11', 'f/16'],
    fx: i => [7, 5, 3.5, 2.5, 1.5, 1, 0][i], params: i => ({ blur: { r: [7, 5, 3.5, 2.5, 1.5, 1, 0][i], mask: 'subject' } }) },
  shutter: { name: T2('Suljinaika', 'Shutter speed'), stops: ['1/1000 s', '1/250 s', '1/60 s', '1/30 s', '1/15 s', '1/8 s'],
    fx: i => [0, 1, 3, 6, 10, 16][i], params: i => ({ motion: [0, 1, 3, 6, 10, 16][i] }) },
  iso: { name: T2('ISO', 'ISO'), stops: ['ISO 100', 'ISO 400', 'ISO 1600', 'ISO 6400', 'ISO 12800'],
    fx: i => [0, 5, 11, 19, 28][i], params: i => ({ noise: [0, 5, 11, 19, 28][i] }) },
  hue: { name: T2('Säilytettävä väri', 'Colour to keep'), min: 0, max: 355, step: 5, fx: v => v, params: v => ({ isolate: { hue: v } }) },
  mute: { name: T2('Vaimennettava väri', 'Colour to mute'), min: 0, max: 355, step: 5, fx: v => v, params: v => ({ satHue: { hue: v, amount: -100 } }) },
};
// Colour names used in colour questions. Hues in degrees.
const PATH_COLOURS = [
  { id: 'red', hue: 2, name: T2('Punainen', 'Red') }, { id: 'orange', hue: 28, name: T2('Oranssi', 'Orange') },
  { id: 'yellow', hue: 52, name: T2('Keltainen', 'Yellow') }, { id: 'green', hue: 85, name: T2('Vihreä', 'Green') },
  { id: 'blue', hue: 215, name: T2('Sininen', 'Blue') }, { id: 'purple', hue: 285, name: T2('Violetti', 'Purple') },
];
// Colours that really exist in each photo (measured), used for colour isolation.
const PATH_PHOTO_COLOURS = {
  food: ['red', 'green'], city: ['blue', 'orange'], portrait: ['green'], interior: ['orange', 'green'], lake: ['orange'],
  // Photo pack 2 (#26), colours measured by Codex in docs/photo-pack-2.md.
  umbrella: ['red'], taxi: ['yellow'], tulips: ['red', 'yellow', 'purple', 'green'], market: ['red', 'orange', 'yellow', 'green', 'blue'],
  cafe: ['blue', 'orange'], kitchen: ['orange'], beach: ['blue'], harbour: ['blue', 'orange'],
};
// Photos with a clear subject get a sharp ellipse for aperture (depth of field); others blur evenly.
const PATH_SUBJECT = { portrait: [0.5, 0.47, 0.24, 0.62], food: [0.5, 0.52, 0.3, 0.5],
  umbrella: [0.52, 0.62, 0.18, 0.25], taxi: [0.49, 0.62, 0.4, 0.25], flower: [0.51, 0.49, 0.25, 0.46], cafe: [0.37, 0.8, 0.17, 0.19], cyclist: [0.49, 0.57, 0.18, 0.37] };

// Generator questions. `most` = the strongest effect, `least` = the weakest.
const PATH_Q = {
  exposure: { most: T2('Mikä kuva on kirkkain?', 'Which picture is the brightest?'), least: T2('Mikä kuva on tummin?', 'Which picture is the darkest?'),
    why: T2('Valotus siirtää koko kuvaa: kirkkaimmassa myös varjot ovat vaaleimmat.', 'Exposure moves the whole picture: in the brightest one even the shadows are lightest.') },
  contrast: { most: T2('Missä kuvassa on eniten kontrastia?', 'Which picture has the most contrast?'), least: T2('Mikä kuva on latein (vähiten kontrastia)?', 'Which picture is the flattest (least contrast)?'),
    why: T2('Katso varjoja ja valoja yhtä aikaa: kontrasti vie ne kauemmas toisistaan.', 'Look at shadows and lights together: contrast pushes them apart.') },
  temp: { most: T2('Mikä kuva on lämpimin (oranssein)?', 'Which picture is the warmest (most orange)?'), least: T2('Mikä kuva on kylmin (sinisin)?', 'Which picture is the coolest (bluest)?'),
    why: T2('Katso valkoisia ja harmaita kohtia: niissä värilämpötila näkyy parhaiten.', 'Look at white and grey areas: colour temperature shows best there.') },
  saturation: { most: T2('Missä kuvassa värit ovat voimakkaimmat?', 'Which picture has the strongest colours?'), least: T2('Missä kuvassa värit ovat haaleimmat?', 'Which picture has the palest colours?'),
    why: T2('Kylläisyys voimistaa värejä, mutta ei muuta kirkkautta.', 'Saturation strengthens colours but does not change brightness.') },
  aperture: { most: T2('Mikä kuva on otettu suurimmalla aukolla (pienin f-luku)?', 'Which picture was taken with the widest aperture (smallest f-number)?'),
    least: T2('Missä kuvassa syväterävyys on suurin (tausta terävin)?', 'Which picture has the deepest depth of field (sharpest background)?'),
    why: T2('Pieni f-luku = suuri aukko = kapea syväterävyys ja sumea tausta. Suuri f-luku pitää kaiken terävänä.', 'Small f-number = wide aperture = shallow depth of field and a blurred background. A large f-number keeps everything sharp.') },
  shutter: { most: T2('Mikä kuva on otettu pisimmällä suljinajalla käsivaralta?', 'Which picture was taken handheld with the longest shutter speed?'),
    least: T2('Mikä kuva on otettu lyhyimmällä suljinajalla?', 'Which picture was taken with the shortest shutter speed?'),
    why: T2('Mitä pidempään suljin on auki, sitä enemmän käden tai kohteen liike ehtii piirtyä sumeaksi.', 'The longer the shutter stays open, the more hand or subject movement smears into blur.') },
  iso: { most: T2('Mikä kuva on otettu korkeimmalla ISO-arvolla?', 'Which picture was taken at the highest ISO?'), least: T2('Missä kuvassa on vähiten kohinaa?', 'Which picture has the least noise?'),
    why: T2('Korkea ISO vahvistaa signaalia ja samalla kohinaa: kuva rakeistuu ja värit sotkeentuvat.', 'High ISO amplifies the signal and the noise with it: the picture gets grainy and colours get messy.') },
  hist: T2('Mikä histogrammi kuuluu tähän kuvaan?', 'Which histogram belongs to this picture?'),
  histWhy: T2('Vasen = tummat, oikea = vaaleat, leveys = kontrasti. Vertaa vuoren paikkaa ja leveyttä.', 'Left = darks, right = lights, width = contrast. Compare where the mountain sits and how wide it is.'),
  which: T2('Millä työkalulla tämä muutos on tehty?', 'Which tool made this edit?'),
  whichCam: T2('Mikä kameran asetus muuttui?', 'Which camera setting changed?'),
  whichWhy: {
    exposure: T2('Kaikki sävyt liikkuivat samaan suuntaan: valotus.', 'All tones moved the same way: exposure.'),
    contrast: T2('Tummat ja vaaleat liikkuivat eri suuntiin: kontrasti.', 'Darks and lights moved opposite ways: contrast.'),
    temp: T2('Koko kuva muuttui sinisemmäksi tai oranssimmaksi, myös valkoinen: lämpötila.', 'The whole picture turned bluer or more orange, white too: temperature.'),
    saturation: T2('Värit voimistuivat tai haalistuivat, valkoinen pysyi valkoisena: kylläisyys.', 'Colours got stronger or paler, white stayed white: saturation.'),
    aperture: T2('Kohde pysyi terävänä, mutta tausta sumeni tai terävöityi: aukko.', 'The subject stayed sharp but the background blurred or sharpened: aperture.'),
    shutter: T2('Koko kuva sumeni samaan suuntaan kuin liike: suljinaika.', 'The whole picture smeared in one direction like movement: shutter speed.'),
    iso: T2('Kuvaan tuli rakeista kohinaa: ISO.', 'Grainy noise appeared: ISO.'),
  },
  flaw: {
    clipHigh: T2('Missä kuvassa valot ovat palaneet puhki?', 'In which picture are the highlights burnt out?'),
    clipLow: T2('Missä kuvassa varjot ovat tukkeutuneet mustiksi?', 'In which picture are the shadows blocked to black?'),
    oversat: T2('Missä kuvassa värit ovat ylikylläiset?', 'In which picture are the colours oversaturated?'),
    cast: T2('Missä kuvassa on selvä värivirhe (sävy)?', 'Which picture has an obvious colour cast?'),
  },
  flawWhy: {
    clipHigh: T2('Vaaleimmat kohdat ovat yhtä tasaista valkoista, eikä niissä ole enää yksityiskohtia.', 'The lightest areas are one flat white with no detail left.'),
    clipLow: T2('Varjot ovat yhtenäistä mustaa, eikä niistä erotu enää muotoja.', 'The shadows are solid black with no shapes left in them.'),
    oversat: T2('Värit ovat neonmaisia. Iho ja kasvit paljastavat ylikylläisyyden ensimmäisinä.', 'The colours look neon. Skin and plants give oversaturation away first.'),
    cast: T2('Valkoinen ja harmaa ovat saaneet sävyn. Lämpötila-säätö korjaa sen.', 'White and grey have picked up a tint. The temperature slider fixes it.'),
  },
  matchWhy: T2('Vertaa kuvia samasta kohdasta, esimerkiksi valkoisesta tai tummimmasta alueesta.', 'Compare the pictures at the same spot, for example the whitest or darkest area.'),
  isolateName: T2('Mikä väri on jätetty näkyviin, kun muu kuva on harmaa?', 'Which colour was kept while the rest is grey?'),
  isolatePick: c => T2(`Missä kuvassa vain ${c.fi.toLowerCase()} jäi värilliseksi?`, `In which picture is only ${c.en.toLowerCase()} left in colour?`),
  isolateWhy: T2('Värien eristäminen säilyttää yhden värisävyn ja muuttaa muut harmaiksi. Se ohjaa katseen yhteen asiaan.', 'Colour isolation keeps one hue and turns the rest grey. It pulls the eye to one thing.'),
  muteName: T2('Minkä värin kylläisyyttä on vähennetty?', 'Which colour was desaturated?'),
  muteWhy: T2('Vain yhden värin säätö (HSL) muuttaa yhtä värisävyä ja jättää muut ennalleen.', 'Adjusting one colour (HSL) changes one hue and leaves the others alone.'),
  levelWhy: T2('Vesi on aina vaakatasossa, ja seinät ja puunrungot ovat yleensä pystysuoria. Käytä niitä apuviivoina.', 'Water is always level, and walls and tree trunks are usually vertical. Use them as guides.'),
};

// ---------------------------------------------------------------- modules
// A lesson: learn cards (first level only), a quiz bank and generators. Levels 1–3 make the generators harder.
const PATH_MODULES = [
  { id: 'core', icon: '📘', title: T2('Valokuvaus ja jälkityö', 'Photography and editing'), tag: T2('PERUSPAKETTI', 'CORE'), units: [
    { id: 'light', title: T2('Valo', 'Light'), extras: [{ mode: 'lessons', icon: '🔬', title: T2('Valolaboratorio: sävykäyrä', 'Light lab: tone curve') }, { mode: 'trainer', icon: '🎯', title: T2('Silmätreeni', 'Eye trainer') }], lessons: [
      { id: 'exposure', icon: '☀', title: T2('Valotus', 'Exposure'),
        learn: [{ ctl: 'exposure', photo: 'interior', title: T2('Valotus = koko kuvan kirkkaus', 'Exposure = brightness of the whole picture'),
          text: T2('Valotus kirkastaa tai tummentaa koko kuvaa kerralla. Yksi askel (1 EV) tuplaa tai puolittaa valon. Kokeile liukusäädintä.', 'Exposure brightens or darkens the whole picture at once. One step (1 EV) doubles or halves the light. Try the slider.') }],
        quiz: [
          { q: T2('Valotusta lisätään +1 EV. Mitä valolle tapahtuu?', 'You add +1 EV of exposure. What happens to the light?'), opts: [T2('Se kaksinkertaistuu', 'It doubles'), T2('Se kasvaa 10 %', 'It grows by 10 %'), T2('Vain varjot kirkastuvat', 'Only the shadows brighten')],
            why: T2('1 EV on yksi "aukko": valon määrä tuplaantuu. −1 EV puolittaa sen.', '1 EV is one "stop": the light doubles. −1 EV halves it.') },
          { q: T2('Mihin valotus vaikuttaa?', 'What does exposure affect?'), opts: [T2('Koko kuvan kirkkauteen', 'The brightness of the whole picture'), T2('Vain väreihin', 'Only the colours'), T2('Vain kuvan reunoihin', 'Only the edges')],
            why: T2('Valotus on koko kuvan säätö: kaikki sävyt liikkuvat samaan suuntaan.', 'Exposure is a whole-picture adjustment: every tone moves the same way.') },
          { q: T2('Kuva on hieman tumma, mutta taivas on jo lähes valkoinen. Mitä kannattaa varoa?', 'The picture is a bit dark but the sky is already almost white. What should you watch?'), opts: [T2('Että taivas ei pala puhki, kun valotusta lisää', 'That the sky does not burn out when adding exposure'), T2('Ei mitään, valotusta voi lisätä vapaasti', 'Nothing, add as much as you like')],
            why: T2('Valotus nostaa myös jo valmiiksi vaaleita kohtia. Taivas palaa puhki ensimmäisenä.', 'Exposure lifts the already light areas too. The sky burns out first.') },
        ],
        gens: [{ g: 'pick', ctl: 'exposure', dir: 'most' }, { g: 'pick', ctl: 'exposure', dir: 'least' }, { g: 'match', ctl: 'exposure' }] },
      { id: 'histogram', icon: '📊', title: T2('Histogrammi', 'Histogram'),
        learn: [{ ctl: 'exposure', photo: 'lake', hist: true, title: T2('Histogrammi on kuvan sävykartta', 'The histogram is a map of tones'),
          text: T2('Vasen reuna = mustat, oikea reuna = valkoiset. Mitä korkeampi vuori, sitä enemmän pikseleitä sillä sävyllä. Liikuta valotusta ja katso, miten vuori liukuu.', 'Left edge = blacks, right edge = whites. The higher the mountain, the more pixels have that tone. Move exposure and watch the mountain slide.') }],
        quiz: [
          { q: T2('Histogrammin vuori on kasautunut oikeaan reunaan. Mitä se kertoo?', 'The histogram is piled up against the right edge. What does it tell you?'), opts: [T2('Kuvassa on paljon hyvin vaaleita sävyjä', 'The picture has a lot of very light tones'), T2('Kuva on tarkka', 'The picture is sharp'), T2('Kuvassa on paljon punaista', 'The picture has a lot of red')],
            why: T2('Oikea reuna on valkoinen. Jos vuori nojaa siihen, osa kuvasta voi olla palanut puhki.', 'The right edge is white. If the mountain leans on it, part of the picture may be burnt out.') },
          { q: T2('Lumimaiseman histogrammi on enimmäkseen oikealla. Onko kuva pilalla?', 'A snow scene has its histogram mostly on the right. Is it ruined?'), opts: [T2('Ei välttämättä: lumi kuuluu olla vaaleaa', 'Not necessarily: snow is meant to be light'), T2('Kyllä, vuoren pitää olla keskellä', 'Yes, the mountain must be in the middle')],
            why: T2('"Oikeaa" histogrammia ei ole. Se kertoo, mitä kuvassa on, ei sitä, onko kuva hyvä.', 'There is no "correct" histogram. It shows what is in the picture, not whether it is good.') },
          { q: T2('Mitä histogrammin korkeus kertoo?', 'What does the height of the histogram show?'), opts: [T2('Kuinka monta pikseliä sillä sävyllä on', 'How many pixels have that tone'), T2('Kuinka terävä kuva on', 'How sharp the picture is')],
            why: T2('Jokainen pylväs laskee pikselit yhdellä kirkkaustasolla.', 'Each bar counts the pixels at one brightness level.') },
        ],
        gens: [{ g: 'hist', ctl: 'exposure' }, { g: 'hist', ctl: 'exposure' }, { g: 'hist', ctl: 'contrast', from: 2 }] },
      { id: 'clipping', icon: '⚠', title: T2('Puhki ja tukossa', 'Clipping'),
        learn: [{ ctl: 'exposure', photo: 'snow', hist: true, title: T2('Kun valkoinen loppuu', 'When white runs out'),
          text: T2('Jos valotusta lisää liikaa, vaaleimmat kohdat muuttuvat puhtaaksi valkoiseksi. Niistä ei saa enää yksityiskohtia takaisin. Sama tapahtuu varjoissa mustalle. Vie valotus äärilaitaan ja katso histogrammin reunoja.', 'Push exposure too far and the lightest areas turn pure white. Their detail cannot be brought back. The same happens to black in the shadows. Move exposure to the extremes and watch the edges of the histogram.') }],
        quiz: [
          { q: T2('Taivas on palanut puhki JPEG-kuvassa. Palauttaako valotuksen laskeminen pilvet?', 'The sky is burnt out in a JPEG. Does lowering exposure bring the clouds back?'), opts: [T2('Ei, palaneessa kohdassa ei ole tietoa jäljellä', 'No, the burnt area has no information left'), T2('Kyllä, aina', 'Yes, always')],
            why: T2('Valotus vain harmaannuttaa valkoisen. Siksi puhki palamista kannattaa välttää jo kuvatessa.', 'Exposure just turns the white grey. That is why you avoid clipping when shooting.') },
          { q: T2('Miltä tukkeutuneet varjot näyttävät histogrammissa?', 'What do blocked shadows look like in a histogram?'), opts: [T2('Korkealta piikiltä aivan vasemmassa reunassa', 'A tall spike at the very left edge'), T2('Matalalta vuorelta keskellä', 'A low mountain in the middle')],
            why: T2('Vasen reuna on puhdas musta. Piikki siinä = paljon täysin mustia pikseleitä.', 'The left edge is pure black. A spike there = many fully black pixels.') },
        ],
        gens: [{ g: 'flaw', flaw: 'clipHigh' }, { g: 'flaw', flaw: 'clipLow' }, { g: 'hist', ctl: 'exposure' }] },
    ] },
    { id: 'contrast', title: T2('Kontrasti', 'Contrast'), lessons: [
      { id: 'contrast1', icon: '🌗', title: T2('Kontrasti', 'Contrast'),
        learn: [{ ctl: 'contrast', photo: 'lake', hist: true, title: T2('Kontrasti erottaa tummat ja vaaleat', 'Contrast separates darks and lights'),
          text: T2('Lisää kontrastia: tummat tummuvat ja vaaleat vaalenevat, ja histogrammi levenee. Vähemmän kontrastia: kuva latistuu ja histogrammi kapenee keskelle. Keskiharmaa pysyy paikallaan.', 'More contrast: darks get darker, lights get lighter, and the histogram widens. Less contrast: the picture flattens and the histogram narrows. Middle grey stays put.') }],
        quiz: [
          { q: T2('Mikä sävy pysyy paikallaan, kun kontrastia muutetaan?', 'Which tone stays put when you change contrast?'), opts: [T2('Keskiharmaa', 'Middle grey'), T2('Musta', 'Black'), T2('Ihonvärit', 'Skin tones')],
            why: T2('Kontrasti kääntää sävyjä keskiharmaan ympäri, kuin keinulauta.', 'Contrast pivots tones around middle grey, like a seesaw.') },
          { q: T2('Sumuinen aamukuva näyttää latealta. Mikä työkalu ensin?', 'A misty morning photo looks flat. Which tool first?'), opts: [T2('Kontrasti', 'Contrast'), T2('Lämpötila', 'Temperature'), T2('Kylläisyys', 'Saturation')],
            why: T2('Latteus = sävyt ovat lähellä toisiaan. Kontrasti levittää ne.', 'Flat = the tones are close together. Contrast spreads them.') },
        ],
        gens: [{ g: 'pick', ctl: 'contrast', dir: 'most' }, { g: 'pick', ctl: 'contrast', dir: 'least' }, { g: 'hist', ctl: 'contrast' }, { g: 'match', ctl: 'contrast' }] },
      { id: 'exposure-or-contrast', icon: '?', title: T2('Valotus vai kontrasti?', 'Exposure or contrast?'),
        learn: [{ ctl: 'contrast', photo: 'interior', title: T2('Kaksi eri asiaa', 'Two different things'),
          text: T2('Valotus siirtää kaikkia sävyjä samaan suuntaan. Kontrasti vie tummat ja vaaleat eri suuntiin. Kysy siis: muuttuivatko varjot ja valot samaan vai eri suuntaan?', 'Exposure moves every tone the same way. Contrast pushes darks and lights apart. So ask: did shadows and lights move the same way or opposite ways?') }],
        quiz: [],
        gens: [{ g: 'which', tools: ['exposure', 'contrast'] }] },
    ] },
    { id: 'color', title: T2('Väri', 'Colour'), extras: [{ mode: 'studio', icon: '📷', title: T2('Kokeile omaan kuvaan', 'Try it on your own photo') }], lessons: [
      { id: 'temperature', icon: '🌡', title: T2('Valkotasapaino', 'White balance'),
        learn: [{ ctl: 'temp', photo: 'interior', title: T2('Lämmin vai kylmä?', 'Warm or cool?'),
          text: T2('Lampun valo on oranssia ja varjo lumella sinistä. Lämpötila-säädin korjaa tai korostaa tätä: oikealle lämpimämpi (oranssi), vasemmalle kylmempi (sininen).', 'Lamp light is orange and shade on snow is blue. The temperature slider fixes or exaggerates this: right is warmer, left is cooler.') }],
        quiz: [
          { q: T2('Lumi näyttää kuvassa siniseltä, vaikka se oli valkoista. Mihin suuntaan siirrät lämpötilaa?', 'The snow looks blue but it was white. Which way do you move temperature?'), opts: [T2('Lämpimämmäksi', 'Warmer'), T2('Kylmemmäksi', 'Cooler')],
            why: T2('Sinisen vastapaino on oranssi. Lämpimämpi neutraloi sinisävyn.', 'The opposite of blue is orange. Warmer neutralises the blue cast.') },
          { q: T2('Hehkulamppujen valossa otettu kuva on oranssi. Mitä teet?', 'A photo under tungsten bulbs is orange. What do you do?'), opts: [T2('Siirrän lämpötilaa viileämmäksi', 'Move temperature cooler'), T2('Lisään kylläisyyttä', 'Add saturation')],
            why: T2('Oranssi sävy korjataan sinisen suuntaan. Kylläisyys vain voimistaisi sitä.', 'An orange cast is fixed towards blue. Saturation would only strengthen it.') },
          { q: T2('Auringonlaskukuva on lämmin. Pitääkö se korjata neutraaliksi?', 'A sunset photo is warm. Must it be corrected to neutral?'), opts: [T2('Ei, lämpö on osa tunnelmaa', 'No, the warmth is part of the mood'), T2('Kyllä, aina', 'Yes, always')],
            why: T2('Valkotasapaino on myös tyylikeino. Korjaa virhe, mutta säilytä tunnelma.', 'White balance is also a style choice. Fix mistakes, keep the mood.') },
        ],
        gens: [{ g: 'pick', ctl: 'temp', dir: 'most' }, { g: 'pick', ctl: 'temp', dir: 'least' }, { g: 'match', ctl: 'temp' }, { g: 'flaw', flaw: 'cast', from: 2 }] },
      { id: 'saturation', icon: '💧', title: T2('Kylläisyys', 'Saturation'),
        learn: [{ ctl: 'saturation', photo: 'food', title: T2('Värien voimakkuus', 'How strong the colours are'),
          text: T2('Kylläisyys voimistaa tai hillitsee kaikkia värejä. Nollasta kokonaan vasemmalle saat lähes mustavalkoisen kuvan. Valkoinen ja harmaa eivät muutu.', 'Saturation strengthens or mutes every colour. All the way left gives an almost black-and-white picture. White and grey do not change.') }],
        quiz: [
          { q: T2('Mikä ei muutu, kun kylläisyyttä lisätään?', 'What does not change when you add saturation?'), opts: [T2('Valkoinen lautanen', 'A white plate'), T2('Punainen tomaatti', 'A red tomato'), T2('Vihreä salaatti', 'Green lettuce')],
            why: T2('Valkoisessa ja harmaassa ei ole väriä, jota voimistaa.', 'White and grey have no colour to strengthen.') },
          { q: T2('Mikä paljastaa ylikylläisyyden muotokuvassa ensimmäisenä?', 'What gives oversaturation away first in a portrait?'), opts: [T2('Iho muuttuu oranssiksi', 'Skin turns orange'), T2('Silmät terävöityvät', 'The eyes get sharper')],
            why: T2('Ihonvärit ovat herkkiä: pienikin liika näkyy heti.', 'Skin tones are sensitive: a little too much shows at once.') },
        ],
        gens: [{ g: 'pick', ctl: 'saturation', dir: 'most' }, { g: 'pick', ctl: 'saturation', dir: 'least' }, { g: 'match', ctl: 'saturation' }, { g: 'flaw', flaw: 'oversat' }] },
      { id: 'all-tools', icon: '★', title: T2('Kaikki työkalut', 'All the tools'),
        learn: [],
        quiz: [
          { q: T2('Iho näyttää oranssilta ja lamppujen valo on kellertävää. Mikä työkalu ensin?', 'Skin looks orange and the lamp light is yellowish. Which tool first?'), opts: [T2('Lämpötila', 'Temperature'), T2('Kontrasti', 'Contrast'), T2('Valotus', 'Exposure')],
            why: T2('Värisävy korjataan ensin lämpötilalla. Kylläisyyteen kosketaan vasta sen jälkeen.', 'Fix the colour cast with temperature first, then touch saturation.') },
          { q: T2('Missä järjestyksessä perussäädöt kannattaa yleensä tehdä?', 'In which order are the basic adjustments usually done?'), opts: [T2('Valotus → kontrasti → värit', 'Exposure → contrast → colour'), T2('Värit → valotus → kontrasti', 'Colour → exposure → contrast')],
            why: T2('Ensin kirkkaus kohdalleen, sitten sävyjen erottelu ja lopuksi värit. Värit näyttävät erilaisilta eri kirkkaudessa.', 'Brightness first, then tonal separation, colour last. Colours look different at different brightness.') },
        ],
        gens: [{ g: 'which', tools: ['exposure', 'contrast', 'temp', 'saturation'] }, { g: 'match', ctl: 'any' }] },
    ] },
    { id: 'framing', title: T2('Rajaus', 'Framing'), extras: [{ href: './lessons/00a.html', icon: '🖼', title: T2('Sommittelu: sama kuva, eri tarkoitus', 'Composition: same image, different purpose') }], lessons: [
      { id: 'crop', icon: '✂', title: T2('Rajaus', 'Cropping'),
        learn: [{ grid: true, photo: 'lake', title: T2('Kolmanneksen sääntö', 'The rule of thirds'),
          text: T2('Jaa kuva mielessäsi kolmeen osaan pysty- ja vaakasuunnassa. Horisontti tai pääkohde jonkin viivan kohdalla tuntuu usein elävämmältä kuin tarkalleen keskellä. Sääntö on lähtökohta, ei laki.', 'Divide the picture into thirds across and down. A horizon or subject on one of the lines often feels livelier than dead centre. It is a starting point, not a law.') }],
        quiz: [
          { q: T2('Mitä rajaamalla voi tehdä?', 'What can cropping do?'), opts: [T2('Poistaa häiriöt reunoilta ja ohjata katsetta', 'Remove distractions at the edges and guide the eye'), T2('Lisätä kuvaan tarkkuutta', 'Add sharpness')],
            why: T2('Rajaus päättää, mitä katsoja näkee. Se ei lisää pikseleitä, vaan vähentää niitä.', 'Cropping decides what the viewer sees. It removes pixels, it never adds them.') },
          { q: T2('Muotokuvassa henkilö katsoo oikealle. Kummalle puolelle jätät enemmän tilaa?', 'In a portrait the person looks to the right. Which side gets more room?'), opts: [T2('Oikealle, katseen suuntaan', 'The right, where they look'), T2('Vasemmalle, selän taakse', 'The left, behind them')],
            why: T2('Tila katseen suunnassa antaa kuvalle suunnan ja rauhan.', 'Room in the direction of the gaze gives the picture direction and calm.') },
        ],
        gens: [{ g: 'crop' }] },
      { id: 'level', icon: '⟂', title: T2('Suora horisontti', 'A level horizon'),
        learn: [{ ctl: 'angle', photo: 'lake', title: T2('Vino horisontti pistää silmään', 'A tilted horizon catches the eye'),
          text: T2('Jo parin asteen kallistus näyttää vahingolta. Suorista vertaamalla horisonttia tai pystysuoria seiniä apuviivoihin. Kokeile kiertää kuvaa.', 'Even a couple of degrees of tilt looks like a mistake. Straighten by comparing the horizon or vertical walls with the guide lines. Try rotating.') }],
        quiz: [
          { q: T2('Mitä kuvalle tapahtuu, kun sitä suoristetaan kiertämällä?', 'What happens when you straighten a picture by rotating it?'), opts: [T2('Reunoilta rajautuu vähän pois', 'A little is cropped off the edges'), T2('Siihen tulee lisää taivasta', 'More sky appears'), T2('Ei mitään', 'Nothing')],
            why: T2('Kierretyn kuvan kulmat jäisivät tyhjiksi, joten kuvaa suurennetaan hieman ja reunat rajautuvat pois.', 'The corners would be empty, so the picture is enlarged slightly and the edges are cropped.') },
        ],
        gens: [{ g: 'level' }] },
    ] },
  ] },
  { id: 'shooting', icon: '📷', title: T2('Kuvaaminen', 'Shooting'), tag: T2('MODUULI', 'MODULE'), units: [
    { id: 'aperture', title: T2('Aukko ja syväterävyys', 'Aperture and depth of field'), lessons: [
      { id: 'aperture', icon: '🔆', title: T2('Aukko', 'Aperture'),
        learn: [{ ctl: 'aperture', photo: 'portrait', title: T2('Pieni luku, iso aukko', 'Small number, wide aperture'),
          text: T2('Aukko on objektiivin reikä. f/1.8 on suuri aukko: paljon valoa ja sumea tausta. f/16 on pieni aukko: vähän valoa ja kaikki terävää. Kokeile, miten tausta muuttuu.', 'The aperture is the hole in the lens. f/1.8 is wide: lots of light and a blurred background. f/16 is narrow: little light and everything sharp. Try how the background changes.') }],
        quiz: [
          { q: T2('Haluat muotokuvaan sumean taustan. Minkä aukon valitset?', 'You want a blurred background for a portrait. Which aperture?'), opts: [T2('f/1.8', 'f/1.8'), T2('f/11', 'f/11'), T2('f/16', 'f/16')],
            why: T2('Pieni f-luku = kapea syväterävyys. Tausta sumenee ja kohde erottuu.', 'Small f-number = shallow depth of field. The background blurs and the subject stands out.') },
          { q: T2('Maisemakuvassa kaiken edustasta horisonttiin pitäisi olla terävää. Mikä aukko?', 'In a landscape everything from foreground to horizon should be sharp. Which aperture?'), opts: [T2('f/8–f/11', 'f/8–f/11'), T2('f/1.8', 'f/1.8')],
            why: T2('Keskikokoinen tai pieni aukko antaa suuren syväterävyyden.', 'A medium or small aperture gives deep depth of field.') },
          { q: T2('Muutat aukon f/2.8:sta f/5.6:een. Mitä valolle tapahtuu?', 'You change from f/2.8 to f/5.6. What happens to the light?'), opts: [T2('Valoa tulee vähemmän', 'Less light comes in'), T2('Valoa tulee enemmän', 'More light comes in')],
            why: T2('Suurempi f-luku = pienempi reikä = vähemmän valoa. f/2.8 → f/5.6 on kaksi askelta (¼ valosta).', 'Larger f-number = smaller hole = less light. f/2.8 → f/5.6 is two stops (¼ of the light).') },
        ],
        gens: [{ g: 'pick', ctl: 'aperture', dir: 'most' }, { g: 'pick', ctl: 'aperture', dir: 'least' }] },
    ] },
    { id: 'shutter', title: T2('Suljinaika ja liike', 'Shutter speed and motion'), lessons: [
      { id: 'shutter', icon: '⏱', title: T2('Suljinaika', 'Shutter speed'),
        learn: [{ ctl: 'shutter', photo: 'city', title: T2('Kuinka kauan valoa kerätään', 'How long light is collected'),
          text: T2('Suljinaika on aika, jonka kenno kerää valoa. 1/1000 s jäädyttää liikkeen. 1/15 s käsivaralta piirtää käden tärinän sumeaksi. Kokeile.', 'Shutter speed is how long the sensor collects light. 1/1000 s freezes motion. 1/15 s handheld smears your shaking hand into blur. Try it.') }],
        quiz: [
          { q: T2('Haluat jäädyttää juoksevan koiran. Mikä suljinaika?', 'You want to freeze a running dog. Which shutter speed?'), opts: [T2('1/1000 s', '1/1000 s'), T2('1/15 s', '1/15 s')],
            why: T2('Lyhyt suljinaika pysäyttää nopean liikkeen.', 'A short shutter speed stops fast movement.') },
          { q: T2('Hämärässä käsivaralta otettu kuva on tärähtänyt. Mikä auttaa?', 'A handheld photo in dim light is shaky. What helps?'), opts: [T2('Jalusta tai lyhyempi suljinaika (ja korkeampi ISO)', 'A tripod, or a shorter shutter (and higher ISO)'), T2('Lisää kylläisyyttä', 'More saturation')],
            why: T2('Tärähdys syntyy kuvatessa. Sitä ei korjata jälkikäsittelyllä vaan vakaudella tai lyhyemmällä ajalla.', 'Shake happens when shooting. It is fixed with stability or a shorter time, not with editing.') },
          { q: T2('Miten saat kosken veden näyttämään silkkiseltä?', 'How do you make a waterfall look silky?'), opts: [T2('Pitkä suljinaika jalustalta', 'A long shutter speed from a tripod'), T2('1/4000 s', '1/4000 s')],
            why: T2('Pitkä valotus piirtää veden liikkeen pehmeäksi, ja jalusta pitää muun kuvan terävänä.', 'A long exposure paints the water motion soft, and the tripod keeps the rest sharp.') },
        ],
        gens: [{ g: 'pick', ctl: 'shutter', dir: 'most' }, { g: 'pick', ctl: 'shutter', dir: 'least' }] },
    ] },
    { id: 'iso', title: T2('ISO ja kohina', 'ISO and noise'), lessons: [
      { id: 'iso', icon: '🌙', title: T2('ISO', 'ISO'),
        learn: [{ ctl: 'iso', photo: 'interior', title: T2('Herkkyys maksaa kohinalla', 'Sensitivity costs noise'),
          text: T2('ISO vahvistaa kennon signaalia. Hämärässä se pelastaa kuvan, mutta mitä korkeampi ISO, sitä enemmän rakeista kohinaa. Kokeile.', 'ISO amplifies the sensor signal. In dim light it saves the shot, but the higher the ISO, the more grainy noise. Try it.') }],
        quiz: [
          { q: T2('Kirkkaana päivänä ulkona. Mikä ISO?', 'Outdoors on a bright day. Which ISO?'), opts: [T2('ISO 100', 'ISO 100'), T2('ISO 6400', 'ISO 6400')],
            why: T2('Kun valoa riittää, matala ISO antaa puhtaimman kuvan.', 'When there is enough light, low ISO gives the cleanest picture.') },
          { q: T2('Milloin korkea ISO kannattaa?', 'When is a high ISO worth it?'), opts: [T2('Kun muuten kuva tärähtäisi tai jäisi liian tummaksi', 'When the picture would otherwise shake or be too dark'), T2('Aina, se terävöittää', 'Always, it sharpens')],
            why: T2('Kohinainen terävä kuva on parempi kuin tärähtänyt kuva.', 'A noisy sharp picture beats a shaky one.') },
        ],
        gens: [{ g: 'pick', ctl: 'iso', dir: 'most' }, { g: 'pick', ctl: 'iso', dir: 'least' }] },
    ] },
    { id: 'triangle', title: T2('Valotuskolmio', 'The exposure triangle'), lessons: [
      { id: 'triangle', icon: '🔺', title: T2('Kolme säädintä', 'Three controls'),
        learn: [{ title: T2('Aukko, suljinaika ja ISO', 'Aperture, shutter and ISO'),
          text: T2('Kaikki kolme vaikuttavat kirkkauteen, mutta jokaisella on sivuvaikutus: aukko → syväterävyys, suljinaika → liike, ISO → kohina. Kun yhtä muuttaa, toista pitää muuttaa vastakkaiseen suuntaan, jos kirkkaus halutaan pitää samana.', 'All three change brightness, but each has a side effect: aperture → depth of field, shutter → motion, ISO → noise. Change one and you must move another the opposite way to keep the same brightness.') }],
        quiz: [
          { q: T2('Hämärä huone, lapsi liikkuu nopeasti. Mitä uhraat?', 'A dim room, a child moves fast. What do you sacrifice?'), opts: [T2('Nostan ISO:a ja käytän suurta aukkoa', 'Raise ISO and use a wide aperture'), T2('Pidennän suljinaikaa', 'Use a longer shutter')],
            why: T2('Liike vaatii lyhyen suljinajan. Valo haetaan aukosta ja ISO:sta, ja hinta maksetaan kohinana.', 'Motion needs a short shutter. Light comes from aperture and ISO, and the price is noise.') },
          { q: T2('Pienennät aukkoa f/4 → f/8 (2 askelta). Miten pidät kirkkauden samana?', 'You close down f/4 → f/8 (2 stops). How do you keep the same brightness?'), opts: [T2('Suljinaika 4× pidemmäksi tai ISO 4× suuremmaksi', 'Shutter 4× longer or ISO 4× higher'), T2('Ei tarvitse tehdä mitään', 'Nothing needed')],
            why: T2('Jokainen askel puolittaa valon. Kaksi askelta = ¼ valosta, joka korvataan toisella säätimellä.', 'Each stop halves the light. Two stops = ¼ of the light, made up with another control.') },
          { q: T2('Jalustalta otettu yömaisema. Mikä yhdistelmä?', 'A night landscape from a tripod. Which combination?'), opts: [T2('ISO 100, f/8, pitkä suljinaika', 'ISO 100, f/8, long shutter'), T2('ISO 12800, f/1.8, 1/1000 s', 'ISO 12800, f/1.8, 1/1000 s')],
            why: T2('Jalusta sallii pitkän ajan, joten ISO voi olla matala (ei kohinaa) ja aukko keskikokoinen (kaikki terävää).', 'The tripod allows a long time, so ISO can stay low (no noise) and the aperture medium (all sharp).') },
        ],
        gens: [{ g: 'which', tools: ['aperture', 'shutter', 'iso'] }] },
    ] },
  ] },
  { id: 'colour', icon: '🎨', title: T2('Värit ja värien eristäminen', 'Colour and colour isolation'), tag: T2('MODUULI', 'MODULE'), units: [
    { id: 'colour-basics', title: T2('Väriympyrä', 'The colour wheel'), lessons: [
      { id: 'wheel', icon: '🌈', title: T2('Värisävy', 'Hue'),
        learn: [{ wheel: true, title: T2('Väriympyrä', 'The colour wheel'),
          text: T2('Värisävyt ovat ympyrässä: punainen, oranssi, keltainen, vihreä, sininen, violetti ja takaisin punaiseen. Vastakkaiset värit (vastavärit) korostavat toisiaan, ja vierekkäiset sopivat rauhallisesti yhteen.', 'Hues sit on a circle: red, orange, yellow, green, blue, purple and back to red. Opposite colours (complements) make each other pop, neighbours sit calmly together.') }],
        quiz: [
          { q: T2('Mikä on oranssin vastaväri?', 'What is the complement of orange?'), opts: [T2('Sininen', 'Blue'), T2('Punainen', 'Red'), T2('Keltainen', 'Yellow')],
            why: T2('Oranssi ja sininen ovat väriympyrän vastakkaisilla puolilla. Siksi auringonlasku ja sininen hetki toimivat yhdessä.', 'Orange and blue are opposite on the wheel. That is why sunset and blue hour work together.') },
          { q: T2('Mitkä ovat lämpimiä värejä?', 'Which are warm colours?'), opts: [T2('Punainen, oranssi, keltainen', 'Red, orange, yellow'), T2('Sininen, vihreä, violetti', 'Blue, green, purple')],
            why: T2('Lämpimät värit tuntuvat tulevan kohti, kylmät väistyvät taaksepäin.', 'Warm colours seem to come forward, cool ones recede.') },
          { q: T2('Mikä on punaisen vastaväri?', 'What is the complement of red?'), opts: [T2('Vihreä (syaani)', 'Green (cyan)'), T2('Oranssi', 'Orange')],
            why: T2('Punainen kukka vihreiden lehtien keskellä erottuu, koska värit ovat vastakkaiset.', 'A red flower among green leaves pops because the colours are opposite.') },
          { q: T2('Mikä on keltaisen vastaväri?', 'What is the complement of yellow?'), opts: [T2('Sininen / violetti', 'Blue / purple'), T2('Vihreä', 'Green')],
            why: T2('Valkotasapainon lämpötila-säädin liikkuu juuri keltaoranssin ja sinisen välillä.', 'The temperature slider moves exactly between yellow-orange and blue.') },
        ],
        gens: [{ g: 'isolateName' }] },
    ] },
    { id: 'isolation', title: T2('Värien eristäminen', 'Colour isolation'), lessons: [
      { id: 'isolate', icon: '🔴', title: T2('Yksi väri esiin', 'Keep one colour'),
        learn: [{ ctl: 'hue', photo: 'food', title: T2('Kaikki harmaaksi paitsi yksi', 'Everything grey but one'),
          text: T2('Värien eristäminen muuttaa kuvan mustavalkoiseksi, mutta jättää yhden värisävyn näkyviin. Katse menee suoraan siihen. Valitse liukusäätimellä väri, joka jää.', 'Colour isolation turns the picture black and white but keeps one hue. The eye goes straight to it. Choose the colour to keep with the slider.') }],
        quiz: [
          { q: T2('Milloin värien eristäminen toimii parhaiten?', 'When does colour isolation work best?'), opts: [T2('Kun tärkein kohde on selvästi eri värinen kuin muu kuva', 'When the main subject has a clearly different colour'), T2('Kun kaikki on samaa väriä', 'When everything is the same colour')],
            why: T2('Eristäminen poimii värisävyn. Jos taustassa on samaa sävyä, sekin jää näkyviin.', 'Isolation picks a hue. If the background shares it, that stays too.') },
          { q: T2('Eristät punaisen, mutta myös kasvojen iho jää värilliseksi. Miksi?', 'You isolate red but skin stays in colour too. Why?'), opts: [T2('Ihon sävy on lähellä punaista ja oranssia', 'Skin hue is close to red and orange'), T2('Kuvassa on virhe', 'The picture is broken')],
            why: T2('Sävyalue kattaa naapurisävyt. Kapeampi alue tai maski auttaa.', 'The hue range covers neighbours. A narrower range or a mask helps.') },
        ],
        gens: [{ g: 'isolateName' }, { g: 'isolatePick' }, { g: 'match', ctl: 'hue' }] },
      { id: 'hsl', icon: '🎛', title: T2('Yhden värin säätö', 'Adjusting one colour'),
        learn: [{ ctl: 'mute', photo: 'portrait', title: T2('HSL: sävy, kylläisyys, valoisuus', 'HSL: hue, saturation, lightness'),
          text: T2('Useimmissa ohjelmissa voi säätää jokaista väriä erikseen (HSL / värimikseri). Kokeile vaimentaa yksi väri: esimerkiksi vihreä tausta rauhoittuu, mutta iho pysyy ennallaan.', 'Most editors let you adjust each colour separately (HSL / colour mixer). Try muting one colour: for example a green background calms down while skin stays the same.') }],
        quiz: [
          { q: T2('Muotokuvan taustan vihreä vie huomion kasvoilta. Mitä teet?', 'The green background steals attention from the face. What do you do?'), opts: [T2('Vähennän vain vihreän kylläisyyttä', 'Lower only the green saturation'), T2('Vähennän koko kuvan kylläisyyttä', 'Lower the saturation of the whole picture')],
            why: T2('Yhden värin säätö rauhoittaa taustan ja jättää ihon luonnolliseksi.', 'Adjusting one colour calms the background and keeps skin natural.') },
          { q: T2('Mitä HSL:n H tarkoittaa?', 'What does the H in HSL mean?'), opts: [T2('Värisävy (hue)', 'Hue'), T2('Kirkkaus (highlights)', 'Highlights')],
            why: T2('H = sävy, S = kylläisyys, L = valoisuus. Sävyä muuttamalla vihreästä voi tehdä keltaisempaa.', 'H = hue, S = saturation, L = lightness. Changing hue can make green more yellow.') },
        ],
        gens: [{ g: 'muteName' }, { g: 'match', ctl: 'mute' }] },
    ] },
  ] },
];

// Crops used by the crop generator: [x, y, w, h] as fractions of the photo; options in one set share an aspect.
const PATH_CROPS = [
  { photo: 'lake', q: T2('Kummassa rajauksessa horisontti on kolmanneksen kohdalla?', 'In which crop is the horizon on a third?'),
    opts: [[0, 0.12, 1, 0.72], [0, 0, 1, 0.72]], a: 1,
    why: T2('Oikeassa vastauksessa horisontti on alemman kolmanneksen viivalla ja taivas saa tilaa. Toinen halkaisee kuvan keskeltä.', 'In the right one the horizon sits on the lower third and the sky gets room. The other cuts the picture in half.') },
  { photo: 'portrait', q: T2('Kumpi rajaus sopii muotokuvaan paremmin?', 'Which crop works better for a portrait?'),
    opts: [[0.3, 0.02, 0.4, 0.889], [0.375, 0, 0.25, 0.556]], a: 0,
    why: T2('Huonompi rajaus katkaisee kasvot keskeltä. Älä rajaa kasvojen tai nivelten kohdalta.', 'The weaker crop cuts the face in half. Do not crop through faces or joints.') },
  { photo: 'snow', q: T2('Kummassa rajauksessa mökki on kolmanneksen kohdalla?', 'In which crop does the cabin sit on a third?'),
    opts: [[0.3, 0.217, 0.422, 0.75], [0.37, 0.09, 0.422, 0.75]], a: 1,
    why: T2('Oikeassa vastauksessa mökki on kolmannesten risteyksessä, ja tie johdattaa sen luo.', 'In the right one the cabin sits where the thirds cross, and the road leads to it.') },
  { photo: 'city', q: T2('Kummassa rajauksessa katu johdattaa katseen syvälle kuvaan?', 'In which crop does the street lead the eye deep into the picture?'),
    opts: [[0.25, 0.2, 0.5, 0.8], [0, 0, 0.5, 0.8]], a: 0,
    why: T2('Kadun linjat kohtaavat keskellä kaukana. Rajaus, joka säilyttää ne, vetää katseen syvyyteen.', 'The street lines meet far away in the middle. A crop that keeps them pulls the eye into depth.') },
];
