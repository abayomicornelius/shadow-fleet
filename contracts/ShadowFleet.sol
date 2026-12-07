// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title ShadowFleet — Encrypted On-Chain Battleship
/// @notice A 2-player naval combat game where ship positions are encrypted with
///         FHE. Neither player — nor the blockchain itself — can see where the
///         opponent's ships are. Hits and misses are computed on encrypted data
///         and only the boolean result is revealed.
contract ShadowFleet is ZamaEthereumConfig {
    uint8 public constant GRID_SIZE = 5;
    uint8 public constant TOTAL_CELLS = 25;
    uint8 public constant SHIPS_PER_PLAYER = 5;

    enum Phase {
        WaitingForOpponent,
        PlacingShips,
        Battle,
        Finished
    }

    struct Game {
        address player1;
        address player2;
        Phase phase;
        address currentTurn;
        uint8 p1Hits;
        uint8 p2Hits;
        address winner;
        uint256 shotCount;
    }

    uint256 public gameCount;
    mapping(uint256 => Game) public games;

    mapping(uint256 => mapping(address => euint8[5])) private _ships;
    mapping(uint256 => mapping(address => bool)) public hasPlacedShips;

    struct ShotRecord {
        address shooter;
        uint8 targetCell;
        ebool encryptedHit;
        bool resolved;
        bool isHit;
    }

    mapping(uint256 => ShotRecord[]) private _shots;
    mapping(uint256 => mapping(address => mapping(uint8 => bool))) public cellTargeted;

    // ── Events ──────────────────────────────────────────────────────────

    event GameCreated(uint256 indexed gameId, address indexed player1);
    event GameJoined(uint256 indexed gameId, address indexed player2);
    event ShipsPlaced(uint256 indexed gameId, address indexed player);
    event BattleStarted(uint256 indexed gameId);
    event ShotFired(
        uint256 indexed gameId,
        uint256 indexed shotIndex,
        address indexed shooter,
        uint8 targetCell,
        ebool encryptedHit
    );
    event ShotResolved(
        uint256 indexed gameId,
        uint256 indexed shotIndex,
        bool isHit
    );
    event GameOver(uint256 indexed gameId, address indexed winner);

    // ── Errors ──────────────────────────────────────────────────────────

    error NotPlayer();
    error GameFull();
    error WrongPhase();
    error NotYourTurn();
    error AlreadyPlaced();
    error CellOutOfRange();
    error CellAlreadyTargeted();
    error ShotAlreadyResolved();

    // ── Modifiers ───────────────────────────────────────────────────────

    modifier onlyPlayer(uint256 gameId) {
        Game storage g = games[gameId];
        if (msg.sender != g.player1 && msg.sender != g.player2) revert NotPlayer();
        _;
    }

    // ── Game lifecycle ──────────────────────────────────────────────────

    function createGame() external returns (uint256 gameId) {
        gameId = ++gameCount;
        games[gameId].player1 = msg.sender;
        games[gameId].phase = Phase.WaitingForOpponent;
        emit GameCreated(gameId, msg.sender);
    }

    function joinGame(uint256 gameId) external {
        Game storage g = games[gameId];
        if (g.phase != Phase.WaitingForOpponent) revert WrongPhase();
        if (g.player2 != address(0)) revert GameFull();
        require(msg.sender != g.player1, "Cannot join your own game");

        g.player2 = msg.sender;
        g.phase = Phase.PlacingShips;
        emit GameJoined(gameId, msg.sender);
    }

    /// @notice Each player submits 5 encrypted cell positions (0-24).
    ///         Positions are hidden from the opponent and from the chain.
    function placeShips(
        uint256 gameId,
        externalEuint8[5] calldata encPositions,
        bytes[5] calldata proofs
    ) external onlyPlayer(gameId) {
        Game storage g = games[gameId];
        if (g.phase != Phase.PlacingShips) revert WrongPhase();
        if (hasPlacedShips[gameId][msg.sender]) revert AlreadyPlaced();

        for (uint8 i = 0; i < SHIPS_PER_PLAYER; i++) {
            euint8 pos = FHE.fromExternal(encPositions[i], proofs[i]);
            _ships[gameId][msg.sender][i] = pos;
            FHE.allowThis(pos);
        }

        hasPlacedShips[gameId][msg.sender] = true;
        emit ShipsPlaced(gameId, msg.sender);

        if (hasPlacedShips[gameId][g.player1] && hasPlacedShips[gameId][g.player2]) {
            g.phase = Phase.Battle;
            g.currentTurn = g.player1;
            emit BattleStarted(gameId);
        }
    }

    /// @notice Fire at a cell on the opponent's grid. The contract computes
    ///         whether the cell contains a ship entirely on encrypted data,
    ///         then marks the result for public decryption.
    function fire(uint256 gameId, uint8 cell)
        external
        onlyPlayer(gameId)
        returns (uint256 shotIndex)
    {
        Game storage g = games[gameId];
        if (g.phase != Phase.Battle) revert WrongPhase();
        if (msg.sender != g.currentTurn) revert NotYourTurn();
        if (cell >= TOTAL_CELLS) revert CellOutOfRange();
        if (cellTargeted[gameId][msg.sender][cell]) revert CellAlreadyTargeted();

        cellTargeted[gameId][msg.sender][cell] = true;

        address opponent = msg.sender == g.player1 ? g.player2 : g.player1;
        euint8 target = FHE.asEuint8(cell);

        ebool hit = FHE.eq(_ships[gameId][opponent][0], target);
        for (uint8 i = 1; i < SHIPS_PER_PLAYER; i++) {
            hit = FHE.or(hit, FHE.eq(_ships[gameId][opponent][i], target));
        }

        FHE.allowThis(hit);
        FHE.makePubliclyDecryptable(hit);

        shotIndex = g.shotCount++;
        _shots[gameId].push(ShotRecord({
            shooter: msg.sender,
            targetCell: cell,
            encryptedHit: hit,
            resolved: false,
            isHit: false
        }));

        g.currentTurn = opponent;

        emit ShotFired(gameId, shotIndex, msg.sender, cell, hit);
    }

    /// @notice Anyone can submit the decryption proof to resolve a shot.
    function resolveShot(
        uint256 gameId,
        uint256 shotIndex,
        bytes calldata abiEncodedResult,
        bytes calldata decryptionProof
    ) external {
        Game storage g = games[gameId];
        ShotRecord storage shot = _shots[gameId][shotIndex];
        if (shot.resolved) revert ShotAlreadyResolved();

        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(shot.encryptedHit);
        FHE.checkSignatures(cts, abiEncodedResult, decryptionProof);

        bool hitResult = abi.decode(abiEncodedResult, (bool));
        shot.resolved = true;
        shot.isHit = hitResult;

        if (hitResult) {
            if (shot.shooter == g.player1) {
                g.p1Hits++;
                if (g.p1Hits == SHIPS_PER_PLAYER) {
                    g.phase = Phase.Finished;
                    g.winner = g.player1;
                    emit GameOver(gameId, g.player1);
                }
            } else {
                g.p2Hits++;
                if (g.p2Hits == SHIPS_PER_PLAYER) {
                    g.phase = Phase.Finished;
                    g.winner = g.player2;
                    emit GameOver(gameId, g.player2);
                }
            }
        }

        emit ShotResolved(gameId, shotIndex, hitResult);
    }

    // ── View helpers ────────────────────────────────────────────────────

    function getGame(uint256 gameId)
        external
        view
        returns (
            address player1,
            address player2,
            Phase phase,
            address currentTurn,
            uint8 p1Hits,
            uint8 p2Hits,
            address winner,
            uint256 shotCount
        )
    {
        Game storage g = games[gameId];
        return (g.player1, g.player2, g.phase, g.currentTurn, g.p1Hits, g.p2Hits, g.winner, g.shotCount);
    }

    function getShot(uint256 gameId, uint256 shotIndex)
        external
        view
        returns (
            address shooter,
            uint8 targetCell,
            ebool encryptedHit,
            bool resolved,
            bool isHit
        )
    {
        ShotRecord storage s = _shots[gameId][shotIndex];
        return (s.shooter, s.targetCell, s.encryptedHit, s.resolved, s.isHit);
    }

    function getPlayerShips(uint256 gameId, address player)
        external
        view
        returns (euint8[5] memory)
    {
        return _ships[gameId][player];
    }
}
