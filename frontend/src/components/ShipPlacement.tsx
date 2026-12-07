import { useState } from "react";
import GameBoard from "./GameBoard";
import FHEVisual from "./FHEVisual";
import { SHIPS_PER_PLAYER, TOTAL_CELLS } from "../lib/contract";
import { Sound } from "../lib/sound";

interface Props {
  onConfirm: (positions: number[]) => void;
  loading: boolean;
}

export default function ShipPlacement({ onConfirm, loading }: Props) {
  const [selected, setSelected] = useState<number[]>([]);

  function toggleCell(cell: number) {
    setSelected((prev) => {
      if (prev.includes(cell)) {
        return prev.filter((c) => c !== cell);
      }
      if (prev.length >= SHIPS_PER_PLAYER) return prev;
      Sound.place();
      return [...prev, cell];
    });
  }

  const cells = Array.from({ length: TOTAL_CELLS }, (_, i) => ({
    isSelected: selected.includes(i),
  }));

  const ready = selected.length === SHIPS_PER_PLAYER;

  return (
    <div className="animate-in" style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "2rem 1rem",
      position: "relative",
      zIndex: 2,
    }}>
      <h2 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1.4rem",
        marginBottom: "0.5rem",
        letterSpacing: "0.05em",
      }}>
        ⚓ DEPLOY YOUR FLEET
      </h2>

      <p style={{
        color: "var(--text-secondary)",
        marginBottom: "0.75rem",
        textAlign: "center",
        fontSize: "0.9rem",
        maxWidth: "420px",
      }}>
        Select {SHIPS_PER_PLAYER} cells. Positions will be encrypted with FHE before submission.
      </p>

      {/* Ship counter */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        marginBottom: "1.5rem",
      }}>
        <div style={{
          display: "flex",
          gap: "4px",
        }}>
          {Array.from({ length: SHIPS_PER_PLAYER }, (_, i) => (
            <div key={i} style={{
              width: "28px",
              height: "8px",
              borderRadius: "2px",
              background: i < selected.length
                ? "var(--cyan)"
                : "rgba(26, 48, 80, 0.5)",
              boxShadow: i < selected.length
                ? "0 0 8px var(--cyan-glow)"
                : "none",
              transition: "all 0.2s",
            }} />
          ))}
        </div>
        <span style={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.75rem",
          color: ready ? "var(--green)" : "var(--text-muted)",
        }}>
          {selected.length}/{SHIPS_PER_PLAYER}
        </span>
      </div>

      <GameBoard
        cells={cells}
        clickable={!loading}
        onCellClick={toggleCell}
        label="Your Grid"
      />

      <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem" }}>
        <button
          className="btn btn-secondary"
          onClick={() => setSelected([])}
          disabled={loading || selected.length === 0}
        >
          CLEAR
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            Sound.encrypt();
            onConfirm(selected);
          }}
          disabled={loading || !ready}
        >
          {loading ? "ENCRYPTING..." : "🔐 ENCRYPT & DEPLOY"}
        </button>
      </div>

      {/* FHE encryption visual */}
      <div style={{ marginTop: "1.5rem" }}>
        <FHEVisual active={loading} width={300} height={60} />
      </div>

      {/* Info panel */}
      <div className="panel" style={{
        marginTop: "1.5rem",
        maxWidth: "380px",
        textAlign: "center",
        padding: "1rem",
      }}>
        <div className="panel-header" style={{ justifyContent: "center" }}>
          <span className="dot" />
          ENCRYPTION PROTOCOL
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", lineHeight: 1.6 }}>
          Ship coordinates are encrypted client-side using <strong style={{ color: "var(--cyan)" }}>fhEVM</strong> before
          on-chain submission. The encrypted values support homomorphic operations —
          hit detection runs entirely on ciphertext. No one, including validators, can see your grid.
        </p>
      </div>
    </div>
  );
}
