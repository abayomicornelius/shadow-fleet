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
      position: "relative",
      zIndex: 2,
    }}>
      {/* Sonar animation */}
      <div style={{
        width: "80px",
        height: "80px",
        borderRadius: "50%",
        border: "2px solid var(--brass-dim)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "1.5rem",
        position: "relative",
      }}>
        <div style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          animation: "sonar 2s ease-out infinite",
        }} />
        <div style={{
          width: "12px",
          height: "12px",
          borderRadius: "50%",
          background: "var(--teal)",
          boxShadow: "0 0 10px var(--teal-glow)",
          animation: "blink 1.5s infinite",
        }} />
      </div>

      <h3 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1.15rem",
        marginBottom: "0.75rem",
        letterSpacing: "0.08em",
      }}>
        {!opponentJoined ? "SCANNING FOR OPPONENT" : "AWAITING DEPLOYMENT"}
      </h3>

      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem", maxWidth: "380px", fontSize: "0.9rem" }}>
        {!opponentJoined
          ? "Share this game ID with a friend to start the battle."
          : "Your opponent is still placing their ships on the encrypted grid."}
      </p>

      {/* Game ID display */}
      <div className="panel" style={{
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        padding: "1rem 1.75rem",
      }}>
        <span className="panel-header" style={{ margin: 0 }}>
          <span className="dot" />
          GAME ID
        </span>
        <span style={{
          fontFamily: "var(--font-mono)",
          fontSize: "2rem",
          fontWeight: 700,
          color: "var(--teal)",
          textShadow: "0 0 12px var(--teal-glow)",
        }}>
          #{gameId}
        </span>
      </div>

      {/* Status steps */}
      <div style={{
        marginTop: "2rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.6rem",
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
      fontSize: "0.8rem",
      letterSpacing: "0.03em",
    }}>
      <span style={{
        width: "22px",
        height: "22px",
        borderRadius: "50%",
        border: `2px solid ${done ? "var(--green)" : "var(--border)"}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "0.65rem",
        boxShadow: done ? "0 0 8px var(--green-glow)" : "none",
        transition: "all 0.3s",
      }}>
        {done ? "✓" : ""}
      </span>
      {label}
    </div>
  );
}
