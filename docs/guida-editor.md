# Guida per chi aggiorna il sito

Questa guida spiega come aggiornare i contenuti del sito BiomimX dal pannello di modifica, senza usare GitHub e senza installare nulla.

Il pannello è [Pages CMS](https://pagescms.org). I nomi delle sezioni e dei campi sono in italiano; i pulsanti del pannello sono in inglese, perché Pages CMS non ha la lingua italiana. I pulsanti che servono sono pochi e sono indicati qui tra virgolette. Pages CMS viene aggiornato spesso: un pulsante può avere un nome un po' diverso da quello scritto qui.

## In breve

1. Aprire [app.pagescms.org](https://app.pagescms.org) ed entrare con il proprio indirizzo email.
2. Scegliere la sezione nel menu a sinistra, per esempio **News**.
3. Aprire una voce, oppure crearne una nuova.
4. Compilare i campi e premere **"Save"** (per una voce nuova il pulsante può chiamarsi **"Create entry"**).
5. Dopo circa un minuto la modifica è sul sito.

## Entrare nel pannello

Si riceve un invito per email. L'invito vale 24 ore: se scade, chiederne un altro a chi gestisce il sito.

1. Aprire il link contenuto nell'email di invito.
2. Quando il pannello chiede di accedere, scegliere **"Continue with email"** e scrivere **lo stesso indirizzo che ha ricevuto l'invito**.
3. Arriva una seconda email con un codice di 6 cifre: copiarlo nel pannello.

Le volte successive basta aprire [app.pagescms.org](https://app.pagescms.org) e ripetere i passi 2 e 3. Non c'è nessuna password da ricordare.

Chi ha un account GitHub con accesso al repository può entrare con **"Sign in with GitHub"**.

## Cosa si trova nel pannello

| Sezione del pannello | Cosa contiene | Dove compare sul sito |
|---|---|---|
| **News** | Le notizie, una per voce | Pagina News, pagina della singola notizia, ultime notizie nella pagina iniziale |
| **Pubblicazioni** | L'elenco degli articoli scientifici | Pagina Publications, pagina iniziale, pagine dei modelli |
| **Poster** | I poster con il loro PDF | Pagina Posters |
| **Team** | Le persone | Pagina Team |
| **Partner e clienti** | I loghi di partner, clienti e affiliazioni | Pagina Partners; i clienti anche in pagina iniziale, Services e Products |
| **Finanziamenti** | I progetti finanziati | Pagina Funding |
| **Premi** | I premi ricevuti | Pagina Awards |
| **Pipeline dei modelli** | I modelli in sviluppo e il loro avanzamento | Pagina Models |
| **Testi dei modelli** | I testi delle pagine uKnee, uGut, uScar e i riassunti di uHeart | Pagine dei modelli |
| **Testi delle applicazioni** | I testi delle quattro pagine delle applicazioni | Pagine Applications |

In fondo al menu c'è **"Media"**: sono le cartelle delle immagini e dei PDF, una per sezione. Di solito non serve aprirle: le immagini si caricano direttamente dal campo della voce che si sta compilando.

Non si modificano dal pannello: la pagina iniziale, il menu, le pagine Services, Products, Technology e Company, i moduli di contatto, la cookie policy e il testo esteso della pagina uHeart. Per cambiarli bisogna chiedere a chi gestisce il sito.

## Salvare e pubblicare

- Finché non si preme **"Save"** nulla cambia sul sito. Quello che si sta scrivendo resta come bozza nel proprio browser, su quel computer.
- **"Save" pubblica**, e così **"Create entry"** per una voce nuova. Non c'è un passaggio di approvazione: dopo circa un minuto la modifica è visibile a tutti.
- Se un campo obbligatorio è vuoto o un valore non è valido, il pannello segnala il campo e non salva. Correggere e premere di nuovo **"Save"**.
- Ogni salvataggio resta registrato con data e autore. Se si salva qualcosa per sbaglio, chi gestisce il sito può riportare la voce alla versione precedente.
- Se dopo alcuni minuti la modifica non compare, ricaricare la pagina del sito. Se ancora non compare, avvisare chi gestisce il sito: quando una pubblicazione non riesce, resta online la versione precedente e nulla va perso.

## Aggiungere una notizia

1. Aprire **News** e premere **"Nuova notizia"**.
2. Compilare:
   - **Titolo.** Dal titolo nasce l'indirizzo della pagina. Se in seguito si corregge il titolo, l'indirizzo resta quello iniziale.
   - **Data.** Il giorno della notizia. Per un evento, il primo giorno.
   - **Ultimo giorno.** Solo per eventi di più giorni. Altrimenti lasciare vuoto.
   - **Data scritta a mano.** Quasi sempre da lasciare vuota. Serve quando non si conosce il giorno esatto: il sito mostra questo testo al posto della data, per esempio `May 2027`.
   - **Categoria.** Decide l'etichetta della notizia. Le notizie di categoria **Vita aziendale** compaiono nell'elenco ma non nella pagina iniziale.
   - **Riassunto.** Una o due frasi, al massimo 220 caratteri.
   - **Immagine principale** e **Altre immagini.** Facoltative. Vedere [Immagini e PDF](#immagini-e-pdf).
   - **Pulsanti con link.** Facoltativi. Ogni voce ha il testo del pulsante e l'indirizzo. L'indirizzo è completo (`https://...`) per un sito esterno, oppure inizia con `/` per una pagina di questo sito, per esempio `/models/uheart/`.
   - **Testo.** Il testo della notizia. Vedere [Scrivere il testo](#scrivere-il-testo).
3. Premere **"Save"**.

Il sito è in inglese: titolo, riassunto e testo vanno scritti in inglese.

Per **correggere** una notizia, aprirla dall'elenco, cambiare i campi e premere **"Save"**. Per **eliminarla**, usare il menu con i tre puntini accanto alla voce e scegliere **"Delete"**.

## Aggiungere una pubblicazione

Le pubblicazioni sono un unico elenco in una sola pagina del pannello.

1. Aprire **Pubblicazioni**.
2. Premere **"Add item"** in fondo all'elenco. La nuova voce si può trascinare in alto; l'ordine sul sito dipende comunque dal mese di pubblicazione, non dalla posizione nell'elenco.
3. Compilare:
   - **Codice interno.** Un nome breve e unico, solo lettere minuscole, numeri e trattini, per esempio `uheart-arrhythmia-2027`. Non va cambiato dopo.
   - **Titolo dell'articolo**, **Autori**, **Rivista.**
   - **Mese di pubblicazione.** Anno e mese, nel formato `2027-03`.
   - **DOI.** Solo il codice, per esempio `10.1002/advs.202500374`, senza `https://doi.org/` davanti.
   - **Tipo.** Da lasciare vuoto per un articolo.
   - **Modelli trattati.** La pubblicazione compare anche nelle pagine dei modelli scelti.
   - **In evidenza nella pagina iniziale.** Da attivare per mostrarla nella pagina iniziale.
4. Premere **"Save"**.

Attenzione: in questa pagina **"Save" salva tutto l'elenco**. Non eliminare né svuotare le altre voci.

## Aggiungere un poster

1. Aprire **Poster** e premere **"Nuovo poster"**.
2. **Codice:** la lettera P e tre cifre, per esempio `P024`. Usare il primo numero libero: l'elenco mostra i codici già usati.
3. Compilare titolo, modello, congresso e anno.
4. **File PDF del poster:** caricare il PDF (al massimo 20 MB).
5. **Anteprima:** caricare un'immagine PNG o JPG della prima pagina del poster. Il sito non la crea da solo.
6. Premere **"Save"**.

## Aggiungere o aggiornare una persona del team

1. Aprire **Team** e premere **"Nuova persona"**, oppure aprire una persona esistente.
2. **Sezione della pagina Team** decide in quale gruppo compare (Team, Advisor, Collaboratori, Alumni, Tirocinanti). Quando una persona lascia l'azienda, basta cambiare questo campo.
3. **Posizione nell'elenco** è un numero: le persone sono mostrate dal numero più piccolo al più grande. Per inserire una persona tra due esistenti, usare un numero intermedio.
4. **Foto:** obbligatoria, meglio quadrata e con il volto al centro.
5. Premere **"Save"**.

**Partner e clienti**, **Finanziamenti** e **Premi** funzionano nello stesso modo: una voce per elemento, con sezione o stato, posizione nell'elenco e immagine.

## Aggiornare la pipeline dei modelli

Aprire **Pipeline dei modelli**, aprire la riga del modello e cambiare **Avanzamento**: un numero da 0 a 100 che allunga la barra (`0` Ideation, `30` Proof of concept, `65` Experimental validation, `100` Ready). Poi **"Save"**.

## Testi dei modelli e delle applicazioni

In queste due sezioni si correggono i testi delle pagine esistenti. Non si possono creare né eliminare pagine. Le pagine sono fatte di blocchi (sezioni, risultati con figura, casi d'uso): ogni blocco si apre con un clic e si può spostare trascinandolo.

Ogni figura ha una **descrizione**: è la frase letta a chi non può vedere l'immagine. Se si cambia la figura, aggiornare anche la descrizione.

## Immagini e PDF

- Un'immagine si carica dal campo della voce: fare clic sul campo, poi **"Upload"** e scegliere il file dal computer. Per riusare un'immagine già caricata, sceglierla dall'elenco che si apre.
- Formati ammessi: JPG, PNG, WebP, fino a 5 MB. I PDF fino a 20 MB.
- Non serve ridurre le immagini prima di caricarle: il sito crea da solo le versioni leggere. Bastano 2000 pixel sul lato lungo.
- Ogni sezione ha la sua cartella. Il campo mostra solo la cartella giusta: non cercare di usare in una notizia un'immagine del team, o il contrario. Se serve la stessa immagine in due sezioni, caricarla due volte.
- Dare al file un nome chiaro prima di caricarlo, per esempio `eurotox-2027-stand.jpg`. Spazi e accenti vengono tolti in automatico.
- **Non eliminare e non rinominare dalla sezione "Media" un'immagine usata sul sito.** Se una voce usa un'immagine che non esiste più, la pubblicazione si ferma e le modifiche successive non compaiono finché l'immagine non viene rimessa.
- Nel testo di una notizia non si inseriscono immagini: si usano i campi **Immagine principale** e **Altre immagini**.

## Scrivere il testo

I campi di testo lungo hanno una barra con i comandi principali: grassetto, corsivo, titoli, elenchi, link.

- Per un link, selezionare le parole e usare il comando del link. Per una pagina di questo sito, l'indirizzo inizia con `/`, per esempio `/models/uknee/`.
- Quando si incolla da Word o da una pagina web, controllare il risultato: conviene incollare come testo semplice e rimettere a mano grassetti e link.
- Il campo ha due modi, **"Editor"** e **"Source"**. Usare "Editor". "Source" mostra il testo in formato Markdown e serve solo a chi lo conosce.
- Non usare i titoli per fare il testo grande: i titoli servono a dividere un testo lungo in parti.

## Cose da non fare

- Non svuotare un campo obbligatorio per "toglierlo": il pannello non lo permette, e se serve una modifica alla struttura bisogna chiederla.
- Non eliminare una voce per nasconderla un momento: l'eliminazione è immediata e pubblica.
- Non cambiare il **Codice interno** di pubblicazioni e pipeline, né il **Codice** di un poster già pubblicato.
- Non lavorare in due sulla stessa voce nello stesso momento. In particolare **Pubblicazioni** e **Pipeline dei modelli** sono un file unico ciascuna: se due persone le modificano insieme, il pannello avvisa la seconda e le chiede quale versione tenere. Nel dubbio, ricaricare la pagina e rifare la modifica.

## Se qualcosa non funziona

| Cosa succede | Cosa fare |
|---|---|
| Il pannello non mostra nessun sito dopo l'accesso | Si è entrati con un indirizzo diverso da quello invitato. Uscire e rientrare con l'indirizzo giusto, oppure chiedere un nuovo invito. |
| Non arriva l'email con il codice | Controllare la posta indesiderata e riprovare dopo un minuto. |
| "Save" segnala un errore su un campo | Leggere il messaggio sotto il campo: di solito è un campo obbligatorio vuoto, un indirizzo scritto male o un riassunto troppo lungo. |
| La modifica è salvata ma non compare sul sito dopo cinque minuti | Avvisare chi gestisce il sito, dicendo quale voce è stata modificata e a che ora. |
| È stata salvata una cosa sbagliata | Correggerla e salvare di nuovo. Per tornare alla versione precedente di una voce, chiedere a chi gestisce il sito. |

## Per chi gestisce il sito

- **Invitare una persona:** nel pannello, aprire il sito, poi **"Collaborators"** nel menu a sinistra, **"Invite collaborator"**, scrivere l'indirizzo email. Tutte le persone invitate hanno lo stesso accesso: possono modificare tutte le sezioni elencate sopra. Per togliere l'accesso, eliminare la persona dallo stesso elenco.
- **Provare senza pubblicare:** il pannello lavora su un ramo del repository. Solo il ramo `main` viene pubblicato. Per fare prove, fare clic sul nome del sito in alto a sinistra, aprire **"Branch: main"**, scegliere **"Create branch…"** e dare un nome, per esempio `prova-pannello`. I salvataggi fatti su quel ramo non toccano il sito. Per tornare al sito vero, scegliere di nuovo `main` dallo stesso menu. Creare un ramo è possibile solo a chi è entrato con GitHub.
- **Cronologia:** ogni salvataggio è un commit nel repository, visibile su GitHub nella pagina "Commits". I salvataggi delle persone invitate per email sono registrati a nome dell'app Pages CMS.
- **Se la pubblicazione si ferma:** su GitHub, nella scheda "Actions", la riga rossa "Deploy to GitHub Pages" indica il file e il campo che hanno causato l'errore. Il sito resta alla versione precedente finché l'errore non è corretto.
- **Moduli del pannello:** sono descritti nel file `.pages.yml`. Come modificarlo è spiegato nel `README.md`.
