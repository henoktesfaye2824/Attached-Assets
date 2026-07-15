import React, { useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, ArrowLeft, TrendingDown, TrendingUp } from 'lucide-react';
import { Board } from '@/components/game/board';
import { LevelStars } from '@/components/game/level-stars';
import { useTelegram } from '@/hooks/use-telegram';
import { useLocalGame } from '@/hooks/use-local-game';
import { AI_LEVEL_META, WINS_TO_LEVEL_UP, LOSSES_TO_RESET } from '@/lib/ai';

export function SinglePlayerPage() {
  const [, setLocation] = useLocation();
  const { tg, haptic, getUserName } = useTelegram();

  const {
    state,
    aiThinking,
    makeMove,
    restart,
    playerMark,
    aiMark,
    level,
    winStreak,
    lossStreak,
    levelChangeEvent,
    clearLevelChangeEvent,
  } = useLocalGame();
  const playerName = getUserName();
  const levelMeta = AI_LEVEL_META[level];

  const myTurn = state.turn === playerMark && !state.winner;

  // Haptic feedback on outcome changes.
  useEffect(() => {
    if (!state.winner) return;
    if (state.winner === playerMark) haptic.notification('success');
    else if (state.winner === 'draw') haptic.impact('medium');
    else haptic.notification('error');
  }, [state.winner, playerMark, haptic]);

  // Extra haptic + auto-dismiss for the level-up / level-down banner.
  useEffect(() => {
    if (!levelChangeEvent) return;
    haptic.notification(levelChangeEvent.type === 'up' ? 'success' : 'warning');
    const timer = setTimeout(() => clearLevelChangeEvent(), 2200);
    return () => clearTimeout(timer);
  }, [levelChangeEvent, haptic, clearLevelChangeEvent]);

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
        {/* Level indicator */}
        <div className="flex flex-col items-center gap-1.5 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-black tracking-tight">
              Level {level} · {levelMeta.name}
            </span>
          </div>
          <LevelStars level={level} />
          <span className="text-[11px] text-muted-foreground font-medium">
            {level < 5
              ? `${winStreak}/${WINS_TO_LEVEL_UP} wins to level up`
              : 'Max level reached'}
            {lossStreak > 0 && level > 1 && ` · ${lossStreak}/${LOSSES_TO_RESET} losses to reset`}
          </span>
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

      {/* Level up / level down overlay */}
      <AnimatePresence>
        {levelChangeEvent && (
          <motion.div
            key="level-change"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: 'spring', damping: 12, stiffness: 200 }}
              className={`flex flex-col items-center gap-3 px-10 py-8 rounded-[2rem] border shadow-2xl ${
                levelChangeEvent.type === 'up'
                  ? 'bg-card border-[var(--tg-theme-button-color,#2ea6ff)]/40'
                  : 'bg-card border-[var(--destructive,#ff5a5a)]/40'
              }`}
            >
              <motion.div
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 0.8, repeat: 2 }}
                className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  levelChangeEvent.type === 'up'
                    ? 'bg-[var(--tg-theme-button-color,#2ea6ff)]/15 text-[var(--tg-theme-button-color,#2ea6ff)]'
                    : 'bg-[var(--destructive,#ff5a5a)]/15 text-[var(--destructive,#ff5a5a)]'
                }`}
              >
                {levelChangeEvent.type === 'up' ? (
                  <TrendingUp className="w-8 h-8" />
                ) : (
                  <TrendingDown className="w-8 h-8" />
                )}
              </motion.div>
              <div className="text-center">
                <div className="text-2xl font-black tracking-tight">
                  {levelChangeEvent.type === 'up' ? 'Level Up!' : 'Level Reset'}
                </div>
                <div className="text-sm font-semibold text-muted-foreground mt-1">
                  Level {levelChangeEvent.level} · {AI_LEVEL_META[levelChangeEvent.level].name}
                </div>
              </div>
              <LevelStars level={levelChangeEvent.level} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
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
