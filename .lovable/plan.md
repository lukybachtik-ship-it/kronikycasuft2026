
# Postupný rollout funkcí: Frakce & Vůdci

Cíl: Aplikaci uvést nejdřív v minimalistické podobě (čistý Arcomage s neutrálními kartami) a podle potřeby admin postupně zapne frakce a poté vůdce. Nastavení musí platit globálně pro všechny hráče (i v multiplayeru) a načíst se při další návštěvě.

## 1. Globální feature flagy v databázi

Nová tabulka `feature_flags` v Lovable Cloud:

```text
feature_flags
- key          text primary key   (např. 'factions_enabled', 'leaders_enabled')
- enabled      boolean
- updated_at   timestamptz
```

- RLS: `SELECT` veřejný (anon + authenticated), `UPDATE/INSERT` pouze přes service_role (admin route bude používat anon klíč + jednoduché heslo, viz níže).
- Seed: `factions_enabled=false`, `leaders_enabled=false`.
- Pravidlo: `leaders_enabled` má smysl pouze pokud `factions_enabled=true`. UI a logika to budou vynucovat (vůdci se vypnou, pokud frakce nejsou ON).

## 2. Admin stránka `/admin`

- Nová route v `src/App.tsx` → `src/pages/Admin.tsx`.
- Skrytá – nikde na ni nevede odkaz, dostupná jen přímým zadáním URL.
- Jednoduchý gate: textové pole pro admin heslo. Heslo držené jako Supabase secret + ověřené přes edge funkci `verify-admin` (aby heslo nebylo v klientu). Po úspěšném ověření se v `sessionStorage` uloží krátkodobý token.
- UI: dva přepínače (Frakce / Vůdci) + tlačítko Uložit. Vypsaný `updated_at` pro každý flag.
- Změna se zapíše přes edge funkci `set-feature-flag` (service role), takže běžný klient nemůže flag změnit.

## 3. Načítání flagů v klientu

- Nový hook `useFeatureFlags()` v `src/hooks/useFeatureFlags.ts`:
  - Při startu app načte řádky z `feature_flags`.
  - Subscribe na Realtime kanál tabulky → flagy se aplikují i během rozjeté session.
  - Vrací `{ factionsEnabled, leadersEnabled, loading }`.
- `App.tsx` obalí stránky providerem `FeatureFlagsProvider`, takže flagy jsou dostupné všude.

## 4. Dopady na hlavní obrazovku (`src/pages/Index.tsx`)

Lobby reaguje na flagy:
- **Oba OFF (default):** schovat výběr frakce i checkbox „Hra s vůdci". Hra startuje přímo do základní varianty – oba hráči mají balíček složený jen z neutrálních karet. Sekce statistik (`FactionWins`) se nezobrazuje.
- **Frakce ON, Vůdci OFF:** zobrazí se výběr frakce, checkbox vůdců je skrytý. Statistika výher se zobrazí.
- **Oba ON:** stav jako dnes.
- Tlačítka „Hostit", „Připojit se", „Hrát proti AI" zůstávají vždy, ale jejich tok výběru se zkrátí podle flagů.

## 5. Dopady na herní logiku

- `createPlayerState` / `createGameState` (`src/game/gameLogic.ts`) dostane parametr `factionsEnabled`. Když `false`, místo `getCardsForFaction(faction)` použije balíček pouze z neutrálních karet (nový helper `getNeutralOnlyDeck()` v `src/game/cards.ts`).
- Combo bonusy, kontrola frakcí v `checkCombo` a podobné se v základní variantě nikdy nespustí (neutrální karty combo nebudí), takže není potřeba speciální větvení – pouze ověřit a doplnit unit testy.
- AI (`src/game/aiOpponent.ts`): když je frakce vypnuta, AI hraje stejně, jen z neutrálního balíčku; když jsou vůdci vypnuti, AI nedostane `leaderId`. Skip větve pro výběr vůdce / použití schopnosti, pokud `leaderId == null`.
- Multiplayer (`useMultiplayer.ts`): při založení místnosti se aktuální flagy uloží spolu s `game_states`, aby oba klienti hráli stejnou variantu (zabrání race condition, kdy admin přepne flag uprostřed hry).

## 6. Seznam karet (`CardListDialog.tsx`)

- Když `factionsEnabled=false`: skrýt všechny faction filtry, ukázat pouze neutrální + reakční karty (nebo jen neutrální podle 7. bodu). Titulek a počítadlo `ALL_CARDS.length` přepočítat na zobrazené.
- Reakce: necháme zobrazené i v základní variantě, protože reakční karty jsou neutrální mechanika (potvrdíme s tebou, viz „Otevřené body").

## 7. Tutoriál „Jak hrát?" (`TutorialDialog.tsx`)

- Tutoriál se rozdělí na sekce, které se zobrazují podmíněně:
  - Vždy: cíl hry, zdroje, anatomie karty, průběh tahu, klíčová slova.
  - Pouze pokud `factionsEnabled`: sekce o frakcích, comba.
  - Pouze pokud `leadersEnabled`: sekce o vůdcích.
  - Reakce: vždy (základní mechanika).
- Navigace mezi kroky se přepočítá podle viditelných sekcí.

## 8. Ostatní UI prvky

- `FactionWins` komponenta: render only when `factionsEnabled`.
- Případné odkazy na frakce v `GameBoard` / `PlayerStats` (ikona frakce, combo counter) se v základní variantě skryjí.

## Technické detaily

- **Migrace:** vytvoření `feature_flags` + GRANTy + RLS + seed dvou řádků.
- **Edge funkce:** `verify-admin` (POST heslo → token), `set-feature-flag` (POST {key, enabled, token}). Sdílený `ADMIN_PASSWORD` secret.
- **Klient:** `FeatureFlagsContext`, `useFeatureFlags`, ochranné fallbacky (loading skeleton v lobby, dokud flagy nejsou načteny — zabrání bliknutí frakcí).
- **Multiplayer kompatibilita:** přidat do `GameState` pole `featureFlags: { factions: boolean; leaders: boolean }` (analogicky k `leadersEnabled`, které již existuje) a v `useMultiplayer` ho serializovat.

## Otevřené body (potvrď před implementací)

1. **Admin heslo:** můžu založit nový secret `ADMIN_PASSWORD` (zadáš hodnotu po přepnutí do build módu)? Nebo preferuješ jiný způsob ověření (Supabase Auth + role)?
2. **Reakční karty v základní variantě:** mají zůstat zapnuté i když jsou frakce vypnuté (jako neutrální mechanika), nebo se mají v základní Arcomage variantě také schovat?
3. **URL admin stránky:** `/admin` ok, nebo chceš obfuskovanější (např. `/x/settings`)?
