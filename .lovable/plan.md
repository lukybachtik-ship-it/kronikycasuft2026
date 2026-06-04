# Přidání 16 nových neutrálních karet (544–559)

Karty jsou platné a zapadají do existujícího systému (typy, target, resourceType). Většina využije generické větve v `cardEffects.ts` (income/defense/attack), pár vyžaduje specifickou side-effect logiku podle ID.

## Soubory ke změně

### 1) `src/game/cards.ts`
Přidat 16 záznamů do pole `ALL_CARDS` před sekci REAKCE (za ID 543). Data přesně podle JSON souborů.

### 2) `src/game/cardEffects.ts`
Přidat ID-specifickou logiku tam, kde generická větev nestačí:

| ID | Karta | Co generika udělá sama | Co je třeba doplnit |
|----|-------|------------------------|---------------------|
| 544 Verbíř | income +1 Armáda | LÍZNI 1 auto, income auto | nic |
| 545 Kaple | LÉČENÍ 6 Věž | defense Věž, LÍZNI 1 auto | nic |
| 546 Velká katedrála | LÉČENÍ 18 Věž | defense Věž | nic |
| 547 Kupecká gilda | PŘÍJEM +1/+1/+1 (já) | – (target Vše) | v `income/Vše`: ID 547 → +1 ke všem příjmům hráče |
| 548 Hladomor | -1 PŘÍJEM Surovin a Víry soupeři | – (special) | v `special`: `o.materialIncome = Math.max(0, o.materialIncome-1); o.faithIncome = Math.max(0, o.faithIncome-1);` |
| 549 Trojský kůň | PRŮRAZ 6 + podmínka +6 | attack Věž 6 | side-effect: `if (opponent.wall > 10) o = dealDamage(o, half?3:6, !redirectToWall);` |
| 550 Tržiště | ZISK 7 zdrojů 1 typu dle volby | – | viz níže (pending action vs. zjednodušení) |
| 551 Opěrné valy | POSÍLENÍ 7 + podmínka +7 | defense Zeď | `if (wallBefore === 0) p.wall += 7;` |
| 552 Holubí pošta | LÍZNI 2, pak ZAHOĎ 1 | drawExtra +2 auto | viz níže (pending discard) |
| 553 Plenění | KRÁDEŽ 3 Suroviny + 3 Armáda | – (special) | steal min(3,o.materials)+min(3,o.army) → hráči |
| 554 Klatba | -5 Víra soupeř, +3 podmínka | – (special) | `o.faith=Math.max(0,o.faith-5); if (opponent.faith > player.faith) o.faith=Math.max(0,o.faith-3);` |
| 555 Řecký oheň | ÚTOK 12 + podmínka průraz +5 a -3 Armáda soupeři | attack Zeď 12 | `if (opponent.wall <= effectiveDmg) { o = dealDamage(o, half?2:5, !redirectToWall); o.army = Math.max(0, o.army-3); }` |
| 556 Zbrojnice | PŘÍJEM +2 Armáda | income Armáda | nic |
| 557 Obléhací věž | ÚTOK 10 + podmínka +5 | attack Zeď | `if (player.wall > 15) o = dealDamage(o, half?2:5, false);` |
| 558 Rychlý pochod | ÚTOK 4 + HRAJ ZNOVA | playAgain auto (rule obsahuje "hraj znova") | special handler: `o = dealDamage(o, half?2:4, false);` |
| 559 Zlatý věk | +1 příjem všeho oběma | – (income Vše) | v `income/Vše`: ID 559 → +1 ke všem příjmům oběma hráčům |

## Speciální případy

### Karta 550 (Tržiště) – volba zdroje
UI pro výběr zdroje by vyžadovala nový `PendingAction` typ a nový dialog. Pro zachování rozsahu navrhuji **zjednodušení**: rozdělit 7 zdrojů jako 3 Suroviny / 2 Víra / 2 Armáda (analogicky např. ke Veletrhu 304 který dává 3/3/3). Pokud chceš plnou volbu hráčem, řekni – přidá to nový pending dialog + cca 60 řádků v `Index.tsx`.

### Karta 552 (Holubí pošta) – ZAHOĎ po LÍZNI
Existující systém `pendingAction: 'discard_from_hand'` existuje. Lízne se 2 přes `drawExtra`, pak nastavit pending discard 1 z ruky. Vyžaduje malou úpravu v `Index.tsx` (po vyřešení drawExtra spustit pending discard pro ID 552). Cca 10 řádků.

## Validace
- Spustit `bunx vitest run` – existujících 110 testů musí projít.
- Vyzkoušet v Seznamu karet (CardListDialog) že se nové karty zobrazí.
- V Basic módu (factions OFF) jsou všechny nové karty automaticky v poolu (`getNeutralOnlyDeck` filtruje podle `faction === 'neutral'`).

## Mimo rozsah
- Žádné nové reakce.
- Bez úprav AI – `aiOpponent.ts` pracuje s genericky podle effectType/value, nové karty budou hodnoceny rozumně bez ladění.
