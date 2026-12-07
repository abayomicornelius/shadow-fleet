export const SHADOW_FLEET_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS ?? "";

export const SHADOW_FLEET_ABI = [
  "function createGame() external returns (uint256)",
  "function joinGame(uint256 gameId) external",
  "function placeShips(uint256 gameId, bytes32[5] calldata encPositions, bytes[5] calldata proofs) external",
  "function fire(uint256 gameId, uint8 cell) external returns (uint256)",
  "function resolveShot(uint256 gameId, uint256 shotIndex, bytes calldata abiEncodedResult, bytes calldata decryptionProof) external",
  "function getGame(uint256 gameId) external view returns (address player1, address player2, uint8 phase, address currentTurn, uint8 p1Hits, uint8 p2Hits, address winner, uint256 shotCount)",
  "function getShot(uint256 gameId, uint256 shotIndex) external view returns (address shooter, uint8 targetCell, bytes32 encryptedHit, bool resolved, bool isHit)",
  "function gameCount() external view returns (uint256)",
  "function hasPlacedShips(uint256 gameId, address player) external view returns (bool)",
  "function cellTargeted(uint256 gameId, address player, uint8 cell) external view returns (bool)",
  "event GameCreated(uint256 indexed gameId, address indexed player1)",
  "event GameJoined(uint256 indexed gameId, address indexed player2)",
  "event ShipsPlaced(uint256 indexed gameId, address indexed player)",
  "event BattleStarted(uint256 indexed gameId)",
  "event ShotFired(uint256 indexed gameId, uint256 indexed shotIndex, address indexed shooter, uint8 targetCell, bytes32 encryptedHit)",
  "event ShotResolved(uint256 indexed gameId, uint256 indexed shotIndex, bool isHit)",
  "event GameOver(uint256 indexed gameId, address indexed winner)",
] as const;

export enum Phase {
  WaitingForOpponent = 0,
  PlacingShips = 1,
  Battle = 2,
  Finished = 3,
}

export interface GameState {
  player1: string;
  player2: string;
  phase: Phase;
  currentTurn: string;
  p1Hits: number;
  p2Hits: number;
  winner: string;
  shotCount: number;
}

export interface ShotState {
  shooter: string;
  targetCell: number;
  encryptedHit: string;
  resolved: boolean;
  isHit: boolean;
}

export const GRID_SIZE = 5;
export const TOTAL_CELLS = 25;
export const SHIPS_PER_PLAYER = 5;
