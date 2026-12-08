# Manuale di ALMods

ALMods è una mod di Claude Code che mostra in un pannello laterale cosa sta facendo la sessione: il
modello e i suoi consumi, i limiti del piano, la cache, i permessi, i subagenti, i turni e le sessioni
salvate. Tutti i dati vengono da eventi reali della sessione; niente esce dal computer.

È un fork di [Flightdeck](https://github.com/scasella/claude-flightdeck) 0.6.2 (licenza MIT), tradotto
in italiano e personalizzato.

- [Aprire e chiudere il pannello](#aprire-e-chiudere-il-pannello)
- [Intestazione e legenda](#intestazione-e-legenda)
- [Box principale](#box-principale)
- [Architetto](#architetto)
- [Permessi](#permessi)
- [Agenti](#agenti)
- [Altri cicli](#altri-cicli)
- [Turno](#turno)
- [Sessioni](#sessioni)
- [Registro sessione](#registro-sessione)
- [Riepilogo sopra il prompt](#riepilogo-sopra-il-prompt)
- [Comandi e tasti](#comandi-e-tasti)
- [Opzioni](#opzioni)
- [Cosa è dedotto e non misurato](#cosa-è-dedotto-e-non-misurato)

---

## Aprire e chiudere il pannello

| Come | Cosa fa |
| --- | --- |
| Pulsante **`[ALMODS]`** sopra il prompt, a sinistra | un click apre il pannello se è chiuso, lo chiude se è aperto. Verde e in grassetto quando è aperto, grigio quando è chiuso |
| `/almods` | come il pulsante |
| `/almods apri`, `/almods chiudi` | apre, chiude |
| All'avvio | con l'opzione `openOnStart` il pannello si apre da solo nei terminali larghi almeno 144 colonne |

Il pulsante cede il posto ai sondaggi di Claude Code e sparisce se richiudi la fascia sopra il prompt
(`ctrl+x ctrl+a` o `[-]`).

Il pannello si aggancia accanto alla trascrizione quando Claude Code è a schermo intero; altrimenti
compare sopra il prompt come [riepilogo](#riepilogo-sopra-il-prompt). Con il pannello selezionato
(`ctrl+x tab`) funzionano i [tasti](#comandi-e-tasti).

## Intestazione e legenda

In cima: `ALMODS · OPUS 5.5 AL LAVORO` (o `INATTIVO`) e, se c'è un architetto, `· ARCHITETTO IN CONSULTO`
o `REPERIBILE`. Sotto, la legenda dei colori: **principale** (il modello della sessione), **agenti**,
**permessi**, **architetto**.

I pannelli senza nulla da mostrare non occupano spazio: in una sessione senza subagenti vedi solo il box
principale, le sessioni e il registro.

## Box principale

```
╭──────────────────────────────────────────────────────────╮
│ Opus 5.5 · principale                         ● al lavoro │
│ sforzo ▮▮▮▯ high   modo auto   42 req              $1.84 │
│ 🧠 ▰▰▰▰▰▱▱▱▱▱▱ 45% 90k/200k  ⏳ ▰▰▱▱▱▱▱▱▱▱▱▱▱▱▱ 48:12    │
│ 🕔 ▰▰▰▱▱▱▱▱ 19% 14:30 (3:10:00)  📅 ▰▱▱▱ 3% 12/12 09:00 (4g 2:00:00) │
│ ultima req  ttft 0.8s                                     │
╰──────────────────────────────────────────────────────────╯
```

| Elemento | Significato |
| --- | --- |
| **Bordo** | **verde** mentre il modello lavora, **rosso** quando è fermo |
| **Titolo** | il modello in uso; a destra `● al lavoro` o `○ inattivo` |
| **sforzo** | il livello di ragionamento (effort) dell'ultima richiesta: `low`, `medium`, `high`, `xhigh`/`max` |
| **modo** | la modalità permessi (`default`, `auto`, `plan`, …) |
| **req** | le richieste al modello del ciclo principale |
| **Costo** (a destra) | la spesa stimata della sessione, se il piano la riporta |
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

**Compattazioni.** Dopo una compattazione del contesto compare una riga `⟲1` (numero di compattazioni).
`⟲~1 (stimato)` indica che il conteggio è dedotto (vedi [sotto](#cosa-è-dedotto-e-non-misurato)).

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

Ogni verifica di permesso su una chiamata di tool è un quadratino:

| Segno | Significato |
| --- | --- |
| ■ **verde** | consentito da una regola, senza chiedere |
| ■ **blu** | deciso da te (`tu`) o dal classificatore della modalità auto (`classif.`), poi eseguito |
| ■ **ambra** | in attesa di risposta |
| ✗ **rosso** | negato |
| tenue | la verifica è avvenuta dentro un subagente |

Sotto: i totali (`12 consentiti · 3 tu · 0 negati`) e tre pulsanti per famiglia di tool: **file**
(lettura, scrittura, ricerca), **shell** (Bash, PowerShell), **altro**. Premendoli (o con i tasti `f`,
`s`, `a`) si aprono le ultime 5 verifiche di quella famiglia con il loro esito. Le credenziali sono
sempre mascherate (`•••`).

## Agenti

I subagenti avviati dalla sessione.

- **Schede** (fino a `maxCards`, per default 3): il compito, il tipo e il modello se diverso dal
  principale, `ctx` (contesto dell'ultima richiesta) · `out` (token prodotti) · `st` (passi), lo stato
  (`◐ in corso`, `✓ finito`, `✗ fallito`, `fermato`) e da quanto tempo gira. Bordo rosso se ha
  esaurito i token di risposta (`max_tokens`).
- **Corsie**: con più agenti delle schede, ognuno diventa una barra su un unico asse temporale.
- Tasti **`1`–`6`**: espandono un agente con il compito completo, le ultime 3 chiamate di tool e
  l'inizio della risposta.
- Mentre guardi la trascrizione di un agente, la sua scheda ha il bordo doppio e il registro mostra
  solo le sue righe.

## Altri cicli

`altri cicli 3 visti · 1 attivi`: richieste al modello che non appartengono a nessuna scheda, come agenti
di workflow, compattazioni e fork della memoria. `●` attivo, `✓` concluso.

## Turno

Il riepilogo del turno in corso o dell'ultimo concluso.

- In corso: `◐ opus 5.5 · turno 1:23 · 2 modifiche · 0 errori`.
- Concluso: `✓ ultimo turno 2m10s · 1 agente · 3 modifiche · 0 errori · +$0.42` (il costo aggiunto dal turno).
- `architetto rivede prima della fine (dedotto)`: un consulto aperto dopo delle modifiche.

## Sessioni

Le altre sessioni salvate dello stesso progetto, dalla più recente (fino a 5 nel pannello, 8 nel
comando).

| Elemento | Significato |
| --- | --- |
| Data e ora | ultima modifica della sessione |
| `⟲ titolo` | il titolo che le hai dato (`/rename`), altrimenti quello generato da Claude Code, altrimenti il primo prompt. **Un click la riprende**, come fa `/resume` |
| `aggiorna` | rilegge l'elenco |

La ripresa funziona tra un turno e l'altro; durante un turno compare un avviso. Da riga di comando:
`/almods sessioni` elenca le sessioni numerate, `/almods riprendi N` riprende la numero N.

## Registro sessione

Le ultime righe significative, con ora e autore: i tuoi prompt (`tu`), avvii e conclusioni degli agenti,
consulti e consigli, modifiche ai file, errori (`✗`), permessi negati, compattazioni. Si adatta allo
spazio libero (da 4 a 8 righe).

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
| `/almods sessioni` | elenca le sessioni salvate del progetto |
| `/almods riprendi N` | riprende la sessione N dell'elenco |
| `/almods layout auto\|compact\|wide\|mini` | cambia il layout per questa sessione |

Con il pannello selezionato (`ctrl+x tab`):

| Tasto | Fa |
| --- | --- |
| `1`–`6` | espande la scheda o la corsia di un agente |
| `f` `s` `a` | apre i dettagli dei permessi: file, shell, altro |

`/clear` azzera il pannello insieme alla conversazione.

## Opzioni

In `/config`, o in `settings.json` sotto `pluginConfigs["<id>"].options`, dove `<id>` è `almods` con
`--plugin-dir` o `almods@almods` se installata dal marketplace.

| Opzione | Default | Significato |
| --- | --- | --- |
| `marker` | `true` | mostra il pulsante `[ALMODS]` sopra il prompt |
| `openOnStart` | `true` | apre il pannello all'avvio |
| `panels` | `main,architect,gate,agents,loops,receipt,sessions,log` | pannelli visibili, in ordine |
| `layout` | `auto` | `mini`, `compact`, `wide` o `auto` |
| `maxCards` | `3` | schede affiancate prima delle corsie (1–6) |
| `paneColumns` | `66` | larghezza richiesta dal pannello agganciato (almeno 40) |
| `architectPattern` | `advisor\|architect` | chi conta come architetto |
| `matchDescriptions` | `false` | confronta anche le descrizioni degli agenti |
| `architectLabel` | `ARCHITETTO` | nome del ruolo |
| `gateLabel` | `PERMESSI` | nome del pannello permessi |
| `moments` | `true` | mostra i momenti dedotti dei consulti |
| `motion` | `while-active` | `off` ferma l'animazione dei connettori |
| `palette` | `theme` | `pastel` usa colori fissi per terminali scuri |
| `statusLine` | `false` | scrive contesto, agenti, consulti e negati come testo nella status line |

## Cosa è dedotto e non misurato

- **Momenti dell'architetto**: dedotti dall'andamento del turno, marcati `(dedotto)`.
- **Compattazioni stimate** (`⟲~`): dove Claude Code non passa l'evento di compattazione alla mod
  (login Team/Enterprise o impostazioni gestite), una richiesta che trova il contesto svuotato dopo una
  risposta conta come compattazione. Anche un rewind al primo prompt si legge così.
- **Contesto di un agente** (`ctx`): l'intero input dell'ultima richiesta, non un costo.
- **`ttft`**: misurato dalla mod, include gli altri plugin e la rete.
- **Cache**: calcolata dall'ora dell'ultima risposta e dalla durata risolta; Claude Code non la espone
  direttamente.
- **Consigli dei tool server**: cifrati, il pannello ne conta e misura i consulti ma non ne mostra il testo.
