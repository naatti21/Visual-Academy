# Kuvapaketti 2 — #25 (12 opetuskuvaa)

Valmiit, paikalliset rasterit: `assets/trainer/<nimi>.webp`, kaikki 960×540 (16:9), yksittäinen tiedosto **< 250 000 tavua**. Ei muutoksia sovelluskoodiin, generaattoreihin, Pages-kopiolistaan, service workeriin eikä versioon. Claude kytkee kuvat myöhemmin #24:n jälkeen. Kun kuvia käytetään, lisää ne Pages-kopiolistaan, deploy-gate-testiin sekä SW:n offline-listaan ja varmista, että attribuutiot ovat myös julkisen sovelluksen käyttäjän saatavilla.

## Koordinaatit ja värit generaattorille

`cx, cy` = ellipsin keskipiste (0–1) kuvan vasemmasta yläkulmasta; `rx, ry` = suhteelliset puoliakselit, 0–1. Arvio silmämääräisesti lopullisesta rajauksesta, ei segmentointimaski. `PATH_SUBJECT` käyttää samaa järjestystä. Värit on nimetty lopullisen kuvan perusteella; suositeltu `PATH_PHOTO_COLOURS` sisältää vain selvästi käytettävät hue-valinnat. `—` tarkoittaa, ettei suositella värin eristyksen satunnaisvalintaan.

| Kuva | Aihe | cx, cy, rx, ry | Näkyvät värit (ID) | Suositus PATH_PHOTO_COLOURS |
| --- | --- | --- | --- | --- |
| `umbrella` | Punainen sateenvarjo märällä, neutraalilla kaupunkipinnalla. | `[0.52, 0.62, 0.18, 0.25]` | red | red |
| `taxi` | Keltainen auto sivusta kaupunkikadulla. | `[0.49, 0.62, 0.40, 0.25]` | yellow | yellow |
| `tulips` | Punaiset, keltaiset ja violetit tulppaanit. | `[0.50, 0.50, 0.44, 0.40]` | red, yellow, purple, green | red, yellow, purple, green |
| `market` | Värikäs hedelmätori. | `[0.53, 0.50, 0.18, 0.37]` | red, orange, yellow, green, blue, purple | red, orange, yellow, green, blue |
| `waterfall` | Metsäinen ja kivinen vesiputous, terävää vesiroiskeen tekstuuria. | `[0.51, 0.42, 0.20, 0.30]` | yellow, green, blue, orange | green, yellow |
| `cyclist` | Sivulta kuvattu pyöräilijä; kasvot alaspäin eivät tunnistettavissa. | `[0.49, 0.57, 0.18, 0.37]` | blue (pieni yksityiskohta) | — |
| `flower` | Yksi keskellä oleva punahattu; vaaleanvioletit terälehdet, vihreä tausta. | `[0.51, 0.49, 0.25, 0.46]` | purple, green | green |
| `cafe` | Selin näkyvä henkilö kahvilan ikkunassa, lämmin valo taustalla. | `[0.37, 0.80, 0.17, 0.19]` | blue, orange, green | blue, orange |
| `kitchen` | Keittiön liesitaso ja lämpimästi valaistu kaakeliseinä. | `[0.50, 0.50, 0.40, 0.37]` | orange, green, blue | orange |
| `beach` | Osittain pilvinen sinivihreä meri ja vaalea hiekka. | `[0.69, 0.45, 0.28, 0.13]` | blue, green | blue |
| `backlit` | Vastavalossa koivu ja kirkas taivas; varjossa säilyy yksityiskohtia. | `[0.65, 0.50, 0.23, 0.43]` | green, yellow, blue | — |
| `harbour` | Satama, selvästi vaakasuora meren reuna ja aallonmurtaja. | `[0.63, 0.43, 0.10, 0.07]` | red, orange, yellow, green, blue | blue, orange |

Värien tarkennukset:
- **umbrella**: Säilytä punainen; harmaa/vaalea pinta antaa luonnollisen kontrastin.
- **taxi**: Älä käytä oranssia harhautusvärinä samalla kuvalla, koska kaistat menevät osin päällekkäin.
- **tulips**: HSL ja yhden värin säätö; punainen, keltainen ja violetti pääkohteita.
- **market**: Tummat violetit hedelmät näkyvät, mutta violetin kiinteä hue-kaista on niukka: älä arvo siihen.
- **waterfall**: Suljinaika; käytä liike-efektin pohjana. Vesi sinivihreää, sinisen kiinteä hue-kaista pieni.
- **cyclist**: Suljinaika/liike, ei väri-isolointikuvaksi.
- **flower**: Aukko; vaaleanpunainen/violetti kukka on näkyvä, mutta sävy ei osu voimakkaasti 285°-kaistaan.
- **cafe**: Aukko ja valkotasapaino, selvästi tunnistettava sininen takki; alkuperäinen sisätila on hämärä, varjot mukana.
- **kitchen**: Valkotasapaino ja ISO; keinovalon lämpö näkyy neutraalissa vaaleassa pinnassa. Kuvaushetken kellonaikaa tai valon tekniikkaa ei todennettu.
- **beach**: Balanseeraa taivasta, vettä ja märkää hiekkaa.
- **backlit**: Valotus/kontrasti, pienehkö auringon valopiste on luonnollinen eikä koko taivas ole puhki.
- **harbour**: Suoristus/rajaus; viite horisonttiin ja aallonmurtajaan.

## Lähteet ja lisenssit (TASL)

ImageGenin viikkokiintiö oli täynnä. Tässä paketissa käytetään 12 aitoa, ilmaiseksi sovellukseen lisensoitua valokuvaa eikä väitetä kuvia AI-generoiduiksi. Ei maksullista APIa. Työkalu: Pillow/Lanczos, kuvasuhteen rajaus ja WebP-vienti (sRGB; EXIF poistettu), ei tekoälyretusointia tai tarkoituksellista sävy-/värisäätöä. Osassa kuvia Wikimedia-esikatselu on lähteenä, koska alkuperäisen latausta rajoitti palvelun 429 -vastaus; esikatselukuvat ovat alkuperäisen valokuvan pienennettyjä versioita. CC BY-SA -kuvien muokatut WebP:t pysyvät CC BY-SA 4.0 -lisenssissä; ne eivät muuta sovelluskoodin lisenssiä. Pexels-kuviin sovelletaan [Pexels Licensea](https://www.pexels.com/license/) (ei CC-lisenssiä): tässä käyttötapa on opetussovelluksen kuvasisältö, ei itsenäinen stock-kuvapalvelu tai muuttamattomien kuvien myynti; ei tuotetukea/endorsementia tai tavaramerkkikäyttöä. Säilytä lähde- ja lisenssitiedot kuvien yhteydessä.

| Tiedosto | Alkuperäinen teos ja tekijä | Lisenssi | Lähtökuva ja tehdyt muutokset |
| --- | --- | --- | --- |
| `umbrella.webp` | [Couple walking with red umbrella on urban street](https://www.pexels.com/photo/couple-walking-with-red-umbrella-on-urban-street-36129782/) — Soner Arkan | [Pexels License](https://www.pexels.com/license/) | [Lähdekuva](https://images.pexels.com/photos/36129782/pexels-photo-36129782.jpeg?cs=srgb&dl=pexels-soner-arkan-277045183-36129782.jpg&fm=jpg); 5635×3758, rajaus `[ 1800, 1400, 3600, 2412 ]` (x1,y1,x2,y2), 960×540 WebP q94; ei sävymuutoksia. |
| `taxi.webp` | [Yellow Car Parked Beside an Abandoned Building](https://www.pexels.com/photo/yellow-car-parked-beside-an-abandoned-building-5515689/) — Andrei C | [Pexels License](https://www.pexels.com/license/) | [Lähdekuva](https://images.pexels.com/photos/5515689/pexels-photo-5515689.jpeg?cs=srgb&dl=pexels-andrei-5515689.jpg&fm=jpg); 5600×3733, rajaus `[ 0, 583, 5600, 3733 ]` (x1,y1,x2,y2), 960×540 WebP q94; ei sävymuutoksia. |
| `tulips.webp` | [Tulips in flower, Quebec City](https://commons.wikimedia.org/wiki/File:Tulips_in_flower,_Quebec_City.jpg) — Wilfredo Rodríguez | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/6/6e/Tulips_in_flower%2C_Quebec_City.jpg); 6302×4201, rajaus `[ 0, 328, 6302, 3872 ]` (x1,y1,x2,y2), 960×540 WebP q94; ei sävymuutoksia. |
| `market.webp` | [Puesto de frutas en el Mercado Municipal de Sao Paulo 02.jpg](https://commons.wikimedia.org/wiki/File:Puesto_de_frutas_en_el_Mercado_Municipal_de_Sao_Paulo_02.jpg) — Wilfredo Rodríguez (Wilfredor) | [CC0 1.0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/8/8f/Puesto_de_frutas_en_el_Mercado_Municipal_de_Sao_Paulo_02.jpg); Commons-esikatselu 960×582; rajaus `[80, 130, 880, 580]`, Lanczos 960×540 WebP q92; ei sävymuutoksia. |
| `waterfall.webp` | [Waterfall Trail on Fossil Creek (30064899456).jpg](https://commons.wikimedia.org/wiki/File:Waterfall_Trail_on_Fossil_Creek_(30064899456).jpg) — Deborah Lee Soltesz / Coconino National Forest (USFS) | [CC0 1.0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/b/be/Waterfall_Trail_on_Fossil_Creek_%2830064899456%29.jpg); Commons-esikatselu 960×638; rajaus `[160, 45, 960, 495]`, Lanczos 960×540 WebP q90; ei sävymuutoksia. |
| `cyclist.webp` | [Man riding bicycle (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Man_riding_bicycle_(Unsplash).jpg) — Clem Onojeghuo | [CC0 1.0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/8/8a/Man_riding_bicycle_%28Unsplash%29.jpg); Commons-esikatselu 960×604; rajaus `[100, 140, 820, 545]`, Lanczos 960×540 WebP q92; ei sävymuutoksia. |
| `flower.webp` | [Echinacea.jpg](https://commons.wikimedia.org/wiki/File:Echinacea.jpg) — WI-Photos | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/3/39/Echinacea.jpg); 5184×3456, rajaus `[ 0, 260, 5184, 3176 ]` (x1,y1,x2,y2), 960×540 WebP q94; ei sävymuutoksia. |
| `cafe.webp` | [Cozy Café with Rustic Ambiance and Large Windows](https://www.pexels.com/photo/cozy-cafe-with-rustic-ambiance-and-large-windows-32033094/) — 书畅 何 | [Pexels License](https://www.pexels.com/license/) | [Lähdekuva](https://images.pexels.com/photos/32033094/pexels-photo-32033094.jpeg?cs=srgb&dl=pexels-572766830-32033094.jpg&fm=jpg); 3264×4928, rajaus `[ 0, 1500, 2400, 2850 ]` (x1,y1,x2,y2), 960×540 WebP q94; ei sävymuutoksia. |
| `kitchen.webp` | [Modern Minimalist Kitchen Interior Design](https://www.pexels.com/photo/modern-minimalist-kitchen-interior-design-30386994/) — Huy Phan | [Pexels License](https://www.pexels.com/license/) | [Lähdekuva](https://images.pexels.com/photos/30386994/pexels-photo-30386994.jpeg?cs=srgb&dl=pexels-huy-phan-316220-30386994.jpg&fm=jpg); 3747×5620, rajaus `[ 720, 1780, 2528, 2797 ]` (x1,y1,x2,y2), 960×540 WebP q94; ei sävymuutoksia. |
| `beach.webp` | [Waves crashing on a sandy beach next to dark cliffs near Senhora da Luz, Lagos, Faro, Portugal, February 2025 (54453144461)](https://commons.wikimedia.org/wiki/File:Waves_crashing_on_a_sandy_beach_next_to_dark_cliffs_near_Senhora_da_Luz,_Lagos,_Faro,_Portugal,_February_2025_(54453144461).jpg) — Sergei Gussev | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/b/ba/Waves_crashing_on_a_sandy_beach_next_to_dark_cliffs_near_Senhora_da_Luz%2C_Lagos%2C_Faro%2C_Portugal%2C_February_2025_%2854453144461%29.jpg); Cropped original 3955×2966 to 3952×2223, resized to 960×540, converted embedded profile to sRGB if present, encoded WebP quality 90, stripped EXIF; no tonal/color edits. |
| `backlit.webp` | [Backlit Birch Tree.jpg](https://commons.wikimedia.org/wiki/File:Backlit_Birch_Tree.jpg) — Sudzie | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/3/3b/Backlit_Birch_Tree.jpg); Cropped original 1840×1232 to 1600×900, resized to 960×540, converted embedded profile to sRGB if present, encoded WebP quality 90, stripped EXIF; no tonal edits. Distributed as CC BY-SA 4.0 adaptation. |
| `harbour.webp` | [DSC 8236 Small fishing boats bob in a calm harbor beside a rocky breakwater as a white lighthouse stands sentinel under a clear blue sky](https://commons.wikimedia.org/wiki/File:DSC_8236_Small_fishing_boats_bob_in_a_calm_harbor_beside_a_rocky_breakwater_as_a_white_lighthouse_stands_sentinel_under_a_clear_blue_sky.jpg) — PattayaPatrol | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | [Lähdekuva](https://upload.wikimedia.org/wikipedia/commons/6/6b/DSC_8236_Small_fishing_boats_bob_in_a_calm_harbor_beside_a_rocky_breakwater_as_a_white_lighthouse_stands_sentinel_under_a_clear_blue_sky.jpg); Cropped original 6048×4024 to 6048×3402, resized to 960×540, converted embedded profile to sRGB if present, encoded WebP quality 90, stripped EXIF; no tonal edits. Distributed as CC BY-SA 4.0 adaptation. |

## Laadunvarmistus

Lopulliset WebP-kuvat avattu ja tarkastettu visuaalisesti. Ei tarkoituksellisia teksti-/logo-/vesileimaelementtejä eikä tunnistettavia kasvoja (kahvilassa selin, pyöräilijällä kasvot alaspäin, sateenvarjo ylhäältä). Pienet luonnolliset veden/valon heijastukset ovat mahdollisia. Luminanssi `Y=0.2126R+0.7152G+0.0722B` 8-bitin sRGB-pikseleistä; rajat ≤5 ja ≥250 ovat konservatiivinen äärisävyjen tarkistus, eivät todista RAW-sensorin klippausta. Kuvissa ei ole laajoja tukkeutuneita tai puhkipalaneita kohdealueita. Cafe- ja rantakuvassa on tarkoituksenmukaisia luonnollisia syviä varjoja.

Hue-kaistan mittaus: pikselin HSV-saturaatio ≥0.30 ja hue-etäisyys ≤17° `PATH_COLOURS`-keskiarvoista (red 2°, orange 28°, yellow 52°, green 85°, blue 215°, purple 285°); prosentit eivät ole toisensa poissulkevia. Värit valittu myös visuaalisesti; älä tee kysymyksiä pelkän numeerisen hue-peiton perusteella.

| Kuva | Tavuja | Y keskiarvo | Y≤5 % | Y≥250 % | Hue-peitto red/orange/yellow/green/blue/purple % |
| --- | ---: | ---: | ---: | ---: | --- |
| `umbrella` | 204572 | 179.7 | 0.291 | 0.486 | 13.66 / 2.41 / 0.37 / 0.04 / 0.03 / 0.04 |
| `taxi` | 135746 | 89.7 | 0.000 | 0.001 | 0.19 / 14.34 / 13.88 / 0.00 / 2.90 / 0.41 |
| `tulips` | 81000 | 100.2 | 0.001 | 0.000 | 16.88 / 2.09 / 5.42 / 2.75 / 0.24 / 1.99 |
| `market` | 232212 | 118.8 | 0.347 | 0.012 | 10.63 / 23.56 / 17.59 / 14.07 / 5.54 / 0.15 |
| `waterfall` | 240382 | 87.7 | 0.337 | 0.103 | 0.28 / 11.31 / 20.82 / 15.78 / 0.60 / 0.00 |
| `cyclist` | 101718 | 174.4 | 0.268 | 0.592 | 1.42 / 3.49 / 0.12 / 0.02 / 0.08 / 0.01 |
| `flower` | 61458 | 115.4 | 0.003 | 0.000 | 1.59 / 3.88 / 8.23 / 14.51 / 0.00 / 1.70 |
| `cafe` | 156890 | 96.0 | 1.236 | 0.324 | 17.51 / 44.65 / 6.67 / 0.96 / 3.07 / 0.09 |
| `kitchen` | 106488 | 121.5 | 0.000 | 0.072 | 3.07 / 70.96 / 1.85 / 0.05 / 0.03 / 0.00 |
| `beach` | 120540 | 129.0 | 1.487 | 0.107 | 0.04 / 0.49 / 0.72 / 0.42 / 9.43 / 0.01 |
| `backlit` | 163406 | 156.7 | 0.008 | 0.897 | 0.17 / 0.93 / 3.89 / 1.16 / 1.17 / 0.01 |
| `harbour` | 116848 | 116.6 | 0.307 | 0.018 | 1.93 / 4.80 / 2.52 / 0.91 / 20.14 / 0.02 |

Yhteensä 1 721 260 tavua kaikille 12 kuvalle.

Käyttötestaus: kuvia ei vielä kytketty sovelluksen polkugeneraattoriin, joten oppituntien toiminta uusilla kuvilla ei ole tässä testattavissa. Olemassa olevat testit ajetaan erikseen ja tulokset kirjataan PR:ään.
