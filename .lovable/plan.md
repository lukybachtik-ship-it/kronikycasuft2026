# Vážené výhry: hra proti člověku 3×, proti AI 1×

Cíl: motivovat hráče, aby hráli spolu. Výhra v multiplayeru přidá frakci **3 body**, výhra proti AI **1 bod**.

## Co se změní

- **Statistika výher frakcí** (blok "Statistika výhry (celkem X her)" na úvodní obrazovce): výhra proti živému soupeři přičte frakci 3, výhra proti AI přičte 1.
- **Žebříček šampiónů** (počet odehraných her a výher hráčů) zůstává bez změny — stále 1 hra / 1 výhra za partii, podle tvé volby.
- Proti AI se dál počítá pouze výhra lidského hráče (výhra AI se neukládá).

## Doplňující oprava, která k tomu patří

V multiplayeru dnes zápis výhry frakce provádí **každý ze dvou klientů**, takže jedna partie může frakci přičíst dvakrát. Aby "3 body" znamenaly skutečně 3 a ne 6, zápis frakce bude v multiplayeru provádět pouze klient **vítěze**. Statistika hráčů zůstane tak jak je (každý klient zapisuje sám sebe, aby se nezdvojovaly odehrané hry).

## Popis pro úvodní obrazovku

Pod statistiku výher frakcí přidám krátkou vysvětlující větu, aby hráči věděli, proč se čísla pohybují jinak: výhra proti živému soupeři = 3 body, proti AI = 1 bod.

## Technická část

- `src/pages/Index.tsx`, funkce `recordFactionWin`:
  - spočítat `increment = singleplayerMode ? 1 : 3`,
  - v multiplayeru pokračovat k zápisu frakce jen když `mp.playerNumber === newState.winner`,
  - `update({ wins: data.wins + increment })` místo `+ 1`.
  - Deduplikace přes `recordedWinRoomsRef` (roomCode / `spGameIdRef`) zůstává, takže se jedna partie nezapíše víckrát.
- `src/components/game/FactionWins.tsx`: přidat vysvětlující popisek k bodování (bez změny výpočtu procent — ta se dál počítají z uložených bodů).
- Bez migrace databáze, `faction_wins.wins` je běžný integer.
- Doplním unit test pro váhu 3 vs. 1 a pro to, že v multiplayeru zapisuje jen klient vítěze.

## Poznámka

Dosud nasbírané hodnoty ve statistice byly počítané po 1 bodu (a v multiplayeru možná po 2). Pokud chceš, můžu počítadlo při zavedení vážení vynulovat, aby byla data konzistentní — řekni a přidám to.
