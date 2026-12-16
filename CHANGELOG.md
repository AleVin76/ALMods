# Changelog

## 0.2.31
- Permessi: i totali sono colonne con etichette brevi (`ok`, `tu`/`classif.`, `attesa`, `no`, `tot`) e valori allineati a destra; col puntatore su una colonna la riga sopra ne mostra il significato per esteso.
- Intestazione: tolte le unità dei token; sotto la versione, a destra, le dimensioni della finestra in righe × colonne.

## 0.2.30
- Titoli dei box (architetto, agenti, sessioni, registro, famiglie dei permessi) nel colore principale del tema.
- Il tasto "aggiorna" di sessioni e piani diventa l'icona 🔄.
- Permessi: i totali (`■ 12 consentiti  ■ 3 tu  ✗ 0 negati`) prendono il posto della riga "PERMESSI · verifiche", con il numero di controlli a destra; le celle `file` `shell` `altro` stanno sotto una linea, come quelle dei pannelli.

## 0.2.29
- Permessi: le celle `file` `shell` `altro` hanno lo stesso aspetto di quelle dei pannelli (agenti, task, …): spente attenuate, accese piene del colore principale del tema.

## 0.2.28
- Cornice disegnata: il terminale dipinge il bordo di un box sopra il suo contenuto, e copriva il titolo spostato sul bordo (PRINCIPALE spariva) e gli angoli `├` `┤`. Ora bordi superiore, divisori e bordo inferiore sono righe vere (`╭─ PRINCIPALE ─╮`, `├─ TASK ─┤`, `╰──╯`) e i lati due colonne `│` sovrapposte.

## 0.2.27
- Divisori dei box: i trattini hanno la lunghezza esatta che resta, quindi niente `…` in fondo e il titolo non viene più accorciato quando c'è spazio; la cella dell'indicatore braille ferma non lascia più un buco prima della fine della riga.

## 0.2.26
- Bordi uniti: i box di una colonna condividono una sola cornice. Il titolo del primo sta sul bordo superiore; dove due box si toccano una sola riga divisoria porta il titolo del successivo (`├─ AGENTI ─── ▲ ▼ ─┤`), con stato, posizione e frecce a destra. Ogni box costa una riga invece di tre; affiancati, una cornice per colonna e una per il registro.
- Box principale: 📦 compatta, 🖌️ clear, 📂 esplora, 📋 piani e 🔧 setup stanno sulla prima linea separatrice; la riga sforzo tiene solo il costo, "ultima req" ha la sua riga solo quando c'è.
- Permessi: le celle `file` `shell` `altro` accese si evidenziano senza aggiungere `▾`.
- "altri cicli" va nel titolo di AGENTI (`cicli 3`) quando gli agenti si vedono.
- Spazio: le altezze dei box fissi sono misurate su quello che mostrano, non stimate; gli elenchi arrivano fino all'ultima riga senza sforare.

## 0.2.25
- SESSIONI e REGISTRO SESSIONE scorrono come agenti e task: `▲` `▼` nell'intestazione con le righe visibili e una barra di scorrimento cliccabile a destra. Sessioni ricordate fino a 25 (prima 8, 5 visibili); il registro scorre così anche nelle app grafiche, e la rotellina sul pannello muove il registro (gli agenti se il registro è spento o non scorre).
- Spazio dei box: agenti (corsie), task, sessioni e registro si dividono tutte le righe libere; ognuno il suo minimo, poi il resto in parti uguali tra quelli che hanno ancora elementi. Un box spento o con pochi elementi lascia le sue righe agli altri; non c'è più il limite fisso di 9 task, 5 sessioni e 8 righe di registro.
- Permessi: le celle `file` `shell` `altro` (e i tasti `f` `s` `a`) sono interruttori come quelli dei pannelli: ognuna accende un box suo, anche più di uno insieme, e la scelta resta nelle sessioni successive. Il box (`PERMESSI · SHELL · 12 controlli`) sta sotto il box principale, mostra tutte le verifiche della famiglia, la più recente in alto, e scorre come gli altri; prende la sua parte dello spazio libero. Una verifica in attesa fa girare l'indicatore braille (ambra) a destra della cella della sua famiglia.

## 0.2.24
- Corsie degli agenti: tolto il numero davanti al compito (c'era solo sulle prime 9) e il suggerimento `1-N` nell'intestazione; si espandono con un click.
- TASK IN BACKGROUND: 9 righe visibili (prima 6) e fino a 30 task ricordati (prima 12); oltre le 9 l'elenco scorre con `▲` `▼` nell'intestazione e una barra di scorrimento cliccabile a destra, come le corsie.
- Corsie: la barra di scorrimento a destra si clicca: ogni punto porta l'elenco alla posizione corrispondente; la parte visibile (`┃`) nel colore degli agenti.

## 0.2.23
- Intestazione: le unità dei token in grigio, come prima la versione; la versione in grassetto nel colore del testo, come il costo.

## 0.2.22
- Intestazione: prima della versione, le unità dei token in ordine crescente, `tk < k < M` (`tk<k<M` sotto le 40 colonne), sempre visibili.
- Box: tutti con gli angoli arrotondati e il bordo blu (il secondo colore del tema); niente più bordi verdi, rossi, doppi o attenuati.
- PRINCIPALE: il turno sta dentro il box, sotto i grafici, dopo una linea; i permessi stanno in fondo allo stesso box, dopo una linea, quando hanno qualcosa da mostrare.

## 0.2.21
- Corsie: in ogni colonna l'icona a sinistra e il numero allineato a destra, così `🧠` `↑` `↓` stanno in colonna.
- Dettaglio dell'agente: `↗ apri la trascrizione` porta la trascrizione dell'agente nella vista principale; `↩ torna alla sessione` riporta alla conversazione.

## 0.2.20
- Agenti: oltre al contesto (`🧠`) e ai token ricevuti (`↓`, prima `📤`), i token inviati (`↑`: input e cache di tutte le richieste, sommati).
- Corsie: tolta la barra del tempo e l'asse sotto; il compito prende lo spazio, seguito da `🧠` `↑` `↓` in colonne allineate, durata e stato. Nei box stretti cadono `🧠`, poi `↑`, poi la durata.
- Schede: i tre valori su una riga (`🧠45k ↑1.2M ↓69k`).
- Dettaglio dell'agente: `🧠 45.2k contesto │ ↑ 1.2M inviati │ ↓ 69.4k ricevuti`.

## 0.2.19
- Corsie: in fondo allo spazio della barra, i token ricevuti dall'agente (`↓ 69.4k tk`, come nell'elenco di Claude Code), allineati in una colonna comune; la barra si accorcia di quanto serve e li omette se resterebbe sotto le 8 colonne.

## 0.2.18
- Task in background: tolta la colonna di stato davanti al tipo; dopo il tempo (cella fissa di 5 colonne) l'indicatore braille mentre il task è in corso, poi lo stato (`✓` `✗` `■`) al suo posto.

## 0.2.17
- Corsie: tolta la colonna di stato davanti al compito; lo stato (`✓` `✗` `■`) va nella cella dell'indicatore braille, a destra del tempo. L'agente espanso ha il compito in grassetto al posto di `▶`.
- Corsie: la durata ha una cella fissa di 5 colonne e la barra prende tutto lo spazio restante (prima avanzavano 2-3 colonne a destra).

## 0.2.16
- Intestazione: sotto il nome, una riga con la root del progetto (nome in grassetto, colore del modello principale) e la cartella corrente (nome in grassetto, colore degli agenti); le cartelle intermedie diventano `…` (`C:\PRJ\ALMods\…\tests`). Se coincidono, solo la root.

## 0.2.15
- Intestazione: sotto il nome, la cartella della sessione. Il path prima della cartella è tenue e, se non entra, si accorcia in mezzo (`C:\Users\…\ALMods`); il nome della cartella è in grassetto nel colore del testo.
- Uno spazio dopo la versione, che non tocca più il bordo.

## 0.2.14
- Schede agente: tolto il numero davanti al compito (c'è già `#N` sulla prima riga), che guadagna 3 caratteri. I tasti `1`–`9` espandono ancora la scheda con quel numero.

## 0.2.13
- Schede del box AGENTI su tre righe: in alto il numero dell'agente (`#2`) e, a destra, `⏱️` con il tempo di esecuzione seguito dall'indicatore braille (o dallo stato `✓` `✗` `■` a fine lavoro); poi il compito; poi le celle `🧠` │ `📤`. Tipo e modello restano nel dettaglio dell'agente.
- Corsie (più agenti delle schede): dopo il tempo di ogni agente in corso gira l'indicatore braille.

## 0.2.12
- Box principale: accanto al tasto 📦 un nuovo tasto 🖌️ (pennello) esegue `/clear` e inizia una conversazione nuova; come 📦, funziona solo tra un turno e l'altro.

## 0.2.11
- Box principale: il tasto `compatta` diventa l'icona 📦 (un pacco, come un archivio zip); il numero di compattazioni la segue come `×2` (`×~2` se dedotto) invece di ripetere l'icona. Anche nella vista ridotta il conteggio usa 📦 al posto di 🗜️, più visibile.

## 0.2.10
- Aggiornamenti: alla prima installazione ALMods attiva l'aggiornamento automatico del suo marketplace (Claude Code installa l'ultima versione a ogni avvio); durante la sessione controlla ogni 15/30/60 minuti (predefinito 30, regolabile o spegnibile nella pagina 🔧, con `↻ controlla ora`), installa la versione nuova e lancia `/reload-plugins` appena la sessione è ferma.
- Dichiarati nel contratto dei tipi gli stati `bgTasks` e `ctxLimit` (la validazione del plugin falliva).
- Titolo del pannello: `▌ᴀʟᴍᴏᴅꜱ` a sinistra in maiuscoletto, `ᴀʟ` e `ᴍᴏᴅꜱ` in due colori; a destra la versione del plugin. Tolti il modello e `AL LAVORO` / `INATTIVO` (restano nel box PRINCIPALE).

## 0.2.9
- Ultima riga del box principale: i tasti diventano icone, `esplora` 📂, `piani` 📋, `setup` 🔧 (ultimo).

## 0.2.8
- Riga dei pannelli: tolta la scritta `pannelli`; i tasti diventano celle che dividono la larghezza, l'intera cella è il tasto (come file/shell/altro), nell'ordine dei box (agenti, task, sessioni, registro); niente checkbox: il box acceso ha la cella evidenziata.
- Nuovo box TASK IN BACKGROUND: comandi shell in background, monitor e workflow della conversazione principale, con stato, durata e indicatore braille; si accende e spegne con la cella `task` nella riga dei pannelli (scelta memorizzata), e spento mostra l'indicatore accanto alla cella.
- Tutti i tasti hanno l'etichetta sottolineata.
- Box permessi: l'intera cella `file` / `shell` / `altro` è il tasto, non solo il nome; tolti i prefissi `f:` `s:` `a:` (i tasti `f`, `s`, `a` funzionano ancora).
- Box AGENTI spento e un agente in corso: l'indicatore braille gira accanto alla cella `agenti` nella riga dei pannelli.

## 0.2.7
- L'animazione sul bordo inferiore lascia il posto a un indicatore braille (`⠋⠙⠹…`) nell'angolo interno in alto a destra dei box principale e permessi (architetto: mentre è in consulto). La sua cella resta riservata anche da fermo.
- Titolo del box principale: `al lavoro` senza pallino.
- L'indicatore braille cambia tra colori brillanti mentre gira.
- Pulsante `compatta` nel box principale, prima del costo: compatta subito la chat (come `/compact`), tra un turno e l'altro.
- Il pulsante `suoni` diventa `setup` (anche `/almods setup`): la pagina delle impostazioni ha le sezioni SUONI e CONTESTO.
- Compattazione anticipata (in setup › CONTESTO): accesa, a fine turno ALMods compatta la chat da solo quando il contesto supera la soglia scelta (30–95%, predefinita 70%); scelta memorizzata.
- Box AGENTI: l'indicatore braille nell'angolo in alto a destra, mentre un agente è in corso, sostituisce le linee animate sopra e sotto le schede (tolto `hooks/rail.tsx`).
- Riga `pannelli`: anche `■ agenti`, per spegnere e riaccendere il box degli agenti; scelta memorizzata come le altre.

## 0.2.6
- Agenti in un box con bordo, titolo `AGENTI` in maiuscolo.
- Schede degli agenti: contesto `🧠` e token prodotti `📤` al posto di `ctx` e `out`, in due celle di tabella con i numeri allineati a destra; i passi restano nel dettaglio dell'agente.
- Dettaglio di un agente (click su scheda o corsia, o `1`–`9`): anche lì le celle `🧠` │ `📤`.

## 0.2.5
- Box principale: ultima riga `pannelli`, sotto una linea di separazione, con `■ sessioni` e `■ registro`, per spegnere e riaccendere i due box e dare le loro righe agli agenti; la scelta è memorizzata e vale anche nelle sessioni successive.
- Agenti in corsie: tutti nell'elenco, che prende le righe libere e scorre (`▲`/`▼`, barra di scorrimento, rotellina col registro spento); niente più `+N precedenti`. Sotto le barre l'asse del tempo, dall'avvio del primo agente a ora.
- Permessi: file, shell e altro in una tabella, una cella ciascuno con il numero allineato a destra; la cella aperta è evidenziata (sfondo nel colore dei permessi).
- L'animazione dei connettori ora scorre sul bordo inferiore del box a cui appartiene (principale e permessi mentre il modello lavora, architetto in consulto), solo sul tratto orizzontale, angoli esclusi; tolte le linee tra i box, che ora stanno uno sotto l'altro. Le linee di apertura e chiusura delle schede agenti restano.
- Titoli dei box SESSIONI e REGISTRO SESSIONE in maiuscolo.
- Esplora: negli artefatti e nei file della sessione l'estensione (`.md`, `.tsx`, `web` per una pagina pubblicata) compare in grassetto, in una colonna sua, prima dell'ora.

## 0.2.4
- Pagina **esplora** (pulsante `esplora` accanto a `piani`, o `/almods esplora`): naviga le cartelle del progetto e apre i file con il programma predefinito; in cima gli artefatti e i file creati o modificati nella sessione. Programmi e script non vengono avviati: si mostrano in Esplora risorse.
- Ultima riga del box principale: nei pannelli stretti restano solo i pulsanti.
- Esplora: elenco con barra di scorrimento e rotellina, navigazione da tastiera (frecce, pagine, Invio, ←, Canc), eliminazione di file e cartelle con conferma, nel Cestino di Windows.
- Esplora: le cartelle si aprono **ad albero**, sul posto (`▸`/`▾`, contenuto rientrato); `→` apre, `←` chiude o risale alla cartella che contiene (al primo livello si ferma).

## 0.2.3
- Contatore delle compattazioni con l'icona della pressa (`🗜️ N`), spostato nella riga dello sforzo, prima del costo, con un tooltip al passaggio del mouse.
- Piani: letti anche le tabelle `Stato`, le sezioni `Da fare`/`Fatti`, le fasi con lo stato nella riga `Stato:`, i piani chiusi e i file TODO; ricerca in tutto il progetto.
- Pagina **piani** (pulsante `piani` accanto a `suoni`, o `/almods piani`): i file dei piani trovati in tutto il progetto (`PIANO_*`, `plan`, `TODO`, cartelle `PIANI`/`plans`…), le liste di attività dell'agente e i piani della modalità piano del progetto, con descrizione, barra di completamento ed elenco dei passi.

## 0.2.2
- Registro scorrevole nel terminale: tutta la storia, la riga più recente in alto.
- Pulsante `suoni` nell'ultima riga del box principale; tolta la legenda dei colori in alto (una riga in più).
- Pannello **anteprime**: gli artefatti pubblicati nella sessione, con link e pulsante `↗ apri` per il browser; `apri subito` li apre da soli. Un prompt che chiede un'anteprima fa pubblicare a Claude un artefatto.
- Pagina dei suoni (`suoni` nel box principale o `/almods suoni`): un suono a fine attività e uno quando serve una risposta, ciascuno attivabile, scelto tra i suoni di Windows e da provare; le scelte restano tra le sessioni.

## 0.2.1
- Titolo del box principale invertito: `PRINCIPALE · <modello>`.
- Tolto il pulsante `[ALMODS]` sopra il prompt (e l'opzione `marker`): il pannello si apre e chiude solo con `/almods`.

## 0.2.0
- Testi in italiano (pannelli, log, comandi, opzioni in `/config`).
- Box principale: bordo verde quando al lavoro, rosso quando fermo; costo a destra sulla riga dello sforzo.
- Contatori 2x2 a larghezza piena: 🧠 contesto | ⏳ cache, 🕔 5h | 📅 7d. Barre colorate per consumo
  (verde < 50%, ambra < 80%, rosso). 5h/7d mostrano ora di rinnovo e conto alla rovescia live; la cache
  il tempo residuo (TTL risolto come Claude Code).
- Pannello «sessioni»: sessioni salvate del progetto, click per riprenderle; `/almods sessioni`, `/almods riprendi N`.
- `[ALMODS]`: pulsante sopra il prompt, a sinistra, su ogni superficie: apre e chiude il pannello laterale
  (verde e in grassetto quando è aperto). `/almods` senza argomenti fa lo stesso.
- Testo della status line (`ctx …`) spento di default (opzione `statusLine`).

## 0.1.0
- Base: fork of Flightdeck 0.6.2 (MIT), renamed to ALMods (`/almods`, state key `almods`).
