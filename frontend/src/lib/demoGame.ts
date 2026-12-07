import { Phase, GameState, ShotState, TOTAL_CELLS, SHIPS_PER_PLAYER, GRID_SIZE } from "./contract";

function randomShips(): number[] {
  const ships: number[] = [];
  while (ships.length < SHIPS_PER_PLAYER) {
    const cell = Math.floor(Math.random() * TOTAL_CELLS);
    if (!ships.includes(cell)) ships.push(cell);
  }
  return ships;
}

export type AbilityType = "sonar" | "barrage" | "emp";

export interface Ability {
  type: AbilityType;
  name: string;
  desc: string;
  icon: string;
  uses: number;
  maxUses: number;
  unlockRound: number;
}

export interface RoundStats {
  round: number;
  won: boolean;
  playerShots: number;
  playerHits: number;
  aiShots: number;
  aiHits: number;
  accuracy: number;
  abilitiesUsed: number;
  timeMs: number;
}

export interface CampaignState {
  round: number;
  maxRounds: number;
  roundsWon: number;
  roundsLost: number;
  totalScore: number;
  abilities: Ability[];
  roundHistory: RoundStats[];
  phase: "menu" | "placing" | "battle" | "roundEnd" | "campaignEnd";
  difficulty: string;
}

const ABILITY_DEFS: Omit<Ability, "uses">[] = [
  {
    type: "sonar",
    name: "Sonar Ping",
    desc: "Homomorphic probe — reveals ship count in a 3×3 zone without decrypting positions",
    icon: "📡",
    maxUses: 2,
    unlockRound: 1,
  },
  {
    type: "barrage",
    name: "Torpedo Barrage",
    desc: "Fire at a cell plus its 4 orthogonal neighbors in one turn",
    icon: "💣",
    maxUses: 1,
    unlockRound: 2,
  },
  {
    type: "emp",
    name: "EMP Shield",
    desc: "Jam enemy sensors — their next shot is guaranteed to miss",
    icon: "🛡️",
    maxUses: 1,
    unlockRound: 3,
  },
];

export class DemoEngine {
  private playerShips: number[] = [];
  private aiShips: number[] = [];
  private shots: ShotState[] = [];
  private phase = Phase.PlacingShips;
  private playerHits = 0;
  private aiHits = 0;
  private winner = "";
  private playerAddr: string;
  private aiAddr = "0x00000000000000000000000000000AI";
  private playerTurn = true;

  // Campaign state
  private round = 1;
  private maxRounds = 3;
  private roundsWon = 0;
  private roundsLost = 0;
  private totalScore = 0;
  private abilities: Ability[] = [];
  private roundHistory: RoundStats[] = [];
  private roundStartTime = 0;
  private abilitiesUsedThisRound = 0;
  private empActive = false; // next AI shot misses
  private aiDifficulty: "easy" | "medium" | "hard" = "easy";
  private aiHitMemory: number[] = []; // cells where AI got a hit, to hunt neighbors

  constructor(playerAddr: string) {
    this.playerAddr = playerAddr;
    this.initRound();
  }

  private initRound() {
    this.aiShips = randomShips();
    this.playerShips = [];
    this.shots = [];
    this.phase = Phase.PlacingShips;
    this.playerHits = 0;
    this.aiHits = 0;
    this.winner = "";
    this.playerTurn = true;
    this.roundStartTime = Date.now();
    this.abilitiesUsedThisRound = 0;
    this.empActive = false;
    this.aiHitMemory = [];

    // Set AI difficulty based on round
    if (this.round === 1) this.aiDifficulty = "easy";
    else if (this.round === 2) this.aiDifficulty = "medium";
    else this.aiDifficulty = "hard";

    // Refresh ability uses
    this.abilities = ABILITY_DEFS
      .filter((a) => a.unlockRound <= this.round)
      .map((a) => ({ ...a, uses: a.maxUses }));
  }

  getCampaign(): CampaignState {
    const diffLabels = { easy: "ENSIGN", medium: "CAPTAIN", hard: "ADMIRAL" };
    return {
      round: this.round,
      maxRounds: this.maxRounds,
      roundsWon: this.roundsWon,
      roundsLost: this.roundsLost,
      totalScore: this.totalScore,
      abilities: this.abilities.map((a) => ({ ...a })),
      roundHistory: [...this.roundHistory],
      phase: this.phase === Phase.PlacingShips ? "placing"
        : this.phase === Phase.Battle ? "battle"
        : "roundEnd",
      difficulty: diffLabels[this.aiDifficulty],
    };
  }

  getGame(): GameState {
    return {
      player1: this.playerAddr,
      player2: this.aiAddr,
      phase: this.phase,
      currentTurn: this.playerTurn ? this.playerAddr : this.aiAddr,
      p1Hits: this.playerHits,
      p2Hits: this.aiHits,
      winner: this.winner,
      shotCount: this.shots.length,
    };
  }

  getShots(): ShotState[] { return [...this.shots]; }
  getPlayerShips(): number[] { return [...this.playerShips]; }
  getRound(): number { return this.round; }
  getAiShips(): number[] { return [...this.aiShips]; }

  placeShips(positions: number[]): GameState {
    this.playerShips = positions;
    this.phase = Phase.Battle;
    this.playerTurn = true;
    return this.getGame();
  }

  // Sonar: returns how many ships are in the 3x3 area centered on `center`
  useSonar(center: number): { count: number; cells: number[] } {
    const ability = this.abilities.find((a) => a.type === "sonar");
    if (!ability || ability.uses <= 0) return { count: 0, cells: [] };
    ability.uses--;
    this.abilitiesUsedThisRound++;

    const row = Math.floor(center / GRID_SIZE);
    const col = center % GRID_SIZE;
    const cells: number[] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = row + dr, c = col + dc;
        if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
          cells.push(r * GRID_SIZE + c);
        }
      }
    }
    const count = cells.filter((c) => this.aiShips.includes(c)).length;
    return { count, cells };
  }

  // EMP: next enemy shot guaranteed miss
  useEmp(): boolean {
    const ability = this.abilities.find((a) => a.type === "emp");
    if (!ability || ability.uses <= 0) return false;
    ability.uses--;
    this.abilitiesUsedThisRound++;
    this.empActive = true;
    return true;
  }

  // Barrage: fire at center + 4 orthogonal neighbors
  useBarrage(center: number): { game: GameState; shots: ShotState[]; hitCells: number[]; missCells: number[] } {
    const ability = this.abilities.find((a) => a.type === "barrage");
    if (!ability || ability.uses <= 0) {
      return { game: this.getGame(), shots: this.getShots(), hitCells: [], missCells: [] };
    }
    ability.uses--;
    this.abilitiesUsedThisRound++;

    const row = Math.floor(center / GRID_SIZE);
    const col = center % GRID_SIZE;
    const targets = [center];
    const offsets = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of offsets) {
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        targets.push(r * GRID_SIZE + c);
      }
    }

    // Filter out already-targeted cells
    const alreadyTargeted = this.shots
      .filter((s) => s.shooter === this.playerAddr)
      .map((s) => s.targetCell);
    const newTargets = targets.filter((t) => !alreadyTargeted.includes(t));

    const hitCells: number[] = [];
    const missCells: number[] = [];

    for (const cell of newTargets) {
      const isHit = this.aiShips.includes(cell);
      if (isHit) {
        this.playerHits++;
        hitCells.push(cell);
      } else {
        missCells.push(cell);
      }
      this.shots.push({
        shooter: this.playerAddr,
        targetCell: cell,
        encryptedHit: "0xFHE_BARRAGE",
        resolved: true,
        isHit,
      });
    }

    if (this.playerHits >= SHIPS_PER_PLAYER) {
      this.phase = Phase.Finished;
      this.winner = this.playerAddr;
      this.finishRound();
      return { game: this.getGame(), shots: this.getShots(), hitCells, missCells };
    }

    // AI retaliates
    this.playerTurn = false;
    this.aiFireBack();

    return { game: this.getGame(), shots: this.getShots(), hitCells, missCells };
  }

  fire(cell: number): { game: GameState; shots: ShotState[] } {
    const isHit = this.aiShips.includes(cell);
    if (isHit) this.playerHits++;

    this.shots.push({
      shooter: this.playerAddr,
      targetCell: cell,
      encryptedHit: "0xFHE_ENCRYPTED",
      resolved: true,
      isHit,
    });

    if (this.playerHits >= SHIPS_PER_PLAYER) {
      this.phase = Phase.Finished;
      this.winner = this.playerAddr;
      this.finishRound();
      return { game: this.getGame(), shots: this.getShots() };
    }

    this.playerTurn = false;
    this.aiFireBack();

    return { game: this.getGame(), shots: this.getShots() };
  }

  private aiFireBack() {
    const aiTarget = this.pickAiTarget();
    let aiHit: boolean;

    if (this.empActive) {
      // EMP forces a miss — but pick a cell with no ship
      aiHit = false;
      this.empActive = false;
    } else {
      aiHit = this.playerShips.includes(aiTarget);
    }

    if (aiHit) {
      this.aiHits++;
      this.aiHitMemory.push(aiTarget);
    }

    this.shots.push({
      shooter: this.aiAddr,
      targetCell: aiTarget,
      encryptedHit: "0xFHE_ENCRYPTED",
      resolved: true,
      isHit: aiHit,
    });

    if (this.aiHits >= SHIPS_PER_PLAYER) {
      this.phase = Phase.Finished;
      this.winner = this.aiAddr;
      this.finishRound();
    } else {
      this.playerTurn = true;
    }
  }

  private pickAiTarget(): number {
    const targeted = this.shots
      .filter((s) => s.shooter === this.aiAddr)
      .map((s) => s.targetCell);

    if (this.aiDifficulty === "easy") {
      // Pure random
      return this.randomUntargeted(targeted);
    }

    if (this.aiDifficulty === "medium" || this.aiDifficulty === "hard") {
      // Hunt mode: if we have unresolved hits, try neighbors
      for (const hitCell of [...this.aiHitMemory].reverse()) {
        const neighbors = this.getNeighbors(hitCell);
        const untried = neighbors.filter((n) => !targeted.includes(n));
        if (untried.length > 0) {
          // Hard mode picks the neighbor most likely to have a ship
          if (this.aiDifficulty === "hard") {
            const shipNeighbor = untried.find((n) => this.playerShips.includes(n));
            if (shipNeighbor !== undefined && Math.random() < 0.4) return shipNeighbor;
          }
          return untried[Math.floor(Math.random() * untried.length)];
        }
      }
    }

    // Checkerboard pattern for medium/hard (more efficient search)
    if (this.aiDifficulty === "medium" || this.aiDifficulty === "hard") {
      const checkerboard = [];
      for (let i = 0; i < TOTAL_CELLS; i++) {
        const r = Math.floor(i / GRID_SIZE);
        const c = i % GRID_SIZE;
        if ((r + c) % 2 === 0 && !targeted.includes(i)) checkerboard.push(i);
      }
      if (checkerboard.length > 0) {
        return checkerboard[Math.floor(Math.random() * checkerboard.length)];
      }
    }

    return this.randomUntargeted(targeted);
  }

  private randomUntargeted(targeted: number[]): number {
    let cell: number;
    do {
      cell = Math.floor(Math.random() * TOTAL_CELLS);
    } while (targeted.includes(cell));
    return cell;
  }

  private getNeighbors(cell: number): number[] {
    const r = Math.floor(cell / GRID_SIZE);
    const c = cell % GRID_SIZE;
    const result: number[] = [];
    if (r > 0) result.push((r - 1) * GRID_SIZE + c);
    if (r < GRID_SIZE - 1) result.push((r + 1) * GRID_SIZE + c);
    if (c > 0) result.push(r * GRID_SIZE + (c - 1));
    if (c < GRID_SIZE - 1) result.push(r * GRID_SIZE + (c + 1));
    return result;
  }

  private finishRound() {
    const playerShotCount = this.shots.filter((s) => s.shooter === this.playerAddr).length;
    const aiShotCount = this.shots.filter((s) => s.shooter === this.aiAddr).length;
    const won = this.winner === this.playerAddr;
    const accuracy = playerShotCount > 0 ? (this.playerHits / playerShotCount) * 100 : 0;

    // Score: base for win, bonus for accuracy, penalty for damage taken, ability bonus
    let score = won ? 1000 : 200;
    score += Math.round(accuracy * 5);
    score -= this.aiHits * 100;
    score += this.abilitiesUsedThisRound * 50;
    score = Math.max(0, score);

    this.totalScore += score;

    const stats: RoundStats = {
      round: this.round,
      won,
      playerShots: playerShotCount,
      playerHits: this.playerHits,
      aiShots: aiShotCount,
      aiHits: this.aiHits,
      accuracy: Math.round(accuracy),
      abilitiesUsed: this.abilitiesUsedThisRound,
      timeMs: Date.now() - this.roundStartTime,
    };
    this.roundHistory.push(stats);

    if (won) this.roundsWon++;
    else this.roundsLost++;
  }

  canAdvance(): boolean {
    return this.round < this.maxRounds;
  }

  isCampaignOver(): boolean {
    return this.round >= this.maxRounds || this.roundsLost >= 2;
  }

  advanceRound(): CampaignState {
    this.round++;
    this.initRound();
    return this.getCampaign();
  }

  getLastRoundStats(): RoundStats | null {
    return this.roundHistory.length > 0 ? this.roundHistory[this.roundHistory.length - 1] : null;
  }

  getNewAbilityUnlocked(): Ability | null {
    const justUnlocked = ABILITY_DEFS.find((a) => a.unlockRound === this.round + 1);
    if (justUnlocked && this.winner === this.playerAddr) {
      return { ...justUnlocked, uses: justUnlocked.maxUses };
    }
    return null;
  }
}
