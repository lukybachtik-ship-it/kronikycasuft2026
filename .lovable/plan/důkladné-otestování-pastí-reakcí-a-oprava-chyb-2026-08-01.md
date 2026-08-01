# Důkladné otestování pastí (reakcí) a oprava chyb

Pasti jsou dnes jediná herní mechanika, která nemá žádné automatické testy chování. Jejich logika žije uvnitř `src/pages/Index.tsx` (funkce `checkPreReactions` / `checkPostReactions`), takže se nedá testovat bez vykreslení celé stránky. Proto opakovaně unikaly chyby typu "past dala bonus soupeři" nebo "průraz šel do věže i přes ochranu".

## Cíl

1. Vyjmout logiku pastí do samostatného, čistého modulu, který jde testovat.
2. Napsat vyčerpávající sadu testů pro všech 10 pastí.
3. Opravit chyby, které testy odhalí.

## Krok 1: Vyjmutí logiky pastí

Vznikne nový modul `src/game/reactions.ts` obsahující obě funkce (`checkPreReactions`, `checkPostReactions`) bez jakékoli vazby na UI. `Index.tsx` je bude jen volat — chování hry se tímto krokem nemění.

## Krok 2: Testy pro každou past

Pro každou z 10 pastí sada testů: spouští se za správné podmínky, nespouští se za nesprávné, aplikuje správný efekt na správného hráče, správně odchází do odhazovacího balíčku a nespustí se dvakrát.

- 601 Zvedací most — útok jde celý do Zdi (včetně průrazu i přetečení), Zeď +10
- 602 Vlčí jáma — jen útok Armádou, útok zrušen, 3 poškození útočníkovi
- 603 Nastavené zrcadlo — odraz zpět na útočníka
- 604 Mučednictví — Věž < 10 → +15 Věž majiteli pasti
- 605 Protiútok Legie — zničená Zeď → 8 poškození útočníkovi
- 606 Úplatek generálovi — útok > 10 zrušen, převzetí Armády
- 607 Skrytá dýka — karta Příjmu → PRŮRAZ 5
- 608 Falešný ústup — útok → +5 Armáda, +5 Suroviny majiteli
- 609 Boží hněv — speciální karta → 7 poškození oběma
- 610 Časová kapsa — Věž ≤ 0 → Věž zůstane na 1 a majitel hraje tah navíc

Plus průřezové testy:
- vždy se spustí maximálně jedna past na jednu zahranou kartu
- efekt pasti nikdy nejde na nesprávného hráče (i v zrcadlových zápasech, kde mají oba stejnou frakci)
- past respektuje ochranu Věže (Relikvie Svatých, Zvedací most) i u průrazu
- pasti se nespouští, když past patří samotnému hráči, který kartu zahrál
- vítězné podmínky se vyhodnocují až po dořešení pasti

## Krok 3: Opravy nalezených chyb

Už teď jsou potvrzené dvě věci k opravě:

- **Časová kapsa (610) nefunguje celá.** Kód spočítá, že majitel má hrát tah navíc (`grantPlayAgain`), ale výsledek se nikde nepoužije — hráč tedy Věž zachrání, ale tah navíc nedostane. Opravíme předání extra tahu.
- **Nastavené zrcadlo (603) nesouhlasí s popisem.** Popis říká "soupeř použije kartu Víry", kód se ale spustí jen u útočných karet Víry. Sjednotíme kód s popisem (nebo popis s kódem — potvrdíme níže dotazem).

Dále opravíme vše, co odhalí nové testy, ve stejném duchu jako u předchozích oprav ochrany Věže.

## Technické detaily

- Nový soubor: `src/game/reactions.ts` (čisté funkce nad `PlayerState`), nový testovací soubor `src/game/__tests__/reactions.test.ts`.
- `src/pages/Index.tsx`: odstranění lokálních definic, import z nového modulu, napojení `grantPlayAgain` na stávající mechaniku `playAgain`.
- Bez změn databáze a bez změn vzhledu.
