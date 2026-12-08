import { useEffect } from "react";
import { GameState, SHIPS_PER_PLAYER } from "../lib/contract";
import { Sound } from "../lib/sound";

interface Props {
  game: GameState;
  gameId: number;
  myAddress: string;
  onNewGame: () => void;
}

export default function GameOver({ game, gameId, myAddress, onNewGame }: Props) {
  const iWon = game.winner.toLowerCase() === myAddress.toLowerCase();
  const amPlayer1 = game.player1.toLowerCase() === myAddress.toLowerCase();
  const myHits = amPlayer1 ? game.p1Hits : game.p2Hits;
  const enemyHits = amPlayer1 ? game.p2Hits : game.p1Hits;

  useEffect(() => {
    if (iWon) Sound.victory();
    else Sound.defeat();
  }, []);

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
      {/* Victory/Defeat glow */}
      <div style={{
        position: "absolute",
        top: "10%",
        left: "50%",
        transform: "translateX(-50%)",
        width: "300px",
        height: "300px",
        borderRadius: "50%",
        background: iWon
          ? "radial-gradient(circle, rgba(91, 154, 91, 0.06), transparent 70%)"
          : "radial-gradient(circle, rgba(196, 69, 54, 0.06), transparent 70%)",
        pointerEvents: "none",
      }} />

      <div style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1rem",
        letterSpacing: "0.15em",
        color: iWon ? "var(--green)" : "var(--red)",
        marginBottom: "1rem",
        opacity: 0.6,
      }}>
        {iWon ? "///VICTORY///" : "///DEFEAT///"}
      </div>

      <h2 className="title-glitch" data-text={iWon ? "VICTORY" : "DEFEAT"} style={{
        fontFamily: "var(--font-mono)",
        fontSize: "clamp(2rem, 5vw, 3.5rem)",
        fontWeight: 700,
        letterSpacing: "0.1em",
        color: iWon ? "var(--green)" : "var(--red)",
        textShadow: iWon
          ? "0 0 30px var(--green-glow)"
          : "0 0 30px var(--red-glow)",
        marginBottom: "0.75rem",
      }}>
        {iWon ? "VICTORY" : "DEFEAT"}
      </h2>

      <p style={{
        color: "var(--text-secondary)",
        fontSize: "1rem",
        maxWidth: "420px",
        marginBottom: "2rem",
        lineHeight: 1.6,
      }}>
        {iWon
          ? "All enemy ships destroyed. Your fleet dominates the encrypted waters."
          : "Your fleet has been sunk. The enemy's cryptographic advantage was decisive."}
      </p>

      {/* Stats panel */}
      <div className="panel" style={{
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        gap: "1.5rem",
        padding: "1.5rem 2rem",
        maxWidth: "380px",
        width: "100%",
        marginBottom: "2rem",
        alignItems: "center",
      }}>
        <div className="hud-stat">
          <span className="hud-stat-label" style={{ color: "var(--teal)" }}>YOUR HITS</span>
          <span className="hud-stat-value" style={{
            color: iWon ? "var(--green)" : "var(--text-primary)",
          }}>
            {myHits}
          </span>
          <div className="hud-bar" style={{ width: "60px" }}>
            <div className="hud-bar-fill" style={{
              width: `${(myHits / SHIPS_PER_PLAYER) * 100}%`,
              background: "var(--teal)",
            }} />
          </div>
        </div>

        <div style={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.7rem",
          color: "var(--text-muted)",
          letterSpacing: "0.1em",
        }}>
          VS
        </div>

        <div className="hud-stat">
          <span className="hud-stat-label" style={{ color: "var(--red)" }}>ENEMY HITS</span>
          <span className="hud-stat-value" style={{
            color: !iWon ? "var(--red)" : "var(--text-primary)",
          }}>
            {enemyHits}
          </span>
          <div className="hud-bar" style={{ width: "60px" }}>
            <div className="hud-bar-fill" style={{
              width: `${(enemyHits / SHIPS_PER_PLAYER) * 100}%`,
              background: "var(--red)",
            }} />
          </div>
        </div>
      </div>

      <button
        className="btn btn-primary btn-lg"
        onClick={() => { Sound.gameStart(); onNewGame(); }}
      >
        NEW ENGAGEMENT
      </button>

      <p style={{
        marginTop: "1.25rem",
        color: "var(--text-muted)",
        fontSize: "0.72rem",
        fontFamily: "var(--font-mono)",
        letterSpacing: "0.05em",
      }}>
        GAME #{gameId} — ALL MOVES CRYPTOGRAPHICALLY VERIFIED
      </p>
    </div>
  );
}
