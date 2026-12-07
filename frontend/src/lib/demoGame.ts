import { Phase, GameState, ShotState, TOTAL_CELLS, SHIPS_PER_PLAYER, GRID_SIZE } from "./contract";

function randomShips(count: number = SHIPS_PER_PLAYER): number[] {
  const ships: number[] = [];
  while (ships.length < Math.min(count, TOTAL_CELLS)) {
    const cell = Math.floor(Math.random() * TOTAL_CELLS);
    if (!ships.includes(cell)) ships.push(cell);
  }
  return ships;
}

export type AbilityType = "sonar" | "barrage" | "emp" | "recon" | "airstrike";

export interface Ability {
  type: AbilityType;
  name: string;
  desc: string;
  icon: string;
  uses: number;
  maxUses: number;
  unlockRound: number;
}

export interface RoundModifier {
  id: string;
  name: string;
  desc: string;
  icon: string;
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
  scoreGained: number;
  modifier: RoundModifier | null;
}

export interface CampaignState {
  round: number;
  roundsWon: number;
  roundsLost: number;
  totalScore: number;
  winStreak: number;
  bestStreak: number;
  abilities: Ability[];
  roundHistory: RoundStats[];
  phase: "menu" | "placing" | "battle" | "roundEnd" | "campaignEnd";
  difficulty: string;
  rank: string;
  modifier: RoundModifier | null;
  aiShipCount: number;
}

// ── Abilities ────────────────────────────────────────────────────────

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
    unlockRound: 3,
  },
  {
    type: "emp",
    name: "EMP Shield",
    desc: "Jam enemy sensors — their next shot is guaranteed to miss",
    icon: "🛡️",
    maxUses: 1,
    unlockRound: 5,
  },
  {
    type: "recon",
    name: "Recon Drone",
    desc: "Reveals one random enemy ship position on your grid",
    icon: "🛩️",
    maxUses: 1,
    unlockRound: 8,
  },
  {
    type: "airstrike",
    name: "Air Strike",
    desc: "Bombard an entire row — fires at all 5 cells in the selected row",
    icon: "✈️",
    maxUses: 1,
    unlockRound: 12,
  },
];

// ── Modifiers ────────────────────────────────────────────────────────

const MODIFIER_POOL: RoundModifier[] = [
  { id: "rough_seas", name: "Rough Seas", desc: "15% chance your shots drift to an adjacent cell", icon: "🌊" },
  { id: "dense_fog", name: "Dense Fog", desc: "Sonar Ping is jammed this round", icon: "🌫️" },
  { id: "intel_leak", name: "Intel Leak", desc: "AI knows one of your ship positions from the start", icon: "🕵️" },
  { id: "double_salvo", name: "Double Salvo", desc: "AI fires twice per turn instead of once", icon: "⚡" },
  { id: "armored_fleet", name: "Armored Fleet", desc: "AI has 6 ships instead of 5", icon: "🛡️" },
  { id: "ghost_signal", name: "Ghost Signal", desc: "Sonar returns +1 false contact per scan", icon: "👻" },
  { id: "rapid_fire", name: "Rapid Fire", desc: "You fire 2 shots per turn, but so does the AI", icon: "🔥" },
  { id: "minefield", name: "Minefield", desc: "3 random cells are mines — hitting one costs you a turn", icon: "💥" },
];

// ── Ranks ────────────────────────────────────────────────────────────

function getRank(round: number): string {
  if (round <= 2) return "ENSIGN";
  if (round <= 4) return "LIEUTENANT";
  if (round <= 7) return "CAPTAIN";
  if (round <= 10) return "COMMANDER";
  if (round <= 15) return "ADMIRAL";
  if (round <= 20) return "FLEET ADMIRAL";
  return "SUPREME COMMANDER";
}

function getDifficulty(round: number): string {
  if (round <= 2) return "EASY";
  if (round <= 4) return "MODERATE";
  if (round <= 7) return "HARD";
  if (round <= 10) return "BRUTAL";
  if (round <= 15) return "NIGHTMARE";
  return "IMPOSSIBLE";
}

// ── Engine ───────────────────────────────────────────────────────────

export class DemoEngine {
  private playerShips: number[] = [];
  private aiShips: number[] = [];
  private shots: ShotState[] = [];
  private phase = Phase.PlacingShips;
  private playerHits = 0;
  private aiHits = 0;
  private aiShipTarget = SHIPS_PER_PLAYER;
  private winner = "";
  private playerAddr: string;
  private aiAddr = "0x00000000000000000000000000000AI";
  private playerTurn = true;

  private round = 1;
  private roundsWon = 0;
  private roundsLost = 0;
  private totalScore = 0;
  private winStreak = 0;
  private bestStreak = 0;
  private abilities: Ability[] = [];
  private roundHistory: RoundStats[] = [];
  private roundStartTime = 0;
  private abilitiesUsedThisRound = 0;
  private empActive = false;
  private aiHitMemory: number[] = [];
  private modifier: RoundModifier | null = null;
  private mines: number[] = [];
  private playerStunned = false;
  private revealedEnemyShips: number[] = [];

  constructor(playerAddr: string) {
    this.playerAddr = playerAddr;
    this.initRound();
  }

  private getAiShipCount(): number {
    if (this.modifier?.id === "armored_fleet") return 6;
    return SHIPS_PER_PLAYER;
  }

  private getSmartChance(): number {
    // Scales from 0 at round 1 to ~0.7 by round 20+
    return Math.min(0.7, (this.round - 1) * 0.05);
  }

  private initRound() {
    // Pick modifier for round 4+
    this.modifier = null;
    if (this.round >= 4) {
      const pool = MODIFIER_POOL.filter((m) => {
        if (m.id === "dense_fog" && this.round < 2) return false;
        return true;
      });
      this.modifier = pool[Math.floor(Math.random() * pool.length)];
    }

    this.aiShipTarget = this.getAiShipCount();
    this.aiShips = randomShips(this.aiShipTarget);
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
    this.playerStunned = false;
    this.revealedEnemyShips = [];

    // Place mines
    this.mines = [];
    if (this.modifier?.id === "minefield") {
      while (this.mines.length < 3) {
        const c = Math.floor(Math.random() * TOTAL_CELLS);
        if (!this.mines.includes(c)) this.mines.push(c);
      }
    }

    // Refresh abilities — uses scale up at higher rounds
    this.abilities = ABILITY_DEFS
      .filter((a) => a.unlockRound <= this.round)
      .map((a) => {
        let uses = a.maxUses;
        // Bonus uses at milestones
        if (a.type === "sonar" && this.round >= 6) uses = 3;
        if (a.type === "sonar" && this.round >= 15) uses = 4;
        if (a.type === "barrage" && this.round >= 10) uses = 2;
        if (a.type === "emp" && this.round >= 12) uses = 2;
        // Dense fog disables sonar
        if (a.type === "sonar" && this.modifier?.id === "dense_fog") uses = 0;
        return { ...a, uses, maxUses: uses };
      });
  }

  getCampaign(): CampaignState {
    return {
      round: this.round,
      roundsWon: this.roundsWon,
      roundsLost: this.roundsLost,
      totalScore: this.totalScore,
      winStreak: this.winStreak,
      bestStreak: this.bestStreak,
      abilities: this.abilities.map((a) => ({ ...a })),
      roundHistory: [...this.roundHistory],
      phase: this.phase === Phase.PlacingShips ? "placing"
        : this.phase === Phase.Battle ? "battle"
        : "roundEnd",
      difficulty: getDifficulty(this.round),
      rank: getRank(this.round),
      modifier: this.modifier,
      aiShipCount: this.aiShipTarget,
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
  getRevealedShips(): number[] { return [...this.revealedEnemyShips]; }
  getModifier(): RoundModifier | null { return this.modifier; }
  getAiShipTarget(): number { return this.aiShipTarget; }

  placeShips(positions: number[]): GameState {
    this.playerShips = positions;
    this.phase = Phase.Battle;
    this.playerTurn = true;

    // Intel leak: AI knows one ship position
    if (this.modifier?.id === "intel_leak" && this.playerShips.length > 0) {
      this.aiHitMemory.push(this.playerShips[Math.floor(Math.random() * this.playerShips.length)]);
    }

    return this.getGame();
  }

  // ── Abilities ──────────────────────────────────────────────────────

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
    let count = cells.filter((c) => this.aiShips.includes(c)).length;
    // Ghost signal adds a false contact
    if (this.modifier?.id === "ghost_signal") count += 1;
    return { count, cells };
  }

  useEmp(): boolean {
    const ability = this.abilities.find((a) => a.type === "emp");
    if (!ability || ability.uses <= 0) return false;
    ability.uses--;
    this.abilitiesUsedThisRound++;
    this.empActive = true;
    return true;
  }

  useRecon(): { cell: number } | null {
    const ability = this.abilities.find((a) => a.type === "recon");
    if (!ability || ability.uses <= 0) return null;
    ability.uses--;
    this.abilitiesUsedThisRound++;

    const alreadyTargeted = this.shots
      .filter((s) => s.shooter === this.playerAddr)
      .map((s) => s.targetCell);
    const unknownShips = this.aiShips.filter(
      (s) => !alreadyTargeted.includes(s) && !this.revealedEnemyShips.includes(s),
    );
    if (unknownShips.length === 0) return null;
    const revealed = unknownShips[Math.floor(Math.random() * unknownShips.length)];
    this.revealedEnemyShips.push(revealed);
    return { cell: revealed };
  }

  useAirstrike(row: number): { game: GameState; shots: ShotState[]; hitCells: number[]; missCells: number[] } {
    const ability = this.abilities.find((a) => a.type === "airstrike");
    if (!ability || ability.uses <= 0) {
      return { game: this.getGame(), shots: this.getShots(), hitCells: [], missCells: [] };
    }
    ability.uses--;
    this.abilitiesUsedThisRound++;

    const targets: number[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      targets.push(row * GRID_SIZE + c);
    }

    const alreadyTargeted = this.shots
      .filter((s) => s.shooter === this.playerAddr)
      .map((s) => s.targetCell);
    const newTargets = targets.filter((t) => !alreadyTargeted.includes(t));

    const hitCells: number[] = [];
    const missCells: number[] = [];

    for (const cell of newTargets) {
      const isHit = this.aiShips.includes(cell);
      if (isHit) { this.playerHits++; hitCells.push(cell); }
      else missCells.push(cell);
      this.shots.push({
        shooter: this.playerAddr,
        targetCell: cell,
        encryptedHit: "0xFHE_AIRSTRIKE",
        resolved: true,
        isHit,
      });
    }

    if (this.playerHits >= this.aiShipTarget) {
      this.phase = Phase.Finished;
      this.winner = this.playerAddr;
      this.finishRound();
      return { game: this.getGame(), shots: this.getShots(), hitCells, missCells };
    }

    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots(), hitCells, missCells };
  }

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
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        targets.push(r * GRID_SIZE + c);
      }
    }

    const alreadyTargeted = this.shots
      .filter((s) => s.shooter === this.playerAddr)
      .map((s) => s.targetCell);
    const newTargets = targets.filter((t) => !alreadyTargeted.includes(t));

    const hitCells: number[] = [];
    const missCells: number[] = [];

    for (const cell of newTargets) {
      const isHit = this.aiShips.includes(cell);
      if (isHit) { this.playerHits++; hitCells.push(cell); }
      else missCells.push(cell);
      this.shots.push({
        shooter: this.playerAddr,
        targetCell: cell,
        encryptedHit: "0xFHE_BARRAGE",
        resolved: true,
        isHit,
      });
    }

    if (this.playerHits >= this.aiShipTarget) {
      this.phase = Phase.Finished;
      this.winner = this.playerAddr;
      this.finishRound();
      return { game: this.getGame(), shots: this.getShots(), hitCells, missCells };
    }

    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots(), hitCells, missCells };
  }

  // ── Core fire ──────────────────────────────────────────────────────

  fire(cell: number): { game: GameState; shots: ShotState[] } {
    // Rough seas: chance to drift
    let actualCell = cell;
    if (this.modifier?.id === "rough_seas" && Math.random() < 0.15) {
      const neighbors = this.getNeighbors(cell);
      if (neighbors.length > 0) {
        actualCell = neighbors[Math.floor(Math.random() * neighbors.length)];
      }
    }

    // Check minefield
    if (this.mines.includes(actualCell)) {
      this.mines = this.mines.filter((m) => m !== actualCell);
      this.shots.push({
        shooter: this.playerAddr,
        targetCell: actualCell,
        encryptedHit: "0xFHE_MINE",
        resolved: true,
        isHit: false,
      });
      // Mine stuns: player loses next turn, AI gets a free shot
      this.playerTurn = false;
      this.aiFireBack();
      return { game: this.getGame(), shots: this.getShots() };
    }

    const isHit = this.aiShips.includes(actualCell);
    if (isHit) this.playerHits++;

    this.shots.push({
      shooter: this.playerAddr,
      targetCell: actualCell,
      encryptedHit: actualCell !== cell ? "0xFHE_DRIFTED" : "0xFHE_ENCRYPTED",
      resolved: true,
      isHit,
    });

    if (this.playerHits >= this.aiShipTarget) {
      this.phase = Phase.Finished;
      this.winner = this.playerAddr;
      this.finishRound();
      return { game: this.getGame(), shots: this.getShots() };
    }

    // Rapid fire: player gets second shot (handled in App.tsx)
    if (this.modifier?.id === "rapid_fire") {
      // Don't switch turns yet — App.tsx handles the second shot
      return { game: this.getGame(), shots: this.getShots() };
    }

    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots() };
  }

  // For rapid fire second shot — fires without AI retaliation check
  fireSecond(cell: number): { game: GameState; shots: ShotState[] } {
    const isHit = this.aiShips.includes(cell);
    if (isHit) this.playerHits++;

    this.shots.push({
      shooter: this.playerAddr,
      targetCell: cell,
      encryptedHit: "0xFHE_ENCRYPTED",
      resolved: true,
      isHit,
    });

    if (this.playerHits >= this.aiShipTarget) {
      this.phase = Phase.Finished;
      this.winner = this.playerAddr;
      this.finishRound();
      return { game: this.getGame(), shots: this.getShots() };
    }

    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots() };
  }

  // ── AI ─────────────────────────────────────────────────────────────

  private aiFireBack() {
    this.aiFireOnce();

    // Double salvo or rapid fire: AI fires twice
    if ((this.modifier?.id === "double_salvo" || this.modifier?.id === "rapid_fire") && this.phase !== Phase.Finished) {
      this.aiFireOnce();
    }

    if (this.phase !== Phase.Finished) {
      this.playerTurn = true;
    }
  }

  private aiFireOnce() {
    const aiTarget = this.pickAiTarget();
    let aiHit: boolean;

    if (this.empActive) {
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
    }
  }

  private pickAiTarget(): number {
    const targeted = this.shots
      .filter((s) => s.shooter === this.aiAddr)
      .map((s) => s.targetCell);
    const smartChance = this.getSmartChance();

    // Hunt mode: chase neighbors of past hits
    for (const hitCell of [...this.aiHitMemory].reverse()) {
      const neighbors = this.getNeighbors(hitCell);
      const untried = neighbors.filter((n) => !targeted.includes(n));
      if (untried.length > 0) {
        // Smart AI: chance to pick the actual ship neighbor
        if (Math.random() < smartChance) {
          const shipNeighbor = untried.find((n) => this.playerShips.includes(n));
          if (shipNeighbor !== undefined) return shipNeighbor;
        }
        return untried[Math.floor(Math.random() * untried.length)];
      }
    }

    // Smart snipe: chance to just find a ship
    if (this.round >= 2 && Math.random() < smartChance * 0.3) {
      const untargetedShips = this.playerShips.filter((s) => !targeted.includes(s));
      if (untargetedShips.length > 0) {
        return untargetedShips[Math.floor(Math.random() * untargetedShips.length)];
      }
    }

    // Checkerboard search (round 2+)
    if (this.round >= 2) {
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

  // ── Scoring ────────────────────────────────────────────────────────

  private finishRound() {
    const playerShotCount = this.shots.filter((s) => s.shooter === this.playerAddr).length;
    const aiShotCount = this.shots.filter((s) => s.shooter === this.aiAddr).length;
    const won = this.winner === this.playerAddr;
    const accuracy = playerShotCount > 0 ? (this.playerHits / playerShotCount) * 100 : 0;

    // Base score
    let score = won ? 1000 : 150;

    // Round bonus — higher rounds are worth more
    score += this.round * 100;

    // Accuracy bonus
    score += Math.round(accuracy * 5);

    // Damage penalty
    score -= this.aiHits * 80;

    // Ability bonus
    score += this.abilitiesUsedThisRound * 40;

    // Modifier bonus
    if (this.modifier) score += 200;

    // Win streak multiplier
    if (won) {
      this.winStreak++;
      if (this.winStreak > this.bestStreak) this.bestStreak = this.winStreak;
      if (this.winStreak >= 3) score = Math.round(score * (1 + (this.winStreak - 2) * 0.25));
    } else {
      this.winStreak = 0;
    }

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
      scoreGained: score,
      modifier: this.modifier,
    };
    this.roundHistory.push(stats);

    if (won) this.roundsWon++;
    else this.roundsLost++;
  }

  // ── Round management ───────────────────────────────────────────────

  canAdvance(): boolean {
    return true; // infinite
  }

  isCampaignOver(): boolean {
    // 3 consecutive losses end the campaign
    const recent = this.roundHistory.slice(-3);
    return recent.length >= 3 && recent.every((r) => !r.won);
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

  getUpcomingAbility(): Ability | null {
    const upcoming = ABILITY_DEFS.filter((a) => a.unlockRound > this.round).sort((a, b) => a.unlockRound - b.unlockRound);
    return upcoming.length > 0 ? { ...upcoming[0], uses: upcoming[0].maxUses } : null;
  }

  isRapidFire(): boolean {
    return this.modifier?.id === "rapid_fire";
  }
}
