# Valotus- ja väriharjoituspaketti (24.12.2026)

Teemun erillinen kuvapakettipyyntö. 5 CC0-valokuvaa × 7 versiota = 35 valmista kuvaa, 30 ennen/jälkeen-harjoitusparia. **Ei ole issue #30:n 12 kuvan paketti**, älä sulje kyseistä issuea tämän PR:n perusteella.

## Claude Code: käyttöönotto

```sh
unzip docs/photo-packs/valotus-vari/Visual-Academy-Valotus-Vari-MOBIILI.zip -d /tmp/va-valotus-vari
```

ZIP sisältää 35 kuvaa WebP 960×640 (3:2), manifest.json, README.md, CREDITS.md. Tiedostot ovat valmiit, eivät promptteja. SHA256: `9f463d8d8e790fcb5f7ac4e7c16efe40c9837f1642e5b2705b6d632d144cb644`.

Kuvat on tarkoitettu vertailu-, ennustus- ja yhden muuttujan harjoituksiin. Jokainen aihe käyttää samaa sommittelua. `ennen` on vertailu; muut versiot ovat −2 EV, +2 EV, kylmä/lämmin valkotasapaino, kylläinen ja haalea. Tässä vaiheessa ei muuteta PATH_PHOTOS-, PATH_PHOTO_COLOURS-, PATH_SUBJECT-, SW-, deploy- tai UI-tiedostoja. Claude päättää integraation; 3:2-kuvasuhde ei vastaa nykyisen trainerin 16:9-kuvia, joten älä venytä tai rajaa ennen/jälkeen-kuvia eri tavalla. +2 EV on tarkoituksella leikkautuva; sovelluksen pisteytyksen ei pidä luvata palauttaa leikattua dataa. Älä näytä tiedostonimeä tai tavoitearvoa ennen vastausta.

## Täysikokoiset masterit

64 Mt täysikokoista pakettia ei lisätä Git-historiaan (35 JPEG:tä 3000×2000 + 35 WebP 1200×800). Sen voi rakentaa samoista lähdekuvista seuraavilla komennoilla väliaikaisessa työhakemistossa, jossa ImageMagick 7 ja Python 3, Pillow sekä numpy:

```sh
mkdir -p /tmp/va-color-master
cd /tmp/va-color-master
python /path/to/Visual-Academy/docs/photo-packs/valotus-vari/fetch-originals.py
bash /path/to/Visual-Academy/docs/photo-packs/valotus-vari/build-reference.sh
python /path/to/Visual-Academy/docs/photo-packs/valotus-vari/qa-reference.py
```

Lähdetiedostojen SHA256 tarkistetaan ennen renderöintiä. Eri ImageMagick/libjpeg-versioilla pakkausbittien identtisyys ei ole taattu. Kuvat luotiin todellisista CC0-valokuvista, koska kuvagenerointikiintiö oli täynnä. Täsmällinen valotus- tai värisäätö tehdään pikseleihin, ei uudella text-to-image-generoinnilla.

## Testattu

Alkuperäinen paketti: 70 tiedostoa (35 JPEG + 35 WebP), kaikki dekoodattu; mitat, EXIF/XMP:n poisto, erilliset hashit, valotuksen ja saturaation järjestys PASS. Mobiilipaketti: 35 WebP 960×640, 30 harjoituslinkkiä PASS; ZIP-integriteetti PASS. Kuvakooste katsottu. Sovelluksen toiminta, itsenäinen katselmointi ja CI tällä PR:llä PENDING; ei julkaisua.
