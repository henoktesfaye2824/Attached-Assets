import React, { useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Users, ArrowRight, Share2, Copy } from 'lucide-react';
import { GameSymbol, useGameWebSocket } from '@/hooks/use-game';
import { useTelegram } from '@/hooks/use-telegram';
import { Board } from '@/components/game/board';
import { toast } from '@/hooks/use-toast';

export function GamePage() {
  const [location, setLocation] = useLocation();
  const { 
    gameState, 
    connectionState, 
    mySymbol, 
    makeMove, 
    restartGame, 
    leaveRoom,
    error,
    clearError
  } = useGameWebSocket();
  const { haptic, tg, showAlert } = useTelegram();

  // Handle errors
  useEffect(() => {
    if (error) {
      if (tg?.showAlert) {
        showAlert(error);
      } else {
        toast({
          title: "Error",
          description: error,
          variant: "destructive"
        });
      }
      clearError();
      if (error.includes('not found') || error.includes('full')) {
        setLocation('/');
      }
    }
  }, [error, clearError, setLocation, tg, showAlert]);

  // MainButton setup for restarting game
  useEffect(() => {
    if (!tg?.MainButton) return;
    
    if (gameState?.winner) {
      tg.MainButton.setText('PLAY AGAIN');
      tg.MainButton.show();
      
      const onClick = () => {
        haptic.impact('medium');
        restartGame();
      };
      
      tg.MainButton.onClick(onClick);
      return () => {
        tg.MainButton.offClick(onClick);
        tg.MainButton.hide();
      };
    }

    tg.MainButton.hide();
    return undefined;
  }, [gameState?.winner, restartGame, tg?.MainButton, haptic]);
  
  // Haptic feedback on state changes
  useEffect(() => {
    if (gameState?.winner) {
      if (gameState.winner === mySymbol) {
        haptic.notification('success');
      } else if (gameState.winner === 'draw') {
        haptic.impact('medium');
      } else {
        haptic.notification('error');
      }
    }
  }, [gameState?.winner, mySymbol, haptic]);

  const handleShare = () => {
    haptic.impact('light');
    const url = new URL(window.location.href);
    url.searchParams.set('room', gameState?.roomId || '');
    
    const text = `Join my Tic-Tac-Toe game! Room code: ${gameState?.roomId}`;
    
    if (tg?.openTelegramLink) {
      const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url.toString())}&text=${encodeURIComponent(text)}`;
      tg.openTelegramLink(shareUrl);
    } else if (navigator.share) {
      navigator.share({
        title: 'Tic-Tac-Toe',
        text: text,
        url: url.toString()
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(gameState?.roomId || '');
      toast({ title: 'Room code copied to clipboard!' });
    }
  };

  const handleLeave = () => {
    haptic.impact('light');
    leaveRoom();
    setLocation('/');
  };

  if (!gameState || !mySymbol) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        {connectionState === 'connecting' ? (
          <>
            <Loader2 className="w-8 h-8 animate-spin text-[var(--tg-theme-button-color,#2ea6ff)]" />
            <p className="text-muted-foreground animate-pulse">Connecting to server...</p>
          </>
        ) : (
          <>
            <p className="text-muted-foreground mb-4">No active game found.</p>
            <button 
              onClick={() => setLocation('/')}
              className="px-6 py-3 rounded-xl bg-card border shadow-sm font-medium active:scale-95 transition-transform"
            >
              Return Home
            </button>
          </>
        )}
      </div>
    );
  }

  const { players, turn, winner, scores, roomId } = gameState;
  const isWaiting = !players.O;
  const myTurn = !isWaiting && turn === mySymbol;
  const opponentSymbol = mySymbol === 'X' ? 'O' : 'X';
  const myPlayer = players[mySymbol as keyof typeof players];
  const opponentPlayer = players[opponentSymbol as keyof typeof players];

  return (
    <div className="min-h-[100dvh] flex flex-col relative overflow-hidden bg-background">
      {/* Decorative background blur blobs */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--tg-theme-button-color,#2ea6ff)]/10 blur-[100px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--destructive,#ff5a5a)]/10 blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between z-10">
        <button 
          onClick={handleLeave}
          className="text-sm font-medium text-muted-foreground px-3 py-1.5 rounded-full bg-card/50 backdrop-blur border active:scale-95 transition-all"
        >
          Leave
        </button>
        <div className="text-xs font-mono tracking-wider font-semibold bg-card/80 backdrop-blur px-3 py-1.5 rounded-full border shadow-sm">
          ROOM <span className="text-[var(--tg-theme-button-color,#2ea6ff)]">{roomId}</span>
        </div>
      </header>

      {/* Connection warning */}
      <AnimatePresence>
        {connectionState === 'disconnected' && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-destructive/10 text-destructive px-6 py-2 text-sm font-medium text-center backdrop-blur-md border-y border-destructive/20 z-20"
          >
            Connection lost. Reconnecting...
          </motion.div>
        )}
      </AnimatePresence>

      {isWaiting ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 z-10">
          <div className="w-24 h-24 rounded-full bg-card border flex items-center justify-center mb-6 shadow-lg shadow-black/5">
            <Users className="w-10 h-10 text-[var(--tg-theme-button-color,#2ea6ff)]" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Waiting for opponent</h2>
          <p className="text-center text-muted-foreground mb-10 max-w-[280px]">
            Share the room code below or send a direct invite link to play.
          </p>
          
          <div className="bg-card/80 backdrop-blur border rounded-2xl p-6 w-full max-w-[320px] shadow-xl shadow-black/5 flex flex-col items-center gap-4">
            <div className="text-sm text-muted-foreground font-medium uppercase tracking-widest">Room Code</div>
            <div className="text-4xl font-mono font-bold tracking-widest text-[var(--tg-theme-button-color,#2ea6ff)]">
              {roomId}
            </div>
            <button 
              onClick={handleShare}
              className="mt-2 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] font-semibold active:scale-95 transition-transform"
            >
              <Share2 className="w-5 h-5" />
              Invite Friend
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col p-6 z-10 max-w-[500px] mx-auto w-full">
          {/* Players Info & Score */}
          <div className="flex items-center justify-between mb-8 px-4 bg-card/60 backdrop-blur-xl border border-white/5 rounded-3xl p-4 shadow-lg shadow-black/5">
            <PlayerAvatar 
              player={myPlayer} 
              symbol={mySymbol} 
              isMe={true} 
              score={scores[mySymbol]} 
              active={turn === mySymbol && !winner} 
            />
            
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold text-muted-foreground tracking-widest mb-1">DRAWS</span>
              <span className="text-xl font-black bg-white/10 px-4 py-1 rounded-full">{scores.draws}</span>
            </div>
            
            <PlayerAvatar 
              player={opponentPlayer} 
              symbol={opponentSymbol} 
              isMe={false} 
              score={scores[opponentSymbol]} 
              active={turn === opponentSymbol && !winner} 
            />
          </div>
          
          {/* Status Message */}
          <div className="h-10 flex items-center justify-center mb-4">
            <AnimatePresence mode="wait">
              {winner ? (
                <motion.div
                  key="winner"
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-2xl font-black tracking-tight"
                >
                  {winner === 'draw' ? (
                    <span className="text-muted-foreground">It's a Draw!</span>
                  ) : winner === mySymbol ? (
                    <span className="text-[var(--tg-theme-button-color,#2ea6ff)] flex items-center gap-2">
                      🎉 You Won!
                    </span>
                  ) : (
                    <span className="text-[var(--destructive,#ff5a5a)]">You Lost</span>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key={`turn-${turn}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className={`text-lg font-bold px-6 py-2 rounded-full border ${myTurn ? 'bg-[var(--tg-theme-button-color,#2ea6ff)]/10 border-[var(--tg-theme-button-color,#2ea6ff)]/30 text-[var(--tg-theme-button-color,#2ea6ff)]' : 'bg-card/50 text-muted-foreground'}`}
                >
                  {myTurn ? "Your Turn" : "Opponent's Turn"}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <Board 
            gameState={gameState} 
            onMove={(i) => {
              haptic.impact('light');
              makeMove(i);
            }} 
            myTurn={myTurn} 
          />
          
          {/* Winner action fallback if no MainButton */}
          <AnimatePresence>
            {winner && (!tg?.MainButton || !tg?.MainButton.isVisible) && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mt-12 w-full"
              >
                <button
                  onClick={() => {
                    haptic.impact('medium');
                    restartGame();
                  }}
                  className="w-full py-4 rounded-2xl bg-[var(--tg-theme-button-color,#2ea6ff)] text-[var(--tg-theme-button-text-color,#fff)] font-bold text-lg shadow-lg active:scale-95 transition-all"
                >
                  Play Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Opponent disconnected warning */}
          {!opponentPlayer?.connected && !isWaiting && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="absolute bottom-10 left-0 right-0 flex justify-center"
            >
              <div className="bg-card/90 backdrop-blur px-4 py-2 rounded-full text-sm font-medium border shadow-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                Opponent disconnected
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}

function PlayerAvatar({ player, symbol, isMe, score, active }: { player: { name: string, connected: boolean } | null, symbol: GameSymbol, isMe: boolean, score: number, active: boolean }) {
  const isX = symbol === 'X';
  const colorClass = isX ? "text-[var(--tg-theme-button-color,#2ea6ff)]" : "text-[var(--destructive,#ff5a5a)]";
  
  if (!player) return null;
  
  return (
    <div className={`flex flex-col items-center relative transition-opacity duration-300 ${!player.connected ? 'opacity-50' : ''}`}>
      <div className="relative">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl mb-2 transition-all duration-300 z-10 relative
          ${active ? 'scale-110 shadow-lg shadow-black/20' : 'scale-100 opacity-80'}
          ${isMe ? 'bg-card border' : 'bg-transparent border border-dashed border-muted-foreground/30'}
        `}>
          <span className={colorClass}>{symbol}</span>
        </div>
        
        {/* Active turn indicator pulse */}
        {active && (
          <motion.div 
            layoutId="activeTurnIndicator"
            className="absolute -inset-2 bg-gradient-to-b from-white/10 to-transparent rounded-[20px] -z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          />
        )}
        
        {/* Connection status indicator */}
        <div className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-card ${player.connected ? 'bg-green-500' : 'bg-destructive'}`} />
      </div>
      
      <div className="text-xs font-semibold truncate max-w-[80px]">
        {isMe ? "You" : player.name}
      </div>
      <div className={`text-2xl font-black mt-1 ${colorClass}`}>
        {score}
      </div>
    </div>
  );
}