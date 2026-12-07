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
      background: "rgba(2, 6, 23, 0.85)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 50,
      padding: "1rem",
    }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="card animate-in" style={{
        maxWidth: "400px",
        width: "100%",
        padding: "2rem",
        textAlign: "center",
      }}>
        <h3 style={{
          fontFamily: "var(--font-mono)",
          fontSize: "1.25rem",
          marginBottom: "1rem",
        }}>
          Join Game
        </h3>

        <p style={{
          color: "var(--text-secondary)",
          fontSize: "0.9rem",
          marginBottom: "1.5rem",
        }}>
          Enter the game ID shared by your opponent.
        </p>

        <input
          type="number"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
          placeholder="Game ID"
          style={{
            width: "100%",
            padding: "0.75rem 1rem",
            background: "var(--bg-cell)",
            border: "2px solid var(--border)",
            borderRadius: "0.75rem",
            color: "var(--text-primary)",
            fontFamily: "var(--font-mono)",
            fontSize: "1.25rem",
            textAlign: "center",
            marginBottom: "1.5rem",
          }}
        />

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={() => onJoin(Number(gameId))}
            disabled={loading || !gameId}
            style={{ flex: 1 }}
          >
            {loading ? "Joining..." : "Join"}
          </button>
        </div>
      </div>
    </div>
  );
}
