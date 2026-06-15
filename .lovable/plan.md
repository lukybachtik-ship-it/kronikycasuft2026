## Cíl
Opravit dva nahlášené multiplayerové bugy (zamrznutí tahu při skip turn, "oba vidí soupeřův tah") a posílit celý multiplayer stack proti podobným chybám.

## A. Cílené opravy nahlášených bugů

### 1) Skip-turn smyčka v `Index.tsx` (`finalizeTurn`, ř. 442–475)
Safety break `if (turnIncrements > 5) break;` vyskočí ze smyčky **bez nastavení `currentTurn`/`phase`** → hra zamrzne ve starém stavu.

Oprava:
- Po breaku vždy nastavit `currentTurn = candidateTurn`, `phase = 'action'`, vynulovat `skipTurns` obou hráčů a aplikovat income jednomu hráči (aby měl co hrát).
- Logovat varování (`console.warn`) – nemělo by reálně nastat.

### 2) Realtime race condition v `useMultiplayer.ts` (`subscribeToGameState`)
Současný kód slepě nastaví jakýkoli příchozí stav. Při přehození pořadí zpráv může přepsat novější lokální stav starším.

Oprava:
- V `setGameState` použít funkční update: přijmout nový stav **jen pokud** `incoming.turnNumber > current.turnNumber`, nebo `===` s pozdější `updated_at` (kterou rovněž uložíme do payloadu jako `_v` = `Date.now()` v `updateGameState`).
- Stejný guard aplikovat i na lokální `setGameState` v `updateGameState`, aby pomalá realtime echo nezpůsobila regres.

### 3) Diagnostické logy v `GameBoard.tsx`
Přidat `useEffect`, který při změně `gameState.currentTurn` nebo `playerNumber` zaloguje:
```
[MP] turn=X playerNumber=Y isMyTurn=Z turnNumber=N status=...
```
A varovat, pokud `currentTurn` není 1 ani 2, nebo pokud se totéž ID vyskytuje opakovaně po `updateGameState`.

## B. Hloubková revize multiplayer kódu — preventivní opravy

### B1. `useMultiplayer.ts` – stabilita kanálů a stavu
- **Závislosti `subscribeToRoom`**: má `[playerNumber, opponentName]` v deps → callback se přetváří a v `createRoom`/`joinRoom` se používá uzavřená verze. Když `opponentName` přijde a callback se re-vytvoří, existující channel zůstává starý. Odstranit `opponentName` ze závislostí, číst aktuální hodnoty přes ref.
- **`playerNumber` v closure** subscribe callbacku: při refreshi tabu se ztratí. Persistovat `playerNumber`, `roomId`, `roomCode`, `playerId` do `sessionStorage` a při mountu obnovit + znovu se přihlásit ke kanálům. Zabrání to scénáři "oba jsou ve stavu 1" po reconnectu.
- **`updateGameState` neatomický**: kdokoli může v jeden moment přepsat řádek. Přidat optimistic concurrency: do JSONB `state` ukládat `version` (monotónně rostoucí). Update použít `.update(...).eq('room_id', id).lte('state->>version', currentVersion)` nebo načíst aktuální řádek a porovnat. Při konfliktu zahodit lokální zápis a počkat na realtime.
- **Validace tahu při odeslání**: před `updateGameState` ověřit, že `state.currentTurn` po změně dává smysl (1|2) a že odesílatel byl skutečně `currentTurn === playerNumber` před akcí — jinak odmítnout (chrání proti rychlému dvojkliku / zaseklému UI).

### B2. RLS a zabezpečení (`game_rooms`, `game_states`)
Aktuálně oboje `Anyone can update ... using: true`. Kdokoli s URL může přepsat cizí stav.
- Přidat sloupec `host_id` / použít stávající `player1_id`, `player2_id` a `state->>'currentPlayerId'`.
- Update policy: povolit jen když `player1_id = current_setting('request.headers')::json->>'x-player-id'` nebo `player2_id = ...`, případně přes `WITH CHECK` na `state` (kontrola, že měněné pole odpovídá hráči na tahu).
- Pro MVP: alespoň omezit update na řádky, kde room status != 'finished'.

### B3. `finalizeTurn` – další tvrzení
- Po výpočtu vždy ověřit `newState.currentTurn ∈ {1,2}` a `phase ∈ povolené hodnoty`; jinak fallback + `console.error`.
- Defenzivně: pokud `playAgain` ale `pNum` hraje znova a `currentTurn` se nezmění, ujistit se, že lokální `pNum` souhlasí s `gs.currentTurn` (jinak by se dva klienti mohli mylně oba prohlásit za na tahu).

### B4. `Index.tsx` – aktivní hráč
- `activePlayerNumber = singleplayerMode ? 1 : mp.playerNumber`: pokud `mp.status === 'idle'`, vrátit `null` a v UI nepokoušet se renderovat hru.
- Všechny handlery (`handlePlayCard`, `handleDiscardCard`, `handleSetTrap`, leader ability) už mají guard `gs.currentTurn !== activePlayerNumber`, ale chybí ochrana proti volání během načítání (krátká fáze, kdy `mp.gameState` přišel, ale `playerNumber` ještě 1).

### B5. Reconnection
- Aktuálně refresh = ztráta session. Přidat `useEffect` na mountu `useMultiplayer`, který čte sessionStorage a:
  - obnoví `playerNumber`, `roomId`, `roomCode`, `playerId`,
  - načte aktuální `game_states.state` a `game_rooms`,
  - znovu nasubscribuje kanály,
  - nastaví `status='playing'` pokud místnost je `playing`.

### B6. Cleanup kanálů
Při `error` / `finished` / opuštění místnosti aktuálně nevoláme `removeChannel`. Přidat explicitní `leaveRoom()` + volat při dokončení hry.

## C. Testování
- Vitest unit test pro `finalizeTurn` simulující oba hráče se 3 skip-turn nálepkami → `currentTurn` musí zůstat platný.
- Test pro `subscribeToGameState` guard: starší `turnNumber` se musí zahodit.
- Manuální checklist (2 záložky): základní hra, leaders, faction combo, smlouva s ďáblem (skip), refresh tabu, ztráta připojení, oba zahodí karty zároveň.

## D. Pořadí implementace
1. A1, A2, A3 (rychlé fixy + diagnostika) → nasadit, ať uživatelé sbírají logy.
2. B1 + B3 + B4 (stabilita stavu).
3. B5 (reconnection) – větší změna, samostatně.
4. B2 (RLS) – migrace, samostatně.
5. B6 + C (úklid + testy).

## Otázky / rozhodnutí
- RLS změny (B2) jsou pro Lovable Cloud bez auth složitější – chcete tam jen "soft" ochranu přes JSONB pole, nebo úplně zatím přeskočit?
- Reconnection (B5): chcete plnou obnovu session po refreshi, nebo zatím jen warning "neobnovuje se, vraťte se na lobby"?
