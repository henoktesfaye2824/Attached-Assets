import { useCallback, useEffect, useState } from 'react';
import type { GameSymbol } from './use-game';
import { evaluateBoard, getAiMove, type Difficulty } from '@/lib/ai';

export type LocalGameState = {
  board: (GameSymbol | null)[];
  turn: GameSymbol;
  winner: GameSymbol | 'draw' | null;
  winningLine: readonly [number, number, number] | null;
  scores: { X: number; O: number; draws: number };
};

const PLAYER_MARK: GameSymbol = 'X';
const AI_MARK: GameSymbol = 'O';

const emptyBoard = (): (GameSymbol | null)[] => Array(9).fill(null);

export function useLocalGame(difficulty: Difficulty) {
  const [state, setState] = useState<LocalGameState>(() => ({
    board: emptyBoard(),
    turn: PLAYER_MARK,
    winner: null,
    winningLine: null,
    scores: { X: 0, O: 0, draws: 0 },
  }));
  const [aiThinking, setAiThinking] = useState(false);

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
      const move = getAiMove(state.board, AI_MARK, difficulty);
      setAiThinking(false);
      placeMark(move, AI_MARK);
    }, 450 + Math.random() * 350);

    return () => {
      clearTimeout(timer);
      setAiThinking(false);
    };
  }, [state.board, state.turn, state.winner, difficulty, placeMark]);

  const restart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      board: emptyBoard(),
      turn: PLAYER_MARK,
      winner: null,
      winningLine: null,
    }));
  }, []);

  return {
    state,
    aiThinking,
    makeMove,
    restart,
    playerMark: PLAYER_MARK,
    aiMark: AI_MARK,
  };
}
