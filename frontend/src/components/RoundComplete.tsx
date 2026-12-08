import { useEffect, useState } from "react";
import { RoundStats, Ability, CampaignState, TacticalUpgrade } from "../lib/demoGame";
import { Sound } from "../lib/sound";

interface Props {
  stats: RoundStats;
  campaign: CampaignState;
  newAbility: Ability | null;
  canAdvance: boolean;
  isCampaignOver: boolean;
  upgradeChoices: TacticalUpgrade[] | null;
  onSelectUpgrade: (id: string) => void;
  onNextRound: () => void;
  onBackToMenu: () => void;
  onViewHighScores?: () => void;
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export default function RoundComplete({ stats, campaign, newAbility, canAdvance, isCampaignOver, upgradeChoices, onSelectUpgrade, onNextRound, onBackToMenu, onViewHighScores }: Props) {
  const [upgradeSelected, setUpgradeSelected] = useState(false);

  useEffect(() => {
    if (stats.won) Sound.victory();
    else Sound.defeat();
  }, []);

  const recentHistory = campaign.roundHistory.slice(-8);
  const nextDifficulty = campaign.round < 2 ? "EASY"
    : campaign.round < 4 ? "MODERATE"
    : campaign.round < 7 ? "HARD"
    : campaign.round < 10 ? "BRUTAL"
    : campaign.round < 15 ? "NIGHTMARE"
    : "IMPOSSIBLE";

  const upcomingAbility = (() => {
    const unlocks: Record<number, string> = { 1: "Sonar Ping", 3: "Torpedo Barrage", 5: "EMP Shield", 8: "Recon Drone", 12: "Air Strike" };
    for (const [round, name] of Object.entries(unlocks)) {
      if (Number(round) > campaign.round) return { round: Number(round), name };
    }
    return null;
  })();

  function handlePickUpgrade(id: string) {
    onSelectUpgrade(id);
    setUpgradeSelected(true);
  }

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
      <div style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1rem",
        letterSpacing: "0.15em",
        color: stats.won ? "var(--green)" : "var(--red)",
        marginBottom: "0.5rem",
        opacity: 0.6,
      }}>
        {stats.isBoss && stats.won ? "///BOSS CLEARED///" : stats.won ? "///VICTORY///" : "///DEFEAT///"}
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
        {stats.isBoss ? "BOSS " : ""}ROUND {stats.round} — {stats.won ? "VICTORY" : "DEFEAT"}
      </h2>

      <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", fontFamily: "var(--font-mono)", marginBottom: "0.5rem" }}>
        {campaign.rank} · {campaign.difficulty}
      </p>

      {/* Modifier badge */}
      {stats.modifier && (
        <div style={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.65rem",
          color: "var(--brass)",
          padding: "0.25rem 0.75rem",
          border: "1px solid rgba(201, 168, 76, 0.25)",
          borderRadius: "1rem",
          marginBottom: "1rem",
          background: "rgba(201, 168, 76, 0.04)",
        }}>
          {stats.modifier.icon} {stats.modifier.name}: {stats.modifier.desc}
        </div>
      )}

      {/* Stats grid */}
      <div className="panel" style={{ width: "100%", padding: "1.25rem", marginBottom: "1.25rem" }}>
        <div className="panel-header" style={{ justifyContent: "center" }}>
          <span className="dot" />
          AFTER-ACTION REPORT
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
          <StatBox label="ACCURACY" value={`${stats.accuracy}%`} color={stats.accuracy >= 50 ? "var(--green)" : "var(--brass)"} />
          <StatBox label="SHOTS FIRED" value={`${stats.playerShots}`} color="var(--teal)" />
          <StatBox label="TIME" value={formatTime(stats.timeMs)} color="var(--text-primary)" />
          <StatBox label="YOUR HITS" value={`${stats.playerHits}/${campaign.aiShipCount}`} color="var(--teal)" />
          <StatBox label="DAMAGE TAKEN" value={`${stats.aiHits}/${campaign.playerShipCount || 5}`} color="var(--red)" />
          <StatBox label="BEST COMBO" value={stats.maxCombo > 0 ? `x${stats.maxCombo}` : "--"} color="var(--brass)" />
        </div>
        {stats.powerUpsCollected > 0 && (
          <div style={{ marginTop: "0.75rem", fontFamily: "var(--font-mono)", fontSize: "0.6rem", color: "var(--green)" }}>
            {stats.powerUpsCollected} power-up{stats.powerUpsCollected > 1 ? "s" : ""} collected
          </div>
        )}
      </div>

      {/* Score + streak + history */}
      <div className="panel" style={{
        width: "100%",
        padding: "1rem 1.25rem",
        marginBottom: "1.25rem",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
          <div style={{ textAlign: "left" }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", color: "var(--text-muted)", letterSpacing: "0.1em" }}>
              CAMPAIGN SCORE
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "2rem", fontWeight: 700, color: "var(--brass)", textShadow: "0 0 12px var(--brass-glow)" }}>
              {campaign.totalScore.toLocaleString()}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            {campaign.winStreak >= 2 && (
              <div style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.75rem",
                color: "var(--brass)",
                marginBottom: "0.25rem",
              }}>
                {campaign.winStreak} WIN STREAK
                {campaign.winStreak >= 3 && (
                  <span style={{ fontSize: "0.6rem", color: "var(--green)", marginLeft: "0.5rem" }}>
                    x{(1 + (campaign.winStreak - 2) * 0.25).toFixed(2)}
                  </span>
                )}
              </div>
            )}
            <div style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.6rem",
              color: "var(--text-muted)",
            }}>
              BEST STREAK: {campaign.bestStreak} · W{campaign.roundsWon} L{campaign.roundsLost}
            </div>
          </div>
        </div>

        {/* Recent round indicators */}
        <div style={{ display: "flex", gap: "0.4rem", justifyContent: "center", flexWrap: "wrap" }}>
          {recentHistory.map((r, i) => (
            <div key={i} style={{
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              border: `2px solid ${r.isBoss ? "var(--brass)" : r.won ? "var(--green)" : "var(--red)"}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "var(--font-mono)",
              fontSize: "0.6rem",
              color: r.isBoss ? "var(--brass)" : r.won ? "var(--green)" : "var(--red)",
              boxShadow: r.isBoss ? "0 0 6px var(--brass-glow)" : r.won ? "0 0 6px rgba(91, 154, 91, 0.3)" : "0 0 6px rgba(196, 69, 54, 0.3)",
              opacity: i === recentHistory.length - 1 ? 1 : 0.6,
            }}>
              {r.isBoss ? "B" : r.round}
            </div>
          ))}
          {!isCampaignOver && (
            <div style={{
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              border: "2px solid var(--brass)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "var(--font-mono)",
              fontSize: "0.6rem",
              color: "var(--brass)",
              animation: "blink 1.5s infinite",
            }}>
              {campaign.round + 1}
            </div>
          )}
        </div>
      </div>

      {/* Score gained this round */}
      <div style={{
        fontFamily: "var(--font-mono)",
        fontSize: "0.75rem",
        color: "var(--green)",
        marginBottom: "1rem",
      }}>
        +{stats.scoreGained.toLocaleString()} pts this round
      </div>

      {/* Active upgrades summary */}
      {campaign.upgrades.length > 0 && (
        <div style={{ display: "flex", gap: "0.3rem", justifyContent: "center", marginBottom: "0.75rem", flexWrap: "wrap" }}>
          {campaign.upgrades.map((u) => (
            <span key={u.id} style={{
              fontFamily: "var(--font-mono)", fontSize: "0.55rem", padding: "0.15rem 0.4rem",
              borderRadius: "0.25rem", background: "rgba(61, 155, 143, 0.04)",
              border: "1px solid rgba(61, 155, 143, 0.12)", color: "var(--text-muted)",
            }}>
              {u.name}{u.stacks > 1 ? ` x${u.stacks}` : ""}
            </span>
          ))}
        </div>
      )}

      {/* Upgrade picker (pick 1 of 3 after a win) */}
      {upgradeChoices && upgradeChoices.length > 0 && !upgradeSelected && (
        <div className="panel animate-scale" style={{
          width: "100%",
          padding: "1.25rem",
          marginBottom: "1.25rem",
          border: "1px solid rgba(61, 155, 143, 0.3)",
          background: "rgba(61, 155, 143, 0.03)",
        }}>
          <div style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            color: "var(--teal)",
            letterSpacing: "0.15em",
            marginBottom: "0.75rem",
          }}>
            CHOOSE A TACTICAL UPGRADE
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
            {upgradeChoices.map((u) => (
              <button
                key={u.id}
                onClick={() => handlePickUpgrade(u.id)}
                style={{
                  flex: "1 1 140px",
                  maxWidth: "180px",
                  padding: "0.75rem 0.5rem",
                  borderRadius: "0.5rem",
                  border: "1px solid var(--border)",
                  background: "rgba(14, 17, 22, 0.6)",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  textAlign: "center",
                }}
                onMouseEnter={(e) => {
                  (e.target as HTMLElement).style.borderColor = "var(--teal)";
                  (e.target as HTMLElement).style.boxShadow = "0 0 12px var(--teal-glow)";
                }}
                onMouseLeave={(e) => {
                  (e.target as HTMLElement).style.borderColor = "var(--border)";
                  (e.target as HTMLElement).style.boxShadow = "none";
                }}
              >
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.85rem", fontWeight: 700, color: "var(--teal)", marginBottom: "0.4rem", letterSpacing: "0.05em" }}>{u.icon}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.25rem" }}>
                  {u.name}
                </div>
                <div style={{ fontSize: "0.65rem", color: "var(--text-secondary)", lineHeight: 1.4 }}>
                  {u.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* New ability unlock */}
      {newAbility && (
        <div className="panel animate-scale" style={{
          width: "100%",
          padding: "1.25rem",
          marginBottom: "1.25rem",
          border: "1px solid rgba(201, 168, 76, 0.3)",
          background: "rgba(201, 168, 76, 0.04)",
        }}>
          <div style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            color: "var(--brass)",
            letterSpacing: "0.15em",
            marginBottom: "0.75rem",
          }}>
            NEW ABILITY UNLOCKED
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", justifyContent: "center" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "1rem", fontWeight: 700, color: "var(--brass)" }}>{newAbility.icon}</span>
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

      {/* Upcoming ability tease */}
      {!newAbility && upcomingAbility && !isCampaignOver && (
        <div style={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.6rem",
          color: "var(--text-muted)",
          marginBottom: "1rem",
          opacity: 0.7,
        }}>
          Next unlock: {upcomingAbility.name} at Round {upcomingAbility.round}
        </div>
      )}

      {/* Campaign end or next round */}
      {isCampaignOver ? (
        <div style={{ width: "100%" }}>
          <div style={{
            fontSize: "1.25rem",
            fontFamily: "var(--font-mono)",
            fontWeight: 700,
            color: "var(--red)",
            marginBottom: "0.5rem",
            letterSpacing: "0.08em",
          }}>
            CAMPAIGN OVER — 3 CONSECUTIVE LOSSES
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "0.5rem" }}>
            You reached Round {campaign.round} as {campaign.rank}.
          </p>
          <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginBottom: "1.5rem", fontFamily: "var(--font-mono)" }}>
            Final Score: {campaign.totalScore.toLocaleString()} · {campaign.roundsWon}W {campaign.roundsLost}L · Best Streak: {campaign.bestStreak}
          </p>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center" }}>
            <button className="btn btn-primary btn-lg" onClick={onBackToMenu}>
              NEW CAMPAIGN
            </button>
            {onViewHighScores && (
              <button className="btn btn-secondary" onClick={onViewHighScores}>
                HIGH SCORES
              </button>
            )}
          </div>
        </div>
      ) : canAdvance ? (
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button className="btn btn-primary btn-lg" onClick={() => { Sound.gameStart(); onNextRound(); }}>
            ROUND {campaign.round + 1} — {nextDifficulty}
          </button>
          <button className="btn btn-secondary" onClick={onBackToMenu}>
            RETREAT
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button className="btn btn-primary btn-lg" onClick={() => { Sound.gameStart(); onNextRound(); }}>
            ROUND {campaign.round + 1} — REGROUP
          </button>
          <button className="btn btn-secondary" onClick={onBackToMenu}>
            RETREAT
          </button>
        </div>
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
