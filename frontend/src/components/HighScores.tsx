import { useState, useEffect } from "react";
import { Sound } from "../lib/sound";

export interface ScoreEntry {
  score: number;
  round: number;
  rank: string;
  wins: number;
  losses: number;
  bestStreak: number;
  bestCombo: number;
  upgradeCount: number;
  date: string;
}

const STORAGE_KEY = "shadow-fleet-scores";
const MAX_SCORES = 10;

export function saveScore(entry: ScoreEntry) {
  try {
    const existing = loadScores();
    existing.push(entry);
    existing.sort((a, b) => b.score - a.score);
    const trimmed = existing.slice(0, MAX_SCORES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    return trimmed.findIndex((e) => e === entry) + 1;
  } catch {
    return -1;
  }
}

export function loadScores(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

interface Props {
  onClose: () => void;
  highlightScore?: number;
}

export default function HighScores({ onClose, highlightScore }: Props) {
  const [scores, setScores] = useState<ScoreEntry[]>([]);

  useEffect(() => {
    setScores(loadScores());
  }, []);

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
      <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>🏆</div>

      <h2 style={{
        fontFamily: "var(--font-mono)",
        fontSize: "1.4rem",
        fontWeight: 700,
        letterSpacing: "0.08em",
        marginBottom: "0.25rem",
      }}>
        HIGH <span style={{ color: "var(--amber)" }}>SCORES</span>
      </h2>

      <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", fontFamily: "var(--font-mono)", marginBottom: "1.5rem" }}>
        TOP {MAX_SCORES} CAMPAIGN RECORDS
      </p>

      {scores.length === 0 ? (
        <div className="panel" style={{ width: "100%", padding: "2rem", marginBottom: "1.5rem" }}>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            No campaigns completed yet. Start a campaign and survive as long as you can!
          </p>
        </div>
      ) : (
        <div className="panel" style={{ width: "100%", padding: "0.75rem", marginBottom: "1.5rem" }}>
          <div className="panel-header"><span className="dot" /> HALL OF COMMANDERS</div>

          {/* Table header */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "2rem 1fr 4rem 3.5rem 4rem 3.5rem",
            gap: "0.5rem",
            padding: "0.4rem 0.5rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.5rem",
            color: "var(--text-muted)",
            letterSpacing: "0.1em",
            borderBottom: "1px solid var(--border)",
            marginBottom: "0.25rem",
          }}>
            <span>#</span>
            <span>SCORE</span>
            <span>ROUND</span>
            <span>W/L</span>
            <span>STREAK</span>
            <span>DATE</span>
          </div>

          {scores.map((s, i) => {
            const isHighlight = highlightScore !== undefined && s.score === highlightScore;
            return (
              <div key={i} style={{
                display: "grid",
                gridTemplateColumns: "2rem 1fr 4rem 3.5rem 4rem 3.5rem",
                gap: "0.5rem",
                padding: "0.5rem",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                color: isHighlight ? "var(--amber)" : "var(--text-primary)",
                borderRadius: "0.3rem",
                background: isHighlight ? "rgba(240, 160, 48, 0.08)" : i % 2 === 0 ? "rgba(5, 20, 40, 0.3)" : "transparent",
                border: isHighlight ? "1px solid rgba(240, 160, 48, 0.3)" : "1px solid transparent",
                transition: "all 0.2s",
              }}>
                <span style={{ color: i === 0 ? "var(--amber)" : i === 1 ? "var(--text-secondary)" : i === 2 ? "#cd7f32" : "var(--text-muted)", fontWeight: i < 3 ? 700 : 400 }}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`}
                </span>
                <span style={{ fontWeight: 700 }}>{s.score.toLocaleString()}</span>
                <span>R{s.round}</span>
                <span>{s.wins}W {s.losses}L</span>
                <span style={{ color: "var(--green)" }}>🔥{s.bestStreak}</span>
                <span style={{ fontSize: "0.55rem", color: "var(--text-muted)" }}>{s.date}</span>
              </div>
            );
          })}
        </div>
      )}

      <button className="btn btn-secondary" onClick={() => { Sound.click(); onClose(); }}>
        ⚓ BACK TO MENU
      </button>
    </div>
  );
}
