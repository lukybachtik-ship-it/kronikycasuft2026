import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export type EffectType = 'attack' | 'defense' | 'steal' | 'destroy' | 'income' | 'combo' | 'reaction' | null;

interface EffectAnimationProps {
  effect: EffectType;
  target: 'player' | 'opponent';
  onComplete?: () => void;
}

const effectConfig: Record<string, { icon: string; label: string; color: string }> = {
  attack: { icon: '⚔️', label: 'ÚTOK', color: 'text-destructive' },
  defense: { icon: '🛡️', label: 'OBRANA', color: 'text-faction-teutonic' },
  steal: { icon: '🐍', label: 'KRADENÍ', color: 'text-faction-papal' },
  destroy: { icon: '💥', label: 'ZNIČENÍ', color: 'text-destructive' },
  income: { icon: '📈', label: 'PŘÍJEM', color: 'text-primary' },
  combo: { icon: '⚡', label: 'COMBO!', color: 'text-primary' },
  reaction: { icon: '🪤', label: 'PAST!', color: 'text-faction-reaction' },
};

export function EffectAnimation({ effect, target, onComplete }: EffectAnimationProps) {
  if (!effect) return null;
  const config = effectConfig[effect];
  if (!config) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={`${effect}-${target}-${Date.now()}`}
        className={cn(
          'absolute inset-0 flex items-center justify-center pointer-events-none z-50',
          target === 'opponent' ? 'top-0' : 'bottom-0'
        )}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.1 }}
        onAnimationComplete={onComplete}
      >
        {effect === 'attack' && <AttackEffect />}
        {effect === 'defense' && <DefenseEffect />}
        {effect === 'steal' && <StealEffect target={target} />}
        {effect === 'destroy' && <DestroyEffect />}
        {effect === 'combo' && <ComboEffect />}
        {effect === 'reaction' && <ReactionEffect />}

        <motion.div
          className={cn('font-medieval text-2xl font-bold', config.color)}
          initial={{ scale: 0, y: 20 }}
          animate={{ scale: 1.5, y: -30 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          {config.icon} {config.label}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function AttackEffect() {
  return (
    <motion.div
      className="absolute inset-0 bg-destructive/10 rounded"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 0.4, 0, 0.3, 0] }}
      transition={{ duration: 0.5, times: [0, 0.2, 0.4, 0.6, 1] }}
    />
  );
}

function DefenseEffect() {
  return (
    <motion.div
      className="absolute inset-0 rounded"
      style={{
        background: 'radial-gradient(circle, hsl(210 40% 50% / 0.3) 0%, transparent 70%)',
      }}
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1.5, opacity: [0, 0.6, 0] }}
      transition={{ duration: 0.8 }}
    />
  );
}

function StealEffect({ target }: { target: string }) {
  return (
    <>
      {[...Array(3)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-lg"
          initial={{ x: target === 'opponent' ? -50 : 50, y: 0, opacity: 1 }}
          animate={{
            x: target === 'opponent' ? 50 : -50,
            y: [0, -20, 0],
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 0.6, delay: i * 0.1 }}
        >
          💰
        </motion.div>
      ))}
    </>
  );
}

function DestroyEffect() {
  return (
    <>
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-destructive rounded-sm"
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{
            x: (Math.random() - 0.5) * 100,
            y: (Math.random() - 0.5) * 100,
            opacity: 0,
            rotate: Math.random() * 360,
          }}
          transition={{ duration: 0.8, delay: i * 0.05 }}
        />
      ))}
    </>
  );
}

function ComboEffect() {
  return (
    <>
      {/* Radial burst */}
      <motion.div
        className="absolute inset-0 rounded"
        style={{
          background: 'radial-gradient(circle, hsl(38 60% 50% / 0.5) 0%, transparent 60%)',
        }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 2.5, opacity: [0, 1, 0] }}
        transition={{ duration: 1.2 }}
      />
      {/* Sparkle particles */}
      {[...Array(8)].map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        return (
          <motion.div
            key={i}
            className="absolute text-lg"
            initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
            animate={{
              x: Math.cos(angle) * 80,
              y: Math.sin(angle) * 80,
              opacity: [0, 1, 0],
              scale: [0, 1.5, 0],
            }}
            transition={{ duration: 0.8, delay: 0.1 }}
          >
            ⚡
          </motion.div>
        );
      })}
      {/* Ring pulse */}
      <motion.div
        className="absolute w-32 h-32 rounded-full border-4 border-primary/60"
        initial={{ scale: 0, opacity: 1 }}
        animate={{ scale: 3, opacity: 0 }}
        transition={{ duration: 0.8 }}
      />
    </>
  );
}

function ReactionEffect() {
  return (
    <motion.div
      className="absolute inset-0 border-4 border-faction-reaction/60 rounded"
      initial={{ scale: 1.2, opacity: 0 }}
      animate={{ scale: 1, opacity: [0, 1, 0.5, 1, 0] }}
      transition={{ duration: 0.8 }}
    />
  );
}
