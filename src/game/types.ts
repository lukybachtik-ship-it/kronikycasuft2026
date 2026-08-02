export type Faction = 'romans' | 'teutonic' | 'papal' | 'philosophers';
export type ResourceType = 'materials' | 'faith' | 'army';
export type EffectType = 'attack' | 'defense' | 'income' | 'resources' | 'special';
export type EffectTarget = 'wall' | 'tower' | 'enemy_wall' | 'enemy_tower' | 'all' | 'income' | 'resources' | 'self';

export interface Card {
  id: number;
  name: string;
  faction: Faction | 'neutral' | 'reaction';
  resourceType: ResourceType;
  cost: number;
  effectType: EffectType;
  effectValue: number;
  target: string;
  specialRule: string;
  flavorText: string;
  isReaction?: boolean;
}

export interface PlayerState {
  name: string;
  faction: Faction;
  tower: number;
  wall: number;
  materials: number;
  faith: number;
  army: number;
  materialIncome: number;
  faithIncome: number;
  armyIncome: number;
  hand: Card[];
  deck: Card[];
  discard: Card[];
  reactions: Card[]; // face-down reaction cards
  comboCounter: number; // consecutive faction cards played
  lastFactionPlayed: Faction | null;
  leaderId?: number; // leader mode
  leaderAbilityUsed?: boolean;
  leaderPassiveStacks?: number;
  leaderWallAtTurnStart?: number;
}

export interface GameState {
  roomCode: string;
  player1: PlayerState;
  player2: PlayerState;
  currentTurn: 1 | 2;
  phase: 'production' | 'action' | 'draw';
  lastPlayedCard: Card | null;
  winner: 1 | 2 | null;
  winCondition: 'destruction' | 'construction' | 'dominance' | null;
  turnNumber: number;
  skipTurns?: { player1: number; player2: number };
  halfDamageNextTurn?: { player1: boolean; player2: boolean };
  towerImmuneFaith?: { player1: boolean; player2: boolean };
  cannotAttackTower?: { player1: boolean; player2: boolean };
  playLog?: Array<{
    turn: number;
    playerName: string;
    cardName: string;
    cardId: number;
    /** Stav Zdi/Věže hráče a soupeře před a po zahrání karty (pro analýzu balancu) */
    selfTowerBefore?: number;
    selfWallBefore?: number;
    selfTowerAfter?: number;
    selfWallAfter?: number;
    oppTowerBefore?: number;
    oppWallBefore?: number;
    oppTowerAfter?: number;
    oppWallAfter?: number;
  }>;
  leadersEnabled?: boolean;
  factionsEnabled?: boolean;
  revealedTopCard?: Card | null; // Alexander VI passive
  stateVersion?: number; // monotonic counter — for realtime race protection
}

export interface GameRoom {
  code: string;
  status: 'waiting' | 'faction_select' | 'playing' | 'finished';
  player1Name: string;
  player2Name: string | null;
  player1Faction: Faction | null;
  player2Faction: Faction | null;
}

export const INITIAL_TOWER = 20;
export const INITIAL_WALL = 10;
export const INITIAL_RESOURCES = 10;
export const INITIAL_INCOME = 2;
export const HAND_SIZE = 6;
export const WIN_TOWER = 50;
export const WIN_RESOURCES = 150;

export const FACTION_INFO: Record<Faction, { name: string; icon: string; description: string; strength: string; weakness: string; comboName: string; comboEffect: string }> = {
  romans: {
    name: 'Kohorta',
    icon: '⚔️',
    description: 'Stabilita & Armáda – Nejlepší poměr cena/výkon u levných karet.',
    strength: 'Rychlá stavba Zdi, levné útoky',
    weakness: 'Nemají silná kouzla ani léčení Věže',
    comboName: 'Testudo',
    comboEffect: '6 DMG do soupeřovy Zdi, +6 tvá Zeď',
  },
  teutonic: {
    name: 'Řád svatého Jana',
    icon: '🛡️',
    description: 'Obrana & Víra – Extrémní obrana a léčení Věže.',
    strength: 'Vydrží dlouho, silné léčení',
    weakness: 'Drahé útoky, pomalý start',
    comboName: 'Boží Hradba',
    comboEffect: '+10 Zeď, +2 Věž',
  },
  papal: {
    name: 'Ministerium Borgia',
    icon: '🐍',
    description: 'Ekonomika & Intriky – Kradení zdrojů, ničení příjmů.',
    strength: 'Soupeře "vyhladoví", manipulace',
    weakness: 'Slabá přímá obrana',
    comboName: 'Desátek',
    comboEffect: 'Ukradni soupeři 3 Suroviny a 3 Víry',
  },
  philosophers: {
    name: 'Collegium Hermeticum',
    icon: '🔮',
    description: 'Magie & Risk – Obří efekty, ale s obětmi.',
    strength: 'Nejsilnější karty ve hře',
    weakness: 'Často poškodí i tebe',
    comboName: 'Paradox',
    comboEffect: 'Lízni kartu + okamžitý další tah',
  },
};
