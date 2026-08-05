# Kroniky Času — fyzická verze: soupis komponent a návrh desky

Jednorázový dokument (nezasahuje do kódu aplikace). Vygeneruje se do `/mnt/documents` jako Markdown + PDF, ve stylu hry (pergamen/kámen, medievální typografie).

## Co dokument bude obsahovat

### 1. Princip počítání na desce
Pole s hodnotami **10 / 5 / 1** pro každou surovinu. Pravidlo skládání: max 5 kamínků na desítkách, 1 na pětce, 4 na jednotkách → jakákoli hodnota 0–59 jde poskládat, worst case 10 kamínků na surovinu.

### 2. Suroviny — počty kamínků
| Barva | Surovina | Doporučeno (2 hráči) | Minimum |
|---|---|---|---|
| hnědá | Materiál | 20 | 16 |
| bílá/zlatá | Víra | 20 | 16 |
| červená | Armáda | 20 | 16 |
| | **celkem** | **60** | **48** |

Plus zdůvodnění: start 10, příjem +2/kolo, výhra nadvládou při 150 celkem, takže jedna surovina reálně vyjede na 40–60.

### 3. Věž a Zeď — obě varianty vedle sebe
- **Varianta A: kamínky na polích 10/5/1**
  - Věž (0–50): max 4 desítky + 1 pětka + 4 jednotky = 9 kamínků → doporučeno 10/hráče
  - Zeď (0–~45): stejně 9 → doporučeno 10/hráče
  - Celkem +40 kamínků (2 barvy × 2 hráči)
- **Varianta B: stopa 0–60 po okraji desky + 1 značka na hodnotu**
  - 4 značky celkem (Věž/Zeď × 2 hráči), žádné skládání, méně chyb
  - Nevýhoda: větší deska, výroba stopy

Srovnávací tabulka: počet komponent, rychlost hraní, riziko chyb, výrobní náročnost, čitelnost pro nové hráče. Doporučení: **Věž/Zeď stopou, suroviny kamínky** (Věž/Zeď se mění každý tah, suroviny skáčou po malých krocích).

### 4. Celkový soupis komponent
Kamínky (2 varianty součtu: 60 nebo 100), značky, karty (aktuální pool + neutrální varianta), deska, případně pomocné žetony na stavové efekty (přeskočení tahu, poloviční damage, imunita Věže, zákaz útoku na Věž).

### 5. Návrh rozvržení desky
ASCII schéma: symetrické rozložení (hráč A dole, hráč B nahoře), tři řádky surovin s poli 10/5/1, stopa Věž/Zeď po okraji, prostor na odkládací balíček, líznutí a pole na položené pasti.

### 6. Rezerva na výrobu
Doporučení kupovat +20–25 % kamínků navíc kvůli ztrátám a případným extrémním partiím.

## Technické poznámky
- Zdroj čísel: `src/game/types.ts` (INITIAL_TOWER 20, INITIAL_WALL 10, INITIAL_RESOURCES 10, INITIAL_INCOME 2, WIN_TOWER 50, WIN_RESOURCES 150).
- Výstup: `/mnt/documents/kroniky-casu-fyzicka-hra.md` a `.pdf`, PDF přes reportlab s Unicode fontem (DejaVu Sans) kvůli české diakritice, poté vizuální QA přes `pdftoppm`.
- Žádné změny v aplikačním kódu.
