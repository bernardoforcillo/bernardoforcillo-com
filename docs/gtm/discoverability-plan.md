# Piano di discoverability: bernardoforcillo.com

Stato al 2026-12-25. Documento di strategia: niente qui è stato applicato al sito.
Ogni ipotesi sulle query è **da confermare con GSC Query per pagina**: i dati
disponibili sono solo aggregati (vedi sotto), non per query × pagina.

## 0. Diagnosi in breve

**Dati di partenza (forniti, ultimi 3 mesi di Google Search Console):** ~29 clic,
~2.255 impressioni, posizione media 8–10, mobile peggiore. CTR implicito ≈ 1,3%.
Nessun dato per query, per pagina o per dispositivo nel dettaglio: **no data yet**.

**Nota sul conteggio:** nel repo ci sono 41 file in `apps/www/content/blog/`:
40 con `date` tra 2026-11-11 e 2026-12-16, più `hello-world` (2026-04-16). Il
brief parla di 33/34; la differenza va chiarita (forse è il numero di URL
indicizzati in GSC). Questo è già un controllo utile: vedi 3.6, "Indicizzazione".

**Dove sta la perdita (AARRR, McClure 2007).** Il problema è nella fase di
*Acquisition*, e in particolare nel passaggio impressione → clic. Le pagine
compaiono, ma in fondo alla prima pagina dei risultati. L'ordine RARRA
(Petit & Papp, retention prima di tutto) qui non si applica in senso stretto:
il sito non ha un prodotto in cui trattenere gli utenti, solo il feed e il
repository di Ward. Per questo dico apertamente che parto dall'acquisizione.
La retention si misura comunque (visitatori di ritorno in PostHog), ma oggi
non ci sono dati.

**Cosa limita la crescita (dall'equazione dello stock, in
`skills/growth/references/foundations/loops-and-saturation.md`).** Un dominio
giovane con 40 post pubblicati in cinque settimane è un regime a *flusso
costante*. Ogni post aggiunge un po' di impressioni (`a`), ma il ranking è
limitato dall'autorità del dominio, non dal numero di pagine. Altri post
pubblicati con lo stesso ritmo non alzano quel tetto; i link in entrata sì.
Il loop possibile è "guida → link o menzione (README di Ward, comunità,
newsletter) → autorità → ranking → nuovi lettori → nuovi link". Il suo `k`
**non è misurato (no data yet)**, quindi non presento il loop come una
previsione. È un motivo per spostare lo sforzo dalla pubblicazione alla
distribuzione. Il loop di Ward ("un utente adotta Ward → README e GitHub
Action → guide sul sito") è l'unico dove `k` diventerà misurabile: stelle,
dipendenti GitHub e referral `github.com` verso le guide.

**North Star proposta:** *letture qualificate settimanali da traffico non
diretto*, cioè eventi `article_read` in PostHog con referrer di ricerca o di
community. Rispetta i cinque criteri (Ellis/Amplitude):

1. Esprime valore consegnato: qualcuno ha davvero letto.
2. È un indicatore anticipatore, non di risultato.
3. Si muove con titoli, link interni e distribuzione.
4. Si capisce senza competenze tecniche.
5. Si misura con strumenti che il sito già ha.

**Limite:** `article_read` parte solo dopo il consenso (vedi
`apps/www/src/lib/analytics.ts`), quindi sottostima. Va sempre affiancata ai
clic GSC, che il consenso non tocca. `contact_click` è troppo raro e
ritardato per fare da North Star: è un risultato, non un indicatore guida.

**Motion:** non c'è nulla in vendita. I post lo dicono esplicitamente: "Nothing
is for sale yet". Ward (AGPL) e Amaro (MIT) sono gratuiti e self-serve, quindi
il modello è PLG nel senso più semplice: si prova senza registrarsi. Il canale
giusto è community e organico, non vendita assistita.

---

## 1. Cannibalizzazione

### 1.1 Mappa post → query primaria (ipotesi)

Le query sono in inglese perché i contenuti sono in inglese. "Hub" indica la
pagina che deve ricevere i link interni del cluster.

| Post | Query/intento primario ipotizzato | Cluster |
| --- | --- | --- |
| compliance/eu-product-compliance-map | eu product compliance 2027 connected products | **Hub di serie** (già dichiarato: "start with the map") |
| compliance/does-the-cra-apply | does the cra apply to my product / cra scope | CRA overview |
| security/cra-field-guide | cra reporting obligations 24 hours (art. 14) | CRA overview |
| security/cra-engineering | cra compliance for engineering teams / evidence pipeline | CRA overview |
| security/cra-annex-i-requirements | cra annex i / essential cybersecurity requirements | CRA overview |
| compliance/cra-glossary | cra definitions / product with digital elements | CRA reference |
| compliance/cra-product-classification | cra important class i / cra product classes | CRA reference |
| compliance/cra-operations | cra compliance process / operating model | CRA ops |
| compliance/cra-costs | cra compliance cost / cra fines | CRA ops |
| compliance/cra-support-period | cra support period five years | CRA reference |
| security/cra-technical-documentation | cra technical documentation annex vii | CRA reference |
| security/cra-secure-updates | cra security updates requirements | CRA reference |
| security/cra-vulnerability-disclosure-policy | cra vulnerability disclosure policy / security.txt | CRA reference |
| security/open-source-cra | cra open source steward | CRA reference |
| security/red-en-18031-to-cra | en 18031 cra transition | Leggi adiacenti |
| security/cra-sbom-requirements | cra sbom requirements / does the cra require an sbom | **Hub SBOM** |
| security/generate-cra-sbom | how to generate sbom for cra (cli, cyclonedx, vex) | SBOM |
| security/sbom-github-actions | sbom github actions | SBOM |
| compliance/hbom-red-machinery-cra | hbom hardware bill of materials | SBOM (lato hardware) |
| compliance/cra-vs-nis2 | cra vs nis2 | Leggi adiacenti |
| compliance/nis2-supplier-requirements | nis2 supplier requirements | Leggi adiacenti |
| compliance/product-liability-directive-software | product liability directive software | Leggi adiacenti |
| compliance/machinery-regulation-cybersecurity | machinery regulation cybersecurity 1.1.9 | Leggi adiacenti |
| compliance/ai-act-connected-products | ai act connected products high-risk | Leggi adiacenti |
| compliance/data-act-access-by-design | data act article 3 access by design | Leggi adiacenti |
| compliance/one-evidence-base | cra ai act gdpr one technical file | Leggi adiacenti |
| engineering/minimum-scalable-product | minimum scalable product | **Hub serie MSP** |
| engineering/finding-the-blocks | domain boundaries building blocks | MSP |
| engineering/protobuf-connect-contracts | protobuf connectrpc contract-first | MSP |
| engineering/compounding-value-of-contracts | contract-first api benefits | MSP |
| engineering/identity-and-authorization-block | deny-by-default authorization interceptor | MSP |
| engineering/audit-log-observability | audit log vs observability / hash-chained audit log | MSP |
| engineering/data-and-privacy-block | protobuf field option pii / crypto-shredding | MSP |
| engineering/secrets-configuration-keys | secrets vs configuration / envelope encryption | MSP |
| engineering/threat-model-the-blocks | stride per rpc / threat model protobuf | MSP |
| engineering/testing-the-blocks | testing tenant isolation rls | MSP |
| engineering/paved-road | ci cd slsa provenance sbom pipeline | MSP |
| engineering/updates-and-lifecycle | firmware update signed manifest / api deprecation policy | MSP |
| engineering/from-blocks-to-platform | monolith to platform strangler | MSP |
| engineering/go-react-connectrpc-single-binary | go embed react vite connectrpc single binary | Standalone (→ Amaro) |
| engineering/hello-world | nessuna (post del sito) | — |

### 1.2 Cluster SBOM: `cra-sbom-requirements`, `generate-cra-sbom`, `sbom-github-actions` (più `cra-engineering`)

**Cosa si sovrappone (dal frontmatter e dal testo):**

- `cra-sbom-requirements`: il `seoTitle` è "…what the law asks **and how to
  meet it**" e la description chiude con "how to build an SBOM that holds
  up". Promette quindi anche un how-to, che è l'intento di
  `generate-cra-sbom`.
- `cra-engineering`: il `seoTitle` è "CRA engineering: Annex I requirements
  **and SBOM**" e c'è un'intera sezione "The SBOM that survives an audit". In
  una sola pagina si sovrappone sia all'hub SBOM sia ad Annex I.
- `generate-cra-sbom` e `sbom-github-actions` hanno intenti distinti
  (riga di comando contro CI). La sovrapposizione è modesta.
- Mancano dei link: `sbom-github-actions` riceve solo 2 link interni (da
  `generate-cra-sbom` e `projects/ward`). L'hub non lo linka e nemmeno
  `paved-road` (la pipeline CI della serie MSP), che è la pagina più vicina
  per tema. Anche la sezione "How to read this series" della mappa non cita
  le due guide pratiche.

**Proposta:**

| Pagina | Query primaria | Ruolo |
| --- | --- | --- |
| cra-sbom-requirements | cra sbom requirements / does the cra require an sbom / bsi tr-03183-2 | **Hub** (cosa dice la legge). Ha già ~15 link interni in entrata ed è la pagina più approfondita. |
| generate-cra-sbom | how to generate a cra sbom (step by step) | Spoke how-to (CLI) |
| sbom-github-actions | sbom github actions | Spoke how-to (CI) |
| cra-engineering | toglie "SBOM" dal `seoTitle` | Rimanda all'hub |

- **Riscritture:** in §4 (handoff). In breve: l'hub smette di promettere il
  "how to", la guida CLI rafforza "step by step" e `cra-engineering` lascia
  la parola SBOM all'hub.
- **Link interni:**
  - hub → `sbom-github-actions` (oggi manca);
  - `paved-road` ↔ `sbom-github-actions` e `generate-cra-sbom`;
  - un link all'hub all'inizio della sezione SBOM di `cra-engineering`;
  - mappa → le due guide pratiche.
- **Fusione: no, per ora.** Gli intenti sono diversi (informativo contro
  how-to) e le pagine hanno tutte meno di sei settimane. Possibile fallback,
  solo se il controllo B qui sotto lo conferma: fondere `sbom-github-actions`
  dentro `generate-cra-sbom` come "Step 5: run it in CI". **Serve un 301**
  da `/blog/security/sbom-github-actions` a
  `/blog/security/generate-cra-sbom#…`. Oggi il sito **non ha un meccanismo
  di redirect per gli URL dei post**: il sito gira su Cloud Run e il server
  Go non legge una mappa di redirect. Il meccanismo arriva con
  `amaro/addons/site` (redirect dal `site-manifest.json`, `redirectFrom` nel
  frontmatter dei post) e con `site check`, che blocca il deploy se un URL
  sparisce senza 301. Vanno anche aggiornati tutti i link interni, incluso
  `content/projects/ward.md`.

**Controlli GSC (Performance → Risultati di ricerca, ultimi 3 mesi):**

- **A, conferma della cannibalizzazione:**
  - Filtro Query → *Regex personalizzata* `sbom`. Apri la scheda **Pagine**.
  - Poi, per ognuna delle prime 10 query: Query → *esatta*, scheda
    **Pagine**.
  - *Confermata* se per la stessa query esatta ≥2 URL del cluster hanno
    impressioni ≥10 ciascuno. La soglia è una stima, perché i volumi sono
    piccoli.
  - *Smentita* se per ogni query un solo URL ha ≥80% delle impressioni.
  - Sotto 10 impressioni per URL: **dati insufficienti, nessuna azione**.
- **B, alternanza di URL (solo se A è confermata):**
  - Query esatta = la query condivisa. Filtro Pagina = URL 1, poi URL 2.
  - Guarda il grafico giornaliero di posizione e impressioni.
  - *Confermata* se i giorni con impressioni si alternano tra i due URL,
    cioè Google non sa quale scegliere. È l'unico caso in cui ha senso la
    fusione con 301.
- **C, `cra-engineering`:** filtro Pagina = `/blog/security/cra-engineering`,
  scheda Query. Se compaiono query con `sbom` o `annex i` tra le prime 5 per
  impressioni, il nuovo `seoTitle` è giustificato. Ricontrolla dopo 4
  settimane: quelle query dovrebbero spostarsi sull'hub o su `annex-i`.

### 1.3 Cluster CRA overview: `cra-field-guide`, `cra-engineering`, `cra-annex-i-requirements`, `does-the-cra-apply`

**Cosa si sovrappone:**

- `cra-field-guide`: il `seoTitle` "Cyber Resilience Act guide: reporting,
  evidence" punta al termine generico "cyber resilience act guide". Con un
  dominio giovane è difficilmente vincibile, e il contenuto riguarda soprattutto
  l'Art. 14 (24h/72h, ENISA Single Reporting Platform).
- `cra-engineering` contiene "Annex I as a requirements table" e ha "Annex I
  requirements" nel `seoTitle`: compete con `cra-annex-i-requirements`. Nella
  sua sezione "Read next" **non linka** `cra-annex-i-requirements`.
- Lo stesso intento ("CRA 90-day plan") ha tre sezioni:
  - "What I would do in the next 90 days" in `cra-field-guide`;
  - la stessa sezione in `cra-engineering`;
  - "The 90-day operating plan" in `cra-operations`.

  C'è anche sovrapposizione sul "reporting rota" tra `cra-field-guide` e
  `cra-operations`.
- `does-the-cra-apply` è già ben differenziato sullo scope. Riceve però solo 5
  link interni, e né `cra-field-guide` né `cra-annex-i` lo linkano.

**Proposta:**

| Pagina | Query primaria | Ruolo |
| --- | --- | --- |
| eu-product-compliance-map | eu product compliance (termine generico di serie) | **Hub** di serie, già dichiarato in ogni post |
| does-the-cra-apply | does the cra apply / cra scope | Ingresso del percorso CRA (passo 1) |
| cra-annex-i-requirements | cra annex i / essential cybersecurity requirements | Riferimento (passo 3) |
| cra-field-guide | cra reporting obligations / 24-hour early warning | Spoke "già in vigore" |
| cra-engineering | cra for engineering teams / evidence pipeline / technical file as build output | Spoke per CTO e team di sviluppo |

- **Hub:** di default resta la mappa. Nella sezione "How to read this series"
  si aggiunge un **percorso CRA in ordine**:
  1. scope (`does-the-cra-apply`);
  2. classificazione;
  3. Annex I;
  4. SBOM;
  5. reporting (`cra-field-guide`);
  6. documentazione tecnica.

  **Variante condizionale:** se il controllo D mostra che `cra-field-guide` ha
  già trazione sul termine generico, tienilo come hub CRA. In quel caso
  mantieni un `seoTitle` generico e il percorso CRA va lì invece che nella
  mappa.
- **Link interni:**
  - `cra-engineering` → `cra-annex-i-requirements`, in "Read next" e
    all'inizio di "Annex I as a requirements table";
  - `cra-field-guide` → `does-the-cra-apply` e
    `cra-vulnerability-disclosure-policy`, che è il pezzo pubblico del
    reporting;
  - `does-the-cra-apply` → `cra-annex-i-requirements`, il passo dopo la
    classificazione.
- **Fusione: no.** Le profondità sono diverse: tabella riassuntiva contro
  spiegazione punto per punto. Fallback condizionale, solo dopo il controllo
  F: fondere le tre sezioni "90 giorni" in `cra-operations`, che è il loro
  posto logico, e lasciare negli altri due post un paragrafo con link. È una
  modifica di contenuto, non una fusione di URL, quindi **non serve un 301**.
  Una fusione vera, per esempio `cra-field-guide` dentro `cra-operations`,
  richiederebbe un 301 con lo stesso problema di infrastruttura descritto in
  1.2. Non la raccomando.

**Controlli GSC:**

- **D, il termine generico:**
  - Filtro Pagina = `/blog/security/cra-field-guide`, scheda Query.
  - Poi filtro Query regex
    `^(the )?(eu )?cyber resilience act( guide| explained| summary)?$`.
  - Se l'URL ha impressioni con posizione media ≤20: **variante
    condizionale**, cioè hub = `cra-field-guide` e `seoTitle` generico
    invariato.
  - Altrimenti: nuovo `seoTitle` sul reporting.
- **E, Annex I conteso:**
  - Query regex `annex i|annex 1|essential (cyber)?security requirements`,
    scheda Pagine.
  - Cannibalizzazione *confermata* se `cra-engineering` e
    `cra-annex-i-requirements` hanno entrambe ≥10 impressioni su una stessa
    query esatta.
- **F, piano a 90 giorni:**
  - Query regex `90.day|roadmap|plan|checklist` insieme a `cra`, scheda
    Pagine.
  - Se ≥2 dei tre URL compaiono sulla stessa query: consolidare in
    `cra-operations`.
  - Se nessuno compare: lasciare stare, non c'è domanda da contendersi.
- **G, scope:**
  - Query regex `apply|scope|in scope|saas|app`, scheda Pagine.
  - `does-the-cra-apply` dovrebbe avere ≥80% delle impressioni. Se le
    prende `cra-glossary` (che definisce "product with digital elements"),
    aggiungi nel glossario un link all'inizio verso `does-the-cra-apply`.

### 1.4 Sovrapposizioni minori (solo link, nessuna riscrittura)

| Coppia | Divisione | Azione | Controllo GSC |
| --- | --- | --- | --- |
| cra-costs ↔ cra-support-period | "cra compliance cost" / "cra support period" | Già collegate. Nessuna azione finché GSC non lo richiede. | Query regex `support period`: se compare `cra-costs`, togliere "what it costs to promise" dalla description di support-period |
| cra-secure-updates ↔ engineering/updates-and-lifecycle | requisito legale / implementazione | Link reciproco (verificare che esista) | Query regex `update` → Pagine |
| compounding-value-of-contracts ↔ protobuf-connect-contracts | "why contract-first" / "protobuf + connectrpc how" | Nessuna | Query regex `protobuf|connectrpc|contract` → Pagine |
| cra-field-guide ↔ cra-operations (reporting rota) | obbligo / organizzazione del turno | Coperto da F | Query regex `report|24.hour|early warning` → Pagine |

---

## 2. Cadenza di pubblicazione

**Regola** (da applicare dal 2027-01-04):

1. **Massimo 1 post nuovo a settimana, un giorno fisso.** Per le prime 6
   settimane la priorità è la distribuzione (§3), non nuovi post. Motivo: con
   l'autorità come vincolo, un post in più aggiunge poco (§0). Un post
   distribuito porta link, e i link sono ciò che alza il tetto.
2. **`updated` solo per revisioni sostanziali.** È ciò che dice lo schema
   (`apps/www/content-collections.ts`: "Last substantive revision; becomes
   dateModified and the feed's updated"):
   - una correzione normativa conta come sostanziale;
   - un cambio di titolo, description o link interni no.
   - Al massimo 2 aggiornamenti di `updated` a settimana, mai in blocco.
   - Il 2026-12-16 ne sono stati aggiornati 4 lo stesso giorno
     (`cra-engineering`, `cra-sbom-requirements`, `open-source-cra`,
     `sbom-github-actions`). Non va ripetuto.
   - `sbom-github-actions` ha `updated` = `date`: il campo non aggiunge nulla
     e si può rimuovere.
3. **Le riscritture di metadati in §4 vanno in un solo deploy datato**, poi
   4 settimane senza toccare quelle pagine. Altrimenti in GSC non si capisce
   quale cambiamento abbia prodotto quale effetto (vedi 3.6).
4. **Pubblicare sulle scadenze vere, mai su scadenze inventate.** Date
   verificate nei post stessi:
   - Machinery Regulation, 20 gennaio 2027
     (`machinery-regulation-cybersecurity`): da distribuire nella prima metà
     di gennaio;
   - regole di prodotto CRA, 11 dicembre 2027;
   - passaggio RED → CRA, 11 dicembre 2027.

**Backlog dei nuovi post.** Le lacune sono evidenti dai titoli esistenti. I
punteggi sono **ICE da lavagna**: stime mie, non dati. Non esistono dati di
reach, quindi RICE non è applicabile.

| # | Post proposto | Lacuna colmata | I | C | E | ICE |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | VEX explained: OpenVEX vs CycloneDX VEX vs CSAF for the CRA | Spoke SBOM. Ward produce tutti e tre i formati. `cra-engineering` ne accenna solo | 7 | 6 | 8 | 7,0 |
| 2 | The CRA risk assessment (Art. 13): what to write and how to keep it current | Annex I si applica "on the basis of the risk assessment", ma non c'è un post dedicato | 8 | 6 | 6 | 6,7 |
| 3 | SBOM for firmware: from Zephyr/Yocto builds to a CRA SBOM | Pubblico embedded. È la base del guest post per Interrupt (§3) | 7 | 5 | 5 | 5,7 |
| 4 | EU declaration of conformity and CE marking under the CRA | Manca l'ultimo anello del percorso CRA | 6 | 6 | 6 | 6,0 |
| 5 | CRA harmonised standards status (EN 40000 series) | Argomento che cambia nel tempo. Va aggiornato solo quando cambia lo stato reale | 6 | 5 | 7 | 6,0 |
| 6 | Amaro tutorial: a ConnectRPC + React app in one binary with Amaro | Amaro ha solo la pagina progetto e 2 menzioni nel blog | 5 | 6 | 7 | 6,0 |

Ordine consigliato: 1 → 2 → 4 → 5 → 3 → 6. Il 3 viene dopo perché nasce come
guest post esterno.

---

## 3. Distribuzione e backlink

Regole per tutti i canali:

- Ogni link porta a una **pagina hub o a una guida specifica**, mai alla home.
- Niente richieste di upvote.
- Nessun testo pubblicato da agenti: qui ci sono solo bozze e indicazioni,
  pubblica Bernardo.

### 3.1 Ward: README del repo e GitHub (il loop misurabile)

- **README di `bernardoforcillo/ward`:** sezione "Guides" con le tre guide e
  UTM (§3.6):
  - `generate-cra-sbom`;
  - `sbom-github-actions`;
  - `cra-sbom-requirements`.
- **Metadati del repo:** campo "Website" → `/projects/ward`. Topic: `sbom`,
  `cyclonedx`, `spdx`, `vex`, `cyber-resilience-act`,
  `vulnerability-scanner`.
- **Descrizione nel GitHub Marketplace della Action** "Ward SBOM
  vulnerability scan" (URL in `content/projects/ward.md`): un link a
  `sbom-github-actions`.
- **Note di rilascio:** a ogni release, una riga "Guide:" che punta alla
  guida pertinente.
- **Listing di settore (backlink a repo o sito):**
  - CycloneDX Tool Center: si entra con una PR o una issue sul repository del
    Tool Center (https://cyclonedx.org/tool-center/). Criteri: pertinenza a
    generazione o analisi di SBOM, metadati aggiornati.
  - awesomeSBOM/awesome-sbom, lista curata su GitHub:
    https://github.com/awesomeSBOM/awesome-sbom. Il canale è una PR.
  - Slack di CycloneDX e mailing list (https://cyclonedx.org/participate):
    da usare per partecipare alle discussioni, non per annunci.
- **Amaro:** stesso trattamento per README e topic. Altri listing Go, per
  esempio awesome-go: **criteri di ammissione non verificati**, controllare
  prima di proporre.

### 3.2 LinkedIn (pubblico compliance e prodotto: CISO, product compliance, manifattura italiana)

Un post a settimana. Testo nativo di 5–8 righe con *una* tesi presa dal post
e il link. In italiano per la rete italiana, nei post con un aggancio
nazionale (ACN, decreto PLD); in inglese gli altri.

| Settimana | Post | Gancio (vero, preso dal post) |
| --- | --- | --- |
| 2027-01-04 | machinery-regulation-cybersecurity | Si applica dal 20 gennaio 2027 |
| 2027-01-11 | does-the-cra-apply | Cinque domande decidono lo scope |
| 2027-01-18 | cra-sbom-requirements | "EN 18031 does not require an SBOM" |
| 2027-01-25 | nis2-supplier-requirements (IT) | Questionari fornitori e regole ACN |
| 2027-02-01 | product-liability-directive-software (IT) | In vigore dal 9 dicembre 2026, decreto italiano |
| 2027-02-08 | cra-costs | Il periodo di supporto come promessa con un prezzo |

### 3.3 Hacker News e Lobsters (serie engineering e Ward)

- **Show HN: Ward.** È idoneo: software che si prova senza registrazione. Le
  regole escludono i blog post dalla Show HN e vietano di chiedere voti
  (https://news.ycombinator.com/showhn.html). Il link va al repo o a
  `/projects/ward`. Il primo commento di Bernardo spiega il contesto CRA e
  linka `generate-cra-sbom`.
- **Submission normali** (blog post, una ogni 2 settimane al massimo):
  1. `minimum-scalable-product` (tesi);
  2. `go-react-connectrpc-single-binary` (how-to concreto);
  3. `threat-model-the-blocks`.
- **Lobsters:** l'accesso è solo su invito, i nuovi utenti non possono fare
  self-promo per 70 giorni e la self-promo deve restare sotto un quarto dei
  propri contributi (https://lobste.rs/about). **Usalo solo se esiste già un
  account maturo e attivo.** Altrimenti saltalo: non è un canale da aprire
  per promuovere.
- Niente UTM sui link per HN e Lobsters: è contrario alle norme della
  community, e il referrer basta.

### 3.4 Comunità OpenSSF, CRA ed embedded (nodi di distribuzione, prima contribuire)

- **OpenSSF Global Cyber Policy Working Group:** è aperto anche a chi non è
  membro LF e ha la SIG *CRA Tooling+Process+Formats*
  (https://openssf.org/?p=7497,
  https://openssf.org/blog/2025/09/11/open-source-friday-with-openssf-global-cyber-policy-working-group/).
  - Partecipare alle call della SIG Tooling.
  - Proporre Ward come caso concreto di profili CRA/BSI.
  - Risorse CRA del gruppo, dove linkare quando è pertinente:
    https://policy.openssf.org/.
  - Il gruppo che cura l'SBOM Landscape (SBOM Everywhere SIG,
    https://openssf.org/?p=7829) è un possibile listing per Ward.
  - Perché il nodo partecipa: gli serve tooling reale da mappare sui profili.
- **OpenSSF blog:** pubblica guest post sul blog policy
  (https://openssf.org/policy/page/2/). Proposta: un pezzo originale dal
  taglio di `open-source-cra`, cioè il manutentore contro il produttore che
  integra.
- **Eclipse Open Regulatory Compliance WG:** si occupa per primo del CRA e ha
  una mailing list pubblica
  (https://projects.eclipse.org/working-group/eclipse-open-regulatory-compliance-working-group,
  https://www.eclipse.org/workinggroups/open-regulatory-compliance-charter.php).
  - Il charter prevede una classe *Guest*, ma i Participant devono essere
    membri Eclipse.
  - Partecipare alla lista, rispondere con link solo quando la domanda
    combacia con una guida.
- **Interrupt** (blog e community embedded, ora gestito dal team nRF Cloud di
  Nordic Semiconductor): "We accept contributions from anyone, provided they
  are related to embedded systems" (https://interrupt.nordicsemi.com/about).
  - **Guest post:** "Secure firmware updates under the CRA". Si ricava da
    `cra-secure-updates` e `updates-and-lifecycle`, con testo originale e
    link verso queste due pagine e `red-en-18031-to-cra`.
  - Poi il backlog #3 (SBOM per firmware).
- **Italia:** sono dei moltiplicatori, non dei media.
  - Assolombarda organizza convegni CRA/NIS2 (Milano, 28 ottobre 2026, con
    ACN, Politecnico di Milano e Cyber 4.0) e ha una guida CRA
    (https://www.assolombarda.it/servizi/industria-innovazione-e-qualita/informazioni/guida-al-cyber-resilience-act).
    Proporsi come relatore o contributore tecnico per il 2027.
  - Clusit presenta il suo Rapporto al Security Summit di Milano (marzo).
    **Call 2027 non verificata.**

### 3.5 Newsletter e guest post

**Nota onesta:** non ho trovato una newsletter attiva dedicata al CRA. Le
ricerche rimandano alle newsletter di fondazioni come OpenSSF, LF ed Eclipse
(https://newsroom.eclipse.org/node/43445). Le opzioni reali:

| Newsletter | Post da proporre | Modalità di submission |
| --- | --- | --- |
| This Week in Rust | Ward (è in Rust): rilascio + `generate-cra-sbom` | PR sul draft del repo `rust-lang/this-week-in-rust` (README del repo). Va dichiarato se il testo è scritto da un LLM |
| tl;dr sec (Clint Gibler) | `cra-sbom-requirements`, `threat-model-the-blocks` | **Non verificata**. Contatto diretto tramite i canali pubblici (https://tldrsec.com) |
| OpenChain newsletter (mensile, compliance di licenze e sicurezza nella supply chain OSS) | `cra-sbom-requirements`, `open-source-cra` | Non verificata (https://openchainproject.org) |
| Golang Weekly (curata da Peter Cooper) | `go-react-connectrpc-single-binary`, Amaro | **Non verificata** (https://golangweekly.com) |
| ReversingLabs, newsletter settimanale supply chain | `cra-sbom-requirements` | Non verificata |

**Testate italiane per guest post, in italiano:** Cybersecurity360 e Agenda
Digitale seguono molto il CRA
(https://www.cybersecurity360.it/tag/cyber-resilience-act/,
https://www.agendadigitale.eu/sicurezza/cyber-resilience-act-in-italia-obblighi-scadenze-e-sanzioni-per-le-imprese/).
**Non ho verificato se accettano contributi esterni.** Proposta: un pezzo
originale sul reporting a 24 ore, sulla vigilanza ACN e sull'SBOM, con link a
`cra-field-guide` e `cra-sbom-requirements`.

Regola per ogni guest post: testo originale, non un duplicato del post. Un
link contestuale verso l'hub del cluster e uno verso la guida specifica.

### 3.6 Misurazione

**GSC, ogni lunedì** (confronto ultimi 28 giorni con i 28 precedenti; i dati
hanno ~2–3 giorni di ritardo). Ogni settimana si annotano in una tabella i
valori di 1, 2 e 4:

1. **Cluster:** filtro Pagina regex, poi clic, impressioni, CTR e posizione:
   - SBOM: `/blog/security/(cra-sbom-requirements|generate-cra-sbom|sbom-github-actions)`;
   - CRA overview: `/blog/(security/(cra-field-guide|cra-engineering|cra-annex-i-requirements)|compliance/does-the-cra-apply)`;
   - MSP: `/blog/engineering/`.
2. **Le prime 5 query** per ciascuna delle 7 pagine dei cluster in §1. Sono
   la base per i controlli A–G.
3. **Dispositivo:** posizione mobile contro desktop sugli stessi filtri. Se
   il divario supera ~3 posizioni, aprire una verifica su Core Web Vitals e
   resa mobile (fuori da questo documento).
4. **Indicizzazione** (report Pagine): numero di URL in "Scansionata/Rilevata
   – attualmente non indicizzata". Confrontalo con i 40 post del repo:
   spiega anche il "34" del brief.
5. **Link** (report Link → siti che linkano di più): nuovi domini dopo ogni
   azione del §3. È la metrica del loop: ci dice se `k` è diverso da zero.
6. **Attribuzione delle modifiche:** registrare data e file di ogni deploy
   di metadati nella tabella "Registro modifiche" qui sotto. Non giudicare
   una riscrittura prima di 4 settimane: è un rilascio, non un A/B test. Con
   ~750 impressioni al mese un test SEO randomizzato non ha potenza
   statistica.
7. **Stagionalità:** il periodo 24/12–6/1 deprime il traffico B2B, quindi va
   escluso dai confronti.

**UTM**, coerenti con `apps/www/src/lib/analytics.ts`, dove gli eventi sono in
snake_case e `content_slug` e `content_category` derivano dal percorso:

| Parametro | Convenzione | Esempi |
| --- | --- | --- |
| `utm_source` | piattaforma, minuscolo | `linkedin`, `github`, `this-week-in-rust`, `tldrsec`, `interrupt`, `openssf` |
| `utm_medium` | uno tra `social`, `readme`, `release-notes`, `newsletter`, `guest-post`, `community` | |
| `utm_campaign` | cluster o lancio, kebab-case come gli slug | `sbom-cluster`, `cra-overview`, `msp-series`, `ward-show-hn` |
| `utm_content` | posizione del link, kebab-case | `readme-guides`, `release-v0-3-3`, `first-comment` |

- Esempio:
  `https://bernardoforcillo.com/blog/security/generate-cra-sbom?utm_source=github&utm_medium=readme&utm_campaign=sbom-cluster&utm_content=readme-guides`.
- **Niente UTM sui link interni** né sui link per HN e Lobsters.
- **I canonical non vengono duplicati:** il canonical deriva dal path
  (`src/lib/seo/page-head.ts`), quindi i parametri di query non creano
  duplicati.
- **Gap di misurazione:**
  - PostHog e GA4 partono solo dopo il consenso, quindi le UTM si registrano
    solo per chi accetta nella pagina di atterraggio. Chi naviga prima di
    accettare perde l'URL con le UTM.
  - Non conservare le UTM prima del consenso: sarebbe memorizzazione prima
    del consenso, e il sito è rivolto all'UE (PostHog EU cloud, banner di
    consenso). La sottostima va accettata.
  - Per conferma, usare i referrer e i clic GSC.
  - Da verificare in PostHog: che `utm_*` compaiano come proprietà su
    `$pageview`. È il comportamento di default di posthog-js, ma non l'ho
    verificato su questo progetto.

**Registro modifiche** (da compilare):

| Data deploy | File | Modifica | Controllo GSC da rifare il |
| --- | --- | --- | --- |
| — | — | — | — |

---

## 4. Implementation handoff (non applicato)

Tutti i percorsi sono relativi a `apps/www/content/blog/`. Le modifiche ai
metadati **non** aggiornano `updated` (§2, regola 2). Tutti i `seoTitle`
restano sotto 70 caratteri (`content-collections.ts`, `max(70)`) e tutte le
description sotto ~155. Un solo deploy, data registrata nel "Registro
modifiche".

**Cluster SBOM**

- [ ] `security/cra-sbom-requirements.md`
  - `seoTitle:` → `'CRA SBOM requirements: Annex I, BSI TR-03183-2 and who sees it'`
  - `description:` → `'Does the CRA require an SBOM? Yes: what Annex I asks, who can see it, and how BSI TR-03183-2, CISA 2026 and EN 40000-1-3 go further than the law.'`
  - "Read next": aggiungere come secondo punto
    `- [SBOM and dependency scanning in GitHub Actions](/blog/security/sbom-github-actions), to produce one on every release.`
- [ ] `security/generate-cra-sbom.md`
  - `seoTitle:` → `'How to generate a CRA SBOM, step by step: CycloneDX, SPDX, VEX'`
  - `description:` → `'Four steps from lockfile to signed SBOM: CycloneDX or SPDX output, a CRA and BSI TR-03183-2 profile check, VEX triage and an Ed25519 signature.'`
- [ ] `security/sbom-github-actions.md`
  - titolo e description invariati;
  - rimuovere `updated: 2026-12-16`, che è uguale a `date`;
  - "Read next": aggiungere
    `- [The paved road](/blog/engineering/paved-road), for SBOM and signing as one platform pipeline.`
- [ ] `engineering/paved-road.md`: nella frase della riga ~395 ("The [SBOM
  article](/blog/security/cra-sbom-requirements) covers what the…") aggiungere
  dopo il periodo:
  `For the commands, see [how to generate a CRA SBOM](/blog/security/generate-cra-sbom) and [the GitHub Actions setup](/blog/security/sbom-github-actions).`
- [ ] `compliance/eu-product-compliance-map.md`, sezione "How to read this
  series", punto SBOM (righe ~318–320): aggiungere
  `Hands-on: [generate a CRA SBOM](/blog/security/generate-cra-sbom) and [run it in GitHub Actions](/blog/security/sbom-github-actions).`

**Cluster CRA overview**

- [ ] `security/cra-engineering.md`
  - `title:` → `'Engineering for the Cyber Resilience Act: from Annex I to an evidence pipeline'`
  - `seoTitle:` → `'CRA for engineering teams: evidence pipeline and technical file'`
  - `description:` → `'The CRA as engineering work: Annex I as tested requirements, the cloud back end in scope, updates as a feature and the technical file as a build output.'`
  - sotto `## Annex I as a requirements table`, prima frase nuova:
    `For each requirement in plain words, see [CRA Annex I explained](/blog/security/cra-annex-i-requirements); this section turns them into engineering work.`
  - sotto `## The SBOM that survives an audit`, prima frase nuova:
    `The legal detail is in [CRA SBOM requirements](/blog/security/cra-sbom-requirements); this section covers what makes it hold up in a build.`
  - "Read next": aggiungere
    `- [CRA Annex I explained](/blog/security/cra-annex-i-requirements), every requirement one by one.`
- [ ] `security/cra-field-guide.md`, **solo se il controllo D è negativo**:
  - `seoTitle:` → `'CRA reporting obligations: 24-hour early warning and evidence'`
  - `description` invariata, perché è già centrata sul reporting.
  - "Read next" (in ogni caso): aggiungere
    `- [Does the CRA apply to my product?](/blog/compliance/does-the-cra-apply), the scope in five questions.`
    e
    `- [Coordinated vulnerability disclosure under the CRA](/blog/security/cra-vulnerability-disclosure-policy), the public side of reporting.`
- [ ] `security/cra-annex-i-requirements.md`
  - `seoTitle:` → `'CRA Annex I: essential cybersecurity requirements, explained'`
  - `description:` → `'CRA essential cybersecurity requirements in plain words: the 13 product properties of Part I, the 8 duties of Part II, and the evidence for each.'`
- [ ] `compliance/does-the-cra-apply.md`
  - titolo invariato;
  - "Read next": aggiungere dopo la classificazione
    `- [CRA Annex I explained](/blog/security/cra-annex-i-requirements), what an in-scope product must meet.`
- [ ] `compliance/eu-product-compliance-map.md`: in "How to read this series",
  prima dell'elenco, aggiungere un blocco "If you are starting on the CRA,
  read in this order:":
  1. `does-the-cra-apply`
  2. `cra-product-classification`
  3. `cra-annex-i-requirements`
  4. `cra-sbom-requirements`
  5. `cra-field-guide`
  6. `cra-technical-documentation`

  Variante condizionale: se il controllo D è positivo, il blocco va in
  `cra-field-guide` e la mappa lo linka.

**Fuori dai contenuti (solo se un controllo B conferma una fusione)**

- [ ] Redirect 301 per URL di post ritirati: oggi non esiste. Arriva con la
  migrazione ad `amaro/addons/site` (`redirectFrom` nel frontmatter del post
  che sostituisce quello ritirato). Poi rimozione del file `.md`,
  aggiornamento dei link interni (incluso `content/projects/ward.md`) e
  verifica che la sitemap escluda il vecchio URL.

**Repo esterni (fuori da questo repository, li esegue Bernardo)**

- [ ] README di Ward: sezione "Guides" con i 3 link e UTM `utm_source=github&utm_medium=readme&utm_campaign=sbom-cluster&utm_content=readme-guides`. Topic del repo come in §3.1.
- [ ] PR al CycloneDX Tool Center e ad awesomeSBOM/awesome-sbom.

---

## Fonti

- Frontmatter, testo e link interni di tutti i file in `apps/www/content/blog/**` e `apps/www/content/projects/{ward,amaro}.md` (letti in questa sessione).
- Schema dei contenuti: `apps/www/content-collections.ts`. Analytics: `apps/www/src/lib/analytics.ts`. Canonical: `apps/www/src/lib/seo/page-head.ts`. Middleware: `kubernetes/main/www/ingress.yaml`.
- AARRR (Dave McClure, 2007); RARRA (Thomas Petit e Gabor Papp); North Star Metric (Sean Ellis, Amplitude); ICE (Ellis e Brown, *Hacking Growth*, 2017); equazione dello stock: `skills/growth/references/foundations/loops-and-saturation.md`.
- Show HN: https://news.ycombinator.com/showhn.html · Lobsters: https://lobste.rs/about
- OpenSSF: https://openssf.org/?p=7497 · https://policy.openssf.org/ · https://openssf.org/?p=7829 · https://openssf.org/policy/page/2/
- Eclipse ORC: https://projects.eclipse.org/working-group/eclipse-open-regulatory-compliance-working-group · https://www.eclipse.org/workinggroups/open-regulatory-compliance-charter.php · https://newsroom.eclipse.org/node/43445
- CycloneDX: https://cyclonedx.org/tool-center/ · https://cyclonedx.org/participate · awesome-sbom: https://github.com/awesomeSBOM/awesome-sbom
- Interrupt: https://interrupt.nordicsemi.com/about
- This Week in Rust: https://cdn.jsdelivr.net/gh/rust-lang/this-week-in-rust@main/README.md · tl;dr sec: https://tldrsec.com · Golang Weekly: https://golangweekly.com · OpenChain: https://openchainproject.org
- Italia: https://www.assolombarda.it/servizi/industria-innovazione-e-qualita/informazioni/guida-al-cyber-resilience-act · https://www.cybersecurity360.it/tag/cyber-resilience-act/ · https://www.agendadigitale.eu/sicurezza/cyber-resilience-act-in-italia-obblighi-scadenze-e-sanzioni-per-le-imprese/
