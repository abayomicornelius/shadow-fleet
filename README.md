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

## Architecture

```
┌──────────────────┐     ┌──────────────────────────┐
│   React Frontend │────▶│  ShadowFleet.sol         │
│   (Vite + TS)    │     │  (Solidity + fhEVM)      │
│                  │     │                          │
│  - Ship placement│     │  - Encrypted ship storage│
│  - Battle grid   │     │  - FHE hit computation   │
│  - Shot history  │     │  - Turn management       │
│  - fhevmjs enc.  │     │  - Public decryption     │
└──────────────────┘     └──────────────────────────┘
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

# Run tests (local fhEVM mock)
npm test

# Deploy to Sepolia
npx hardhat vars set MNEMONIC "your twelve word mnemonic"
npx hardhat vars set INFURA_API_KEY "your_infura_key"
npm run deploy:sepolia
```

### Frontend

```bash
cd frontend
npm install

# Set the deployed contract address
cp .env.example .env
# Edit .env with your contract address

npm run dev
```

## Project Structure

```
shadow-fleet/
├── contracts/
│   └── ShadowFleet.sol       # Main game contract with FHE
├── test/
│   └── ShadowFleet.ts        # Comprehensive test suite
├── deploy/
│   └── deploy.ts             # Hardhat deployment script
├── frontend/
│   ├── src/
│   │   ├── components/        # React UI components
│   │   │   ├── Header.tsx
│   │   │   ├── HeroLanding.tsx
│   │   │   ├── ShipPlacement.tsx
│   │   │   ├── BattleView.tsx
│   │   │   ├── GameOver.tsx
│   │   │   ├── WaitingRoom.tsx
│   │   │   ├── JoinGameModal.tsx
│   │   │   └── GameBoard.tsx
│   │   ├── lib/               # Utilities and contract config
│   │   └── styles/            # Global styles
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
