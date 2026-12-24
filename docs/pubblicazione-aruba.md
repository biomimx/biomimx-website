# Pubblicazione su Aruba

Questa guida descrive come il nuovo sito può essere copiato sullo spazio web di Aruba, prima in una cartella di prova e poi, al lancio, al posto del sito attuale.

> **Stato: tutto è pronto nel repository, ma spento.** Finora non è stato copiato nulla su Aruba e nessuna chiave o segreto è stato creato. I passi della sezione "Preparazione" sono scritti perché tu possa leggerli: **non vanno eseguiti finché non approvi la prova.** La pubblicazione su Aruba è stata provata solo su un computer di sviluppo, con un finto server.

## In breve

- Nel repository c'è un flusso di pubblicazione, **"Publish to Aruba (manual)"**. Parte solo se qualcuno preme il pulsante, solo dal ramo `main`, e si ferma subito se mancano i segreti: oggi mancano, quindi non può pubblicare nulla.
- Il sito di prova su GitHub Pages resta com'è e continua a pubblicarsi da solo a ogni modifica.
- La versione per Aruba ha in più: i moduli collegati, i vecchi indirizzi con veri reindirizzamenti 301, il blocco per i motori di ricerca fino al lancio.

## Che cosa non viene toccato

Il flusso scrive **solo dentro la cartella del nuovo sito** che gli indichi. Non tocca:

- le caselle di posta e le caselle PEC del piano;
- il DNS e il dominio;
- WordPress e il suo database;
- le altre cartelle dello spazio web;
- le impostazioni del pannello Aruba (versione di PHP, cache, CDN).

Nessun passo di questa guida chiede di modificare queste cose.

## Le protezioni

| Protezione | Che cosa impedisce |
| --- | --- |
| Avvio solo manuale, solo da `main` | Una modifica al repository non pubblica mai da sola su Aruba |
| Ambiente GitHub `aruba` con la tua approvazione | Ogni pubblicazione aspetta il tuo clic, anche se la avvia un'altra persona |
| Senza segreti e senza cartella di destinazione si ferma al primo passo | Oggi il flusso non può fare nulla |
| Modalità predefinita "dry-run" | Elenca che cosa cambierebbe e non scrive niente |
| File di consenso nella cartella (`biomimx-deploy-target.txt`), creato a mano da te | Un percorso sbagliato nelle impostazioni non fa scrivere in una cartella qualsiasi |
| Rifiuto delle cartelle che contengono WordPress (`wp-config.php`) | Il flusso non può sovrascrivere il sito attuale |
| Elenco dei file pubblicati, tenuto sul server | Vengono cancellati solo i file che il flusso stesso aveva caricato e che non fanno più parte del sito. I file di altri restano |
| File protetti | `biomimx-private/form-config.php` (il segreto dei moduli) e `biomimx-private/data/` non vengono mai caricati, sovrascritti o cancellati |
| Chiave pubblica del server registrata | Se il server che risponde non è quello atteso, il collegamento si interrompe prima di leggere o scrivere |
| Una pubblicazione alla volta | Due pubblicazioni non si sovrappongono |
| Controllo finale del sito pubblicato | Segnala subito pagine che non rispondono, reindirizzamenti mancanti o la cartella privata leggibile |

## Come è fatta la versione per Aruba

Il sito viene costruito con queste impostazioni, che il flusso ricava dalle variabili dell'ambiente `aruba`:

| Impostazione | Valore | Effetto |
| --- | --- | --- |
| `SITE_URL` e `BASE_PATH` | ricavati da `ARUBA_SITE_URL` | Indirizzo del sito, alla radice del dominio o in una sottocartella |
| `FORMS_BACKEND=php` | fisso | I moduli spediscono: vedi [moduli-microsoft-365.md](moduli-microsoft-365.md) |
| `WEB_SERVER=apache` | fisso | Aggiunge il file `.htaccess` |
| `ALLOW_INDEXING` | `true` solo al lancio | Finché non è `true`: blocco per i motori di ricerca su pagine, PDF e immagini, e fascia "Trial version" in alto |
| `CLOUDFLARE_ANALYTICS_TOKEN` | vuoto fino al lancio | Se presente, aggiunge la riga di Cloudflare Web Analytics a tutte le pagine |

Il file `.htaccess` viene scritto a ogni costruzione e contiene:

- i **28 reindirizzamenti 301** dei vecchi indirizzi, presi da `src/data/redirects.json`, più `/?page_id=3657` (la vecchia pagina Blog) verso `/news/`. Funzionano con e senza la barra finale;
- la pagina di errore 404;
- la chiusura della cartella `biomimx-private`, in aggiunta al file `.htaccess` che la cartella ha già;
- l'intestazione che tiene il sito fuori dai motori di ricerca, finché non è lanciato.

**HTTPS e `www`.** Il file non contiene regole per passare da `http` a `https` né da `biomimx.com` a `www.biomimx.com`: lo fa già Aruba. Una seconda regola nel sito potrebbe rispondere in modo diverso e creare un giro senza fine. Il controllo finale verifica che i due passaggi avvengano.

## Preparazione (da fare solo dopo la tua approvazione)

### Passo 1. Controlli nel pannello Aruba

Solo lettura, nessuna modifica:

1. In **Strumenti e impostazioni** deve esserci la voce **Chiavi SSH**.
2. **HiSpeed Cache** e **CDN** devono essere spente. Se sono accese, segnalalo prima di proseguire.
3. Annota la versione di PHP impostata. Non cambiarla: serve a WordPress.

### Passo 2. Creare la coppia di chiavi

Sul tuo computer, in una finestra del Terminale (Mac) o di PowerShell (Windows):

```bash
ssh-keygen -t ed25519 -f biomimx-aruba-deploy
```

Quando chiede una password ("passphrase"), premi Invio due volte senza scrivere nulla. Il comando crea due file nella cartella in cui ti trovi:

- `biomimx-aruba-deploy`: la **chiave privata**. Va solo in GitHub, al passo 6.
- `biomimx-aruba-deploy.pub`: la **chiave pubblica**. Va nel pannello Aruba.

La chiave è senza password perché GitHub deve usarla senza nessuno davanti allo schermo. Per questo è una chiave dedicata, che serve solo a questo e si può revocare da sola.

### Passo 3. Registrare la chiave pubblica su Aruba

1. Pannello di controllo > **Strumenti e impostazioni > Chiavi SSH > Gestisci**.
2. **Importa chiave**. Nome: `github-pubblicazione`. Nel campo "Chiave pubblica" incolla tutto il contenuto di `biomimx-aruba-deploy.pub`. Deve iniziare con `ssh-ed25519`. Se in fondo alla riga c'è una parola come `nome@computer`, cancellala: Aruba non accetta commenti.
3. Scheda **Utenti > Crea utente**. Nome a scelta, per esempio `pubblicazione`, associato alla chiave appena importata.
4. Annota **nome host, porta e nome utente** mostrati in questa sezione.

Non toccare altre chiavi o utenti già presenti.

### Passo 4. Registrare la chiave pubblica del server e guardare lo spazio

Questo passo serve a far sì che, d'ora in poi, GitHub si colleghi solo a quel server.

1. Leggi la chiave del server:

   ```bash
   ssh-keyscan -p <porta> <host>
   ```

   Copia tutte le righe che non iniziano con `#`. Sono il valore del segreto `ARUBA_SSH_KNOWN_HOSTS` del passo 6.
2. Collegati una volta a mano:

   ```bash
   ssh -i biomimx-aruba-deploy -p <porta> <utente>@<host>
   ```

   Alla prima connessione il programma mostra l'impronta del server e chiede conferma. Confrontala con quella che ottieni da:

   ```bash
   ssh-keyscan -p <porta> <host> | ssh-keygen -lf -
   ```

   Se Aruba mostra l'impronta nel pannello, confrontala anche con quella. Se le impronte non coincidono, fermati.
3. Una volta dentro, esegui solo questi comandi, che leggono e non modificano nulla:

   ```bash
   pwd
   ls /web/htdocs/www.biomimx.com/home/
   command -v rsync
   exit
   ```

   Annota le risposte: servono a confermare il percorso dello spazio web e a sapere se è disponibile `rsync`. Se non c'è, il flusso usa SFTP da solo.

### Passo 5. Creare la cartella di prova e il file di consenso

Con il **File Manager** di Aruba:

1. Dentro la cartella principale dello spazio web (`/web/htdocs/www.biomimx.com/home/`) crea una cartella nuova, per esempio `nuovo-sito`. Il nome non deve coincidere con quello di una pagina del sito attuale.
2. Dentro `nuovo-sito` crea un file vuoto chiamato **`biomimx-deploy-target.txt`**.

Quel file è il tuo consenso a pubblicare in quella cartella. Senza, il flusso si rifiuta di scrivere.

### Passo 6. Impostare GitHub

Nel repository: **Settings > Environments > New environment**, nome **`aruba`**.

1. **Deployment branches and tags:** scegli "Selected branches and tags" e aggiungi `main`.
2. **Required reviewers:** aggiungi te stesso. Da quel momento ogni pubblicazione aspetta la tua approvazione.
3. **Environment secrets:**

   | Nome | Valore |
   | --- | --- |
   | `ARUBA_SSH_PRIVATE_KEY` | Tutto il contenuto del file `biomimx-aruba-deploy`, comprese la prima e l'ultima riga |
   | `ARUBA_SSH_KNOWN_HOSTS` | Le righe ottenute con `ssh-keyscan` al passo 4 |
   | `ARUBA_SSH_HOST` | Il nome host annotato al passo 3 |
   | `ARUBA_SSH_USER` | Il nome utente creato al passo 3 |
   | `ARUBA_SSH_PORT` | La porta, solo se diversa da 22 |

4. **Environment variables:**

   | Nome | Valore per la prova |
   | --- | --- |
   | `ARUBA_TARGET_PATH` | `/web/htdocs/www.biomimx.com/home/nuovo-sito` |
   | `ARUBA_SITE_URL` | `https://www.biomimx.com/nuovo-sito/` (con la barra finale) |

   Non creare `ARUBA_ALLOW_INDEXING` né `CLOUDFLARE_ANALYTICS_TOKEN`: servono solo al lancio.
5. **Cancella dal tuo computer** i due file `biomimx-aruba-deploy` e `biomimx-aruba-deploy.pub`. La chiave privata non si può più leggere da GitHub: se un giorno servisse di nuovo, se ne crea un'altra.

### Passo 7. Prova senza scrivere

1. Nel repository: **Actions > Publish to Aruba (manual) > Run workflow**. Ramo `main`, modalità **dry-run**.
2. Approva l'esecuzione quando GitHub lo chiede.
3. Nel riepilogo leggi quanti file verrebbero caricati (circa 990) e quanti rimossi (0). Sul server non è stato scritto nulla.

Se il flusso si ferma, il messaggio dice perché: chiave del server diversa, accesso rifiutato, file di consenso mancante.

### Passo 8. Prima pubblicazione nella cartella di prova

1. Di nuovo **Run workflow**, modalità **publish**.
2. L'ultimo passo, "Check the published site", controlla da solo: pagine, 404, blocco dei motori di ricerca, i 29 reindirizzamenti, cartella privata chiusa, moduli collegati.
3. Apri `https://www.biomimx.com/nuovo-sito/` e guarda il sito.

A questo punto il sito attuale è ancora al suo posto e invariato. La cartella di prova è fuori dai motori di ricerca.

### Passo 9. Collegare i moduli

Segui i passi 4 e 5 di [moduli-microsoft-365.md](moduli-microsoft-365.md): caricare il file di configurazione nella cartella `nuovo-sito/biomimx-private/` e inviare i due moduli di prova. È la prima prova reale di consegna.

### Che cosa guardare a mano

- Il sito attuale (`https://www.biomimx.com/`) funziona come prima.
- Le pagine del nuovo sito si aprono, con immagini, video e PDF.
- Un vecchio indirizzo dentro la cartella, per esempio `https://www.biomimx.com/nuovo-sito/uheart/`, porta alla pagina nuova.
- `https://www.biomimx.com/nuovo-sito/biomimx-private/form-config.php` risponde "403 Forbidden".
- I due moduli arrivano a info@biomimx.com.

## Pubblicazioni successive

Ogni modifica unita a `main` aggiorna da sola il sito di prova su GitHub Pages. Per portarla anche su Aruba si preme di nuovo **Run workflow** in modalità publish: vengono caricati solo i file cambiati.

Il passaggio alla pubblicazione automatica su Aruba a ogni modifica è una scelta da fare al lancio.

## Cloudflare Web Analytics

1. In Cloudflare, sezione **Web Analytics**, aggiungi il sito `biomimx.com` scegliendo l'installazione manuale ("JS snippet").
2. Cloudflare mostra una riga di codice. Serve solo il **token**, cioè il valore tra virgolette dopo `"token":`.
3. In GitHub, ambiente `aruba`, crea la variabile **`CLOUDFLARE_ANALYTICS_TOKEN`** con quel valore.
4. Alla pubblicazione successiva la riga compare in fondo a tutte le pagine. Senza la variabile, la riga non c'è.

Il token non è un segreto: è visibile nel codice di ogni pagina.

**Prima di attivarlo** va completato il passaggio sulle statistiche nella cookie policy (`src/content/legal/cookie-policy.md`), e chi segue la privacy deve confermare che non serve il banner: il fornitore è fuori dall'Unione Europea.

I moduli inviati si contano dalle visite alle pagine `/contact/sent/` e `/request-a-quote/sent/`.

## Il lancio (non approvato: solo per orientarsi)

Questi passi non sono ancora stati provati e verranno precisati quando approverai il lancio.

1. Cookie policy e privacy policy completate e approvate.
2. Copia completa di WordPress, file e database, conservata fuori da Aruba.
3. Lettura del file `.htaccess` che oggi sta nella cartella principale: se contiene righe messe da Aruba, per esempio la scelta della versione di PHP, vanno conservate.
4. Spostamento dei file di WordPress fuori dalla cartella principale. Il flusso non lo fa e si rifiuta di scrivere in una cartella che contiene `wp-config.php`.
5. File di consenso `biomimx-deploy-target.txt` nella cartella principale.
6. Nuovi valori delle variabili: `ARUBA_TARGET_PATH` = cartella principale, `ARUBA_SITE_URL` = `https://www.biomimx.com/`, `ARUBA_ALLOW_INDEXING` = `true`, `CLOUDFLARE_ANALYTICS_TOKEN`.
7. Pubblicazione, file di configurazione dei moduli nella nuova posizione, controllo finale.

Per tornare indietro si rimettono i file di WordPress nella cartella principale: database e DNS non cambiano.

## Tornare indietro e revocare

- **Togliere la copia di prova:** cancella la cartella `nuovo-sito` con il File Manager. Il sito attuale non ne risente.
- **Tornare a una versione precedente del nuovo sito:** si annulla la modifica nel repository e si pubblica di nuovo.
- **Revocare la chiave:** nel pannello Aruba, **Chiavi SSH**, elimina la chiave `github-pubblicazione`. Viene eliminato anche l'utente associato. Da quel momento GitHub non può più collegarsi. Poi elimina i segreti dall'ambiente `aruba`.

## Limiti da conoscere

- **Chi ha la chiave può leggere e scrivere tutto lo spazio web**, compresi WordPress e il file con il segreto dei moduli. Aruba non documenta un modo per limitare un utente SSH a una cartella. Le protezioni di questa guida valgono per il flusso del repository, non per chi avesse la chiave. Per questo la chiave sta solo nei segreti di GitHub e il diritto di scrittura sul repository va dato a poche persone.
- La copia non è istantanea: per qualche secondo il sito è in parte vecchio e in parte nuovo.
- Non è stato provato nulla su Aruba. Restano da verificare alla prima prova: il collegamento SSH, la presenza di `rsync`, il comportamento di `.htaccess` nella sottocartella accanto a WordPress, i permessi con cui PHP scrive in `biomimx-private/data/`.

## Per chi sviluppa

```bash
# costruire la versione per Aruba, per una sottocartella
SITE_URL=https://www.biomimx.com BASE_PATH=/nuovo-sito/ FORMS_BACKEND=php WEB_SERVER=apache npm run build

npm run test:deploy   # prove dello script di pubblicazione con due server SSH locali
npm run check:site -- https://www.biomimx.com/nuovo-sito/            # controllo di una copia non lanciata
npm run check:site -- https://www.biomimx.com/ --launched            # controllo del sito lanciato
```

- Flusso: [`.github/workflows/deploy-aruba.yml`](../.github/workflows/deploy-aruba.yml).
- Script di copia: [`scripts/deploy-ssh.sh`](../scripts/deploy-ssh.sh). Carica con `rsync` se il server lo ha, altrimenti con SFTP.
- Regole di `.htaccess`: [`scripts/lib/apache.mjs`](../scripts/lib/apache.mjs).
- Controllo del sito pubblicato: [`scripts/check-site.mjs`](../scripts/check-site.mjs). Fa solo richieste di lettura e non invia moduli.
