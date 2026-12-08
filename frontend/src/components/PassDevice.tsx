import { useState, useEffect } from "react";
import { Sound } from "../lib/sound";

interface Props {
  targetPlayer: 1 | 2;
  context: "place" | "battle";
  lastShotResult?: { player: number; cell: number; isHit: boolean } | null;
  onReady: () => void;
}

export default function PassDevice({ targetPlayer, context, lastShotResult, onReady }: Props) {
  const [countdown, setCountdown] = useState(3);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Sound.encrypt();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (countdown <= 0) {
      onReady();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 600);
    return () => clearTimeout(t);
  }, [ready, countdown]);

  return (
    <div className="animate-in" style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      flex: 1,
      padding: "2rem 1rem",
      textAlign: "center",
      position: "relative",
      zIndex: 2,
      minHeight: "60vh",
    }}>
      {/* Shield icon */}
      <div style={{
        width: "120px",
        height: "120px",
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(201, 168, 76, 0.08), transparent 70%)",
        border: "2px solid rgba(201, 168, 76, 0.2)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "2rem",
        fontFamily: "var(--font-mono)",
        fontSize: "0.85rem",
        fontWeight: 700,
        letterSpacing: "0.1em",
        color: "var(--brass)",
        animation: "pulse 2s ease-in-out infinite",
      }}>
        {context === "place" ? "ENCRYPT" : "ROTATE"}
      </div>

      <h2 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1.8rem",
        fontWeight: 700,
        color: "var(--brass)",
        textShadow: "0 0 15px var(--brass-glow)",
        letterSpacing: "0.08em",
        marginBottom: "0.5rem",
      }}>
        PASS DEVICE TO
      </h2>

      <div style={{
        fontFamily: "var(--font-mono)",
        fontSize: "2.5rem",
        fontWeight: 700,
        color: targetPlayer === 1 ? "var(--teal)" : "var(--green)",
        textShadow: `0 0 20px ${targetPlayer === 1 ? "var(--teal-glow)" : "rgba(91, 154, 91, 0.3)"}`,
        letterSpacing: "0.1em",
        marginBottom: "1.5rem",
      }}>
        PLAYER {targetPlayer}
      </div>

      <p style={{
        fontFamily: "var(--font-mono)",
        fontSize: "0.75rem",
        color: "var(--text-muted)",
        letterSpacing: "0.08em",
        marginBottom: "1rem",
        maxWidth: "400px",
      }}>
        {context === "place"
          ? "Hand the device over — do not look at the screen while they deploy ships."
          : "The other player's fleet positions are encrypted. Hand over for their turn."}
      </p>

      {/* Last shot feedback (only show during battle passes) */}
      {lastShotResult && (
        <div className="panel" style={{
          padding: "0.75rem 1.5rem",
          marginBottom: "1.5rem",
          border: `1px solid ${lastShotResult.isHit ? "rgba(100, 220, 100, 0.3)" : "rgba(100, 100, 150, 0.2)"}`,
        }}>
          <span style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            color: lastShotResult.isHit ? "var(--green)" : "var(--text-muted)",
          }}>
            Player {lastShotResult.player}'s shot: {lastShotResult.isHit ? ">> HIT" : "-- MISS"}
          </span>
        </div>
      )}

      {/* Warning panel */}
      <div className="panel" style={{
        padding: "1rem 1.5rem",
        marginBottom: "2rem",
        maxWidth: "420px",
        border: "1px solid rgba(240, 80, 80, 0.2)",
        background: "rgba(240, 80, 80, 0.03)",
      }}>
        <div style={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.65rem",
          color: "var(--red)",
          letterSpacing: "0.12em",
          marginBottom: "0.4rem",
        }}>
          CLASSIFIED
        </div>
        <p style={{
          fontSize: "0.78rem",
          color: "var(--text-secondary)",
          lineHeight: 1.5,
        }}>
          Only Player {targetPlayer} should see the next screen.
          Ship positions are confidential — just like FHE on-chain.
        </p>
      </div>

      {!ready ? (
        <button
          className="btn btn-primary btn-lg"
          onClick={() => {
            Sound.click();
            setReady(true);
          }}
          style={{ minWidth: "240px" }}
        >
          PLAYER {targetPlayer} — I'M READY
        </button>
      ) : (
        <div style={{
          fontFamily: "var(--font-mono)",
          fontSize: "4rem",
          fontWeight: 700,
          color: "var(--teal)",
          textShadow: "0 0 25px var(--teal-glow)",
          animation: "pulse 0.6s ease-in-out infinite",
        }}>
          {countdown}
        </div>
      )}
    </div>
  );
}
