import type { GameSymbol } from '@/hooks/use-game';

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

// ---------------------------------------------------------------------------
// 5-level difficulty ladder
// ---------------------------------------------------------------------------

export type AiLevel = 1 | 2 | 3 | 4 | 5;

export const MIN_AI_LEVEL: AiLevel = 1;
export const MAX_AI_LEVEL: AiLevel = 5;

export const WINS_TO_LEVEL_UP = 3;
export const LOSSES_TO_RESET = 2;

export interface AiLevelMeta {
  level: AiLevel;
  name: string;
  description: string;
}

export const AI_LEVEL_META: Record<AiLevel, AiLevelMeta> = {
  1: { level: 1, name: 'Easy', description: 'Random moves' },
  2: { level: 2, name: 'Medium', description: 'Blocks & takes wins' },
  3: { level: 3, name: 'Hard', description: 'Minimax strategy' },
  4: { level: 4, name: 'Expert', description: 'Fast, precise minimax' },
  5: { level: 5, name: 'Legendary', description: 'Flawless, unbeatable play' },
};

export interface AiProgress {
  level: AiLevel;
  winStreak: number;
  lossStreak: number;
}

const PROGRESS_STORAGE_KEY = 'tictactoe_ai_progress';

function isValidLevel(value: unknown): value is AiLevel {
  return typeof value === 'number' && value >= MIN_AI_LEVEL && value <= MAX_AI_LEVEL;
}

export function loadAiProgress(): AiProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidLevel(parsed?.level)) {
        return {
          level: parsed.level,
          winStreak: typeof parsed.winStreak === 'number' ? parsed.winStreak : 0,
          lossStreak: typeof parsed.lossStreak === 'number' ? parsed.lossStreak : 0,
        };
      }
    }
  } catch {
    // Ignore malformed/unavailable storage and fall back to defaults.
  }
  return { level: MIN_AI_LEVEL, winStreak: 0, lossStreak: 0 };
}

export function saveAiProgress(progress: AiProgress): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage may be unavailable (e.g. private browsing) -- progress just won't persist.
  }
}

export function getThinkingDelayMs(level: AiLevel): number {
  switch (level) {
    case 1:
      return 600 + Math.random() * 400;
    case 2:
      return 500 + Math.random() * 350;
    case 3:
      return 450 + Math.random() * 300;
    case 4:
      return 250 + Math.random() * 150;
    case 5:
      return 120 + Math.random() * 100;
  }
}

// --- Move generators, one per level -----------------------------------------

export function getRandomMove(board: Board): number {
  const candidates = emptyIndices(board);
  return candidates[Math.floor(Math.random() * candidates.length)]!;
}

// Level 2 (Medium): blocks losses and takes wins, otherwise plays reasonable
// but not optimal moves -- still beatable.
function getMediumMove(board: Board, aiMark: GameSymbol): number {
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

// Full minimax search, biased to win fast / lose slow via the depth term.
function minimax(board: Board, mark: GameSymbol, aiMark: GameSymbol, depth: number): { score: number } {
  const { winner, isDraw } = evaluateBoard(board);
  const opponent = otherMark(aiMark);

  if (winner === aiMark) return { score: 10 - depth };
  if (winner === opponent) return { score: depth - 10 };
  if (isDraw) return { score: 0 };

  const candidates = emptyIndices(board);
  const isMaximizing = mark === aiMark;
  let best = isMaximizing ? -Infinity : Infinity;

  for (const idx of candidates) {
    const next = board.slice();
    next[idx] = mark;
    const { score } = minimax(next, otherMark(mark), aiMark, depth + 1);
    best = isMaximizing ? Math.max(best, score) : Math.min(best, score);
  }

  return { score: best };
}

function getOptimalMoves(board: Board, aiMark: GameSymbol): { index: number; score: number }[] {
  return emptyIndices(board).map((index) => {
    const next = board.slice();
    next[index] = aiMark;
    return { index, score: minimax(next, otherMark(aiMark), aiMark, 1).score };
  });
}

function bestIndices(scored: { index: number; score: number }[]): number[] {
  const max = Math.max(...scored.map((s) => s.score));
  return scored.filter((s) => s.score === max).map((s) => s.index);
}

// Level 3 (Hard): perfect minimax, but picks randomly among equally-optimal
// moves so it isn't perfectly predictable -- still never loses.
function getHardMove(board: Board, aiMark: GameSymbol): number {
  const optimal = bestIndices(getOptimalMoves(board, aiMark));
  return optimal[Math.floor(Math.random() * optimal.length)]!;
}

// Level 4 (Expert): the same perfect search as Hard, resolved with the first
// optimal candidate for a more decisive, precise feel -- and a much shorter
// "thinking" delay (see getThinkingDelayMs).
function getExpertMove(board: Board, aiMark: GameSymbol): number {
  const optimal = bestIndices(getOptimalMoves(board, aiMark));
  return optimal[0]!;
}

// Level 5 (Legendary): perfect search plus a fixed strategic tie-break
// (center > corners > edges) and an opening-move book, so it always plays the
// single sharpest optimal move rather than any arbitrary one from the set.
function getLegendaryMove(board: Board, aiMark: GameSymbol): number {
  const empties = emptyIndices(board);
  if (empties.length === 9) return 4;
  if (empties.length === 8 && board[4] !== null) {
    const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
    return corners[Math.floor(Math.random() * corners.length)]!;
  }

  const optimal = bestIndices(getOptimalMoves(board, aiMark));
  const priority = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  for (const cell of priority) {
    if (optimal.includes(cell)) return cell;
  }
  return optimal[0]!;
}

export function getAiMove(board: Board, aiMark: GameSymbol, level: AiLevel): number {
  switch (level) {
    case 1:
      return getRandomMove(board);
    case 2:
      return getMediumMove(board, aiMark);
    case 3:
      return getHardMove(board, aiMark);
    case 4:
      return getExpertMove(board, aiMark);
    case 5:
      return getLegendaryMove(board, aiMark);
  }
}
