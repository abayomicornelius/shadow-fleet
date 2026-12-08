import { useEffect, useState } from "react";
import { Sound } from "../lib/sound";
import { IconLock, IconAnchor, IconTarget, IconBolt, IconFire, IconGift, IconShip, IconBook, IconTrophy, IconChain, IconSkull } from "../lib/icons";

interface Props {
  onCreateGame: () => void;
  onJoinGame: () => void;
  onLocalPvp?: () => void;
  onHowToPlay?: () => void;
  onHighScores?: () => void;
  connected: boolean;
  isDemo?: boolean;
}

export default function HeroLanding({ onCreateGame, onJoinGame, onLocalPvp, onHowToPlay, onHighScores, connected, isDemo }: Props) {
  const [typedText, setTypedText] = useState("");
  const fullText = "ENCRYPTED NAVAL WARFARE";

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i <= fullText.length) {
        setTypedText(fullText.slice(0, i));
        i++;
      } else {
        clearInterval(timer);
      }
    }, 50);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      flex: 1,
      padding: "2rem 1rem",
      textAlign: "center",
      position: "relative",
      zIndex: 2,
    }}>
      {/* Sonar ping icon */}
      <div className="float" style={{
        width: "96px",
        height: "96px",
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(201, 168, 76, 0.08), transparent 70%)",
        border: "1.5px solid rgba(201, 168, 76, 0.2)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: "2rem",
        position: "relative",
      }}>
        <div style={{
          position: "absolute",
          inset: "-8px",
          borderRadius: "50%",
          border: "1px solid rgba(201, 168, 76, 0.08)",
          animation: "sonar 3s ease-out infinite",
        }} />
        <svg width="44" height="44" viewBox="0 0 64 64" fill="none">
          <path d="M12 44 L32 16 L52 44 Z" stroke="#c9a84c" strokeWidth="2.5" strokeLinejoin="round" fill="rgba(201,168,76,0.06)" />
          <line x1="20" y1="44" x2="44" y2="44" stroke="#c9a84c" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="4" fill="#3d9b8f" style={{ filter: "drop-shadow(0 0 5px rgba(61,155,143,0.4))" }} />
          <path d="M6 50 Q32 58 58 50" stroke="rgba(201,168,76,0.2)" strokeWidth="1.5" fill="none" />
        </svg>
      </div>

      {/* Title */}
      <h1 className="title-glitch" data-text="SHADOWFLEET" style={{
        fontFamily: "var(--font-mono)",
        fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
        fontWeight: 700,
        lineHeight: 1,
        marginBottom: "0.75rem",
        letterSpacing: "0.06em",
      }}>
        SHADOW<span className="glow-pulse" style={{ color: "var(--brass)" }}>FLEET</span>
      </h1>

      {/* Typed subtitle */}
      <div style={{
        fontFamily: "var(--font-mono)",
        fontSize: "0.85rem",
        color: "var(--brass-dim)",
        letterSpacing: "0.2em",
        marginBottom: "1.5rem",
        height: "1.2em",
      }}>
        {typedText}<span style={{ opacity: typedText.length < fullText.length ? 1 : 0, animation: "blink 1s infinite" }}>_</span>
      </div>

      <p style={{
        color: "var(--text-secondary)",
        fontSize: "1.05rem",
        maxWidth: "520px",
        lineHeight: 1.7,
        marginBottom: "0.5rem",
      }}>
        Naval combat where the fog of war is <strong style={{ color: "var(--teal)" }}>cryptographic</strong>.
        Powered by <strong style={{ color: "var(--brass)" }}>Fully Homomorphic Encryption</strong>.
      </p>

      <p style={{
        color: "var(--text-muted)",
        fontSize: "0.85rem",
        maxWidth: "460px",
        lineHeight: 1.6,
        marginBottom: "2rem",
      }}>
        Place ships on an encrypted grid. Neither your opponent nor the blockchain can see them.
        Hits are computed on ciphertext — only the boolean result is ever revealed.
      </p>

      {/* Action buttons */}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center", marginBottom: "1rem" }}>
        <button className="btn btn-primary btn-lg" onClick={() => { Sound.gameStart(); onCreateGame(); }} disabled={!connected && !isDemo}>
          {isDemo ? (
            <><IconShip size={18} /> SOLO CAMPAIGN</>
          ) : (
            <><IconAnchor size={18} /> CREATE GAME</>
          )}
        </button>
        {isDemo && onLocalPvp && (
          <button className="btn btn-secondary btn-lg" onClick={() => { Sound.gameStart(); onLocalPvp(); }}
            style={{ borderColor: "rgba(91, 154, 91, 0.4)", color: "var(--green)" }}>
            <IconCrosshairSmall /> 2 PLAYER PVP
          </button>
        )}
        {!isDemo && (
          <button className="btn btn-secondary btn-lg" onClick={() => { Sound.click(); onJoinGame(); }} disabled={!connected}>
            JOIN GAME
          </button>
        )}
      </div>

      {/* Secondary buttons */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center", marginBottom: "2.5rem" }}>
        {onHowToPlay && (
          <button className="btn btn-secondary" onClick={() => { Sound.click(); onHowToPlay(); }}
            style={{ padding: "0.5rem 1rem", fontSize: "0.75rem" }}>
            <IconBook size={14} /> <span style={{ marginLeft: "0.25rem" }}>HOW TO PLAY</span>
          </button>
        )}
        {onHighScores && (
          <button className="btn btn-secondary" onClick={() => { Sound.click(); onHighScores(); }}
            style={{ padding: "0.5rem 1rem", fontSize: "0.75rem" }}>
            <IconTrophy size={14} /> <span style={{ marginLeft: "0.25rem" }}>HIGH SCORES</span>
          </button>
        )}
      </div>

      {!connected && !isDemo && (
        <p style={{
          color: "var(--brass)",
          fontSize: "0.8rem",
          fontFamily: "var(--font-mono)",
          letterSpacing: "0.05em",
          marginBottom: "1.5rem",
        }}>
          CONNECT WALLET TO ENGAGE
        </p>
      )}

      {/* Top feature row */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "0.75rem",
        maxWidth: "740px",
        width: "100%",
        marginBottom: "0.75rem",
      }}>
        {[
          { icon: <IconLock size={22} />, title: "FHE-ENCRYPTED", desc: "Ship positions encrypted with fully homomorphic encryption — invisible to everyone including validators", color: "var(--teal)" },
          { icon: <IconShip size={22} />, title: "INFINITE CAMPAIGN", desc: "Endless roguelike progression with escalating AI, tactical upgrades, and boss encounters every 5 rounds", color: "var(--brass)" },
          { icon: <IconChain size={22} />, title: "PROVABLY FAIR", desc: "Hit detection computed on ciphertext with cryptographic proof — no trusted server, no hidden state", color: "var(--green)" },
        ].map((f) => (
          <div key={f.title} className="panel animate-up" style={{ textAlign: "center", padding: "1rem" }}>
            <div style={{ color: f.color, marginBottom: "0.5rem" }}>{f.icon}</div>
            <h4 style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", color: f.color, marginBottom: "0.4rem", letterSpacing: "0.1em" }}>
              {f.title}
            </h4>
            <p style={{ color: "var(--text-muted)", fontSize: "0.72rem", lineHeight: 1.5 }}>{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Bottom feature row */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
        gap: "0.75rem",
        maxWidth: "740px",
        width: "100%",
        marginBottom: "1.5rem",
      }}>
        {[
          { icon: <IconTarget size={20} />, title: "12 UPGRADES", desc: "Roguelike tactical picks — Chain Reaction, Time Warp, Ghost Fleet, and more", color: "var(--teal)" },
          { icon: <IconSkull size={20} />, title: "BOSS BATTLES", desc: "Dreadnought, Twin Admirals, The Phantom, Leviathan — each with unique mechanics", color: "var(--red)" },
          { icon: <IconFire size={20} />, title: "COMBO SYSTEM", desc: "Consecutive hits build multipliers for massive score chains", color: "var(--brass)" },
          { icon: <IconGift size={20} />, title: "POWER-UPS", desc: "Hidden grid cells grant extra shots, shields, scans, and repair kits", color: "var(--green)" },
        ].map((f) => (
          <div key={f.title} className="panel animate-up" style={{ textAlign: "center", padding: "0.75rem" }}>
            <div style={{ color: f.color, marginBottom: "0.4rem" }}>{f.icon}</div>
            <h4 style={{ fontFamily: "var(--font-mono)", fontSize: "0.55rem", color: f.color, marginBottom: "0.3rem", letterSpacing: "0.08em" }}>
              {f.title}
            </h4>
            <p style={{ color: "var(--text-muted)", fontSize: "0.65rem", lineHeight: 1.4 }}>{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Tech badges */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center" }}>
        {["Zama fhEVM", "Solidity", "Sepolia", "React", "FHE"].map((t) => (
          <span key={t} style={{
            padding: "0.2rem 0.6rem",
            borderRadius: "0.25rem",
            background: "rgba(61, 155, 143, 0.04)",
            border: "1px solid rgba(61, 155, 143, 0.12)",
            fontFamily: "var(--font-mono)",
            fontSize: "0.65rem",
            color: "var(--text-muted)",
            letterSpacing: "0.05em",
          }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function IconCrosshairSmall() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block", verticalAlign: "middle" }}>
      <circle cx="12" cy="12" r="8" /><line x1="12" y1="2" x2="12" y2="6" /><line x1="12" y1="18" x2="12" y2="22" /><line x1="2" y1="12" x2="6" y2="12" /><line x1="18" y1="12" x2="22" y2="12" />
    </svg>
  );
}
