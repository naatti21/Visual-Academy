# Visual Academy — sovelluskohtainen suunnitelma

**Versio:** suunnitelma 0.2.3 · 10.10.2026  
**Repo:** `naatti21/Visual-Academy`  
**Yhteiset kehityssäännöt:** Äppejä-projektin `APP ENGINEERING PLAYBOOK` (1.4 tai uudempi). Tämä dokumentti kuvaa sovelluskohtaiset opetustavoitteet ja valinnat, ei korvaa playbookia.

## Lopputavoite

Kattava kuvankäsittelyn teoria- ja soveltamiskoulu, jonka käytyään aloittelija pystyy arvioimaan, käsittelemään, viimeistelemään ja julkaisemaan omia valokuviaan *ja ymmärtää mitä tekee ja miksi*. Ei sidota opetusta yhteen ohjelmaan: taidot siirtyvät Lightroomiin, Snapseediin, Darktableen, Photoshopiin jne. Visual Academy ei ole ensisijaisesti yleiskäyttöinen kuvaeditori.

Ydinsisältöön kuuluvat ajan mittaan: histogrammit, sävyt ja käyrät, kontrasti, värioppi ja värien havaitseminen, valkotasapaino, RGB/HSL, rajaus ja sommittelu jälkikäsittelyssä, suoristus ja geometria, maskit, paikalliset säädöt, tasot, retusointi ja kohteiden poisto, kohinanpoisto, terävöitys, RAW-työnkulku, LUT ja värimäärittely sekä julkaisuformaatit. Kuvaustekniikan opetus voi olla erillinen moduuli; hinnoittelua ei lukita.

## Pedagogiikka

- **Kuvan analyysi ennen työkalua.** Tehtävä voi kysyä, mitä käyttäjä havaitsee tai jättäisi tarkoituksella ennalleen.
- **Yksi ilmiö ensin, sitten yhdistäminen.** Harjoituksissa voi olla 1, 2 tai 3 säädettävää käyräpistettä; myöhemmin pisteitä lisätään ja poistetaan vapaasti. Kahden pisteen harjoitus ei pakota liikuttamaan kumpaakin.
- **Käyrän selitys:** vaakasuora osuus puristaa sävyjä yhteen, jyrkkä kasvattaa sävyeroja, laskeva kääntää järjestystä. Myös tarkoitukselliset ylilyönnit ovat sallittua tutkimista; teknisen tavoitteen saavuttamisesta arvioidaan erikseen.
- **Tehtävänanto määrää arviointiperusteet.** Mitataan esimerkiksi leikkautumista, yksityiskohtien erottumista tai rajauksen teknisiä ominaisuuksia. Taiteellista kauneutta ei määritetä yhdellä malliratkaisulla. Epävarmuus kerrotaan.
- **Ei vihreän laatikon metsästystä.** Kuvan ja histogrammin muutos näkyy heti. Käyttäjä pyytää varsinaisen arvioinnin erikseen. Välitön palaute voi olla kuvailevaa, ei ohjata tietyn pistearvon hakemiseen.
- **Opettele → sovella → hallitse.** Kertauksessa voidaan käyttää uutta kuvaa, olosuhdetta tai työkaluyhdistelmää. Taitojen vahvistuminen ja osaamisaukot vaikuttavat seuraaviin tehtäviin. Täsmälleen alkuperäinenkin harjoitus on aina löydettävissä.
- **Aika ei ole pakkoikkuna.** Tarjotaan 3–5 minuutin mikroharjoituksia ja pidempiä tehtäviä, joita voi jatkaa eri päivinä. Ei ajastimen määräämiä epäonnistumisia.

## Kuvamateriaalin eteneminen

1. Hallitut, aidosti pikseleistä lasketut havainnekuvat opettavat yksittäisen ilmiön.
2. Moniväriset, monimutkaisemmat kuvat pakottavat soveltamaan värioppia ja sävyjen vuorovaikutusta.
3. Aidot valokuvat todellisilla ongelmilla.
4. Aidot RAW/DNG-tehtävät, jotka opettavat todellista raakakuvankäsittelyä. Generoitu kuvatiedosto ei ole aidon sensorin RAW-datan vastine, eikä sitä sellaisena esitellä.

## Harjoittelutila / Kuvaklinikka

**Yksi kokonaisuus**, ei erillistä päällekkäistä Kokeile-tilaa ja Kuvaklinikkaa:
- varhain kevyt havainnointitehtävä ilman editorin käyttöä,
- myöhemmin opittujen työkalujen vapaa kokeilu ja oma suunnittelu,
- edistyessä avoimemmat kuvaprojektit ja oma materiaalivalinta.

Vapaa kokeilu ei heikennä jo osoitettua osaamista eikä tee esteitä kurssin etenemiselle. Osaamiskartan avaaminen perustuu näyttöön, ei turhaan pakkotoistoon.

## Soveltavat projektit

Aluksi sama kuva muokataan usealla opitulla työkalulla Academyn sisällä (rajatuin toiminnallisuuksin). Myöhemmin käyttäjä voi analysoida omaa kuvaansa. Vapaaehtoinen kenttätehtävä tehdään oikeassa ulkoisessa kuvankäsittelyohjelmassa. Academy ei saa väittää tuntevansa ulkoisessa editorissa tehtyjä muutoksia ilman todistusaineistoa; itsearviointi ja perustelut ovat olennaisia.

## Tallennus

Työ keskeytyy helposti: harjoituksen versio/kuvavariantti, käyräpisteet, työkalutila, vastaukset, vinkit ja eteneminen tallennetaan paikallisesti. Keskeneräinen tehtävä avataan **samana** tehtävänä ja **samoilla** säädöillä. Jatkossa skeemattu IndexedDB sekä valinnainen käyttäjän oman Google Driven `appDataFolder`-varmuuskopiointi; selkeät konflikti- ja tuontisäännöt. Suljetun PWA:n jatkuvaa synkronointia ei luvata.

## Nykyinen toteutustila 0.2.4 — *testikandidaatti*

- Kolme olemassa olevaa tehtävää, neljä sävysäätöpistettä metsän käyrässä (kaksi lukittua päätepistettä ja kaksi liikkuvaa).
- Todelliseen kuvapikselien luminanssiin perustuva muunnos ja histogrammi; **ei** värinhallittu editori tai RAW-malli.
- Käyrän tutkiminen on jatkuvaa; tekninen arvio pyydetään painikkeella. Useampi tavoitteen mukainen säätö on hyväksyttävissä.
- Kahdesta säädettävästä pisteestä vain toista tarvitsee liikuttaa, kun se riittää tehtävään.
- Harjoituskohtainen paikallinen luonnos palautuu harjoitukseen, sivun uudelleenavaukseen ja välilehtien vaihtoon. Tiedot on sidottu kolmeen nykyiseen harjoitukseen.
- Vanha edistymisdata säilyy; varmuuskopioiden skeemat 2 ja 3 hyväksytään, uudet tiedostot ovat skeemaa 3.
- Valinnainen näytön **varjosävyjen näkyvyystesti** on asetuksissa. Ensimmäisessä varjotehtävässä näkyvä pieni muistutus voidaan ohittaa; testin voi aina avata asetuksista. Kuusi kiinteää harmaasävyä eivät muutu käyräsäädöillä. Sovellus ei mittaa tai säädä näytön kirkkautta eikä väitä kalibroivansa näyttöä.
- Muistutuksen ohitus ja testin suorittaminen tallennetaan erilliseen localStorage-avaimeen. Vastaus tai kirkkausprosentti ei tallennu eikä vaikuta osaamisarvioon, harjoituksen käyrään tai varmuuskopiointiin.
- Näkyvyystesti on FI/EN-lokalisoitu ja testattu yksikkö- ja mobiili-E2E-tasolla; todellinen tummien sävyjen havaittavuus testataan vielä käyttäjälaitteilla.
- Kaikkia tulevan oppimispolun ominaisuuksia, Kuvaklinikkaa, 3 liikkuvan pisteen harjoitusta, omaa kuvaa, RAWia tai pilvisynkronointia **ei ole vielä toteutettu**.

## Moduuli 00A · Sama kuva, eri tarkoitus (0.3.1)

Teemun lokakuussa puhelimella hyväksymä sommittelu- ja rajausharjoitus (v7, PR #6) on nyt sovelluksessa. Se avautuu oppituntinäkymän ylimmästä kortista ja on erillinen sivu `lessons/00a.html`. Siinä on viisi vaihetta: havainnoi → juliste → tiedotuskuva → yhteenveto → kolme rajausta (koko kuva, tiedotusrajaus vasemmalla ja taiteellinen rajaus oikealla). Rajausten pikselikoordinaatit on lukittu, eikä taiteellisia valintoja arvioida. Kuva on tekoälyllä luotu ja upotettu WebP-muodossa, ja sivu kertoo tämän. Harjoitus ei tallenna mitään eikä koske Moduuli 01:n edistymiseen. Kuvavertailu 00B (PR #5) ei ole vielä mukana.

## Silmätreeni (0.3.0) — pelillinen harjoittelutila

Erillinen pelitila oppituntien rinnalla (välilehti *Silmätreeni*). Tavoite: tehdä jokaisen kuvankäsittelyohjelman perustyökalut tutuiksi ja treenata silmää huomaamaan, mitä kukin työkalu tekee.

- **Pelimekaniikka:** kuva on jaettu kahtia. Vasen puolisko on tavoitesäätö, oikea on käyttäjän oma. Liukusäätimiä liikutetaan, kunnes sauma katoaa, ja arvaus lukitaan. Pisteet (0–100) ja tähdet (0–3) lasketaan oikeiden pikselien keskimääräisestä erosta, ei säätimen lukemasta.
- **Opettava palaute:** jokaisen kierroksen jälkeen näytetään työkalukohtaisesti suunta (liian tumma, liian lämmin…), oma ja tavoitearvo, tavoitteen paikka liukusäätimellä sekä yksi havaintovinkki (histogrammin paikka, leveys, neutraalit pinnat). Jokaisen tason alussa työkalukortti: mitä työkalu tekee, miten sen näkee ja mikä sen nimi on Lightroomissa, Snapseedissa ja puhelimessa.
- **Eteneminen:** 7 tasoa, yksi ilmiö ensin ja sitten yhdistelmät: valotus → kontrasti → valo+kontrasti → lämpötila → kylläisyys → värit yhdessä → kaikki neljä. Viimeisellä tasolla osaa työkaluista ei tarvitse säätää lainkaan (taito tietää, mihin ei kosketa). Seuraava taso aukeaa 7/15 tähdellä. XP ja paras putki (≥2★ peräkkäin).
- **Helpotukset (Teemun ensitesti 15.12: "hankalaa"):** tavoitteet osuvat pyöreisiin arvoihin (valotus 0,25 EV:n välein, muut 10:n välein), pisteytys on lempeämpi (0,1 EV:n ohitus = 3★, 0,3 EV = 2★), ja vihjenappi kertoo, mihin suuntaan tavoite on (kierroksen maksimi on silloin 2★).
- **Kuvat:** piirretyt näkymät ovat hyviä alun selityksiin, mutta Teemun mielestä ne näyttävät halvoilta. Varsinaiset harjoituskuvat vaihdetaan valokuvamaisiksi (issue #11, Codex).
- **Suhde periaatteeseen "ei vihreän laatikon metsästystä":** oppitunnit eivät muutu. Silmätreeni on tarkoituksella havaintoharjoitus, jossa on yksi annettu tavoite; pisteet mittaavat osumaa siihen eivätkä kuvan kauneutta, ja tämä sanotaan käyttäjälle.
- **Kuvamalli:** valkotasapaino ja valotus lineaarisessa valossa (sRGB-dekoodaus), kontrasti monotonisena S-käyränä keskiharmaan ympärillä, kylläisyys luminanssin ympärillä. Ei värinhallintaa eikä RAW-mallia.
- **Tallennus:** oma localStorage-avain `visual-academy-trainer-01` (tasojen parhaat tähdet, XP, paras putki, valittu tila, keskeneräinen kierros). Oppituntien edistymiseen ei kosketa, joten migraatiota ei tarvita. Keskeneräinen kierros palautuu samoilla säädöillä; jo pisteytettyä kierrosta ei voi pelata uudelleen sivun latauksella. Silmätreeni ei ole vielä mukana varmuuskopiotiedostossa.
- **Kuvat:** kolme proseduraalista näkymää (satama, tori ja oppituntien metsä). Värilliset tasot käyttävät vain värikkäitä näkymiä.

## Moduulit, tasot ja kertaus (0.6.0)

Teemu 22.12.: paljon tehtäviä eri variaatioilla, oppimiskäyrä, modulaarinen; peruspakettina valokuvaus ja jälkityö, lisäksi värien eristäminen ja muut tekniikat.

- **Moduulit:** Valokuvaus ja jälkityö (peruspaketti), Kuvaaminen (aukko, suljinaika, ISO, kolme säädintä), Värit ja värien eristäminen (värisävy, yksi väri esiin, yhden värin säätö). Moduulit ovat rinnakkain auki.
- **Variaatiot:** tehtävät generoidaan joka kerta uudelleen (kuva, arvot, vastausvaihtoehdot, järjestys).
- **Oppimiskäyrä:** jokaisessa oppitunnissa 3 tasoa. Taso 1 opettaa ja avaa seuraavan oppitunnin; tasot 2–3 ilman opetuskortteja, enemmän ja lähempänä toisiaan olevia vaihtoehtoja ja tiukempi tarkkuus. Taso 3 = kruunu.
- **Kertaus:** 6 tehtävää aloitetuista oppitunneista, painottaen niitä joissa on tullut virheitä.
- **XP:** 10 (+5 virheettömästä), uusinta ja kertaus 5/10.

## Oppimispolku (0.5.0): opetus Duolingon tapaan

Teemu 22.12.: "Äpin pitäisi opettaa Duolingon tapaan. Työkalut ja muut." Sovellus avautuu nyt *Polku*-näkymään.

- **Rakenne:** 4 yksikköä (Valo, Kontrasti, Väri, Rajaus), joissa on yhteensä 10 oppituntia. Jokaisessa oppitunnissa on noin 5 lyhyttä tehtävää. Oppitunnit avautuvat järjestyksessä. Yksiköiden lisäharjoitukset (Valolaboratorio, Silmätreeni, Oma kuva ja Sommittelu 00A) ovat aina auki eivätkä estä etenemistä.
- **Tehtävätyypit:** selitys + kokeilu liukusäätimellä, valitse kuva, valitse histogrammi, millä työkalulla muutos tehtiin, monivalinta, säädä tavoitteeseen, valitse rajaus ja suorista horisontti.
- **Pelimekaniikka:** edistymispalkki, Tarkista-painike ja heti tuleva palaute (miksi oikein tai väärin). Väärin mennyt tehtävä tulee uudelleen oppitunnin lopussa. Oppitunti antaa +10 XP, virheetön +5 lisää ja kertaus +5. Päiväputki kasvaa jokaisena päivänä, jona tekee vähintään yhden oppitunnin. Sydämiä tai muita rangaistuksia ei ole, koska tavoite on oppia, ei pelätä virheitä.
- **Tallennus:** oma avain `visual-academy-path-01`. Muiden osioiden tallennukseen ei kosketa.

## Oma kuva (0.4.0): opitun käyttö omaan kuvaan

Kolmas välilehti *Oma kuva*. Käyttäjä avaa kuvan puhelimestaan (tai harjoittelee yhdellä kuudesta valokuvasta) ja säätää sitä samoilla neljällä työkalulla kuin Silmätreenissä. Tarkoitus on siirtää harjoiteltu taito omiin kuviin.

- **Valmentaja** mittaa muokattua kuvaa jatkuvasti ja antaa korkeintaan kolme vinkkiä: puhki palaneet valot, tukkeutuneet varjot, liian tumma tai vaalea, latea, lämmin tai kylmä värisävy, liian voimakkaat tai haaleat värit. Jokainen vinkki nimeää työkalun ja suunnan ja korostaa sen säätimen. Käyttäjälle sanotaan, että nämä ovat mittauksia eivätkä makutuomioita.
- **Histogrammi** näyttää punaisen reunan, kun kuvassa on puhki palaneita tai tukkeutuneita pikseleitä. *Pidä: alkuperäinen* vertaa alkuperäiseen.
- **Tallennus**: kopio JPEG-muodossa (pitkä sivu enintään 4096 px). Kuvaa ei lähetetä minnekään eikä tallenneta sovellukseen.

## Seuraava kehitysvaihe

1. Käyttäjätestaa 0.2.3:n mobiilissa: arviointirytmi, palautteen laatu, laajemmat oikeat ratkaisut, ääritapausten selitys ja luonnoksen säilyminen.
2. Tee oppimisen mittaamisesta tehtäväperheeseen sidottua; lisää yhden, kahden ja kolmen säädettävän pisteen tehtävät, ei pakollisia ylimääräisiä liikkeitä.
3. Lisää ensimmäinen hallittu värillinen kuvavariantti ja 1–2 muuttuvaa kertauskuvaa.
4. Rakenna pienin mahdollinen havaintoklinikka ilman raskasta editoria ja testaa oppimisarvo.
5. Suunnittele pidempien keskeneräisten kuvaprojektien tallennus erikseen ennen toteutusta.
6. Ylläpidä jo käytössä olevia regressiotestejä, mobiili-E2E:tä ja Quality gate → Pages -julkaisuporttia playbookin mukaan.

**Vahvistettu tavoite:** käyttäjä ei opettele etsimään oikeaa pistettä tai vihreää merkkiä vaan tekemään omien kuvien muokkauspäätöksiä perustellusti.
