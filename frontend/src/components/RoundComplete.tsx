import { useEffect } from "react";
import { RoundStats, Ability, CampaignState } from "../lib/demoGame";
import { Sound } from "../lib/sound";

interface Props {
  stats: RoundStats;
  campaign: CampaignState;
  newAbility: Ability | null;
  canAdvance: boolean;
  isCampaignOver: boolean;
  onNextRound: () => void;
  onBackToMenu: () => void;
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export default function RoundComplete({ stats, campaign, newAbility, canAdvance, isCampaignOver, onNextRound, onBackToMenu }: Props) {
  useEffect(() => {
    if (stats.won) Sound.victory();
    else Sound.defeat();
  }, []);

  const campaignWon = isCampaignOver && campaign.roundsWon > campaign.roundsLost;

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
      {/* Round result */}
      <div style={{ fontSize: "3.5rem", marginBottom: "0.5rem" }}>
        {stats.won ? "⚓" : "💀"}
      </div>

      <h2 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1.6rem",
        fontWeight: 700,
        letterSpacing: "0.08em",
        color: stats.won ? "var(--green)" : "var(--red)",
        textShadow: stats.won ? "0 0 20px var(--green-glow)" : "0 0 20px var(--red-glow)",
        marginBottom: "0.25rem",
      }}>
        ROUND {stats.round} — {stats.won ? "VICTORY" : "DEFEAT"}
      </h2>

      <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", fontFamily: "var(--font-mono)", marginBottom: "1.5rem" }}>
        DIFFICULTY: {campaign.difficulty}
      </p>

      {/* Stats grid */}
      <div className="panel" style={{
        width: "100%",
        padding: "1.25rem",
        marginBottom: "1.25rem",
      }}>
        <div className="panel-header" style={{ justifyContent: "center" }}>
          <span className="dot" />
          AFTER-ACTION REPORT
        </div>
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: "1rem",
        }}>
          <StatBox label="ACCURACY" value={`${stats.accuracy}%`} color={stats.accuracy >= 50 ? "var(--green)" : "var(--amber)"} />
          <StatBox label="SHOTS FIRED" value={`${stats.playerShots}`} color="var(--cyan)" />
          <StatBox label="TIME" value={formatTime(stats.timeMs)} color="var(--text-primary)" />
          <StatBox label="YOUR HITS" value={`${stats.playerHits}/5`} color="var(--cyan)" />
          <StatBox label="DAMAGE TAKEN" value={`${stats.aiHits}/5`} color="var(--red)" />
          <StatBox label="ABILITIES" value={`${stats.abilitiesUsed}`} color="var(--amber)" />
        </div>
      </div>

      {/* Score */}
      <div className="panel" style={{
        width: "100%",
        padding: "1rem 1.25rem",
        marginBottom: "1.25rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <div style={{ textAlign: "left" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", color: "var(--text-muted)", letterSpacing: "0.1em" }}>
            CAMPAIGN SCORE
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "2rem", fontWeight: 700, color: "var(--amber)", textShadow: "0 0 15px var(--amber-glow)" }}>
            {campaign.totalScore.toLocaleString()}
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          {campaign.roundHistory.map((r, i) => (
            <div key={i} style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              border: `2px solid ${r.won ? "var(--green)" : "var(--red)"}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              color: r.won ? "var(--green)" : "var(--red)",
              boxShadow: r.won ? "0 0 8px var(--green-glow)" : "0 0 8px var(--red-glow)",
            }}>
              {r.won ? "W" : "L"}
            </div>
          ))}
          {Array.from({ length: campaign.maxRounds - campaign.roundHistory.length }, (_, i) => (
            <div key={`future-${i}`} style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              border: "2px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              color: "var(--text-muted)",
            }}>
              {campaign.round + i + 1}
            </div>
          ))}
        </div>
      </div>

      {/* New ability unlock */}
      {newAbility && (
        <div className="panel animate-scale" style={{
          width: "100%",
          padding: "1.25rem",
          marginBottom: "1.25rem",
          border: "1px solid rgba(240, 160, 48, 0.4)",
          background: "rgba(240, 160, 48, 0.05)",
        }}>
          <div style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            color: "var(--amber)",
            letterSpacing: "0.15em",
            marginBottom: "0.75rem",
          }}>
            ★ NEW ABILITY UNLOCKED ★
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", justifyContent: "center" }}>
            <span style={{ fontSize: "2rem" }}>{newAbility.icon}</span>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.9rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.25rem" }}>
                {newAbility.name}
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.4 }}>
                {newAbility.desc}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Campaign end or next round */}
      {isCampaignOver ? (
        <div style={{ width: "100%" }}>
          <div style={{
            fontSize: "1.25rem",
            fontFamily: "var(--font-mono)",
            fontWeight: 700,
            color: campaignWon ? "var(--green)" : "var(--red)",
            marginBottom: "0.5rem",
            letterSpacing: "0.08em",
          }}>
            {campaignWon ? "CAMPAIGN COMPLETE — ADMIRAL RANK" : "CAMPAIGN FAILED"}
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "1.5rem" }}>
            {campaignWon
              ? `Final score: ${campaign.totalScore.toLocaleString()} — ${campaign.roundsWon} victories across ${campaign.maxRounds} engagements.`
              : "Two defeats end the campaign. Regroup and try again."}
          </p>
          <button className="btn btn-primary btn-lg" onClick={onBackToMenu}>
            ⚓ NEW CAMPAIGN
          </button>
        </div>
      ) : canAdvance ? (
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button className="btn btn-primary btn-lg" onClick={() => { Sound.gameStart(); onNextRound(); }}>
            ⚔️ ROUND {campaign.round + 1} — {campaign.round + 1 === 2 ? "CAPTAIN" : "ADMIRAL"}
          </button>
          <button className="btn btn-secondary" onClick={onBackToMenu}>
            RETREAT
          </button>
        </div>
      ) : (
        <button className="btn btn-primary btn-lg" onClick={onBackToMenu}>
          ⚓ NEW CAMPAIGN
        </button>
      )}
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.55rem", color: "var(--text-muted)", letterSpacing: "0.12em", marginBottom: "0.3rem" }}>
        {label}
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: "1.25rem", fontWeight: 700, color }}>
        {value}
      </div>
    </div>
  );
}
