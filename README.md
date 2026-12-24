# BiomimX website: prova del nuovo sito

Prova del rifacimento di [biomimx.com](https://www.biomimx.com) come sito statico generato con [Astro](https://astro.build). Il sito pubblicato è solo HTML, CSS e pochissimo JavaScript: niente database, niente PHP, niente plugin.

**È una prova, non il sito definitivo.** Il sito attuale su biomimx.com non viene toccato. Tutte le pagine della prova chiedono ai motori di ricerca di non indicizzarle.

## Cosa c'è nella prova

| Pagina | Indirizzo | Cosa mostra |
|---|---|---|
| Home | `/` | Nuova struttura: cosa fa BiomimX, loghi clienti, due percorsi (servizi e prodotti), numeri, modelli, applicazioni, pubblicazioni, contesto normativo, ultime notizie |
| Modelli | `/models/` | I quattro modelli nel menu, con un dato di prova ciascuno |
| uHeart | `/models/uheart/` | Pagina modello completa con i testi e le figure attuali, i dati di validazione in evidenza e le pubblicazioni collegate |
| News | `/news/` | 33 notizie dal 2024 al 2026, ognuna con la sua pagina, filtro per tipo |
| Pubblicazioni | `/publications/` | 12 pubblicazioni, filtro per modello |
| Contatti | `/contact/` | Modulo "Talk to a scientist" (**non collegato**: non invia nulla) |

Le voci di menu con la freccia ↗ aprono le pagine del sito attuale, perché non fanno parte della prova.

## Come si aggiorna il contenuto

Il contenuto che cambia spesso è separato dalla grafica. Si modifica anche dal sito di GitHub, senza installare nulla: aprire il file, premere la matita, salvare ("Commit changes"). Dopo circa un minuto il sito si aggiorna da solo.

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

Se un campo obbligatorio manca o è scritto male, la pubblicazione del sito si ferma con un messaggio che indica il file e il campo, e resta online la versione precedente.

## Dove sta cosa

```
src/content/news/        notizie, un file Markdown ciascuna
src/data/publications.yaml  pubblicazioni
src/data/models.ts       i quattro modelli (nome, descrizione, dato di prova)
src/data/clients.ts      loghi clienti in home
src/lib/site.ts          dati aziendali, menu, piè di pagina
src/pages/               le pagine
src/components/          intestazione, piè di pagina, schede
src/styles/global.css    colori, caratteri, stili comuni
src/assets/              immagini (ottimizzate in automatico alla pubblicazione)
public/                  file serviti così come sono (video, PDF)
```

## Lavorare in locale

Serve Node.js 22.

```bash
npm install
npm run dev       # sito di sviluppo su http://localhost:4321
npm run check     # controllo dei tipi e dei contenuti
npm run build     # genera il sito in dist/
npm run preview   # anteprima del sito generato
```

## Pubblicazione su GitHub Pages

Il file `.github/workflows/deploy.yml` pubblica il sito a ogni modifica del ramo `main`.

Da fare una volta sola nel repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

L'indirizzo della prova sarà `https://ringo977.github.io/biomimx-website/`. Chi ha il link può vederla.

Per il sito definitivo su un dominio proprio si impostano tre variabili nella pubblicazione: `SITE_URL` (per esempio `https://www.biomimx.com`), `BASE_PATH=/` e `ALLOW_INDEXING=true`, che toglie il blocco per i motori di ricerca.

## Da dove vengono i contenuti

Testi, immagini e video sono stati copiati dal sito attuale il 24 dicembre 2026. Differenze rispetto all'originale, da rivedere:

- **Titoli e testi della home** sono nuovi, scritti seguendo la proposta di rifacimento. I numeri citati vengono dal sito attuale (pagine uHeart, Products, Technology).
- **Loghi clienti in home:** sono gli otto elencati come "Clients" nella pagina Partners. Va confermato che si possano mostrare in home.
- **Date delle notizie:** cinque notizie non avevano una data completa sul sito. Mostrano solo mese o anno, e la data usata per ordinarle è stimata: `season-greetings-2025`, `ugut-nature-biomedical-engineering`, `queen-mary-ubeat-facility`, `junior-product-specialist-position`, `ema-multistakeholder-workshop`.
- **Titoli delle notizie:** alcuni sono stati ritoccati per distinguerle (le due notizie "Eurotox" del 2024) o perché mancava un titolo (uGut su Nature Biomedical Engineering).
- **Pubblicazioni:** aggiunto l'articolo su *Advanced Science* del 2025, annunciato nelle news ma assente dalla lista; autori presi da Crossref. Corretti i due DOI sbagliati nel testo della lista attuale.
- **Notizia Queen Mary:** l'indirizzo citato nel testo (`cpm.qmul.ac.uk/facilities/biomimx/`) oggi dà errore 404.
- **Notizie precedenti al 2024:** non migrate in questa prova.

## Cosa manca rispetto al sito definitivo

- Il **modulo di contatto** non è collegato a nessun servizio di invio.
- Nessuno **strumento di analisi del traffico** e nessun **banner cookie** (la prova non usa cookie né servizi esterni).
- Nessun **pannello di modifica** per chi non usa GitHub: si può aggiungere dopo.
- Le altre pagine (Services, Products, Technology, uKnee, uGut, uScar, Applications, Company, Posters) e i **reindirizzamenti** dai vecchi indirizzi.
