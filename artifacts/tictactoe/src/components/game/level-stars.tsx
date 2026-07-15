import React from 'react';
import { Star } from 'lucide-react';
import { MAX_AI_LEVEL, type AiLevel } from '@/lib/ai';

export function LevelStars({ level, size = 'md' }: { level: AiLevel; size?: 'sm' | 'md' }) {
  const starSize = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: MAX_AI_LEVEL }).map((_, i) => (
        <Star
          key={i}
          className={`${starSize} ${
            i < level ? 'fill-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-color,#2ea6ff)]' : 'text-muted-foreground/30'
          }`}
        />
      ))}
    </div>
  );
}
