import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSymbol } from './use-game';
import {
  evaluateBoard,
  getAiMove,
  getThinkingDelayMs,
  loadAiProgress,
  saveAiProgress,
  MAX_AI_LEVEL,
  MIN_AI_LEVEL,
  WINS_TO_LEVEL_UP,
  LOSSES_TO_RESET,
  type AiLevel,
  type AiProgress,
} from '@/lib/ai';

export type LocalGameState = {
  board: (GameSymbol | null)[];
  turn: GameSymbol;
  winner: GameSymbol | 'draw' | null;
  winningLine: readonly [number, number, number] | null;
  scores: { X: number; O: number; draws: number };
};

export type LevelChangeEvent = { type: 'up' | 'down'; level: AiLevel } | null;

const PLAYER_MARK: GameSymbol = 'X';
const AI_MARK: GameSymbol = 'O';

const emptyBoard = (): (GameSymbol | null)[] => Array(9).fill(null);

export function useLocalGame() {
  const [state, setState] = useState<LocalGameState>(() => ({
    board: emptyBoard(),
    turn: PLAYER_MARK,
    winner: null,
    winningLine: null,
    scores: { X: 0, O: 0, draws: 0 },
  }));
  const [aiThinking, setAiThinking] = useState(false);
  const [progress, setProgress] = useState<AiProgress>(() => loadAiProgress());
  const [levelChangeEvent, setLevelChangeEvent] = useState<LevelChangeEvent>(null);
  const processedWinnerRef = useRef<LocalGameState['winner']>(null);

  useEffect(() => {
    saveAiProgress(progress);
  }, [progress]);

  const placeMark = useCallback((index: number, mark: GameSymbol) => {
    setState((prev) => {
      if (prev.winner || prev.turn !== mark || prev.board[index] !== null) return prev;

      const board = prev.board.slice();
      board[index] = mark;
      const result = evaluateBoard(board);

      if (result.winner) {
        return {
          ...prev,
          board,
          winner: result.winner,
          winningLine: result.winningLine,
          scores: { ...prev.scores, [result.winner]: prev.scores[result.winner] + 1 },
        };
      }

      if (result.isDraw) {
        return {
          ...prev,
          board,
          winner: 'draw',
          winningLine: null,
          scores: { ...prev.scores, draws: prev.scores.draws + 1 },
        };
      }

      return { ...prev, board, turn: mark === 'X' ? 'O' : 'X' };
    });
  }, []);

  const makeMove = useCallback(
    (index: number) => {
      placeMark(index, PLAYER_MARK);
    },
    [placeMark],
  );

  // Drive the AI's turn. Runs whenever the board/turn changes; the gate at
  // the top ensures it's a no-op unless it's genuinely the AI's move to make.
  useEffect(() => {
    if (state.winner || state.turn !== AI_MARK) return;

    setAiThinking(true);
    const timer = setTimeout(() => {
      const move = getAiMove(state.board, AI_MARK, progress.level);
      setAiThinking(false);
      placeMark(move, AI_MARK);
    }, getThinkingDelayMs(progress.level));

    return () => {
      clearTimeout(timer);
      setAiThinking(false);
    };
  }, [state.board, state.turn, state.winner, progress.level, placeMark]);

  // Progression: advance a level after 3 wins in a row, reset to level 1
  // after 2 losses in a row. Draws don't affect either streak. Runs exactly
  // once per finished game (guarded by processedWinnerRef).
  useEffect(() => {
    if (!state.winner || processedWinnerRef.current === state.winner) {
      if (!state.winner) processedWinnerRef.current = null;
      return;
    }
    processedWinnerRef.current = state.winner;

    setProgress((prev) => {
      let { level, winStreak, lossStreak } = prev;

      if (state.winner === PLAYER_MARK) {
        winStreak += 1;
        lossStreak = 0;
        if (winStreak >= WINS_TO_LEVEL_UP && level < MAX_AI_LEVEL) {
          level = (level + 1) as AiLevel;
          winStreak = 0;
          setLevelChangeEvent({ type: 'up', level });
        }
      } else if (state.winner === AI_MARK) {
        lossStreak += 1;
        winStreak = 0;
        if (lossStreak >= LOSSES_TO_RESET && level > MIN_AI_LEVEL) {
          level = MIN_AI_LEVEL;
          lossStreak = 0;
          setLevelChangeEvent({ type: 'down', level });
        }
      }
      // Draws leave both streaks untouched.

      return { level, winStreak, lossStreak };
    });
  }, [state.winner]);

  const restart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      board: emptyBoard(),
      turn: PLAYER_MARK,
      winner: null,
      winningLine: null,
    }));
  }, []);

  const clearLevelChangeEvent = useCallback(() => setLevelChangeEvent(null), []);

  return {
    state,
    aiThinking,
    makeMove,
    restart,
    playerMark: PLAYER_MARK,
    aiMark: AI_MARK,
    level: progress.level,
    winStreak: progress.winStreak,
    lossStreak: progress.lossStreak,
    levelChangeEvent,
    clearLevelChangeEvent,
  };
}
