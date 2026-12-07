# Shadow Fleet

**Encrypted on-chain Battleship — naval combat where the fog of war is cryptographic.**

<p align="center">
  <img src="docs/banner.svg" alt="Shadow Fleet" width="600" />
</p>

## The Problem

Traditional on-chain games have a fundamental flaw: **all state is public**. In a game like Battleship, where hidden information is the entire point, a fully transparent blockchain makes the game unplayable — your opponent can simply read the contract storage to see where your ships are.

Existing workarounds (commit-reveal schemes, off-chain randomness oracles, trusted servers) all introduce compromises: either the game isn't truly on-chain, or it requires trusting a third party, or the reveal phase creates awkward UX where players can grief by refusing to reveal.

## The Solution

**Shadow Fleet** uses **Fully Homomorphic Encryption (FHE)** via the [Zama Protocol](https://www.zama.org/) to make Battleship work entirely on-chain — with *no trusted parties, no commit-reveal, and no off-chain computation*.

Ship positions are encrypted client-side and stored on-chain as FHE ciphertexts. When a player fires at a cell, the smart contract computes whether it's a hit or miss **directly on the encrypted data** using homomorphic operations. Only the boolean result (hit/miss) is ever decrypted — the actual ship positions remain encrypted throughout the entire game.

This isn't a game that *uses* encryption as a feature. It's a game that **cannot exist without it**.

## How It Works

### Game Flow

```
┌─────────────────────────────────────────────────────────────┐
│  1. CREATE         Player 1 creates a new game              │
│  2. JOIN           Player 2 joins with the game ID          │
│  3. DEPLOY SHIPS   Each player selects 5 cells, encrypts    │
│                    them with FHE, and submits on-chain       │
│  4. BATTLE         Players alternate firing at cells         │
│                    Hit/miss computed on encrypted data       │
│  5. RESOLVE        Decryption proof submitted for each shot  │
│  6. VICTORY        First to sink all 5 ships wins           │
└─────────────────────────────────────────────────────────────┘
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

### Fairness

- **Ships are committed before battle** — once encrypted positions are on-chain, they cannot be changed
- **Hit computation is deterministic** — the same FHE operations on the same ciphertexts always produce the same result
- **Decryption is verified** — `FHE.checkSignatures` ensures the decrypted result matches the encrypted computation
- **No trusted parties** — everything runs on the Zama Protocol's threshold FHE network

## Gameplay Features

### 3-Round Campaign

Shadow Fleet is not a single match — it's a **3-round escalating campaign** against an AI opponent (demo) or another player (on-chain).

| Round | Difficulty | AI Behavior | Unlocks |
|-------|-----------|-------------|---------|
| **1** | ENSIGN | Random targeting | — |
| **2** | CAPTAIN | Hunt-mode (tracks hit neighbors) + checkerboard search | 📡 Sonar Ping |
| **3** | ADMIRAL | Aggressive hunting + 40% smart targeting | 💣 Torpedo Barrage, 🛡️ EMP Shield |

**Campaign rules:**
- Two losses end the campaign early
- Score accumulates across rounds (base + accuracy bonus − damage penalty + ability bonus)
- After-action report between rounds shows accuracy, shots, time, and damage stats

### FHE-Powered Special Abilities

Each ability maps to a real FHE concept:

| Ability | Icon | Uses | Round | Description |
|---------|------|------|-------|-------------|
| **Sonar Ping** | 📡 | 2 per round | 2+ | Homomorphic probe — reveals ship count in a 3×3 zone without decrypting individual positions. Models `FHE.eq` aggregation across a region. |
| **Torpedo Barrage** | 💣 | 1 per round | 3 | Fires at a cell plus its 4 orthogonal neighbors in one turn. Represents batched FHE evaluations. |
| **EMP Shield** | 🛡️ | 1 per round | 3 | Jams enemy sensors — their next shot is guaranteed to miss. Models encrypted access control. |

### Scoring System

```
Score = Base + Accuracy Bonus − Damage Penalty + Ability Bonus

Base:            1000 (win) / 200 (loss)
Accuracy Bonus:  accuracy% × 5
Damage Penalty:  hits_taken × 100
Ability Bonus:   abilities_used × 50
```

### Visual & Audio Design

- **Animated ocean background** — canvas-based underwater scene with light rays, particles, and caustic waves
- **CRT command-center aesthetic** — scanline overlay, vignette, monospace typography
- **Radar sweep** — rotating scan animation on the enemy grid
- **Sound design** — Web Audio API synthesis for torpedoes, explosions, misses, encryption, and victory/defeat
- **FHE encryption visualization** — matrix-rain cipher effect during ship deployment
- **Screen shake** — camera shake on incoming hits
- **Combat activity log** — real-time timestamped battle events with ability tracking
- **Glitch title animation** — chromatic aberration effect on the SHADOWFLEET logo

## Architecture

```
┌──────────────────────┐     ┌──────────────────────────┐
│   React Frontend     │────▶│  ShadowFleet.sol         │
│   (Vite + TS)        │     │  (Solidity + fhEVM)      │
│                      │     │                          │
│  - Ship placement    │     │  - Encrypted ship storage│
│  - Battle grids      │     │  - FHE hit computation   │
│  - Campaign engine   │     │  - Turn management       │
│  - Abilities system  │     │  - Public decryption     │
│  - Sound engine      │     │  - Input validation      │
│  - FHE visualization │     │  - Winner detection      │
│  - Demo AI opponent  │     │                          │
│  - fhevmjs enc.     │     │                          │
└──────────────────────┘     └──────────────────────────┘
         │                          │
         │                          ▼
         │               ┌──────────────────────────┐
         └──────────────▶│  Zama Protocol (Sepolia)  │
                         │  Threshold FHE Network    │
                         │  - Key management         │
                         │  - Decryption proofs       │
                         └──────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Solidity 0.8.27 + `@fhevm/solidity` |
| FHE Runtime | Zama Protocol (fhEVM on Sepolia) |
| Development | Hardhat + `@fhevm/hardhat-plugin` |
| Frontend | React 18 + Vite + TypeScript |
| Animation | HTML5 Canvas + CSS animations |
| Audio | Web Audio API (synthesized SFX) |
| Wallet | MetaMask (Sepolia testnet) |
| Encryption | `fhevmjs` client-side encryption |

## Getting Started

### Prerequisites

- Node.js 20+
- MetaMask with Sepolia testnet ETH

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

# Set the deployed contract address
cp .env.example .env
# Edit .env: VITE_CONTRACT_ADDRESS=0xYourDeployedAddress

npm run dev
```

> **Demo mode**: If no `VITE_CONTRACT_ADDRESS` is set, the frontend runs a full demo campaign against an AI opponent with all features — no wallet or deployment required.

## Project Structure

```
shadow-fleet/
├── contracts/
│   └── ShadowFleet.sol          # Main game contract with FHE
├── test/
│   └── ShadowFleet.ts           # 12-test comprehensive suite
├── deploy/
│   └── deploy.ts                # Hardhat deployment script
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx        # Nav bar with network indicator
│   │   │   ├── HeroLanding.tsx   # Landing with glitch title + typing animation
│   │   │   ├── ShipPlacement.tsx # Ship deployment with FHE visual
│   │   │   ├── BattleView.tsx    # Dual-grid battle with HUD + abilities + log
│   │   │   ├── GameOver.tsx      # Victory/defeat with stats
│   │   │   ├── RoundComplete.tsx # Between-round stats + ability unlock
│   │   │   ├── WaitingRoom.tsx   # Sonar animation waiting screen
│   │   │   ├── JoinGameModal.tsx # Modal for joining games by ID
│   │   │   ├── GameBoard.tsx     # Interactive grid with radar sweep
│   │   │   ├── OceanBackground.tsx # Canvas animated underwater scene
│   │   │   └── FHEVisual.tsx     # Matrix-rain encryption animation
│   │   ├── lib/
│   │   │   ├── contract.ts       # ABI, address, types
│   │   │   ├── demoGame.ts       # Campaign engine, AI, abilities, scoring
│   │   │   ├── wallet.ts         # MetaMask connection + chain switching
│   │   │   ├── sound.ts          # Web Audio API synthesized SFX
│   │   │   └── utils.ts          # Cell math, address formatting
│   │   ├── styles/
│   │   │   └── global.css        # Full design system (command-center theme)
│   │   ├── App.tsx               # Main app with campaign flow
│   │   └── main.tsx              # Entry point
│   └── index.html
├── hardhat.config.ts
└── package.json
```

## Why This Game Needs FHE

Remove encryption from Shadow Fleet and you don't get a worse game — you get **no game at all**. Battleship's entire gameplay loop depends on hidden information:

1. **Ship placement** — if positions are public, there's nothing to guess
2. **Shot strategy** — without hidden ships, every shot is predetermined
3. **Tension** — the excitement comes from not knowing what's behind the fog

Commit-reveal won't work here because you'd need to reveal individual cells on demand while keeping the rest hidden — a property that only FHE provides. With FHE, the contract can answer "is this cell a ship?" without ever learning which cells are ships.

## License

BSD-3-Clause-Clear — see [LICENSE](LICENSE) for details.

---

Built for [Zama Developer Program — Mainnet Season 5: Confidential Gaming](https://www.zama.org/post/zama-developer-program-mainnet-season-5-confidential-gaming)
