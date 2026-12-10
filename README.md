# ALMods

Mod di Claude Code: dashboard live degli agenti nella sessione. Fork personalizzato di
[Flightdeck](https://github.com/scasella/claude-flightdeck) 0.6.2 (MIT).

Manuale completo delle sezioni: [MANUALE.md](MANUALE.md).

## Installazione

Il repository è privato: serve l'accesso in lettura su GitHub e una credenziale git per github.com sul
computer (chiave SSH, oppure `gh auth login` e poi `gh auth setup-git`).

Al prompt di una sessione Claude Code nel terminale:

```
/plugin install almods --marketplace AleVin76/ALMods
```

Rispondi `y` per aggiungere il marketplace, poi scegli l'ambito (utente) con Invio.

Da una shell:

```sh
claude plugin install almods --marketplace AleVin76/ALMods
```

Nell'app desktop: `+` accanto alla casella del prompt, poi Plugins, Add marketplace con
`AleVin76/ALMods`, poi Add plugin.

## Struttura

| File | Contenuto |
| --- | --- |
| `.claude-plugin/plugin.json` | manifest + opzioni (`userConfig`) |
| `hooks/hooks.json` | punta a `register.tsx` |
| `hooks/register.tsx` | hook eventi, stato, disegno pannelli |
| `hooks/core.ts` | reducer, formatter, layout (funzioni pure) |
| `hooks/rail.tsx`, `hooks/elapsed.tsx` | animazione sui bordi dei box e sulle linee degli agenti, orologi live |
| `hooks/meter.tsx` | contatori della griglia 2x2, conto alla rovescia live |
| `types/index.d.ts` | contratto `$.state` (chiave `almods`) |
| `tests/almods.test.ts` | test |

## Comandi

| Comando | Fa |
| --- | --- |
| `/almods` | apre/chiude il pannello |
| `/almods apri` · `chiudi` · `azzera` | apre · chiude · azzera |
| `/almods piani` | piani di sviluppo del progetto con il loro completamento |
| `/almods esplora` | cartelle e file del progetto, artefatti e file creati nella sessione |
| `/almods suoni` | pagina dei suoni (fine attività, serve una risposta) |
| `/almods sessioni` | elenca le sessioni salvate del progetto |
| `/almods riprendi N` | riprende la sessione N |
| `/almods layout auto\|compact\|wide\|mini` | layout per la sessione |

Nel pannello: `↗ apri` apre un'anteprima (artefatto) nel browser, `piani` e `suoni` (ultima riga del box principale) le pagine dei piani e dei suoni; `1-6` espandono gli agenti, `f/s/a` i dettagli dei permessi; click su una sessione per riprenderla.

## Sviluppo

```sh
claude --plugin-dir .   # dalla cartella della mod: la carica, hot-reload sulle modifiche
claude plugin validate .
claude plugin test .
```
