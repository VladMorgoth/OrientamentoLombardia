# Pubblicazione sul Play Store — guida operativa

L'app viene pubblicata come **Trusted Web Activity (TWA)**: un contenitore Android che apre
la PWA a schermo intero, senza barra del browser. Il codice resta uno solo — quello della PWA
— e l'app Android è un involucro di pochi KB che si aggiorna da sé quando aggiorni il sito.

> **Vincolo di tempo da tenere presente.** Il profilo sviluppatore è personale, quindi Google
> richiede un **test chiuso con almeno 12 tester attivi per 14 giorni consecutivi** prima di
> concedere l'accesso alla produzione. È il passaggio più lento di tutti: conviene avviarlo
> appena la prima build funziona, e completare nel frattempo la scheda del negozio.

---

## Stato: cosa è già pronto

| | |
|---|---|
| Icone PNG 192 e 512, normali e maskable | `app/icon-*.png` |
| Icona per la scheda Play Store, 512×512 senza trasparenza | `store/playstore-icon-512.png` |
| Grafica in evidenza 1024×500 | `store/feature-graphic-1024x500.png` |
| Manifest con icone PNG, `id`, `scope`, `display: standalone` | `app/manifest.webmanifest` |
| Informativa sulla privacy | `app/privacy.html` |
| jsPDF e html2canvas interni all'app (nessun CDN esterno) | `app/vendor/` |
| Bubblewrap installato | `node_modules/@bubblewrap/cli` |

Due modifiche fatte apposta per il Play Store, che vale la pena conoscere:

- **Librerie portate dentro l'app.** Prima jsPDF e html2canvas arrivavano da un CDN
  Cloudflare. Ora sono in `app/vendor/`: l'app non contatta più alcun servizio esterno, il
  PDF funziona anche offline e l'informativa privacy non deve dichiarare terze parti.
- **Informativa collegata** dalla schermata iniziale e dai risultati. Google la pretende
  raggiungibile sia dalla scheda del negozio sia dall'interno dell'app.

---

## Da completare prima di procedere

1. **Nome e email nell'informativa.** In `app/privacy.html` c'è un riquadro arancione
   tratteggiato con un promemoria: va sostituito con il titolare e un indirizzo email reale.
   Lo stesso indirizzo va indicato in Play Console. Senza questo l'app viene respinta.

2. **Pubblicare il sito con il push preparato** (vedi *Passaggio 0* qui sotto). Oggi
   `https://vladmorgoth.github.io/OrientamentoLombardia/` risponde 404: il sito non è mai
   stato pubblicato. Bubblewrap legge il manifest dall'indirizzo reale e la verifica del
   dominio avviene su quell'origine, quindi senza il sito online non si va avanti.

3. **Il repository `vladmorgoth.github.io`**, che serve la radice del dominio: lì va il file
   di verifica `.well-known/assetlinks.json` (contenuto al punto 3 della procedura).

---

## Passaggio 0 — far funzionare GitHub Pages

Il sito risulta spento e la causa è precisa: nel repository il file
`.github/workflows/deploy-pages.yml` **contiene il testo di `.gitignore`**. Nel caricamento
via browser i due contenuti si sono scambiati. Essendo YAML non valido, i tre tentativi del
20 novembre sono falliti *prima* di avviare qualsiasi job — per questo nella pagina Actions
non si vedono passaggi né log — e nessuna versione del sito è mai stata pubblicata.

Effetto collaterale: senza `.gitignore` sono finiti sul repository anche i 19 MB di dati
grezzi in `data_raw/`.

Entrambe le cose sono già sistemate in un commit locale pronto da inviare. Il repository
locale è stato inizializzato e collegato a `origin`, con un'identità che **non espone
l'email di lavoro**: i commit risultano da `VladMorgoth@users.noreply.github.com`, l'indirizzo
che GitHub mette a disposizione proprio per non pubblicare la propria email. Se preferisci
un'altra identità, cambiala con `git config user.email ...` e rifai il commit.

```
cd E:\J19235\Progetti\OrientamentoLombardia
git push origin main
```

La cronologia del repository non viene riscritta: il commit si appoggia sopra i tuoi tre.
Serviranno le credenziali GitHub, quindi lancialo tu dal terminale (con il prefisso `!`).
Se chiede una password, usa un **Personal Access Token** e non la password dell'account.

Poi, su GitHub, in **Settings → Pages**, la voce *Source* deve essere impostata su
**GitHub Actions** (non su *Deploy from a branch*): il workflow pubblica solo il contenuto di
`app/`, così la radice del sito è la pagina iniziale dell'applicazione e `tools/` con
`data_raw/` restano nel repository senza finire online.

Dopo un minuto circa questi indirizzi devono rispondere:

- `https://vladmorgoth.github.io/OrientamentoLombardia/`
- `https://vladmorgoth.github.io/OrientamentoLombardia/manifest.webmanifest`
- `https://vladmorgoth.github.io/OrientamentoLombardia/privacy.html`

> **Se Actions continua a dare problemi** c'è una via senza automazioni: rinomina la cartella
> `app` in `docs` e in *Settings → Pages* scegli *Deploy from a branch*, ramo `main`, cartella
> `/docs`. GitHub Pages pubblica direttamente da lì, senza workflow da far funzionare. In quel
> caso il workflow va cancellato e tutti i percorsi locali seguono il nuovo nome.

---

## Procedura

### 1. Primo avvio di Bubblewrap (da lanciare a mano)

Bubblewrap chiede conferma per scaricare JDK 17 e Android SDK (1-2 GB) in
`~/.bubblewrap/`. Il JDK 25 presente sul sistema non va bene: Bubblewrap vuole il 17.
Rispondi **Y** a entrambe le domande.

```
cd E:\J19235\Progetti\OrientamentoLombardia
npx bubblewrap init --manifest=https://vladmorgoth.github.io/OrientamentoLombardia/manifest.webmanifest --directory=android
```

Valori da indicare ai prompt (gli altri vanno bene come proposti):

| Campo | Valore |
|---|---|
| Application name | `Orientamento Scuole Superiori` |
| Short name | `Orientamento` |
| Application ID | `io.github.vladmorgoth.orientamentoscuole` |
| Display mode | `standalone` |
| Status bar color | `#5B6ABF` |
| Include support for Play Billing | `No` |
| Request geolocation permission | **`Yes`** |

> **L'Application ID è definitivo.** Una volta pubblicata, non può più essere cambiato:
> cambiarlo significa pubblicare una app diversa, perdendo recensioni e installazioni.

Poi crea il **keystore di firma**. Bubblewrap chiede dove salvarlo e due password: scegline di
robuste e **conservale in un gestore di password**.

> **Il keystore non va perso e non va messo su GitHub.** È la chiave con cui firmi gli
> aggiornamenti. Tienine una copia fuori dal computer (chiavetta o cloud privato). Il
> `.gitignore` esclude già `android/`, ma verifica di non caricarlo mai.

### 2. Build del pacchetto

```
cd android
npx bubblewrap build
```

Produce `app-release-bundle.aab`, il file da caricare su Play Console, e `app-release-signed.apk`
per le prove su dispositivo.

Per provarlo subito su un telefono Android collegato via USB con il debug attivo:

```
npx bubblewrap install
```

### 3. Verifica del dominio (toglie la barra del browser)

Recupera l'impronta SHA-256 della chiave di firma:

```
cd android
npx bubblewrap fingerprint list
```

Nel repository **`vladmorgoth.github.io`** crea il file `.well-known/assetlinks.json`:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "io.github.vladmorgoth.orientamentoscuole",
    "sha256_cert_fingerprints": ["QUI_IMPRONTA_SHA256"]
  }
}]
```

Deve rispondere su `https://vladmorgoth.github.io/.well-known/assetlinks.json`.

> **Attenzione all'impronta giusta.** Se attivi Play App Signing (consigliato, ed è il
> default), Google rifirma l'app con una **sua** chiave. In quel caso l'impronta da inserire è
> quella che trovi in Play Console sotto *Release → Setup → App integrity → App signing key
> certificate*, non quella del tuo keystore locale. Spesso si inseriscono **entrambe** le
> impronte nell'array, così funzionano sia le build locali sia quelle distribuite dal negozio.
> Se la barra del browser resta visibile, nel 90% dei casi è questo il motivo.

### 4. Scheda su Play Console

Testi pronti da incollare, nella sezione *Scheda principale del Store*.

**Nome dell'app** (max 30 caratteri)
```
Orientamento Scuole Superiori
```

**Descrizione breve** (max 80 caratteri)
```
Scopri quale scuola superiore ti somiglia, fra quelle vicino a casa.
```

**Descrizione completa** (max 4000 caratteri)
```
Scegliere la scuola superiore è una delle prime decisioni importanti della vita, e spesso
arriva quando si ha solo tredici anni. Questa applicazione nasce per rendere quella scelta
un po' meno confusa.

COME FUNZIONA

Rispondi a nove domande su quello che ti piace davvero: le materie che ti incuriosiscono, le
attività in cui ti trovi bene, i tuoi hobby, come preferisci imparare, che tipo di ambiente
scolastico ti farebbe stare meglio e quale organizzazione oraria ti sembra più sostenibile.

Non sono domande a risposta secca: per ogni voce indichi quanto ti piace, da "per nulla" a
"molto". Così il risultato tiene conto delle sfumature e non solo delle preferenze assolute.

LE SCUOLE VICINO A TE

Prima di iniziare dici da dove parti, con il GPS o scegliendo il tuo comune fra tutti quelli
della Lombardia, e quanti chilometri sei disposto a fare ogni giorno. L'applicazione cerca le
scuole in quel raggio e ti mostra quanto ciascun indirizzo di studio somiglia al tuo profilo,
con una percentuale di affinità.

Per ogni scuola trovi la distanza, se è statale o paritaria, l'indirizzo, il sito ufficiale,
l'email e la posizione sulla mappa. Puoi ordinare i risultati per affinità o per vicinanza.

COSA CONTIENE

• 1165 scuole secondarie di secondo grado di tutta la Lombardia
• Tutte le province: Milano, Brescia, Bergamo, Varese, Monza e Brianza, Pavia, Como,
  Cremona, Lecco, Mantova, Lodi, Sondrio
• 20 indirizzi di studio messi a confronto, dai licei agli istituti tecnici e professionali
• Dati tratti dagli open data del Ministero dell'Istruzione e del Merito

PORTA VIA I RISULTATI

Puoi scaricare un PDF con la classifica completa e tutte le risposte che hai dato: comodo per
ragionarci insieme ai genitori o per prepararsi agli open day. Oppure condividere il
riepilogo su WhatsApp.

FUNZIONA ANCHE SENZA INTERNET

Una volta installata l'applicazione funziona offline. Serve la connessione solo per aprire i
siti delle scuole o la mappa.

NESSUN DATO RACCOLTO

Non ci sono account da creare, pubblicità, cookie di profilazione o strumenti di analisi. La
posizione viene usata solo sul tuo dispositivo per calcolare le distanze e non viene mai
inviata a nessuno. Le risposte al questionario non lasciano il telefono. Se preferisci non
dare il permesso di localizzazione, puoi scegliere il comune da un elenco senza perdere
nulla.

UN AVVERTIMENTO ONESTO

Le percentuali sono uno spunto di riflessione, non un responso. Nessun questionario può
sostituire una visita agli open day, due parole con i professori o un confronto in famiglia.
E poiché la banca dati ministeriale classifica le scuole con le denominazioni storiche,
alcuni indirizzi recenti possono non comparire: per questo ogni risultato rimanda al sito
della scuola, dove trovi l'offerta formativa aggiornata.
```

**Altri campi**

| Campo | Valore |
|---|---|
| Categoria | Istruzione |
| Tag | Istruzione, Riferimento |
| Email di contatto | *(la tua, la stessa dell'informativa)* |
| URL informativa privacy | `https://vladmorgoth.github.io/OrientamentoLombardia/privacy.html` |
| Icona dell'app | `store/playstore-icon-512.png` |
| Grafica in evidenza | `store/feature-graphic-1024x500.png` |
| Screenshot telefono | minimo 2, serve farli (vedi sotto) |

**Screenshot.** Servono almeno due immagini da telefono, fra 1080×1920 e 1080×2400. Il modo
più semplice: apri l'app sul telefono e cattura la schermata iniziale, una domanda a scala di
gradimento e la pagina dei risultati. Tre schermate raccontano bene il flusso.

### 5. Sicurezza dei dati e classificazione

**Sezione "Sicurezza dei dati"** — da compilare con attenzione, è quella che fa respingere
più app:

| Domanda | Risposta |
|---|---|
| L'app raccoglie o condivide dati utente richiesti? | **No** |
| L'app usa la crittografia in transito? | Sì (il sito è su HTTPS) |
| Gli utenti possono richiedere la cancellazione dei dati? | Non applicabile, nessun dato raccolto |

La posizione viene *letta* sul dispositivo ma non *raccolta*: per Google "raccogliere"
significa trasmettere fuori dal dispositivo, e l'app non lo fa. Il permesso richiesto non
comporta una dichiarazione di raccolta, ma la motivazione deve essere coerente con
l'informativa.

**Classificazione dei contenuti** (questionario IARC): nessuna violenza, nessun contenuto
sessuale, nessuna interazione fra utenti, nessun acquisto, nessuna condivisione di posizione
con altri utenti. Esito atteso: PEGI 3.

**Pubblico di destinazione:** seleziona la fascia **13-17 anni e adulti**. Non indicare fasce
sotto i 13 anni, altrimenti scatta la Families Policy con requisiti molto più severi.

### 6. Test chiuso con 12 tester

1. In Play Console: *Test → Test chiuso → Crea una release*, carica l'AAB
2. Crea una lista di tester con almeno **12 indirizzi Gmail** (parenti, amici, compagni)
3. Condividi il link di partecipazione: ognuno deve **accettare l'invito e installare l'app**
4. Devono restare iscritti per **14 giorni consecutivi**: se scendono sotto 12, il contatore
   riparte
5. Dopo i 14 giorni compare *Richiedi accesso alla produzione* e si risponde a qualche
   domanda su come hai testato l'app

I tester possono essere persone di famiglia: devono solo avere un account Google e installare
l'app almeno una volta. È l'occasione per raccogliere riscontri reali da ragazzi della stessa
età.

---

## Da verificare sul primo dispositivo reale

1. **La geolocalizzazione dentro la TWA.** È il punto meno prevedibile: in una TWA il
   contenuto gira in Chrome, che gestisce il permesso. Per questo in `bubblewrap init` va
   risposto **Yes** alla richiesta del permesso di geolocalizzazione. Se sul telefono il
   pulsante "Usa la mia posizione" non funziona, il ripiego sulla scelta del comune mantiene
   l'app perfettamente usabile, ma va sistemato.
2. **Assenza della barra del browser**, che conferma la verifica del dominio.
3. **Funzionamento offline**: attiva la modalità aereo dopo il primo avvio e verifica che
   questionario, risultati e PDF funzionino.
4. **Icona sulla schermata home**, che non sia tagliata o con margini sbagliati.

---

## Aggiornamenti futuri

Il vantaggio della TWA: **i contenuti si aggiornano da soli**. Modifiche a domande,
archetipi, dati delle scuole o grafica si pubblicano aggiornando GitHub Pages, e gli utenti le
vedono senza passare dal Play Store.

Serve una nuova build solo per cambiamenti al contenitore: nome dell'app, icona, permessi o
adeguamento al target API richiesto da Google. In quel caso si incrementa
`appVersion`/`appVersionCode` in `android/twa-manifest.json`, si rilancia
`npx bubblewrap build` e si carica il nuovo AAB.
