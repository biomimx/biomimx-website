# BiomimX website: prova del nuovo sito

Prova del rifacimento di [biomimx.com](https://www.biomimx.com) come sito statico generato con [Astro](https://astro.build). Il sito pubblicato è solo HTML, CSS e pochissimo JavaScript: niente database, niente PHP, niente plugin.

**È una prova, non il sito definitivo.** Il sito attuale su biomimx.com non viene toccato. Tutte le pagine della prova chiedono ai motori di ricerca di non indicizzarle.

## Cosa c'è nel sito

Tutte le pagine pubbliche del sito attuale sono state portate qui, con i testi e le immagini reali. Nessuna voce di menu porta più al vecchio sito.

| Sezione | Indirizzi | Contenuto |
|---|---|---|
| Home | `/` | Cosa fa BiomimX, loghi clienti, due percorsi con pari peso (servizi e prodotti), numeri, modelli, applicazioni, pubblicazioni, contesto normativo, ultime notizie |
| Services | `/services/`, `/services/partnerships/`, `/services/custom-models/` | Le tre pagine "4 Pharma" (Profile, Expand, Explore) e i casi di studio |
| Products | `/products/`, `/products/support/`, `/request-a-quote/` | uBeat® Platform, uBoX Pro, offerta, manuali, modulo per il preventivo |
| Models | `/models/`, `/models/uheart/`, `/models/uknee/`, `/models/ugut/`, `/models/uscar/` | I quattro modelli e la pipeline dei modelli in sviluppo |
| Applications | `/applications/` e quattro pagine | Safety and toxicology, Efficacy in diseases, Advanced therapies, Microbiome |
| Technology | `/technology/` | La tecnologia uBeat® |
| Resources | `/resources/`, `/publications/`, `/posters/` | 12 pubblicazioni, 22 poster in PDF, manuali |
| Company | `/company/`, `/company/team/`, `/company/partners/`, `/company/funding/`, `/company/awards/` | Storia, team, partner e clienti, progetti finanziati, premi |
| News | `/news/` | 111 notizie dal 2016 al 2026, ognuna con la sua pagina |
| Contatti | `/contact/` | Modulo "Talk to a scientist" per i servizi |
| Note legali | `/cookie-policy/` | Cookie policy riscritta su ciò che questo sito fa davvero; bozza da far approvare (vedi sotto) |

I due moduli (`/contact/` e `/request-a-quote/`) sul sito di prova **non sono collegati**: non inviano nulla e lo dicono a chi li compila. Il programma per spedirli è descritto in [Moduli di contatto](#moduli-di-contatto).

I vecchi indirizzi (per esempio `/uknee/`, `/profile/`, `/team/`) portano alla pagina nuova: l'elenco è in `src/data/redirects.json`. Non sono state portate l'area di login e registrazione, la pagina di reimpostazione della password e il vecchio questionario.

## Come si aggiorna il contenuto

Il contenuto che cambia spesso è separato dalla grafica. Si modifica in due modi, e in entrambi il sito si aggiorna da solo dopo circa un minuto:

- **dal pannello di modifica**, con moduli da compilare: è il modo pensato per chi non usa GitHub. Vedere [Pannello di modifica](#pannello-di-modifica) e la [guida per chi aggiorna il sito](docs/guida-editor.md);
- **dai file**, anche dal sito di GitHub senza installare nulla: aprire il file, premere la matita, salvare ("Commit changes"). Il resto di questa sezione descrive i file.

### Aggiungere una notizia

Creare un file in `src/content/news/` con nome `AAAA-MM-GG-titolo-breve.md`:

```markdown
---
title: "Titolo della notizia"
date: 2027-01-15
category: event        # press, publication, event, regulatory, company
summary: "Una o due frasi, massimo 220 caratteri. Compaiono nell'elenco e su Google."
---

Testo della notizia, in Markdown.
```

Campi facoltativi: `endDate` (eventi di più giorni), `dateLabel` (testo da mostrare al posto della data), `cover` e `gallery` (immagini, da mettere in `src/assets/news/`), `links` (pulsanti).

La notizia compare da sola nell'elenco, nella sua pagina e, se è tra le ultime tre, in home. Le notizie di tipo `company` (auguri, team building, offerte di lavoro) restano nell'elenco ma non occupano un posto in home.

### Aggiungere una pubblicazione

Aggiungere una voce in `src/data/publications.yaml`:

```yaml
- id: nome-breve-2027
  title: "Titolo dell'articolo"
  authors: "Cognome N., Cognome N."
  journal: "Nome della rivista"
  date: "2027-01"
  doi: "10.xxxx/xxxxx"
  models: [uheart]      # uheart, uknee, ugut, uscar, livheart
  featured: true        # facoltativo: la mostra in home
```

Compare nell'elenco, nel conteggio in home e nella pagina del modello collegato.

### Team, partner, premi, poster, progetti finanziati

Ogni elemento è un file a sé in una cartella di `src/content/`. Per aggiungerne uno si copia un file esistente della stessa cartella e si cambiano i campi.

| Cosa | Cartella | Campi principali |
|---|---|---|
| Persona del team | `src/content/team/` (`.md`) | `name`, `role`, `group` (`team`, `advisors`, `collaborators`, `alumni`, `interns`), `order`, `photo`, `linkedin`, `blurb`; il testo sotto l'intestazione è la biografia lunga |
| Partner o cliente | `src/content/partners/` (`.yaml`) | `name`, `group` (`scientific`, `commercial`, `clients`, `affiliations`), `order`, `logo`, `url` |
| Premio | `src/content/awards/` (`.md`) | `title`, `date`, `dateLabel` (la data come va mostrata), `image` |
| Poster | `src/content/posters/` (`.yaml`) | `code`, `title`, `model`, `pdf` (il file va in `public/files/posters/`), `thumbnail`, `event`, `year` |
| Progetto finanziato | `src/content/funding/` (`.md`) | `title`, `subtitle`, `status` (`active` o `past`), `order`, `agency`, `scheme`, `url`, `logos` |

Le immagini vanno nella cartella con lo stesso nome dentro `src/assets/` (per esempio `src/assets/team/`). I clienti (`group: clients`) sono anche i loghi mostrati in home, in Services e in Products.

### Modelli, applicazioni, pipeline

- `src/content/models/`: un file per modello. uKnee, uGut e uScar sono composti per intero dai campi del file (`overview`, `advantages`, `sections`); uHeart ha una pagina scritta a mano in `src/pages/models/uheart.astro` e dal file prende solo nome, riassunto e immagini.
- `src/content/applications/`: un file per applicazione (`challenge`, `solution`, `cases`, `advantages`).
- `src/data/pipeline.yaml`: i modelli in sviluppo e il loro avanzamento da 0 a 100 (`0` Ideation, `30` Proof of concept, `65` Experimental validation, `100` Ready).

Nei campi di testo si può usare il Markdown. I link interni si scrivono a partire da `/`, per esempio `[uHeart](/models/uheart/)`.

Se un campo obbligatorio manca o è scritto male, la pubblicazione del sito si ferma con un messaggio che indica il file e il campo, e resta online la versione precedente.

## Pannello di modifica

Il pannello è [Pages CMS](https://pagescms.org) nella versione ospitata su [app.pagescms.org](https://app.pagescms.org), piano gratuito. Non aggiunge nulla al sito pubblicato: legge e scrive gli stessi file descritti sopra, e ogni salvataggio è un commit nel repository. Chi scrive i contenuti entra con il proprio indirizzo email, senza account GitHub. Tutte le persone invitate hanno lo stesso accesso.

Da fare una volta sola, da chi possiede il repository:

1. Entrare in [app.pagescms.org](https://app.pagescms.org) con **"Sign in with GitHub"**.
2. Installare l'app GitHub di Pages CMS scegliendo **solo** il repository `biomimx-website`.
3. Aprire il sito nel pannello e invitare le persone da **"Collaborators"**.

Il file `.pages.yml` descrive i moduli: quali sezioni compaiono, quali campi, quali sono obbligatori, in quale cartella vanno le immagini. Il pannello mostra solo contenuti: news, pubblicazioni, poster, team, partner, finanziamenti, premi, pipeline, testi dei modelli e delle applicazioni. Pagine, grafica, menu e cookie policy non sono modificabili da lì.

Regole per chi modifica `.pages.yml` o lo schema dei contenuti in `src/content.config.ts`:

- **I due file vanno tenuti allineati.** Un campo aggiunto allo schema va aggiunto anche al modulo, con gli stessi obblighi e gli stessi valori ammessi. Così il pannello rifiuta un valore sbagliato prima di salvarlo, invece di far fallire la pubblicazione.
- **Un campo che non è nel modulo può andare perso.** Il pannello riscrive il file intero a ogni salvataggio. L'opzione `settings.content.merge` conserva i campi non mostrati, ma non dentro gli elenchi e non nei file che sono un elenco (`publications.yaml`, `pipeline.yaml`). Per la stessa ragione i commenti scritti nei file di contenuto non sopravvivono a un salvataggio dal pannello.
- **Ogni raccolta ha la sua cartella di immagini** (`src/assets/news/`, `src/assets/team/` e così via). Un campo immagine accetta solo file della sua cartella: una voce che usa un'immagine di un'altra cartella non si può salvare dal pannello.
- **Un campo svuotato dal pannello viene salvato come testo vuoto** (`linkedin: ""`). Lo schema tratta testo vuoto e `null` come "campo assente": è la funzione `dropEmpty` in `src/content.config.ts`, da non togliere.
- `npm run check:cms` controlla queste regole su tutti i file di contenuto ed è eseguito a ogni pull request. Si ferma se un campo andrebbe perso, se un'immagine è fuori dalla sua cartella o se un valore esistente verrebbe rifiutato dal modulo.

I file di contenuto sono scritti nel formato che il pannello produce (ordine dei campi, virgolette, righe lunghe spezzate), così un salvataggio dal pannello mostra nella cronologia solo ciò che è cambiato. Chi modifica un file a mano può scriverlo come preferisce: il primo salvataggio dal pannello lo riporta a quel formato.

Per provare una modifica ai moduli senza toccare il sito, lavorare su un ramo: il pannello legge il `.pages.yml` del ramo scelto, e solo `main` viene pubblicato.

## Dove sta cosa

```
src/content/news/           notizie, un file Markdown ciascuna
src/content/team/           persone
src/content/partners/       partner, clienti, affiliazioni
src/content/awards/         premi
src/content/posters/        poster
src/content/funding/        progetti finanziati
src/content/models/         modelli
src/content/applications/   applicazioni
src/content/legal/          cookie policy
src/data/publications.yaml  pubblicazioni
src/data/pipeline.yaml      pipeline dei modelli
src/data/redirects.json     vecchi indirizzi e pagina nuova a cui portano
src/data/redirects-query.json  vecchi indirizzi del tipo /?page_id=..., solo per Aruba
src/data/forms.json         campi dei due moduli di contatto
src/content.config.ts       schema dei contenuti: campi ammessi e obbligatori
src/lib/site.ts             dati aziendali, menu, piè di pagina
src/pages/                  le pagine
src/components/             intestazione, piè di pagina, schede, moduli
src/styles/global.css       colori, caratteri, stili comuni
src/assets/                 immagini (ottimizzate in automatico alla pubblicazione)
public/                     file serviti così come sono (video, PDF)
server/api/form.php         programma che spedisce i moduli (solo nella versione per hosting con PHP)
server/biomimx-private/     cartella chiusa al web: modello del file di configurazione dei moduli
.pages.yml                  moduli del pannello di modifica
scripts/check-cms.mjs       controllo che moduli e contenuti siano allineati
scripts/test-forms.mjs      prove del programma che spedisce i moduli
scripts/lib/apache.mjs      regole del file .htaccess per Aruba (reindirizzamenti 301)
scripts/deploy-ssh.sh       copia del sito su Aruba via SSH, usata dal flusso manuale
scripts/test-deploy.sh      prove della copia, con server SSH locali
scripts/check-site.mjs      controllo di una copia pubblicata del sito
docs/guida-editor.md        guida per chi aggiorna il sito dal pannello
docs/moduli-microsoft-365.md  come collegare i moduli alla posta e rinnovare il segreto
docs/pubblicazione-aruba.md   come pubblicare su Aruba: chiave SSH, segreti, prova in sottocartella
```

## Lavorare in locale

Serve Node.js 22.

```bash
npm install
npm run dev       # sito di sviluppo su http://localhost:4321
npm run check     # controllo dei tipi e dei contenuti
npm run check:cms # controllo che i moduli del pannello e i contenuti siano allineati
npm run build     # genera il sito in dist/
npm run preview   # anteprima del sito generato
npm run test:forms # prove del programma dei moduli; serve PHP con cURL
npm run test:deploy # prove della copia su Aruba; servono sshd, sftp e rsync
npm run check:site -- <indirizzo> # controllo di una copia pubblicata del sito
```

## Moduli di contatto

I due moduli ("Talk to a scientist" e "Request a quote") hanno due comportamenti, scelti quando si costruisce il sito:

- **Sito di prova (GitHub Pages), comportamento normale:** il modulo non spedisce nulla e lo dice a chi lo compila. Nel sito non c'è nessun file PHP.
- **Con `FORMS_BACKEND=php`**, per un hosting con PHP: il modulo viene spedito a `api/form.php`, che manda un'email da webmaster@biomimx.com a info@biomimx.com tramite Microsoft 365, con risposta indirizzata a chi ha scritto. Chi scrive vede una pagina di conferma (`/contact/sent/` o `/request-a-quote/sent/`) oppure, se l'invio non riesce, l'invito a scrivere a info@biomimx.com.

I dati per accedere a Microsoft 365 stanno in un file, `form-config.php`, che **non è nel repository**: si carica a mano sullo spazio web, nella cartella `biomimx-private`, chiusa al web. I passi sono in [docs/moduli-microsoft-365.md](docs/moduli-microsoft-365.md), insieme ai controlli antispam e al rinnovo del segreto.

L'invio reale non è ancora stato provato: richiede il permesso in Microsoft 365 e il file di configurazione. Le prove automatiche (`npm run test:forms`) usano un finto server Microsoft.

Per aggiungere o cambiare un campo si modifica `src/data/forms.json`: lo leggono sia la pagina sia il programma che controlla e spedisce.

## Pubblicazione su GitHub Pages

Il file `.github/workflows/deploy.yml` pubblica il sito a ogni modifica del ramo `main`.

Da fare una volta sola nel repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

L'indirizzo della prova è `https://ringo977.github.io/biomimx-website/`. Chi ha il link può vederla.

## Pubblicazione su Aruba

Il sito definitivo andrà sullo spazio web di Aruba. Nel repository è pronto il flusso **"Publish to Aruba (manual)"** (`.github/workflows/deploy-aruba.yml`), che oggi è **spento**: parte solo a mano, e finché non vengono creati la chiave SSH e i segreti si ferma al primo passo senza pubblicare nulla. Non è ancora stato copiato niente su Aruba.

La versione per Aruba si costruisce con `FORMS_BACKEND=php` e `WEB_SERVER=apache`. Rispetto al sito di prova ha i moduli collegati e un file `.htaccess` con i reindirizzamenti 301 dei vecchi indirizzi. Resta fuori dai motori di ricerca, con la fascia "Trial version", finché non viene costruita con `ALLOW_INDEXING=true`. La riga di Cloudflare Web Analytics viene aggiunta solo se è impostato `CLOUDFLARE_ANALYTICS_TOKEN`.

Passi, protezioni e limiti sono in [docs/pubblicazione-aruba.md](docs/pubblicazione-aruba.md).

## Da dove vengono i contenuti

Testi, immagini, video e PDF sono stati copiati dal sito attuale il 24 dicembre 2026. Non è stato inventato contenuto. Differenze rispetto all'originale e punti da rivedere:

- **Titoli e testi della home**, titoli di pagina e descrizioni per i motori di ricerca sono nuovi, scritti seguendo la proposta di rifacimento. I numeri citati vengono dal sito attuale.
- **Loghi clienti:** sono gli otto elencati come "Clients" nella pagina Partners; compaiono in home, in Services e in Products. Va confermato che si possano mostrare.
- **Partner senza link:** AMA (nome ricavato dal logo) e MabDesign. I 13 loghi nascosti nel codice della vecchia pagina non sono stati portati.
- **Date delle notizie:** molte notizie del sito attuale non hanno una data completa. Mostrano solo mese o anno (campo `dateLabel`) e la data usata per ordinarle è stimata.
- **Titoli delle notizie:** le notizie dal 2020 al 2023 non avevano titolo; ne è stato scritto uno a partire dal testo.
- **Pubblicazioni:** aggiunto l'articolo su *Advanced Science* del 2025, annunciato nelle news ma assente dalla lista; autori presi da Crossref. Corretti i due DOI sbagliati nel testo della lista attuale.
- **Link esterni non più attivi:** tolto il link al sito di EUROTOX 2024 e la frase con l'indirizzo `cpm.qmul.ac.uk/facilities/biomimx/` nella notizia Queen Mary.
- **Poster:** il P014 non esiste sul sito attuale. Evento e anno sono ricavati dal nome del file PDF.
- **Pipeline:** l'avanzamento dei modelli è letto dal grafico della pagina attuale.
- **Cookie policy:** non è più il testo del 2020. È scritta a partire da un controllo di tutte le pagine del sito (nessun cookie, nessuna risorsa caricata da altri servizi, moduli non collegati). È una **bozza**: va approvata dall'azienda o dal suo consulente privacy prima del lancio, e la pagina lo dice. I dati societari vengono dal piè di pagina e dalla privacy policy del sito attuale.
- **Testi in italiano:** le note di Design Momentum e Brevetti+ nella pagina Funding sono in italiano come sul sito attuale.
- **Errori di battitura:** corretti quelli evidenti; lasciati come sono "3rd price" e "Contratulations" nei testi di premi e notizie.

## Cosa manca rispetto al sito definitivo

- I **moduli** sul sito di prova non spediscono nulla. Il programma per spedirli tramite Microsoft 365 è pronto ma non ancora provato dal vero: vedi [Moduli di contatto](#moduli-di-contatto).
- Nessuno **strumento di analisi del traffico** e nessun **banner cookie**: il sito non usa cookie né servizi esterni, quindi oggi il banner non serve. Servirà se si aggiunge qualcosa che salva o legge dati sul dispositivo di chi visita senza essere indispensabile: statistiche con cookie, video di YouTube incorporati, mappe incorporate, pulsanti dei social.
- La **cookie policy** (`src/content/legal/cookie-policy.md`) ha quattro passaggi evidenziati in giallo, da completare quando si scelgono l'hosting definitivo, lo strumento di statistiche e il servizio dei moduli, e quando la privacy policy ospitata da iubenda viene aggiornata a questo sito. Ogni passaggio è un elemento `<mark>` nel file: si sostituisce con il testo definitivo senza toccare il resto. Chi aggiunge al sito un servizio esterno deve aggiornare quella pagina nella stessa modifica.
- Il **pannello di modifica** è configurato ma va attivato da chi possiede il repository (vedi [Pannello di modifica](#pannello-di-modifica)). Non ha un passaggio di approvazione: ogni salvataggio sul ramo `main` viene pubblicato.
- Sul sito di prova i vecchi indirizzi portano alla pagina nuova con una pagina di passaggio, e `/?page_id=3657` non si può reindirizzare. Nella versione per Aruba sono tutti reindirizzamenti 301 del server.
- La **pubblicazione su Aruba** è pronta ma non attivata né provata sullo spazio reale: vedi [Pubblicazione su Aruba](#pubblicazione-su-aruba).
