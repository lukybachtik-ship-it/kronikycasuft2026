

# Kroniky Času: Arcomage – Online karetní hra pro 2 hráče

## Přehled
Strategická karetní hra pro 2 hráče s online multiplayerem přes Supabase Realtime. Středověký/temný vizuální styl. 113 karet, 4 frakce + neutrální karty + reakce.

---

## Fáze 1: Lobby a výběr frakce

### Úvodní obrazovka
- Temný středověký design (textura kamene/pergamenu, gotické písmo)
- Zadání jména hráče
- Dvě tlačítka: **Vytvořit místnost** / **Připojit se kódem**

### Výběr frakce
- Po vytvoření/připojení do místnosti si každý hráč vybere jednu ze **4 frakcí**: Římané, Němečtí rytíři, Papežův dvůr, Filosofové
- Zobrazení popisu stylu hry, silných a slabých stránek frakce
- Balíček hráče = **karty jeho frakce + všechny neutrální karty** (obě strany mají stejné neutrální)
- Čekací obrazovka dokud oba hráči nevyberou frakci

### Startovní nastavení
- Věž: 20, Zeď: 10
- Zdroje: 10 od každého (Suroviny, Víra, Armáda)
- Příjmy: +2 od každého
- Karty v ruce: **6 karet**

---

## Fáze 2: Herní deska a UI

### Rozložení obrazovky
- **Nahoře**: Soupeřovy statistiky (Věž, Zeď, 3 zdroje, 3 příjmy) + vizuální věž a zeď
- **Uprostřed**: Hrací pole – vizuální reprezentace věží a zdí obou hráčů (výška odpovídá hodnotám), naposledy zahraná karta
- **Dole**: Tvoje statistiky + 6 karet v ruce
- Ikony zdrojů: 🧱 Suroviny (kladivo), ✨ Víra (kříž/drahokam), ⚔️ Armáda (meč)

### Karty
- Gotický rámec s barevným rozlišením podle frakce
- Zobrazení: název, cena (typ zdroje + množství), popis efektu, flavor text
- Karty bez dostatku zdrojů jsou ztlumené
- Kliknutí na kartu = zahrání, pravé kliknutí / tlačítko = zahození

---

## Fáze 3: Tahový systém

### Průběh tahu
1. **Fáze produkce**: Automaticky se přičte příjem ke zdrojům (s animací)
2. **Fáze akce**: Hráč zahraje kartu (zaplatí cenu) NEBO zahodí kartu
3. **Fáze dobírání**: Automaticky se dolízne na 6 karet
4. Konec tahu → přechod na soupeře

### Speciální pravidlo "Hraj znova"
- Po zahrání karty s tímto efektem hráč hraje další akci ve stejném tahu

### Podmínky výhry (kontrola po každé akci)
- Soupeřova Věž ≤ 0 → **Vítězství zničením**
- Tvoje Věž ≥ 50 → **Vítězství stavbou**
- Obrazovka výsledku s animací

---

## Fáze 4: Systém efektů karet (všech 113)

### Typy efektů
- **Útok**: Poškození jde do Zdi, přebytek do Věže. Některé karty "Ignorují zeď" → přímo do Věže
- **Obrana**: Přidání bodů Zdi nebo Věži
- **Ekonomika**: Jednorázové přidání zdrojů NEBO trvalé zvýšení příjmu (+1 navždy)
- **Kradení**: Ty získáš X, soupeř ztratí X
- **Ničení příjmu**: Sníží soupeřův příjem (minimum 1)
- **Efekty na oba**: "Zraní Vše" zasáhne oba hráče
- **Podmíněné efekty**: "Pokud máš Věž > 20...", "Pokud soupeř nemá Armádu..."
- **Náhodné efekty**: 50% šance, hod mincí

### Reakce karty (ID 601-610) – Pasti
- Hráč zaplatí cenu a položí kartu **lícem dolů** (soupeř vidí jen záda karty)
- Když soupeř splní podmínku (např. "zaútočí"), karta se automaticky otočí a vyhodnotí
- Reakce se vyhodnocuje **před** soupeřovou akcí (může útok zrušit)

### Combo systém – Časová Synchronizace
- Sledování posledních 3 zahraných frakčních karet hráče
- Pokud 3 v řadě patří stejné frakci → aktivuje se bonus:
  - 🛡️ Němečtí rytíři: +10 Zeď, +2 Věž
  - 🐍 Papežův dvůr: Ukradni 3 Suroviny a 3 Víry
  - 🔮 Filosofové: Lízni kartu + okamžitý další tah
  - ⚔️ Římané: 6 DMG do soupeřovy Zdi, +6 tvá Zeď
- Po aktivaci se počítadlo resetuje

---

## Fáze 5: Multiplayer – Supabase Realtime (Lovable Cloud)

### Backend
- **Tabulka `game_rooms`**: kód místnosti, hráči, stav (čekání/výběr frakce/hra/konec), vybraná frakce každého hráče
- **Tabulka `game_state`**: kompletní stav hry – zdroje, příjmy, věž, zeď, karty v ruce, balíček, odhazovací balíček, nastražené reakce, combo počítadlo, kdo je na tahu
- **Edge function** pro validaci tahů na serveru (prevence podvádění)
- **Supabase Realtime** kanály pro synchronizaci v reálném čase

### Herní flow
1. Hráč 1 vytvoří místnost → zobrazí se kód
2. Hráč 2 zadá kód → připojí se
3. Oba vyberou frakci → balíčky se vygenerují a zamíchají
4. Tahy se synchronizují přes Realtime
5. Hra končí → zobrazí se výsledek, možnost hrát znovu

---

## Vizuální styl
- Tmavé pozadí (kamen, pergamen)
- Gotické rámečky karet s frakčními barvami
- Vizuální věže a zdi (sloupcový graf/pixelová stavba) jejichž výška se mění
- Animace: útok (otřes), obrana (záblesk), kradení (přesun ikon), zničení věže (rozpad)
- Zvýrazněná naposledy zahraná karta uprostřed desky

