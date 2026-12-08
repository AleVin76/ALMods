# Changelog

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
