interface Props {
  onCreateGame: () => void;
  onJoinGame: () => void;
  connected: boolean;
}

export default function HeroLanding({ onCreateGame, onJoinGame, connected }: Props) {
  return (
    <div className="animate-in" style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      flex: 1,
      padding: "3rem 1rem",
      textAlign: "center",
    }}>
      <div style={{
        width: "96px",
        height: "96px",
        borderRadius: "50%",
        background: "linear-gradient(135deg, rgba(6,182,212,0.15), rgba(245,158,11,0.15))",
        border: "2px solid var(--border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "2rem",
      }}>
        <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
          <path d="M12 42 L32 18 L52 42 Z" stroke="#06b6d4" strokeWidth="3" strokeLinejoin="round" />
          <line x1="20" y1="42" x2="44" y2="42" stroke="#06b6d4" strokeWidth="3" />
          <circle cx="32" cy="32" r="4" fill="#f59e0b" />
          <path d="M6 48 Q32 56 58 48" stroke="#334155" strokeWidth="2" fill="none" />
        </svg>
      </div>

      <h2 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "clamp(2rem, 5vw, 3.5rem)",
        fontWeight: 700,
        lineHeight: 1.1,
        marginBottom: "1rem",
      }}>
        SHADOW<span style={{ color: "var(--cyan)" }}>FLEET</span>
      </h2>

      <p style={{
        color: "var(--text-secondary)",
        fontSize: "1.15rem",
        maxWidth: "540px",
        lineHeight: 1.6,
        marginBottom: "0.75rem",
      }}>
        Naval combat where the fog of war is <strong style={{ color: "var(--cyan)" }}>cryptographic</strong>.
      </p>

      <p style={{
        color: "var(--text-muted)",
        fontSize: "0.9rem",
        maxWidth: "480px",
        lineHeight: 1.6,
        marginBottom: "2.5rem",
      }}>
        Place your ships on an encrypted grid. Neither your opponent, nor the blockchain itself,
        can see where they are. Hits and misses are computed on encrypted data using
        fully homomorphic encryption (FHE) — only the boolean result is ever revealed.
      </p>

      <div style={{
        display: "flex",
        gap: "1rem",
        flexWrap: "wrap",
        justifyContent: "center",
        marginBottom: "3rem",
      }}>
        <button
          className="btn btn-primary"
          onClick={onCreateGame}
          disabled={!connected}
          style={{ minWidth: "180px" }}
        >
          Create Game
        </button>
        <button
          className="btn btn-secondary"
          onClick={onJoinGame}
          disabled={!connected}
          style={{ minWidth: "180px" }}
        >
          Join Game
        </button>
      </div>

      {!connected && (
        <p style={{ color: "var(--amber)", fontSize: "0.85rem" }}>
          Connect your wallet to start playing
        </p>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "1rem",
        maxWidth: "720px",
        width: "100%",
        marginTop: "1rem",
      }}>
        {[
          { icon: "🔐", title: "FHE-Encrypted", desc: "Ship positions stay encrypted on-chain — nobody can peek" },
          { icon: "⚔️", title: "Provably Fair", desc: "Hits computed on encrypted data with verified decryption" },
          { icon: "⛓️", title: "Fully On-Chain", desc: "Every move, every shot, every result — trustlessly verifiable" },
        ].map((f) => (
          <div key={f.title} className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>{f.icon}</div>
            <h4 style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.85rem",
              color: "var(--cyan)",
              marginBottom: "0.5rem",
            }}>
              {f.title}
            </h4>
            <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", lineHeight: 1.5 }}>
              {f.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
