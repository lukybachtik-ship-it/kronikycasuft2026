# Zapamatování jména hráče

## Odpověď na dotaz o jménech

Jména jsou už dnes standardizovaná. Databázová funkce `record_player_result` ukládá vedle zobrazovaného jména i klíč `lower(btrim(_name))`, a slučování probíhá podle tohoto klíče. "Marek", "marek" i " MAREK " se tedy počítají jako jeden a ten samý hráč. Zobrazí se poslední použitá varianta zápisu.

Co ale sloučené není: diakritika a různé psaní ("Marek" vs "Marecek" vs "Marek1"). To zůstává jako oddělení hráčů.

## Co doplnit

Aby hráč nemusel jméno psát znovu při každém spuštění, uloží se poslední zadané jméno lokálně v prohlížeči a při otevření hry se předvyplní do pole "Tvé jméno...".

Chování:
- Při otevření úvodní obrazovky se pole předvyplní posledním jménem, pokud existuje.
- Jméno se uloží ve chvíli spuštění partie (proti AI i při vytvoření/připojení do místnosti), ne při každém stisku klávesy.
- Hráč jméno může normálně přepsat; nová hodnota přepíše uloženou.
- Když v prohlížeči úložiště není dostupné, hra funguje dál bez předvyplnění.

## Technické detaily

- Nový malý helper (např. `src/game/playerName.ts`) s `loadLastPlayerName()` / `saveLastPlayerName(name)` nad `localStorage` pod klíčem `kc_last_player_name`, obalený try/catch.
- `src/pages/Index.tsx`: `useState('')` pro `playerName` se inicializuje z `loadLastPlayerName()`; v `handleStartSingleplayer`, `handleCreateRoom` a `handleJoinRoom` se před startem zavolá `saveLastPlayerName(playerName.trim())`.
- Ukládá se trimované jméno, aby předvyplněná hodnota odpovídala tomu, co jde do statistik.
- Unit testy pro helper: uložení a načtení, trim, chování při nedostupném `localStorage`.
