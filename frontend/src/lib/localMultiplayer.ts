import { Phase, GameState, ShotState, TOTAL_CELLS, SHIPS_PER_PLAYER, GRID_SIZE } from "./contract";

export interface PvpState {
  phase: "p1-place" | "p2-place" | "pass-to-p2-place" | "pass-to-p1" | "pass-to-p2" | "p1-battle" | "p2-battle" | "finished";
  currentPlayer: 1 | 2;
  p1Hits: number;
  p2Hits: number;
  winner: 0 | 1 | 2;
  p1ShotCount: number;
  p2ShotCount: number;
  turnNumber: number;
}

export class LocalMultiplayerEngine {
  private p1Ships: number[] = [];
  private p2Ships: number[] = [];
  private p1Shots: ShotState[] = [];
  private p2Shots: ShotState[] = [];
  private p1Hits = 0;
  private p2Hits = 0;
  private phase: PvpState["phase"] = "p1-place";
  private winner: 0 | 1 | 2 = 0;
  private turnNumber = 0;
  private startTime = Date.now();

  private p1Addr = "0xPLAYER_1_LOCAL";
  private p2Addr = "0xPLAYER_2_LOCAL";

  getState(): PvpState {
    return {
      phase: this.phase,
      currentPlayer: this.phase.includes("p1") || this.phase === "pass-to-p1" ? 1 : 2,
      p1Hits: this.p1Hits,
      p2Hits: this.p2Hits,
      winner: this.winner,
      p1ShotCount: this.p1Shots.length,
      p2ShotCount: this.p2Shots.length,
      turnNumber: this.turnNumber,
    };
  }

  getGameForPlayer(player: 1 | 2): GameState {
    return {
      player1: this.p1Addr,
      player2: this.p2Addr,
      phase: this.phase === "finished" ? Phase.Finished : (this.phase.includes("place") || this.phase.includes("pass-to-p2-place")) ? Phase.PlacingShips : Phase.Battle,
      currentTurn: player === 1 ? this.p1Addr : this.p2Addr,
      p1Hits: this.p1Hits,
      p2Hits: this.p2Hits,
      winner: this.winner === 1 ? this.p1Addr : this.winner === 2 ? this.p2Addr : "",
      shotCount: this.p1Shots.length + this.p2Shots.length,
    };
  }

  getPlayerShips(player: 1 | 2): number[] {
    return player === 1 ? [...this.p1Ships] : [...this.p2Ships];
  }

  getPlayerAddr(player: 1 | 2): string {
    return player === 1 ? this.p1Addr : this.p2Addr;
  }

  getShotsForPlayer(player: 1 | 2): ShotState[] {
    // A player sees: their own outgoing shots + incoming shots against them
    const myShots = player === 1 ? this.p1Shots : this.p2Shots;
    const theirShots = player === 1 ? this.p2Shots : this.p1Shots;
    return [...myShots, ...theirShots];
  }

  getMyOutgoingShots(player: 1 | 2): ShotState[] {
    return player === 1 ? [...this.p1Shots] : [...this.p2Shots];
  }

  getIncomingShots(player: 1 | 2): ShotState[] {
    return player === 1 ? [...this.p2Shots] : [...this.p1Shots];
  }

  placeShips(player: 1 | 2, positions: number[]) {
    if (player === 1 && this.phase === "p1-place") {
      this.p1Ships = positions;
      this.phase = "pass-to-p2-place";
    } else if (player === 2 && this.phase === "p2-place") {
      this.p2Ships = positions;
      this.phase = "pass-to-p1";
      this.turnNumber = 1;
    }
  }

  confirmPassDevice() {
    if (this.phase === "pass-to-p2-place") {
      this.phase = "p2-place";
    } else if (this.phase === "pass-to-p1") {
      this.phase = "p1-battle";
    } else if (this.phase === "pass-to-p2") {
      this.phase = "p2-battle";
    }
  }

  fire(player: 1 | 2, cell: number): { isHit: boolean; gameOver: boolean } {
    const targetShips = player === 1 ? this.p2Ships : this.p1Ships;
    const isHit = targetShips.includes(cell);
    const shooterAddr = player === 1 ? this.p1Addr : this.p2Addr;

    const shot: ShotState = {
      shooter: shooterAddr,
      targetCell: cell,
      encryptedHit: "0xFHE_PVP",
      resolved: true,
      isHit,
    };

    if (player === 1) {
      this.p1Shots.push(shot);
      if (isHit) this.p1Hits++;
    } else {
      this.p2Shots.push(shot);
      if (isHit) this.p2Hits++;
    }

    if ((player === 1 && this.p1Hits >= SHIPS_PER_PLAYER) ||
        (player === 2 && this.p2Hits >= SHIPS_PER_PLAYER)) {
      this.winner = player;
      this.phase = "finished";
      return { isHit, gameOver: true };
    }

    // Switch turns
    this.turnNumber++;
    this.phase = player === 1 ? "pass-to-p2" : "pass-to-p1";
    return { isHit, gameOver: false };
  }

  getElapsedTime(): number {
    return Date.now() - this.startTime;
  }

  getStats() {
    const p1Accuracy = this.p1Shots.length > 0
      ? Math.round((this.p1Hits / this.p1Shots.length) * 100) : 0;
    const p2Accuracy = this.p2Shots.length > 0
      ? Math.round((this.p2Hits / this.p2Shots.length) * 100) : 0;
    return {
      p1Shots: this.p1Shots.length,
      p2Shots: this.p2Shots.length,
      p1Hits: this.p1Hits,
      p2Hits: this.p2Hits,
      p1Accuracy,
      p2Accuracy,
      turns: this.turnNumber,
      timeMs: this.getElapsedTime(),
    };
  }
}
