import React from 'react';
import { GameSymbol } from '@/hooks/use-game';
import { motion } from 'framer-motion';

export function Mark({ symbol, className }: { symbol: GameSymbol | null, className?: string }) {
  if (!symbol) return null;
  
  const isX = symbol === 'X';
  
  return (
    <motion.div 
      initial={{ scale: 0, opacity: 0, rotate: -20 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`flex items-center justify-center w-full h-full ${className || ''}`}
    >
      {isX ? (
        <svg viewBox="0 0 100 100" className="w-[60%] h-[60%] stroke-[var(--tg-theme-button-color,#2ea6ff)] drop-shadow-[0_0_8px_rgba(46,166,255,0.5)]">
          <motion.line 
            x1="20" y1="20" x2="80" y2="80" 
            strokeWidth="12" strokeLinecap="round" 
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3 }}
          />
          <motion.line 
            x1="80" y1="20" x2="20" y2="80" 
            strokeWidth="12" strokeLinecap="round" 
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.1 }}
          />
        </svg>
      ) : (
        <svg viewBox="0 0 100 100" className="w-[65%] h-[65%] stroke-[var(--destructive,#ff5a5a)] drop-shadow-[0_0_8px_rgba(255,90,90,0.5)]">
          <motion.circle 
            cx="50" cy="50" r="35" 
            fill="none" strokeWidth="12" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4 }}
          />
        </svg>
      )}
    </motion.div>
  );
}