import { useState, useEffect, useRef } from "react";
import GameBoard from "./GameBoard";
import { GameState, ShotState, TOTAL_CELLS, SHIPS_PER_PLAYER, GRID_SIZE } from "../lib/contract";
import { cellLabel } from "../lib/utils";
import { Sound } from "../lib/sound";
import { Ability, CampaignState } from "../lib/demoGame";

interface Props {
  game: GameState;
  gameId: number;
  myAddress: string;
  myShips: number[];
  shots: ShotState[];
  onFire: (cell: number) => void;
  firing: boolean;
  campaign?: CampaignState | null;
  onUseSonar?: (cell: number) => void;
  onUseBarrage?: (cell: number) => void;
  onUseEmp?: () => void;
  onUseRecon?: () => void;
  onUseAirstrike?: (row: number) => void;
  sonarResult?: { count: number; cells: number[] } | null;
}

interface LogEntry {
  id: number;
  text: string;
  type: "hit" | "miss" | "system" | "ability" | "powerup" | "ai_comm";
  time: string;
}

let logId = 0;

export default function BattleView({
  game, gameId, myAddress, myShips, shots, onFire, firing,
  campaign, onUseSonar, onUseBarrage, onUseEmp, onUseRecon, onUseAirstrike, sonarResult,
}: Props) {
  const isMyTurn = game.currentTurn.toLowerCase() === myAddress.toLowerCase();
  const amPlayer1 = game.player1.toLowerCase() === myAddress.toLowerCase();
  const myHits = amPlayer1 ? game.p1Hits : game.p2Hits;
  const opponentHits = amPlayer1 ? game.p2Hits : game.p1Hits;
  const shipTarget = campaign?.aiShipCount || SHIPS_PER_PLAYER;
  const myShipCount = campaign?.playerShipCount || SHIPS_PER_PLAYER;
  const [shaking, setShaking] = useState(false);
  const [highlightCell, setHighlightCell] = useState<number | null>(null);
  const [activeAbility, setActiveAbility] = useState<"sonar" | "barrage" | "airstrike" | null>(null);
  const [sonarHighlight, setSonarHighlight] = useState<number[]>([]);
  const [comboFlash, setComboFlash] = useState(false);
  const [log, setLog] = useState<LogEntry[]>(() => {
    const entries: LogEntry[] = [
      { id: logId++, text: `Round ${campaign?.round || 1} — battle stations`, type: "system", time: now() },
    ];
    if (campaign?.isBossRound && campaign.bossInfo) {
      entries.push({ id: logId++, text: `BOSS: ${campaign.bossInfo.title} — ${campaign.bossInfo.desc}`, type: "system", time: now() });
    }
    if (campaign?.modifier) {
      entries.push({ id: logId++, text: `${campaign.modifier.icon} ${campaign.modifier.name}: ${campaign.modifier.desc}`, type: "system", time: now() });
    }
    if (campaign?.aiComm) {
      entries.push({ id: logId++, text: `AI: "${campaign.aiComm}"`, type: "ai_comm", time: now() });
    }
    return entries;
  });
  const prevShotsRef = useRef(shots.length);
  const prevCommRef = useRef(campaign?.aiComm || "");
  const logEndRef = useRef<HTMLDivElement>(null);

  function now() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  const abilities = campaign?.abilities || [];

  const myShotsOnOpponent = shots.filter(
    (s) => s.shooter.toLowerCase() === myAddress.toLowerCase(),
  );
  const opponentShotsOnMe = shots.filter(
    (s) => s.shooter.toLowerCase() !== myAddress.toLowerCase(),
  );

  // Track AI comms changes
  useEffect(() => {
    if (campaign?.aiComm && campaign.aiComm !== prevCommRef.current) {
      prevCommRef.current = campaign.aiComm;
      setLog((prev) => [...prev, {
        id: logId++,
        text: `AI: "${campaign.aiComm}"`,
        type: "ai_comm" as const,
        time: now(),
      }].slice(-50));
    }
  }, [campaign?.aiComm]);

  useEffect(() => {
    if (shots.length > prevShotsRef.current) {
      const newShots = shots.slice(prevShotsRef.current);
      const entries: LogEntry[] = [];

      for (const s of newShots) {
        const isMine = s.shooter.toLowerCase() === myAddress.toLowerCase();
        const who = isMine ? "YOU" : "ENEMY";
        const cell = cellLabel(s.targetCell);
        const tag = s.encryptedHit === "0xFHE_BARRAGE" ? " [BARRAGE]"
          : s.encryptedHit === "0xFHE_AIRSTRIKE" ? " [AIRSTRIKE]"
          : s.encryptedHit === "0xFHE_CHAIN" ? " [CHAIN]"
          : "";

        if (s.resolved) {
          if (s.isHit) {
            entries.push({ id: logId++, text: `${who} → ${cell} — HIT!${tag}`, type: "hit", time: now() });
            if (!isMine) {
              setShaking(true);
              Sound.hit();
              setHighlightCell(s.targetCell);
              setTimeout(() => { setShaking(false); setHighlightCell(null); }, 600);
            } else {
              Sound.hit();
              if (campaign && campaign.combo >= 3) {
                setComboFlash(true);
                setTimeout(() => setComboFlash(false), 800);
              }
            }
          } else {
            entries.push({ id: logId++, text: `${who} → ${cell} — miss${tag}`, type: "miss", time: now() });
            if (isMine) Sound.miss();
          }
        }
      }

      if (entries.length > 0) setLog((prev) => [...prev, ...entries].slice(-50));
      prevShotsRef.current = shots.length;
    }
  }, [shots.length]);

  useEffect(() => {
    if (sonarResult) {
      setSonarHighlight(sonarResult.cells);
      setLog((prev) => [...prev, {
        id: logId++,
        text: `SONAR — ${sonarResult.count} contact${sonarResult.count !== 1 ? "s" : ""} detected`,
        type: "ability" as const,
        time: now(),
      }].slice(-50));
      const timer = setTimeout(() => setSonarHighlight([]), 4000);
      return () => clearTimeout(timer);
    }
  }, [sonarResult]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log]);

  const opponentCells = Array.from({ length: TOTAL_CELLS }, (_, i) => {
    const shot = myShotsOnOpponent.find((s) => s.targetCell === i);
    const isSonarHighlighted = sonarHighlight.includes(i) && !shot;
    if (!shot) return isSonarHighlighted ? { isPending: true } : {};
    if (!shot.resolved) return { isPending: true };
    return shot.isHit ? { isHit: true } : { isMiss: true };
  });

  const myCells = Array.from({ length: TOTAL_CELLS }, (_, i) => {
    const hasShip = myShips.includes(i);
    const shot = opponentShotsOnMe.find((s) => s.targetCell === i);
    if (shot?.resolved && shot.isHit) return { isShip: hasShip, isHit: true };
    if (shot?.resolved && !shot.isHit) return { isShip: hasShip, isMiss: true };
    if (shot && !shot.resolved) return { isShip: hasShip, isPending: true };
    return { isShip: hasShip };
  });

  function handleCellClick(cell: number) {
    if (activeAbility === "sonar" && onUseSonar) {
      Sound.encrypt(); onUseSonar(cell); setActiveAbility(null);
    } else if (activeAbility === "barrage" && onUseBarrage) {
      Sound.fire(); onUseBarrage(cell); setActiveAbility(null);
    } else if (activeAbility === "airstrike" && onUseAirstrike) {
      Sound.fire(); onUseAirstrike(Math.floor(cell / GRID_SIZE)); setActiveAbility(null);
    } else {
      Sound.fire(); onFire(cell);
    }
  }

  function handleEmp() {
    if (onUseEmp) {
      Sound.encrypt();
      onUseEmp();
      setLog((prev) => [...prev, { id: logId++, text: "EMP SHIELD activated — enemy sensors jammed", type: "ability" as const, time: now() }].slice(-50));
    }
  }

  return (
    <div className={shaking ? "shake" : ""} style={{ padding: "1rem", position: "relative", zIndex: 2 }}>
      {/* Boss banner */}
      {campaign?.isBossRound && campaign.bossInfo && (
        <div style={{
          textAlign: "center",
          fontFamily: "var(--font-mono)",
          fontSize: "0.75rem",
          color: "var(--red)",
          letterSpacing: "0.12em",
          padding: "0.4rem",
          marginBottom: "0.5rem",
          border: "1px solid rgba(196, 69, 54, 0.25)",
          borderRadius: "0.4rem",
          background: "rgba(196, 69, 54, 0.04)",
          animation: "pulse 2s ease-in-out infinite",
        }}>
          BOSS: {campaign.bossInfo.title} — {campaign.bossInfo.desc}
        </div>
      )}

      {/* Top HUD bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
        {campaign && (
          <>
            <span className="badge badge-amber" style={{ fontSize: "0.6rem" }}>
              R{campaign.round} · {campaign.rank}
            </span>
            <span className="badge badge-teal" style={{ fontSize: "0.6rem" }}>
              {campaign.difficulty}
            </span>
            {campaign.modifier && (
              <span className="badge" style={{ fontSize: "0.55rem", border: "1px solid rgba(201, 168, 76, 0.3)", color: "var(--brass)", background: "rgba(201, 168, 76, 0.05)" }}>
                {campaign.modifier.icon} {campaign.modifier.name}
              </span>
            )}
            {campaign.winStreak >= 3 && (
              <span className="badge" style={{ fontSize: "0.55rem", border: "1px solid rgba(91, 154, 91, 0.3)", color: "var(--green)", background: "rgba(91, 154, 91, 0.05)" }}>
                {campaign.winStreak}x STREAK
              </span>
            )}
          </>
        )}
        <div className={`turn-indicator ${isMyTurn ? "my-turn" : "enemy-turn"}`}>
          {activeAbility === "sonar" ? "SELECT SONAR TARGET"
            : activeAbility === "barrage" ? "SELECT BARRAGE CENTER"
            : activeAbility === "airstrike" ? "SELECT ROW TO BOMB"
            : isMyTurn ? "YOUR TURN — FIRE" : "ENEMY TARGETING..."}
        </div>
      </div>

      {/* Stats + Abilities + Combo bar */}
      <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginBottom: "0.75rem", flexWrap: "wrap", alignItems: "stretch" }}>
        {/* My hits */}
        <div className="panel" style={{ padding: "0.5rem 0.75rem", minWidth: "100px" }}>
          <div className="hud-stat">
            <span className="hud-stat-label" style={{ color: "var(--teal)" }}>YOUR HITS</span>
            <span className="hud-stat-value" style={{ color: myHits >= shipTarget ? "var(--green)" : "var(--text-primary)", fontSize: "1.3rem" }}>
              {myHits}<span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>/{shipTarget}</span>
            </span>
            <div className="hud-bar">
              <div className="hud-bar-fill" style={{ width: `${(myHits / shipTarget) * 100}%`, background: "linear-gradient(90deg, var(--teal), var(--green))", boxShadow: "0 0 6px var(--teal-glow)" }} />
            </div>
          </div>
        </div>

        {/* Combo */}
        {campaign && campaign.combo > 0 && (
          <div className="panel" style={{
            padding: "0.5rem 0.75rem",
            minWidth: "70px",
            textAlign: "center",
            border: comboFlash ? "1px solid var(--brass)" : undefined,
            boxShadow: comboFlash ? "0 0 12px var(--brass-glow)" : undefined,
            transition: "all 0.3s",
          }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.5rem", color: "var(--brass)", letterSpacing: "0.1em" }}>COMBO</div>
            <div style={{
              fontFamily: "var(--font-mono)",
              fontSize: campaign.combo >= 5 ? "1.6rem" : "1.3rem",
              fontWeight: 700,
              color: campaign.combo >= 5 ? "var(--red)" : campaign.combo >= 3 ? "var(--brass)" : "var(--text-primary)",
              textShadow: campaign.combo >= 3 ? `0 0 10px ${campaign.combo >= 5 ? "rgba(196, 69, 54, 0.4)" : "var(--brass-glow)"}` : "none",
            }}>
              x{campaign.combo}
            </div>
          </div>
        )}

        {/* Abilities */}
        {abilities.length > 0 && (
          <div className="panel" style={{ padding: "0.5rem 0.75rem" }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.5rem", color: "var(--brass)", letterSpacing: "0.1em", marginBottom: "0.3rem", textAlign: "center" }}>
              ABILITIES
            </div>
            <div style={{ display: "flex", gap: "0.35rem" }}>
              {abilities.map((ab) => {
                const isActive = activeAbility === ab.type;
                const canUse = ab.uses > 0 && isMyTurn && !firing;
                return (
                  <button
                    key={ab.type}
                    onClick={() => {
                      if (ab.type === "emp") handleEmp();
                      else if (ab.type === "recon" && onUseRecon) {
                        Sound.encrypt(); onUseRecon();
                        setLog((prev) => [...prev, { id: logId++, text: "RECON DRONE deployed", type: "ability" as const, time: now() }].slice(-50));
                      } else if (ab.type === "airstrike") setActiveAbility(isActive ? null : "airstrike");
                      else setActiveAbility(isActive ? null : ab.type as "sonar" | "barrage");
                    }}
                    disabled={!canUse}
                    title={`${ab.name}: ${ab.desc}`}
                    style={{
                      display: "flex", flexDirection: "column", alignItems: "center", gap: "0.1rem",
                      padding: "0.25rem 0.4rem", borderRadius: "0.4rem",
                      border: `1px solid ${isActive ? "var(--brass)" : "var(--border)"}`,
                      background: isActive ? "rgba(201, 168, 76, 0.08)" : "rgba(14, 17, 22, 0.6)",
                      color: canUse ? "var(--text-primary)" : "var(--text-muted)",
                      cursor: canUse ? "pointer" : "not-allowed",
                      opacity: canUse ? 1 : 0.4, transition: "all 0.2s", minWidth: "44px",
                      boxShadow: isActive ? "0 0 8px var(--brass-glow)" : "none",
                    }}
                  >
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.05em" }}>{ab.icon}</span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.45rem", letterSpacing: "0.05em" }}>{ab.uses}/{ab.maxUses}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Damage */}
        <div className="panel" style={{ padding: "0.5rem 0.75rem", minWidth: "100px" }}>
          <div className="hud-stat">
            <span className="hud-stat-label" style={{ color: "var(--red)" }}>DAMAGE</span>
            <span className="hud-stat-value" style={{ color: opponentHits >= 3 ? "var(--red)" : "var(--text-primary)", fontSize: "1.3rem" }}>
              {opponentHits}<span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>/{myShipCount}</span>
            </span>
            <div className="hud-bar">
              <div className="hud-bar-fill" style={{ width: `${(opponentHits / myShipCount) * 100}%`, background: "linear-gradient(90deg, var(--brass), var(--red))", boxShadow: "0 0 6px rgba(196, 69, 54, 0.3)" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Active upgrades strip */}
      {campaign && campaign.upgrades.length > 0 && (
        <div style={{ display: "flex", gap: "0.3rem", justifyContent: "center", marginBottom: "0.5rem", flexWrap: "wrap" }}>
          {campaign.upgrades.map((u) => (
            <span key={u.id} title={`${u.name}: ${u.desc}${u.stacks > 1 ? ` (x${u.stacks})` : ""}`} style={{
              fontFamily: "var(--font-mono)", fontSize: "0.55rem", padding: "0.15rem 0.4rem",
              borderRadius: "0.25rem", background: "rgba(61, 155, 143, 0.04)",
              border: "1px solid rgba(61, 155, 143, 0.12)", color: "var(--text-muted)",
            }}>
              {u.name}{u.stacks > 1 ? ` x${u.stacks}` : ""}
            </span>
          ))}
        </div>
      )}

      {/* Game boards */}
      <div style={{ display: "flex", justifyContent: "center", gap: "2rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
        <GameBoard cells={opponentCells} clickable={isMyTurn && !firing} onCellClick={handleCellClick} label={activeAbility ? `Select ${activeAbility} target` : "Enemy Waters"} showRadar={true} />
        <GameBoard cells={myCells} clickable={false} label="Your Fleet" highlight={highlightCell} />
      </div>

      {firing && (
        <div style={{ textAlign: "center", padding: "0.4rem", color: "var(--brass)", fontFamily: "var(--font-mono)", fontSize: "0.72rem", letterSpacing: "0.06em", animation: "blink 1s infinite" }}>
          COMPUTING HIT ON ENCRYPTED GRID...
        </div>
      )}

      {/* Shield indicator */}
      {campaign?.shieldActive && (
        <div style={{ textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "0.65rem", color: "var(--teal)", marginBottom: "0.4rem" }}>
          EMERGENCY SHIELD ACTIVE — next hit blocked
        </div>
      )}

      {/* Campaign score */}
      {campaign && (
        <div style={{ textAlign: "center", fontFamily: "var(--font-mono)", fontSize: "0.6rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
          SCORE: <span style={{ color: "var(--brass)" }}>{campaign.totalScore.toLocaleString()}</span>
          {campaign.maxCombo > 0 && <span style={{ marginLeft: "1rem" }}>BEST COMBO: <span style={{ color: "var(--teal)" }}>x{campaign.maxCombo}</span></span>}
        </div>
      )}

      {/* Activity Log */}
      <div className="panel" style={{ maxWidth: "500px", margin: "0 auto", padding: "0.5rem 0.6rem" }}>
        <div className="panel-header"><span className="dot" /> COMBAT LOG</div>
        <div className="activity-log" style={{ maxHeight: "130px" }}>
          {log.map((entry) => (
            <div key={entry.id} className={`log-entry ${entry.type}`} style={
              entry.type === "ability" ? { color: "var(--brass)" }
              : entry.type === "powerup" ? { color: "var(--green)" }
              : entry.type === "ai_comm" ? { color: "var(--red)", fontStyle: "italic", opacity: 0.7 }
              : undefined
            }>
              <span className="log-icon" style={{ fontFamily: "var(--font-mono)", fontSize: "0.6rem" }}>
                {entry.type === "hit" ? ">>" : entry.type === "miss" ? "--" : entry.type === "ability" ? "++" : entry.type === "powerup" ? "**" : entry.type === "ai_comm" ? ">>" : "::"}
              </span>
              <span style={{ flex: 1 }}>{entry.text}</span>
              <span style={{ color: "var(--text-muted)", fontSize: "0.55rem", opacity: 0.4 }}>{entry.time}</span>
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}
