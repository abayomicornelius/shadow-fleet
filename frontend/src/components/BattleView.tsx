import { useState } from "react";
import GameBoard from "./GameBoard";
import { GameState, ShotState, TOTAL_CELLS, SHIPS_PER_PLAYER } from "../lib/contract";
import { cellLabel, shortenAddress } from "../lib/utils";

interface Props {
  game: GameState;
  gameId: number;
  myAddress: string;
  myShips: number[];
  shots: ShotState[];
  onFire: (cell: number) => void;
  firing: boolean;
}

function shortenAddr(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function BattleView({ game, gameId, myAddress, myShips, shots, onFire, firing }: Props) {
  const isMyTurn = game.currentTurn.toLowerCase() === myAddress.toLowerCase();
  const amPlayer1 = game.player1.toLowerCase() === myAddress.toLowerCase();
  const myHits = amPlayer1 ? game.p1Hits : game.p2Hits;
  const opponentHits = amPlayer1 ? game.p2Hits : game.p1Hits;

  const myShotsOnOpponent = shots.filter(
    (s) => s.shooter.toLowerCase() === myAddress.toLowerCase(),
  );
  const opponentShotsOnMe = shots.filter(
    (s) => s.shooter.toLowerCase() !== myAddress.toLowerCase(),
  );

  const opponentCells = Array.from({ length: TOTAL_CELLS }, (_, i) => {
    const shot = myShotsOnOpponent.find((s) => s.targetCell === i);
    if (!shot) return {};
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

  return (
    <div className="animate-in" style={{ padding: "1.5rem 1rem" }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        marginBottom: "1.5rem",
        flexWrap: "wrap",
      }}>
        <span className="badge badge-cyan" style={{ fontSize: "0.8rem" }}>
          Game #{gameId}
        </span>
        {isMyTurn ? (
          <span className="badge badge-green">Your Turn — Fire!</span>
        ) : (
          <span className="badge badge-amber">Opponent's Turn</span>
        )}
      </div>

      <div style={{
        display: "flex",
        justifyContent: "center",
        gap: "2rem",
        marginBottom: "1.5rem",
        flexWrap: "wrap",
      }}>
        <div className="card" style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          padding: "0.75rem 1.25rem",
        }}>
          <span style={{ color: "var(--cyan)", fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
            YOUR HITS
          </span>
          <span style={{
            fontFamily: "var(--font-mono)",
            fontSize: "1.5rem",
            fontWeight: 700,
            color: myHits === SHIPS_PER_PLAYER ? "var(--green)" : "var(--text-primary)",
          }}>
            {myHits}/{SHIPS_PER_PLAYER}
          </span>
        </div>
        <div className="card" style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          padding: "0.75rem 1.25rem",
        }}>
          <span style={{ color: "var(--red)", fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
            ENEMY HITS
          </span>
          <span style={{
            fontFamily: "var(--font-mono)",
            fontSize: "1.5rem",
            fontWeight: 700,
            color: opponentHits === SHIPS_PER_PLAYER ? "var(--red)" : "var(--text-primary)",
          }}>
            {opponentHits}/{SHIPS_PER_PLAYER}
          </span>
        </div>
      </div>

      <div style={{
        display: "flex",
        justifyContent: "center",
        gap: "3rem",
        flexWrap: "wrap",
      }}>
        <GameBoard
          cells={opponentCells}
          clickable={isMyTurn && !firing}
          onCellClick={onFire}
          label="Enemy Waters"
        />
        <GameBoard
          cells={myCells}
          clickable={false}
          label="Your Fleet"
        />
      </div>

      {firing && (
        <div style={{
          textAlign: "center",
          marginTop: "1.5rem",
          color: "var(--amber)",
          fontFamily: "var(--font-mono)",
          fontSize: "0.85rem",
        }}>
          Firing torpedo... computing hit on encrypted grid...
        </div>
      )}
    </div>
  );
}
