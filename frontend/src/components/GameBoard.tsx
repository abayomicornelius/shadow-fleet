import { GRID_SIZE, TOTAL_CELLS } from "../lib/contract";
import { cellLabel } from "../lib/utils";

interface CellState {
  isShip?: boolean;
  isHit?: boolean;
  isMiss?: boolean;
  isSelected?: boolean;
  isPending?: boolean;
}

interface Props {
  cells: CellState[];
  clickable?: boolean;
  onCellClick?: (cell: number) => void;
  label: string;
  showCoords?: boolean;
}

export default function GameBoard({ cells, clickable, onCellClick, label, showCoords = true }: Props) {
  const colHeaders = Array.from({ length: GRID_SIZE }, (_, i) => String.fromCharCode(65 + i));
  const rowHeaders = Array.from({ length: GRID_SIZE }, (_, i) => String(i + 1));

  return (
    <div className="animate-in">
      <h3 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "0.85rem",
        color: "var(--text-secondary)",
        textTransform: "uppercase",
        letterSpacing: "0.1em",
        marginBottom: "0.75rem",
        textAlign: "center",
      }}>
        {label}
      </h3>

      <div style={{ display: "inline-block" }}>
        {showCoords && (
          <div style={{
            display: "grid",
            gridTemplateColumns: `2rem repeat(${GRID_SIZE}, 1fr)`,
            gap: "4px",
            maxWidth: "352px",
            marginBottom: "4px",
          }}>
            <div />
            {colHeaders.map((h) => (
              <div key={h} style={{
                textAlign: "center",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                color: "var(--text-muted)",
              }}>
                {h}
              </div>
            ))}
          </div>
        )}

        {rowHeaders.map((rh, row) => (
          <div key={row} style={{
            display: "grid",
            gridTemplateColumns: showCoords ? `2rem repeat(${GRID_SIZE}, 1fr)` : `repeat(${GRID_SIZE}, 1fr)`,
            gap: "4px",
            maxWidth: showCoords ? "352px" : "320px",
            marginBottom: "4px",
          }}>
            {showCoords && (
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                color: "var(--text-muted)",
              }}>
                {rh}
              </div>
            )}
            {Array.from({ length: GRID_SIZE }, (_, col) => {
              const cell = row * GRID_SIZE + col;
              const state = cells[cell] || {};
              const classes = [
                "grid-cell",
                clickable && !state.isHit && !state.isMiss && !state.isPending ? "clickable" : "",
                state.isShip ? "ship" : "",
                state.isHit ? "hit" : "",
                state.isMiss ? "miss" : "",
                state.isSelected ? "selected" : "",
                state.isPending ? "pending" : "",
              ].filter(Boolean).join(" ");

              return (
                <div
                  key={cell}
                  className={classes}
                  onClick={() => {
                    if (clickable && onCellClick && !state.isHit && !state.isMiss && !state.isPending) {
                      onCellClick(cell);
                    }
                  }}
                  title={cellLabel(cell)}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
