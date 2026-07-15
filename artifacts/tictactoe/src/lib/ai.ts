import type { GameSymbol } from '@/hooks/use-game';

export type Difficulty = 'easy' | 'normal';

type Cell = GameSymbol | null;
type Board = Cell[];

const WIN_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export interface BoardResult {
  winner: GameSymbol | null;
  winningLine: readonly [number, number, number] | null;
  isDraw: boolean;
}

export function evaluateBoard(board: Board): BoardResult {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) {
      return { winner: mark, winningLine: line, isDraw: false };
    }
  }
  return { winner: null, winningLine: null, isDraw: board.every((cell) => cell !== null) };
}

function emptyIndices(board: Board): number[] {
  const result: number[] = [];
  board.forEach((cell, i) => {
    if (!cell) result.push(i);
  });
  return result;
}

function otherMark(mark: GameSymbol): GameSymbol {
  return mark === 'X' ? 'O' : 'X';
}

// Unbeatable minimax search, biased to win fast / lose slow via the depth term.
function minimax(board: Board, mark: GameSymbol, aiMark: GameSymbol, depth: number): { score: number; index: number } {
  const { winner, isDraw } = evaluateBoard(board);
  const opponent = otherMark(aiMark);

  if (winner === aiMark) return { score: 10 - depth, index: -1 };
  if (winner === opponent) return { score: depth - 10, index: -1 };
  if (isDraw) return { score: 0, index: -1 };

  const candidates = emptyIndices(board);
  const isMaximizing = mark === aiMark;
  let best = { score: isMaximizing ? -Infinity : Infinity, index: candidates[0]! };

  for (const idx of candidates) {
    const next = board.slice();
    next[idx] = mark;
    const { score } = minimax(next, otherMark(mark), aiMark, depth + 1);
    if (isMaximizing ? score > best.score : score < best.score) {
      best = { score, index: idx };
    }
  }

  return best;
}

export function getBestMove(board: Board, aiMark: GameSymbol): number {
  return minimax(board, aiMark, aiMark, 0).index;
}

export function getRandomMove(board: Board): number {
  const candidates = emptyIndices(board);
  return candidates[Math.floor(Math.random() * candidates.length)]!;
}

// Easy mode is still "smart" per the spec (blocks losses, takes wins) but doesn't
// look further ahead, so it's beatable. Normal mode plays perfect minimax.
function getEasyMove(board: Board, aiMark: GameSymbol): number {
  const opponent = otherMark(aiMark);
  const candidates = emptyIndices(board);

  for (const idx of candidates) {
    const next = board.slice();
    next[idx] = aiMark;
    if (evaluateBoard(next).winner === aiMark) return idx;
  }

  for (const idx of candidates) {
    const next = board.slice();
    next[idx] = opponent;
    if (evaluateBoard(next).winner === opponent) return idx;
  }

  if (board[4] === null) return 4;

  const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
  if (corners.length > 0 && Math.random() < 0.6) {
    return corners[Math.floor(Math.random() * corners.length)]!;
  }

  return getRandomMove(board);
}

export function getAiMove(board: Board, aiMark: GameSymbol, difficulty: Difficulty): number {
  return difficulty === 'easy' ? getEasyMove(board, aiMark) : getBestMove(board, aiMark);
}
