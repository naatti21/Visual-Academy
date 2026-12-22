'use strict';
// Visual Academy 0.5.0 — Learning path (Polku): short Duolingo-style lessons, one idea at a time.
// Exercises run on the six trainer photos with the same pixel engine as the Eye trainer (vtApply).
// Progress lives under its own key; lessons, Eye trainer and My photo storage are untouched.

const PATH_KEY = 'visual-academy-path-01';
const PATH_W = 320, PATH_H = 180;
const PATH_XP = 10, PATH_XP_PERFECT = 5, PATH_XP_REPEAT = 5;
const T2 = (fi, en) => ({ fi, en });

// ---------------------------------------------------------------- content
// Kinds: learn (explain + try a slider), pick (choose a picture), hist (choose the histogram of a picture),
// which (which tool made this edit), quiz (text answer), match (slider to match a target),
// crop (choose a crop), level (straighten the horizon). Crops are [x, y, w, h] as fractions of the photo.
const PATH_UNITS = [
  { id: 'light', title: T2('Valo', 'Light'), lessons: [
    { id: 'exposure', icon: '☀', title: T2('Valotus', 'Exposure'), ex: [
      { k: 'learn', photo: 'interior', tool: 'exposure', title: T2('Valotus = koko kuvan kirkkaus', 'Exposure = brightness of the whole picture'),
        text: T2('Valotus kirkastaa tai tummentaa koko kuvaa kerralla. Yksi askel (1 EV) tuplaa tai puolittaa valon. Kokeile liukusäädintä.',
          'Exposure brightens or darkens the whole picture at once. One step (1 EV) doubles or halves the light. Try the slider.') },
      { k: 'pick', photo: 'snow', q: T2('Kumpi kuva on kirkkaampi?', 'Which picture is brighter?'),
        opts: [{ exposure: -0.75 }, { exposure: 0.75 }], a: 1,
        why: T2('B:ssä valotusta on lisätty, joten koko kuva on vaaleampi.', 'B has more exposure, so the whole picture is lighter.') },
      { k: 'quiz', q: T2('Valotusta lisätään +1 EV. Mitä valolle tapahtuu?', 'You add +1 EV of exposure. What happens to the light?'),
        opts: [T2('Se kaksinkertaistuu', 'It doubles'), T2('Se kasvaa 10 %', 'It grows by 10 %'), T2('Vain varjot kirkastuvat', 'Only the shadows get brighter')], a: 0,
        why: T2('1 EV on yksi "aukko": valon määrä tuplaantuu. −1 EV puolittaa sen.', '1 EV is one "stop": the amount of light doubles. −1 EV halves it.') },
      { k: 'pick', photo: 'city', q: T2('Mikä kuva on alivalottunut (liian tumma)?', 'Which picture is underexposed (too dark)?'),
        opts: [{ exposure: 0 }, { exposure: -1.25 }, { exposure: 0.75 }], a: 1,
        why: T2('B on niin tumma, että varjojen yksityiskohdat katoavat.', 'B is so dark that the details in the shadows disappear.') },
      { k: 'match', photo: 'lake', tool: 'exposure', target: 0.75,
        why: T2('Valotus siirtää koko kuvaa kerralla. Vertaa ensin kirkkaimpia kohtia, kuten taivasta.', 'Exposure moves everything at once. Compare the brightest areas, like the sky, first.') },
    ] },
    { id: 'histogram', icon: '📊', title: T2('Histogrammi', 'Histogram'), ex: [
      { k: 'learn', photo: 'lake', tool: 'exposure', hist: true, title: T2('Histogrammi on kuvan sävykartta', 'The histogram is a map of tones'),
        text: T2('Vasen reuna = mustat, oikea reuna = valkoiset. Mitä korkeampi vuori, sitä enemmän pikseleitä sillä sävyllä. Liikuta valotusta ja katso, miten vuori liukuu.',
          'Left edge = blacks, right edge = whites. The higher the mountain, the more pixels have that tone. Move exposure and watch the mountain slide.') },
      { k: 'hist', photo: 'interior', show: { exposure: -1.25 }, opts: [{ exposure: -1.25 }, { exposure: 1 }], a: 0,
        q: T2('Mikä histogrammi kuuluu tähän kuvaan?', 'Which histogram belongs to this picture?'),
        why: T2('Tumma kuva = vuori kasautuu vasemmalle.', 'A dark picture = the mountain piles up on the left.') },
      { k: 'quiz', q: T2('Histogrammin vuori on kasautunut oikeaan reunaan. Mitä se kertoo?', 'The histogram is piled up against the right edge. What does it tell you?'),
        opts: [T2('Kuvassa on paljon hyvin vaaleita sävyjä', 'The picture has a lot of very light tones'), T2('Kuva on tarkka', 'The picture is sharp'), T2('Kuvassa on paljon punaista', 'The picture has a lot of red')], a: 0,
        why: T2('Oikea reuna on valkoinen. Jos vuori nojaa siihen, osa kuvasta voi olla palanut puhki.', 'The right edge is white. If the mountain leans on it, part of the picture may be burnt out.') },
      { k: 'hist', photo: 'city', show: { exposure: 1 }, opts: [{ exposure: -1 }, { exposure: 0 }, { exposure: 1 }], a: 2,
        q: T2('Mikä histogrammi kuuluu tähän kuvaan?', 'Which histogram belongs to this picture?'),
        why: T2('Kuva on kirkastettu, joten vuori on siirtynyt oikealle.', 'The picture was brightened, so the mountain moved right.') },
      { k: 'quiz', q: T2('Lumimaiseman histogrammi on enimmäkseen oikealla. Onko kuva pilalla?', 'A snow scene has its histogram mostly on the right. Is the picture ruined?'),
        opts: [T2('Ei välttämättä: lumi kuuluu olla vaaleaa', 'Not necessarily: snow is meant to be light'), T2('Kyllä, vuoren pitää aina olla keskellä', 'Yes, the mountain must always be in the middle')], a: 0,
        why: T2('"Oikeaa" histogrammia ei ole. Se kertoo, mitä kuvassa on, ei sitä, onko kuva hyvä.', 'There is no "correct" histogram. It shows what is in the picture, not whether the picture is good.') },
    ] },
    { id: 'clipping', icon: '⚠', title: T2('Puhki ja tukossa', 'Clipping'), ex: [
      { k: 'learn', photo: 'snow', tool: 'exposure', hist: true, title: T2('Kun valkoinen loppuu', 'When white runs out'),
        text: T2('Jos valotusta lisää liikaa, vaaleimmat kohdat muuttuvat puhtaaksi valkoiseksi. Niistä ei saa enää yksityiskohtia takaisin. Sama tapahtuu varjoissa mustalle. Vie valotus äärilaitaan ja katso histogrammin reunoja.',
          'Push exposure too far and the lightest areas turn pure white. Their detail cannot be brought back. The same happens to black in the shadows. Move exposure to the extremes and watch the edges of the histogram.') },
      { k: 'pick', photo: 'snow', q: T2('Missä kuvassa valot ovat palaneet puhki?', 'In which picture are the highlights burnt out?'),
        opts: [{ exposure: 0 }, { exposure: 1.5 }, { exposure: -0.5 }], a: 1,
        why: T2('B:ssä lumi ja taivas ovat yhtä tasaista valkoista. Lumen pinnan muodot ovat kadonneet.', 'In B the snow and sky are one flat white. The shapes in the snow are gone.') },
      { k: 'quiz', q: T2('Taivas on palanut puhki JPEG-kuvassa. Palauttaako valotuksen laskeminen pilvet?', 'The sky is burnt out in a JPEG. Does lowering exposure bring the clouds back?'),
        opts: [T2('Ei, palaneessa kohdassa ei ole tietoa jäljellä', 'No, the burnt area has no information left'), T2('Kyllä, aina', 'Yes, always')], a: 0,
        why: T2('Valotus vain harmaannuttaa valkoisen. Siksi kannattaa välttää puhki palamista jo kuvatessa.', 'Exposure just turns the white grey. That is why it pays to avoid clipping when shooting.') },
      { k: 'hist', photo: 'lake', show: { exposure: -1.75 }, opts: [{ exposure: -1.75 }, { exposure: 0 }], a: 0,
        q: T2('Missä histogrammissa varjot ovat tukossa (täysin mustia)?', 'Which histogram shows blocked shadows (pure black)?'),
        why: T2('Tukkeutuneet varjot näkyvät korkeana piikkinä aivan vasemmassa reunassa.', 'Blocked shadows show as a tall spike at the very left edge.') },
      { k: 'match', photo: 'snow', tool: 'exposure', target: -0.5,
        why: T2('Katso lunta: kun sen pinnassa näkyy taas muotoja, olet lähellä.', 'Look at the snow: when you can see shapes in it again, you are close.') },
    ] },
  ] },
  { id: 'contrast', title: T2('Kontrasti', 'Contrast'), lessons: [
    { id: 'contrast1', icon: '🌗', title: T2('Kontrasti', 'Contrast'), ex: [
      { k: 'learn', photo: 'lake', tool: 'contrast', hist: true, title: T2('Kontrasti erottaa tummat ja vaaleat', 'Contrast separates darks and lights'),
        text: T2('Lisää kontrastia: tummat tummuvat ja vaaleat vaalenevat, ja histogrammi levenee. Vähemmän kontrastia: kuva latistuu ja histogrammi kapenee keskelle. Keskiharmaa pysyy paikallaan.',
          'More contrast: darks get darker, lights get lighter, and the histogram widens. Less contrast: the picture flattens and the histogram narrows to the middle. Middle grey stays put.') },
      { k: 'pick', photo: 'city', q: T2('Kummassa kuvassa on enemmän kontrastia?', 'Which picture has more contrast?'),
        opts: [{ contrast: 40 }, { contrast: -40 }], a: 0,
        why: T2('A:ssa varjot ovat syvemmät ja valot kirkkaammat. B näyttää utuiselta.', 'A has deeper shadows and brighter lights. B looks hazy.') },
      { k: 'hist', photo: 'portrait', show: { contrast: -45 }, opts: [{ contrast: 45 }, { contrast: -45 }], a: 1,
        q: T2('Mikä histogrammi kuuluu tähän latteaan kuvaan?', 'Which histogram belongs to this flat picture?'),
        why: T2('Vähäinen kontrasti = kapea vuori keskellä.', 'Low contrast = a narrow mountain in the middle.') },
      { k: 'quiz', q: T2('Mikä sävy pysyy paikallaan, kun kontrastia muutetaan?', 'Which tone stays put when you change contrast?'),
        opts: [T2('Keskiharmaa', 'Middle grey'), T2('Musta', 'Black'), T2('Ihonvärit', 'Skin tones')], a: 0,
        why: T2('Kontrasti kääntää sävyjä keskiharmaan ympäri, kuin vipu.', 'Contrast pivots tones around middle grey, like a seesaw.') },
      { k: 'match', photo: 'city', tool: 'contrast', target: 30,
        why: T2('Katso märkää katua ja varjoja: kontrasti näkyy niissä selvimmin.', 'Look at the wet street and the shadows: contrast shows most there.') },
    ] },
    { id: 'exposure-or-contrast', icon: '?', title: T2('Valotus vai kontrasti?', 'Exposure or contrast?'), ex: [
      { k: 'learn', photo: 'interior', tool: 'contrast', title: T2('Kaksi eri asiaa', 'Two different things'),
        text: T2('Valotus siirtää kaikkia sävyjä samaan suuntaan. Kontrasti vie tummat ja vaaleat eri suuntiin. Kysy siis: muuttuivatko varjot ja valot samaan vai eri suuntaan?',
          'Exposure moves every tone the same way. Contrast pushes darks and lights apart. So ask: did shadows and lights move the same way or opposite ways?') },
      { k: 'which', photo: 'lake', params: { exposure: 1 }, tools: ['exposure', 'contrast'], a: 0,
        why: T2('Kaikki vaaleni, myös varjot: se on valotus.', 'Everything got lighter, shadows too: that is exposure.') },
      { k: 'which', photo: 'portrait', params: { contrast: 45 }, tools: ['exposure', 'contrast'], a: 1,
        why: T2('Varjot tummuivat ja valot vaalenivat: se on kontrasti.', 'Shadows got darker and lights got lighter: that is contrast.') },
      { k: 'which', photo: 'snow', params: { exposure: -1 }, tools: ['exposure', 'contrast'], a: 0,
        why: T2('Koko kuva tummui tasaisesti.', 'The whole picture got darker evenly.') },
      { k: 'which', photo: 'city', params: { contrast: -45 }, tools: ['exposure', 'contrast'], a: 1,
        why: T2('Tummat vaalenivat ja valot himmenivät: kontrastia vähennettiin.', 'Darks got lighter and lights got dimmer: contrast was lowered.') },
    ] },
  ] },
  { id: 'color', title: T2('Väri', 'Colour'), lessons: [
    { id: 'temperature', icon: '🌡', title: T2('Valkotasapaino', 'White balance'), ex: [
      { k: 'learn', photo: 'interior', tool: 'temp', title: T2('Lämmin vai kylmä?', 'Warm or cool?'),
        text: T2('Lampun valo on oranssia ja varjo lumella sinistä. Lämpötila-säädin korjaa tai korostaa tätä: oikealle lämpimämpi (oranssi), vasemmalle kylmempi (sininen).',
          'Lamp light is orange and shade on snow is blue. The temperature slider fixes or exaggerates this: right is warmer (orange), left is cooler (blue).') },
      { k: 'pick', photo: 'snow', q: T2('Mikä kuva on lämpimin?', 'Which picture is the warmest?'),
        opts: [{ temp: -40 }, { temp: 0 }, { temp: 40 }], a: 2,
        why: T2('C:ssä lumi on kellertävää: lämpötilaa on lisätty.', 'In C the snow is yellowish: temperature was raised.') },
      { k: 'quiz', q: T2('Lumi näyttää kuvassa siniseltä, vaikka se oli valkoista. Mihin suuntaan siirrät lämpötilaa?', 'The snow looks blue in your photo, but it was white. Which way do you move temperature?'),
        opts: [T2('Lämpimämmäksi', 'Warmer'), T2('Kylmemmäksi', 'Cooler')], a: 0,
        why: T2('Sinisen vastapaino on oranssi. Lämpimämpi neutraloi sinisävyn.', 'The opposite of blue is orange. Warmer neutralises the blue cast.') },
      { k: 'match', photo: 'snow', tool: 'temp', target: -30,
        why: T2('Katso valkoista lunta: sen sävy paljastaa värilämpötilan parhaiten.', 'Look at the white snow: its tint shows the colour temperature best.') },
      { k: 'which', photo: 'food', params: { temp: 40 }, tools: ['temp', 'saturation'], a: 0,
        why: T2('Myös valkoinen lautanen muuttui kellertäväksi. Se on lämpötila, ei kylläisyys.', 'Even the white plate turned yellowish. That is temperature, not saturation.') },
    ] },
    { id: 'saturation', icon: '💧', title: T2('Kylläisyys', 'Saturation'), ex: [
      { k: 'learn', photo: 'food', tool: 'saturation', title: T2('Värien voimakkuus', 'How strong the colours are'),
        text: T2('Kylläisyys voimistaa tai hillitsee kaikkia värejä. Nollasta kokonaan vasemmalle saat lähes mustavalkoisen kuvan. Valkoinen ja harmaa eivät muutu.',
          'Saturation strengthens or mutes every colour. All the way left you get an almost black-and-white picture. White and grey do not change.') },
      { k: 'pick', photo: 'portrait', q: T2('Missä kuvassa värit ovat ylikylläiset?', 'In which picture are the colours oversaturated?'),
        opts: [{ saturation: 0 }, { saturation: 75 }], a: 1,
        why: T2('B:ssä iho on oranssi ja kasvit neonvihreitä. Iho paljastaa ylikylläisyyden ensimmäisenä.', 'In B the skin is orange and the plants neon green. Skin gives oversaturation away first.') },
      { k: 'quiz', q: T2('Mikä ei muutu, kun kylläisyyttä lisätään?', 'What does not change when you add saturation?'),
        opts: [T2('Valkoinen lautanen', 'A white plate'), T2('Punainen tomaatti', 'A red tomato'), T2('Vihreä salaatti', 'Green lettuce')], a: 0,
        why: T2('Valkoisessa ja harmaassa ei ole väriä, jota voimistaa.', 'White and grey have no colour to strengthen.') },
      { k: 'match', photo: 'food', tool: 'saturation', target: 40,
        why: T2('Vertaa tomaattien punaista: se kertoo kylläisyyden selvimmin.', 'Compare the red of the tomatoes: it shows saturation most clearly.') },
      { k: 'which', photo: 'lake', params: { saturation: -60 }, tools: ['temp', 'saturation'], a: 1,
        why: T2('Värit haalistuivat, mutta mikään ei muuttunut sinisemmäksi tai oranssimmaksi.', 'The colours faded, but nothing turned bluer or more orange.') },
    ] },
    { id: 'all-tools', icon: '★', title: T2('Kaikki työkalut', 'All the tools'), ex: [
      { k: 'which', photo: 'interior', params: { temp: -45 }, tools: ['exposure', 'contrast', 'temp', 'saturation'], a: 2,
        why: T2('Kuva muuttui siniseksi: lämpötila.', 'The picture turned blue: temperature.') },
      { k: 'which', photo: 'food', params: { exposure: -1 }, tools: ['exposure', 'contrast', 'temp', 'saturation'], a: 0,
        why: T2('Kaikki tummui, mutta värit säilyivät: valotus.', 'Everything got darker but the colours stayed: exposure.') },
      { k: 'which', photo: 'city', params: { saturation: 70 }, tools: ['exposure', 'contrast', 'temp', 'saturation'], a: 3,
        why: T2('Valot ja taivas muuttuivat räikeiksi, mutta kirkkaus pysyi: kylläisyys.', 'The lights and sky turned garish but the brightness stayed: saturation.') },
      { k: 'which', photo: 'snow', params: { contrast: 45 }, tools: ['exposure', 'contrast', 'temp', 'saturation'], a: 1,
        why: T2('Puiden rungot tummuivat ja lumi vaaleni: kontrasti.', 'The tree trunks got darker and the snow lighter: contrast.') },
      { k: 'quiz', q: T2('Muotokuvan iho näyttää oranssilta ja lamppujen valo on kellertävää. Mikä työkalu ensin?', 'Skin looks orange in a portrait and the lamp light is yellowish. Which tool first?'),
        opts: [T2('Lämpötila', 'Temperature'), T2('Kontrasti', 'Contrast'), T2('Valotus', 'Exposure')], a: 0,
        why: T2('Värisävy korjataan ensin lämpötilalla. Kylläisyyteen kosketaan vasta sen jälkeen.', 'Fix the colour cast with temperature first. Only then touch saturation.') },
    ] },
  ] },
  { id: 'framing', title: T2('Rajaus', 'Framing'), lessons: [
    { id: 'crop', icon: '✂', title: T2('Rajaus', 'Cropping'), ex: [
      { k: 'learn', photo: 'lake', grid: true, title: T2('Kolmanneksen sääntö', 'The rule of thirds'),
        text: T2('Jaa kuva mielessäsi kolmeen osaan pysty- ja vaakasuunnassa. Horisontti tai pääkohde jonkin viivan kohdalla tuntuu usein elävämmältä kuin tarkalleen keskellä. Sääntö on lähtökohta, ei laki.',
          'Divide the picture into thirds across and down in your mind. A horizon or subject on one of the lines often feels livelier than dead centre. It is a starting point, not a law.') },
      { k: 'crop', photo: 'lake', q: T2('Kummassa rajauksessa horisontti on kolmanneksen kohdalla?', 'In which crop is the horizon on a third?'),
        opts: [[0, 0.12, 1, 0.72], [0, 0, 1, 0.72]], a: 1,
        why: T2('B:ssä horisontti on alemman kolmanneksen viivalla ja taivas saa tilaa. A halkaisee kuvan keskeltä.', 'In B the horizon sits on the lower third and the sky gets room. A cuts the picture in half.') },
      { k: 'crop', photo: 'portrait', q: T2('Kumpi rajaus sopii muotokuvaan paremmin?', 'Which crop works better for a portrait?'),
        opts: [[0.3, 0.02, 0.4, 0.889], [0.375, 0, 0.25, 0.556]], a: 0,
        why: T2('B katkaisee kasvot keskeltä. Älä rajaa kasvojen tai nivelten kohdalta.', 'B cuts the face in half. Do not crop through faces or joints.') },
      { k: 'crop', photo: 'snow', q: T2('Kummassa rajauksessa mökki on kolmanneksen kohdalla?', 'In which crop does the cabin sit on a third?'),
        opts: [[0.3, 0.217, 0.422, 0.75], [0.37, 0.09, 0.422, 0.75]], a: 1,
        why: T2('B:ssä mökki on vasemman ja alemman kolmanneksen risteyksessä, ja tie johdattaa sen luo.', 'In B the cabin sits where the left and lower thirds cross, and the road leads to it.') },
      { k: 'quiz', q: T2('Mitä rajaamalla voi tehdä?', 'What can cropping do?'),
        opts: [T2('Poistaa häiritsevät asiat reunoilta ja ohjata katsetta', 'Remove distractions at the edges and guide the eye'), T2('Lisätä kuvaan tarkkuutta', 'Add sharpness to the picture')], a: 0,
        why: T2('Rajaus päättää, mitä katsoja näkee. Se ei lisää pikseleitä, vaan vähentää niitä.', 'Cropping decides what the viewer sees. It never adds pixels, it removes them.') },
    ] },
    { id: 'level', icon: '⟂', title: T2('Suora horisontti', 'A level horizon'), ex: [
      { k: 'learn', photo: 'lake', tool: 'angle', title: T2('Vino horisontti pistää silmään', 'A tilted horizon catches the eye'),
        text: T2('Jo parin asteen kallistus näyttää vahingolta. Suorista vertaamalla horisonttia tai pystysuoria seiniä apuviivoihin. Kokeile kiertää kuvaa.',
          'Even a tilt of a couple of degrees looks like a mistake. Straighten by comparing the horizon, or vertical walls, with the guide lines. Try rotating the picture.') },
      { k: 'level', photo: 'lake', angle: 4,
        why: T2('Järven horisontin pitää olla vaakasuora, koska vesi on aina vaakatasossa.', 'A lake horizon must be level because water always is.') },
      { k: 'level', photo: 'city', angle: -3,
        why: T2('Kaupungissa suorista talojen pystysuorat seinät, kun horisonttia ei näy.', 'In a city, straighten the vertical walls when there is no horizon to see.') },
      { k: 'quiz', q: T2('Mitä kuvalle tapahtuu, kun sitä suoristetaan kiertämällä?', 'What happens to a picture when you straighten it by rotating?'),
        opts: [T2('Reunoilta rajautuu vähän pois', 'A little is cropped off the edges'), T2('Siihen tulee lisää taivasta', 'More sky appears'), T2('Ei mitään', 'Nothing')], a: 0,
        why: T2('Kierretyn kuvan kulmat jäisivät tyhjiksi, joten kuvaa suurennetaan hieman ja reunat rajautuvat pois.', 'The corners of a rotated picture would be empty, so it is enlarged slightly and the edges are cropped.') },
      { k: 'level', photo: 'snow', angle: 2.5,
        why: T2('Metsässä puiden rungot ja mökin seinät ovat hyviä pystysuoria apuviivoja.', 'In a forest, tree trunks and cabin walls make good vertical guides.') },
    ] },
  ] },
];
// Extra practice beside the path; always open and never blocking.
const PATH_EXTRAS = {
  light: [{ mode: 'lessons', icon: '🔬', title: T2('Valolaboratorio: sävykäyrä', 'Light lab: tone curve') }, { mode: 'trainer', icon: '🎯', title: T2('Silmätreeni', 'Eye trainer') }],
  color: [{ mode: 'studio', icon: '📷', title: T2('Kokeile omaan kuvaan', 'Try it on your own photo') }],
  framing: [{ href: './lessons/00a.html', icon: '🖼', title: T2('Sommittelu: sama kuva, eri tarkoitus', 'Composition: same image, different purpose') }],
};
const PATH_LESSONS = PATH_UNITS.flatMap(u => u.lessons);

const PATH_TEXT = {
  en: {
    kicker: 'LEARNING PATH', title: 'Learn photo editing step by step', lead: 'Short lessons, one idea at a time. A few minutes a day is enough.',
    streak: n => `${n} day${n === 1 ? '' : 's'}`, streakTitle: 'Daily streak', xp: 'XP', unit: n => `UNIT ${n}`,
    start: 'Start', repeat: 'Repeat', locked: 'Finish the previous lesson first', done: 'Done', extra: 'Extra practice',
    todayDone: 'Today’s lesson is done. Keep the streak going tomorrow!', todayTodo: 'Do one lesson today to keep your streak.',
    check: 'Check', next: 'Continue', close: 'Close lesson', correct: 'Correct!', wrong: 'Not quite', learnNext: 'Got it',
    again: 'This one comes back at the end of the lesson.', target: 'TARGET', yours: 'YOU', before: 'BEFORE', after: 'AFTER',
    matchQ: tool => `Make the right picture match the target with ${tool}.`, levelQ: 'Straighten the picture.',
    whichQ: 'Which tool made this edit?', matchScore: s => `Match ${s}/100`, angle: v => `${v > 0 ? '+' : ''}${v.toFixed(1)}°`, rotate: 'Rotate',
    doneTitle: 'Lesson complete!', doneXp: n => `+${n} XP`, doneAcc: n => `Accuracy ${n} %`, doneStreak: n => `🔥 Streak: ${n}`, doneBack: 'Continue',
    allDone: 'You have finished the whole path! Keep practising in the Eye trainer and on your own photos.',
  },
  fi: {
    kicker: 'OPPIMISPOLKU', title: 'Opi kuvankäsittely askel kerrallaan', lead: 'Lyhyitä oppitunteja, yksi asia kerrallaan. Muutama minuutti päivässä riittää.',
    streak: n => `${n} pv`, streakTitle: 'Päiväputki', xp: 'XP', unit: n => `YKSIKKÖ ${n}`,
    start: 'Aloita', repeat: 'Kertaa', locked: 'Tee ensin edellinen oppitunti', done: 'Valmis', extra: 'Lisäharjoitus',
    todayDone: 'Päivän oppitunti on tehty. Jatka putkea huomenna!', todayTodo: 'Tee tänään yksi oppitunti, niin putki jatkuu.',
    check: 'Tarkista', next: 'Jatka', close: 'Sulje oppitunti', correct: 'Oikein!', wrong: 'Ei aivan', learnNext: 'Selvä',
    again: 'Tämä tehtävä tulee uudelleen oppitunnin lopussa.', target: 'TAVOITE', yours: 'SINÄ', before: 'ENNEN', after: 'JÄLKEEN',
    matchQ: tool => `Säädä oikea kuva tavoitteen näköiseksi työkalulla ${tool}.`, levelQ: 'Suorista kuva.',
    whichQ: 'Millä työkalulla tämä muutos on tehty?', matchScore: s => `Osuma ${s}/100`, angle: v => `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')}°`, rotate: 'Kierto',
    doneTitle: 'Oppitunti valmis!', doneXp: n => `+${n} XP`, doneAcc: n => `Tarkkuus ${n} %`, doneStreak: n => `🔥 Putki: ${n}`, doneBack: 'Jatka',
    allDone: 'Olet käynyt koko polun! Jatka harjoittelua Silmätreenissä ja omilla kuvillasi.',
  },
};

// ---------------------------------------------------------------- pure logic (unit tested)
function pathToday(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function pathDayGap(from, to) {
  const ms = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((ms(to) - ms(from)) / 86400000);
}
// The streak counts days in a row with at least one finished lesson.
function pathStreakAfter(streak, today) {
  if (!streak.last) return { count: 1, last: today };
  const gap = pathDayGap(streak.last, today);
  if (gap <= 0) return { count: Math.max(1, streak.count), last: streak.last };
  return { count: gap === 1 ? streak.count + 1 : 1, last: today };
}
function pathStreakShown(streak, today) {
  return streak.last && pathDayGap(streak.last, today) <= 1 ? streak.count : 0;
}
function pathValidState(raw) {
  const state = { v: 1, done: {}, xp: 0, streak: { count: 0, last: '' } };
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return state;
  for (const lesson of PATH_LESSONS) if (raw.done && raw.done[lesson.id] === true) state.done[lesson.id] = true;
  state.xp = Math.max(0, Math.round(Number(raw.xp) || 0));
  const s = raw.streak || {};
  if (typeof s.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.last)) state.streak = { count: Math.max(0, Math.round(Number(s.count) || 0)), last: s.last };
  return state;
}
function pathNextLesson(state) {
  const next = PATH_LESSONS.find(l => !state.done[l.id]);
  return next ? next.id : null;
}
function pathLessonStatus(state, id) {
  if (state.done[id]) return 'done';
  return pathNextLesson(state) === id ? 'current' : 'locked';
}
function pathLessonXp(mistakes, repeat) {
  return repeat ? PATH_XP_REPEAT : PATH_XP + (mistakes === 0 ? PATH_XP_PERFECT : 0);
}
// A cover scale for a w×h picture rotated by deg so that no empty corners show.
function pathCoverScale(w, h, deg) {
  const a = Math.abs(deg) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return Math.max((w * c + h * s) / w, (w * s + h * c) / h);
}
const PATH_LEVEL_TOL = 0.75, PATH_MATCH_PASS = 60;
function pathCheck(ex, answer) {
  if (ex.k === 'learn') return true;
  if (ex.k === 'level') return Math.abs(ex.angle + answer) <= PATH_LEVEL_TOL;
  if (ex.k === 'match') return answer >= PATH_MATCH_PASS;  // answer = vtScore of the edit
  return answer === ex.a;
}
// Lesson queue: a wrong answer sends the exercise to the back of the queue once more.
function pathAdvance(queue, correct) {
  const [head, ...rest] = queue;
  return correct ? rest : [...rest, head];
}

// ---------------------------------------------------------------- UI
if (typeof document !== 'undefined' && document.getElementById('path')) (() => {
  const $p = id => document.getElementById(id);
  const L = () => (typeof lang !== 'undefined' && lang === 'fi') ? 'fi' : 'en';
  const P = () => PATH_TEXT[L()], tx = o => typeof o === 'string' ? o : o[L()];
  const toolName = t => VT_TEXT[L()].tools[t] ? VT_TEXT[L()].tools[t].name : t;
  let state;
  try { state = pathValidState(JSON.parse(localStorage.getItem(PATH_KEY) || 'null')); } catch (e) { state = pathValidState(null); }
  const firstVisit = localStorage.getItem(PATH_KEY) === null;
  const save = () => { try { localStorage.setItem(PATH_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } };

  // Photos: one 320×180 pixel copy per photo, plus the image itself for crops and rotation.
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
  function canvas(cls) {
    const c = document.createElement('canvas'); c.width = PATH_W; c.height = PATH_H; c.className = cls || 'pl-img';
    return c;
  }
  function paint(c, px, params) { c.getContext('2d').putImageData(new ImageData(vtApply(px, params || {}), PATH_W, PATH_H), 0, 0); }
  function lumaBins(px) {
    const bins = new Uint32Array(64);
    for (let i = 0; i < px.length; i += 4) bins[Math.min(63, (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) >> 2)]++;
    return bins;
  }
  function histCanvas(px) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72; c.className = 'pl-hist';
    const x = c.getContext('2d'), bins = lumaBins(px);
    let max = 1; for (const b of bins) max = Math.max(max, b);
    x.fillStyle = '#0a1320'; x.fillRect(0, 0, 256, 72);
    x.fillStyle = '#67d9ca';
    bins.forEach((b, i) => { const h = Math.max(b ? 1 : 0, b / max * 66); x.fillRect(i * 4, 72 - h, 3.4, h); });
    return c;
  }
  function drawCrop(c, img, r) {
    const [fx, fy, fw, fh] = r, sw = fw * img.naturalWidth, sh = fh * img.naturalHeight;
    c.width = Math.round(PATH_H * sw / sh); c.height = PATH_H;
    c.getContext('2d').drawImage(img, fx * img.naturalWidth, fy * img.naturalHeight, sw, sh, 0, 0, c.width, c.height);
  }
  function drawRotated(c, img, deg, grid) {
    const x = c.getContext('2d'), w = c.width, h = c.height, k = pathCoverScale(w, h, deg);
    x.save(); x.fillStyle = '#080e16'; x.fillRect(0, 0, w, h);
    x.translate(w / 2, h / 2); x.rotate(deg * Math.PI / 180); x.scale(k, k);
    x.drawImage(img, -w / 2, -h / 2, w, h); x.restore();
    if (grid) drawGrid(c);
  }
  function drawGrid(c) {
    const x = c.getContext('2d'), w = c.width, h = c.height;
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1;
    x.beginPath();
    for (const f of [1 / 3, 2 / 3]) { x.moveTo(w * f, 0); x.lineTo(w * f, h); x.moveTo(0, h * f); x.lineTo(w, h * f); }
    x.stroke();
  }

  // ------------------------------------------------ path home
  function renderHome() {
    const T = P(), today = pathToday(new Date());
    $p('plStreak').textContent = '🔥 ' + T.streak(pathStreakShown(state.streak, today));
    $p('plStreak').title = T.streakTitle;
    $p('plXp').textContent = '⚡ ' + state.xp + ' ' + T.xp;
    $p('plToday').textContent = state.streak.last === today ? T.todayDone : T.todayTodo;
    const box = $p('plUnits'); box.replaceChildren();
    let n = 0;
    PATH_UNITS.forEach((unit, ui) => {
      const sec = document.createElement('section'); sec.className = 'pl-unit';
      const head = document.createElement('div'); head.className = 'pl-unit-head';
      head.innerHTML = '<span class="kicker"></span><h3></h3>';
      head.querySelector('.kicker').textContent = T.unit(ui + 1);
      head.querySelector('h3').textContent = tx(unit.title);
      sec.appendChild(head);
      const nodes = document.createElement('div'); nodes.className = 'pl-nodes';
      for (const lesson of unit.lessons) {
        const status = pathLessonStatus(state, lesson.id);
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'pl-node ' + status + ' pos' + (n++ % 4);
        b.dataset.pathLesson = lesson.id;
        b.disabled = status === 'locked';
        b.innerHTML = '<span class="pl-node-icon" aria-hidden="true"></span><span class="pl-node-label"></span>';
        b.querySelector('.pl-node-icon').textContent = status === 'done' ? '✓' : lesson.icon;
        b.querySelector('.pl-node-label').textContent = tx(lesson.title) + (status === 'current' ? ' · ' + T.start : '');
        b.setAttribute('aria-label', `${tx(lesson.title)}: ${status === 'done' ? T.done + ', ' + T.repeat : status === 'current' ? T.start : T.locked}`);
        if (status === 'locked') b.title = T.locked;
        nodes.appendChild(b);
      }
      sec.appendChild(nodes);
      for (const extra of PATH_EXTRAS[unit.id] || []) {
        const el = document.createElement(extra.href ? 'a' : 'button');
        el.className = 'pl-extra';
        if (extra.href) el.href = extra.href + '?lang=' + L(); else { el.type = 'button'; el.dataset.open = extra.mode; }
        el.innerHTML = '<span aria-hidden="true"></span><span></span><small></small>';
        el.children[0].textContent = extra.icon; el.children[1].textContent = tx(extra.title); el.children[2].textContent = T.extra;
        sec.appendChild(el);
      }
      box.appendChild(sec);
    });
    $p('plAllDone').hidden = pathNextLesson(state) !== null;
    $p('plAllDone').textContent = T.allDone;
  }

  // ------------------------------------------------ a lesson
  let run = null; // { lesson, queue, total, passed, mistakes, repeat, answer, checked, missed:Set }
  function startLesson(id) {
    const lesson = PATH_LESSONS.find(l => l.id === id);
    if (!lesson || pathLessonStatus(state, id) === 'locked') return;
    run = { lesson, queue: lesson.ex.map((_, i) => i), total: lesson.ex.length, passed: 0, mistakes: 0, repeat: !!state.done[id], answer: null, checked: false, missed: new Set() };
    for (const ex of lesson.ex) photo(ex.photo).catch(() => {});
    show('lesson');
    renderExercise();
  }
  function show(view) {
    $p('plHome').hidden = view !== 'home';
    $p('plLesson').hidden = view !== 'lesson';
    $p('plDone').hidden = view !== 'done';
    window.scrollTo(0, 0);
    if (view === 'home') {
      renderHome();
      // Bring the next lesson into view when it is below the fold, like returning to a long path.
      const cur = $p('plUnits').querySelector('.pl-node.current');
      if (cur && cur.getBoundingClientRect().bottom > innerHeight && !$p('path').hidden) cur.scrollIntoView({ block: 'center' });
    }
  }
  function setAnswer(v) {
    run.answer = v;
    $p('plCheck').disabled = v === null;
  }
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

  async function renderExercise() {
    const ex = run.lesson.ex[run.queue[0]], T = P(), body = $p('plBody');
    run.answer = null; run.checked = false;
    $p('plBar').style.width = `${Math.round(run.passed / run.total * 100)}%`;
    $p('plBar').parentElement.setAttribute('aria-valuenow', String(Math.round(run.passed / run.total * 100)));
    $p('plFeedback').hidden = true; $p('plFeedback').className = 'pl-feedback';
    $p('plCheck').textContent = ex.k === 'learn' ? T.learnNext : T.check;
    $p('plCheck').disabled = ex.k !== 'learn';
    body.replaceChildren();
    body.dataset.kind = ex.k;
    body.dataset.ex = run.lesson.id + ':' + run.queue[0];
    const token = run;
    let pic = null;
    try { pic = ex.photo ? await photo(ex.photo) : null; } catch (e) { pic = null; }
    if (run !== token || run.lesson.ex[run.queue[0]] !== ex || body.dataset.kind !== ex.k || body.childElementCount) return;
    if (ex.photo && !pic) { body.appendChild(question('…')); return; }
    const grid = document.createElement('div'); grid.className = 'pl-grid';
    const letters = 'ABCD';
    if (ex.k === 'learn') {
      const h = document.createElement('h3'); h.className = 'pl-q'; h.textContent = tx(ex.title);
      const p = document.createElement('p'); p.className = 'pl-text'; p.textContent = tx(ex.text);
      body.append(h, p);
      if (ex.grid) { const c = canvas(); paint(c, pic.px); drawGrid(c); body.appendChild(c); return; }
      const c = canvas(); body.appendChild(c);
      let hist = null;
      const tool = ex.tool, def = tool === 'angle' ? { min: -10, max: 10, step: 0.5 } : VT_TOOLS[tool];
      const out = document.createElement('output'), input = document.createElement('input');
      input.type = 'range'; input.min = def.min; input.max = def.max; input.step = def.step; input.value = 0; input.id = 'plDemo';
      const label = document.createElement('label'); label.className = 'pl-slider-head'; label.htmlFor = 'plDemo';
      label.append(tool === 'angle' ? T.rotate : toolName(tool), out);
      const draw = () => {
        const v = Number(input.value);
        if (tool === 'angle') { drawRotated(c, pic.img, v, true); out.textContent = T.angle(v); return; }
        const px = vtApply(pic.px, { [tool]: v });
        c.getContext('2d').putImageData(new ImageData(px, PATH_W, PATH_H), 0, 0);
        out.textContent = VT_TEXT[L()].tools[tool].fmt(v);
        if (ex.hist) { const nh = histCanvas(px); if (hist) hist.replaceWith(nh); else body.insertBefore(nh, label); hist = nh; }
      };
      input.addEventListener('input', draw);
      body.append(label, input);
      draw();
      return;
    }
    if (ex.k === 'quiz') {
      body.appendChild(question(tx(ex.q)));
      const list = document.createElement('div'); list.className = 'pl-list';
      ex.opts.forEach((o, i) => { const s = document.createElement('span'); s.textContent = tx(o); list.appendChild(optionButton(letters[i], s, i)); });
      body.appendChild(list);
      return;
    }
    if (ex.k === 'pick') {
      body.appendChild(question(tx(ex.q)));
      ex.opts.forEach((params, i) => { const c = canvas(); paint(c, pic.px, params); grid.appendChild(optionButton(letters[i], c, i)); });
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
      const c = canvas(); paint(c, pic.px, ex.show); body.appendChild(c);
      grid.classList.add('pl-hists');
      ex.opts.forEach((params, i) => grid.appendChild(optionButton(letters[i], histCanvas(vtApply(pic.px, params)), i)));
      body.appendChild(grid);
      return;
    }
    if (ex.k === 'which') {
      body.appendChild(question(T.whichQ));
      const pair = document.createElement('div'); pair.className = 'pl-pair';
      for (const [tag, params] of [[T.before, {}], [T.after, ex.params]]) {
        const f = document.createElement('figure'); const c = canvas(); paint(c, pic.px, params);
        const cap = document.createElement('figcaption'); cap.textContent = tag; f.append(c, cap); pair.appendChild(f);
      }
      body.appendChild(pair);
      const list = document.createElement('div'); list.className = 'pl-list pl-tools';
      ex.tools.forEach((t, i) => { const s = document.createElement('span'); s.textContent = toolName(t); list.appendChild(optionButton(null, s, i)); });
      body.appendChild(list);
      return;
    }
    if (ex.k === 'match') {
      body.appendChild(question(T.matchQ(toolName(ex.tool))));
      const pair = document.createElement('div'); pair.className = 'pl-pair';
      const target = vtApply(pic.px, { [ex.tool]: ex.target });
      const yours = canvas();
      for (const [tag, c] of [[T.target, canvas()], [T.yours, yours]]) {
        const f = document.createElement('figure'); const cap = document.createElement('figcaption'); cap.textContent = tag;
        f.append(c, cap); pair.appendChild(f);
        if (c !== yours) c.getContext('2d').putImageData(new ImageData(target, PATH_W, PATH_H), 0, 0);
      }
      body.appendChild(pair);
      const def = VT_TOOLS[ex.tool], out = document.createElement('output'), input = document.createElement('input');
      input.type = 'range'; input.min = def.min; input.max = def.max; input.step = def.step; input.value = 0; input.id = 'plMatch';
      const label = document.createElement('label'); label.className = 'pl-slider-head'; label.htmlFor = 'plMatch';
      label.append(toolName(ex.tool), out);
      const draw = () => {
        const v = Number(input.value), px = vtApply(pic.px, { [ex.tool]: v });
        yours.getContext('2d').putImageData(new ImageData(px, PATH_W, PATH_H), 0, 0);
        out.textContent = VT_TEXT[L()].tools[ex.tool].fmt(v);
        run.value = v;
        return vtScore(vtDifference(px, target));
      };
      input.addEventListener('input', () => { if (!run.checked) setAnswer(draw()); });
      body.append(label, input);
      draw();
      return;
    }
    if (ex.k === 'level') {
      body.appendChild(question(T.levelQ));
      const c = canvas('pl-img pl-level'); body.appendChild(c);
      const out = document.createElement('output'), input = document.createElement('input');
      input.type = 'range'; input.min = -10; input.max = 10; input.step = 0.5; input.value = 0; input.id = 'plLevel';
      const label = document.createElement('label'); label.className = 'pl-slider-head'; label.htmlFor = 'plLevel';
      label.append(T.rotate, out);
      const draw = () => { const v = Number(input.value); drawRotated(c, pic.img, ex.angle + v, true); out.textContent = T.angle(v); return v; };
      input.addEventListener('input', () => { if (!run.checked) setAnswer(draw()); });
      body.append(label, input);
      draw();
    }
  }

  function check() {
    const ex = run.lesson.ex[run.queue[0]], T = P();
    if (run.checked) { next(); return; }
    if (ex.k === 'learn') { run.passed++; run.queue = pathAdvance(run.queue, true); renderNextOrFinish(); return; }
    if (run.answer === null) return;
    const ok = pathCheck(ex, run.answer);
    run.checked = true;
    run.lastOk = ok;
    if (!ok) { run.mistakes++; run.missed.add(run.queue[0]); }
    $p('plBody').querySelectorAll('.pl-opt').forEach(o => {
      o.disabled = true;
      if (Number(o.dataset.opt) === ex.a) o.classList.add('right');
      else if (o.classList.contains('selected')) o.classList.add('wrong');
    });
    $p('plBody').querySelectorAll('input[type=range]').forEach(i => { i.disabled = true; });
    const fb = $p('plFeedback');
    fb.hidden = false; fb.className = 'pl-feedback ' + (ok ? 'good' : 'bad');
    $p('plFeedbackHead').textContent = ok ? T.correct : T.wrong;
    let extra = '';
    if (ex.k === 'match') extra = `${T.matchScore(run.answer)} · ${VT_TEXT[L()].goal}: ${VT_TEXT[L()].tools[ex.tool].fmt(ex.target)}. `;
    if (ex.k === 'level' && !ok) extra = `${VT_TEXT[L()].goal}: ${T.angle(-ex.angle)}. `;
    $p('plFeedbackText').textContent = extra + tx(ex.why) + (ok ? '' : ' ' + T.again);
    $p('plCheck').textContent = T.next;
    $p('plCheck').disabled = false;
    $p('plCheck').focus();
  }
  function next() {
    if (run.lastOk) run.passed++;
    run.queue = pathAdvance(run.queue, run.lastOk);
    renderNextOrFinish();
  }
  function renderNextOrFinish() {
    if (run.queue.length) { renderExercise(); return; }
    const T = P(), gained = pathLessonXp(run.mistakes, run.repeat), today = pathToday(new Date());
    state.done[run.lesson.id] = true;
    state.xp += gained;
    state.streak = pathStreakAfter(state.streak, today);
    save();
    const graded = run.lesson.ex.filter(e => e.k !== 'learn').length;
    const acc = graded ? Math.round((graded - run.missed.size) / graded * 100) : 100;
    $p('plDoneTitle').textContent = T.doneTitle;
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
      // Re-draw the current exercise in the new language; an answer already checked is kept as checked.
      if (run.checked) { const ok = run.lastOk; $p('plFeedbackHead').textContent = ok ? T.correct : T.wrong; $p('plCheck').textContent = T.next; }
      else { $p('plBody').replaceChildren(); renderExercise(); }
    }
  }

  $p('plUnits').addEventListener('click', e => { const b = e.target.closest('[data-path-lesson]'); if (b && !b.disabled) startLesson(b.dataset.pathLesson); });
  $p('plUnits').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b && window.vaSetMode) window.vaSetMode(b.dataset.open); });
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
