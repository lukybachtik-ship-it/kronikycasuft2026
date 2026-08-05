import { Card, Faction, ResourceType } from './types';

export const ALL_CARDS: Card[] = [
  // === ŘÍMANÉ (ID 401-423) ===
  { id: 401, name: 'Formace Želva', faction: 'romans', resourceType: 'army', cost: 3, effectType: 'defense', effectValue: 9, target: 'Zeď', specialRule: 'POSÍLENÍ 9', flavorText: 'Šípy Germánů se odrážejí jako déšť.' },
  { id: 402, name: 'Pomsta za Vara', faction: 'romans', resourceType: 'army', cost: 8, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'ÚTOK 10. PODMÍNKA: Soupeř má více Armády → ÚTOK +5', flavorText: 'Vrátíme orly domů. Teutoburg se nebude opakovat.' },
  { id: 403, name: 'Římská silnice', faction: 'romans', resourceType: 'materials', cost: 5, effectType: 'income', effectValue: 1, target: 'Suroviny', specialRule: 'PŘÍJEM +1 Suroviny. POSÍLENÍ 5', flavorText: 'Všechny cesty vedou do Říma, ať už je rok jakýkoliv.' },
  { id: 404, name: 'Obléhací Onager', faction: 'romans', resourceType: 'army', cost: 12, effectType: 'attack', effectValue: 12, target: 'Věž', specialRule: 'PRŮRAZ 12', flavorText: 'Kameny létají vysoko a dopadají tvrdě.' },
  { id: 405, name: 'Pax Romana', faction: 'romans', resourceType: 'materials', cost: 20, effectType: 'defense', effectValue: 25, target: 'Věž', specialRule: 'LÉČENÍ 25 Věž', flavorText: 'Mír nastolíme mečem, udržíme ho zákonem.' },
  { id: 406, name: 'Stavba Aquaduktu', faction: 'romans', resourceType: 'materials', cost: 6, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'PŘÍJEM +2 Suroviny. POSÍLENÍ 6', flavorText: 'Voda přináší život říši.' },
  { id: 407, name: 'Pretoriánská garda', faction: 'romans', resourceType: 'army', cost: 9, effectType: 'attack', effectValue: 6, target: 'Zeď', specialRule: 'ÚTOK 6. POSÍLENÍ 6', flavorText: 'Elita císaře. Útočí i chrání.' },
  { id: 408, name: 'Germánský nájezd', faction: 'romans', resourceType: 'army', cost: 2, effectType: 'attack', effectValue: 4, target: 'Zeď', specialRule: 'ÚTOK 4. HRAJ ZNOVA', flavorText: 'Barbaři z lesů útočí bez varování.' },
  { id: 409, name: 'Triumf v Římě', faction: 'romans', resourceType: 'materials', cost: 6, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'Každý hráč získá POSÍLENÍ 10 a ZISK 5 Surovin', flavorText: 'Chléb a hry pro všechny!' },
  { id: 410, name: 'Obléhání Kartága', faction: 'romans', resourceType: 'army', cost: 14, effectType: 'attack', effectValue: 20, target: 'Zeď', specialRule: 'ÚTOK 20. ZTRÁTA 6 Armáda (soupeř)', flavorText: 'Ceterum autem censeo...' },
  { id: 411, name: 'Cvičení legie', faction: 'romans', resourceType: 'army', cost: 4, effectType: 'income', effectValue: 1, target: 'Armáda', specialRule: 'PŘÍJEM +1 Armáda', flavorText: 'Pot šetří krev.' },
  { id: 412, name: 'Hradba z kůlů', faction: 'romans', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 5, target: 'Zeď', specialRule: 'POSÍLENÍ 5', flavorText: 'Do večera to bude stát.' },
  { id: 413, name: 'Hod oštěpem', faction: 'romans', resourceType: 'army', cost: 3, effectType: 'attack', effectValue: 5, target: 'Zeď', specialRule: 'ÚTOK 5. PODMÍNKA: 50% šance → HRAJ ZNOVA', flavorText: 'Pilum se ohne, aby ho nepřítel nemohl hodit zpět.' },
  { id: 414, name: 'Centurion', faction: 'romans', resourceType: 'army', cost: 7, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'ÚTOK 10. POSÍLENÍ 2', flavorText: 'V čele útoku, v čele obrany.' },
  { id: 415, name: 'Obchod s kořením', faction: 'romans', resourceType: 'materials', cost: 7, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'PŘÍJEM +2 Suroviny. PODMÍNKA: Zeď > 10 (nutná k zahrání)', flavorText: 'Bezpečné cesty znamenají plnou pokladnu.' },
  { id: 416, name: 'Hadriánův val', faction: 'romans', resourceType: 'materials', cost: 14, effectType: 'defense', effectValue: 28, target: 'Zeď', specialRule: 'POSÍLENÍ 28. PŘÍJEM +2 Suroviny', flavorText: 'Hranice civilizace končí zde.' },
  { id: 417, name: 'Oprava sandálů', faction: 'romans', resourceType: 'materials', cost: 4, effectType: 'income', effectValue: 1, target: 'Armáda', specialRule: 'PŘÍJEM +1 Armáda', flavorText: 'Armáda pochoduje po břiše... a po botách.' },
  { id: 418, name: 'Decimace', faction: 'romans', resourceType: 'army', cost: 0, effectType: 'attack', effectValue: 15, target: 'Zeď', specialRule: 'ÚTOK 15. OBĚŤ: 5 Armády (nelze zahrát bez nich)', flavorText: 'Jeden z deseti zemře, aby se ostatní naučili poslušnosti.' },
  { id: 419, name: 'Stavba Limes', faction: 'romans', resourceType: 'materials', cost: 8, effectType: 'defense', effectValue: 12, target: 'Zeď', specialRule: 'POSÍLENÍ 12. PŘÍJEM +1 Suroviny', flavorText: 'Hranice se buduje krok za krokem. Pak vydechneš.' },
  { id: 420, name: 'Aquila Legionis', faction: 'romans', resourceType: 'army', cost: 10, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'ÚTOK 10. PODMÍNKA: Zeď > 15 → PRŮRAZ 5 navíc', flavorText: 'Orel vzlétá jen z pevné základny.' },
  { id: 421, name: 'Vojenský tábor', faction: 'romans', resourceType: 'army', cost: 7, effectType: 'income', effectValue: 1, target: 'Armáda', specialRule: 'PŘÍJEM +1 Armáda. POSÍLENÍ 5', flavorText: 'Castra pevná. Armáda silná.' },
  { id: 422, name: 'Katapulta', faction: 'romans', resourceType: 'army', cost: 9, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'PRŮRAZ 6. PODMÍNKA: Armáda > 10 → ÚTOK 8 navíc (Zeď)', flavorText: 'Když zeď nestačí, létají kameny.' },
  { id: 423, name: 'Diktátor Říma', faction: 'romans', resourceType: 'materials', cost: 13, effectType: 'resources', effectValue: 12, target: 'Suroviny', specialRule: 'ZISK 12 Surovin. PŘÍJEM +1 Armáda', flavorText: 'Nouze si žádá jednoho vůdce. Republika počká.' },

  // === NĚMEČTÍ RYTÍŘI (ID 101-123) ===
  { id: 101, name: 'Štít Řádu', faction: 'teutonic', resourceType: 'faith', cost: 4, effectType: 'defense', effectValue: 10, target: 'Zeď', specialRule: 'POSÍLENÍ 10', flavorText: 'Naše víra je pevnější než kámen Kilíkie.' },
  { id: 102, name: 'Úder Archanděla', faction: 'teutonic', resourceType: 'faith', cost: 8, effectType: 'attack', effectValue: 10, target: 'Věž', specialRule: 'PRŮRAZ 10. PODMÍNKA: Věž > 20 → HRAJ ZNOVA', flavorText: 'Svatý Michael vede naše meče proti temnotě.' },
  { id: 103, name: 'Tamerlánův děs', faction: 'teutonic', resourceType: 'faith', cost: 15, effectType: 'attack', effectValue: 25, target: 'Zeď', specialRule: 'ÚTOK 25. SEBEPOŠKOZENÍ 5 Zeď', flavorText: 'Viděli jsme Antikrista. A krváceli jsme.' },
  { id: 104, name: 'Modlitba před bitvou', faction: 'teutonic', resourceType: 'faith', cost: 2, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: 'PŘÍJEM +1 Víra', flavorText: 'Ticho před bouří.' },
  { id: 105, name: 'Křížová výprava', faction: 'teutonic', resourceType: 'army', cost: 10, effectType: 'attack', effectValue: 8, target: 'Zeď', specialRule: 'ÚTOK 8 Zeď. PRŮRAZ 4 Věž', flavorText: 'Deus Vult!' },
  { id: 106, name: 'Špitál v Akkonu', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 8, target: 'Věž', specialRule: 'LÉČENÍ 8 Věž. PODMÍNKA: Věž < 10 → LÉČENÍ 16 (místo 8)', flavorText: 'Milosrdenství je také zbraň.' },
  { id: 107, name: 'Jezdci Apokalypsy', faction: 'teutonic', resourceType: 'faith', cost: 12, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'ÚTOK 10 Zeď. PRŮRAZ 5 Věž', flavorText: 'A hle, kůň sinavý...' },
  { id: 108, name: 'Relikvie Svatých', faction: 'teutonic', resourceType: 'materials', cost: 8, effectType: 'income', effectValue: 2, target: 'Víra', specialRule: 'PŘÍJEM +2 Víra. Soupeř nemůže příští kolo útočit na Věž', flavorText: 'Kosti mučedníků nás chrání.' },
  { id: 109, name: 'Teutonská disciplína', faction: 'teutonic', resourceType: 'army', cost: 4, effectType: 'defense', effectValue: 14, target: 'Zeď', specialRule: 'POSÍLENÍ 14', flavorText: 'Jeden řád, jedna mysl, jedna hradba.' },
  { id: 110, name: 'Poslední modlitba', faction: 'teutonic', resourceType: 'faith', cost: 1, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'OBĚŤ: Věž (zbyde 1 život) → Soupeřova Zeď = 0', flavorText: 'Všechno nebo nic. Vůle boží.' },
  { id: 111, name: 'Zásoby na zimu', faction: 'teutonic', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 6, target: 'Zeď', specialRule: 'POSÍLENÍ 6', flavorText: 'Hradby jsou k ničemu, když posádka hladoví.' },
  { id: 112, name: 'Řádový kovář', faction: 'teutonic', resourceType: 'materials', cost: 4, effectType: 'defense', effectValue: 10, target: 'Zeď', specialRule: 'POSÍLENÍ 10', flavorText: 'Ocel a pot. To drží království pohromadě.' },
  { id: 113, name: 'Modlitba pážete', faction: 'teutonic', resourceType: 'faith', cost: 3, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: 'PŘÍJEM +1 Víra. LÉČENÍ 2 Věž', flavorText: 'I tichý hlas může být vyslyšen.' },
  { id: 114, name: 'Výpad těžké jízdy', faction: 'teutonic', resourceType: 'army', cost: 6, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12', flavorText: 'Země se třese, když vyrazíme z bran.' },
  { id: 115, name: 'Polní špitál', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 5, target: 'Věž', specialRule: 'LÉČENÍ 5 Věž. PODMÍNKA: Věž < 15 → LÉČENÍ +3', flavorText: 'Bůh dává, Bůh bere. My jen obvazujeme.' },
  { id: 116, name: 'Hněv Velmistra', faction: 'teutonic', resourceType: 'army', cost: 16, effectType: 'attack', effectValue: 30, target: 'Věž', specialRule: 'PRŮRAZ 30. PODMÍNKA: Víra > 10 (nutná k zahrání)', flavorText: 'Když selže modlitba, nastoupí ocel.' },
  { id: 117, name: 'Záplata na tunice', faction: 'teutonic', resourceType: 'materials', cost: 0, effectType: 'defense', effectValue: 3, target: 'Zeď', specialRule: 'POSÍLENÍ 3. (Lze zahrát i za 0 Surovin)', flavorText: 'Skromnost je ctnost rytíře.' },
  { id: 118, name: 'Oběť za bratry', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'OBĚŤ: Zeď → LÉČENÍ Věž (= hodnota Zdi, max 15)', flavorText: 'Hradby jsou jen kamení, životy bratrů jsou věčné.' },
  { id: 119, name: 'Řádová knihovna', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'income', effectValue: 2, target: 'Víra', specialRule: 'PŘÍJEM +2 Víra', flavorText: 'Vědění je zbraň, která nerezaví.' },
  { id: 120, name: 'Dobrovolník', faction: 'teutonic', resourceType: 'army', cost: 3, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'OBĚŤ: 5 Armády → LÉČENÍ 10 Věž', flavorText: 'Smrt jednoho posvěcuje přežití všech.' },
  { id: 121, name: 'Kastelán', faction: 'teutonic', resourceType: 'materials', cost: 7, effectType: 'defense', effectValue: 14, target: 'Zeď', specialRule: 'POSÍLENÍ 14. PODMÍNKA: Věž < 15 → POSÍLENÍ +6', flavorText: 'Bráníme to poslední, co nám zbylo.' },
  { id: 122, name: 'Posvátná přísaha', faction: 'teutonic', resourceType: 'faith', cost: 6, effectType: 'income', effectValue: 1, target: 'Vše', specialRule: 'PŘÍJEM +1 Armáda. PŘÍJEM +1 Víra', flavorText: 'Bůh a meč. Jeden zákon, jedna přísaha.' },
  { id: 123, name: 'Inkvizitor', faction: 'teutonic', resourceType: 'faith', cost: 10, effectType: 'attack', effectValue: 14, target: 'Zeď', specialRule: 'ÚTOK 14. PODMÍNKA: Soupeřova Víra > 0 → ZTRÁTA 4 Víra (soupeř)', flavorText: 'Hereze se netrestá smrtí. Jen ponížením.' },

  // === PAPEŽŮV DVŮR (ID 201-223) ===
  { id: 201, name: 'Borgiův jed', faction: 'papal', resourceType: 'materials', cost: 6, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'PRŮRAZ 6. ZTRÁTA 4 Armáda (soupeř)', flavorText: 'Víno chutná dnes poněkud... hořce.' },
  { id: 202, name: 'Švýcarská garda', faction: 'papal', resourceType: 'materials', cost: 5, effectType: 'defense', effectValue: 8, target: 'Věž', specialRule: 'LÉČENÍ 8 Věž. V tomto kole nelze Věž snížit pod 1', flavorText: 'Věrnost koupená zlatem je nejpevnější.' },
  { id: 203, name: 'Prodej odpustků', faction: 'papal', resourceType: 'faith', cost: 3, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'PŘÍJEM +2 Suroviny. ZTRÁTA 2 Víra (vlastní)', flavorText: 'Spása duše něco stojí, milý synu.' },
  { id: 204, name: 'Boje v Římě', faction: 'papal', resourceType: 'materials', cost: 9, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12. KRÁDEŽ 3 Suroviny', flavorText: 'Válka gangů v ulicích Říma nezná pravidel.' },
  { id: 205, name: 'Papežská bula', faction: 'papal', resourceType: 'faith', cost: 10, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'LÉČENÍ 10 Věž. PRŮRAZ 5 (soupeřova Věž)', flavorText: 'Slovo Božího zástupce je zákon.' },
  { id: 206, name: 'Lucreziin prsten', faction: 'papal', resourceType: 'materials', cost: 7, effectType: 'attack', effectValue: 10, target: 'Věž', specialRule: 'PRŮRAZ 10', flavorText: 'Jeden dotek stačí.' },
  { id: 207, name: 'Vatikánské archivy', faction: 'papal', resourceType: 'faith', cost: 4, effectType: 'special', effectValue: 0, target: '-', specialRule: 'LÍZNI 3. ZAHOĎ 1', flavorText: 'Vědění je moc, pokud zůstane tajné.' },
  { id: 208, name: 'Kondotiéry', faction: 'papal', resourceType: 'materials', cost: 10, effectType: 'attack', effectValue: 14, target: 'Zeď', specialRule: 'ÚTOK 14. PODMÍNKA: Zeď nezničena → ZISK 5 Surovin zpět', flavorText: 'Bojují pro peníze, ne pro čest.' },
  { id: 209, name: 'Exkomunikace', faction: 'papal', resourceType: 'faith', cost: 12, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'KRÁDEŽ 4 Suroviny. KRÁDEŽ 4 Víra', flavorText: 'Jsi vyvržen z církve svaté.' },
  { id: 210, name: 'Korupce stráží', faction: 'papal', resourceType: 'materials', cost: 5, effectType: 'special', effectValue: 0, target: 'Zeď', specialRule: 'ZTRÁTA 10 Zeď (soupeř, bez útoku)', flavorText: 'Proč dobývat bránu, když máš klíč?' },
  { id: 211, name: 'Výběrčí daní', faction: 'papal', resourceType: 'materials', cost: 3, effectType: 'income', effectValue: 1, target: 'Suroviny', specialRule: 'PŘÍJEM +1 Suroviny. ZTRÁTA 2 Suroviny (soupeř)', flavorText: 'Církev potřebuje příspěvky. Hned.' },
  { id: 212, name: 'Vatikánská hlídka', faction: 'papal', resourceType: 'army', cost: 4, effectType: 'defense', effectValue: 10, target: 'Zeď', specialRule: 'POSÍLENÍ 10', flavorText: 'V noci se v Římě nespí.' },
  { id: 213, name: 'Úplatek', faction: 'papal', resourceType: 'materials', cost: 5, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'KRÁDEŽ 6 Surovin. PODMÍNKA: Soupeř má < 3 Suroviny → LÍZNI 1', flavorText: 'Každý má svou cenu. I strážný na bráně.' },
  { id: 214, name: 'Kázání na náměstí', faction: 'papal', resourceType: 'faith', cost: 2, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: 'PŘÍJEM +1 Víra', flavorText: 'Slova, která zapálí srdce davu.' },
  { id: 215, name: 'Špeh v uličkách', faction: 'papal', resourceType: 'materials', cost: 1, effectType: 'special', effectValue: 0, target: '-', specialRule: 'LÍZNI 1. HRAJ ZNOVA', flavorText: 'Informace je cennější než zlato.' },
  { id: 216, name: 'Vatikánský koncil', faction: 'papal', resourceType: 'faith', cost: 14, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'KRÁDEŽ 6 Surovin. KRÁDEŽ 6 Víra. KRÁDEŽ 6 Armáda', flavorText: 'O osudu světa se rozhoduje za zavřenými dveřmi.' },
  { id: 217, name: 'Jedovatý jazyk', faction: 'papal', resourceType: 'faith', cost: 2, effectType: 'attack', effectValue: 6, target: 'Zeď', specialRule: 'ÚTOK 6. ZTRÁTA 1 Víra (soupeř)', flavorText: 'Pomluva se šíří rychleji než mor.' },
  { id: 218, name: 'Falšování dějin', faction: 'papal', resourceType: 'materials', cost: 8, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Vyměň si karty v ruce se soupeřem', flavorText: 'Pravda je to, co napíšeme my.' },
  { id: 219, name: 'Kardinál', faction: 'papal', resourceType: 'faith', cost: 6, effectType: 'income', effectValue: 2, target: 'Víra', specialRule: 'PŘÍJEM +2 Víra. ZISK 3 Suroviny', flavorText: 'Purpurový plášť skrývá zlatou peněženku.' },
  { id: 220, name: 'Papežský agent', faction: 'papal', resourceType: 'materials', cost: 5, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Podívej se na soupeřovu ruku. KRÁDEŽ 4 Suroviny', flavorText: 'Víme víc, než si myslíš. Vždy jsme věděli.' },
  { id: 221, name: 'Anathema', faction: 'papal', resourceType: 'faith', cost: 9, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'ZTRÁTA 6 Surovin (soupeř). ZTRÁTA 3 Víra (soupeř). LÍZNI 1', flavorText: 'Prokletí nevyžaduje meč. Jen slovo.' },
  { id: 222, name: 'Patronát', faction: 'papal', resourceType: 'materials', cost: 7, effectType: 'defense', effectValue: 8, target: 'Věž', specialRule: 'LÉČENÍ 8 Věž. PODMÍNKA: Víra > 8 → POSÍLENÍ 6', flavorText: 'Bůh chrání ty, kdo mu dobře slouží.' },
  { id: 223, name: 'Konkláve', faction: 'papal', resourceType: 'faith', cost: 13, effectType: 'income', effectValue: 1, target: 'Vše', specialRule: 'PŘÍJEM +1 Suroviny. PŘÍJEM +1 Víra. PŘÍJEM +1 Armáda', flavorText: 'Za zavřenými dveřmi se tvoří budoucnost světa.' },

  // === NEUTRÁLNÍ + FILOSOFOVÉ (misc ID 1, 2, 3) ===
  { id: 1, name: 'Rychlá palisáda', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'defense', effectValue: 8, target: 'Zeď', specialRule: 'POSÍLENÍ 8', flavorText: 'Legionáři nespí, legionáři kopou.' },
  { id: 2, name: 'Boží přízeň', faction: 'teutonic', resourceType: 'faith', cost: 6, effectType: 'defense', effectValue: 5, target: 'Věž', specialRule: 'LÉČENÍ 5 Věž. HRAJ ZNOVA', flavorText: 'Bůh chrání naše hradby.' },
  { id: 3, name: 'Da Vinciho tank', faction: 'philosophers', resourceType: 'materials', cost: 12, effectType: 'attack', effectValue: 15, target: 'Zeď', specialRule: 'ÚTOK 15', flavorText: 'To není vůz, to je bestie ze dřeva a oceli.' },

  // === FILOSOFOVÉ (ID 301-323) ===
  { id: 301, name: 'Alchymistický oheň', faction: 'philosophers', resourceType: 'materials', cost: 7, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'ÚTOK 10', flavorText: 'Řecký oheň byl jen začátek.' },
  { id: 302, name: 'Vyvolání Ifrita', faction: 'philosophers', resourceType: 'faith', cost: 10, effectType: 'attack', effectValue: 12, target: 'Věž', specialRule: 'PRŮRAZ 12. SEBEPOŠKOZENÍ 5 Zeď', flavorText: 'Zkrotit oheň pouště vyžaduje oběť.' },
  { id: 303, name: 'Pekelná síra', faction: 'philosophers', resourceType: 'faith', cost: 15, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12 Zeď. PRŮRAZ 6 Věž', flavorText: 'Devátý kruh se otevírá. Zrada se trestá ledem.' },
  { id: 304, name: 'Kámen mudrců', faction: 'philosophers', resourceType: 'materials', cost: 5, effectType: 'resources', effectValue: 3, target: 'Vše', specialRule: 'ZISK 3 Suroviny. ZISK 3 Víra. ZISK 3 Armáda', flavorText: 'Transmutace dokončena.' },
  { id: 305, name: 'Časová smyčka', faction: 'philosophers', resourceType: 'materials', cost: 4, effectType: 'special', effectValue: 0, target: '-', specialRule: 'HRAJ ZNOVA. LÍZNI 1', flavorText: 'Už jsme tu jednou byli...' },
  { id: 306, name: 'Časový paradox', faction: 'philosophers', resourceType: 'faith', cost: 12, effectType: 'special', effectValue: 0, target: 'Zeď', specialRule: 'Vyměň si hodnotu Zdi se soupeřem', flavorText: 'Co bylo tvoje, je nyní moje. Historie se přepsala.' },
  { id: 307, name: 'Nekronomikon', faction: 'philosophers', resourceType: 'faith', cost: 8, effectType: 'attack', effectValue: 14, target: 'Zeď', specialRule: 'ÚTOK 14. SEBEPOŠKOZENÍ 4 Věž', flavorText: 'Šílenství je cena za moc.' },
  { id: 308, name: 'Hermetická pečeť', faction: 'philosophers', resourceType: 'materials', cost: 3, effectType: 'defense', effectValue: 5, target: 'Věž', specialRule: 'LÉČENÍ 5 Věž. Věž je imunní vůči útokům z Víry na 1 kolo', flavorText: 'Jako nahoře, tak i dole.' },
  { id: 309, name: 'Archimédovo zrcadlo', faction: 'philosophers', resourceType: 'materials', cost: 6, effectType: 'attack', effectValue: 5, target: 'Zeď', specialRule: 'ÚTOK 5 Zeď. PRŮRAZ 2 Věž. PODMÍNKA: Soupeřova Zeď > 20 → ÚTOK x2', flavorText: 'Slunce je největší zbraň.' },
  { id: 310, name: 'Transmutace olova', faction: 'philosophers', resourceType: 'faith', cost: 4, effectType: 'resources', effectValue: 10, target: 'Suroviny', specialRule: 'OBĚŤ: 4 Víra → ZISK 10 Surovin', flavorText: 'Zlato z ničeho? Téměř.' },
  { id: 311, name: 'Hvězdář', faction: 'philosophers', resourceType: 'faith', cost: 3, effectType: 'income', effectValue: 1, target: 'Víra', specialRule: 'PŘÍJEM +1 Víra. LÍZNI 1', flavorText: 'Hvězdy nelžou. Jen je neumíme číst.' },
  { id: 312, name: 'Alchymistická dílna', faction: 'philosophers', resourceType: 'materials', cost: 5, effectType: 'resources', effectValue: 6, target: 'Víra', specialRule: 'OBĚŤ: 6 Surovin → ZISK 6 Víra', flavorText: 'Z olova zlato, ze hmoty ducha.' },
  { id: 313, name: 'Pokusný výbuch', faction: 'philosophers', resourceType: 'materials', cost: 3, effectType: 'attack', effectValue: 6, target: 'Zeď', specialRule: 'ÚTOK 6. SEBEPOŠKOZENÍ 2 Zeď', flavorText: 'Věda vyžaduje oběti. A nové obočí.' },
  { id: 314, name: 'Bylinkářka', faction: 'philosophers', resourceType: 'faith', cost: 3, effectType: 'defense', effectValue: 7, target: 'Věž', specialRule: 'LÉČENÍ 7 Věž', flavorText: 'Příroda má lék na všechno.' },
  { id: 315, name: 'Studium svitků', faction: 'philosophers', resourceType: 'faith', cost: 2, effectType: 'special', effectValue: 0, target: '-', specialRule: 'LÍZNI 2. ZAHOĎ 1', flavorText: 'Staré znalosti v nových rukou.' },
  { id: 316, name: 'Antihmota', faction: 'philosophers', resourceType: 'faith', cost: 22, effectType: 'attack', effectValue: 35, target: 'Vše', specialRule: 'ÚTOK 35 (Zeď i Věž). Zeď obou hráčů → 0. Věž obou hráčů -20', flavorText: 'Některé dveře by měly zůstat zavřené.' },
  { id: 317, name: 'Jiskra inspirace', faction: 'philosophers', resourceType: 'faith', cost: 1, effectType: 'resources', effectValue: 2, target: 'Víra', specialRule: 'ZISK 2 Víra. LÍZNI 1', flavorText: 'Aha!' },
  { id: 318, name: 'Schrödingerova armáda', faction: 'philosophers', resourceType: 'faith', cost: 6, effectType: 'special', effectValue: 0, target: 'Armáda', specialRule: 'Hoď mincí. Orel: ZISK 15 Armáda. Panna: ZTRÁTA veškerá Armáda (vlastní)', flavorText: 'Jsou tam a zároveň nejsou, dokud se nepodíváme.' },
  { id: 319, name: 'Alchymistická tinktura', faction: 'philosophers', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'ZISK 4 Víra. LÉČENÍ 4 Věž. SEBEPOŠKOZENÍ 2 Zeď', flavorText: 'Lék i jed jsou otázkou dávky. A odvahy.' },
  { id: 320, name: 'Flogiston', faction: 'philosophers', resourceType: 'materials', cost: 6, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12. SEBEPOŠKOZENÍ 3 Zeď', flavorText: 'Energie nemůže být zničena. Jen přesměrována.' },
  { id: 321, name: 'Věčná smyčka', faction: 'philosophers', resourceType: 'materials', cost: 7, effectType: 'special', effectValue: 0, target: '-', specialRule: 'HRAJ ZNOVA. LÍZNI 1. ZISK 2 Víra', flavorText: 'Čas se opakuje. Vždy jsme tu byli.' },
  { id: 322, name: 'Homunkulus', faction: 'philosophers', resourceType: 'faith', cost: 7, effectType: 'income', effectValue: 1, target: 'Vše', specialRule: 'PŘÍJEM +1 Víra. PŘÍJEM +1 Armáda. PODMÍNKA: Armáda < 5 → ZISK 6 Armáda', flavorText: 'Život z vůle, ne z přírody. Poslušný, ale ne věrný.' },
  { id: 323, name: 'Perpetuum Mobile', faction: 'philosophers', resourceType: 'materials', cost: 10, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'PŘÍJEM +2 Suroviny. PŘÍJEM +1 Víra', flavorText: 'Stroj, který se živí sám sebou. Pokud mu věříš.' },

  // === NEUTRÁLNÍ (ID 501-543) ===
  { id: 501, name: 'Tamerlán - Bič Boží', faction: 'neutral', resourceType: 'army', cost: 25, effectType: 'attack', effectValue: 40, target: 'Vše', specialRule: 'ÚTOK 40 (Zeď i Věž). Tvůj příjem se resetuje na 0 po zahrání', flavorText: 'Kráčím po lebkách králů. Já jsem trest, který seslal Bůh.' },
  { id: 502, name: 'Morová rána', faction: 'neutral', resourceType: 'faith', cost: 10, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'PRŮRAZ 5 (oba hráči). ZTRÁTA 3 Suroviny (oba hráči). ZTRÁTA 3 Víra (oba hráči). ZTRÁTA 3 Armáda (oba hráči)', flavorText: 'Černá smrt si nevybírá.' },
  { id: 503, name: 'Smlouva s Ďáblem', faction: 'neutral', resourceType: 'faith', cost: 0, effectType: 'resources', effectValue: 10, target: 'Vše', specialRule: 'ZISK 10 Surovin. ZISK 10 Víra. ZISK 10 Armáda. Příští 2 kola nemůžeš hrát karty', flavorText: 'Podepiš krví. Zaplať duší.' },
  { id: 504, name: 'Zatmění slunce', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: '-', specialRule: 'ZAHOĎ celou ruku. LÍZNI 5 (oba hráči)', flavorText: 'Bohové se hněvají.' },
  { id: 505, name: 'Svatý Grál', faction: 'neutral', resourceType: 'faith', cost: 20, effectType: 'special', effectValue: 0, target: 'Věž', specialRule: 'LÉČENÍ 15 Věž. POSÍLENÍ 10. PODMÍNKA: Věž ≤ 3 → Vyhráváš hru', flavorText: 'Zázrak, který hledali všichni.' },
  { id: 506, name: 'Mongolský nájezdník', faction: 'neutral', resourceType: 'army', cost: 5, effectType: 'attack', effectValue: 4, target: 'Věž', specialRule: 'PRŮRAZ 4', flavorText: 'Rychlí jako vítr, krutí jako zima.' },
  { id: 507, name: 'Germánský Berserk', faction: 'neutral', resourceType: 'army', cost: 6, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12. SEBEPOŠKOZENÍ 4 Zeď', flavorText: 'Necítí bolest, jen hněv.' },
  { id: 508, name: 'Žoldnéři', faction: 'neutral', resourceType: 'materials', cost: 4, effectType: 'attack', effectValue: 6, target: 'Zeď', specialRule: 'ÚTOK 6. VOLITELNÉ: Zaplatíš +2 Suroviny → ÚTOK +4', flavorText: 'Bojujeme za toho, kdo platí víc.' },
  { id: 509, name: 'Úrodný rok', faction: 'neutral', resourceType: 'faith', cost: 2, effectType: 'resources', effectValue: 2, target: 'Vše', specialRule: 'ZISK 2 Suroviny. ZISK 2 Víra. ZISK 2 Armáda', flavorText: 'Bohové nám žehnají.' },
  { id: 510, name: 'Trh s otroky', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'income', effectValue: 1, target: 'Suroviny', specialRule: 'PŘÍJEM +1 Suroviny. ZTRÁTA 2 Víra (vlastní)', flavorText: 'Kruté, ale efektivní.' },
  { id: 511, name: 'Kamenolom', faction: 'neutral', resourceType: 'materials', cost: 1, effectType: 'defense', effectValue: 3, target: 'Zeď', specialRule: 'POSÍLENÍ 3. PŘÍJEM +1 Suroviny', flavorText: 'Základ každé říše.' },
  { id: 512, name: 'Zloději', faction: 'neutral', resourceType: 'materials', cost: 2, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'KRÁDEŽ 2 Suroviny', flavorText: 'Co není přibité, je naše.' },
  { id: 513, name: 'Písečná bouře', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: 'Zeď', specialRule: 'ZTRÁTA 5 Zeď (oba hráči)', flavorText: 'Příroda nezná strany.' },
  { id: 514, name: 'Kočovníci', faction: 'neutral', resourceType: 'army', cost: 3, effectType: 'attack', effectValue: 3, target: 'Zeď', specialRule: 'ÚTOK 3. PŘÍJEM +1 Armáda', flavorText: 'Přijeli, vyrabovali, odjeli.' },
  { id: 515, name: 'Stará mapa', faction: 'neutral', resourceType: 'materials', cost: 1, effectType: 'special', effectValue: 0, target: '-', specialRule: 'LÍZNI 1. PODMÍNKA: Líznutá karta je obranná → HRAJ ZNOVA', flavorText: 'Tady by měl být poklad...' },
  { id: 516, name: 'Potulný bard', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'income', effectValue: 2, target: 'Suroviny', specialRule: 'PŘÍJEM +2 Suroviny. PŘÍJEM +1 Víra', flavorText: 'Písně o hrdinech zvedají morálku.' },
  { id: 517, name: 'Hradní studna', faction: 'neutral', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 4, target: 'Zeď', specialRule: 'POSÍLENÍ 4. PŘÍJEM +1 Suroviny', flavorText: 'Voda je život. V obležení dvojnásob.' },
  { id: 518, name: 'Krysař', faction: 'neutral', resourceType: 'faith', cost: 4, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'ZTRÁTA 4 Suroviny (soupeř). ZTRÁTA 4 Víra (soupeř)', flavorText: 'Kde jsou krysy, tam je mor.' },
  { id: 519, name: 'Hustá mlha', faction: 'neutral', resourceType: 'faith', cost: 3, effectType: 'defense', effectValue: 0, target: '-', specialRule: 'Všechny útoky v příštím kole mají poloviční účinnost', flavorText: 'Nevidíš ani na špičku meče.' },
  { id: 520, name: 'Dezertér', faction: 'neutral', resourceType: 'army', cost: 0, effectType: 'resources', effectValue: 4, target: 'Armáda', specialRule: 'OBĚŤ: Zahoď kartu z ruky → ZISK 4 Armáda', flavorText: 'Někdy je lepší utéct a bojovat jindy.' },
  { id: 521, name: 'Karavana', faction: 'neutral', resourceType: 'materials', cost: 5, effectType: 'income', effectValue: 3, target: 'Suroviny', specialRule: 'PŘÍJEM +3 Suroviny. PODMÍNKA: Zeď > 15 → ZISK 5 Surovin navíc', flavorText: 'Bohatství z dálného východu.' },
  { id: 522, name: 'Zkažené maso', faction: 'neutral', resourceType: 'faith', cost: 3, effectType: 'attack', effectValue: 2, target: 'Věž', specialRule: 'PRŮRAZ 2. ZTRÁTA 3 Armáda (soupeř)', flavorText: 'Posádka je nemocná.' },
  { id: 523, name: 'Rychlá oprava', faction: 'neutral', resourceType: 'materials', cost: 2, effectType: 'defense', effectValue: 6, target: 'Zeď', specialRule: 'POSÍLENÍ 6. PODMÍNKA: Zeď = 0 → Cena -1 Surovina', flavorText: 'Dřevo a hřebíky. Rychle!' },
  { id: 524, name: 'Žoldnéřská zrada', faction: 'neutral', resourceType: 'materials', cost: 8, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'ÚTOK 10. PODMÍNKA: Soupeř nemá Armádu → PRŮRAZ 10 (místo Zdi)', flavorText: 'Zaplatili nám víc.' },
  { id: 525, name: 'Zvěd', faction: 'neutral', resourceType: 'army', cost: 2, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Podívej se na soupeřovu ruku. ZAHOĎ 1 soupeřovu kartu', flavorText: 'Vím, co chystají.' },
  { id: 526, name: 'Kraken', faction: 'neutral', resourceType: 'materials', cost: 20, effectType: 'attack', effectValue: 30, target: 'Zeď', specialRule: 'ÚTOK 30. PODMÍNKA: Zeď zničena → Soupeř vynechává příští tah', flavorText: 'Vypustili bestii!' },
  { id: 527, name: 'Toulavý pes', faction: 'neutral', resourceType: 'materials', cost: 1, effectType: 'defense', effectValue: 2, target: 'Zeď', specialRule: 'POSÍLENÍ 2. LÍZNI 1', flavorText: 'Věrný přítel za kůrku chleba.' },
  { id: 528, name: 'Časová anomálie', faction: 'neutral', resourceType: 'faith', cost: 10, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'Oba hráči resetují Věž na 20 a Zeď na 10', flavorText: 'Stalo se to? Nestalo se to? Začínáme znovu.' },
  { id: 529, name: 'Léčitel', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 8, target: 'Věž', specialRule: 'LÉČENÍ 8 Věž', flavorText: 'Každá rána se zahojí. Jen ne příliš pozdě.' },
  { id: 530, name: 'Pouštní prorok', faction: 'neutral', resourceType: 'faith', cost: 4, effectType: 'income', effectValue: 2, target: 'Víra', specialRule: 'PŘÍJEM +2 Víra', flavorText: 'Slova z pouště nesou víc než kázání z kazatelny.' },
  { id: 531, name: 'Válečný buben', faction: 'neutral', resourceType: 'army', cost: 7, effectType: 'income', effectValue: 2, target: 'Armáda', specialRule: 'PŘÍJEM +2 Armáda', flavorText: 'Kdo slyší buben, přichází bojovat. Vždy.' },
  { id: 532, name: 'Kronikář', faction: 'neutral', resourceType: 'materials', cost: 5, effectType: 'special', effectValue: 0, target: '-', specialRule: 'LÍZNI 2', flavorText: 'Kdo zapisuje historii, drží budoucnost.' },
  { id: 533, name: 'Příznivý vítr', faction: 'neutral', resourceType: 'faith', cost: 4, effectType: 'special', effectValue: 0, target: '-', specialRule: 'HRAJ ZNOVA. LÍZNI 1. POSÍLENÍ 3', flavorText: 'Někdy bohové přejí odvážným.' },
  { id: 534, name: 'Balista', faction: 'neutral', resourceType: 'army', cost: 8, effectType: 'attack', effectValue: 10, target: 'Věž', specialRule: 'PRŮRAZ 10', flavorText: 'Zeď není překážka. Je to jen vzdálenost.' },
  { id: 535, name: 'Dezerce', faction: 'neutral', resourceType: 'army', cost: 6, effectType: 'special', effectValue: 0, target: 'Armáda', specialRule: 'KRÁDEŽ 5 Armáda', flavorText: 'Lepší žold. Jednoduché rozhodnutí.' },
  { id: 536, name: 'Výměna zboží', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'resources', effectValue: 8, target: 'Suroviny', specialRule: 'ZISK 8 Surovin. LÍZNI 1', flavorText: 'Obchod nevyžaduje přátele. Jen potřebu.' },
  { id: 537, name: 'Strážní věžička', faction: 'neutral', resourceType: 'materials', cost: 6, effectType: 'defense', effectValue: 10, target: 'Zeď', specialRule: 'POSÍLENÍ 10. LÉČENÍ 3 Věž', flavorText: 'Malá, ale vidí daleko.' },
  { id: 538, name: 'Hořící katapult', faction: 'neutral', resourceType: 'army', cost: 10, effectType: 'attack', effectValue: 15, target: 'Zeď', specialRule: 'ÚTOK 15', flavorText: 'Oheň nerozlišuje mezi hradbou a hrdinou.' },
  { id: 539, name: 'Poutník', faction: 'neutral', resourceType: 'faith', cost: 3, effectType: 'special', effectValue: 0, target: '-', specialRule: 'LÍZNI 1. PODMÍNKA: Příjem Surovin ≤ 2 → PŘÍJEM +1 Suroviny', flavorText: 'Ti, co nemají nic, nacházejí cestu dál.' },
  { id: 540, name: 'Válečný slon', faction: 'neutral', resourceType: 'army', cost: 11, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12. PODMÍNKA: Armáda > 15 → PRŮRAZ 8 navíc', flavorText: 'Nic ho nezastaví. Ani zeď. Ani rozum.' },
  { id: 541, name: 'Mor dobytka', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: 'Suroviny', specialRule: 'ZTRÁTA 4 Suroviny (oba hráči)', flavorText: 'Nemoc nezná hranice. Ani loajalitu.' },
  { id: 542, name: 'Špión', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'special', effectValue: 0, target: '-', specialRule: 'Podívej se na soupeřovu ruku. LÍZNI 1', flavorText: 'Vědět co chystají — to je polovina vítězství.' },
  { id: 543, name: 'Pevnost', faction: 'neutral', resourceType: 'materials', cost: 12, effectType: 'defense', effectValue: 20, target: 'Zeď', specialRule: 'POSÍLENÍ 20. PODMÍNKA: Zeď < 5 → LÉČENÍ 5 Věž navíc', flavorText: 'Z trosek se staví nejpevnější hradby.' },
  { id: 544, name: 'Verbíř', faction: 'neutral', resourceType: 'army', cost: 4, effectType: 'income', effectValue: 1, target: 'Armáda', specialRule: 'PŘÍJEM +1 Armáda. LÍZNI 1', flavorText: 'Zlaťák do dlaně, kříž na prapor. Zítra už pochoduješ.' },
  { id: 545, name: 'Kaple', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 6, target: 'Věž', specialRule: 'LÉČENÍ 6 Věž. LÍZNI 1', flavorText: 'Stěny kaple šeptají útěchu. Voják vychází s novou nadějí.' },
  { id: 546, name: 'Velká katedrála', faction: 'neutral', resourceType: 'materials', cost: 15, effectType: 'defense', effectValue: 18, target: 'Věž', specialRule: 'LÉČENÍ 18 Věž', flavorText: 'Kámen po kameni roste k nebi — dílo, jež přežije ty, kdo je započali.' },
  { id: 547, name: 'Kupecká gilda', faction: 'neutral', resourceType: 'materials', cost: 6, effectType: 'income', effectValue: 1, target: 'Vše', specialRule: 'PŘÍJEM +1 Suroviny. PŘÍJEM +1 Víra. PŘÍJEM +1 Armáda', flavorText: 'Kdo ovládá obchodní stezky, ovládá víc než král s mečem.' },
  { id: 548, name: 'Hladomor', faction: 'neutral', resourceType: 'faith', cost: 7, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'PŘÍJEM -1 Suroviny (soupeř). PŘÍJEM -1 Víra (soupeř)', flavorText: 'Sýpky zejí prázdnotou. Děti pláčou, pole mlčí a páni počítají ztráty.' },
  { id: 549, name: 'Trojský kůň', faction: 'neutral', resourceType: 'army', cost: 6, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'PRŮRAZ 6. PODMÍNKA: Soupeřova Zeď > 10 → PRŮRAZ +6', flavorText: 'Brány se otevřely samy. Dar od bohů, mysleli si — a mýlili se.' },
  { id: 550, name: 'Tržiště', faction: 'neutral', resourceType: 'materials', cost: 5, effectType: 'resources', effectValue: 7, target: 'Zdroje', specialRule: 'ZISK 3 Suroviny, 2 Víra, 2 Armáda', flavorText: 'Co nemáš, koupíš. Co máš nazbyt, prodáš. Trh nikdy nespí.' },
  { id: 551, name: 'Opěrné valy', faction: 'neutral', resourceType: 'materials', cost: 4, effectType: 'defense', effectValue: 7, target: 'Zeď', specialRule: 'POSÍLENÍ 7. PODMÍNKA: Zeď = 0 → POSÍLENÍ +7', flavorText: 'Zeď padla? Tak postavíme novou — z trámů a zoufalství.' },
  { id: 552, name: 'Holubí pošta', faction: 'neutral', resourceType: 'materials', cost: 3, effectType: 'special', effectValue: 0, target: '-', specialRule: 'LÍZNI 2. Poté ZAHOĎ 1 kartu z ruky', flavorText: 'Křídla nesou zprávu rychleji než nejlepší jezdec.' },
  { id: 553, name: 'Plenění', faction: 'neutral', resourceType: 'army', cost: 5, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'KRÁDEŽ 3 Suroviny. KRÁDEŽ 3 Armáda', flavorText: 'Co vojsko nesní, to odnese. Co neodnese, to spálí.' },
  { id: 554, name: 'Klatba', faction: 'neutral', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: 'Víra', specialRule: 'ZTRÁTA 5 Víra (soupeř). PODMÍNKA: Soupeř má více Víry než ty → ZTRÁTA +3 Víra', flavorText: 'Klatba stížena. Ani nebe, ani lid už ti nepomohou.' },
  { id: 555, name: 'Řecký oheň', faction: 'neutral', resourceType: 'army', cost: 9, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12. PODMÍNKA: Tímto zničíš Zeď → PRŮRAZ 5 navíc + soupeř ZTRÁTA 3 Armáda', flavorText: 'Hoří i na vodě. Před tímto plamenem neunikne nikdo.' },
  { id: 556, name: 'Zbrojnice', faction: 'neutral', resourceType: 'materials', cost: 6, effectType: 'income', effectValue: 2, target: 'Armáda', specialRule: 'PŘÍJEM +2 Armáda', flavorText: 'Kovárny duní dnem i nocí. Každý meč si najde svou ruku.' },
  { id: 557, name: 'Obléhací věž', faction: 'neutral', resourceType: 'materials', cost: 9, effectType: 'attack', effectValue: 10, target: 'Zeď', specialRule: 'ÚTOK 10. PODMÍNKA: Tvá Zeď > 15 → ÚTOK +5', flavorText: 'Pomalu se valí k hradbám. Až dorazí, brána už nepomůže.' },
  { id: 558, name: 'Rychlý pochod', faction: 'neutral', resourceType: 'army', cost: 5, effectType: 'special', effectValue: 4, target: 'Zeď', specialRule: 'ÚTOK 4 na Zeď. HRAJ ZNOVA', flavorText: 'Spánek až po vítězství. Nepřítel nečeká — a my taky ne.' },
  { id: 559, name: 'Zlatý věk', faction: 'neutral', resourceType: 'faith', cost: 6, effectType: 'income', effectValue: 1, target: 'Vše', specialRule: 'PŘÍJEM +1 Suroviny (oba). PŘÍJEM +1 Víra (oba). PŘÍJEM +1 Armáda (oba)', flavorText: 'Sýpky přetékají, dílny bzučí, vojska sílí. Zlatá léta pro každého.' },

  // === REAKCE (ID 601-610) ===
  { id: 601, name: 'Zvedací most', faction: 'neutral', resourceType: 'faith', cost: 4, effectType: 'defense', effectValue: 0, target: 'Zeď', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř útočí na Věž → Útok jde do Zdi místo toho', flavorText: 'Na poslední chvíli!', isReaction: true },
  { id: 602, name: 'Vlčí jáma', faction: 'neutral', resourceType: 'faith', cost: 3, effectType: 'attack', effectValue: 3, target: 'Soupeř', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř útočí Armádou → Zruší útok. ÚTOK 3 na soupeře', flavorText: 'Křup. A ticho.', isReaction: true },
  { id: 603, name: 'Nastavené zrcadlo', faction: 'philosophers', resourceType: 'faith', cost: 6, effectType: 'special', effectValue: 0, target: 'Vše', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř zahraje útok Vírou → Zruší útok. Odráží poškození zpět na něj', flavorText: 'Tvá kletba, tvůj osud.', isReaction: true },
  { id: 604, name: 'Mučednictví', faction: 'teutonic', resourceType: 'faith', cost: 5, effectType: 'defense', effectValue: 15, target: 'Věž', specialRule: 'REAKCE — SPUSTÍ SE: Věž < 10 → LÉČENÍ 15 Věž', flavorText: 'Naše krev posvětí tuto zemi.', isReaction: true },
  { id: 605, name: 'Protiútok Legie', faction: 'romans', resourceType: 'army', cost: 4, effectType: 'attack', effectValue: 8, target: 'Zeď', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř zničí tvou Zeď → ÚTOK 8 na soupeře', flavorText: 'Nečekali, že v ruinách ještě někdo je.', isReaction: true },
  { id: 606, name: 'Úplatek generálovi', faction: 'papal', resourceType: 'materials', cost: 8, effectType: 'special', effectValue: 0, target: 'Armáda', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř zahraje útok > 10 → Zruší útok. Získáš jeho Armádu', flavorText: 'Všechno je na prodej. I vítězství.', isReaction: true },
  { id: 607, name: 'Skrytá dýka', faction: 'papal', resourceType: 'materials', cost: 2, effectType: 'attack', effectValue: 5, target: 'Věž', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř zahraje kartu Příjmu → PRŮRAZ 5', flavorText: 'Bojí se o zlato, ne o záda.', isReaction: true },
  { id: 608, name: 'Falešný ústup', faction: 'romans', resourceType: 'army', cost: 3, effectType: 'special', effectValue: 0, target: 'Zdroje', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř zahraje útok → ZISK 5 Armáda. ZISK 5 Suroviny', flavorText: 'Vlákali jsme je do pasti.', isReaction: true },
  { id: 609, name: 'Boží hněv', faction: 'teutonic', resourceType: 'faith', cost: 7, effectType: 'attack', effectValue: 7, target: 'Vše', specialRule: 'REAKCE — SPUSTÍ SE: Soupeř zahraje speciální kartu → ÚTOK 7 oběma hráčům (do Zdi, přebytek přeteče do Věže). Zahráno běžně: ÚTOK 7 pouze soupeři', flavorText: 'Rouhání nebude trpěno.', isReaction: true },
  { id: 610, name: 'Časová kapsa', faction: 'philosophers', resourceType: 'faith', cost: 5, effectType: 'special', effectValue: 0, target: '-', specialRule: 'REAKCE — SPUSTÍ SE: Věž ≤ 0 → Věž zůstane na 1. Hraj tah navíc', flavorText: 'Ještě není konec. Nikdy není konec.', isReaction: true },
];

import { HIDDEN_CARD_IDS } from '@/hooks/useFeatureFlags';

function notHidden(c: Card): boolean {
  return !HIDDEN_CARD_IDS.has(c.id);
}

export function getCardsForFaction(faction: Faction): Card[] {
  const factionCards = ALL_CARDS.filter(c => c.faction === faction && !c.isReaction && notHidden(c));
  const neutralCards = ALL_CARDS.filter(c => c.faction === 'neutral' && !c.isReaction && notHidden(c));
  // Add faction-specific reactions + neutral reactions
  const factionReactions = ALL_CARDS.filter(c => c.isReaction && (c.faction === faction || c.faction === 'neutral') && notHidden(c));
  return [...factionCards, ...neutralCards, ...factionReactions];
}

// Basic mode (no factions): only neutral cards + neutral reactions
export function getNeutralOnlyDeck(): Card[] {
  const neutralCards = ALL_CARDS.filter(c => c.faction === 'neutral' && !c.isReaction && notHidden(c));
  const neutralReactions = ALL_CARDS.filter(c => c.isReaction && c.faction === 'neutral' && notHidden(c));
  // Duplicate to ensure deck has enough cards
  return [...neutralCards, ...neutralCards, ...neutralCards, ...neutralReactions];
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
