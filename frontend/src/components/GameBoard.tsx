import { useState } from "react";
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
  showRadar?: boolean;
  highlight?: number | null;
}

export default function GameBoard({ cells, clickable, onCellClick, label, showCoords = true, showRadar = false, highlight }: Props) {
  const [hoveredCell, setHoveredCell] = useState<number | null>(null);
  const colHeaders = Array.from({ length: GRID_SIZE }, (_, i) => String.fromCharCode(65 + i));
  const rowHeaders = Array.from({ length: GRID_SIZE }, (_, i) => String(i + 1));

  return (
    <div className="animate-scale" style={{ position: "relative" }}>
      <div className="panel-header" style={{ justifyContent: "center" }}>
        <span className="dot" />
        {label}
        {hoveredCell !== null && (
          <span style={{ color: "var(--text-muted)", marginLeft: "auto" }}>
            [{cellLabel(hoveredCell)}]
          </span>
        )}
      </div>

      <div style={{ position: "relative", display: "inline-block" }}>
        {showRadar && <div className="radar-sweep" />}

        {showCoords && (
          <div style={{
            display: "grid",
            gridTemplateColumns: `1.5rem repeat(${GRID_SIZE}, var(--grid-cell-size))`,
            gap: "3px",
            marginBottom: "3px",
          }}>
            <div />
            {colHeaders.map((h) => (
              <div key={h} style={{
                textAlign: "center",
                fontFamily: "var(--font-mono)",
                fontSize: "0.65rem",
                color: "var(--cyan-dim)",
                letterSpacing: "0.1em",
              }}>
                {h}
              </div>
            ))}
          </div>
        )}

        {rowHeaders.map((rh, row) => (
          <div key={row} style={{
            display: "grid",
            gridTemplateColumns: showCoords
              ? `1.5rem repeat(${GRID_SIZE}, var(--grid-cell-size))`
              : `repeat(${GRID_SIZE}, var(--grid-cell-size))`,
            gap: "3px",
            marginBottom: "3px",
          }}>
            {showCoords && (
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--font-mono)",
                fontSize: "0.65rem",
                color: "var(--cyan-dim)",
              }}>
                {rh}
              </div>
            )}
            {Array.from({ length: GRID_SIZE }, (_, col) => {
              const cell = row * GRID_SIZE + col;
              const state = cells[cell] || {};
              const isHighlighted = highlight === cell;
              const classes = [
                "grid-cell",
                clickable && !state.isHit && !state.isMiss && !state.isPending ? "clickable" : "",
                state.isShip && !state.isHit ? "ship" : "",
                state.isHit ? "hit" : "",
                state.isMiss ? "miss" : "",
                state.isSelected ? "selected" : "",
                state.isPending ? "pending" : "",
                isHighlighted ? "shake" : "",
              ].filter(Boolean).join(" ");

              return (
                <div
                  key={cell}
                  className={classes}
                  onMouseEnter={() => setHoveredCell(cell)}
                  onMouseLeave={() => setHoveredCell(null)}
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

        {/* Grid border glow */}
        <div style={{
          position: "absolute",
          inset: "-2px",
          border: "1px solid rgba(6, 214, 224, 0.1)",
          borderRadius: "6px",
          pointerEvents: "none",
        }} />
      </div>
    </div>
  );
}
