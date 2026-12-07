import { useState } from "react";

interface Props {
  onJoin: (gameId: number) => void;
  onClose: () => void;
  loading: boolean;
}

export default function JoinGameModal({ onJoin, onClose, loading }: Props) {
  const [gameId, setGameId] = useState("");

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(2, 10, 20, 0.9)",
      backdropFilter: "blur(8px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 50,
      padding: "1rem",
    }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="panel animate-scale" style={{
        maxWidth: "380px",
        width: "100%",
        padding: "2rem",
        textAlign: "center",
      }}>
        <h3 style={{
          fontFamily: "var(--font-mono)",
          fontSize: "1.1rem",
          marginBottom: "0.75rem",
          letterSpacing: "0.08em",
        }}>
          JOIN ENGAGEMENT
        </h3>

        <p style={{
          color: "var(--text-secondary)",
          fontSize: "0.85rem",
          marginBottom: "1.5rem",
        }}>
          Enter the game ID shared by your opponent.
        </p>

        <input
          type="number"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
          placeholder="GAME ID"
          style={{
            width: "100%",
            padding: "0.85rem 1rem",
            background: "rgba(5, 20, 40, 0.8)",
            border: "1px solid var(--border)",
            borderRadius: "0.5rem",
            color: "var(--cyan)",
            fontFamily: "var(--font-mono)",
            fontSize: "1.5rem",
            textAlign: "center",
            marginBottom: "1.5rem",
            outline: "none",
            transition: "border-color 0.2s",
          }}
          onFocus={(e) => e.target.style.borderColor = "var(--cyan)"}
          onBlur={(e) => e.target.style.borderColor = "var(--border)"}
        />

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>
            CANCEL
          </button>
          <button
            className="btn btn-primary"
            onClick={() => onJoin(Number(gameId))}
            disabled={loading || !gameId}
            style={{ flex: 1 }}
          >
            {loading ? "JOINING..." : "⚓ JOIN"}
          </button>
        </div>
      </div>
    </div>
  );
}
