# Kontrola přetékání damage do Věže

## Co už je potvrzeno čtením kódu

- `dealDamage` v `src/game/gameLogic.ts` (ř. 95–108) je správně: odečte damage od Zdi, zbytek (`overflow`) jde do Věže, s podlahou 0. Při `ignoreWall = true` (PRŮRAZ) jde damage celý do Věže.
- Všechny běžné útoky v `cardEffects.ts` jdou přes `dealDamage` (přes helper `hit`), stejně tak pasti v `reactions.ts` (přes `dmgRespectBlock`) a bonusy vůdců.
- Existují místa, kde se Zeď snižuje ručně (`o.wall = Math.max(0, o.wall - X)` u vůdců, sebepoškození, Antihmota, Zloději apod.). Tam přetečení **nemá** vzniknout — jde o „sniž Zeď“, ne o útok. Toto je potřeba potvrdit případ po případu.

## Cíl

Ověřit testy (ne jen čtením), že přetečení funguje na **všech** cestách, kterými se v aplikaci počítá útok, a opravit případné nálezy.

## Postup

1. **Inventura všech cest damage** — projít `cardEffects.ts`, `reactions.ts`, `leaderEffects.ts` a `Index.tsx` a sestavit seznam každého místa, které ubírá Zeď/Věž. Každé označit jako „útok (má přetékat)“ nebo „přímé snížení Zdi (nemá přetékat)“.
2. **Nová testovací sada** `src/game/__tests__/damageOverflow.test.ts`:
   - základní přetečení (Zeď 10, Věž 13, útok 25 → Zeď 0, Věž 0; útok 15 → Zeď 0, Věž 8),
   - útok přesně rovný Zdi (žádné přetečení do Věže),
   - PRŮRAZ (`target: 'Věž'`) ignoruje Zeď,
   - karty s rozdělenou damage (105, 107, 303, 309) — část do Zdi s přetečením + část PRŮRAZ,
   - podmíněné příplatky (420, 422, 540, 549, 555, 557) — přetečení i u bonusové části,
   - poloviční damage (`halfDamage`, Zkažené maso) — půlka se počítá před rozdělením, přetečení zůstává,
   - blok Věže (Relikvie svatých, Zvedací most) — Zeď se ubere, přetečení se **zahodí**, Věž zůstává,
   - pasti s odraženou damage (602, 603, 605, 607, 609) — přetečení do Věže útočníka, ale s respektem k bloku,
   - bonusová damage vůdců a `pendingAction.extraDamage`.
3. **Oprava nálezů** — pokud některá cesta obchází `dealDamage` nebo ztrácí přetečení, přesměruji ji na `dealDamage` / `dmgRespectBlock`. Bez nálezu se nic v herní logice nemění.
4. **Spustit celou sadu testů** a nahlásit výsledek s konkrétními čísly (Zeď/Věž před a po) pro sporný případ Tamerlána.

## Poznámka k reportu hráče

Nové snapshoty Zdi/Věže před a po každé kartě už se ukládají do logu partií, takže po tomto ověření půjde příští podobné hlášení doložit přímo daty z databáze.
