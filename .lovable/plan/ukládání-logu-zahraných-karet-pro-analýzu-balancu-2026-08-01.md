# Ukládání logu zahraných karet pro analýzu balancu

Hra si už dnes drží log zahraných karet v paměti (`playLog` v herním stavu: tah, jméno hráče, karta). Ten se ale po konci partie zahodí. Plán je ukládat ho do databáze, aby se dal balanc analyzovat napříč partiemi.

## Co se bude ukládat

Dvě tabulky:

1. `match_logs` — jeden záznam za partii
   - režim (proti AI / proti hráči), obtížnost AI
   - kód místnosti nebo id singleplayer partie
   - jména a frakce oba hráči, zda byl zapnutý mód frakcí a vůdců
   - vítěz, typ výhry (zničení / stavba / dominance), počet tahů
2. `match_card_plays` — jeden řádek za zahranou kartu
   - odkaz na partii, číslo tahu, pořadí v logu
   - id a jméno karty, jméno hráče, číslo hráče (1/2), frakce hráče
   - zda hráč partii nakonec vyhrál (pro rychlé dotazy typu „winrate karty")

Díky tomu jde jednoduše zjistit: jak často se která karta hraje, jaký má winrate, které karty se objevují v rychlých výhrách, jak dlouhé jsou partie u jednotlivých frakcí.

## Kdy se zapisuje

Na konci partie, ve stejném místě, kde se dnes zapisují statistiky frakcí a šampionů (`recordFactionWin` v `src/pages/Index.tsx`). Tam už existuje ochrana proti dvojímu zápisu na partii.

- V multiplayeru zapisuje log jen klient vítěze — jinak by se partie uložila dvakrát.
- Nedohrané / opuštěné partie se neuloží (log existuje jen v paměti klienta). To je záměrný kompromis pro jednoduchost.
- Zápis je „best effort": pokud selže, hra pokračuje bez chyby.

## Technická část

- Migrace: `match_logs` a `match_card_plays` v `public`, `match_card_plays.match_id` s FK na `match_logs`, indexy na `card_id` a `match_id`.
- Přístup: hra běží bez přihlášení, takže `anon` + `authenticated` dostanou pouze právo vkládat (INSERT) a `service_role` plný přístup. Čtení pro veřejnost povolené nebude — analýzu budeme dělat přes backend nástroje, aby se jména hráčů a logy nedaly veřejně stahovat.
- Nový modul `src/game/matchLog.ts`: složí payload z `GameState` (partie + řádky karet) a odešle ho; čistá funkce pro sestavení payloadu bude pokrytá unit testy.
- `src/pages/Index.tsx`: v `recordFactionWin` zavolá uložení logu, s podmínkou „v multiplayeru jen vítěz".
- Nic v herní logice ani v UI se nemění.
