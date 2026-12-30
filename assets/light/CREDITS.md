# Valon suunta -oppitunnin kuvat

Lähde: [OpenIllumination](https://huggingface.co/datasets/OpenIllumination/OpenIllumination) (2023), lisenssi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Tekijät: Isabella Liu, Linghao Chen, Ziyang Fu, Liwen Wu, Haian Jin, Zhong Li, Chin Ming Ryan Wong, Yi Xu, Ravi Ramamoorthi, Zexiang Xu, Hao Su.
Tekijä ja lisenssi näkyvät myös oppitunnin sivulla. Säilytä ne siellä.

Kuvat ovat oikeita valokuvia aineiston OLAT-osasta: yksi lamppu kerrallaan, kamera ja kohde paikoillaan.

## Muutokset

- Rajaus neliöksi ja pienennys kokoon 640 × 640 (WebP, laatu 82).
- Kaikista kuvista on vähennetty sama kameran mustataso (R 6, G 5, B 10; tyhjän taustan mediaani).
- Saman kohteen kaikki kuvat on kerrottu samalla luvulla (taulukon kirkastus) ja sävytetty samalla käyrällä (potenssi 0,7, joka vaalentaa varjoja). Varjoja ei ole piirretty eikä tummennettu kuvakohtaisesti.

## Lampun paikka

`light_pos.npy` ja kameroiden koordinaatit ovat eri suunnassa pystyakselin ympäri. Ero, noin 107°, mitattiin pallokohteesta (obj_14) sovittamalla kirkkaan kohdan paikka lamppujen suuntiin, ja se tarkistettiin silmämääräisesti kuvista. Taulukossa on nimellinen kulma: aineiston valo (mitattu vaakakulma, korkeuskulma). Nimellinen kulma pyöristää todellisen, ero on enintään noin 15°.

| Kuva | Kohde | Kamera | Kirkastus | Valot |
| --- | --- | --- | --- | --- |
| head | `OLAT/obj_20_greenhead` | C3 | ×3.98 | 0°: 050 (5°, 30°), 30°: 032 (42°, 32°), 60°: 031 (61°, 36°), 90°: 030 (84°, 35°), 120°: 028 (119°, 34°), 150°: 043 (154°, 23°), 180°: 025 (-174°, 40°), 210°: 024 (-151°, 36°), 240°: 039 (-115°, 35°), 270°: 038 (-96°, 30°), 300°: 037 (-62°, 30°), 330°: 051 (-30°, 19°) |
| whale | `OLAT/obj_04_dolphin` | D6 | ×3.92 | 0°: 030 (-8°, 35°), 90°: 025 (94°, 40°), 180°: 038 (172°, 30°), 270°: 050 (-87°, 30°) |
| hedgehog | `OLAT/obj_05_hedgehog` | C3 | ×3.15 | 0°: 050 (5°, 30°), 90°: 030 (84°, 35°), 180°: 025 (-174°, 40°), 270°: 038 (-96°, 30°) |
| stack | `OLAT/obj_15_pumpkin4` | C3 | ×2.77 | 0°: 050 (5°, 30°), 90°: 030 (84°, 35°), 180°: 025 (-174°, 40°), 270°: 038 (-96°, 30°) |
| mushroom | `OLAT/obj_13_mushroom` | C3 | ×2.66 | 0°: 050 (5°, 30°), 30°: 032 (42°, 32°), 60°: 031 (61°, 36°), 90°: 030 (84°, 35°), 120°: 028 (119°, 34°), 150°: 043 (154°, 23°), 180°: 025 (-174°, 40°), 210°: 024 (-151°, 36°), 240°: 039 (-115°, 35°), 270°: 038 (-96°, 30°), 300°: 037 (-62°, 30°), 330°: 051 (-30°, 19°) |
| hat | `OLAT/obj_18_fabric_hat` | C3 | ×3.7 | 0°: 050 (5°, 30°), 30°: 032 (42°, 32°), 60°: 031 (61°, 36°), 90°: 030 (84°, 35°), 120°: 028 (119°, 34°), 150°: 043 (154°, 23°), 180°: 025 (-174°, 40°), 210°: 024 (-151°, 36°), 240°: 039 (-115°, 35°), 270°: 038 (-96°, 30°), 300°: 037 (-62°, 30°), 330°: 051 (-30°, 19°) |
| pumpkin | `OLAT/obj_03_pumpkin` | B3 | ×2.48 | 0°: 036 (4°, 35°), 30°: 035 (28°, 35°), 60°: 050 (49°, 30°), 90°: 032 (87°, 32°), 120°: 030 (129°, 35°), 150°: 029 (144°, 27°), 180°: 027 (-174°, 38°), 210°: 026 (-152°, 38°), 240°: 041 (-121°, 23°), 270°: 040 (-89°, 28°), 300°: 038 (-51°, 30°), 330°: 054 (-36°, 23°) |
| cloth | `OLAT/obj_10_pumpkin3` | B3 | ×1.86 | 0°: 036 (4°, 35°), 30°: 035 (28°, 35°), 60°: 050 (49°, 30°), 90°: 032 (87°, 32°), 120°: 030 (129°, 35°), 150°: 029 (144°, 27°), 180°: 027 (-174°, 38°), 210°: 026 (-152°, 38°), 240°: 041 (-121°, 23°), 270°: 040 (-89°, 28°), 300°: 038 (-51°, 30°), 330°: 054 (-36°, 23°) |
