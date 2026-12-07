interface Props {
  gameId: number;
  phase: string;
  opponentJoined: boolean;
  opponentPlaced: boolean;
}

export default function WaitingRoom({ gameId, phase, opponentJoined, opponentPlaced }: Props) {
  return (
    <div className="animate-in" style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "3rem 1rem",
      textAlign: "center",
    }}>
      <div style={{
        width: "64px",
        height: "64px",
        borderRadius: "50%",
        border: "3px solid var(--border)",
        borderTopColor: "var(--cyan)",
        animation: "spin 1s linear infinite",
        marginBottom: "1.5rem",
      }} />

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <h3 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1.25rem",
        marginBottom: "0.75rem",
      }}>
        {!opponentJoined ? "Waiting for Opponent" : "Waiting for Ships"}
      </h3>

      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem", maxWidth: "400px" }}>
        {!opponentJoined
          ? "Share this game ID with a friend to start the battle."
          : "Your opponent is still placing their ships on the encrypted grid."}
      </p>

      <div className="card" style={{
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        padding: "1rem 1.5rem",
      }}>
        <span style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
          GAME ID
        </span>
        <span style={{
          fontFamily: "var(--font-mono)",
          fontSize: "2rem",
          fontWeight: 700,
          color: "var(--cyan)",
        }}>
          #{gameId}
        </span>
      </div>

      <div style={{
        marginTop: "2rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
      }}>
        <StatusStep done={true} label="Game created" />
        <StatusStep done={opponentJoined} label="Opponent joined" />
        <StatusStep done={opponentPlaced} label="All ships deployed" />
      </div>
    </div>
  );
}

function StatusStep({ done, label }: { done: boolean; label: string }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: "0.75rem",
      color: done ? "var(--green)" : "var(--text-muted)",
      fontFamily: "var(--font-mono)",
      fontSize: "0.85rem",
    }}>
      <span style={{
        width: "20px",
        height: "20px",
        borderRadius: "50%",
        border: `2px solid ${done ? "var(--green)" : "var(--border)"}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.7rem",
      }}>
        {done ? "✓" : ""}
      </span>
      {label}
    </div>
  );
}
