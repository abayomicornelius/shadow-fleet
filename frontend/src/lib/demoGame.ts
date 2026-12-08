import { Phase, GameState, ShotState, TOTAL_CELLS, SHIPS_PER_PLAYER, GRID_SIZE } from "./contract";

function randomShips(count: number = SHIPS_PER_PLAYER): number[] {
  const ships: number[] = [];
  while (ships.length < Math.min(count, TOTAL_CELLS)) {
    const cell = Math.floor(Math.random() * TOTAL_CELLS);
    if (!ships.includes(cell)) ships.push(cell);
  }
  return ships;
}

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ── Types ────────────────────────────────────────────────────────────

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

export interface TacticalUpgrade {
  id: string;
  name: string;
  desc: string;
  icon: string;
  stacks: number;
}

export interface PowerUp {
  cell: number;
  type: "extra_shot" | "reveal_col" | "shield" | "score_boost" | "repair";
  name: string;
  icon: string;
  collected: boolean;
}

export interface BossInfo {
  name: string;
  title: string;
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
  maxCombo: number;
  powerUpsCollected: number;
  isBoss: boolean;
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
  combo: number;
  maxCombo: number;
  upgrades: TacticalUpgrade[];
  isBossRound: boolean;
  bossInfo: BossInfo | null;
  powerUps: PowerUp[];
  aiComm: string | null;
  playerShipCount: number;
  shieldActive: boolean;
}

// ── Abilities ────────────────────────────────────────────────────────

const ABILITY_DEFS: Omit<Ability, "uses">[] = [
  { type: "sonar", name: "Sonar Ping", desc: "Reveals ship count in a 3x3 zone", icon: "[SN]", maxUses: 2, unlockRound: 1 },
  { type: "barrage", name: "Torpedo Barrage", desc: "Fire at a cell + 4 neighbors", icon: "[BG]", maxUses: 1, unlockRound: 3 },
  { type: "emp", name: "EMP Shield", desc: "Enemy's next shot guaranteed miss", icon: "[EM]", maxUses: 1, unlockRound: 5 },
  { type: "recon", name: "Recon Drone", desc: "Reveals one enemy ship position", icon: "[RC]", maxUses: 1, unlockRound: 8 },
  { type: "airstrike", name: "Air Strike", desc: "Bomb an entire row (5 cells)", icon: "[AS]", maxUses: 1, unlockRound: 12 },
];

// ── Modifiers ────────────────────────────────────────────────────────

const MODIFIER_POOL: RoundModifier[] = [
  { id: "rough_seas", name: "Rough Seas", desc: "15% chance your shots drift to an adjacent cell", icon: "~" },
  { id: "dense_fog", name: "Dense Fog", desc: "Sonar Ping is jammed this round", icon: "%" },
  { id: "intel_leak", name: "Intel Leak", desc: "AI knows one of your ship positions", icon: "!" },
  { id: "double_salvo", name: "Double Salvo", desc: "AI fires twice per turn", icon: ">>" },
  { id: "armored_fleet", name: "Armored Fleet", desc: "AI has +1 extra ship", icon: "+" },
  { id: "ghost_signal", name: "Ghost Signal", desc: "Sonar returns +1 false contact", icon: "?" },
  { id: "rapid_fire", name: "Rapid Fire", desc: "Both sides fire 2 shots per turn", icon: "##" },
  { id: "minefield", name: "Minefield", desc: "3 hidden mines cost you a turn", icon: "*" },
];

// ── Tactical Upgrades (roguelike picks) ──────────────────────────────

const UPGRADE_POOL: Omit<TacticalUpgrade, "stacks">[] = [
  { id: "sharp_eye", name: "Sharp Eye", desc: "+15% accuracy bonus to score each round", icon: "(+)" },
  { id: "armor_plating", name: "Armor Plating", desc: "AI's first hit each round is negated", icon: "[=]" },
  { id: "extended_sonar", name: "Extended Sonar", desc: "Sonar scans 5x5 area instead of 3x3", icon: "(((" },
  { id: "rapid_reload", name: "Rapid Reload", desc: "+1 Torpedo Barrage use per round", icon: "<<>" },
  { id: "ghost_fleet", name: "Ghost Fleet", desc: "Deploy 2 decoy cells that waste AI shots", icon: ":::" },
  { id: "repair_drone", name: "Repair Drone", desc: "Negate 1 hit of damage per round", icon: "[+]" },
  { id: "chain_reaction", name: "Chain Reaction", desc: "Hits have 25% chance to splash an adjacent cell", icon: ">>>" },
  { id: "double_intel", name: "Double Intel", desc: "+1 Recon Drone use per round", icon: "<=>" },
  { id: "reinforcements", name: "Reinforcements", desc: "You place 6 ships instead of 5", icon: "+++" },
  { id: "combo_master", name: "Combo Master", desc: "Combo starts at x2 instead of x1", icon: "x2!" },
  { id: "time_warp", name: "Time Warp", desc: "Every 3rd shot, fire again for free", icon: "<T>" },
  { id: "bounty_hunter", name: "Bounty Hunter", desc: "+200 score per ship sunk", icon: "[$]" },
];

// ── Boss Rounds ──────────────────────────────────────────────────────

function getBossInfo(round: number): BossInfo | null {
  if (round % 5 !== 0) return null;
  const tier = round / 5;
  const bosses: BossInfo[] = [
    { name: "DREADNOUGHT", title: "The Dreadnought", desc: "7 ships, AI fires twice", icon: "[DN]" },
    { name: "TWIN ADMIRALS", title: "Twin Admirals", desc: "AI fires 3 times per turn, 6 ships", icon: "[TA]" },
    { name: "THE PHANTOM", title: "The Phantom", desc: "AI relocates 1 ship every 4 of your shots", icon: "[PH]" },
    { name: "LEVIATHAN", title: "The Leviathan", desc: "8 ships, fires twice, knows 2 of your positions", icon: "[LV]" },
  ];
  return bosses[Math.min(tier - 1, bosses.length - 1)];
}

// ── Power-ups ────────────────────────────────────────────────────────

const POWERUP_DEFS = [
  { type: "extra_shot" as const, name: "Extra Shot", icon: ">>" },
  { type: "reveal_col" as const, name: "Column Scan", icon: "||" },
  { type: "shield" as const, name: "Emergency Shield", icon: "[=]" },
  { type: "score_boost" as const, name: "Score Boost", icon: "$$" },
  { type: "repair" as const, name: "Repair Kit", icon: "[+]" },
];

// ── AI Comms ─────────────────────────────────────────────────────────

const AI_COMMS: Record<string, string[]> = {
  easy: [
    "Initiating targeting sequence...",
    "Your fleet will not last long, Commander.",
    "Preparing salvo...",
  ],
  taunt_hit: [
    "Direct hit. Your hull is breached.",
    "Target acquired and eliminated.",
    "Another one down.",
    "Your fleet burns.",
  ],
  taunt_miss: [
    "A miss. Recalculating...",
    "Evasive maneuver detected.",
    "Your luck won't hold.",
  ],
  hard: [
    "I've analyzed your placement patterns.",
    "No corner is safe, Commander.",
    "My torpedoes have been optimized for your fleet.",
    "Resistance is statistically futile.",
  ],
  boss: [
    "You dare challenge ME?",
    "I am the apex predator of these waters.",
    "Your fleet is nothing but target practice.",
    "Prepare for total annihilation.",
  ],
  player_winning: [
    "Impressive... but insufficient.",
    "You got lucky. It won't last.",
    "Recalculating threat assessment...",
  ],
  player_losing: [
    "Surrender now and I may spare one vessel.",
    "Your fleet is in ruins, Commander.",
    "This was inevitable.",
  ],
};

// ── Ranks & Difficulty ───────────────────────────────────────────────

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
  private revealedEnemyShips: number[] = [];

  // New systems
  private combo = 0;
  private maxCombo = 0;
  private upgrades: TacticalUpgrade[] = [];
  private pendingUpgradeChoices: TacticalUpgrade[] | null = null;
  private bossInfo: BossInfo | null = null;
  private powerUps: PowerUp[] = [];
  private powerUpsCollected = 0;
  private decoys: number[] = [];
  private shieldActive = false;
  private repairUsed = false;
  private shotsSinceRelocate = 0;
  private playerShotCount = 0;
  private aiComm: string | null = null;
  private extraShotPending = false;
  private playerShipCount = SHIPS_PER_PLAYER;

  constructor(playerAddr: string) {
    this.playerAddr = playerAddr;
    this.initRound();
  }

  // ── Upgrade helpers ────────────────────────────────────────────────

  private hasUpgrade(id: string): boolean {
    return this.upgrades.some((u) => u.id === id);
  }

  private upgradeStacks(id: string): number {
    const u = this.upgrades.find((u) => u.id === id);
    return u ? u.stacks : 0;
  }

  // ── Init ───────────────────────────────────────────────────────────

  private getAiShipCount(): number {
    let count = SHIPS_PER_PLAYER;
    if (this.modifier?.id === "armored_fleet") count++;

    // Boss scaling
    if (this.bossInfo) {
      const tier = this.round / 5;
      if (tier === 1) count = 7;
      else if (tier === 2) count = 6;
      else if (tier >= 4) count = 8;
    }

    return Math.min(count, TOTAL_CELLS - 2);
  }

  private getSmartChance(): number {
    let base = Math.min(0.7, (this.round - 1) * 0.05);
    if (this.bossInfo) base += 0.1;
    return Math.min(0.85, base);
  }

  private initRound() {
    // Boss check
    this.bossInfo = getBossInfo(this.round);

    // Modifier for non-boss rounds 4+
    this.modifier = null;
    if (this.round >= 4 && !this.bossInfo) {
      this.modifier = pick(MODIFIER_POOL);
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
    this.revealedEnemyShips = [];
    this.combo = this.hasUpgrade("combo_master") ? 1 : 0;
    this.maxCombo = 0;
    this.powerUps = [];
    this.powerUpsCollected = 0;
    this.decoys = [];
    this.shieldActive = false;
    this.repairUsed = false;
    this.shotsSinceRelocate = 0;
    this.playerShotCount = 0;
    this.extraShotPending = false;

    // Player ship count (reinforcements upgrade)
    this.playerShipCount = this.hasUpgrade("reinforcements") ? 6 : SHIPS_PER_PLAYER;

    // Mines
    this.mines = [];
    if (this.modifier?.id === "minefield") {
      while (this.mines.length < 3) {
        const c = Math.floor(Math.random() * TOTAL_CELLS);
        if (!this.mines.includes(c)) this.mines.push(c);
      }
    }

    // Power-ups (round 2+, 1-3 per round)
    if (this.round >= 2) {
      const count = Math.min(3, 1 + Math.floor(this.round / 4));
      const available = Array.from({ length: TOTAL_CELLS }, (_, i) => i)
        .filter((c) => !this.aiShips.includes(c));
      const cells = shuffle(available).slice(0, count);
      this.powerUps = cells.map((cell) => {
        const def = pick(POWERUP_DEFS);
        return { cell, ...def, collected: false };
      });
    }

    // Abilities
    this.abilities = ABILITY_DEFS
      .filter((a) => a.unlockRound <= this.round)
      .map((a) => {
        let uses = a.maxUses;
        if (a.type === "sonar" && this.round >= 6) uses = 3;
        if (a.type === "sonar" && this.round >= 15) uses = 4;
        if (a.type === "barrage" && this.round >= 10) uses = 2;
        if (a.type === "emp" && this.round >= 12) uses = 2;
        // Upgrade bonuses
        if (a.type === "barrage" && this.hasUpgrade("rapid_reload")) uses += this.upgradeStacks("rapid_reload");
        if (a.type === "recon" && this.hasUpgrade("double_intel")) uses += this.upgradeStacks("double_intel");
        // Dense fog
        if (a.type === "sonar" && this.modifier?.id === "dense_fog") uses = 0;
        return { ...a, uses, maxUses: uses };
      });

    // AI comm
    if (this.bossInfo) {
      this.aiComm = pick(AI_COMMS.boss);
    } else if (this.round <= 2) {
      this.aiComm = pick(AI_COMMS.easy);
    } else {
      this.aiComm = pick(AI_COMMS.hard);
    }
  }

  // ── State getters ──────────────────────────────────────────────────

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
      combo: this.combo,
      maxCombo: this.maxCombo,
      upgrades: this.upgrades.map((u) => ({ ...u })),
      isBossRound: !!this.bossInfo,
      bossInfo: this.bossInfo,
      powerUps: this.powerUps.map((p) => ({ ...p })),
      aiComm: this.aiComm,
      playerShipCount: this.playerShipCount,
      shieldActive: this.shieldActive,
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
  getPlayerShipCount(): number { return this.playerShipCount; }
  isExtraShotPending(): boolean { return this.extraShotPending; }

  getPendingUpgradeChoices(): TacticalUpgrade[] | null {
    return this.pendingUpgradeChoices ? [...this.pendingUpgradeChoices] : null;
  }

  selectUpgrade(upgradeId: string) {
    if (!this.pendingUpgradeChoices) return;
    const chosen = this.pendingUpgradeChoices.find((u) => u.id === upgradeId);
    if (!chosen) return;
    const existing = this.upgrades.find((u) => u.id === upgradeId);
    if (existing) {
      existing.stacks++;
    } else {
      this.upgrades.push({ ...chosen, stacks: 1 });
    }
    this.pendingUpgradeChoices = null;
  }

  placeShips(positions: number[]): GameState {
    this.playerShips = positions;
    this.phase = Phase.Battle;
    this.playerTurn = true;

    // Ghost fleet decoys
    if (this.hasUpgrade("ghost_fleet")) {
      const freeSlots = Array.from({ length: TOTAL_CELLS }, (_, i) => i)
        .filter((c) => !this.playerShips.includes(c));
      this.decoys = shuffle(freeSlots).slice(0, 2 * this.upgradeStacks("ghost_fleet"));
    }

    // Intel leak
    if (this.modifier?.id === "intel_leak" && this.playerShips.length > 0) {
      this.aiHitMemory.push(this.playerShips[Math.floor(Math.random() * this.playerShips.length)]);
    }

    // Boss: Leviathan knows 2 positions
    if (this.bossInfo && this.round / 5 >= 4 && this.playerShips.length >= 2) {
      const shuffled = shuffle([...this.playerShips]);
      this.aiHitMemory.push(shuffled[0], shuffled[1]);
    }

    return this.getGame();
  }

  // ── Power-up handling ──────────────────────────────────────────────

  private checkPowerUp(cell: number): PowerUp | null {
    const pu = this.powerUps.find((p) => p.cell === cell && !p.collected);
    if (!pu) return null;
    pu.collected = true;
    this.powerUpsCollected++;

    switch (pu.type) {
      case "extra_shot":
        this.extraShotPending = true;
        break;
      case "reveal_col": {
        const col = Math.floor(Math.random() * GRID_SIZE);
        const targeted = this.shots.filter((s) => s.shooter === this.playerAddr).map((s) => s.targetCell);
        for (let r = 0; r < GRID_SIZE; r++) {
          const c = r * GRID_SIZE + col;
          if (this.aiShips.includes(c) && !targeted.includes(c) && !this.revealedEnemyShips.includes(c)) {
            this.revealedEnemyShips.push(c);
          }
        }
        break;
      }
      case "shield":
        this.shieldActive = true;
        break;
      case "score_boost":
        this.totalScore += 500;
        break;
      case "repair":
        if (this.aiHits > 0 && !this.repairUsed) {
          this.aiHits--;
          this.repairUsed = true;
        }
        break;
    }
    return pu;
  }

  // ── Abilities ──────────────────────────────────────────────────────

  useSonar(center: number): { count: number; cells: number[] } {
    const ability = this.abilities.find((a) => a.type === "sonar");
    if (!ability || ability.uses <= 0) return { count: 0, cells: [] };
    ability.uses--;
    this.abilitiesUsedThisRound++;

    const range = this.hasUpgrade("extended_sonar") ? 2 : 1;
    const row = Math.floor(center / GRID_SIZE);
    const col = center % GRID_SIZE;
    const cells: number[] = [];
    for (let dr = -range; dr <= range; dr++) {
      for (let dc = -range; dc <= range; dc++) {
        const r = row + dr, c = col + dc;
        if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
          cells.push(r * GRID_SIZE + c);
        }
      }
    }
    let count = cells.filter((c) => this.aiShips.includes(c)).length;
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
    const targeted = this.shots.filter((s) => s.shooter === this.playerAddr).map((s) => s.targetCell);
    const unknown = this.aiShips.filter((s) => !targeted.includes(s) && !this.revealedEnemyShips.includes(s));
    if (unknown.length === 0) return null;
    const revealed = pick(unknown);
    this.revealedEnemyShips.push(revealed);
    return { cell: revealed };
  }

  useAirstrike(row: number): { game: GameState; shots: ShotState[]; hitCells: number[]; missCells: number[]; powerUp: PowerUp | null } {
    const ability = this.abilities.find((a) => a.type === "airstrike");
    if (!ability || ability.uses <= 0) return { game: this.getGame(), shots: this.getShots(), hitCells: [], missCells: [], powerUp: null };
    ability.uses--;
    this.abilitiesUsedThisRound++;
    const targets = Array.from({ length: GRID_SIZE }, (_, c) => row * GRID_SIZE + c);
    const targeted = this.shots.filter((s) => s.shooter === this.playerAddr).map((s) => s.targetCell);
    const newTargets = targets.filter((t) => !targeted.includes(t));
    const hitCells: number[] = [];
    const missCells: number[] = [];
    let foundPu: PowerUp | null = null;
    for (const cell of newTargets) {
      const isHit = this.aiShips.includes(cell);
      if (isHit) { this.playerHits++; hitCells.push(cell); this.combo++; } else { this.combo = this.hasUpgrade("combo_master") ? 1 : 0; missCells.push(cell); }
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.shots.push({ shooter: this.playerAddr, targetCell: cell, encryptedHit: "0xFHE_AIRSTRIKE", resolved: true, isHit });
      const pu = this.checkPowerUp(cell);
      if (pu) foundPu = pu;
    }
    if (this.playerHits >= this.aiShipTarget) { this.phase = Phase.Finished; this.winner = this.playerAddr; this.finishRound(); return { game: this.getGame(), shots: this.getShots(), hitCells, missCells, powerUp: foundPu }; }
    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots(), hitCells, missCells, powerUp: foundPu };
  }

  useBarrage(center: number): { game: GameState; shots: ShotState[]; hitCells: number[]; missCells: number[]; powerUp: PowerUp | null } {
    const ability = this.abilities.find((a) => a.type === "barrage");
    if (!ability || ability.uses <= 0) return { game: this.getGame(), shots: this.getShots(), hitCells: [], missCells: [], powerUp: null };
    ability.uses--;
    this.abilitiesUsedThisRound++;
    const row = Math.floor(center / GRID_SIZE);
    const col = center % GRID_SIZE;
    const targets = [center];
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) targets.push(r * GRID_SIZE + c);
    }
    const targeted = this.shots.filter((s) => s.shooter === this.playerAddr).map((s) => s.targetCell);
    const newTargets = targets.filter((t) => !targeted.includes(t));
    const hitCells: number[] = [];
    const missCells: number[] = [];
    let foundPu: PowerUp | null = null;
    for (const cell of newTargets) {
      const isHit = this.aiShips.includes(cell);
      if (isHit) { this.playerHits++; hitCells.push(cell); this.combo++; } else { this.combo = this.hasUpgrade("combo_master") ? 1 : 0; missCells.push(cell); }
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.shots.push({ shooter: this.playerAddr, targetCell: cell, encryptedHit: "0xFHE_BARRAGE", resolved: true, isHit });
      const pu = this.checkPowerUp(cell);
      if (pu) foundPu = pu;
    }
    if (this.playerHits >= this.aiShipTarget) { this.phase = Phase.Finished; this.winner = this.playerAddr; this.finishRound(); return { game: this.getGame(), shots: this.getShots(), hitCells, missCells, powerUp: foundPu }; }
    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots(), hitCells, missCells, powerUp: foundPu };
  }

  // ── Core fire ──────────────────────────────────────────────────────

  fire(cell: number): { game: GameState; shots: ShotState[]; powerUp: PowerUp | null; chainHit: number | null } {
    this.extraShotPending = false;
    let actualCell = cell;
    if (this.modifier?.id === "rough_seas" && Math.random() < 0.15) {
      const neighbors = this.getNeighbors(cell);
      if (neighbors.length > 0) actualCell = pick(neighbors);
    }

    // Mine check
    if (this.mines.includes(actualCell)) {
      this.mines = this.mines.filter((m) => m !== actualCell);
      this.combo = this.hasUpgrade("combo_master") ? 1 : 0;
      this.shots.push({ shooter: this.playerAddr, targetCell: actualCell, encryptedHit: "0xFHE_MINE", resolved: true, isHit: false });
      this.playerTurn = false;
      this.aiFireBack();
      return { game: this.getGame(), shots: this.getShots(), powerUp: null, chainHit: null };
    }

    const isHit = this.aiShips.includes(actualCell);
    if (isHit) {
      this.playerHits++;
      this.combo++;
    } else {
      this.combo = this.hasUpgrade("combo_master") ? 1 : 0;
    }
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    this.shots.push({ shooter: this.playerAddr, targetCell: actualCell, encryptedHit: actualCell !== cell ? "0xFHE_DRIFTED" : "0xFHE_ENCRYPTED", resolved: true, isHit });
    this.playerShotCount++;

    // Power-up check
    const foundPu = this.checkPowerUp(actualCell);

    // Chain reaction
    let chainHit: number | null = null;
    if (isHit && this.hasUpgrade("chain_reaction") && Math.random() < 0.25) {
      const neighbors = this.getNeighbors(actualCell);
      const targeted = this.shots.filter((s) => s.shooter === this.playerAddr).map((s) => s.targetCell);
      const untried = neighbors.filter((n) => !targeted.includes(n));
      if (untried.length > 0) {
        const chainCell = pick(untried);
        const chainIsHit = this.aiShips.includes(chainCell);
        if (chainIsHit) { this.playerHits++; this.combo++; }
        this.shots.push({ shooter: this.playerAddr, targetCell: chainCell, encryptedHit: "0xFHE_CHAIN", resolved: true, isHit: chainIsHit });
        if (chainIsHit) chainHit = chainCell;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      }
    }

    // Phantom boss: relocate a ship every 4 shots
    if (this.bossInfo?.name === "THE PHANTOM") {
      this.shotsSinceRelocate++;
      if (this.shotsSinceRelocate >= 4) {
        this.shotsSinceRelocate = 0;
        const targeted = this.shots.filter((s) => s.shooter === this.playerAddr).map((s) => s.targetCell);
        const alive = this.aiShips.filter((s) => !targeted.includes(s) || !this.shots.find((sh) => sh.targetCell === s && sh.isHit));
        if (alive.length > 0) {
          const toMove = pick(alive);
          const free = Array.from({ length: TOTAL_CELLS }, (_, i) => i)
            .filter((c) => !this.aiShips.includes(c) && !targeted.includes(c));
          if (free.length > 0) {
            const idx = this.aiShips.indexOf(toMove);
            this.aiShips[idx] = pick(free);
          }
        }
      }
    }

    if (this.playerHits >= this.aiShipTarget) {
      this.phase = Phase.Finished;
      this.winner = this.playerAddr;
      this.finishRound();
      return { game: this.getGame(), shots: this.getShots(), powerUp: foundPu, chainHit };
    }

    // Time warp: every 3rd shot fires again
    if (this.hasUpgrade("time_warp") && this.playerShotCount % 3 === 0) {
      this.extraShotPending = true;
      return { game: this.getGame(), shots: this.getShots(), powerUp: foundPu, chainHit };
    }

    // Extra shot from power-up
    if (this.extraShotPending) {
      return { game: this.getGame(), shots: this.getShots(), powerUp: foundPu, chainHit };
    }

    if (this.modifier?.id === "rapid_fire") {
      return { game: this.getGame(), shots: this.getShots(), powerUp: foundPu, chainHit };
    }

    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots(), powerUp: foundPu, chainHit };
  }

  fireSecond(cell: number): { game: GameState; shots: ShotState[] } {
    this.extraShotPending = false;
    const isHit = this.aiShips.includes(cell);
    if (isHit) { this.playerHits++; this.combo++; } else { this.combo = this.hasUpgrade("combo_master") ? 1 : 0; }
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.shots.push({ shooter: this.playerAddr, targetCell: cell, encryptedHit: "0xFHE_ENCRYPTED", resolved: true, isHit });
    this.playerShotCount++;
    if (this.playerHits >= this.aiShipTarget) { this.phase = Phase.Finished; this.winner = this.playerAddr; this.finishRound(); return { game: this.getGame(), shots: this.getShots() }; }
    this.playerTurn = false;
    this.aiFireBack();
    return { game: this.getGame(), shots: this.getShots() };
  }

  // ── AI ─────────────────────────────────────────────────────────────

  private aiFireBack() {
    this.aiFireOnce();
    // Boss and modifier double/triple fire
    const bossTier = this.bossInfo ? this.round / 5 : 0;
    const extraShots = (this.modifier?.id === "double_salvo" || this.modifier?.id === "rapid_fire") ? 1
      : bossTier === 1 ? 1 : bossTier === 2 ? 2 : bossTier >= 4 ? 1 : 0;
    for (let i = 0; i < extraShots && this.phase !== Phase.Finished; i++) {
      this.aiFireOnce();
    }
    if (this.phase !== Phase.Finished) this.playerTurn = true;

    // AI comm based on state
    if (this.phase !== Phase.Finished) {
      if (this.aiHits > this.playerHits) this.aiComm = pick(AI_COMMS.player_losing);
      else if (this.playerHits > this.aiHits) this.aiComm = pick(AI_COMMS.player_winning);
    }
  }

  private aiFireOnce() {
    const aiTarget = this.pickAiTarget();
    let aiHit: boolean;

    if (this.empActive) {
      aiHit = false;
      this.empActive = false;
    } else if (this.shieldActive) {
      aiHit = false;
      this.shieldActive = false;
    } else {
      aiHit = this.playerShips.includes(aiTarget);
    }

    // Decoys absorb hits
    if (!aiHit && this.decoys.includes(aiTarget)) {
      this.decoys = this.decoys.filter((d) => d !== aiTarget);
    }

    // Armor plating: first hit negated
    if (aiHit && this.hasUpgrade("armor_plating") && this.aiHits === 0) {
      aiHit = false;
    }

    // Repair drone: negate 1 hit
    if (aiHit && this.hasUpgrade("repair_drone") && !this.repairUsed) {
      aiHit = false;
      this.repairUsed = true;
    }

    if (aiHit) {
      this.aiHits++;
      this.aiHitMemory.push(aiTarget);
      this.aiComm = pick(AI_COMMS.taunt_hit);
    } else {
      this.aiComm = pick(AI_COMMS.taunt_miss);
    }

    this.shots.push({ shooter: this.aiAddr, targetCell: aiTarget, encryptedHit: "0xFHE_ENCRYPTED", resolved: true, isHit: aiHit });

    if (this.aiHits >= this.playerShipCount) {
      this.phase = Phase.Finished;
      this.winner = this.aiAddr;
      this.finishRound();
    }
  }

  private pickAiTarget(): number {
    const targeted = this.shots.filter((s) => s.shooter === this.aiAddr).map((s) => s.targetCell);
    const smartChance = this.getSmartChance();

    // Hunt mode
    for (const hitCell of [...this.aiHitMemory].reverse()) {
      const neighbors = this.getNeighbors(hitCell);
      const untried = neighbors.filter((n) => !targeted.includes(n));
      if (untried.length > 0) {
        if (Math.random() < smartChance) {
          const shipN = untried.find((n) => this.playerShips.includes(n));
          if (shipN !== undefined) return shipN;
        }
        return pick(untried);
      }
    }

    // Smart snipe
    if (this.round >= 2 && Math.random() < smartChance * 0.3) {
      const untargetedShips = this.playerShips.filter((s) => !targeted.includes(s));
      if (untargetedShips.length > 0) return pick(untargetedShips);
    }

    // Target decoys sometimes (AI doesn't know they're decoys)
    if (this.decoys.length > 0 && Math.random() < 0.3) {
      const untargetedDecoys = this.decoys.filter((d) => !targeted.includes(d));
      if (untargetedDecoys.length > 0) return pick(untargetedDecoys);
    }

    // Checkerboard
    if (this.round >= 2) {
      const cb = [];
      for (let i = 0; i < TOTAL_CELLS; i++) {
        const r = Math.floor(i / GRID_SIZE), c = i % GRID_SIZE;
        if ((r + c) % 2 === 0 && !targeted.includes(i)) cb.push(i);
      }
      if (cb.length > 0) return pick(cb);
    }

    return this.randomUntargeted(targeted);
  }

  private randomUntargeted(targeted: number[]): number {
    let cell: number;
    do { cell = Math.floor(Math.random() * TOTAL_CELLS); } while (targeted.includes(cell));
    return cell;
  }

  private getNeighbors(cell: number): number[] {
    const r = Math.floor(cell / GRID_SIZE), c = cell % GRID_SIZE;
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

    let score = won ? 1000 : 150;
    score += this.round * 100;
    score += Math.round(accuracy * 5);
    if (this.hasUpgrade("sharp_eye")) score += Math.round(accuracy * 1.5 * this.upgradeStacks("sharp_eye"));
    score -= this.aiHits * 80;
    score += this.abilitiesUsedThisRound * 40;
    if (this.modifier) score += 200;
    if (this.bossInfo) score += 500;
    score += this.maxCombo * 50;
    if (this.hasUpgrade("bounty_hunter")) score += this.playerHits * 200 * this.upgradeStacks("bounty_hunter");
    score += this.powerUpsCollected * 100;

    if (won) {
      this.winStreak++;
      if (this.winStreak > this.bestStreak) this.bestStreak = this.winStreak;
      if (this.winStreak >= 3) score = Math.round(score * (1 + (this.winStreak - 2) * 0.25));
    } else {
      this.winStreak = 0;
    }

    score = Math.max(0, score);
    this.totalScore += score;

    this.roundHistory.push({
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
      maxCombo: this.maxCombo,
      powerUpsCollected: this.powerUpsCollected,
      isBoss: !!this.bossInfo,
    });

    if (won) {
      this.roundsWon++;
      // Generate upgrade choices
      const available = UPGRADE_POOL.filter((u) => {
        const existing = this.upgrades.find((e) => e.id === u.id);
        return !existing || existing.stacks < 3;
      });
      if (available.length >= 3) {
        this.pendingUpgradeChoices = shuffle(available).slice(0, 3).map((u) => ({ ...u, stacks: 1 }));
      } else if (available.length > 0) {
        this.pendingUpgradeChoices = available.map((u) => ({ ...u, stacks: 1 }));
      }
    } else {
      this.roundsLost++;
    }
  }

  // ── Round management ───────────────────────────────────────────────

  canAdvance(): boolean { return true; }

  isCampaignOver(): boolean {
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
    if (justUnlocked && this.winner === this.playerAddr) return { ...justUnlocked, uses: justUnlocked.maxUses };
    return null;
  }

  isRapidFire(): boolean { return this.modifier?.id === "rapid_fire"; }
}
