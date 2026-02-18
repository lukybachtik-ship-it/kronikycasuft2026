
# Plan: Systematicka kontrola a oprava vsech 113 karet + unit testy

## Status: DOKONCENO ✅

## Provedene zmeny

### 1. `src/game/gameLogic.ts`
- ✅ Karta 523 (Rychlá oprava): sleva 1 Surovina při Zeď = 0 v `getEffectiveCost`, `canPlayCard`, `payCardCost`
- ✅ Karta 415 (Obchod s kořením): nelze zahrát pokud Zeď <= 10

### 2. `src/game/cardEffects.ts` (nový soubor - extrahováno z Index.tsx)
- ✅ Karta 105 (Křížová výprava): split damage přes zeď do věže
- ✅ Karta 502 (Morová rána): poškodí věž obou hráčů (ne zeď)
- ✅ Karta 516 (Potulný bard): +2 materialIncome + 1 faithIncome (ne +3 mat)
- ✅ Karta 416 (Hadriánův val): +2 materialIncome v defense case (odstraněn duplikát v income)
- ✅ Karta 216 (Vatikánský koncil): přesunuto do attack side effects (effectType je 'attack')
- ✅ Karta 515 (Stará mapa): kontrola effectType === 'defense' u líznulé karty
- ✅ Karta 202 (Švýcarská garda): flag towerMinimum1
- ✅ Karta 314 (Bylinkářka): flag clearNegativeEffects
- ✅ Karta 519 (Hustá mlha): halfDamage v defense case

### 3. `src/game/cards.ts`
- ✅ Karta 409 (Triumf v Římě): effectType změněn na 'special'

### 4. `src/pages/Index.tsx`
- ✅ Reakce 601 (Zvedací most): přesměruje útok + přidá +10 zeď
- ✅ Reakce 610 (Časová kapsa): věž = 1 + grantPlayAgain flag
- ✅ finalizeTurn: podpora towerMinimum1 a clearNegativeEffects

### 5. Unit testy: `src/game/__tests__/cardEffects.test.ts`
- ✅ 52 testů, všechny procházejí
- Testované oblasti: canPlayCard, payCardCost, attack, defense, income, resources, special, combo, dealDamage
