## Cíl
Do statistiky `faction_wins` započítat i hry hráče proti AI (singleplayer), aby statistika ukazovala reálnější poměr výher frakcí.

## Změna

**Soubor:** `src/pages/Index.tsx` — funkce `recordFactionWin`

- Odstranit ranou `return` větev `if (singleplayerMode) return;`.
- Zápis proběhne pro vítěznou frakci bez ohledu na režim (multiplayer i singleplayer vs. AI).
- Deduplikační klíč: v multiplayeru dál `mp.roomCode`; v singleplayeru použít stabilní klíč aktuální hry, např. `sp-${localGameState.startedAt}` nebo `sp-${player1.name}-${turnNumber===... }`. Nejjednodušší je vygenerovat `singleplayerGameId` při startu SP hry (uložit do ref/stavu při zakládání `localGameState`) a použít ho tady jako `roomKey`. Tím se zabrání dvojímu zápisu při re-renderech.

## Volitelně (doporučeno)
Aby statistika dávala smysl a nebyla zkreslená vždy „hráč = frakce X, AI = frakce Y", započítávat pouze výhry **lidského hráče** (tj. když `newState.winner === 1` v singleplayeru). AI výhry přeskočit.

- Otázka na uživatele níže.

## Co se nemění
- Schéma DB, RLS ani `faction_wins` řádky.
- UI komponenta `FactionWins` — čte stejná data.
- Multiplayer flow zápisu.

## Verifikace
- `bunx vitest run` – testy zelené.
- Odehrát SP hru proti AI, vyhrát → v přehledu statistiky přibude 1 výhra u vítězné frakce.
- Odehrát druhou SP hru bez reloadu → přičte se další výhra (dedup klíč nesmí blokovat novou hru).
