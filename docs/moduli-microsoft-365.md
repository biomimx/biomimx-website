# Moduli del sito: invio con Microsoft 365

Questa guida spiega come collegare i due moduli del sito ("Talk to a scientist" e "Request a quote") alla posta di BiomimX, e come rinnovare il segreto prima che scada.

> **Stato: non ancora provato dal vero.** Il programma è stato provato solo con un finto server Microsoft sul computer di sviluppo. La consegna reale di un'email si potrà provare solo dopo i passi 1-4 di questa guida, che richiedono l'accesso a Microsoft 365 e allo spazio Aruba.

## In breve

- I moduli spediscono un'email **da webmaster@biomimx.com a info@biomimx.com**. Rispondendo a quell'email si risponde al visitatore.
- Al visitatore non arriva nessuna email automatica: vede una pagina di conferma (`/contact/sent/` oppure `/request-a-quote/sent/`). Le visite a queste due pagine contano i moduli inviati.
- Se l'invio non riesce, il visitatore legge: "Your message could not be sent. Please write to info@biomimx.com."
- Una copia di ogni email resta nella Posta inviata di webmaster@.
- Il destinatario è scritto nel file di configurazione sul server. Il modulo non può essere usato per scrivere ad altri.
- **Sul sito di prova (GitHub Pages) non cambia nulla:** i moduli continuano a dire che non viene inviato niente. L'invio si attiva solo nella versione costruita per Aruba.

## Che cosa tocca e che cosa no

| Si tocca | Non si tocca |
| --- | --- |
| L'app "BX - Sito WordPress" in Microsoft Entra: un segreto in più | Il segreto che usa oggi WordPress, che continua a funzionare |
| Exchange Online: un permesso nuovo, limitato a webmaster@ | Le caselle di posta, i loro contenuti, le regole |
| Sullo spazio Aruba: un file nella cartella `biomimx-private` del nuovo sito | WordPress, il DNS, le caselle PEC e ogni altra impostazione del piano Aruba |

I passi 1, 2 e 3 si possono fare in qualsiasi momento: non cambiano il comportamento del sito attuale. Il passo 4 si può fare solo dopo che il nuovo sito è stato copiato sullo spazio Aruba (vedi [pubblicazione-aruba.md](pubblicazione-aruba.md)).

## Che cosa serve

- Un account amministratore di Microsoft 365 che faccia parte del gruppo "Organization Management" di Exchange Online. L'amministratore globale ne fa parte.
- Un computer con PowerShell. Su Windows c'è già. Su Mac si installa da [questa pagina di Microsoft](https://learn.microsoft.com/powershell/scripting/install/installing-powershell-on-macos).
- L'accesso al pannello di controllo Aruba (File Manager), solo per il passo 4.

## Passo 1. Annotare tre identificativi

1. Apri [entra.microsoft.com](https://entra.microsoft.com) con l'account amministratore.
2. Nel menu a sinistra apri **Applicazioni aziendali** (in inglese "Enterprise applications"). Se l'app non compare nell'elenco, togli il filtro "Tipo di applicazione" e cercala per nome.
3. Apri **BX - Sito WordPress**.
4. Nella pagina Panoramica annota:
   - **ID applicazione** ("Application ID");
   - **ID oggetto** ("Object ID").
5. Nel menu a sinistra apri **Registrazioni app** ("App registrations"), poi **BX - Sito WordPress**, e annota l'**ID della directory (tenant)** ("Directory (tenant) ID").

> **Attenzione all'ID oggetto.** Va preso dalla pagina "Applicazioni aziendali". Anche la pagina "Registrazioni app" mostra un "ID oggetto", ma è un altro valore e con quello i comandi del passo 2 non funzionano.

Questi tre valori non sono segreti, ma non serve scriverli nel repository.

## Passo 2. Permettere all'app di spedire solo da webmaster@

Questo passo dà all'app il permesso di spedire posta **solo** dalla casella webmaster@biomimx.com. Senza questo limite, un'app con il permesso di invio potrebbe spedire a nome di qualsiasi casella dell'azienda.

### 2.1 Controllare che non ci sia già un permesso generale

1. In Entra, **Registrazioni app > BX - Sito WordPress > Autorizzazioni API**.
2. Guarda la colonna **Tipo**. Le righe di tipo "Delegata" servono a WordPress: lasciale come sono.
3. Se c'è una riga **Mail.Send** di tipo **Applicazione**, l'app può già spedire a nome di chiunque. In quel caso fermati e segnalalo: quella riga va tolta, ma prima bisogna capire se qualcosa la usa.
4. **Non aggiungere** Mail.Send di tipo Applicazione. Il permesso giusto è quello del punto 2.2, che si dà da Exchange e non da questa pagina.

### 2.2 Dare il permesso limitato

Apri PowerShell e scrivi i comandi uno alla volta. Sostituisci i valori tra `<` e `>` con quelli annotati al passo 1.

```powershell
Install-Module -Name ExchangeOnlineManagement -Scope CurrentUser
Connect-ExchangeOnline -UserPrincipalName <il tuo account amministratore>
```

Il primo comando installa gli strumenti di Exchange e serve solo la prima volta. Il secondo apre la finestra di accesso.

```powershell
New-ServicePrincipal -AppId "<ID applicazione>" -ObjectId "<ID oggetto>" -DisplayName "BX - Sito WordPress"
```

Fa conoscere l'app a Exchange. Se risponde che esiste già, va bene: prosegui.

```powershell
New-ManagementScope -Name "Sito web - solo webmaster" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'webmaster@biomimx.com'"
```

Crea un "ambito" che contiene solo la casella webmaster@.

```powershell
New-ManagementRoleAssignment -Name "Sito web - invio da webmaster" -App "<ID oggetto>" -Role "Application Mail.Send" -CustomResourceScope "Sito web - solo webmaster"
```

Dà all'app il permesso di invio, solo dentro quell'ambito.

### 2.3 Verificare

```powershell
Test-ServicePrincipalAuthorization -Identity "<ID oggetto>" -Resource "webmaster@biomimx.com" | Format-Table
Test-ServicePrincipalAuthorization -Identity "<ID oggetto>" -Resource "info@biomimx.com" | Format-Table
Disconnect-ExchangeOnline
```

Risultato atteso:

- per **webmaster@** una riga con ruolo `Application Mail.Send` e **InScope = True**;
- per **info@** la stessa riga con **InScope = False**. Vuol dire che l'app non può spedire a nome di info@. Può comunque scrivere *a* info@, che è quello che serve.

Se il risultato è diverso, fermati e segnalalo prima di proseguire:

- **False per webmaster@:** l'ambito non contiene la casella. Va controllato come è fatta webmaster@ (casella, casella condivisa, gruppo).
- **True anche per info@:** le due caselle sono la stessa, cioè uno dei due indirizzi è un indirizzo secondario (alias) dell'altro. L'ambito comprende tutti gli indirizzi di una casella.

Il permesso può richiedere **da 30 minuti a 2 ore** per diventare effettivo. Il comando di verifica invece risponde subito.

### Per tornare indietro

```powershell
Remove-ManagementRoleAssignment "Sito web - invio da webmaster"
Remove-ManagementScope "Sito web - solo webmaster"
```

## Passo 3. Creare un segreto dedicato al nuovo sito

Il segreto che esiste oggi è scritto nel database di WordPress e verrà eliminato quando WordPress sarà spento. Il nuovo sito ne usa uno suo.

1. In Entra, **Registrazioni app > BX - Sito WordPress > Certificati e segreti > Segreti client**.
2. **Nuovo segreto client**. Descrizione: `Nuovo sito - moduli`. Scadenza: **24 mesi**, la durata massima.
3. Premi Aggiungi. **Copia subito la colonna "Valore"**: dopo aver lasciato la pagina non si può più leggere. La colonna "ID segreto" non serve.
4. Conserva il valore in un gestore di password. Non scriverlo in un'email, in una chat o nel repository.
5. Annota la data di scadenza e metti un promemoria **un mese prima**.

Non eliminare il segreto vecchio: WordPress lo usa ancora.

## Passo 4. Caricare il file di configurazione su Aruba

Da fare quando il nuovo sito è già sullo spazio Aruba, nella cartella di prova o nella posizione definitiva. La pubblicazione crea, accanto a `index.html` del nuovo sito, la cartella `biomimx-private`, che contiene `form-config.example.php`.

1. Scarica sul tuo computer il file [`server/biomimx-private/form-config.example.php`](../server/biomimx-private/form-config.example.php) e rinominalo **`form-config.php`**.
2. Aprilo con un editor di testo semplice (Blocco note su Windows, TextEdit in modalità "solo testo" su Mac; non Word).
3. Scrivi i tre valori tra gli apici, senza spazi:

   ```php
   'tenant_id' => 'ID della directory (tenant) del passo 1',
   'client_id' => 'ID applicazione del passo 1',
   'client_secret' => 'Valore del segreto del passo 3',
   ```

   Le righe `sender` e `recipient` sono già compilate con webmaster@biomimx.com e info@biomimx.com.
4. Nel pannello di controllo Aruba apri il **File Manager** ed entra nella cartella `biomimx-private` del nuovo sito:
   - durante la prova in sottocartella: `/web/htdocs/www.biomimx.com/home/<sottocartella di prova>/biomimx-private/`;
   - dopo il lancio: `/web/htdocs/www.biomimx.com/home/biomimx-private/`.
5. Carica lì `form-config.php`. Non toccare altre cartelle.
6. Cancella il file dal tuo computer, oppure conservalo nel gestore di password.

La pubblicazione automatica del sito non sovrascrive e non cancella questo file.

## Passo 5. Controllare che funzioni

Sostituisci `<sito>` con l'indirizzo del nuovo sito su Aruba (per esempio `https://www.biomimx.com/<sottocartella di prova>`).

1. **Il file non si legge dal web.** Apri `<sito>/biomimx-private/form-config.php`. Deve comparire un errore "403 Forbidden". Se compare altro, segnalalo subito e non proseguire.
2. **La configurazione è valida.** Apri `<sito>/api/form.php?check=1`. Risposta attesa:

   ```json
   {"ok":true,"config":"ok","storage":"ok","microsoft":"ok"}
   ```

   | Risposta | Significato | Che cosa fare |
   | --- | --- | --- |
   | `"config":"missing"` | Il file non c'è o ha un altro nome | Ricontrolla cartella e nome: `form-config.php` |
   | `"config":"incomplete"` | Manca un valore o c'è un errore di battitura (per esempio un apice) | Correggi il file e ricaricalo |
   | `"storage":"not-writable"` | Il sito non può scrivere nella cartella `biomimx-private` | Segnalalo: vanno corretti i permessi della cartella |
   | `"microsoft":"secret-invalid"` | È stato copiato l'"ID segreto" invece del "Valore", o il valore è incompleto | Crea un nuovo segreto (passo 3) e ricarica il file |
   | `"microsoft":"secret-expired"` | Il segreto è scaduto | Vedi "Rinnovare il segreto" |
   | `"microsoft":"application-not-found"` o `"tenant-not-found"` | Uno dei due identificativi è sbagliato | Ricontrolla il passo 1 |
   | `"microsoft":"network"` | Lo spazio Aruba non raggiunge Microsoft | Segnalalo |

   Questo controllo prova l'accesso a Microsoft ma **non** spedisce email e non prova il permesso del passo 2.
3. **L'email arriva.** Compila e invia tutti e due i moduli dal sito. Per ciascuno controlla che:
   - compaia la pagina di conferma;
   - l'email arrivi a info@biomimx.com, con mittente webmaster@;
   - premendo Rispondi, il destinatario sia l'indirizzo scritto nel modulo;
   - l'email non sia finita nella posta indesiderata.
4. Se compare il messaggio di errore, apri con il File Manager il file `biomimx-private/data/form.log`: l'ultima riga dice perché. I casi più comuni:

   | Nel registro | Significato |
   | --- | --- |
   | `send: http-403 ErrorAccessDenied` | Il permesso del passo 2 manca, oppure non è ancora effettivo (attendere fino a 2 ore) |
   | `send: http-404 ... (mailbox ... not found)` | La casella webmaster@ non esiste con quel nome |
   | `sign-in: network` o `send: network` | Lo spazio Aruba non ha raggiunto Microsoft |
   | `sign-in: secret-expired` | Il segreto è scaduto |
   | `blocked`, `spam` | L'invio è stato fermato dai controlli antispam descritti sotto |

## Rinnovare il segreto

Il segreto scade alla data scelta al passo 3. **Dal giorno della scadenza i moduli smettono di spedire:** il visitatore vede il messaggio che invita a scrivere a info@biomimx.com, ma nessuno in azienda riceve un avviso. Per questo serve il promemoria.

Un mese prima della scadenza:

1. Ripeti il **passo 3**: crea un segreto nuovo. Il vecchio continua a funzionare fino alla sua scadenza, quindi non c'è interruzione.
2. Con il File Manager di Aruba scarica `biomimx-private/form-config.php`, sostituisci solo il valore di `client_secret` e ricaricalo nella stessa cartella, sovrascrivendo.
3. Apri `<sito>/api/form.php?check=1` e controlla che risponda `"microsoft":"ok"`.
4. Invia un modulo di prova.
5. In Entra elimina il segreto vecchio.
6. Metti il promemoria per la nuova scadenza.

Se il segreto è già scaduto, i passi sono gli stessi: i moduli riprendono a funzionare appena il file nuovo è caricato.

## Quando WordPress verrà spento

1. In Entra elimina il segreto vecchio, quello usato da WordPress.
2. Le autorizzazioni di tipo "Delegata" dell'app non servono più al nuovo sito. Si possono togliere, dopo aver verificato che nient'altro usi l'app.

## Come vengono fermati i messaggi indesiderati

Nessun servizio esterno e nessun cookie: il browser del visitatore parla solo con il sito.

| Controllo | Che cosa ferma | Perché questo |
| --- | --- | --- |
| Campo trappola, invisibile alle persone | I programmi che compilano tutti i campi | Non chiede nulla al visitatore. Se viene riempito, la risposta è un errore che invita a scrivere per email, così un'eventuale persona reale non crede di aver inviato |
| Tempo minimo di 3 secondi tra apertura e invio, con un orario firmato dal server | I programmi che inviano senza aprire la pagina o in modo istantaneo | Il visitatore non se ne accorge: la pagina attende da sola. L'orario firmato scade dopo 2 ore e la pagina ne chiede uno nuovo |
| Provenienza: l'invio deve partire da una pagina del sito | Gli invii da altri siti o da programmi che non dichiarano la provenienza | Nessun costo per il visitatore |
| Limiti: 5 invii all'ora per visitatore, 100 al giorno in tutto | Le raffiche | Protegge la casella info@ e la reputazione di webmaster@ anche se gli altri controlli vengono superati |
| Contenuto: link nel nome o nell'azienda, codice per link, più di 5 link nel messaggio | La pubblicità | Un messaggio vero può contenere qualche link, per esempio a un articolo |

I moduli richiedono JavaScript. A chi lo ha disattivato il modulo dice di scrivere a info@biomimx.com.

Non c'è un CAPTCHA. Se lo spam dovesse superare questi controlli, il passo successivo è aggiungerne uno: va valutato insieme alla cookie policy.

## Dati conservati sul server

Da riportare a chi segue la privacy, per l'informativa:

- Il contenuto dei moduli **non viene salvato sul sito**: viene solo spedito per email. Resta nella casella info@ e nella Posta inviata di webmaster@.
- Per i limiti di invio il sito conserva, per due giorni al massimo, un codice ricavato dall'indirizzo IP del visitatore. Dal codice non si risale all'indirizzo.
- Il registro `form.log` contiene data, modulo ed esito di ogni invio. Non contiene nomi, indirizzi email, indirizzi IP né testi.

## Per chi sviluppa

- Programma: [`server/api/form.php`](../server/api/form.php). Richiede PHP 8.0 o successivo con cURL. Non usa database, sessioni o cookie.
- Campi dei due moduli: [`src/data/forms.json`](../src/data/forms.json), usato sia dalle pagine sia dal programma.
- L'invio si attiva costruendo il sito con `FORMS_BACKEND=php`. Senza quella variabile non viene pubblicato nessun file PHP e le pagine di conferma non esistono.
- Prove: `npm run test:forms` avvia il server di PHP e un finto server Microsoft sul computer. Non esce nessuna richiesta verso Internet e non parte nessuna email.
