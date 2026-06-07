import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { ALL_CARDS } from '@/game/cards';
import { Download } from 'lucide-react';
import { FactionIcon } from './FactionIcon';
import type { Faction } from '@/game/types';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';

interface CardListDialogProps {
  open: boolean;
  onClose: () => void;
}

const FACTION_FILTERS = [
  { value: 'all', label: 'Všechny', icon: '🃏' },
  { value: 'romans', label: 'Římané', icon: null, faction: 'romans' as Faction },
  { value: 'teutonic', label: 'Rytíři', icon: null, faction: 'teutonic' as Faction },
  { value: 'papal', label: 'Papež', icon: null, faction: 'papal' as Faction },
  { value: 'philosophers', label: 'Filosofové', icon: null, faction: 'philosophers' as Faction },
  { value: 'neutral', label: 'Neutrální', icon: '⚪' },
  { value: 'reaction', label: 'Reakce', icon: '🪤' },
] as const;

const EFFECT_ICONS: Record<string, string> = {
  attack: '⚔️',
  defense: '🛡️',
  income: '📈',
  resources: '💎',
  special: '✨',
};

const RESOURCE_COLORS: Record<string, string> = {
  materials: 'text-resource-materials border-resource-materials/40 bg-resource-materials/10',
  faith: 'text-resource-faith border-resource-faith/40 bg-resource-faith/10',
  army: 'text-resource-army border-resource-army/40 bg-resource-army/10',
};

const FACTION_BORDER: Record<string, string> = {
  romans: 'border-faction-romans/50',
  teutonic: 'border-faction-teutonic/50',
  papal: 'border-faction-papal/50',
  philosophers: 'border-faction-philosophers/50',
  neutral: 'border-border',
};

export function CardListDialog({ open, onClose }: CardListDialogProps) {
  const { factionsEnabled, hideTamerlan } = useFeatureFlags();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // In basic mode (no factions), restrict pool to neutral + neutral reactions only
  const visibleFilters = useMemo(
    () => factionsEnabled
      ? FACTION_FILTERS
      : FACTION_FILTERS.filter(f => f.value === 'all' || f.value === 'neutral' || f.value === 'reaction'),
    [factionsEnabled],
  );

  const basePool = useMemo(
    () => {
      const pool = factionsEnabled ? ALL_CARDS : ALL_CARDS.filter(c => c.faction === 'neutral');
      return hideTamerlan ? pool.filter(c => c.id !== 501) : pool;
    },
    [factionsEnabled, hideTamerlan],
  );
    () => factionsEnabled
      ? FACTION_FILTERS
      : FACTION_FILTERS.filter(f => f.value === 'all' || f.value === 'neutral' || f.value === 'reaction'),
    [factionsEnabled],
  );

  const basePool = useMemo(
    () => factionsEnabled
      ? ALL_CARDS
      : ALL_CARDS.filter(c => c.faction === 'neutral'),
    [factionsEnabled],
  );

  const filteredCards = useMemo(() => {
    let cards = [...basePool];

    if (filter === 'reaction') {
      cards = cards.filter(c => c.isReaction);
    } else if (filter !== 'all') {
      cards = cards.filter(c => c.faction === filter && !c.isReaction);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      cards = cards.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.specialRule.toLowerCase().includes(q) ||
        c.flavorText.toLowerCase().includes(q)
      );
    }

    return cards.sort((a, b) => a.cost - b.cost);
  }, [filter, search, basePool]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(ALL_CARDS, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kroniky-cards-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg text-primary">
            📜 Seznam všech karet ({basePool.length})
          </DialogTitle>
        </DialogHeader>

        {/* Search + Export */}
        <div className="flex gap-2">
          <Input
            placeholder="Hledat kartu..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-background/50 border-border font-body text-sm flex-1"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="font-heading text-xs shrink-0"
            title="Stáhnout všechny karty jako JSON"
          >
            <Download className="h-3.5 w-3.5 mr-1" />
            Export JSON
          </Button>
        </div>

        {/* Faction filter */}
        <div className="flex flex-wrap gap-1.5">
          {visibleFilters.map(f => (
            <Button
              key={f.value}
              variant={filter === f.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f.value)}
              className={cn('font-heading text-xs h-7 px-2', filter === f.value && 'ring-1 ring-primary')}
            >
              {'faction' in f && f.faction ? (
                <FactionIcon faction={f.faction} size="sm" className="mr-1" />
              ) : (
                <span className="mr-1">{f.icon}</span>
              )}
              {f.label}
            </Button>
          ))}
        </div>

        {/* Card list */}
        <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0 pr-1">
          {filteredCards.length === 0 && (
            <p className="text-center text-muted-foreground text-sm py-8">Žádné karty nenalezeny</p>
          )}
          {filteredCards.map(card => {
            const factionKey = card.isReaction ? 'neutral' : (card.faction as string);
            const borderClass = FACTION_BORDER[factionKey] || 'border-border';
            const resClass = RESOURCE_COLORS[card.resourceType] || '';

            return (
              <div
                key={card.id}
                className={cn(
                  'rounded border p-2.5 bg-background/40 hover:bg-background/60 transition-colors',
                  borderClass
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {card.isReaction ? (
                      <span className="text-sm shrink-0">🪤</span>
                    ) : card.faction !== 'neutral' ? (
                      <FactionIcon faction={card.faction as Faction} size="sm" className="shrink-0" />
                    ) : (
                      <span className="text-sm shrink-0">⚪</span>
                    )}
                    <span className="font-heading text-sm text-foreground font-semibold truncate">{card.name}</span>
                  </div>
                  <div className={cn('shrink-0 rounded px-1.5 py-0.5 border text-xs font-heading font-bold', resClass)}>
                    {card.cost}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-xs">{EFFECT_ICONS[card.effectType] || '❓'}</span>
                  <span className="font-heading uppercase tracking-wider text-muted-foreground text-[10px]">
                    {card.effectType}
                  </span>
                  {card.effectValue > 0 && (
                    <span className="font-heading font-bold text-foreground text-xs">{card.effectValue}</span>
                  )}
                </div>

                <p className="text-xs text-foreground/80 mt-1 leading-snug">{card.specialRule}</p>
                <p className="text-[10px] text-muted-foreground/60 italic mt-0.5 leading-snug">{card.flavorText}</p>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-border/40">
          <p className="text-xs text-muted-foreground text-center">
            Zobrazeno {filteredCards.length} z {basePool.length} karet
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
