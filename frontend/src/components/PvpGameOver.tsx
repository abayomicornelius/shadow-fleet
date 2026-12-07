import { useEffect } from "react";
import { Sound } from "../lib/sound";

interface Props {
  winner: 1 | 2;
  stats: {
    p1Shots: number;
    p2Shots: number;
    p1Hits: number;
    p2Hits: number;
    p1Accuracy: number;
    p2Accuracy: number;
    turns: number;
    timeMs: number;
  };
  onRematch: () => void;
  onBackToMenu: () => void;
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export default function PvpGameOver({ winner, stats, onRematch, onBackToMenu }: Props) {
  useEffect(() => {
    Sound.victory();
  }, []);

  return (
    <div className="animate-in" style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "2rem 1rem",
      textAlign: "center",
      position: "relative",
      zIndex: 2,
      maxWidth: "600px",
      margin: "0 auto",
    }}>
      <div style={{ fontSize: "4rem", marginBottom: "0.5rem" }}>⚓</div>

      <h2 className="title-glitch" data-text={`PLAYER ${winner} WINS`} style={{
        fontFamily: "var(--font-mono)",
        fontSize: "2rem",
        fontWeight: 700,
        letterSpacing: "0.08em",
        color: winner === 1 ? "var(--cyan)" : "var(--green)",
        textShadow: `0 0 25px ${winner === 1 ? "var(--cyan-glow)" : "var(--green-glow)"}`,
        marginBottom: "0.5rem",
      }}>
        PLAYER {winner} WINS
      </h2>

      <p style={{
        fontFamily: "var(--font-mono)",
        fontSize: "0.8rem",
        color: "var(--text-muted)",
        marginBottom: "2rem",
      }}>
        All enemy vessels sunk in {stats.turns} turns · {formatTime(stats.timeMs)}
      </p>

      {/* Comparative stats */}
      <div className="panel" style={{ width: "100%", padding: "1.25rem", marginBottom: "1.5rem" }}>
        <div className="panel-header" style={{ justifyContent: "center" }}>
          <span className="dot" />
          BATTLE REPORT
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: "0.5rem", alignItems: "center" }}>
          {/* Headers */}
          <StatLabel color="var(--cyan)">PLAYER 1</StatLabel>
          <div />
          <StatLabel color="var(--green)">PLAYER 2</StatLabel>

          {/* Shots */}
          <StatVal value={stats.p1Shots} winner={winner === 1} />
          <StatMid>SHOTS</StatMid>
          <StatVal value={stats.p2Shots} winner={winner === 2} />

          {/* Hits */}
          <StatVal value={stats.p1Hits} winner={winner === 1} />
          <StatMid>HITS</StatMid>
          <StatVal value={stats.p2Hits} winner={winner === 2} />

          {/* Accuracy */}
          <StatVal value={`${stats.p1Accuracy}%`} winner={winner === 1} />
          <StatMid>ACCURACY</StatMid>
          <StatVal value={`${stats.p2Accuracy}%`} winner={winner === 2} />
        </div>
      </div>

      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center" }}>
        <button className="btn btn-primary btn-lg" onClick={() => { Sound.gameStart(); onRematch(); }}>
          ⚔️ REMATCH
        </button>
        <button className="btn btn-secondary" onClick={onBackToMenu}>
          ⚓ MENU
        </button>
      </div>
    </div>
  );
}

function StatLabel({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div style={{
      fontFamily: "var(--font-mono)",
      fontSize: "0.7rem",
      fontWeight: 700,
      color,
      letterSpacing: "0.1em",
      paddingBottom: "0.5rem",
      textAlign: "center",
    }}>
      {children}
    </div>
  );
}

function StatMid({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontFamily: "var(--font-mono)",
      fontSize: "0.55rem",
      color: "var(--text-muted)",
      letterSpacing: "0.1em",
      textAlign: "center",
      padding: "0 0.75rem",
    }}>
      {children}
    </div>
  );
}

function StatVal({ value, winner }: { value: number | string; winner: boolean }) {
  return (
    <div style={{
      fontFamily: "var(--font-mono)",
      fontSize: "1.3rem",
      fontWeight: 700,
      color: winner ? "var(--amber)" : "var(--text-primary)",
      textAlign: "center",
    }}>
      {value}
    </div>
  );
}
