# Shadow Fleet

**Encrypted on-chain Battleship — naval combat where the fog of war is cryptographic.**

<p align="center">
  <img src="docs/banner.svg" alt="Shadow Fleet" width="600" />
</p>

Shadow Fleet is a full-featured naval strategy game built on [Zama's fhEVM](https://www.zama.org/). Ship positions are encrypted with **Fully Homomorphic Encryption** — neither your opponent, nor the blockchain itself, can see where your fleet is hiding. Hits and misses are computed directly on ciphertext, with only the boolean result ever revealed.

The game features an **infinite roguelike campaign** with boss battles, tactical upgrades, power-ups, combo scoring, and a reactive AI opponent — plus **local 2-player PvP** for head-to-head play on a single device.

---

## The Problem

Traditional on-chain games have a fundamental flaw: **all state is public**. In a game like Battleship, where hidden information is the entire point, a fully transparent blockchain makes the game unplayable — your opponent can simply read the contract storage to see where your ships are.

Existing workarounds (commit-reveal schemes, off-chain randomness oracles, trusted servers) all introduce compromises: either the game isn't truly on-chain, or it requires trusting a third party, or the reveal phase creates awkward UX where players can grief by refusing to reveal.

## The Solution

**Shadow Fleet** uses **Fully Homomorphic Encryption (FHE)** via the [Zama Protocol](https://www.zama.org/) to make Battleship work entirely on-chain — with *no trusted parties, no commit-reveal, and no off-chain computation*.

Ship positions are encrypted client-side and stored on-chain as FHE ciphertexts. When a player fires at a cell, the smart contract computes whether it's a hit or miss **directly on the encrypted data** using homomorphic operations. Only the boolean result (hit/miss) is ever decrypted — the actual ship positions remain encrypted throughout the entire game.

This isn't a game that *uses* encryption as a feature. It's a game that **cannot exist without it**.

---

## How It Works

### On-Chain Game Flow

```
┌──────────────────────────────────────────────────────────────────┐
│  1. CREATE         Player 1 creates a new game on-chain          │
│  2. JOIN           Player 2 joins with the game ID               │
│  3. DEPLOY SHIPS   Each player selects 5 cells, encrypts them    │
│                    client-side with fhevmjs, submits as euint8   │
│  4. BATTLE         Players alternate firing at cells             │
│                    Hit/miss computed on encrypted data via FHE    │
│  5. RESOLVE        Decryption proof submitted for each shot      │
│  6. VICTORY        First to sink all opponent ships wins         │
└──────────────────────────────────────────────────────────────────┘
```

### What Stays Encrypted

| Data | Encrypted? | Why |
|------|-----------|-----|
| Ship positions | **Yes** — `euint8` per cell | The core secret of the game |
| Shot target | No — public | Both players see where shots land |
| Hit/miss result | Encrypted → decrypted | Computed on encrypted grid, then revealed |
| Hit counter | No — public | Tracks progress toward victory |

### FHE Operations Used

When a player fires at cell `X`:

```solidity
// Convert target to encrypted type
euint8 target = FHE.asEuint8(cell);

// Check against each encrypted ship position
ebool hit = FHE.eq(ships[0], target);
for (uint8 i = 1; i < 5; i++) {
    hit = FHE.or(hit, FHE.eq(ships[i], target));
}

// Mark for public decryption — only the boolean is revealed
FHE.makePubliclyDecryptable(hit);
```

The contract never sees the actual ship positions. It operates on ciphertexts using `FHE.eq` (encrypted equality) and `FHE.or` (encrypted logical OR) to produce an encrypted boolean that is then made publicly decryptable.

### Fairness Guarantees

- **Ships are committed before battle** — once encrypted positions are on-chain, they cannot be changed
- **Hit computation is deterministic** — the same FHE operations on the same ciphertexts always produce the same result
- **Decryption is verified** — `FHE.checkSignatures` ensures the decrypted result matches the encrypted computation
- **No trusted parties** — everything runs on the Zama Protocol's threshold FHE network

---

## Game Modes

### Infinite Campaign (Solo vs AI)

Shadow Fleet is not a single match — it's an **infinite, endlessly escalating roguelike campaign** against an increasingly brutal AI commander. There is no round cap. Play until you fall.

Each round layers on more challenge: tougher AI, random modifiers, boss encounters, and environmental hazards. Between rounds, you pick tactical upgrades that compound across your run, Slay the Spire-style. The result is a game that gets genuinely harder *and* more interesting with every round.

**Campaign rules:**
- **3 consecutive losses** end the campaign (not total losses — keep winning to reset the counter)
- Score accumulates infinitely across rounds with escalating bonuses
- After-action report between rounds: accuracy, combo, damage, power-ups, modifier stats
- Upgrade picker after each win: choose 1 of 3 tactical upgrades to shape your build

### Local 2-Player PvP

**Hot-seat pass-and-play** for two human players on a single device:

- Each player places ships on their own turn with a **pass device** screen between turns (no peeking)
- Classified countdown + last-shot feedback on handoff
- Full battle phase with per-player shot isolation
- Side-by-side comparative stats on game over (shots, hits, accuracy)
- Rematch button for instant rematches

---

## Game Systems

### Difficulty Progression

| Rounds | Rank | Difficulty | AI Behavior |
|--------|------|-----------|-------------|
| 1–2 | ENSIGN | EASY | Random targeting |
| 3–4 | LIEUTENANT | MODERATE | Hunt-mode + checkerboard search |
| 5–7 | CAPTAIN | HARD | Aggressive hunting + 25% smart targeting |
| 8–10 | COMMANDER | BRUTAL | 45% smart targeting + periodic snipe |
| 11–15 | ADMIRAL | NIGHTMARE | 60% smart targeting + frequent snipes |
| 16+ | FLEET ADMIRAL → SUPREME COMMANDER | IMPOSSIBLE | 70%+ smart targeting, relentless AI |

### Boss Rounds (Every 5th Round)

Boss rounds are spike challenges with unique mechanics and bonus scoring:

| Round | Boss | Icon | Mechanic |
|-------|------|------|----------|
| 5 | **The Dreadnought** | 🚢 | 7 ships, AI fires twice per turn |
| 10 | **Twin Admirals** | 👥 | AI fires 3 times per turn, 6 ships |
| 15 | **The Phantom** | 👻 | AI relocates 1 ship every 4 of your shots |
| 20+ | **The Leviathan** | 🐙 | 8 ships, fires twice, knows 2 of your positions |

Boss rounds announce with a banner, unique AI taunts, and a +500 score bonus on victory.

### Tactical Upgrades (Roguelike Progression)

After each **win**, you pick 1 of 3 randomly offered upgrades from a pool of 12. Upgrades persist across your entire run and can stack up to 3×. This is the core build-crafting loop:

| Upgrade | Icon | Effect |
|---------|------|--------|
| **Sharp Eye** | 🎯 | +15% accuracy bonus to score each round |
| **Armor Plating** | 🛡️ | AI's first hit each round is negated |
| **Extended Sonar** | 📡 | Sonar scans a 5×5 area instead of 3×3 |
| **Rapid Reload** | 🔄 | +1 Torpedo Barrage use per round |
| **Ghost Fleet** | 👻 | Deploy 2 decoy cells that waste AI shots |
| **Repair Drone** | 🔧 | Negate 1 hit of damage per round |
| **Chain Reaction** | 💥 | Hits have 25% chance to splash an adjacent cell |
| **Double Intel** | 🛩️ | +1 Recon Drone use per round |
| **Reinforcements** | ⚓ | You place 6 ships instead of 5 |
| **Combo Master** | 🔥 | Combo starts at ×2 instead of ×1 |
| **Time Warp** | ⏰ | Every 3rd shot, fire again for free |
| **Bounty Hunter** | 💰 | +200 score per ship sunk |

Upgrades create emergent strategies: stack **Chain Reaction** + **Combo Master** for explosive hit chains, or build **Armor Plating** + **Repair Drone** + **Ghost Fleet** for a tanky survival run.

### Combo System

Consecutive hits build a **combo multiplier** displayed as a live counter in the battle HUD:

- Each consecutive hit increments the combo (×1, ×2, ×3…)
- A miss resets the combo to 0 (or ×1 with **Combo Master**)
- Combos of 3+ trigger a visual flash effect and score bonus
- Combos of 5+ glow red with intensified effects
- **Best combo** is tracked per round and shown in the after-action report
- Combo multiplier feeds directly into score: `maxCombo × 50` bonus points

### Power-Ups

Starting at round 2, **1–3 hidden power-up cells** are scattered across the enemy grid. Firing at a power-up cell collects it instantly (whether or not it's also a ship hit):

| Power-Up | Icon | Effect |
|----------|------|--------|
| **Extra Shot** | ⚡ | Fire again immediately — skip the AI's turn |
| **Column Scan** | 📊 | Reveals all enemy ships in a random column |
| **Emergency Shield** | 🛡️ | Blocks the next incoming enemy hit |
| **Score Boost** | 💰 | +500 points instantly |
| **Repair Kit** | 🔧 | Heals 1 point of damage taken |

Power-ups add a discovery layer on top of the core shooting loop — every cell might hold a surprise.

### Round Modifiers (Round 4+)

Starting at round 4 (non-boss rounds), each round applies a random modifier that changes the rules:

| Modifier | Icon | Effect |
|----------|------|--------|
| Rough Seas | 🌊 | 15% chance your shots drift to an adjacent cell |
| Dense Fog | 🌫️ | Sonar Ping is jammed for the round |
| Intel Leak | 🕵️ | AI knows one of your ship positions from the start |
| Double Salvo | ⚡ | AI fires twice per turn |
| Armored Fleet | 🛡️ | AI has +1 extra ship |
| Ghost Signal | 👻 | Sonar returns +1 false contact per scan |
| Rapid Fire | 🔥 | Both you and the AI fire 2 shots per turn |
| Minefield | 💥 | 3 hidden mines cost you a turn if hit |

### FHE-Powered Special Abilities

Each ability maps to a real FHE concept and unlocks at higher rounds:

| Ability | Icon | Uses | Unlocks | FHE Analogy |
|---------|------|------|---------|-------------|
| **Sonar Ping** | 📡 | 2 (3 at R6, 4 at R15) | Round 1 | Homomorphic probe — `FHE.eq` aggregation across a region without decrypting positions |
| **Torpedo Barrage** | 💣 | 1 (2 at R10) | Round 3 | Batched FHE evaluations — 5 cells computed in one operation |
| **EMP Shield** | 🛡️ | 1 (2 at R12) | Round 5 | Encrypted access control — selective denial of decryption rights |
| **Recon Drone** | 🛩️ | 1 | Round 8 | Selective FHE decryption — reveal one encrypted value while keeping the rest hidden |
| **Air Strike** | ✈️ | 1 | Round 12 | Bulk FHE computation — an entire row evaluated in a single pass |

Ability uses scale up at milestone rounds. Upgrades like **Extended Sonar**, **Rapid Reload**, and **Double Intel** further enhance them.

### AI Commander

The AI opponent is not a random number generator — it's a reactive adversary:

- **Hunt mode**: After scoring a hit, the AI systematically probes neighboring cells
- **Smart targeting**: Probability increases with round (up to 85% chance of choosing a cell near a ship)
- **Checkerboard optimization**: From round 2+, the AI uses a checkerboard firing pattern to cover the grid efficiently
- **Decoy awareness**: AI doesn't know which cells are Ghost Fleet decoys and can waste shots on them
- **Dynamic comms**: The AI taunts you with context-aware messages that change based on:
  - Difficulty level (easy bravado → hard tactical callouts)
  - Hit/miss events ("Direct hit. Your hull is breached." / "A miss. Recalculating...")
  - Who's winning ("Impressive... but insufficient." / "Surrender now.")
  - Boss encounters ("You dare challenge ME?")

### Scoring System

```
Score = Base + Round Bonus + Accuracy Bonus − Damage Penalty
      + Ability Bonus + Modifier Bonus + Boss Bonus
      + Combo Bonus + Power-Up Bonus + Bounty Bonus

Base:            1000 (win) / 150 (loss)
Round Bonus:     round × 100
Accuracy Bonus:  accuracy% × 5
Sharp Eye:       accuracy% × 1.5 × stacks (if upgrade held)
Damage Penalty:  hits_taken × 80
Ability Bonus:   abilities_used × 40
Modifier Bonus:  200 (if round had a modifier)
Boss Bonus:      500 (if boss round)
Combo Bonus:     maxCombo × 50
Power-Up Bonus:  power_ups_collected × 100
Bounty Hunter:   hits × 200 × stacks (if upgrade held)

Win Streak ×:    ×1.25 at 3-streak, +0.25 per additional consecutive win
```

---

## Visual & Audio Design

- **Animated ocean background** — canvas-based underwater scene with light rays, floating particles, and caustic wave patterns
- **CRT command-center aesthetic** — scanline overlay, vignette, monospace typography, panel glow effects
- **Radar sweep** — rotating scan animation on the enemy grid
- **Combo flash effects** — amber glow at 3×, red pulse at 5×
- **Boss banners** — animated warning indicators with boss name and mechanic description
- **Upgrade picker** — card-based selection UI with hover glow between rounds
- **Active upgrade strip** — persistent badges showing your current build
- **Power-up toasts** — instant feedback when hidden cells are discovered
- **AI comm feed** — italic red messages in the combat log showing AI reactions
- **Shield indicator** — glowing cyan overlay when Emergency Shield is active
- **Sound design** — Web Audio API synthesis for torpedoes, explosions, misses, encryption, combo hits, and victory/defeat fanfares
- **FHE encryption visualization** — matrix-rain cipher effect during ship deployment
- **Screen shake** — camera shake on incoming hits
- **Combat activity log** — real-time timestamped battle events with ability, power-up, and AI comm tracking
- **Glitch title animation** — chromatic aberration effect on the SHADOWFLEET logo
- **Pass-and-play screens** — classified-document countdown with last-shot feedback for PvP handoffs

---

## Architecture

```
┌───────────────────────────┐     ┌──────────────────────────┐
│   React Frontend          │────▶│  ShadowFleet.sol         │
│   (Vite + TypeScript)     │     │  (Solidity + fhEVM)      │
│                           │     │                          │
│  - Infinite campaign      │     │  - Encrypted ship storage│
│  - Roguelike upgrades     │     │  - FHE hit computation   │
│  - Boss encounters        │     │  - Turn management       │
│  - Power-up system        │     │  - Decryption proofs     │
│  - Combo scoring          │     │  - Input validation      │
│  - Local PvP engine       │     │  - Winner detection      │
│  - 5 tactical abilities   │     │                          │
│  - Reactive AI + comms    │     │                          │
│  - Sound engine           │     │                          │
│  - FHE visualization      │     │                          │
│  - Demo mode (no wallet)  │     │                          │
└───────────────────────────┘     └──────────────────────────┘
         │                               │
         │                               ▼
         │                    ┌──────────────────────────┐
         └───────────────────▶│  Zama Protocol (Sepolia)  │
                              │  Threshold FHE Network    │
                              │  - Key management         │
                              │  - Decryption proofs      │
                              └──────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Solidity 0.8.27 + `@fhevm/solidity` |
| FHE Runtime | Zama Protocol (fhEVM on Sepolia) |
| Development | Hardhat 3 + `@fhevm/hardhat-plugin` |
| Frontend | React 18 + Vite + TypeScript |
| Animation | HTML5 Canvas + CSS animations + keyframes |
| Audio | Web Audio API (synthesized SFX — no asset files) |
| Wallet | MetaMask (Sepolia testnet) |
| Encryption | `fhevmjs` client-side encryption |
| Testing | 12-test suite with fhEVM mock |

---

## Getting Started

### Prerequisites

- Node.js 20+
- MetaMask with Sepolia testnet ETH (for on-chain play)

### Smart Contract

```bash
# Install dependencies
npm install

# Run tests (local fhEVM mock — 12 tests)
npm test

# Deploy to Sepolia (option A: private key)
npx hardhat vars set DEPLOYER_PRIVATE_KEY "0xyour_private_key"

# Deploy to Sepolia (option B: mnemonic + Infura)
npx hardhat vars set MNEMONIC "your twelve word mnemonic"
npx hardhat vars set INFURA_API_KEY "your_infura_key"

# Deploy
npm run deploy:sepolia
```

### Frontend

```bash
cd frontend
npm install

# Set the deployed contract address (optional)
cp .env.example .env
# Edit .env: VITE_CONTRACT_ADDRESS=0xYourDeployedAddress

npm run dev
```

> **Demo mode**: If no `VITE_CONTRACT_ADDRESS` is set, the frontend runs the full game — infinite campaign with all systems (upgrades, bosses, power-ups, combos, abilities) and local PvP — against an AI opponent. No wallet or deployment required.

---

## Project Structure

```
shadow-fleet/
├── contracts/
│   └── ShadowFleet.sol            # FHE game contract — encrypted ship storage + hit computation
├── test/
│   └── ShadowFleet.ts             # 12-test suite: creation, joining, placement, battle, resolution
├── deploy/
│   └── deploy.ts                  # Hardhat deployment script for Sepolia
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx          # Nav bar with network indicator + wallet connect
│   │   │   ├── HeroLanding.tsx     # Landing page — glitch title, typed subtitle, mode selection
│   │   │   ├── ShipPlacement.tsx   # Ship deployment with counter bars + FHE visual
│   │   │   ├── BattleView.tsx      # Battle HUD — grids, abilities, combo counter, AI comms, upgrades
│   │   │   ├── GameOver.tsx        # On-chain victory/defeat stats
│   │   │   ├── RoundComplete.tsx   # Between-round: stats, upgrade picker, history, ability unlock
│   │   │   ├── PassDevice.tsx      # PvP pass-and-play handoff with countdown + last-shot feedback
│   │   │   ├── PvpGameOver.tsx     # PvP game-over with side-by-side comparative stats
│   │   │   ├── WaitingRoom.tsx     # Sonar animation waiting screen
│   │   │   ├── JoinGameModal.tsx   # Modal for joining on-chain games by ID
│   │   │   ├── GameBoard.tsx       # Interactive 5×5 grid with radar sweep + cell states
│   │   │   ├── OceanBackground.tsx # Canvas animated underwater scene (rays, particles, caustics)
│   │   │   └── FHEVisual.tsx       # Matrix-rain cipher animation for encryption events
│   │   ├── lib/
│   │   │   ├── contract.ts         # ABI, address, types, Phase enum, grid constants
│   │   │   ├── demoGame.ts         # Campaign engine: AI, upgrades, bosses, combos, power-ups, comms
│   │   │   ├── localMultiplayer.ts # Local PvP engine: 2-player hot-seat with turn isolation
│   │   │   ├── wallet.ts           # MetaMask connection + Sepolia chain switching
│   │   │   ├── sound.ts            # Web Audio API synthesized SFX (no asset files)
│   │   │   └── utils.ts            # Cell math, address formatting helpers
│   │   ├── styles/
│   │   │   └── global.css          # Full design system — CRT command-center theme
│   │   ├── App.tsx                 # Main app: campaign flow, PvP flow, ability/upgrade handlers
│   │   └── main.tsx                # Entry point
│   └── index.html
├── hardhat.config.ts               # Hardhat 3 + fhEVM plugin configuration
└── package.json
```

---

## Why This Game Needs FHE

Remove encryption from Shadow Fleet and you don't get a worse game — you get **no game at all**. Battleship's entire gameplay loop depends on hidden information:

1. **Ship placement** — if positions are public, there's nothing to guess
2. **Shot strategy** — without hidden ships, every shot is predetermined
3. **Tension** — the excitement comes from not knowing what's behind the fog

Commit-reveal won't work here because you'd need to reveal individual cells on demand while keeping the rest hidden — a property that only FHE provides. With FHE, the contract can answer "is this cell a ship?" without ever learning which cells are ships.

Every game system in Shadow Fleet — from abilities to boss mechanics to power-ups — builds on this core invariant: **information is hidden until computation reveals exactly one bit of it**. That's what makes FHE the right primitive, and that's what makes the game work.

## License

BSD-3-Clause-Clear — see [LICENSE](LICENSE) for details.

---

Built for [Zama Developer Program — Mainnet Season 5: Confidential Gaming](https://www.zama.org/post/zama-developer-program-mainnet-season-5-confidential-gaming)
