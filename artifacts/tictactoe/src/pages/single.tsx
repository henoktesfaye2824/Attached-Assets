import React, { useEffect, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, ArrowLeft, Zap, Brain } from 'lucide-react';
import { Board } from '@/components/game/board';
import { useTelegram } from '@/hooks/use-telegram';
import { useLocalGame } from '@/hooks/use-local-game';
import type { Difficulty } from '@/lib/ai';

export function SinglePlayerPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { tg, haptic, getUserName, showAlert } = useTelegram();

  const initialDifficulty: Difficulty = new URLSearchParams(search).get('difficulty') === 'easy' ? 'easy' : 'normal';
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const { state, aiThinking, makeMove, restart, playerMark, aiMark } = useLocalGame(difficulty);
  const playerName = getUserName();

  const myTurn = state.turn === playerMark && !state.winner;

  // Haptic feedback on outcome changes.
  useEffect(() => {
    if (!state.winner) return;
    if (state.winner === playerMark) haptic.notification('success');
    else if (state.winner === 'draw') haptic.impact('medium');
    else haptic.notification('error');
  }, [state.winner, playerMark, haptic]);

  // Telegram MainButton for "Play Again".
  useEffect(() => {
    if (!tg?.MainButton) return;

    if (state.winner) {
      tg.MainButton.setText('PLAY AGAIN');
      tg.MainButton.show();

      const onClick = () => {
        haptic.impact('medium');
        restart();
      };

      tg.MainButton.onClick(onClick);
      return () => {
        tg.MainButton.offClick(onClick);
        tg.MainButton.hide();
      };
    }

    tg.MainButton.hide();
    return undefined;
  }, [state.winner, restart, tg?.MainButton, haptic]);

  const handleBack = () => {
    haptic.impact('light');
    setLocation('/');
  };

  const handleDifficultyChange = (next: Difficulty) => {
    if (next === difficulty) return;
    haptic.selection();
    setDifficulty(next);
    restart();
  };

  const handleRestart = () => {
    haptic.impact('medium');
    restart();
  };

  return (
    <div className="min-h-[100dvh] flex flex-col relative overflow-hidden bg-background">
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--tg-theme-button-color,#2ea6ff)]/10 blur-[100px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--destructive,#ff5a5a)]/10 blur-[100px] pointer-events-none" />

      <header className="px-6 py-4 flex items-center justify-between z-10">
        <button
          onClick={handleBack}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-card/80 border backdrop-blur active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-xs font-mono tracking-wider font-semibold bg-card/80 backdrop-blur px-3 py-1.5 rounded-full border shadow-sm">
          <Bot className="w-3.5 h-3.5 text-[var(--tg-theme-button-color,#2ea6ff)]" />
          VS COMPUTER
        </div>
      </header>

      <div className="flex-1 flex flex-col p-6 z-10 max-w-[500px] mx-auto w-full">
        {/* Difficulty toggle */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <DifficultyPill
            label="Easy"
            icon={<Zap className="w-3.5 h-3.5" />}
            active={difficulty === 'easy'}
            onClick={() => handleDifficultyChange('easy')}
          />
          <DifficultyPill
            label="Normal"
            icon={<Brain className="w-3.5 h-3.5" />}
            active={difficulty === 'normal'}
            onClick={() => handleDifficultyChange('normal')}
          />
        </div>

        {/* Players Info & Score */}
        <div className="flex items-center justify-between mb-8 px-4 bg-card/60 backdrop-blur-xl border border-white/5 rounded-3xl p-4 shadow-lg shadow-black/5">
          <ScoreAvatar
            label={playerName || 'You'}
            symbol={playerMark}
            score={state.scores[playerMark]}
            active={state.turn === playerMark && !state.winner}
            filled
          />

          <div className="flex flex-col items-center">
            <span className="text-[10px] font-bold text-muted-foreground tracking-widest mb-1">DRAWS</span>
            <span className="text-xl font-black bg-white/10 px-4 py-1 rounded-full">{state.scores.draws}</span>
          </div>

          <ScoreAvatar
            label="Computer"
            symbol={aiMark}
            score={state.scores[aiMark]}
            active={state.turn === aiMark && !state.winner}
            thinking={aiThinking}
            filled={false}
          />
        </div>

        {/* Status Message */}
        <div className="h-10 flex items-center justify-center mb-4">
          <AnimatePresence mode="wait">
            {state.winner ? (
              <motion.div
                key="winner"
                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-2xl font-black tracking-tight"
              >
                {state.winner === 'draw' ? (
                  <span className="text-muted-foreground">It's a Draw!</span>
                ) : state.winner === playerMark ? (
                  <span className="text-[var(--tg-theme-button-color,#2ea6ff)]">You Won!</span>
                ) : (
                  <span className="text-[var(--destructive,#ff5a5a)]">Computer Won</span>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={`turn-${state.turn}`}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className={`text-lg font-bold px-6 py-2 rounded-full border ${
                  myTurn
                    ? 'bg-[var(--tg-theme-button-color,#2ea6ff)]/10 border-[var(--tg-theme-button-color,#2ea6ff)]/30 text-[var(--tg-theme-button-color,#2ea6ff)]'
                    : 'bg-card/50 text-muted-foreground'
                }`}
              >
                {myTurn ? 'Your Turn' : aiThinking ? 'Computer is thinking…' : "Computer's Turn"}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Board
          gameState={state}
          onMove={(i) => {
            haptic.impact('light');
            makeMove(i);
          }}
          myTurn={myTurn}
        />

        <AnimatePresence>
          {state.winner && (!tg?.MainButton || !tg?.MainButton.isVisible) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-12 w-full"
            >
              <button
                onClick={handleRestart}
                className="w-full py-4 rounded-2xl bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] font-bold text-lg shadow-lg active:scale-95 transition-all"
              >
                Play Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function DifficultyPill({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold border transition-all active:scale-95 ${
        active
          ? 'bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] border-transparent shadow-md'
          : 'bg-card/60 text-muted-foreground border-white/10'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function ScoreAvatar({
  label,
  symbol,
  score,
  active,
  filled,
  thinking,
}: {
  label: string;
  symbol: 'X' | 'O';
  score: number;
  active: boolean;
  filled: boolean;
  thinking?: boolean;
}) {
  const isX = symbol === 'X';
  const colorClass = isX ? 'text-[var(--tg-theme-button-color,#2ea6ff)]' : 'text-[var(--destructive,#ff5a5a)]';

  return (
    <div className="flex flex-col items-center relative">
      <div className="relative">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl mb-2 transition-all duration-300 z-10 relative
            ${active ? 'scale-110 shadow-lg shadow-black/20' : 'scale-100 opacity-80'}
            ${filled ? 'bg-card border' : 'bg-transparent border border-dashed border-muted-foreground/30'}
          `}
        >
          {!filled ? <Bot className={`w-6 h-6 ${colorClass}`} /> : <span className={colorClass}>{symbol}</span>}
        </div>

        {active && (
          <motion.div
            layoutId="activeTurnIndicatorSingle"
            className="absolute -inset-2 bg-gradient-to-b from-white/10 to-transparent rounded-[20px] -z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          />
        )}

        {thinking && (
          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-card bg-[var(--tg-theme-button-color,#2ea6ff)] animate-pulse" />
        )}
      </div>

      <div className="text-xs font-semibold truncate max-w-[80px]">{label}</div>
      <div className={`text-2xl font-black mt-1 ${colorClass}`}>{score}</div>
    </div>
  );
}
