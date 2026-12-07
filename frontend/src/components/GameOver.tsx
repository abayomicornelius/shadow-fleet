import { GameState, SHIPS_PER_PLAYER } from "../lib/contract";

interface Props {
  game: GameState;
  gameId: number;
  myAddress: string;
  onNewGame: () => void;
}

export default function GameOver({ game, gameId, myAddress, onNewGame }: Props) {
  const iWon = game.winner.toLowerCase() === myAddress.toLowerCase();
  const amPlayer1 = game.player1.toLowerCase() === myAddress.toLowerCase();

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
        fontSize: "4rem",
        marginBottom: "1rem",
      }}>
        {iWon ? "🏆" : "💀"}
      </div>

      <h2 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "2rem",
        color: iWon ? "var(--green)" : "var(--red)",
        marginBottom: "0.5rem",
      }}>
        {iWon ? "VICTORY" : "DEFEAT"}
      </h2>

      <p style={{
        color: "var(--text-secondary)",
        fontSize: "1rem",
        marginBottom: "2rem",
      }}>
        {iWon
          ? "All enemy ships have been sunk. Your fleet dominates the encrypted waters."
          : "Your fleet has been destroyed. The enemy's cryptographic advantage was too strong."}
      </p>

      <div className="card" style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "1rem",
        padding: "1.5rem",
        maxWidth: "360px",
        width: "100%",
        marginBottom: "2rem",
      }}>
        <div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", fontFamily: "var(--font-mono)" }}>
            YOUR HITS
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "1.5rem", fontWeight: 700 }}>
            {amPlayer1 ? game.p1Hits : game.p2Hits}/{SHIPS_PER_PLAYER}
          </div>
        </div>
        <div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", fontFamily: "var(--font-mono)" }}>
            ENEMY HITS
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "1.5rem", fontWeight: 700 }}>
            {amPlayer1 ? game.p2Hits : game.p1Hits}/{SHIPS_PER_PLAYER}
          </div>
        </div>
      </div>

      <button className="btn btn-primary" onClick={onNewGame} style={{ minWidth: "200px" }}>
        New Game
      </button>

      <p style={{
        marginTop: "1.5rem",
        color: "var(--text-muted)",
        fontSize: "0.8rem",
      }}>
        Game #{gameId} — all moves are verifiable on-chain
      </p>
    </div>
  );
}
