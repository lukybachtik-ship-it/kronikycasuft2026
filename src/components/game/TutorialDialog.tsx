import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { FactionIcon } from './FactionIcon';
import { Faction } from '@/game/types';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';

interface TutorialDialogProps {
  open: boolean;
  onClose: () => void;
}

const steps = [
  {
    id: 'intro',
    title: '📖 Kroniky Času – Jak hrát',
    content: (
      <div className="space-y-4">
        <p className="text-foreground/90 leading-relaxed">
          Kroniky Času je strategická karetní hra pro 2 hráče inspirovaná klasickým <span className="text-primary font-semibold">Arcomage</span>.
          Každý hráč má svoji <span className="font-semibold text-amber-400">Věž</span> a <span className="font-semibold text-blue-400">Zeď</span> a snaží se soupeřovu Věž zničit – nebo svou vybudovat co nejvýš.
        </p>
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-background/40 border border-border rounded p-3 text-center">
            <div className="text-2xl mb-1">🏰</div>
            <p className="font-heading text-xs text-amber-400">Věž</p>
            <p className="text-[11px] text-muted-foreground mt-1">Hlavní cíl – chraň svou a ničte soupeřovu</p>
          </div>
          <div className="bg-background/40 border border-border rounded p-3 text-center">
            <div className="text-2xl mb-1">🧱</div>
            <p className="font-heading text-xs text-blue-400">Zeď</p>
            <p className="text-[11px] text-muted-foreground mt-1">Absorbuje útoky předtím, než zasáhnou Věž</p>
          </div>
          <div className="bg-background/40 border border-border rounded p-3 text-center">
            <div className="text-2xl mb-1">🃏</div>
            <p className="font-heading text-xs text-foreground">Karty</p>
            <p className="text-[11px] text-muted-foreground mt-1">Hráš kartu z ruky každý tah</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'win',
    title: '🏆 Jak vyhrát?',
    content: (
      <div className="space-y-3">
        <p className="text-foreground/80 text-sm mb-3">Hru lze vyhrát třemi způsoby:</p>
        <div className="space-y-3">
          <div className="flex items-start gap-3 bg-red-950/30 border border-red-800/40 rounded p-3">
            <span className="text-xl shrink-0">💥</span>
            <div>
              <p className="font-heading text-sm text-red-400">Zničení</p>
              <p className="text-xs text-muted-foreground">Sniž soupeřovu Věž na 0 nebo méně</p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-amber-950/30 border border-amber-800/40 rounded p-3">
            <span className="text-xl shrink-0">🏰</span>
            <div>
              <p className="font-heading text-sm text-amber-400">Stavba</p>
              <p className="text-xs text-muted-foreground">Postav svou Věž na výšku <strong>50</strong> nebo více</p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-purple-950/30 border border-purple-800/40 rounded p-3">
            <span className="text-xl shrink-0">👑</span>
            <div>
              <p className="font-heading text-sm text-purple-400">Dominance</p>
              <p className="text-xs text-muted-foreground">Nahromad celkem <strong>150</strong> zdrojů (Suroviny + Víra + Armáda)</p>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'resources',
    title: '💎 Zdroje a příjmy',
    content: (
      <div className="space-y-3">
        <p className="text-foreground/80 text-sm">Na začátku každého tvého tahu automaticky obdržíš příjem ze tří zdrojů:</p>
        <div className="space-y-2">
          <div className="flex items-center gap-3 bg-background/40 border border-resource-materials/30 rounded p-3">
            <span className="text-xl">🧱</span>
            <div className="flex-1">
              <p className="font-heading text-sm text-resource-materials">Suroviny</p>
              <p className="text-xs text-muted-foreground">Pro budování Zdi a Věže</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground">Příjem</p>
              <p className="font-heading text-sm text-resource-materials">+2/tah</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-background/40 border border-resource-faith/30 rounded p-3">
            <span className="text-xl">✨</span>
            <div className="flex-1">
              <p className="font-heading text-sm text-resource-faith">Víra</p>
              <p className="text-xs text-muted-foreground">Pro léčení a magické efekty</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground">Příjem</p>
              <p className="font-heading text-sm text-resource-faith">+2/tah</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-background/40 border border-resource-army/30 rounded p-3">
            <span className="text-xl">⚔️</span>
            <div className="flex-1">
              <p className="font-heading text-sm text-resource-army">Armáda</p>
              <p className="text-xs text-muted-foreground">Pro útoky na soupeře</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground">Příjem</p>
              <p className="font-heading text-sm text-resource-army">+2/tah</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground bg-background/30 rounded p-2">
          💡 Karty mohou zvýšit tvůj příjem. Čím vyšší příjem, tím rychleji rostou tvoje zdroje!
        </p>
      </div>
    ),
  },
  {
    id: 'card',
    title: '🃏 Anatomie karty',
    content: (
      <div className="space-y-3">
        <p className="text-foreground/80 text-sm mb-2">Každá karta má několik důležitých částí:</p>
        {/* Visual card mockup with arrows */}
        <div className="relative flex justify-center">
          <div className="relative">
            {/* Card mock */}
            <div className="w-32 h-52 rounded-sm border-2 border-faction-romans/70 bg-gradient-to-b from-[hsl(15,30%,14%)] to-[hsl(15,25%,10%)] flex flex-col overflow-hidden shadow-lg">
              {/* Header */}
              <div className="px-2 py-1 border-b border-border/40 bg-faction-romans/20">
                <span className="font-heading font-semibold text-[11px] text-foreground block truncate">Římský legie</span>
              </div>
              {/* Cost badge */}
              <div className="absolute top-0 right-0 border-b border-l border-resource-army/40 bg-resource-army/20 text-resource-army rounded-bl px-1.5 py-0.5 flex items-center gap-0.5 font-heading font-bold text-sm">
                <span className="text-xs">⚔️</span>3
              </div>
              {/* Effect type */}
              <div className="mx-1.5 mt-1 flex items-center gap-1 rounded px-1 py-0.5 bg-background/40 border border-border/30">
                <span className="text-[10px]">⚔️</span>
                <span className="font-heading uppercase tracking-wider text-muted-foreground text-[8px]">Útok</span>
                <span className="font-heading font-bold text-foreground text-xs ml-auto">6</span>
              </div>
              {/* Effect text */}
              <div className="flex-1 px-2 py-1.5">
                <p className="text-foreground/90 leading-tight text-[10px]">Způsobí 6 poškození soupeřově Věži nebo Zdi.</p>
              </div>
              {/* Flavor text */}
              <div className="px-2 pb-1.5 border-t border-border/20">
                <p className="italic text-muted-foreground/70 leading-tight text-[10px]">"Síla legie je neporazitelná."</p>
              </div>
            </div>

            {/* Arrows and labels */}
            {/* Name label */}
            <div className="absolute -left-2 top-2 transform -translate-x-full flex items-center gap-1">
              <div className="bg-primary/20 border border-primary/40 rounded px-2 py-0.5 text-right whitespace-nowrap">
                <p className="text-[10px] text-primary font-heading font-bold">Název karty</p>
              </div>
              <div className="w-3 h-px bg-primary/60"></div>
            </div>

            {/* Cost label */}
            <div className="absolute -right-2 top-0 transform translate-x-full flex items-center gap-1">
              <div className="w-3 h-px bg-resource-army/60"></div>
              <div className="bg-resource-army/20 border border-resource-army/40 rounded px-2 py-0.5 whitespace-nowrap">
                <p className="text-[10px] text-resource-army font-heading font-bold">Cena (Armáda)</p>
              </div>
            </div>

            {/* Effect label */}
            <div className="absolute -right-2 top-12 transform translate-x-full flex items-center gap-1">
              <div className="w-3 h-px bg-foreground/40"></div>
              <div className="bg-background/60 border border-border/60 rounded px-2 py-0.5 whitespace-nowrap">
                <p className="text-[10px] text-foreground font-heading font-bold">Typ + síla efektu</p>
              </div>
            </div>

            {/* Description label */}
            <div className="absolute -left-2 top-24 transform -translate-x-full flex items-center gap-1">
              <div className="bg-background/60 border border-border/60 rounded px-2 py-0.5 text-right whitespace-nowrap">
                <p className="text-[10px] text-foreground font-heading font-bold">Popis efektu</p>
              </div>
              <div className="w-3 h-px bg-foreground/40"></div>
            </div>

            {/* Flavor label */}
            <div className="absolute -left-2 bottom-4 transform -translate-x-full flex items-center gap-1">
              <div className="bg-background/60 border border-border/60 rounded px-2 py-0.5 text-right whitespace-nowrap">
                <p className="text-[10px] text-muted-foreground font-heading italic">Citát / atmosféra</p>
              </div>
              <div className="w-3 h-px bg-muted-foreground/40"></div>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground text-center mt-1">
          💡 Klikni na kartu pro zahrání. Pravé tlačítko nebo tlačítko ✕ pro zahození.
        </p>
      </div>
    ),
  },
  {
    id: 'turn',
    title: '🔄 Průběh tahu',
    content: (
      <div className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center shrink-0 font-heading text-sm text-primary font-bold">1</div>
            <div className="pt-0.5">
              <p className="font-heading text-sm text-foreground">Příjem zdrojů</p>
              <p className="text-xs text-muted-foreground">Automaticky dostaneš suroviny podle svých příjmů</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center shrink-0 font-heading text-sm text-primary font-bold">2</div>
            <div className="pt-0.5">
              <p className="font-heading text-sm text-foreground">Zahraješ nebo zahodíš kartu</p>
              <p className="text-xs text-muted-foreground">Musíš udělat jednu z těchto akcí – nelze přeskočit</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center shrink-0 font-heading text-sm text-primary font-bold">3</div>
            <div className="pt-0.5">
              <p className="font-heading text-sm text-foreground">Doplníš ruku</p>
              <p className="text-xs text-muted-foreground">Ruka se automaticky doplní zpátky na 6 karet</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center shrink-0 font-heading text-sm text-primary font-bold">4</div>
            <div className="pt-0.5">
              <p className="font-heading text-sm text-foreground">Soupeř hraje</p>
              <p className="text-xs text-muted-foreground">Střídáte se každý tah</p>
            </div>
          </div>
        </div>
        <div className="bg-background/30 border border-border/40 rounded p-2 mt-2">
          <p className="font-heading text-xs text-primary mb-1">🪤 Pasti (reakce)</p>
          <p className="text-xs text-muted-foreground">Speciální karty s ikonou 🪤 lze zahrát jako Past – skrytě se aktivují, když soupeř splní podmínku.</p>
        </div>
      </div>
    ),
  },
  {
    id: 'factions',
    title: '⚔️ Frakce',
    content: (
      <div className="space-y-2">
        <p className="text-foreground/80 text-sm mb-3">Každá frakce má unikátní styl a Combo efekt (po 2 kartách v řadě):</p>
        {(
          [
            { faction: 'romans' as Faction, name: 'Kohorta', color: 'text-faction-romans', border: 'border-faction-romans/30 bg-faction-romans/10', combo: 'Testudo: +6 Zeď, −6 soupeřova Zeď', desc: 'Rychlé levné útoky a stavba Zdi' },
            { faction: 'teutonic' as Faction, name: 'Řád svatého Jana', color: 'text-faction-teutonic', border: 'border-faction-teutonic/30 bg-faction-teutonic/10', combo: 'Boží Hradba: +10 Zeď, +2 Věž', desc: 'Extrémní obrana a léčení Věže' },
            { faction: 'papal' as Faction, name: 'Ministerium Borgia', color: 'text-faction-papal', border: 'border-faction-papal/30 bg-faction-papal/10', combo: 'Desátek: ukradni 3 Suroviny a 3 Víry', desc: 'Ekonomika, kradení zdrojů a intriky' },
            { faction: 'philosophers' as Faction, name: 'Collegium Hermeticum', color: 'text-faction-philosophers', border: 'border-faction-philosophers/30 bg-faction-philosophers/10', combo: 'Paradox: lízni kartu + extra tah', desc: 'Nejsilnější karty, ale s rizikem' },
          ]
        ).map(({ faction, name, color, border, combo, desc }) => (
          <div key={faction} className={cn('flex items-start gap-3 rounded p-2.5 border', border)}>
            <FactionIcon faction={faction} size="md" className="shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className={cn('font-heading text-sm font-bold', color)}>{name}</p>
              <p className="text-xs text-muted-foreground">{desc}</p>
              <p className="text-[10px] text-primary/80 mt-0.5">✦ Combo: {combo}</p>
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: 'keywords',
    title: '📝 Klíčová slova karet',
    content: (
      <div className="space-y-2">
        <p className="text-foreground/80 text-sm mb-3">Karty používají klíčová slova, která určují typ efektu:</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-red-950/30 border border-red-800/40 rounded p-2">
            <p className="font-heading text-xs text-red-400 font-bold">⚔️ ÚTOK</p>
            <p className="text-[10px] text-muted-foreground">Poškodí Zeď, přebytek jde do Věže</p>
          </div>
          <div className="bg-orange-950/30 border border-orange-800/40 rounded p-2">
            <p className="font-heading text-xs text-orange-400 font-bold">🎯 PRŮRAZ</p>
            <p className="text-[10px] text-muted-foreground">Ignoruje Zeď, útočí přímo na Věž</p>
          </div>
          <div className="bg-green-950/30 border border-green-800/40 rounded p-2">
            <p className="font-heading text-xs text-green-400 font-bold">💚 LÉČENÍ</p>
            <p className="text-[10px] text-muted-foreground">Přidá body k Věži</p>
          </div>
          <div className="bg-blue-950/30 border border-blue-800/40 rounded p-2">
            <p className="font-heading text-xs text-blue-400 font-bold">🧱 POSÍLENÍ</p>
            <p className="text-[10px] text-muted-foreground">Přidá body k Zdi</p>
          </div>
          <div className="bg-purple-950/30 border border-purple-800/40 rounded p-2">
            <p className="font-heading text-xs text-purple-400 font-bold">🐍 KRÁDEŽ</p>
            <p className="text-[10px] text-muted-foreground">Vezme zdroje soupeři a přidá tobě</p>
          </div>
          <div className="bg-amber-950/30 border border-amber-800/40 rounded p-2">
            <p className="font-heading text-xs text-amber-400 font-bold">🔥 OBĚŤ</p>
            <p className="text-[10px] text-muted-foreground">Zaplatíš extra zdroje za silnější efekt</p>
          </div>
          <div className="bg-cyan-950/30 border border-cyan-800/40 rounded p-2">
            <p className="font-heading text-xs text-cyan-400 font-bold">🔄 HRAJ ZNOVA</p>
            <p className="text-[10px] text-muted-foreground">Po zahrání dostaneš další tah</p>
          </div>
          <div className="bg-yellow-950/30 border border-yellow-800/40 rounded p-2">
            <p className="font-heading text-xs text-yellow-400 font-bold">❓ PODMÍNKA</p>
            <p className="text-[10px] text-muted-foreground">Bonus efekt pokud splníš podmínku</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-1">
          <div className="bg-rose-950/30 border border-rose-800/40 rounded p-2">
            <p className="font-heading text-xs text-rose-400 font-bold">💀 ZTRÁTA</p>
            <p className="text-[10px] text-muted-foreground">Soupeř přijde o zdroje</p>
          </div>
          <div className="bg-emerald-950/30 border border-emerald-800/40 rounded p-2">
            <p className="font-heading text-xs text-emerald-400 font-bold">📈 PŘÍJEM</p>
            <p className="text-[10px] text-muted-foreground">Trvale zvýší příjem zdrojů za tah</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'leaders',
    title: '👑 Vůdci',
    content: (
      <div className="space-y-3">
        <p className="text-foreground/80 text-sm">V režimu Vůdců si každý hráč zvolí jednoho z 3 vůdců své frakce. Každý vůdce má:</p>
        <div className="space-y-2">
          <div className="flex items-start gap-3 bg-background/40 border border-primary/30 rounded p-3">
            <span className="text-xl shrink-0">🔁</span>
            <div>
              <p className="font-heading text-sm text-primary">Pasivní schopnost</p>
              <p className="text-xs text-muted-foreground">Automaticky se aktivuje při splnění podmínky (začátek tahu, zahrání karty, atd.). Působí po celou hru.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-background/40 border border-amber-500/30 rounded p-3">
            <span className="text-xl shrink-0">⚡</span>
            <div>
              <p className="font-heading text-sm text-amber-400">Aktivní schopnost (1× za hru)</p>
              <p className="text-xs text-muted-foreground">Mocný efekt, který můžeš použít jednou za celou hru. Dobře si rozmysli, kdy ho aktivuješ!</p>
            </div>
          </div>
        </div>
        <div className="bg-background/30 border border-border/40 rounded p-2 mt-2">
          <p className="font-heading text-xs text-foreground mb-1.5">Příklady vůdců:</p>
          <div className="space-y-1.5 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-2">
              <FactionIcon faction="romans" size="sm" className="shrink-0" />
              <span><strong className="text-faction-romans">Caesar</strong> – Armáda &gt; soupeřova → +2 DMG na útočné karty</span>
            </div>
            <div className="flex items-center gap-2">
              <FactionIcon faction="teutonic" size="sm" className="shrink-0" />
              <span><strong className="text-faction-teutonic">Hermann</strong> – Za každých 5 Víry nad 10 → +1 příjem Víry</span>
            </div>
            <div className="flex items-center gap-2">
              <FactionIcon faction="papal" size="sm" className="shrink-0" />
              <span><strong className="text-faction-papal">Alexander VI.</strong> – Vidíš soupeřovu vrchní kartu balíčku</span>
            </div>
            <div className="flex items-center gap-2">
              <FactionIcon faction="philosophers" size="sm" className="shrink-0" />
              <span><strong className="text-faction-philosophers">Da Vinci</strong> – Při HRAJ ZNOVA lízneš kartu navíc</span>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground bg-background/30 rounded p-2">
          💡 Vůdce aktivuješ zaškrtnutím "Hrát s vůdci" při výběru frakce. Režim funguje i proti AI!
        </p>
      </div>
    ),
  },
  {
    id: 'reactions',
    title: '🪤 Reakce (pasti)',
    content: (
      <div className="space-y-3">
        <p className="text-foreground/80 text-sm">Reakce jsou speciální karty se značkou 🪤. Můžeš je použít <strong>dvěma způsoby</strong>:</p>
        <div className="space-y-2">
          <div className="flex items-start gap-3 bg-amber-950/30 border border-amber-800/40 rounded p-3">
            <span className="text-xl shrink-0">🪤</span>
            <div>
              <p className="font-heading text-sm text-amber-400">Zahrát jako past</p>
              <p className="text-xs text-muted-foreground">Klikni na tlačítko „Nastražit past" — karta se položí <strong>lícem dolů</strong> a čeká na splnění podmínky. Když soupeř podmínku splní, past se <strong>automaticky aktivuje</strong>.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-blue-950/30 border border-blue-800/40 rounded p-3">
            <span className="text-xl shrink-0">🃏</span>
            <div>
              <p className="font-heading text-sm text-blue-400">Zahrát normálně</p>
              <p className="text-xs text-muted-foreground">Můžeš ji zahrát jako běžnou kartu kliknutím — efekt se aplikuje <strong>okamžitě</strong>.</p>
            </div>
          </div>
        </div>
        <div className="bg-background/30 border border-border/40 rounded p-2 mt-2">
          <p className="font-heading text-xs text-foreground mb-1.5">Příklady reakcí:</p>
          <div className="space-y-1.5 text-[11px] text-muted-foreground">
            <div className="flex items-start gap-2">
              <span className="shrink-0">🪤</span>
              <span><strong className="text-amber-400">Zvedací most</strong> — Soupeř útočí → Útok jde do Zdi + Zeď +10</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="shrink-0">🪤</span>
              <span><strong className="text-amber-400">Vlčí jáma</strong> — Soupeř útočí Armádou → Zruší útok a způsobí 3 DMG zpět</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="shrink-0">🪤</span>
              <span><strong className="text-amber-400">Nastavené zrcadlo</strong> — Soupeř použije kartu Víry → Efekt se odrazí zpět na něj</span>
            </div>
          </div>
        </div>
        <div className="flex items-start gap-2 bg-background/30 rounded p-2">
          <span className="text-sm shrink-0">👁️</span>
          <p className="text-xs text-muted-foreground">Své nastražené pasti si můžeš kdykoliv prohlédnout kliknutím na indikátor pastí ve hře.</p>
        </div>
      </div>
    ),
  },
];

export function TutorialDialog({ open, onClose }: TutorialDialogProps) {
  const [step, setStep] = useState(0);
  const { factionsEnabled, leadersEnabled } = useFeatureFlags();

  const visibleSteps = useMemo(() => steps.filter(s => {
    if (s.id === 'factions') return factionsEnabled;
    if (s.id === 'leaders') return leadersEnabled;
    return true;
  }), [factionsEnabled, leadersEnabled]);

  const safeStep = Math.min(step, visibleSteps.length - 1);
  const current = visibleSteps[safeStep];
  const isFirst = safeStep === 0;
  const isLast = safeStep === visibleSteps.length - 1;

  const handleClose = () => {
    setStep(0);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg text-primary">{current.title}</DialogTitle>
          {/* Step indicator */}
          <div className="flex gap-1 mt-1">
            {visibleSteps.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={cn(
                  'flex-1 h-1 rounded-full transition-all',
                  i === safeStep ? 'bg-primary' : i < safeStep ? 'bg-primary/40' : 'bg-border'
                )}
              />
            ))}
          </div>
        </DialogHeader>

        <div className="py-2">
          {current.content}
        </div>

        <div className="flex gap-2 mt-2">
          {!isFirst && (
            <Button variant="outline" onClick={() => setStep(s => s - 1)} className="font-heading flex-1">
              ← Zpět
            </Button>
          )}
          {isLast ? (
            <Button onClick={handleClose} className="font-heading flex-1">
              🎮 Hrát!
            </Button>
          ) : (
            <Button onClick={() => setStep(s => s + 1)} className="font-heading flex-1">
              Další →
            </Button>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          {safeStep + 1} / {visibleSteps.length}
        </p>
      </DialogContent>
    </Dialog>
  );
}
