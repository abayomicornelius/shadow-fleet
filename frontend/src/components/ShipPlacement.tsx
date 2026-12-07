import { useState } from "react";
import GameBoard from "./GameBoard";
import { SHIPS_PER_PLAYER, TOTAL_CELLS } from "../lib/contract";

interface Props {
  onConfirm: (positions: number[]) => void;
  loading: boolean;
}

export default function ShipPlacement({ onConfirm, loading }: Props) {
  const [selected, setSelected] = useState<number[]>([]);

  function toggleCell(cell: number) {
    setSelected((prev) => {
      if (prev.includes(cell)) return prev.filter((c) => c !== cell);
      if (prev.length >= SHIPS_PER_PLAYER) return prev;
      return [...prev, cell];
    });
  }

  const cells = Array.from({ length: TOTAL_CELLS }, (_, i) => ({
    isSelected: selected.includes(i),
  }));

  return (
    <div className="animate-in" style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "2rem 1rem",
    }}>
      <h2 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1.5rem",
        marginBottom: "0.5rem",
      }}>
        Deploy Your Fleet
      </h2>

      <p style={{
        color: "var(--text-secondary)",
        marginBottom: "0.5rem",
        textAlign: "center",
      }}>
        Select {SHIPS_PER_PLAYER} cells to place your ships. Your positions will be encrypted
        with FHE before submission — nobody else can see them.
      </p>

      <div style={{
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        marginBottom: "1.5rem",
      }}>
        <span className={`badge ${selected.length === SHIPS_PER_PLAYER ? "badge-green" : "badge-amber"}`}>
          {selected.length} / {SHIPS_PER_PLAYER} ships placed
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
          Clear
        </button>
        <button
          className="btn btn-primary"
          onClick={() => onConfirm(selected)}
          disabled={loading || selected.length !== SHIPS_PER_PLAYER}
        >
          {loading ? "Encrypting & Deploying..." : "Encrypt & Deploy Ships"}
        </button>
      </div>

      <div style={{
        marginTop: "2rem",
        padding: "1rem",
        background: "rgba(6,182,212,0.05)",
        border: "1px solid rgba(6,182,212,0.15)",
        borderRadius: "0.75rem",
        maxWidth: "400px",
        textAlign: "center",
      }}>
        <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", lineHeight: 1.5 }}>
          Your ship positions are encrypted client-side using FHE before being sent
          to the smart contract. The encrypted values can only be operated on
          homomorphically — no one, not even the blockchain validators, can see your grid.
        </p>
      </div>
    </div>
  );
}
