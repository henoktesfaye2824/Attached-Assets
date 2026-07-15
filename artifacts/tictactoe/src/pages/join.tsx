import React, { useState, useEffect } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { useTelegram } from '@/hooks/use-telegram';
import { useGameWebSocket } from '@/hooks/use-game';
import { toast } from '@/hooks/use-toast';

export function JoinPage() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const { tg, haptic, getUserName } = useTelegram();
  const { joinRoom, gameState, error, clearError, connectionState } = useGameWebSocket();
  const [code, setCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const roomParam = params.get('room');
    if (roomParam) {
      setCode(roomParam.toUpperCase());
    }
  }, [searchString]);

  // Navigate when joined
  useEffect(() => {
    if (gameState?.roomId) {
      setLocation('/game');
    }
  }, [gameState, setLocation]);

  // Handle errors
  useEffect(() => {
    if (error) {
      setIsJoining(false);
      toast({
        title: "Couldn't join",
        description: error,
        variant: "destructive"
      });
      clearError();
    }
  }, [error, clearError]);

  // MainButton integration
  useEffect(() => {
    if (!tg?.MainButton) return;
    
    if (code.length >= 4) {
      tg.MainButton.setText('JOIN GAME');
      tg.MainButton.show();
      if (isJoining) {
        tg.MainButton.showProgress();
        tg.MainButton.disable();
      } else {
        tg.MainButton.hideProgress();
        tg.MainButton.enable();
      }
      
      const onClick = () => {
        haptic.impact('medium');
        handleJoin();
      };
      
      tg.MainButton.onClick(onClick);
      return () => {
        tg.MainButton.offClick(onClick);
        tg.MainButton.hide();
      };
    }

    tg.MainButton.hide();
    return undefined;
  }, [code, isJoining, tg?.MainButton, haptic]);

  const handleJoin = () => {
    if (!code || isJoining) return;
    if (connectionState !== 'connected') {
      toast({ description: "Connecting to server..." });
      return;
    }
    
    haptic.impact('medium');
    setIsJoining(true);
    joinRoom(code.trim(), getUserName());
  };

  const handleBack = () => {
    haptic.impact('light');
    setLocation('/');
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background relative z-0">
      {/* Background decoration */}
      <div className="fixed top-0 inset-x-0 h-64 bg-gradient-to-b from-card to-transparent pointer-events-none -z-10" />

      <header className="px-4 py-4 flex items-center z-10">
        <button 
          onClick={handleBack}
          className="w-10 h-10 rounded-full flex items-center justify-center bg-card/80 border backdrop-blur active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 flex flex-col px-6 pt-8 z-10 w-full max-w-[400px] mx-auto">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <div className="w-16 h-16 rounded-2xl bg-card border flex items-center justify-center mb-6 shadow-sm">
            <KeyRound className="w-8 h-8 text-[var(--tg-theme-button-color,#2ea6ff)]" />
          </div>
          
          <h1 className="text-3xl font-black mb-2">Join a game</h1>
          <p className="text-muted-foreground text-lg mb-8">
            Enter the room code shared by your friend.
          </p>
          
          <div className="space-y-6">
            <div>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Enter code"
                className="w-full bg-card/50 backdrop-blur border-2 border-border focus:border-[var(--tg-theme-button-color,#2ea6ff)] rounded-2xl px-6 py-5 text-center text-3xl font-mono font-bold tracking-[0.2em] outline-none transition-colors uppercase placeholder:tracking-normal placeholder:font-sans placeholder:font-medium shadow-inner"
                maxLength={10}
                autoFocus
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            
            {/* Fallback button when MainButton is not available */}
            {(!tg?.MainButton || !tg?.MainButton.isVisible) && (
              <button
                onClick={handleJoin}
                disabled={code.length < 4 || isJoining}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] font-bold text-lg disabled:opacity-50 disabled:active:scale-100 active:scale-95 transition-all shadow-lg"
              >
                {isJoining ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Join Game"
                )}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}