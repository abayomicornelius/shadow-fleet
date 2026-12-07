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
  type: "hit" | "miss" | "system" | "ability";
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
  const [shaking, setShaking] = useState(false);
  const [highlightCell, setHighlightCell] = useState<number | null>(null);
  const [activeAbility, setActiveAbility] = useState<"sonar" | "barrage" | "airstrike" | null>(null);
  const [sonarHighlight, setSonarHighlight] = useState<number[]>([]);
  const [log, setLog] = useState<LogEntry[]>([
    { id: logId++, text: `Round ${campaign?.round || 1} — battle stations`, type: "system", time: now() },
  ]);
  const prevShotsRef = useRef(shots.length);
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

  useEffect(() => {
    if (shots.length > prevShotsRef.current) {
      const newShots = shots.slice(prevShotsRef.current);
      const entries: LogEntry[] = [];

      for (const s of newShots) {
        const isMine = s.shooter.toLowerCase() === myAddress.toLowerCase();
        const who = isMine ? "YOU" : "ENEMY";
        const cell = cellLabel(s.targetCell);
        const isBarrage = s.encryptedHit === "0xFHE_BARRAGE";

        if (s.resolved) {
          if (s.isHit) {
            entries.push({
              id: logId++,
              text: `${who} → ${cell} — HIT!${isBarrage ? " [BARRAGE]" : ""}`,
              type: "hit",
              time: now(),
            });
            if (!isMine) {
              setShaking(true);
              Sound.hit();
              setHighlightCell(s.targetCell);
              setTimeout(() => { setShaking(false); setHighlightCell(null); }, 600);
            } else {
              Sound.hit();
            }
          } else {
            entries.push({
              id: logId++,
              text: `${who} → ${cell} — miss${isBarrage ? " [BARRAGE]" : ""}`,
              type: "miss",
              time: now(),
            });
            if (isMine) Sound.miss();
          }
        }
      }

      if (entries.length > 0) {
        setLog((prev) => [...prev, ...entries].slice(-40));
      }
      prevShotsRef.current = shots.length;
    }
  }, [shots.length]);

  // Clear sonar highlight after a few seconds
  useEffect(() => {
    if (sonarResult) {
      setSonarHighlight(sonarResult.cells);
      setLog((prev) => [...prev, {
        id: logId++,
        text: `SONAR — ${sonarResult.count} contact${sonarResult.count !== 1 ? "s" : ""} detected in zone`,
        type: "ability" as const,
        time: now(),
      }].slice(-40));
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
      Sound.encrypt();
      onUseSonar(cell);
      setActiveAbility(null);
    } else if (activeAbility === "barrage" && onUseBarrage) {
      Sound.fire();
      onUseBarrage(cell);
      setActiveAbility(null);
    } else if (activeAbility === "airstrike" && onUseAirstrike) {
      Sound.fire();
      onUseAirstrike(Math.floor(cell / GRID_SIZE));
      setActiveAbility(null);
    } else {
      Sound.fire();
      onFire(cell);
    }
  }

  function handleEmp() {
    if (onUseEmp) {
      Sound.encrypt();
      onUseEmp();
      setLog((prev) => [...prev, {
        id: logId++,
        text: "EMP SHIELD activated — enemy sensors jammed",
        type: "ability" as const,
        time: now(),
      }].slice(-40));
    }
  }

  return (
    <div className={shaking ? "shake" : ""} style={{ padding: "1rem", position: "relative", zIndex: 2 }}>
      {/* Top HUD bar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        marginBottom: "1rem",
        flexWrap: "wrap",
      }}>
        {campaign && (
          <>
            <span className="badge badge-amber" style={{ fontSize: "0.65rem" }}>
              ROUND {campaign.round} · {campaign.rank}
            </span>
            <span className="badge badge-cyan" style={{ fontSize: "0.65rem" }}>
              {campaign.difficulty}
            </span>
            {campaign.modifier && (
              <span className="badge" style={{ fontSize: "0.6rem", border: "1px solid rgba(240, 160, 48, 0.4)", color: "var(--amber)", background: "rgba(240, 160, 48, 0.08)" }}>
                {campaign.modifier.icon} {campaign.modifier.name}
              </span>
            )}
            {campaign.winStreak >= 3 && (
              <span className="badge" style={{ fontSize: "0.6rem", border: "1px solid rgba(100, 220, 100, 0.4)", color: "var(--green)", background: "rgba(100, 220, 100, 0.08)" }}>
                🔥 {campaign.winStreak} STREAK
              </span>
            )}
          </>
        )}
        <span className="badge badge-cyan" style={{ fontSize: "0.65rem" }}>
          GAME #{gameId}
        </span>
        <div className={`turn-indicator ${isMyTurn ? "my-turn" : "enemy-turn"}`}>
          {activeAbility === "sonar" ? "📡 SELECT SONAR TARGET"
            : activeAbility === "barrage" ? "💣 SELECT BARRAGE CENTER"
            : activeAbility === "airstrike" ? "✈️ SELECT ROW TO BOMB"
            : isMyTurn ? "⚡ YOUR TURN — FIRE!" : "⏳ ENEMY TARGETING..."}
        </div>
      </div>

      {/* Stats + Abilities bar */}
      <div style={{
        display: "flex",
        justifyContent: "center",
        gap: "1rem",
        marginBottom: "1rem",
        flexWrap: "wrap",
        alignItems: "stretch",
      }}>
        {/* My hits */}
        <div className="panel" style={{ padding: "0.6rem 1rem", minWidth: "120px" }}>
          <div className="hud-stat">
            <span className="hud-stat-label" style={{ color: "var(--cyan)" }}>YOUR HITS</span>
            <span className="hud-stat-value" style={{
              color: myHits === SHIPS_PER_PLAYER ? "var(--green)" : "var(--text-primary)",
              fontSize: "1.5rem",
            }}>
              {myHits}<span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>/{SHIPS_PER_PLAYER}</span>
            </span>
            <div className="hud-bar">
              <div className="hud-bar-fill" style={{
                width: `${(myHits / SHIPS_PER_PLAYER) * 100}%`,
                background: "linear-gradient(90deg, var(--cyan), var(--green))",
                boxShadow: "0 0 8px var(--cyan-glow)",
              }} />
            </div>
          </div>
        </div>

        {/* Abilities */}
        {abilities.length > 0 && (
          <div className="panel" style={{ padding: "0.6rem 1rem" }}>
            <div style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.55rem",
              color: "var(--amber)",
              letterSpacing: "0.12em",
              marginBottom: "0.4rem",
              textAlign: "center",
            }}>
              ABILITIES
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              {abilities.map((ab) => {
                const isActive = activeAbility === ab.type;
                const canUse = ab.uses > 0 && isMyTurn && !firing;
                return (
                  <button
                    key={ab.type}
                    onClick={() => {
                      if (ab.type === "emp") {
                        handleEmp();
                      } else if (ab.type === "recon" && onUseRecon) {
                        Sound.encrypt();
                        onUseRecon();
                        setLog((prev) => [...prev, {
                          id: logId++,
                          text: "RECON DRONE deployed — scanning enemy fleet",
                          type: "ability" as const,
                          time: now(),
                        }].slice(-40));
                      } else if (ab.type === "airstrike") {
                        setActiveAbility(isActive ? null : "airstrike");
                      } else {
                        setActiveAbility(isActive ? null : ab.type as "sonar" | "barrage");
                      }
                    }}
                    disabled={!canUse}
                    title={`${ab.name}: ${ab.desc}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.15rem",
                      padding: "0.35rem 0.5rem",
                      borderRadius: "0.4rem",
                      border: `1px solid ${isActive ? "var(--amber)" : "var(--border)"}`,
                      background: isActive ? "rgba(240, 160, 48, 0.12)" : "rgba(5, 20, 40, 0.5)",
                      color: canUse ? "var(--text-primary)" : "var(--text-muted)",
                      cursor: canUse ? "pointer" : "not-allowed",
                      opacity: canUse ? 1 : 0.4,
                      transition: "all 0.2s",
                      minWidth: "52px",
                      boxShadow: isActive ? "0 0 10px var(--amber-glow)" : "none",
                    }}
                  >
                    <span style={{ fontSize: "1.1rem" }}>{ab.icon}</span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.5rem", letterSpacing: "0.05em" }}>
                      {ab.uses}/{ab.maxUses}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Damage */}
        <div className="panel" style={{ padding: "0.6rem 1rem", minWidth: "120px" }}>
          <div className="hud-stat">
            <span className="hud-stat-label" style={{ color: "var(--red)" }}>DAMAGE</span>
            <span className="hud-stat-value" style={{
              color: opponentHits >= 3 ? "var(--red)" : "var(--text-primary)",
              fontSize: "1.5rem",
            }}>
              {opponentHits}<span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>/{SHIPS_PER_PLAYER}</span>
            </span>
            <div className="hud-bar">
              <div className="hud-bar-fill" style={{
                width: `${(opponentHits / SHIPS_PER_PLAYER) * 100}%`,
                background: "linear-gradient(90deg, var(--amber), var(--red))",
                boxShadow: "0 0 8px var(--red-glow)",
              }} />
            </div>
          </div>
        </div>
      </div>

      {/* Game boards */}
      <div style={{
        display: "flex",
        justifyContent: "center",
        gap: "2.5rem",
        flexWrap: "wrap",
        marginBottom: "1rem",
      }}>
        <GameBoard
          cells={opponentCells}
          clickable={isMyTurn && !firing}
          onCellClick={handleCellClick}
          label={activeAbility ? `Select ${activeAbility} target` : "Enemy Waters"}
          showRadar={true}
        />
        <GameBoard
          cells={myCells}
          clickable={false}
          label="Your Fleet"
          highlight={highlightCell}
        />
      </div>

      {/* Firing indicator */}
      {firing && (
        <div style={{
          textAlign: "center",
          padding: "0.5rem",
          color: "var(--amber)",
          fontFamily: "var(--font-mono)",
          fontSize: "0.8rem",
          letterSpacing: "0.05em",
          animation: "blink 1s infinite",
        }}>
          ● COMPUTING HIT ON ENCRYPTED GRID...
        </div>
      )}

      {/* Campaign score */}
      {campaign && (
        <div style={{
          textAlign: "center",
          fontFamily: "var(--font-mono)",
          fontSize: "0.65rem",
          color: "var(--text-muted)",
          marginBottom: "0.5rem",
        }}>
          CAMPAIGN SCORE: <span style={{ color: "var(--amber)" }}>{campaign.totalScore.toLocaleString()}</span>
        </div>
      )}

      {/* Activity Log */}
      <div className="panel" style={{
        maxWidth: "500px",
        margin: "0 auto",
        padding: "0.6rem 0.75rem",
      }}>
        <div className="panel-header">
          <span className="dot" />
          COMBAT LOG
        </div>
        <div className="activity-log" style={{ maxHeight: "150px" }}>
          {log.map((entry) => (
            <div key={entry.id} className={`log-entry ${entry.type}`} style={entry.type === "ability" ? { color: "var(--amber)" } : undefined}>
              <span className="log-icon">
                {entry.type === "hit" ? "💥" : entry.type === "miss" ? "〰" : entry.type === "ability" ? "⚡" : "⟫"}
              </span>
              <span style={{ flex: 1 }}>{entry.text}</span>
              <span style={{ color: "var(--text-muted)", fontSize: "0.6rem", opacity: 0.5 }}>
                {entry.time}
              </span>
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}
