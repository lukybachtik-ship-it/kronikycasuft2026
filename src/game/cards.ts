import { Card, Faction, ResourceType } from './types';

// Helper to map CSV faction to our type
function mapFaction(f: string): Card['faction'] {
  const map: Record<string, Card['faction']> = {
    'Římané': 'romans',
    'Němečtí rytíři': 'teutonic',
    'Papežův dvůr': 'papal',
    'Filosofové': 'philosophers',
    'Neutrální': 'neutral',
    'Itálie': 'philosophers', // Da Vinci card mapped to philosophers
  };
  return map[f] || 'neutral';
}

function mapResourceType(r: string): Card['resourceType'] {
  const map: Record<string, Card['resourceType']> = {
    'Suroviny': 'materials',
    'Víra': 'faith',
    'Armáda': 'army',
    'Reakce': 'faith', // reactions default to faith cost
  };
  return map[r] || 'materials';
}

function mapEffectType(e: string): Card['effectType'] {
  const map: Record<string, Card['effectType']> = {
    'Útok': 'attack',
    'Obrana': 'defense',
    'Příjem': 'income',
    'Zdroje': 'resources',
    'Speciální': 'special',
  };
  return map[e] || 'special';
}

export const ALL_CARDS: Card[] = [
  // === ŘÍMANÉ (ID 401-418) ===
  { id: 401, name: 'Formace Želva', faction: 'romans', resourceType: 'army', cost: 3, effectType: 'defense', effectValue: 9, target: 'Zeď', specialRule: '-', flavorText: 'Šípy Germánů se odrážejí jako déšť.' },
  { id: 402, name: 'Pomsta za Varuse', faction: 'romans', resourceType: 'army', cost: 8, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'Pokud má soupeř více Armády, +5 poškození', flavorText: 'Vrátíme orly domů. Teutoburg se nebude opakovat.' },
  { id: 403, name: 'Římská silnice', faction: 'romans', resourceType: 'materials', cost: 5, effectType: 'income', effectValue: 1, target: 'Suroviny', specialRule: 'Přidá 5 zdi', flavorText: 'Všechny cesty vedou do Říma, ať už je rok jakýkoliv.' },
  { id: 404, name: 'Obléhací Onager', faction: 'romans', resourceType: 'army', cost: 12, effectType: 'attack', effectValue: 12, target: 'Věž', specialRule: 'Ignoruje zeď soupeře', flavorText: 'Kameny létají vysoko a dopadají tvrdě.' },
  { id: 405, name: 'Pax Romana', faction: 'romans', resourceType: 'materials', cost: 20, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'Vyléčí věž o 25', flavorText: 'Mír nastolíme mečem, udržíme ho zákonem.' },
  { id: 406, name: 'Stavba Aquaduktu', faction: 'romans', resourceType: 'materials', cost: 6, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'Vyléčí Zeď o 6', flavorText: 'Voda přináší život říši.' },
  { id: 407, name: 'Pretoriánská garda', faction: 'romans', resourceType: 'army', cost: 9, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'Zároveň přidá +6 k tvé Zdi', flavorText: 'Elita císaře. Útočí i chrání.' },
  { id: 408, name: 'Germánský nájezd', faction: 'romans', resourceType: 'army', cost: 2, effectType: 'attack', effectValue: 4, target: 'Zeď', specialRule: 'Hraj znova', flavorText: 'Barbaři z lesů útočí bez varování.' },
  { id: 409, name: 'Triumf v Římě', faction: 'romans', resourceType: 'materials', cost: 6, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'Každý hráč získá +10 ke Zdi a +5 Surovin', flavorText: 'Chléb a hry pro všechny!' },
  { id: 410, name: 'Obléhání Kartága', faction: 'romans', resourceType: 'army', cost: 14, effectType: 'attack', effectValue: 20, target: 'Zeď', specialRule: 'Znič navíc soupeři 1 Příjem Armády', flavorText: 'Ceterum autem censeo...' },
  { id: 411, name: 'Cvičení legie', faction: 'romans', resourceType: 'army', cost: 4, effectType: 'income', effectValue: 1, target: 'Armáda', specialRule: '-', flavorText: 'Pot šetří krev.' },
  { id: 412, name: 'Hradba z kůlů', faction: 'romans', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 5, target: 'Zeď', specialRule: '-', flavorText: 'Do večera to bude stát.' },
  { id: 413, name: 'Hod oštěpem', faction: 'romans', resourceType: 'army', cost: 3, effectType: 'attack', effectValue: 5, target: 'Zeď', specialRule: 'Pokud trefíš (50%), hraj znova', flavorText: 'Pilum se ohne, aby ho nepřítel nemohl hodit zpět.' },
  { id: 414, name: 'Centurion', faction: 'romans', resourceType: 'army', cost: 7, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'Přidá +2 k tvé Zdi', flavorText: 'V čele útoku, v čele obrany.' },
  { id: 415, name: 'Obchod s kořením', faction: 'romans', resourceType: 'materials', cost: 5, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'Vyžaduje mít Zeď > 10', flavorText: 'Bezpečné cesty znamenají plnou pokladnu.' },
  { id: 416, name: 'Hadriánův val', faction: 'romans', resourceType: 'materials', cost: 14, effectType: 'defense', effectValue: 28, target: 'Zeď', specialRule: 'Zároveň přidá +2 Příjem Surovin', flavorText: 'Hranice civilizace končí zde.' },
  { id: 417, name: 'Oprava sandálů', faction: 'romans', resourceType: 'materials', cost: 1, effectType: 'income', effectValue: 1, target: 'Armáda', specialRule: '-', flavorText: 'Armáda pochoduje po břiše... a po botách.' },
  { id: 418, name: 'Decimace', faction: 'romans', resourceType: 'army', cost: 0, effectType: 'attack', effectValue: 15, target: 'Zeď', specialRule: 'Obětuj 5 vlastních Armády. Pokud nemáš, nelze zahrát.', flavorText: 'Jeden z deseti zemře, aby se ostatní naučili poslušnosti.' },

  // === NĚMEČTÍ RYTÍŘI (ID 101-118) ===
  { id: 101, name: 'Štít Řádu', faction: 'teutonic', resourceType: 'faith', cost: 4, effectType: 'defense', effectValue: 10, target: 'Zeď', specialRule: '-', flavorText: 'Naše víra je pevnější než kámen Kilíkie.' },
  { id: 102, name: 'Úder Archanděla', faction: 'teutonic', resourceType: 'faith', cost: 8, effectType: 'attack', effectValue: 10, target: 'Věž', specialRule: 'Pokud máš věž > 20, hraj znova', flavorText: 'Svatý Michael vede naše meče proti temnotě.' },
  { id: 103, name: 'Tamerlánův děs', faction: 'teutonic', resourceType: 'faith', cost: 15, effectType: 'attack', effectValue: 25, target: 'Zeď', specialRule: 'Poškodí i vlastní zeď za 5', flavorText: 'Viděli jsme Antikrista. A krváceli jsme.' },
  { id: 104, name: 'Modlitba před bitvou', faction: 'teutonic', resourceType: 'faith', cost: 2, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: '-', flavorText: 'Ticho před bouří.' },
  { id: 105, name: 'Křížová výprava', faction: 'teutonic', resourceType: 'army', cost: 10, effectType: 'attack', effectValue: 12, target: 'Vše', specialRule: 'Zraní Zeď i Věž soupeře', flavorText: 'Deus Vult!' },
  { id: 106, name: 'Špitál v Akkonu', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 8, target: 'Věž', specialRule: 'Pokud máš Věž < 10, vyléčí za dvojnásobek (16)', flavorText: 'Milosrdenství je také zbraň.' },
  { id: 107, name: 'Jezdci Apokalypsy', faction: 'teutonic', resourceType: 'faith', cost: 12, effectType: 'attack', effectValue: 18, target: 'Vše', specialRule: 'Rozdělí poškození: 10 do Zdi, 5 do Věže', flavorText: 'A hle, kůň sinavý...' },
  { id: 108, name: 'Relikvie Svatých', faction: 'teutonic', resourceType: 'materials', cost: 8, effectType: 'income', effectValue: 2, target: 'Víra', specialRule: 'Soupeř nemůže příští kolo útočit na Věž', flavorText: 'Kosti mučedníků nás chrání.' },
  { id: 109, name: 'Teutonská disciplína', faction: 'teutonic', resourceType: 'army', cost: 4, effectType: 'defense', effectValue: 14, target: 'Zeď', specialRule: '-', flavorText: 'Jeden řád, jedna mysl, jedna hradba.' },
  { id: 110, name: 'Poslední modlitba', faction: 'teutonic', resourceType: 'faith', cost: 1, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'Obětuj Věž (zbyde 1 život), znič soupeřovu Zeď', flavorText: 'Všechno nebo nic. Vůle boží.' },
  { id: 111, name: 'Zásoby na zimu', faction: 'teutonic', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 6, target: 'Zeď', specialRule: '-', flavorText: 'Hradby jsou k ničemu, když posádka hladoví.' },
  { id: 112, name: 'Řádový kovář', faction: 'teutonic', resourceType: 'materials', cost: 4, effectType: 'defense', effectValue: 10, target: 'Zeď', specialRule: '-', flavorText: 'Ocel a pot. To drží království pohromadě.' },
  { id: 113, name: 'Modlitba pážete', faction: 'teutonic', resourceType: 'faith', cost: 3, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: 'Vyléčí navíc 2 body Věže', flavorText: 'I tichý hlas může být vyslyšen.' },
  { id: 114, name: 'Výpad těžké jízdy', faction: 'teutonic', resourceType: 'army', cost: 6, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: '-', flavorText: 'Země se třese, když vyrazíme z bran.' },
  { id: 115, name: 'Polní špitál', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 5, target: 'Věž', specialRule: 'Pokud máš Věž < 15, přidej další +3', flavorText: 'Bůh dává, Bůh bere. My jen obvazujeme.' },
  { id: 116, name: 'Hněv Velmistra', faction: 'teutonic', resourceType: 'army', cost: 16, effectType: 'attack', effectValue: 30, target: 'Věž', specialRule: 'Ignoruje Zeď, pokud je tvá Víra > 10', flavorText: 'Když selže modlitba, nastoupí ocel.' },
  { id: 117, name: 'Záplata na tunice', faction: 'teutonic', resourceType: 'materials', cost: 1, effectType: 'defense', effectValue: 3, target: 'Zeď', specialRule: 'Můžeš ji zahrát i s 0 Surovinami (zdarma)', flavorText: 'Skromnost je ctnost rytíře.' },
  { id: 118, name: 'Oběť za bratry', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'Znič svou Zeď (na 0). Vyléčíš Věž o hodnotu zničené Zdi (max 15).', flavorText: 'Hradby jsou jen kamení, životy bratrů jsou věčné.' },

  // === PAPEŽŮV DVŮR (ID 201-218) ===
  { id: 201, name: 'Borgiův jed', faction: 'papal', resourceType: 'materials', cost: 6, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'Soupeř ztratí 4 Armády', flavorText: 'Víno chutná dnes poněkud... hořce.' },
  { id: 202, name: 'Švýcarská garda', faction: 'papal', resourceType: 'materials', cost: 5, effectType: 'defense', effectValue: 8, target: 'Věž', specialRule: 'Nelze snížit útokem pod 1 (v tomto kole)', flavorText: 'Věrnost koupená zlatem je nejpevnější.' },
  { id: 203, name: 'Prodej odpustků', faction: 'papal', resourceType: 'faith', cost: 3, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'Ztratíš 2 Víry (jednorázově)', flavorText: 'Spása duše něco stojí, milý synu.' },
  { id: 204, name: 'Sforzova zrada', faction: 'papal', resourceType: 'materials', cost: 9, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'Ukradni soupeři 3 Suroviny', flavorText: 'Válka gangů v ulicích Říma nezná pravidel.' },
  { id: 205, name: 'Papežská bula', faction: 'papal', resourceType: 'faith', cost: 10, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'Vyléčí tvou věž o 10, soupeřovu zraní o 5', flavorText: 'Slovo Božího zástupce je zákon.' },
  { id: 206, name: 'Lucreziin prsten', faction: 'papal', resourceType: 'materials', cost: 7, effectType: 'attack', effectValue: 10, target: 'Věž', specialRule: 'Ignoruje Zeď', flavorText: 'Jeden dotek stačí.' },
  { id: 207, name: 'Vatikánské archivy', faction: 'papal', resourceType: 'faith', cost: 4, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Lízni 3 karty, jednu zahoď', flavorText: 'Vědění je moc, pokud zůstane tajné.' },
  { id: 208, name: 'Kondotiéři Sforzů', faction: 'papal', resourceType: 'materials', cost: 10, effectType: 'attack', effectValue: 14, target: 'Zeď', specialRule: 'Pokud nezničí zeď, vrací se ti 5 Surovin', flavorText: 'Bojují pro peníze, ne pro čest.' },
  { id: 209, name: 'Exkomunikace', faction: 'papal', resourceType: 'faith', cost: 12, effectType: 'attack', effectValue: 0, target: 'Příjem', specialRule: 'Sníží soupeřův příjem všech zdrojů o -1', flavorText: 'Jsi vyvržen z církve svaté.' },
  { id: 210, name: 'Korupce stráží', faction: 'papal', resourceType: 'materials', cost: 5, effectType: 'special', effectValue: 0, target: 'Zeď', specialRule: 'Sníží soupeřovu Zeď o 10 (bez útoku)', flavorText: 'Proč dobývat bránu, když máš klíč?' },
  { id: 211, name: 'Výběrčí daní', faction: 'papal', resourceType: 'materials', cost: 3, effectType: 'income', effectValue: 1, target: 'Suroviny', specialRule: 'Soupeř ztratí 2 Suroviny', flavorText: 'Církev potřebuje příspěvky. Hned.' },
  { id: 212, name: 'Vatikánská hlídka', faction: 'papal', resourceType: 'army', cost: 4, effectType: 'defense', effectValue: 10, target: 'Zeď', specialRule: '-', flavorText: 'V noci se v Římě nespí.' },
  { id: 213, name: 'Úplatek', faction: 'papal', resourceType: 'materials', cost: 5, effectType: 'special', effectValue: 0, target: 'Soupeřova Zeď', specialRule: 'Sníží soupeřovu Zeď o 8 (bez útoku)', flavorText: 'Každý má svou cenu. I strážný na bráně.' },
  { id: 214, name: 'Kázání na náměstí', faction: 'papal', resourceType: 'faith', cost: 2, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: '-', flavorText: 'Slova, která zapálí srdce davu.' },
  { id: 215, name: 'Špeh v uličkách', faction: 'papal', resourceType: 'materials', cost: 1, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Lízni kartu navíc. Hraj znova.', flavorText: 'Informace je cennější než zlato.' },
  { id: 216, name: 'Vatikánský koncil', faction: 'papal', resourceType: 'faith', cost: 14, effectType: 'attack', effectValue: 0, target: 'Příjem', specialRule: 'Ukradne soupeři +2 od každého příjmu (ty získáš, on ztratí)', flavorText: 'O osudu světa se rozhoduje za zavřenými dveřmi.' },
  { id: 217, name: 'Jedovatý jazyk', faction: 'papal', resourceType: 'faith', cost: 2, effectType: 'attack', effectValue: 6, target: 'Zeď', specialRule: 'Sníží soupeřovu Víru o 1', flavorText: 'Pomluva se šíří rychleji než mor.' },
  { id: 218, name: 'Falšování dějin', faction: 'papal', resourceType: 'materials', cost: 8, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Vyměň si karty v ruce se soupeřem', flavorText: 'Pravda je to, co napíšeme my.' },

  // === FILOSOFOVÉ (ID 1, 3, 301-318) ===
  { id: 1, name: 'Rychlá palisáda', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'defense', effectValue: 8, target: 'Zeď', specialRule: '-', flavorText: 'Legionáři nespí, legionáři kopou.' },
  { id: 2, name: 'Boží přízeň', faction: 'teutonic', resourceType: 'faith', cost: 6, effectType: 'defense', effectValue: 5, target: 'Věž', specialRule: 'Hraj znova', flavorText: 'Bůh chrání naše hradby.' },
  { id: 3, name: 'Da Vinciho tank', faction: 'philosophers', resourceType: 'materials', cost: 12, effectType: 'attack', effectValue: 15, target: 'Soupeřova Zeď', specialRule: 'Pokud zničí zeď, zbytek jde do věže', flavorText: 'To není vůz, to je bestie ze dřeva a oceli.' },
  { id: 301, name: 'Alchymistický oheň', faction: 'philosophers', resourceType: 'materials', cost: 7, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'Pokud je zeď zničena, zbytek do věže', flavorText: 'Řecký oheň byl jen začátek.' },
  { id: 302, name: 'Vyvolání Ifrýta', faction: 'philosophers', resourceType: 'faith', cost: 10, effectType: 'attack', effectValue: 12, target: 'Věž', specialRule: 'Zraní tebe za 5 (do Zdi)', flavorText: 'Zkrotit oheň pouště vyžaduje oběť.' },
  { id: 303, name: 'Danteho Peklo', faction: 'philosophers', resourceType: 'faith', cost: 15, effectType: 'attack', effectValue: 18, target: 'Vše', specialRule: 'Pokud je zeď zničena, zbytek do věže', flavorText: 'Devátý kruh se otevírá. Zrada se trestá ledem.' },
  { id: 304, name: 'Kámen mudrců', faction: 'philosophers', resourceType: 'materials', cost: 5, effectType: 'resources', effectValue: 5, target: 'Vše', specialRule: 'Přidá +5 ke všem tvým zdrojům', flavorText: 'Transmutace dokončena.' },
  { id: 305, name: 'Časová smyčka', faction: 'philosophers', resourceType: 'materials', cost: 4, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Hraj znova. Lízni kartu navíc.', flavorText: 'Už jsme tu jednou byli...' },
  { id: 306, name: 'Časový paradox', faction: 'philosophers', resourceType: 'faith', cost: 12, effectType: 'special', effectValue: 0, target: 'Zeď', specialRule: 'Vyměň si hodnotu Zdi se soupeřem', flavorText: 'Co bylo tvoje, je nyní moje. Historie se přepsala.' },
  { id: 307, name: 'Nekronomikon', faction: 'philosophers', resourceType: 'faith', cost: 8, effectType: 'attack', effectValue: 14, target: 'Zeď', specialRule: 'Zraní tvou vlastní Věž za 4', flavorText: 'Šílenství je cena za moc.' },
  { id: 308, name: 'Hermetická pečeť', faction: 'philosophers', resourceType: 'materials', cost: 3, effectType: 'defense', effectValue: 5, target: 'Věž', specialRule: 'Tvoje Věž je imunní vůči útokům z Víry na 1 kolo', flavorText: 'Jako nahoře, tak i dole.' },
  { id: 309, name: 'Archimédovo zrcadlo', faction: 'philosophers', resourceType: 'materials', cost: 6, effectType: 'attack', effectValue: 7, target: 'Vše', specialRule: 'Pokud má soupeř Zeď > 20, útok se zdvojnásobí', flavorText: 'Slunce je největší zbraň.' },
  { id: 310, name: 'Transmutace olova', faction: 'philosophers', resourceType: 'faith', cost: 4, effectType: 'resources', effectValue: 6, target: 'Suroviny', specialRule: 'Změň 4 Víry na 10 Surovin', flavorText: 'Zlato z ničeho? Téměř.' },
  { id: 311, name: 'Hvězdář', faction: 'philosophers', resourceType: 'faith', cost: 3, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: 'Lízni kartu navíc', flavorText: 'Hvězdy nelžou. Jen je neumíme číst.' },
  { id: 312, name: 'Alchymistická dílna', faction: 'philosophers', resourceType: 'materials', cost: 5, effectType: 'resources', effectValue: 6, target: 'Víra', specialRule: 'Přemění Suroviny na Víru', flavorText: 'Z olova zlato, ze hmoty ducha.' },
  { id: 313, name: 'Pokusný výbuch', faction: 'philosophers', resourceType: 'materials', cost: 3, effectType: 'attack', effectValue: 6, target: 'Zeď', specialRule: 'Zraní tvou zeď za 2', flavorText: 'Věda vyžaduje oběti. A nové obočí.' },
  { id: 314, name: 'Bylinkářka', faction: 'philosophers', resourceType: 'faith', cost: 3, effectType: 'defense', effectValue: 4, target: 'Věž', specialRule: 'Odstraní případné negativní efekty', flavorText: 'Příroda má lék na všechno.' },
  { id: 315, name: 'Studium svitků', faction: 'philosophers', resourceType: 'faith', cost: 2, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Lízni 2 karty, jednu zahoď', flavorText: 'Staré znalosti v nových rukou.' },
  { id: 316, name: 'Antihmota', faction: 'philosophers', resourceType: 'faith', cost: 22, effectType: 'attack', effectValue: 35, target: 'Vše', specialRule: 'Zničí vše. Zeď obou hráčů na 0. Věž obou hráčů -20.', flavorText: 'Některé dveře by měly zůstat zavřené.' },
  { id: 317, name: 'Jiskra inspirace', faction: 'philosophers', resourceType: 'faith', cost: 1, effectType: 'resources', effectValue: 2, target: 'Víra', specialRule: 'Lízni kartu navíc', flavorText: 'Aha!' },
  { id: 318, name: 'Schrödingerova armáda', faction: 'philosophers', resourceType: 'faith', cost: 6, effectType: 'special', effectValue: 0, target: 'Armáda', specialRule: 'Hoď si mincí. Orel: +15 Armády. Panna: Ztratíš veškerou Armádu.', flavorText: 'Jsou tam a zároveň nejsou, dokud se nepodíváme.' },

  // === NEUTRÁLNÍ (ID 501-528) ===
  { id: 501, name: 'Tamerlán - Bič Boží', faction: 'neutral', resourceType: 'army', cost: 25, effectType: 'attack', effectValue: 40, target: 'Vše', specialRule: 'Zničí Zeď. Zbytek jde do Věže. Zruší tvůj příjem na 0.', flavorText: 'Kráčím po lebkách králů. Já jsem trest, který seslal Bůh.' },
  { id: 502, name: 'Morová rána', faction: 'neutral', resourceType: 'faith', cost: 10, effectType: 'attack', effectValue: 5, target: 'Vše', specialRule: 'Zraní Věž obou hráčů o 8. Sníží příjem obou o 1.', flavorText: 'Černá smrt si nevybírá.' },
  { id: 503, name: 'Smlouva s Ďáblem', faction: 'neutral', resourceType: 'faith', cost: 0, effectType: 'resources', effectValue: 10, target: 'Vše', specialRule: 'Získáš 10 od každého zdroje. Příští 2 kola nemůžeš hrát karty.', flavorText: 'Podepiš krví. Zaplať duší.' },
  { id: 504, name: 'Zatmění slunce', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Všichni hráči zahodí karty a líznou nové', flavorText: 'Bohové se hněvají.' },
  { id: 505, name: 'Svatý Grál', faction: 'neutral', resourceType: 'faith', cost: 20, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'Vyléčí Věž o 15 a Zeď o 10. Pokud jsi měl ≤ 3 životy na Věži, vyhráváš hru.', flavorText: 'Zázrak, který hledali všichni.' },
  { id: 506, name: 'Mongolský nájezdník', faction: 'neutral', resourceType: 'army', cost: 5, effectType: 'attack', effectValue: 4, target: 'Věž', specialRule: 'Ignoruje Zeď', flavorText: 'Rychlí jako vítr, krutí jako zima.' },
  { id: 507, name: 'Germánský Berserk', faction: 'neutral', resourceType: 'army', cost: 6, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'Zraní tvou vlastní Zeď za 4', flavorText: 'Necítí bolest, jen hněv.' },
  { id: 508, name: 'Žoldnéři', faction: 'neutral', resourceType: 'materials', cost: 4, effectType: 'attack', effectValue: 6, target: 'Zeď', specialRule: 'Zaplať 2 Suroviny navíc pro +4 poškození', flavorText: 'Bojujeme za toho, kdo platí víc.' },
  { id: 509, name: 'Úrodný rok', faction: 'neutral', resourceType: 'faith', cost: 2, effectType: 'resources', effectValue: 2, target: 'Vše', specialRule: 'Přidá +2 ke všem tvým zdrojům', flavorText: 'Bohové nám žehnají.' },
  { id: 510, name: 'Trh s otroky', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'income', effectValue: 1, target: 'Suroviny', specialRule: 'Ztratíš 2 Víry', flavorText: 'Kruté, ale efektivní.' },
  { id: 511, name: 'Kamenný lom', faction: 'neutral', resourceType: 'materials', cost: 1, effectType: 'defense', effectValue: 3, target: 'Zeď', specialRule: '+1 Příjem Suroviny', flavorText: 'Základ každé říše.' },
  { id: 512, name: 'Zloději', faction: 'neutral', resourceType: 'materials', cost: 2, effectType: 'attack', effectValue: 0, target: 'Zdroje', specialRule: 'Soupeř ztratí 3 Suroviny, ty získáš 1', flavorText: 'Co není přibité, je naše.' },
  { id: 513, name: 'Písečná bouře', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: 'Zeď', specialRule: 'Oba hráči si sníží Zeď o 5', flavorText: 'Příroda nezná strany.' },
  { id: 514, name: 'Kočovníci', faction: 'neutral', resourceType: 'army', cost: 3, effectType: 'attack', effectValue: 3, target: 'Zeď', specialRule: 'Získáš +1 Příjem Armády', flavorText: 'Přijeli, vyrabovali, odjeli.' },
  { id: 515, name: 'Stará mapa', faction: 'neutral', resourceType: 'materials', cost: 1, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Lízni kartu. Pokud je to Zeď, hraj znova.', flavorText: 'Tady by měl být poklad...' },
  { id: 516, name: 'Potulný bard', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'Zvýší tvůj příjem Surovin i Víry o 1', flavorText: 'Písně o hrdinech zvedají morálku.' },
  { id: 517, name: 'Hradní studna', faction: 'neutral', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 4, target: 'Zeď', specialRule: 'Přidá +1 Surovinu k příjmu', flavorText: 'Voda je život. V obležení dvojnásob.' },
  { id: 518, name: 'Krysař', faction: 'neutral', resourceType: 'faith', cost: 4, effectType: 'attack', effectValue: 0, target: 'Zdroje', specialRule: 'Soupeř ztratí 1 od každého příjmu', flavorText: 'Kde jsou krysy, tam je mor.' },
  { id: 519, name: 'Hustá mlha', faction: 'neutral', resourceType: 'faith', cost: 3, effectType: 'defense', effectValue: 0, target: '-', specialRule: 'Všechny útoky v příštím kole mají poloviční účinnost', flavorText: 'Nevidíš ani na špičku meče.' },
  { id: 520, name: 'Desentér', faction: 'neutral', resourceType: 'army', cost: 0, effectType: 'resources', effectValue: 4, target: 'Armáda', specialRule: 'Zahoď kartu z ruky. Získáš 4 Armády.', flavorText: 'Někdy je lepší utéct a bojovat jindy.' },
  { id: 521, name: 'Karavana', faction: 'neutral', resourceType: 'materials', cost: 5, effectType: 'income', effectValue: 3, target: 'Suroviny', specialRule: 'Pokud máš Zeď > 15, získáš navíc 5 Surovin ihned', flavorText: 'Bohatství z dálného východu.' },
  { id: 522, name: 'Zkažené maso', faction: 'neutral', resourceType: 'faith', cost: 3, effectType: 'attack', effectValue: 2, target: 'Věž', specialRule: 'Sníží soupeřův příjem Armády o 1', flavorText: 'Posádka je nemocná.' },
  { id: 523, name: 'Rychlá oprava', faction: 'neutral', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 6, target: 'Zeď', specialRule: 'Stojí o 1 méně, pokud máš Zeď = 0', flavorText: 'Dřevo a hřebíky. Rychle!' },
  { id: 524, name: 'Žoldnéřská zrada', faction: 'neutral', resourceType: 'materials', cost: 8, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'Pokud soupeř nemá žádnou Armádu, útok jde do Věže', flavorText: 'Zaplatili nám víc.' },
  { id: 525, name: 'Zvěd', faction: 'neutral', resourceType: 'army', cost: 2, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Podívej se soupeři na karty v ruce. Jednu mu zahoď.', flavorText: 'Vím, co chystají.' },
  { id: 526, name: 'Kraken', faction: 'neutral', resourceType: 'materials', cost: 20, effectType: 'attack', effectValue: 30, target: 'Zeď', specialRule: 'Pokud je Zeď zničena, soupeř vynechává příští tah', flavorText: 'Vypustili bestii!' },
  { id: 527, name: 'Toulavý pes', faction: 'neutral', resourceType: 'materials', cost: 1, effectType: 'defense', effectValue: 2, target: 'Zeď', specialRule: 'Lízni kartu navíc', flavorText: 'Věrný přítel za kůrku chleba.' },
  { id: 528, name: 'Časová anomálie', faction: 'neutral', resourceType: 'faith', cost: 10, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'Vrátí hru: Oba hráči si resetují Věž na 20 a Zeď na 10.', flavorText: 'Stalo se to? Nestalo se to? Začínáme znovu.' },

  // === REAKCE (ID 601-610) ===
  { id: 601, name: 'Zvedací most', faction: 'neutral', resourceType: 'faith', cost: 4, effectType: 'defense', effectValue: 0, target: 'Zeď', specialRule: 'SPUSTÍ SE: Když soupeř útočí na Věž. Útok jde místo toho do Zdi.', flavorText: 'Na poslední chvíli!', isReaction: true },
  { id: 602, name: 'Vlčí jáma', faction: 'neutral', resourceType: 'faith', cost: 3, effectType: 'attack', effectValue: 6, target: 'Soupeř', specialRule: 'SPUSTÍ SE: Když soupeř zaútočí Armádou. Zruší útok a zraní soupeře za 3.', flavorText: 'Křup. A ticho.', isReaction: true },
  { id: 603, name: 'Nastavené zrcadlo', faction: 'philosophers', resourceType: 'faith', cost: 6, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'SPUSTÍ SE: Když soupeř použije magii (Víru). Odráží efekt zpět na něj.', flavorText: 'Tvá kletba, tvůj osud.', isReaction: true },
  { id: 604, name: 'Mučednictví', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 15, target: 'Věž', specialRule: 'SPUSTÍ SE: Když klesne tvá Věž pod 10. Vyléčí ji o 15.', flavorText: 'Naše krev posvětí tuto zemi.', isReaction: true },
  { id: 605, name: 'Protiútok Legie', faction: 'romans', resourceType: 'army', cost: 4, effectType: 'attack', effectValue: 8, target: 'Zeď', specialRule: 'SPUSTÍ SE: Když soupeř zničí tvou Zeď. Okamžitě mu uděl 8 poškození.', flavorText: 'Nečekali, že v ruinách ještě někdo je.', isReaction: true },
  { id: 606, name: 'Úplatek generálovi', faction: 'papal', resourceType: 'materials', cost: 8, effectType: 'resources', effectValue: 0, target: 'Armáda', specialRule: 'SPUSTÍ SE: Když soupeř zahraje útok > 10. Zruší útok a ty získáš jeho Armádu.', flavorText: 'Všechno je na prodej. I vítězství.', isReaction: true },
  { id: 607, name: 'Skrytá dýka', faction: 'papal', resourceType: 'materials', cost: 2, effectType: 'attack', effectValue: 5, target: 'Věž', specialRule: 'SPUSTÍ SE: Když soupeř zahraje kartu "Příjem". Zraní ho.', flavorText: 'Bojí se o zlato, ne o záda.', isReaction: true },
  { id: 608, name: 'Falešný ústup', faction: 'romans', resourceType: 'army', cost: 3, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'SPUSTÍ SE: Když soupeř zahraje útok. Získáš +5 Armády a +5 Surovin.', flavorText: 'Vlákali jsme je do pasti.', isReaction: true },
  { id: 609, name: 'Boží hněv', faction: 'teutonic', resourceType: 'faith', cost: 7, effectType: 'attack', effectValue: 7, target: 'Vše', specialRule: 'SPUSTÍ SE: Když soupeř zahraje kartu se speciálním efektem. Zraní vše o 7.', flavorText: 'Rouhání nebude trpěno.', isReaction: true },
  { id: 610, name: 'Časová kapsa', faction: 'philosophers', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: '-', specialRule: 'SPUSTÍ SE: Když bys měl prohrát (Věž <= 0). Věž zůstane na 1 a ty máš tah navíc.', flavorText: 'Ještě není konec. Nikdy není konec.', isReaction: true },
];

export function getCardsForFaction(faction: Faction): Card[] {
  const factionCards = ALL_CARDS.filter(c => c.faction === faction && !c.isReaction);
  const neutralCards = ALL_CARDS.filter(c => c.faction === 'neutral' && !c.isReaction);
  // Add faction-specific reactions + neutral reactions
  const factionReactions = ALL_CARDS.filter(c => c.isReaction && (c.faction === faction || c.faction === 'neutral'));
  return [...factionCards, ...neutralCards, ...factionReactions];
}

export function shuffleDeck(cards: Card[]): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getFactionColor(faction: Card['faction']): string {
  const colors: Record<string, string> = {
    romans: 'faction-romans',
    teutonic: 'faction-teutonic',
    papal: 'faction-papal',
    philosophers: 'faction-philosophers',
    neutral: 'faction-neutral',
    reaction: 'faction-reaction',
  };
  return colors[faction] || 'faction-neutral';
}

export function getResourceIcon(type: ResourceType): string {
  return type === 'materials' ? '🧱' : type === 'faith' ? '✨' : '⚔️';
}

export function getResourceLabel(type: ResourceType): string {
  return type === 'materials' ? 'Suroviny' : type === 'faith' ? 'Víra' : 'Armáda';
}
