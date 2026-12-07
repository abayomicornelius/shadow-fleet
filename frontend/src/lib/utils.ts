export function cellToCoord(cell: number): { row: number; col: number } {
  return { row: Math.floor(cell / 5), col: cell % 5 };
}

export function coordToCell(row: number, col: number): number {
  return row * 5 + col;
}

export function cellLabel(cell: number): string {
  const { row, col } = cellToCoord(cell);
  const colLetter = String.fromCharCode(65 + col);
  return `${colLetter}${row + 1}`;
}

export function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
