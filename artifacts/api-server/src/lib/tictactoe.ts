export type Mark = "X" | "O";
export type Cell = Mark | null;
export type Board = Cell[];

export const WIN_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function emptyBoard(): Board {
  return Array<Cell>(9).fill(null);
}

export interface GameResult {
  winner: Mark | null;
  winningLine: readonly [number, number, number] | null;
  isDraw: boolean;
}

export function evaluateBoard(board: Board): GameResult {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const markA = board[a];
    if (markA && markA === board[b] && markA === board[c]) {
      return { winner: markA, winningLine: line, isDraw: false };
    }
  }

  const isDraw = board.every((cell) => cell !== null);
  return { winner: null, winningLine: null, isDraw };
}
