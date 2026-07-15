import React from 'react';
import { GameSymbol } from '@/hooks/use-game';
import { Mark } from './mark';
import { motion, AnimatePresence } from 'framer-motion';

type BoardLikeState = {
  board: (GameSymbol | null)[];
  winningLine: readonly [number, number, number] | null;
  winner: GameSymbol | 'draw' | null;
};

type BoardProps = {
  gameState: BoardLikeState;
  onMove: (index: number) => void;
  myTurn: boolean;
};

export function Board({ gameState, onMove, myTurn }: BoardProps) {
  const { board, winningLine } = gameState;

  return (
    <div className="relative w-full max-w-[340px] aspect-square mx-auto mt-6 z-10">
      <div className="absolute inset-0 bg-white/5 dark:bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 dark:border-white/10 shadow-2xl overflow-hidden">
        <div className="absolute inset-0 pointer-events-none rounded-2xl bg-gradient-to-tr from-transparent via-white/5 to-transparent"></div>
      </div>
      
      <div className="relative h-full w-full grid grid-cols-3 grid-rows-3 gap-[3px] bg-white/25 dark:bg-white/20 rounded-2xl p-[6px] backdrop-blur-md">
        {board.map((symbol, i) => {
          const isWinningCell = winningLine?.includes(i);
          return (
            <motion.button
              key={i}
              className={`
                relative bg-card flex items-center justify-center 
                border border-white/10 dark:border-white/10
                transition-colors duration-200 
                ${!symbol && myTurn && !gameState.winner ? 'hover:bg-white/10 active:bg-white/20 cursor-pointer' : ''}
                ${!symbol && (!myTurn || gameState.winner) ? 'cursor-not-allowed opacity-80' : ''}
                ${isWinningCell ? 'bg-[var(--tg-theme-button-color,#2ea6ff)]/20' : ''}
              `}
              style={{
                borderTopLeftRadius: i === 0 ? '12px' : '2px',
                borderTopRightRadius: i === 2 ? '12px' : '2px',
                borderBottomLeftRadius: i === 6 ? '12px' : '2px',
                borderBottomRightRadius: i === 8 ? '12px' : '2px',
              }}
              onClick={() => {
                if (!symbol && myTurn && !gameState.winner) {
                  onMove(i);
                }
              }}
              disabled={!!symbol || !myTurn || !!gameState.winner}
              whileTap={!symbol && myTurn && !gameState.winner ? { scale: 0.95 } : undefined}
            >
              <Mark symbol={symbol} className={isWinningCell ? 'scale-110' : ''} />
            </motion.button>
          );
        })}
        
        {/* Animated winning line if applicable - can draw over the grid */}
        <AnimatePresence>
          {winningLine && (
            <WinningLine winningLine={winningLine} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function WinningLine({ winningLine }: { winningLine: readonly [number, number, number] }) {
  // Calculate position and rotation based on the indices
  // Indices: 
  // 0 1 2
  // 3 4 5
  // 6 7 8
  
  let top = '50%';
  let left = '50%';
  let width = '90%';
  let rotation = 0;
  
  // Rows
  if (winningLine[0] === 0 && winningLine[1] === 1 && winningLine[2] === 2) {
    top = '16.66%';
  } else if (winningLine[0] === 3 && winningLine[1] === 4 && winningLine[2] === 5) {
    top = '50%';
  } else if (winningLine[0] === 6 && winningLine[1] === 7 && winningLine[2] === 8) {
    top = '83.33%';
  }
  // Columns
  else if (winningLine[0] === 0 && winningLine[1] === 3 && winningLine[2] === 6) {
    left = '16.66%';
    rotation = 90;
  } else if (winningLine[0] === 1 && winningLine[1] === 4 && winningLine[2] === 7) {
    left = '50%';
    rotation = 90;
  } else if (winningLine[0] === 2 && winningLine[1] === 5 && winningLine[2] === 8) {
    left = '83.33%';
    rotation = 90;
  }
  // Diagonals
  else if (winningLine[0] === 0 && winningLine[1] === 4 && winningLine[2] === 8) {
    rotation = 45;
    width = '115%';
  } else if (winningLine[0] === 2 && winningLine[1] === 4 && winningLine[2] === 6) {
    rotation = -45;
    width = '115%';
  }

  return (
    <motion.div 
      initial={{ width: 0, opacity: 0 }}
      animate={{ width, opacity: 1 }}
      className="absolute bg-[var(--tg-theme-button-color,#2ea6ff)] h-[6px] rounded-full z-20 pointer-events-none drop-shadow-[0_0_8px_rgba(46,166,255,0.8)]"
      style={{
        top,
        left,
        x: '-50%',
        y: '-50%',
        rotate: rotation,
        transformOrigin: 'center'
      }}
    />
  );
}