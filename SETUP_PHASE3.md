# Faza 3: postavljanje obrasca za upit (korak po korak, za vlasnika)

Sve se radi u pregledniku. Ništa ne morate instalirati. Zahtijeva se samo vaš Cloudflare račun (već postoji) i jedan besplatan račun na Resendu.

Redoslijed je važan: 1) Turnstile, 2) Resend, 3) tajne u Cloudflareu, 4) naredba za objavu, 5) provjera.

## 1. Turnstile (zaštita od robota)

1. Prijavite se na https://dash.cloudflare.com
2. U lijevom izborniku kliknite **Turnstile**.
3. Kliknite **Add widget** (Dodaj widget).
4. **Widget name:** `MP Premium obrazac`.
5. **Hostname management:** kliknite **Add hostnames** i upišite:
   - `mp-premium-biograd.mp-premium.workers.dev` (stranica uživo)
   - `mp-premium.workers.dev` (obuhvaća i sve pregledne linkove oblika `grana-mp-premium-biograd.mp-premium.workers.dev`)
   - kasnije, kad stranica dobije pravu adresu: `www.mp-premium.com` i `mp-premium.com`
6. **Widget Mode:** odaberite **Managed** (preporučeno).
7. Kliknite **Create**.
8. Otvorit će se stranica s dva ključa. Ostavite je otvorenu:
   - **Site Key** (javni ključ, smije biti u kodu)
   - **Secret Key** (tajni ključ, NIKAD ga ne šaljite e-poštom ni ne upisujte u kod)

## 2. Resend (slanje e-pošte)

1. Otvorite https://resend.com i kliknite **Sign up**.
2. Registrirajte se **adresom info@mp-premium.com** (to je adresa na koju stižu upiti; na nju stiže i potvrdni link). Potvrdite adresu klikom na link u e-pošti.
3. Nakon prijave: **API Keys** > **Create API Key**.
4. **Name:** `mp-premium-web`. **Permission:** **Sending access**. **Domain:** All Domains. Kliknite **Add**.
5. Kopirajte ključ (počinje s `re_`). Prikazuje se samo jednom. Ostavite karticu otvorenom dok ne završite korak 3.

Važno o ograničenju: dok u Resendu niste potvrdili domenu mp-premium.com, Resend šalje samo s adrese `onboarding@resend.dev` i **samo na adresu kojom ste se registrirali** (info@mp-premium.com). Zato je u koraku 3 `NOTIFY_EMAIL` = info@mp-premium.com. To je dovoljno da vi primate upite.

### Kasnije (neobavezno): potvrda domene i potvrda e-poštom kupcu

Potrebno ako želite da i kupac dobije potvrdu e-poštom (`SEND_BUYER_COPY`). Domena mp-premium.com nije na Cloudflareu (DNS je kod mojsite.com), pa unose u DNS mora napraviti osoba s pristupom tamo:

1. Resend > **Domains** > **Add Domain** > `mp-premium.com`.
2. Resend prikaže DNS zapise (SPF, DKIM). Proslijedite ih administratoru DNS-a (mojsite.com) da ih doda.
3. Kad Resend prikaže **Verified**, u Cloudflareu promijenite tajnu `MAIL_FROM` u `MP Premium <upiti@mp-premium.com>`.
4. Zamolite developera da u `wrangler.jsonc` promijeni `"SEND_BUYER_COPY": "false"` u `"true"` (to je običan tekst, ne tajna) i spoji promjenu.

## 3. Tajne u Cloudflareu

1. https://dash.cloudflare.com > **Workers & Pages** > kliknite **mp-premium-biograd**.
2. **Settings** > odjeljak **Variables and Secrets** > **Add**.
3. Za svaki redak ispod: **Type = Secret**, upišite **Variable name** i **Value**, pa **Deploy** (ili **Save**). Dodajte:

| Variable name | Vrijednost |
|---|---|
| `TURNSTILE_SECRET` | Secret Key iz koraka 1 |
| `RESEND_API_KEY` | ključ `re_…` iz koraka 2 |
| `NOTIFY_EMAIL` | `info@mp-premium.com` |
| `IP_SALT` | bilo koji nasumičan niz od 30+ znakova (npr. udarite po tipkovnici; ne dijelite ga). Bez njega se hash IP-a ne sprema uz upit, a u logu se pojavljuje upozorenje. |
| `MAIL_FROM` | neobavezno; ostavite prazno dok domena nije potvrđena (tada se koristi `MP Premium <onboarding@resend.dev>`) |

4. **Site Key** (javni) ide kao varijabla izgradnje: **Settings** > **Builds** > odjeljak **Build variables and secrets** > **Add**:
   - Variable name: `PUBLIC_TURNSTILE_SITE_KEY`
   - Value: Site Key iz koraka 1 (Type: Plaintext je u redu).
   Bez nje stranica koristi Cloudflareov probni ključ koji prihvaća svakoga, a pravi Secret ga neće prihvatiti, pa obrazac neće slati upite (siguran neuspjeh). Zato je ovaj korak obavezan.

## 4. Naredba za objavu (deploy command)

1. Isti Worker > **Settings** > **Builds**.
2. **Build command:** ostaje `npm run build`.
3. **Deploy command:** promijenite iz `npx wrangler deploy` u **`npm run deploy`**. (Ta naredba objavi stranicu, a zatim primijeni migracije baze.)
4. **Non-production branch deploy command:** ostaje `npx wrangler preview` (pregledi namjerno ne dobivaju bazu, vidi niže).
5. Kliknite **Save**.

## 5. Kako nastaje baza (D1) – ne morate ništa raditi

- U `wrangler.jsonc` baza `mp-premium-leads` (veza `DB`) je navedena bez ID-a. Pri prvoj objavi (`npm run deploy`) Cloudflare je **sam napravi** i poveže (u EU regiji).
- Odmah nakon objave naredba primijeni migracije iz mape `migrations/` (stvara tablice `leads` i `rate_limit`). Nove migracije se kasnije primjenjuju same pri svakoj objavi.
- Provjera: **Storage & databases** > **D1 SQL database** > `mp-premium-leads` > **Tables**. Upite vidite u tablici `leads` (**Explore data**). Možete ih i izvesti (**Export**).
- Ako objava u Workers Builds padne s greškom o dozvolama za D1 (token izgradnje nema pravo na D1): u **D1** ručno kliknite **Create database**, naziv `mp-premium-leads`, pa developeru pošaljite **Database ID** da ga upiše u `wrangler.jsonc` (`database_id`).

## 6. Pregledni linkovi (Pull Request pregledi)

Pregledi ne nasljeđuju produkcijske postavke i **namjerno nemaju bazu**, da testni upiti nikad ne uđu u pravu bazu. Upit iz pregleda samo šalje e-poštu (ako su postavljene tajne). Da obrazac u pregledu radi:

1. Worker > **Settings** > **Variables and Secrets** > kartica/izbor **Previews Base** (ili `npx wrangler preview base-config secret put IME` za developera).
2. Dodajte tajnu `TURNSTILE_SECRET` s probnom vrijednošću `1x0000000000000000000000000000000AA` (uvijek prolazi; to nije prava tajna).
3. Neobavezno: `RESEND_API_KEY`, `NOTIFY_EMAIL`, `IP_SALT` kao gore, ako želite da test šalje i e-poštu.

## 7. Provjera da sve radi

1. Spojite promjenu u `main` i pričekajte da Workers Builds završi (**Deployments** pokazuje zeleno; u zapisu izgradnje mora pisati da su migracije primijenjene).
2. Otvorite https://mp-premium-biograd.mp-premium.workers.dev, spustite se do „Pošaljite upit”, ispunite obrazac (možete upisati svoj broj telefona) i pošaljite.
3. Treba se pojaviti „Hvala! Vaš upit je zaprimljen…”.
4. Provjerite: (a) e-pošta stigla na info@mp-premium.com, (b) redak u D1 > `leads` (stupac `email_status` = `sent`).
5. Ako e-pošta ne stigne, a redak postoji s `email_status` = `failed`: otvorite Worker > **Logs** i potražite `[inquiry] slanje e-pošte`. Najčešći uzroci: pogrešan `RESEND_API_KEY`, ili `NOTIFY_EMAIL` nije adresa Resend računa dok domena nije potvrđena. Upit nije izgubljen, nalazi se u bazi.

## Sažetak onoga što morate napraviti

- Napraviti Turnstile widget (hostnames: `mp-premium-biograd.mp-premium.workers.dev`, `mp-premium.workers.dev`).
- Napraviti Resend račun s info@mp-premium.com i API ključ.
- Dodati 4 tajne (+ po želji `MAIL_FROM`) i varijablu izgradnje `PUBLIC_TURNSTILE_SITE_KEY`.
- Promijeniti Deploy command u `npm run deploy`.
- (Za preglede) dodati probnu `TURNSTILE_SECRET` u Previews Base.
