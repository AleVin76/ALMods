# Manuale di ALMods

ALMods è una mod di Claude Code che mostra in un pannello laterale cosa sta facendo la sessione: il
modello e i suoi consumi, i limiti del piano, la cache, i permessi, i subagenti, i turni e le sessioni
salvate. Tutti i dati vengono da eventi reali della sessione; niente esce dal computer, salvo il controllo degli
aggiornamenti, che legge il repository del marketplace (vedi [Setup](#setup)).

È un fork di [Flightdeck](https://github.com/scasella/claude-flightdeck) 0.6.2 (licenza MIT), tradotto
in italiano e personalizzato.

- [Aprire e chiudere il pannello](#aprire-e-chiudere-il-pannello)
- [Intestazione](#intestazione)
- [Box principale](#box-principale)
- [Architetto](#architetto)
- [Permessi](#permessi)
- [Agenti](#agenti)
- [Task in background](#task-in-background)
- [Altri cicli](#altri-cicli)
- [Turno](#turno)
- [Anteprime](#anteprime)
- [Sessioni](#sessioni)
- [Registro sessione](#registro-sessione)
- [Spazio dei box](#spazio-dei-box)
- [Piani](#piani)
- [Setup](#setup)
- [Riepilogo sopra il prompt](#riepilogo-sopra-il-prompt)
- [Comandi e tasti](#comandi-e-tasti)
- [Opzioni](#opzioni)
- [Cosa è dedotto e non misurato](#cosa-è-dedotto-e-non-misurato)

---

## Aprire e chiudere il pannello

| Come | Cosa fa |
| --- | --- |
| `/almods` | apre il pannello se è chiuso, lo chiude se è aperto |
| `/almods apri`, `/almods chiudi` | apre, chiude |
| All'avvio | con l'opzione `openOnStart` il pannello si apre da solo nei terminali larghi almeno 144 colonne |

Il pannello si aggancia accanto alla trascrizione quando Claude Code è a schermo intero; altrimenti
compare sopra il prompt come [riepilogo](#riepilogo-sopra-il-prompt). Con il pannello selezionato
(`ctrl+x tab`) funzionano i [tasti](#comandi-e-tasti).

## Intestazione

In cima, a sinistra, il nome `▌ᴀʟᴍᴏᴅꜱ` in maiuscoletto dopo una barra colorata (`ᴀʟ` nel colore del modello
principale, `ᴍᴏᴅꜱ` in quello degli agenti) e, se c'è un architetto, `· ARCHITETTO IN CONSULTO` o `REPERIBILE`;
a destra la versione del plugin (`v0.2.31`, in grassetto come il costo) e, sotto, le dimensioni della finestra in
righe × colonne (`48×64`, in grigio). Sotto, dopo la stessa barra, una sola riga con la root del progetto e il path
corrente: il path prima della root è tenue e, se non entra, si accorcia in mezzo (`C:\Users\…\ALMods`, poi `…\ALMods`);
il nome della root è in grassetto nel colore del modello principale. Se la sessione lavora in una sottocartella, segue
il nome della cartella corrente in grassetto nel colore degli agenti, con `…` al posto delle cartelle intermedie
(`C:\PRJ\ALMods\…\tests`); se è fuori dalla root, la segue dopo `→`. Se coincidono, si vede solo la root. Il modello e il suo stato sono nel box PRINCIPALE. Ogni ruolo ha il suo colore, preso dal tema: il titolo dei box usa
quello del modello principale, degli agenti, dei permessi o dell'architetto. Tutti i box hanno gli angoli arrotondati e il bordo
nel secondo colore del tema (blu, quello degli agenti).

I tasti si riconoscono dalla sottolineatura (`esplora`, …) o sono icone (📦 🖌️ 📂 📋 🔧); le celle dei pannelli e dei permessi sono tasti per intero.

I pannelli senza nulla da mostrare non occupano spazio: in una sessione senza subagenti vedi solo il box
principale, le sessioni e il registro. I titoli dei box sono nel colore principale del tema. I box di una colonna condividono **una sola cornice**: il titolo
del primo sta sul bordo superiore, e dove due box si toccano una sola riga divisoria porta il titolo del
successivo (`├─ AGENTI · 2 in corso ──── ▲ ▼ ─┤`), con a destra stato, posizione e frecce. Così ogni box
costa una riga invece di tre. Affiancati, ogni colonna ha la sua cornice e il registro una sua, sotto. Il
lavoro in corso si vede dall'indicatore braille `⠹` che gira nell'angolo interno in alto a destra
(principale e permessi mentre il modello lavora, agenti mentre un agente è in corso, architetto mentre è in consulto). SESSIONI, REGISTRO SESSIONE e AGENTI si spengono dalla
riga dei pannelli del box principale.

## Box principale

```
╭── PRINCIPALE · Opus 5.5 ───────────────────── al lavoro ⠹ ──╮
│ sforzo ▮▮▮▯ high   modo auto   42 req                  $1.84 │
│ 🧠 ▰▰▰▰▰▱▱▱▱▱▱ 45% 90k/200k  ⏳ ▰▰▱▱▱▱▱▱▱▱▱▱▱▱▱ 48:12        │
│ 🕔 ▰▰▰▱▱▱▱▱ 19% 14:30 (3:10:00)  📅 ▰▱▱▱ 3% 12/12 09:00       │
│ ────────────────────────────────── 📦 ×1 🖌️ 📂 📋 🔧 ─ │
│ ✓ ultimo turno 1m35s · 3 agenti · 1 modifica · 0 errori      │
│ ultima req  ttft 0.8s                                        │
│ ──────────────────────────────────────────────────────────── │
│  agenti      │  task       │  sessioni   │  registro         │
├── TASK IN BACKGROUND · 1 in corso ───────────────────── ⠹ ──┤
│ sh  Avvia il server di sviluppo                      4m12s ⠋ │
╰──────────────────────────────────────────────────────────────╯
```

| Elemento | Significato |
| --- | --- |
| **Bordo** | blu come tutti gli altri box; lo stato è nel titolo (`al lavoro` / `○ inattivo`) |
| **Titolo** | il modello in uso; a destra `al lavoro` o `○ inattivo` e, nell'angolo, un indicatore braille (`⠋⠙⠹…`) che gira mentre il modello lavora, cambiando tra colori brillanti; da fermo la sua cella resta vuota, così il testo non si sposta |
| **sforzo** | il livello di ragionamento (effort) dell'ultima richiesta: `low`, `medium`, `high`, `xhigh`/`max` |
| **modo** | la modalità permessi (`default`, `auto`, `plan`, …) |
| **req** | le richieste al modello del ciclo principale |
| **Tasti sulla linea** | sulla prima linea separatrice, a destra: 📦 compatta, 🖌️ clear, 📂 esplora, 📋 piani, 🔧 setup |
| **📦** | compatta subito la chat, come `/compact`, senza aspettare la soglia automatica. Funziona tra un turno e l'altro: mentre il modello lavora è attenuato e premendolo compare un avviso |
| **🖌️** | pulisce la chat, come `/clear`: inizia una conversazione nuova (quella vecchia resta in `/resume`). Come 📦, funziona tra un turno e l'altro: mentre il modello lavora è attenuato e premendolo compare un avviso |
| **Costo** (a destra della riga sforzo) | la spesa stimata della sessione, se il piano la riporta |
| **pannelli** | una cella per box, nell'ordine in cui i box stanno nel pannello: `agenti`, `task`, `sessioni`, `registro`. L'intera cella è il tasto e accende o spegne il box AGENTI, TASK IN BACKGROUND, SESSIONI o REGISTRO SESSIONE: acceso, la cella è tutta evidenziata; spento, è semplice e attenuata: le righe liberate vanno agli altri box; la scelta resta anche nelle sessioni successive. Con AGENTI o TASK spento e del lavoro in corso, a destra della sua cella gira l'indicatore braille. Sotto le 44 colonne le celle vanno su due righe da due, e i nomi si accorciano se serve (`sess.`, `reg.`, `ag.`, `bg.`) |
| **ultima req** | `ttft`: quanto ha impiegato l'ultima richiesta a dare il primo pezzo di risposta |

### I quattro contatori

Disposti in una griglia 2x2 (uno per riga sotto le 40 colonne utili). Ogni barra occupa tutto lo spazio
libero della sua cella ed è colorata in base al consumo: **verde** sotto il 50%, **ambra** sotto l'80%,
**rosso** dall'80%.

| Icona | Contatore | Testo |
| --- | --- | --- |
| 🧠 | **Contesto**: quanto della finestra di contesto è occupato | percentuale e token usati/finestra (`90k/200k`). Se la sessione compatta in una finestra più piccola di quella del modello, la misura è contro quella finestra, quindi può leggere più alto della status line di Claude Code |
| ⏳ | **Cache**: il tempo che resta alla cache dei prompt prima di scadere | conto alla rovescia (`48:12`), `scaduta` quando è finita, `--:--` prima della prima risposta. La barra si riempie man mano che il tempo passa. Ogni risposta del modello la fa ripartire |
| 🕔 | **Limite 5 ore** del piano | percentuale usata, ora del rinnovo (`14:30`) e, tra parentesi, il conto alla rovescia al rinnovo |
| 📅 | **Limite settimanale** del piano | percentuale usata, giorno e ora del rinnovo (`12/12 09:00`) e il conto alla rovescia (`4g 2:00:00`) |

I conti alla rovescia avanzano ogni secondo da soli. Se la cella è stretta, il testo tra parentesi
(token o conto alla rovescia) è il primo a sparire. I limiti compaiono solo con un abbonamento che li
riporta.

**Durata della cache.** Segue le regole di Claude Code, in quest'ordine: `FORCE_PROMPT_CACHING_5M`,
`CLAUDE_CODE_PROMPT_CACHE_TTL`, l'impostazione `promptCacheTtl`, `ENABLE_PROMPT_CACHING_1H`; altrimenti
1 ora con un abbonamento entro i limiti, 5 minuti negli altri casi.

**Compattazioni.** Dopo una compattazione del contesto, accanto al tasto 📦 (un pacco) compare il numero di
compattazioni, `×1`, prima del costo; passandoci sopra con il mouse un riquadro dice cosa conta. `×~1` indica che
il conteggio è dedotto (vedi [sotto](#cosa-è-dedotto-e-non-misurato)).

## Architetto

Compare solo quando la sessione consulta un "architetto": un subagente o un tool server il cui nome
corrisponde al pattern `architectPattern` (per default `advisor|architect`).

| Elemento | Significato |
| --- | --- |
| Titolo | `ARCHITETTO · in consulto` mentre è al lavoro, `reperibile` altrimenti; a destra il numero di consulti |
| Linea del tempo | `◆` un consulto, `━` la sua durata |
| Ultima riga | `in consulto dalle 14:02`, oppure `ultimo 3m fa · durata 45s` |
| Momenti (dedotti) | `prima del piano` (nessuna modifica ancora nel turno), `errori ripetuti` (2+ errori di fila), `prima della fine` (dopo delle modifiche). Il momento dell'ultimo consulto è evidenziato |
| `»` | la prima riga dell'ultimo consiglio (non disponibile per i tool server, il cui contenuto è cifrato) |

## Permessi

In fondo al box PRINCIPALE, separati da una linea, appena c'è almeno una verifica.

La prima riga sono i totali in colonne, etichetta breve a sinistra e valore allineato a destra:
`■ ok 12 │ ■ tu 3 │ ✗ no 0 │ Σ tot 15` (`classif.` al posto di `tu` in modalità auto, `■ attesa` se c'è una
verifica in attesa). Col puntatore su una colonna, la riga sopra mostra cosa conta per esteso. Dove non c'è
posto le etichette più lunghe lasciano solo il segno, poi le colonne vanno su due righe. Sotto, ogni verifica di permesso su una chiamata di tool è un quadratino:

| Segno | Significato |
| --- | --- |
| ■ **verde** | consentito da una regola, senza chiedere |
| ■ **blu** | deciso da te (`tu`) o dal classificatore della modalità auto (`classif.`), poi eseguito |
| ■ **ambra** | in attesa di risposta |
| ✗ **rosso** | negato |
| tenue | la verifica è avvenuta dentro un subagente |

Sotto, dopo una linea come per le celle dei pannelli, una tabella con una cella per famiglia di tool:
**file** (lettura, scrittura, ricerca), **shell** (Bash, PowerShell), **altro**, ciascuna con il nome a
sinistra e il numero di verifiche allineato a destra (sotto le 39 colonne una riga per famiglia). Mentre il
modello lavora, nell'angolo in alto a destra gira l'indicatore braille, come nel box principale.

Ogni cella intera è un interruttore, come quelle della riga dei pannelli: premendola in un punto
qualsiasi (o con i tasti `f`, `s`, `a`) **accende o spegne il box di quella famiglia**, e la cella
accesa si riempie del colore principale del tema, come le celle dei pannelli; spenta resta attenuata. Si possono accendere più famiglie insieme; la scelta resta nelle
sessioni successive. Quando una verifica della famiglia è **in attesa** di risposta, a destra della sua
cella gira l'indicatore braille (ambra) e il numero diventa ambra.

Il box di una famiglia (`PERMESSI · SHELL · 12 controlli`) sta subito sotto il box che contiene i
permessi e mostra tutte le verifiche ricordate di quella famiglia, **la più recente in alto**, con il loro
esito; le attese sono contate nell'intestazione (`1 in attesa`) con l'indicatore che gira. Prende la sua
parte delle righe libere (vedi [Spazio dei box](#spazio-dei-box)); se le verifiche sono di più **scorre**
come gli altri elenchi: `▲` `▼` e la barra di scorrimento cliccabile. Le credenziali sono sempre
mascherate (`•••`).

## Agenti

I subagenti avviati dalla sessione, in un box con il titolo
`AGENTI · 2 in corso · 5 totali`. Mentre almeno un agente è in corso, nell'angolo interno in alto a
destra gira lo stesso indicatore braille dei box principale e permessi (al posto delle vecchie linee
animate sopra e sotto le schede).

- **Schede** (fino a `maxCards`, per default 3), tre righe ciascuna:
  ```
  ╭──────────────────╮
  │ #2     ⏱️ 1:23 ⠹ │
  │ Map the call si… │
  │ 🧠12k ↑88k    ↓3k │
  ╰──────────────────╯
  ```
  1. il numero dell'agente nella sessione (`#2`, in ordine di avvio); a destra `⏱️` e da quanto tempo gira,
     poi l'indicatore braille mentre è in corso, o lo stato quando è finito (`✓` finito, `✗` fallito, `■` fermato);
  2. il compito, senza numero davanti (premilo, o premi il tasto del numero, per espandere l'agente);
  3. su una riga, `🧠` il contesto dell'ultima richiesta (come nel box principale), `↑` i token inviati
     (input e cache di tutte le richieste, sommati), `↓` i token ricevuti (sommati); se non entrano
     cade prima `🧠`. `avvio…` prima della prima richiesta.

  Tipo e modello sono nel dettaglio dell'agente. Numero rosso se ha esaurito i token di risposta (`max_tokens`).
- **Corsie**: con più agenti delle schede, ognuno diventa una riga:
  ```
  Write the parser tests      🧠 45.2k ↑ 1.2M ↓ 69.4k  1:42 ✓
  Implement the parser        🧠 61.7k ↑ 2.4M ↓102.3k  4:05 ⠙
  Review the parser                          avvio…  0:03 ⠹
  ```
  il compito (in grassetto quello espanso sotto) prende tutte le colonne che restano; poi contesto,
  token inviati e ricevuti (come sulla scheda, con un decimale) in colonne: le icone in colonna, i numeri
  allineati a destra; la durata
  in una cella fissa e infine l'indicatore braille mentre è in corso, a fine lavoro lo stato (`✓` `✗` `■`).
  Se il compito resterebbe sotto le 12 colonne cadono, nell'ordine, `🧠`, `↑` e la durata.
- Le corsie dividono le righe libere con task, sessioni e registro (vedi [Spazio dei box](#spazio-dei-box)).
  Se gli agenti sono di più, l'elenco
  **scorre**: `▲` `▼` nell'intestazione (con `3-12/20`, le righe visibili), barra di scorrimento a
  destra (un click su un punto della barra porta l'elenco lì: in cima l'inizio, in fondo la fine);
  con il registro spento, o quando il registro non scorre, anche la rotellina. Le corsie non hanno numeri. Finché non scorri resta sugli agenti più recenti.
- Tasti **`1`–`9`** sulle schede (o un click su scheda o corsia): espandono un agente con il compito completo, tipo,
  modello, stato e passi, `🧠 45.2k contesto │ ↑ 1.2M inviati │ ↓ 69.4k ricevuti` (senza i nomi, o
  senza `🧠` e `↑`, se il box è stretto), `↗ apri la trascrizione`, che porta la trascrizione dell'agente nella
  vista principale come l'elenco dei task di Claude Code (`↩ torna alla sessione` per tornare), le ultime 3 chiamate di tool e
  l'inizio della risposta.
- Mentre guardi la trascrizione di un agente, il suo titolo è in grassetto e il registro mostra
  solo le sue righe.

## Task in background

Il lavoro che la conversazione principale lascia girare in background, in un box con il titolo
`TASK IN BACKGROUND · 1 in corso` e l'indicatore braille nell'angolo mentre almeno uno è in corso:

```
╭──────────────────────────────────────────────────────────╮
│ TASK IN BACKGROUND · 1 in corso                        ⠹ │
│ sh  Avvia il server di sviluppo                  4m12s ⠋ │
│ mon Attende la fine della build                  1m03s ✓ │
╰──────────────────────────────────────────────────────────╯
```

- **Cosa compare**: i comandi shell mandati in background (`sh`, Bash o PowerShell con
  `run_in_background` o `ctrl+b`), i monitor (`mon`) e i workflow (`wf`). I subagenti in background
  restano nel box AGENTI.
- **Righe**: prima quelli in corso, poi gli ultimi finiti (il box ne ricorda fino a 30), quante ne
  lascia lo spazio (vedi [Spazio dei box](#spazio-dei-box)).
  Se sono di più l'elenco **scorre** come le corsie degli agenti: `▲` `▼` nell'intestazione (con
  `1-9/14`, le righe visibili) e a destra la barra di scorrimento, che si clicca per portare l'elenco
  a quel punto. A destra da quanto gira, o
  quanto è durato, in una cella fissa di 5 colonne; dopo il tempo l'indicatore braille mentre il task è
  in corso, poi come è finito: `✓` finito, `✗` fallito, `■` fermato.
- **Fine**: arriva con la notifica che Claude Code manda quando il task termina, o quando viene fermato
  (`TaskStop`).
- Il box compare solo quando c'è almeno un task. Si spegne con la cella `task` nella riga dei pannelli: spento,
  mentre un task gira, l'indicatore braille gira a destra della cella.

## Altri cicli

`cicli 3` nel titolo di AGENTI, o `altri cicli 3 visti · 1 attivi` su una riga sua quando gli agenti non
si vedono: richieste al modello che non appartengono a nessuna scheda, come agenti
di workflow, compattazioni e fork della memoria. `●` attivo, `✓` concluso.

## Turno

Il riepilogo del turno in corso o dell'ultimo concluso, dentro il box PRINCIPALE sotto i grafici, separato da una linea
(non ha più un box suo).

- In corso: `◐ opus 5.5 · turno 1:23 · 2 modifiche · 0 errori`.
- Concluso: `✓ ultimo turno 2m10s · 1 agente · 3 modifiche · 0 errori · +$0.42` (il costo aggiunto dal turno).
- `architetto rivede prima della fine (dedotto)`: un consulto aperto dopo delle modifiche.

## Anteprime

Gli artefatti pubblicati in questa sessione (pagine su claude.ai), dal più recente, fino a 5.
Compare dalla prima pubblicazione.

| Elemento | Significato |
| --- | --- |
| ora · titolo | il titolo è un link: cliccandolo il terminale apre la pagina nel browser |
| `↗ apri` | apre la pagina nel browser predefinito |
| `● apri subito` / `○ apri subito` | se acceso, ogni nuova anteprima si apre da sola nel browser; la scelta resta tra le sessioni |

Quando un prompt chiede un'anteprima (la parola *anteprima*, *anteprime* o *preview*), ALMods dice a
Claude di produrla come artefatto pubblicato e di riportarne il link: così finisce in questo pannello.
Il registro segna ogni pubblicazione come `anteprima · titolo`.

## Sessioni

Le altre sessioni salvate dello stesso progetto, dalla più recente (fino a 25). Il box mostra quelle
che lo spazio lascia (vedi [Spazio dei box](#spazio-dei-box)); se sono di più l'elenco **scorre** come i
task: `▲` `▼` nell'intestazione con le righe visibili (`1-6/25`) e la barra di scorrimento cliccabile a destra. Il box si spegne con la cella `sessioni` nella riga dei pannelli del box principale; la scelta resta
nelle sessioni successive.

| Elemento | Significato |
| --- | --- |
| Data e ora | ultima modifica della sessione |
| `⟲ titolo` | il titolo che le hai dato (`/rename`), altrimenti quello generato da Claude Code, altrimenti il primo prompt. **Un click la riprende**, come fa `/resume` |
| 🔄 | rilegge l'elenco |

La ripresa funziona tra un turno e l'altro; durante un turno compare un avviso. Da riga di comando:
`/almods sessioni` elenca le sessioni numerate, `/almods riprendi N` riprende la numero N.

## Registro sessione

Le ultime righe significative, con ora e autore: i tuoi prompt (`tu`), avvii e conclusioni degli agenti,
consulti e consigli, modifiche ai file, errori (`✗`), permessi negati, compattazioni, anteprime.

Il registro tiene tutta la storia (le ultime 60 righe), **la più recente in alto**, e mostra quante
righe lo spazio gli lascia (almeno 4; vedi [Spazio dei box](#spazio-dei-box)). Se sono di più **scorre**
come gli altri elenchi: `▲` `▼` nell'intestazione con le righe visibili (`1-8/42`), la barra di
scorrimento cliccabile a destra, e la rotellina sul pannello.

Il box si spegne con la cella `registro` nella riga dei pannelli del box principale (la scelta resta nelle sessioni
successive): le sue righe vanno agli altri box, e la rotellina fa scorrere l'elenco degli agenti.

## Spazio dei box

AGENTI (come corsie), TASK IN BACKGROUND, SESSIONI, REGISTRO SESSIONE e i box dei permessi
(file, shell, altro) si dividono tutte le righe
che il pannello lascia libere dopo l'intestazione, il box principale e gli altri box: le loro altezze sono
misurate su quello che mostrano, così gli elenchi arrivano fino all'ultima riga. Ognuno ha prima il
suo minimo (3 righe, 4 il registro, o meno se ha meno elementi), poi il resto va diviso in parti uguali
tra quelli che hanno ancora elementi da mostrare: un box con pochi elementi prende solo quelli e lascia
le altre righe agli altri. Un box spento, o vuoto, non prende righe. Così un box da solo può occupare
tutta l'altezza disponibile, e quando ne apri un altro lo spazio si ridivide da sé. Affiancati, il
registro sta sotto le due colonne: prende la parte che avrebbe nella colonna con meno spazio, e ogni
colonna divide il resto tra i suoi box (i box dei permessi stanno a sinistra, sotto il box principale).

## Piani

I piani di sviluppo del progetto corrente. Si aprono con il pulsante 📋 sulla prima linea del box
principale, accanto a 🔧, o con `/almods piani`, e prendono il posto della dashboard finché non
premi `← pannello`. Mostrano tre fonti, dalla più recente:

- i **file dei piani nel progetto**: tutta la cartella del progetto viene esplorata (fino a 6 livelli,
  saltando le cartelle nascoste e quelle di compilazione o dei pacchetti: `bin`, `obj`, `node_modules`…).
  Conta ogni `.md` con un nome da piano (`PIANO_*`, `piano-…`, `plan`, `roadmap`, `TODO`) e ogni `.md`
  dentro una cartella da piani (`PIANI`, `plans`, `planning`, `roadmap`), per esempio `IA_Service/PIANI`;
- le **liste di attività** create dall'agente nelle sessioni di questo progetto, compresa questa;
- i **piani della modalità piano** (`shift+tab`) che le sessioni recenti del progetto citano.

Per ogni piano:

| Elemento | Significato |
| --- | --- |
| `▸ titolo` | il titolo della sessione o del piano; premilo per aprire o chiudere l'elenco dei passi |
| `attività` / `piano` · data | da quale fonte viene e quando è cambiato l'ultima volta |
| riga grigia | il passo in corso, o la prima riga della descrizione |
| barra · `3/5 · 60%` | passi completati sul totale: verde al 100%, ambra da metà, il colore del principale sotto |
| `✓` `◐` `○` | nell'elenco aperto: passo fatto, in corso, da fare |

In un file di piano i passi si leggono, nell'ordine:

1. dalle caselle (`- [x]` fatto, `- [ ]` da fare, `- [~]` in corso);
2. altrimenti dalle righe delle tabelle con una colonna `Stato` (`fatto`, `completato`, `✅` = fatto;
   `in corso`, `parziale` = in corso; il resto da fare);
3. altrimenti dai titoli `## Fase …` / `## Passo …` o segnati con ✅;
4. altrimenti dagli elenchi sotto le sezioni che dicono uno stato (`## Da fare`, `## Fatti`, `## In corso`,
   `## Completati`…): ogni voce principale è un passo in quello stato, il titolo è la parte in grassetto.
5. altrimenti dalla sezione `## Fasi` (tabella o elenco numerato senza stato proprio): una fase è fatta se
   la sua riga ha ✅, se la riga `Stato:` la dice fatta (`F0-F5 implementate`, `realizzato F1–F8`,
   `fasi 1-4 implementate`) o se il piano dice `Piano chiuso`;
6. per un file di TODO (`TODO`, `attività aperte` nel titolo): ogni voce principale delle sezioni è da fare,
   tranne quelle che iniziano con `Corretto`, `Fatto`, `Risolto`.

Senza nessuno di questi compare `nessun passo`. La riga grigia è la riga `Stato:` del file, se c'è. 🔄 rilegge tutto. Nel terminale
l'elenco scorre con la rotella o le frecce.

## Esplora

Il pulsante 📂 sulla prima linea del box principale (o `/almods esplora`) apre il progetto come in un
esploratore di file.

- **In cima**, gli artefatti pubblicati in questa sessione (`↗`, si aprono nel browser) e i file che l'agente
  ha creato (`✚`) o modificato (`✎`), il più recente per primo.
- **Sotto**, la cartella del progetto **ad albero**: un click su `▸ cartella/` la apre sul posto (`▾`), con il
  contenuto rientrato sotto; un altro click la chiude. `· file` lo apre con il programma predefinito di
  Windows. `apri cartella` apre la cartella del progetto in Esplora risorse.
- Programmi, script e collegamenti (`.exe`, `.bat`, `.cmd`, `.ps1`, `.vbs`, `.msi`, `.lnk`…) **non vengono
  mai avviati**: un click apre Esplora risorse con il file selezionato.
- La navigazione resta dentro la cartella del progetto.
- **Scorrimento**: l'elenco occupa lo spazio libero del pannello; quando è più lungo, a destra compare una
  barra di scorrimento (`┃` è la parte visibile) e sotto la posizione (`12/120`). Si scorre con la rotellina.
- **Tastiera** (con il pannello attivo, `ctrl+x tab` o un click): `↑` `↓` scelgono la riga (`❯`), `PagSu`
  `PagGiù` `Home` `Fine` saltano, `Invio` apre il file o apre/chiude la cartella, `→` apre la cartella
  (se è già aperta, scende sulla prima voce), `←` o `Backspace` chiude la cartella o risale a quella che la
  contiene (al primo livello non fa nulla), `Canc` chiede di eliminare.
- **Eliminare**: `elimina` (o `Canc`) chiede conferma per la riga scelta, una cartella con tutto il
  contenuto. `sì, cestina` (o `s`, `y`, `Invio`) la sposta nel **Cestino di Windows**, da dove si può
  ripristinare; `annulla` (o `n`, o qualsiasi altro tasto) lascia tutto com'è. Non si può eliminare la
  cartella del progetto né uscire da essa.

## Setup

Pagina delle impostazioni: si apre con il pulsante 🔧, l'ultimo sulla prima linea del box principale o con
`/almods setup` (anche `/almods suoni`), e prende il posto della dashboard finché non premi `← pannello`.
Ha tre sezioni: **SUONI**, **CONTESTO** e **AGGIORNAMENTI**.

### Suoni

| Suono | Quando suona |
| --- | --- |
| **attività finita** | il modello ha finito di rispondere (non se interrompi tu o se il turno fallisce) |
| **serve una risposta** | Claude Code chiede un permesso, ti fa una domanda o aspetta il tuo input |

Per ciascuno:

| Comando | Fa |
| --- | --- |
| `● attivo` / `○ spento` | accende o spegne il suono |
| `‹` `›` | scelgono il suono precedente o successivo, e lo fanno sentire |
| `▶ prova` | fa sentire il suono scelto |

I suoni sono i file `.wav` di Windows (`C:/Windows/Media`), suonati con PowerShell: su macOS e Linux
la pagina avvisa che non sono disponibili. Le scelte sono salvate nello store della mod e valgono per
tutte le sessioni. All'inizio sono spenti: se hai già degli hook `Stop` o `Notification` che fanno un
suono nelle impostazioni di Claude Code, accendendoli qui sentirai entrambi. Due suoni a meno di 3
secondi l'uno dall'altro (un permesso e la sua notifica) ne fanno uno solo.

### Contesto: compattazione anticipata

| Comando | Fa |
| --- | --- |
| `● attiva` / `○ spenta` | accende o spegne la compattazione anticipata |
| `‹` `›` | abbassano o alzano la soglia di 5 punti, dal 30% al 95% (predefinita 70%) |

Accesa, alla fine di ogni turno del modello principale ALMods guarda il contesto `🧠`: se ha raggiunto la
soglia compatta la chat da solo, come `/compact`, prima che lo faccia Claude Code alla sua soglia
automatica. Il registro segna `compattazione anticipata · contesto 74% ≥ 70%`. Non compatta durante un
turno, né due volte di fila senza una nuova risposta in mezzo. All'inizio è spenta; la scelta è salvata
nello store della mod e vale per tutte le sessioni. Per compattare subito, una volta, c'è il pulsante
`compatta` nel box principale.

### Aggiornamenti

| Comando | Fa |
| --- | --- |
| `‹` `›` | cambiano il controllo periodico: spento, ogni 15, 30 (predefinito) o 60 minuti |
| `↻ controlla ora` | controlla subito |

**Prima installazione.** Alla prima sessione dopo l'installazione da marketplace, ALMods attiva
l'aggiornamento automatico del suo marketplace (`"autoUpdate": true` in `extraKnownMarketplaces` di
`~/.claude/settings.json` e in `known_marketplaces.json`), come farebbe *Enable auto-update* in `/plugin`.
Da lì Claude Code installa l'ultima versione a ogni avvio. Lo fa una volta sola: se poi lo spegni da
`/plugin`, resta spento. Se l'avevi già impostato tu, acceso o spento, non lo tocca.

**Durante la sessione.** All'intervallo scelto ALMods aggiorna il marketplace (`claude plugin marketplace
update`) e, se c'è una versione più nuova di quella in uso, la installa (`claude plugin update`) e lancia
`/reload-plugins`, che Claude Code esegue appena la sessione è ferma. Un avviso dice cosa è successo; sotto
il titolo del riquadro c'è l'esito dell'ultimo controllo. Il controllo contatta il repository del
marketplace (GitHub). Con ALMods caricato da cartella (`--plugin-dir`) non c'è niente da aggiornare e il
riquadro lo dice. La scelta dell'intervallo vale per tutte le sessioni.

## Riepilogo sopra il prompt

Senza schermo intero il pannello compare sopra il prompt in al massimo 8 righe: modello e stato,
🧠 contesto, costo, architetto; la striscia dei permessi con i totali; fino a 3 agenti; gli altri cicli;
l'ultimo turno. `/almods layout compact` mostra il pannello completo.

## Comandi e tasti

| Comando | Fa |
| --- | --- |
| `/almods` | apre/chiude il pannello |
| `/almods apri` · `chiudi` | apre · chiude |
| `/almods azzera` | svuota agenti, permessi, consulti, registro e turno (costi, limiti e compattazioni restano) |
| `/almods piani` | apre la pagina dei piani del progetto |
| `/almods esplora` | apre l'esploratore del progetto e dei file della sessione |
| `/almods setup` | apre la pagina delle impostazioni: suoni e compattazione anticipata (`/almods suoni` fa lo stesso) |
| `/almods sessioni` | elenca le sessioni salvate del progetto |
| `/almods riprendi N` | riprende la sessione N dell'elenco |
| `/almods layout auto\|compact\|wide\|mini` | cambia il layout per questa sessione |

Con il pannello selezionato (`ctrl+x tab`):

| Tasto | Fa |
| --- | --- |
| `1`–`9` | espande la scheda di un agente (le corsie si espandono con un click) |
| `f` `s` `a` | accende o spegne il box dei permessi: file, shell, altro |

`/clear` azzera il pannello insieme alla conversazione.

## Opzioni

In `/config`, o in `settings.json` sotto `pluginConfigs["<id>"].options`, dove `<id>` è `almods` con
`--plugin-dir` o `almods@almods` se installata dal marketplace.

| Opzione | Default | Significato |
| --- | --- | --- |
| `openOnStart` | `true` | apre il pannello all'avvio |
| `panels` | `main,architect,gate,agents,tasks,loops,receipt,previews,sessions,log` | pannelli visibili, in ordine (un elenco senza `tasks` lo riceve dopo `agents`) |
| `layout` | `auto` | `mini`, `compact`, `wide` o `auto` |
| `maxCards` | `3` | schede affiancate prima delle corsie (1–6) |
| `paneColumns` | `66` | larghezza richiesta dal pannello agganciato (almeno 40) |
| `architectPattern` | `advisor\|architect` | chi conta come architetto |
| `matchDescriptions` | `false` | confronta anche le descrizioni degli agenti |
| `architectLabel` | `ARCHITETTO` | nome del ruolo |
| `gateLabel` | `PERMESSI` | nome del pannello permessi |
| `moments` | `true` | mostra i momenti dedotti dei consulti |
| `motion` | `while-active` | `off` ferma l'indicatore braille dei box |
| `palette` | `theme` | `pastel` usa colori fissi per terminali scuri |
| `statusLine` | `false` | scrive contesto, agenti, consulti e negati come testo nella status line |

## Cosa è dedotto e non misurato

- **Momenti dell'architetto**: dedotti dall'andamento del turno, marcati `(dedotto)`.
- **Compattazioni stimate** (`~` davanti al numero, `×~1`): dove Claude Code non passa l'evento di compattazione alla mod
  (login Team/Enterprise o impostazioni gestite), una richiesta che trova il contesto svuotato dopo una
  risposta conta come compattazione. Anche un rewind al primo prompt si legge così.
- **Contesto di un agente** (`🧠`; `ctx` nel riepilogo compatto sopra il prompt): l'intero input dell'ultima richiesta, non un costo.
- **`ttft`**: misurato dalla mod, include gli altri plugin e la rete.
- **Cache**: calcolata dall'ora dell'ultima risposta e dalla durata risolta; Claude Code non la espone
  direttamente.
- **Consigli dei tool server**: cifrati, il pannello ne conta e misura i consulti ma non ne mostra il testo.
