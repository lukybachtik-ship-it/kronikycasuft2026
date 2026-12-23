# Arcomage Duels

"Chci vytvořit karetní hru pro 2 hráče ve stylu Arcomage (Mravenci), která bude fungovat online (multiplayer).

Základní mechaniky:

Každý hráč má 3 zdroje (Suroviny, Víra, Armáda) a 3 produkce.

Hráč má Zeď (Wall) a Věž (Tower). Cílem je zničit soupeřovu Věž nebo postavit svou na 50.

Hráči se střídají v tazích. V tahu zahrají kartu (pokud mají zdroje) nebo ji zahodí.

Tech Stack:

Kritické: Pro multiplayer použij Supabase Realtime (nebo simuluj logiku tak, abych ji mohl snadno napojit). Potřebuji "Game Room", kam se připojí dva hráči pomocí kódu místnosti.

Data karet: Data karet přikládám jako csv souboer a zároveň je mám jako PDF s obrázky, ale je větší než 20MB, tedy moc velké

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://kronikycasuft2026.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/12e4538e-d35c-4346-94db-949fdb3aca66).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
