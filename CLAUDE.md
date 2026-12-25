# Contesto di lavoro per Claude Code

Questo repository contiene la **prova** del nuovo sito di BiomimX (biomimx.com), come sito statico generato con Astro. Il sito attuale su biomimx.com è un altro sistema e da qui non viene toccato.

Il repository è **pubblico**: tutto ciò che viene scritto qui, nei file e nelle pull request, è leggibile da chiunque.

Per i dettagli il riferimento è il [README](README.md). Questo file raccoglie ciò che serve sapere prima di cambiare qualcosa.

## Repository e indirizzi

Il nome del proprietario su GitHub compare solo in questa tabella e nella sezione "Pubblicazione su GitHub Pages" del README. Se il repository cambia proprietario, si aggiornano questi due punti e nient'altro.

| | |
| --- | --- |
| Proprietario su GitHub | `biomimx` (organizzazione) |
| Repository | https://github.com/biomimx/biomimx-website |
| Prova online | https://biomimx.github.io/biomimx-website/ |
| Ramo pubblicato | `main` |

Nel resto del file "il proprietario" è chi possiede il repository e dà le istruzioni, e "la prova" è il sito all'indirizzo qui sopra.

## Regole fisse

1. **Si pubblica direttamente solo sulla prova.** Una modifica verificata può andare su `main`, che aggiorna la prova. Dopo, si dice al proprietario che cosa è cambiato.
2. **Niente su biomimx.com, sul DNS, sullo spazio Aruba o su Microsoft 365 senza il sì esplicito del proprietario.** In pratica: non avviare il flusso "Publish to Aruba (manual)", non creare l'ambiente `aruba`, chiavi o segreti, non eseguire i comandi delle guide in `docs/` su sistemi reali. Quelle guide descrivono passi che fa il proprietario.
3. **Nessun segreto nel repository**, nemmeno in un commit poi annullato: la cronologia è pubblica. Il file `form-config.php` non va mai creato dentro il repository.
4. **Il segreto che l'applicazione Entra usa oggi non va eliminato** e nessuna istruzione deve suggerirlo prima dello spegnimento di WordPress: lo usa il sito attuale.
5. **La pagina Team non va cambiata** senza una richiesta esplicita del proprietario: `src/pages/company/team.astro`, `src/content/team/`, `src/assets/team/` e la sezione "team" di `.pages.yml`.
6. **Tutte le pagine restano fuori dai motori di ricerca fino al lancio.** Non impostare `ALLOW_INDEXING=true` in nessun flusso, non creare la variabile `ARUBA_ALLOW_INDEXING` nell'ambiente `aruba` (è quella da cui il flusso per Aruba legge il valore) e non togliere il `noindex`.
7. **Sulla prova i moduli devono continuare a dire che non viene inviato nulla.**
8. **Non inventare contenuti.** Testi, numeri, nomi e dati societari vengono dal sito attuale o dal proprietario. Ciò che manca si segnala, non si completa a intuito.

## Lingue

- Documentazione (`README.md`, `docs/`, questo file), titoli e testi delle pull request, messaggi al proprietario: **italiano**.
- Contenuti del sito, codice, commenti nel codice, messaggi di commit: **inglese**.
- Le etichette del pannello di modifica in `.pages.yml` sono in italiano.

## Tecnologia e struttura

Astro 7, sito statico, TypeScript. Serve Node.js 22 (versione minima in `package.json`). Nessun framework JavaScript nelle pagine.

```
src/pages/              le pagine
src/layouts/Base.astro  struttura comune, noindex, fascia "Trial version"
src/components/         intestazione, piè di pagina, schede, modulo
src/content/            contenuti in Markdown e YAML, una cartella per raccolta
src/content.config.ts   schema dei contenuti: campi ammessi e obbligatori
src/data/               pubblicazioni, pipeline, campi dei moduli, vecchi indirizzi
src/lib/site.ts         dati aziendali, menu, piè di pagina
src/lib/paths.ts        href(): aggiunge il percorso di base ai link interni
src/assets/             immagini, ottimizzate alla costruzione
public/                 file serviti così come sono (video, PDF)
server/                 programma PHP dei moduli, solo nella versione per Aruba
scripts/                controlli e prove
docs/                   guide in italiano
.pages.yml              moduli del pannello di modifica
.github/workflows/      ci.yml, deploy.yml, deploy-aruba.yml
```

Due cose da ricordare quando si scrive codice:

- **I link interni passano da `href()`.** La prova vive in una sottocartella (`/biomimx-website/`), il sito definitivo alla radice. Un link scritto a mano come `/models/` funziona in locale e si rompe sulla prova. Nei file Markdown i link interni si scrivono senza prefisso: lo aggiunge la costruzione.
- **Gli indirizzi finiscono sempre con la barra** (`trailingSlash: 'always'`).

Il comportamento della costruzione dipende da variabili d'ambiente:

| Variabile | Effetto | Dove è impostata |
| --- | --- | --- |
| `SITE_URL`, `BASE_PATH` | Indirizzo e sottocartella del sito | Nei flussi di pubblicazione. Senza, il sito si costruisce per `http://localhost:4321/` |
| `ALLOW_INDEXING=true` | Toglie `noindex` e la fascia "Trial version" | Oggi da nessuna parte. Il flusso per Aruba la legge dalla variabile `ARUBA_ALLOW_INDEXING` dell'ambiente `aruba`, che non esiste: la crea il proprietario, solo al lancio |
| `FORMS_BACKEND=php` | Collega i moduli al programma PHP e crea le pagine di conferma | Solo nel flusso per Aruba |
| `WEB_SERVER=apache` | Scrive `.htaccess` con i reindirizzamenti 301 | Solo nel flusso per Aruba |
| `CLOUDFLARE_ANALYTICS_TOKEN` | Aggiunge la riga di Cloudflare Web Analytics | Oggi da nessuna parte. Il flusso per Aruba la legge dalla variabile con lo stesso nome dell'ambiente `aruba`: la crea il proprietario, solo al lancio |

## Comandi

```bash
npm ci               # installa le dipendenze
npm run dev          # sito di sviluppo su http://localhost:4321
npm run check        # tipi e schema dei contenuti
npm run check:cms    # .pages.yml e contenuti allineati
npm run build        # genera il sito in dist/
npm run preview      # anteprima di dist/
npm run test:forms   # prove del programma dei moduli; serve PHP con cURL
npm run test:deploy  # prove della copia su Aruba; servono Linux, sshd, sftp e rsync
npm run check:site -- <indirizzo>   # controlla una copia pubblicata; solo richieste di lettura
```

`test:forms` e `test:deploy` usano solo server finti avviati sul computer: non esce nessuna richiesta e non parte nessuna email. `test:deploy` usa comandi di Linux e su macOS non gira: lo esegue comunque il flusso `Check` a ogni pull request.

`check:site` è pensato per la versione per Aruba. Sulla prova segnala come errori i reindirizzamenti 301, la cartella privata e i moduli, che lì non esistono per scelta.

## Come si pubblica sulla prova

- `deploy.yml` pubblica su GitHub Pages a ogni modifica di `main`. L'indirizzo e la sottocartella li fornisce GitHub al flusso: non sono scritti nel codice.
- `ci.yml` (nome `Check`) gira **solo sulle pull request** ed esegue tutti i controlli e le prove. Il flusso di pubblicazione esegue solo `npm run check` e la costruzione.
- Percorso consigliato: ramo, pull request, `Check` verde, unione in `main`, poi controllo che la pubblicazione sia riuscita e che la pagina cambiata sia corretta sulla prova.
- Dal pannello di modifica ogni salvataggio è un commit su `main` e va online senza approvazione. Prima di lavorare, `git pull`: `main` può essere cambiato nel frattempo.

Per una modifica che non deve cambiare la prova (per esempio qualcosa che riguarda solo la versione per Aruba), il controllo più affidabile è costruire il sito prima e dopo con gli stessi `SITE_URL` e `BASE_PATH` della prova e confrontare le due cartelle con `diff -rq`: non devono esserci differenze.

## Pannello di modifica

Pages CMS, versione ospitata su app.pagescms.org, piano gratuito. Chi aggiorna i contenuti compila schede e non tocca il codice. Guida per loro: [docs/guida-editor.md](docs/guida-editor.md).

- `.pages.yml` e `src/content.config.ts` vanno tenuti allineati: stessi campi, stessi obblighi, stessi valori ammessi. `npm run check:cms` lo verifica.
- Il pannello riscrive il file intero a ogni salvataggio. Un campo che il modulo non mostra può andare perso dentro gli elenchi e nei file che sono un elenco (`publications.yaml`, `pipeline.yaml`). I commenti nei file di contenuto non sopravvivono.
- I file di contenuto sono nel formato che il pannello produce. Non riformattarli in blocco.
- `dropEmpty` in `src/content.config.ts` non va tolta: tratta un campo svuotato dal pannello come assente.
- Il pannello non si può aprire da qui. Una modifica a `.pages.yml` si prova su un ramo, e il proprietario controlla il risultato nel pannello scegliendo quel ramo.

Le regole complete sono nella sezione "Pannello di modifica" del README.

## Stato: che cosa è costruito e che cosa non è mai stato provato dal vero

| Parte | Costruito e verificato | Mai provato dal vero |
| --- | --- | --- |
| Prova online | Tutte le pagine, i vecchi indirizzi con pagine di passaggio, `noindex` ovunque | — |
| Pannello di modifica | Salvataggi reali del proprietario su un ramo di prova: testo, nuova notizia, nuova pubblicazione, immagine | Accesso di una persona invitata per email, caricamento di PDF, testo formattato, salvataggi contemporanei |
| Moduli | `server/api/form.php` con prove automatiche contro un finto server Microsoft e prove in Chrome | **La consegna di un'email.** I comandi di Exchange Online della guida non sono mai stati eseguiti |
| Versione per Aruba | `.htaccess` con i 301 provato con Apache in locale; script di copia provato con server SSH locali | **Tutto ciò che riguarda lo spazio Aruba reale.** Il flusso "Publish to Aruba (manual)" non è mai stato eseguito e l'ambiente `aruba` non esiste |
| Statistiche | La riga compare solo con il token; provato con un token finto | Cloudflare Web Analytics con un token vero |
| Cookie policy | Bozza scritta da un controllo delle pagine: nessun cookie, nessuna richiesta ad altri servizi | Approvazione di chi segue la privacy |

Guide: [docs/moduli-microsoft-365.md](docs/moduli-microsoft-365.md), [docs/pubblicazione-aruba.md](docs/pubblicazione-aruba.md).

Quando si riferisce lo stato di queste parti, la distinzione va mantenuta: "provato con un finto server" non è "funziona".

## Punti aperti

- **Cookie policy** (`src/content/legal/cookie-policy.md`): quattro passaggi evidenziati con `<mark>`, da completare quando sono definitivi hosting, statistiche e moduli e quando la privacy policy esterna descrive questo sito. Chi aggiunge al sito un servizio esterno aggiorna quella pagina nella stessa modifica.
- **Nessun controllo automatico** impedisce di aggiungere alle pagine una risorsa caricata da un altro sito (carattere, script, video incorporato). Oggi non ce ne sono; una nuova cambierebbe ciò che la cookie policy dichiara.
- **Contenuti da confermare:** elencati nella sezione "Da dove vengono i contenuti" del README (loghi clienti, date e titoli delle notizie più vecchie, frasi completate).
- **Dati societari nel piè di pagina:** sono quelli presenti sul sito attuale. Se servono altri dati obbligatori, li fornisce il proprietario.
- **Lancio su Aruba:** i passi sono solo delineati in `docs/pubblicazione-aruba.md`. Restano da definire lo spostamento di WordPress, la lettura del file `.htaccess` attuale e se la pubblicazione su Aruba resterà manuale.
- **Dopo il lancio** un salvataggio dal pannello aggiorna la prova, non il sito su Aruba, finché qualcuno non avvia la pubblicazione a mano.
