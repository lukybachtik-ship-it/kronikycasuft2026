

# Plan: Systematicka kontrola a oprava vsech 113 karet + unit testy

## Prehlad

Podrobna kontrola vsech kartovych efektu v `applyCardEffect`, identifikace chyb a chybejicich implementaci, nasledovana opravami a vytvorenim unit testu.

---

## 1. Nalezene problemy

### Kategorie A: Chybejici implementace

| ID | Nazev | Problem |
|----|-------|---------|
| 523 | Rychla oprava | Sleva 1 Surovina pri Zed = 0 neni implementovana v `canPlayCard`/`payCardCost` |
| 515 | Stara mapa | "Hraj znova pokud liznuta karta je defense" - aktualne jen lizne, neoveruje typ |
| 601 | Zvedaci most | Neredukuje/nepresmerovava puvodni utok do Zdi, jen prida +10 Zed |
| 610 | Casova kapsa | Nastavi tower=1, ale neda tah navic |
| 314 | Bylinkarka | "Odstrani negativni efekty" - aktualne nedela nic |
| 202 | Svycarska garda | "Nelze snizit pod 1" - neni implementovano |
| 105 | Krizova vyprava | Pouziva dealDamage misto rozdeleneho poskozeni (Zed i Vez) |
| 409 | Triumf v Rime | Karta je effectType 'resources' ale zpracovana ve 'special' - musi byt i v 'resources' |
| 416 | Hadrianuv val | V income case prida effectValue(2) k materialIncome + pak jeste jednou +2 = celkem +4 misto +2 |
| 516 | Potulny bard | effectValue=2 k materialIncome + navic +1 materialIncome +1 faithIncome = celkem +3 mat, +1 faith misto +2 mat, +1 mat, +1 faith |

### Kategorie B: Logicke chyby

| ID | Nazev | Problem |
|----|-------|---------|
| 501 | Tamerlan | Nastavi prijem na 0 (ne `Math.max(1,...)`) - zamyslene? Karta rika "zrusi prijem na 0" |
| 784 | Morova rana (502) | Snizuje prijem, ale efektValue=5 jde pres dealDamage, ktere utoci na Zed - ma utocit na Vez |
| 415 | Obchod s korenim | Reverts income pri Zed <= 10, ale podminka karty je "Vyzaduje Zed > 10" - OK, ale karta by se idealne nemela dat zahrat |

---

## 2. Planovane opravy v `src/pages/Index.tsx`

### 2a. Karta 523 (Rychla oprava) - sleva
- Upravit `canPlayCard` a `payCardCost` v `src/game/gameLogic.ts` pro ID 523: cena = `Math.max(0, cost - 1)` kdyz `player.wall === 0`

### 2b. Karta 515 (Stara mapa)
- Po liznuti karty zkontrolovat, zda je liznuta karta `effectType === 'defense'` - pokud ano, nastavit `playAgain = true`
- Vyzaduje upravit logiku tak, aby se karta liznula drive a overila

### 2c. Karta 601 (Zvedaci most)
- Aktualni logika prida +10 Zed. Spravne by mela presmerovat utok z Veze do Zdi. Upravi se `checkPreReactions`

### 2d. Karta 610 (Casova kapsa)
- Pridat `playAgain` logiku - hrac ziska dalsi tah po aktivaci

### 2e. Karta 314 (Bylinkarka)
- Resetovat vsechny negativni flagy (`skipTurns`, `halfDamageNextTurn`, `cannotAttackTower`) pro hrace

### 2f. Karta 202 (Svycarska garda)
- Pridat flag `towerMinimum1` pro aktualni tah, zajistit ze Vez neklesne pod 1

### 2g. Karta 105 (Krizova vyprava)
- Rozdelit poskozeni: cast do Zdi, cast do Veze (12 celkem - napr. 8 Zed, 4 Vez nebo pres dealDamage ktery sam resi overflow)

### 2h. Karta 409 (Triumf v Rime)
- Presunout zpracovani z 'special' do 'resources' case (nebo pridat do 'resources')

### 2i. Oprava duplicitnich income bonusu
- Karta 416: effectValue=28 defense + effectValue income uz je v income case - overit, ze income se nepocita 2x
- Karta 516: opravit, aby celkovy bonus byl +2 Suroviny prijem a +1 Vira prijem (ne +3 mat)

### 2j. Karta 415 (Obchod s korenim)
- Pridat kontrolu do `canPlayCard` - nelze zahrat pokud Zed <= 10

---

## 3. Unit testy

Vytvorit soubor `src/game/__tests__/cardEffects.test.ts` s testy pro:

- Kazdy typ efektu (attack, defense, income, resources, special)
- Specificke problematicke karty (523, 515, 314, 202, 601, 610)
- Combo system
- Reakce (pre i post)
- Podminkove efekty (402, 106, 115, 309, 415)
- Overflow logika (3, 301, 303, 501)
- Kradeni zdroju (204, 512, 216)
- Snizovani prijmu (209, 518, 410)

### Struktura testu

Kazdy test vytvori minimalniho hrace a protivnika pomoci `createPlayerState`, upravi stav dle potreby, zavola `applyCardEffect` a overi vysledek.

---

## 4. Technicky postup implementace

1. Upravit `src/game/gameLogic.ts` - pridat logiku pro karty 523, 415 do `canPlayCard`/`payCardCost`
2. Upravit `src/pages/Index.tsx`:
   - Opravit `applyCardEffect` pro vsechny nalezene problemy
   - Upravit `checkPreReactions` pro kartu 601
   - Upravit `checkPostReactions` pro kartu 610
   - Pridat flag pro kartu 202
3. Vytvorit `src/game/__tests__/cardEffects.test.ts` s unit testy
4. Spustit testy a overit

