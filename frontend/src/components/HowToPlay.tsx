import { useState } from "react";
import { Sound } from "../lib/sound";

interface Props {
  onClose: () => void;
}

const TABS = [
  {
    id: "basics",
    label: "BASICS",
    tag: "[I]",
    content: [
      { title: "Deploy Fleet", tag: "[ENC]", text: "Select 5 cells to place your ships. Positions are encrypted with FHE -- no one can see them, not even the blockchain." },
      { title: "Fire Torpedoes", tag: "[HIT]", text: "Click cells on the enemy grid to fire. Hits are computed on encrypted data -- only the boolean result (hit/miss) is ever decrypted." },
      { title: "Sink All Ships", tag: "[WIN]", text: "First to destroy all enemy ships wins the round. In campaign mode, rounds escalate infinitely until you suffer 3 consecutive losses." },
    ],
  },
  {
    id: "abilities",
    label: "ABILITIES",
    tag: "[A]",
    content: [
      { title: "Sonar Ping (R1)", tag: "[SN]", text: "Reveals ship count in a 3x3 zone without decrypting positions. Models FHE aggregation." },
      { title: "Torpedo Barrage (R3)", tag: "[BG]", text: "Fire at a cell + 4 neighbors in one turn. Represents batched FHE evaluations." },
      { title: "EMP Shield (R5)", tag: "[EM]", text: "Jams enemy sensors -- their next shot is guaranteed to miss. Models encrypted access control." },
      { title: "Recon Drone (R8)", tag: "[RC]", text: "Reveals one random enemy ship on your grid. Models selective FHE decryption." },
      { title: "Air Strike (R12)", tag: "[AS]", text: "Carpet-bombs an entire row -- fires at all 5 cells. Models bulk FHE computation." },
    ],
  },
  {
    id: "upgrades",
    label: "UPGRADES",
    tag: "[U]",
    content: [
      { title: "Roguelike Picks", tag: "1/3", text: "After each victory, choose 1 of 3 random tactical upgrades. Upgrades persist across rounds and can stack up to 3x." },
      { title: "Chain Reaction", tag: ">>>", text: "Hits have 25% chance to splash an adjacent cell. Ghost Fleet deploys decoys. Time Warp gives free shots every 3rd fire." },
      { title: "Builds Compound", tag: "(+)", text: "Sharp Eye boosts accuracy score. Combo Master starts combos at x2. Bounty Hunter adds +200 per ship sunk. Each run is unique." },
    ],
  },
  {
    id: "bosses",
    label: "BOSSES",
    tag: "[B]",
    content: [
      { title: "Dreadnought (R5)", tag: "[DN]", text: "7 ships, fires twice per turn. Your first real test -- brute force and durability." },
      { title: "Twin Admirals (R10)", tag: "[TA]", text: "6 ships but fires 3 times per turn. Relentless aggression that punishes slow play." },
      { title: "The Phantom (R15)", tag: "[PH]", text: "Relocates a ship every 4 of your shots. Your hits go cold. Requires fast, decisive play." },
      { title: "Leviathan (R20+)", tag: "[LV]", text: "8 ships, fires twice, knows 2 of your positions. The ultimate challenge. Few survive." },
    ],
  },
  {
    id: "systems",
    label: "SYSTEMS",
    tag: "[S]",
    content: [
      { title: "Combo Hits", tag: "x!", text: "Consecutive hits build a combo multiplier. x3+ combos glow brass, x5+ glow red. Higher combos = higher score." },
      { title: "Power-Ups", tag: "**", text: "Hidden on the grid from R2+. Extra Shot, Column Scan, Emergency Shield, Score Boost, and Repair Kit." },
      { title: "Round Modifiers", tag: "~", text: "From R4+, each round gets a random modifier: Rough Seas, Dense Fog, Intel Leak, Double Salvo, Minefield, and more." },
      { title: "AI Adaptation", tag: ">>", text: "The AI taunts you, adapts its targeting, and gets smarter each round. It comments when you're winning or losing." },
    ],
  },
];

export default function HowToPlay({ onClose }: Props) {
  const [activeTab, setActiveTab] = useState("basics");
  const tab = TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="animate-in" style={{
      position: "fixed",
      inset: 0,
      zIndex: 100,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "rgba(10, 12, 16, 0.92)",
      backdropFilter: "blur(8px)",
      padding: "1rem",
    }}>
      <div style={{
        maxWidth: "600px",
        width: "100%",
        maxHeight: "85vh",
        overflow: "auto",
        position: "relative",
      }}>
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <h2 style={{
            fontFamily: "var(--font-mono)",
            fontSize: "1.5rem",
            fontWeight: 700,
            letterSpacing: "0.08em",
            marginBottom: "0.25rem",
          }}>
            HOW TO <span style={{ color: "var(--teal)" }}>PLAY</span>
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
            Encrypted naval warfare with roguelike progression
          </p>
        </div>

        <div style={{
          display: "flex",
          gap: "0.25rem",
          marginBottom: "1.25rem",
          flexWrap: "wrap",
          justifyContent: "center",
        }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => { Sound.click(); setActiveTab(t.id); }}
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.6rem",
                letterSpacing: "0.08em",
                padding: "0.4rem 0.75rem",
                borderRadius: "0.35rem",
                border: `1px solid ${activeTab === t.id ? "var(--teal)" : "var(--border)"}`,
                background: activeTab === t.id ? "rgba(61, 155, 143, 0.08)" : "rgba(14, 17, 22, 0.6)",
                color: activeTab === t.id ? "var(--teal)" : "var(--text-muted)",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              {t.tag} {t.label}
            </button>
          ))}
        </div>

        <div className="animate-in" key={activeTab} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {tab.content.map((item, i) => (
            <div key={i} className="panel" style={{ padding: "0.75rem 1rem" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  color: "var(--brass)",
                  minWidth: "2.5rem",
                  textAlign: "center",
                  lineHeight: 1.6,
                }}>{item.tag}</span>
                <div>
                  <div style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: "var(--text-primary)",
                    marginBottom: "0.2rem",
                  }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                    {item.text}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
          <button className="btn btn-primary" onClick={() => { Sound.click(); onClose(); }}>
            READY FOR BATTLE
          </button>
        </div>
      </div>
    </div>
  );
}
