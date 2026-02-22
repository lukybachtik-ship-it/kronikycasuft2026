import { Faction } from './types';

export type LeaderTrigger = 'tah_start' | 'karta_zahrana' | 'konec_tahu' | 'souperova_karta_zahrana';

export interface Leader {
  id: number;
  name: string;
  faction: Faction;
  flavorText: string;
  passive: {
    name: string;
    description: string;
    trigger: LeaderTrigger;
  };
  ability: {
    name: string;
    description: string;
    cooldown: '1x_za_hru';
  };
}

export interface LeaderState {
  leaderId: number;
  abilityUsed: boolean;
  // Passive trackers
  passiveStacks: number; // generic counter for stacking passives (e.g. Hadrianus income bonus, Hermann thresholds reached)
  wallAtTurnStart: number; // for Hadrianus - track if wall was damaged
}

export const LEADERS: Leader[] = [
  // === ROMANS ===
  {
    id: 1,
    name: 'Julius Caesar',
    faction: 'romans',
    flavorText: 'Přišel jsem, viděl jsem, zvítězil jsem.',
    passive: {
      name: 'Vojenská převaha',
      description: 'Pokud je tvá Armáda > soupeřova Armáda, všechny ÚTOK karty typu Armáda způsobí +2 poškození navíc.',
      trigger: 'karta_zahrana',
    },
    ability: {
      name: 'Diktátorský edikt',
      description: 'Zahraj libovolnou kartu typu Armáda se slevou 12 Armády.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 2,
    name: 'Hadrianus',
    faction: 'romans',
    flavorText: 'Hranice impéria se buduje každým kamenem.',
    passive: {
      name: 'Neporušená hradba',
      description: 'Za každé kolo, ve kterém nebyla tvá Zeď poškozena, získáš trvale +1 příjem Surovin. Maximum +3 celkem.',
      trigger: 'konec_tahu',
    },
    ability: {
      name: 'Inženýrský zázrak',
      description: 'Nastav svou Zeď na hodnotu tvého příjmu Surovin × 3.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 3,
    name: 'Scipio Africanus',
    faction: 'romans',
    flavorText: 'Kartágo musí padnout. Ale nejdříve je třeba ho obklíčit.',
    passive: {
      name: 'Vojenská logistika',
      description: 'Všechny karty typu Armáda s cenou ≥ 10 stojí o 2 Armády méně.',
      trigger: 'karta_zahrana',
    },
    ability: {
      name: 'Obklíčení',
      description: 'Trvale sniž příjem jednoho zdroje soupeře dle výběru o 1. Nelze snížit pod 1.',
      cooldown: '1x_za_hru',
    },
  },
  // === TEUTONIC ===
  {
    id: 4,
    name: 'Hermann von Salza',
    faction: 'teutonic',
    flavorText: 'Víra je hradba, kterou nikdo neprorazí.',
    passive: {
      name: 'Živá víra',
      description: 'Za každých 5 Víry nad 10 (při 15, 20, 25 Víře) získáš trvale +1 příjem Víry. Maximum +3 celkem.',
      trigger: 'tah_start',
    },
    ability: {
      name: 'Hradba z víry',
      description: 'Obětuj 10 Víry. Získáš +15 Zeď a +5 Věž.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 5,
    name: 'Konrád Mazovský',
    faction: 'teutonic',
    flavorText: 'Pozvali jsme je, aby chránili hranice. Zůstali, aby je ovládli.',
    passive: {
      name: 'Rytířská oběť',
      description: 'Pokaždé když zahraješ kartu s klíčovým slovem OBĚŤ, získáš trvale +1 příjem Víry. Maximum +2 za hru.',
      trigger: 'karta_zahrana',
    },
    ability: {
      name: 'Ocelová modlitba',
      description: 'Obětuj veškerou aktuální Víru. Způsobíš ÚTOK ve výši obětované Víry na soupeřovu Zeď. Maximum 20.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 6,
    name: 'Hedvika Slezská',
    faction: 'teutonic',
    flavorText: 'Milosrdenství není slabost. Je to zbraň, kterou nepřítel nezná.',
    passive: {
      name: 'Milosrdná péče',
      description: 'Na začátku každého tahu, pokud je tvá Věž < 15, okamžitě získáš 2 Víry navíc.',
      trigger: 'tah_start',
    },
    ability: {
      name: 'Zázračné uzdravení',
      description: 'Vyléčí tvou Věž o hodnotu tvého aktuálního příjmu Víry × 3.',
      cooldown: '1x_za_hru',
    },
  },
  // === PAPAL ===
  {
    id: 7,
    name: 'Alexander VI.',
    faction: 'papal',
    flavorText: 'Moc není v meči. Je v informaci a ve správném okamžiku.',
    passive: {
      name: 'Papežský dohled',
      description: 'Na začátku každého svého tahu vidíš vrchní kartu soupeřova balíčku.',
      trigger: 'tah_start',
    },
    ability: {
      name: 'Vatikánský inkvizitor',
      description: 'Nahlédni do celé soupeřovy ruky. Jednu kartu zahoď a jednu si vezmi do své ruky.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 8,
    name: 'Cesare Borgia',
    faction: 'papal',
    flavorText: 'Buď lev, nebo liška. Nejlépe obojí.',
    passive: {
      name: 'Krvavá krádež',
      description: 'Pokaždé když zahraješ kartu s klíčovým slovem KRÁDEŽ, způsobíš navíc 2 poškození soupeřově Zdi.',
      trigger: 'karta_zahrana',
    },
    ability: {
      name: 'Borgijský úder',
      description: 'Ukradni 8 Surovin + 8 Víry. Soupeř musí zahodit 1 kartu z ruky.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 9,
    name: 'Kateřina Medicejská',
    faction: 'papal',
    flavorText: 'Za každou říší stojí žena, která počítá.',
    passive: {
      name: 'Politická renta',
      description: 'Pokaždé když soupeř zahraje kartu obsahující klíčové slovo PŘÍJEM, ty okamžitě získáš 1 Víru.',
      trigger: 'souperova_karta_zahrana',
    },
    ability: {
      name: 'Medicejský monopol',
      description: 'Vyber libovolnou kartu ze soupeřova odkladiště. Kopíruj její příjmový efekt — přidá se trvale k tvému příjmu.',
      cooldown: '1x_za_hru',
    },
  },
  // === PHILOSOPHERS ===
  {
    id: 10,
    name: 'Leonardo da Vinci',
    faction: 'philosophers',
    flavorText: 'Simplicity is the ultimate sophistication.',
    passive: {
      name: 'Neukojitelná zvědavost',
      description: 'Pokaždé když zahraješ kartu s klíčovým slovem HRAJ ZNOVA, lízni 1 kartu navíc.',
      trigger: 'karta_zahrana',
    },
    ability: {
      name: 'Geniální předvídavost',
      description: 'Odhal vrchních 5 karet balíčku. Jednu si vezmi do ruky, zbytek zamíchej zpět.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 11,
    name: 'Roger Bacon',
    faction: 'philosophers',
    flavorText: 'Věda bez experimentu je jen filozofie.',
    passive: {
      name: 'Vedlejší účinky',
      description: 'Pokaždé když zahraješ kartu s cenou > 10, způsobíš automaticky ÚTOK 3 na soupeřovu Zeď.',
      trigger: 'karta_zahrana',
    },
    ability: {
      name: 'Nekontrolovaný experiment',
      description: 'Odhal vrchní kartu balíčku a zahraj ji okamžitě zdarma.',
      cooldown: '1x_za_hru',
    },
  },
  {
    id: 12,
    name: 'Hildegarda z Bingenu',
    faction: 'philosophers',
    flavorText: 'Vize nejsou sny. Jsou to instrukce.',
    passive: {
      name: 'Přirozená rovnováha',
      description: 'Na začátku každého tvého tahu automaticky získáš 2 jednotky zdroje s tvým aktuálně nejnižším příjmem.',
      trigger: 'tah_start',
    },
    ability: {
      name: 'Vizionářský řád',
      description: 'Každý tvůj příjem, který je aktuálně nižší než 3, se trvale zvýší na 3.',
      cooldown: '1x_za_hru',
    },
  },
];

export function getLeadersForFaction(faction: Faction): Leader[] {
  return LEADERS.filter(l => l.faction === faction);
}

export function getLeaderById(id: number): Leader | undefined {
  return LEADERS.find(l => l.id === id);
}

export function createLeaderState(leaderId: number): LeaderState {
  return {
    leaderId,
    abilityUsed: false,
    passiveStacks: 0,
    wallAtTurnStart: 0,
  };
}
