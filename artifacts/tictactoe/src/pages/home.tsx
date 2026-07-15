import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Swords, ScanLine, Bot, Users, Zap, Brain } from 'lucide-react';
import { useTelegram } from '@/hooks/use-telegram';
import { useGameWebSocket } from '@/hooks/use-game';
import type { Difficulty } from '@/lib/ai';

type Mode = 'friend' | 'computer';

export function HomePage() {
  const [, setLocation] = useLocation();
  const { tg, haptic, getUserName } = useTelegram();
  const { createRoom, gameState, roomId, mySymbol } = useGameWebSocket();
  const [mode, setMode] = useState<Mode>('friend');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');

  // If already in a room and initialized, go to game
  useEffect(() => {
    if (gameState && roomId && mySymbol) {
      setLocation('/game');
    }
  }, [gameState, roomId, mySymbol, setLocation]);

  // Read URL for ?room=xxx if someone clicked a share link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomFromUrl = params.get('room');
    if (roomFromUrl && !gameState) {
      // Auto-open join modal with pre-filled room
      // We will handle the join via a separate route or just use state
      setLocation(`/join?room=${roomFromUrl}`);
    }
  }, [gameState, setLocation]);

  const handleCreateGame = () => {
    haptic.impact('medium');
    const name = getUserName();
    createRoom(name);
    // The useGameWebSocket hook will automatically receive 'created' and set state,
    // which triggers the useEffect above to navigate to /game
  };

  const handleModeChange = (next: Mode) => {
    if (next === mode) return;
    haptic.selection();
    setMode(next);
  };

  const handleStartVsComputer = () => {
    haptic.impact('medium');
    setLocation(`/single?difficulty=${difficulty}`);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background relative overflow-hidden">
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[50%] rounded-full bg-[var(--tg-theme-button-color,#2ea6ff)]/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-20%] w-[60%] h-[60%] rounded-full bg-[var(--destructive,#ff5a5a)]/10 blur-[100px]" />
        
        {/* Abstract grid */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxwYXRoIGQ9Ik00MCAwaC0xVjQwaDFWMHoiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wMykiIGZpbGwtcnVsZT0iZXZlbm9kZCIvPgo8cGF0aCBkPSJNMCA0MHYtMWg0MHYxSDB6IiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDMpIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiLz4KPC9zdmc+')] opacity-50" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 z-10 relative">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 15 }}
          className="mb-12 relative"
        >
          <div className="w-32 h-32 rounded-[2rem] bg-card border shadow-2xl flex items-center justify-center rotate-12 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-tr from-[var(--tg-theme-button-color,#2ea6ff)]/20 to-transparent pointer-events-none" />
            <Swords className="w-16 h-16 text-[var(--tg-theme-button-color,#2ea6ff)] -rotate-12 drop-shadow-lg" />
          </div>
          
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring" }}
            className="absolute -bottom-4 -right-4 w-12 h-12 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center font-black text-2xl rotate-[15deg] shadow-lg border-[3px] border-background"
          >
            O
          </motion.div>
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: "spring" }}
            className="absolute -top-4 -left-4 w-12 h-12 bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] rounded-full flex items-center justify-center font-black text-2xl -rotate-[15deg] shadow-lg border-[3px] border-background"
          >
            X
          </motion.div>
        </motion.div>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-center mb-8 w-full max-w-sm"
        >
          <h1 className="text-4xl font-black tracking-tight mb-3">Tic-Tac-Toe</h1>
          <p className="text-muted-foreground text-lg px-4">
            {mode === 'friend'
              ? 'Play live against a friend right here in Telegram.'
              : 'Sharpen your game against the computer.'}
          </p>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="w-full max-w-[320px] flex items-center gap-2 mb-6 p-1 rounded-2xl bg-card/60 border border-white/5"
        >
          <button
            onClick={() => handleModeChange('friend')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
              mode === 'friend'
                ? 'bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] shadow-md'
                : 'text-muted-foreground'
            }`}
          >
            <Users className="w-4 h-4" />
            vs Friend
          </button>
          <button
            onClick={() => handleModeChange('computer')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
              mode === 'computer'
                ? 'bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] shadow-md'
                : 'text-muted-foreground'
            }`}
          >
            <Bot className="w-4 h-4" />
            vs Computer
          </button>
        </motion.div>

        <AnimatePresence mode="wait">
          {mode === 'friend' ? (
            <motion.div
              key="friend"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-[320px] space-y-4"
            >
              <button
                onClick={handleCreateGame}
                className="w-full relative overflow-hidden group flex items-center justify-center gap-3 py-4 rounded-2xl bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] font-bold text-lg shadow-[0_8px_16px_rgba(46,166,255,0.25)] active:scale-[0.98] transition-all"
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-active:translate-y-0 transition-transform" />
                <Play className="w-5 h-5 fill-current" />
                Create New Game
              </button>

              <button
                onClick={() => {
                  haptic.impact('light');
                  setLocation('/join');
                }}
                className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-card border font-bold text-lg hover:bg-card/80 active:scale-[0.98] transition-all shadow-sm"
              >
                <ScanLine className="w-5 h-5" />
                Join with Code
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="computer"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-[320px] space-y-4"
            >
              <div className="flex items-center gap-2 p-1 rounded-2xl bg-card/60 border border-white/5">
                <button
                  onClick={() => {
                    haptic.selection();
                    setDifficulty('easy');
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    difficulty === 'easy' ? 'bg-card shadow-sm border' : 'text-muted-foreground'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Easy
                </button>
                <button
                  onClick={() => {
                    haptic.selection();
                    setDifficulty('normal');
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    difficulty === 'normal' ? 'bg-card shadow-sm border' : 'text-muted-foreground'
                  }`}
                >
                  <Brain className="w-3.5 h-3.5" />
                  Normal
                </button>
              </div>

              <button
                onClick={handleStartVsComputer}
                className="w-full relative overflow-hidden group flex items-center justify-center gap-3 py-4 rounded-2xl bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] font-bold text-lg shadow-[0_8px_16px_rgba(46,166,255,0.25)] active:scale-[0.98] transition-all"
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-active:translate-y-0 transition-transform" />
                <Bot className="w-5 h-5" />
                Play vs Computer
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Footer text */}
      <div className="text-center pb-8 text-xs text-muted-foreground opacity-60 font-medium tracking-widest uppercase">
        {mode === 'friend' ? 'Real-time Multiplayer' : 'Single Player'}
      </div>
    </div>
  );
}