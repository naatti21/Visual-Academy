# Gemini CLI -pilotti

Vain julkinen Visual-Academy ja omistajan oma, samaan repoon kuuluva avoin PR kohti mainia. Codi arvioi löydökset. Gemini ei hyväksy eikä yhdistä muutoksia.

## Käyttöönotto

1. Tarkista [mallin saatavuus ja hinta](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen). Käytä vain erillistä Free Tier -projektia ilman laskutusta ja Gemini APIin rajattua avainta. Älä liitä projektiin maksutapaa. Sama malli on maksullinen laskutettavassa projektissa.
2. Omistaja tallentaa GitHubin Settings → Secrets and variables → Actions -kohdassa repository secretin `GEMINI_API_KEY` ja vasta maksuttomuuden varmistettuaan repository variablen `GEMINI_FREE_TIER_CONFIRMED=true`. Vahvistus on omistajan antama. Työnkulku ei näe Googlen laskutustiliä. Poista muuttuja ennen avaimen tai laskutustavan vaihtamista. Älä anna avainta keskustelussa.
3. [GitHubin issue_comment](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#issue_comment) edellyttää työnkulun olevan oletushaarassa. Ennen yhdistämistä ei voi käynnistää tätä PR-haarasta. Ei manuaalista ohituskytkintä.
4. Valitse omistajan itse tekemä pieni testimuutos, esimerkiksi synteettinen laskuesimerkki trainer.js-tiedostossa. Varmista itse, ettei koko muutoksessa ole henkilö-, asiakas- tai salaisia tietoja. Kirjoita GitHubissa uutena PR-keskustelukommenttina täsmälleen `@gemini-cli /review`. Älä käytä rivikommenttia tai muokkaa vanhaa viestiä. Älä anna komentoa automaatiolle.
5. Tarkista Actions-ajon lokista prepare, review ja publish sekä PR:stä yksi kommentti, jossa näkyy oikea commit ja perusteltu havainto. Kirjaa linkit ja arvioi hyöty. Tarkista myös, ettei botin vastauksesta tule toista Gemini-ajoa. Muut kommentit voivat näkyä GitHubissa ohitettuina työnkulkuina. Jos mallia ei ole tarjolla maksutta, keskeytä pilotti.

## Rajaus

- Vain omistajan käyttäjätunnus ja numeerinen tunniste kelpaavat. GitHub App -kommentit, botit, haarukat, uudelleenajot, muut komennot ja muuttunut PR hylätään. GitHub ei erota omistajan henkilökohtaisella tokenilla tehtyä kommenttia käsin kirjoitetusta. Pidä tunnukset suojattuina.
- Enintään kahdeksan lisättyä tai muutettua sallittua lähde- tai testitiedostoa ja 16 000 tavua JSON-muotoista diffiä. Hylätään koko pyyntö, jos yksikin tiedosto ei kelpaa. Polut löytyvät tiedostosta `.github/gemini/review.mjs`. PR:n otsikkoa, kuvausta, henkilötietoja sisältäviä tapahtumakenttiä tai muita kommentteja ei liitetä mallipyyntöön. Automaattinen sisältösuodatin tunnistaa vain osan arkaluonteisista tiedoista.
- [Googlen Action](https://github.com/google-github-actions/run-gemini-cli/tree/f77273f4c914e4bf38440cf36a0369cb64a37489) lisää kehotteen ja vastauksen ajon yhteenvetoon. Lähetä vain julkiseen jakeluun sopivaa synteettistä sisältöä. Tarkista [Googlen ehdot](https://ai.google.dev/gemini-api/terms). Ei oikeita käyttäjätietoja edes testeissä.
- Mallityö saa vain diffiaineiston ja API-avaimen. Sillä ei ole GitHub-oikeuksia. Työkalut on poistettu ja kielletty erillisellä säännöllä, koska Action käyttää yolo-tilaa. Action ja CLI on kiinnitetty, npm-asennuksen elinkaariskriptit estetty. Erillinen julkaisutyö käyttää issues: write -oikeutta vain tavalliseen kommenttiin. PR:n koodia ei suoriteta.
- Paikalliset tarkistukset: `node --test tests/gemini-review.test.mjs`, `npm test` ja `actionlint .github/workflows/gemini-review.yml`. Pilotti ei muuta Pages-julkaisua.
