## Cíl
Usnadnit skládání frakčního comba i přes vyšší podíl neutrálních karet — neutrální karty (a reakce) už nebudou resetovat combo čítač.

## Změna logiky

**Soubor:** `src/game/gameLogic.ts` — funkce `checkCombo`

Aktuální chování:
- Neutrální/reakční karta → `comboCounter = 0`, `lastFactionPlayed = null` (combo se ztratí).
- Frakční karta jiné frakce než minulá → čítač se restartuje na 1.

Nové chování:
- **Neutrální nebo reakční karta** → ponech `comboCounter` i `lastFactionPlayed` beze změny, vrať `comboActivated: false`. Combo „přečká" jakýkoli počet neutrálek.
- **Frakční karta stejné frakce jako `lastFactionPlayed`** → `comboCounter++`; při ≥2 aktivuj bonus a resetuj čítač (stejně jako dnes).
- **Frakční karta jiné frakce** → `comboCounter = 1`, `lastFactionPlayed = nová frakce` (stejně jako dnes).

Tj. jediná reálná úprava je odstranění větve, která při neutrální/reakční kartě nulovala stav.

## Testy

**Soubor:** `src/game/__tests__/cardEffects.test.ts` (nebo nový `gameLogic.test.ts`, pokud tam pro `checkCombo` ještě testy nejsou) — přidat / upravit:

1. Frakční (papal) → neutrální → frakční (papal) = combo aktivováno.
2. Frakční (papal) → reakce → frakční (papal) = combo aktivováno.
3. Frakční (papal) → frakční (romans) = restart čítače na 1, `lastFactionPlayed = 'romans'` (regrese).
4. Dvě neutrální v řadě bez předchozí frakční karty = `comboCounter` zůstane 0, žádné combo.
5. Existující test na 2× stejnou frakci v řadě musí dál procházet.

Pokud nějaký existující test předpokládal reset neutrální kartou, upravit jeho očekávání.

## Co se nemění

- `applyComboBonus` a bonusy jednotlivých frakcí.
- Skladba balíčků v `cards.ts` (poměr neutrálních vs. frakčních karet zůstává).
- UI/animace comba — čtou pouze `comboCounter`/`comboActivated`, takže fungují beze změny.
- Persistované `GameState` v multiplayeru — struktura `PlayerState` se nemění.

## Verifikace

- `bunx vitest run` — všechny testy zelené.
- Krátký smoke v UI: zahrát frakční → neutrální → frakční stejné frakce a ověřit, že vyskočí combo bonus.
