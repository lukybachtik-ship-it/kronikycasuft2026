import { Faction } from '@/game/types';
import romansImg from '@/assets/factions/romans.svg';
import teutonicImg from '@/assets/factions/teutonic.svg';
import papalImg from '@/assets/factions/papal.png';
import philosophersImg from '@/assets/factions/philosophers.avif';
import { cn } from '@/lib/utils';

const factionImages: Record<Faction, string> = {
  romans: romansImg,
  teutonic: teutonicImg,
  papal: papalImg,
  philosophers: philosophersImg,
};

interface FactionIconProps {
  faction: Faction;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

export function FactionIcon({ faction, className, size = 'md' }: FactionIconProps) {
  return (
    <img
      src={factionImages[faction]}
      alt={faction}
      className={cn(sizeClasses[size], 'object-contain inline-block', className)}
      draggable={false}
    />
  );
}
