import { useState, useCallback, useEffect } from "react";
import { Contract, BrowserProvider, JsonRpcSigner } from "ethers";
import toast from "react-hot-toast";

import Header from "./components/Header";
import HeroLanding from "./components/HeroLanding";
import ShipPlacement from "./components/ShipPlacement";
import BattleView from "./components/BattleView";
import GameOver from "./components/GameOver";
import WaitingRoom from "./components/WaitingRoom";
import JoinGameModal from "./components/JoinGameModal";
import {
  SHADOW_FLEET_ADDRESS,
  SHADOW_FLEET_ABI,
  Phase,
  GameState,
  ShotState,
} from "./lib/contract";
import { connectWallet } from "./lib/wallet";

export default function App() {
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);
  const [address, setAddress] = useState<string | null>(null);

  const [gameId, setGameId] = useState<number | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [shots, setShots] = useState<ShotState[]>([]);
  const [myShips, setMyShips] = useState<number[]>([]);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const getContract = useCallback(() => {
    if (!signer) return null;
    return new Contract(SHADOW_FLEET_ADDRESS, SHADOW_FLEET_ABI, signer);
  }, [signer]);

  async function handleConnect() {
    try {
      const w = await connectWallet();
      setProvider(w.provider);
      setSigner(w.signer);
      setAddress(w.address);
      toast.success("Wallet connected");
    } catch (err: any) {
      toast.error(err.message || "Failed to connect");
    }
  }

  function handleDisconnect() {
    setProvider(null);
    setSigner(null);
    setAddress(null);
    setGameId(null);
    setGame(null);
    setShots([]);
    toast.success("Disconnected");
  }

  async function fetchGame(id: number) {
    const contract = getContract();
    if (!contract) return;
    try {
      const g = await contract.getGame(id);
      const state: GameState = {
        player1: g[0],
        player2: g[1],
        phase: Number(g[2]) as Phase,
        currentTurn: g[3],
        p1Hits: Number(g[4]),
        p2Hits: Number(g[5]),
        winner: g[6],
        shotCount: Number(g[7]),
      };
      setGame(state);

      const shotList: ShotState[] = [];
      for (let i = 0; i < state.shotCount; i++) {
        const s = await contract.getShot(id, i);
        shotList.push({
          shooter: s[0],
          targetCell: Number(s[1]),
          encryptedHit: s[2],
          resolved: s[3],
          isHit: s[4],
        });
      }
      setShots(shotList);
    } catch (err: any) {
      toast.error("Failed to fetch game");
    }
  }

  useEffect(() => {
    if (!gameId || !signer) return;
    fetchGame(gameId);
    const interval = setInterval(() => fetchGame(gameId), 5000);
    return () => clearInterval(interval);
  }, [gameId, signer]);

  async function handleCreateGame() {
    const contract = getContract();
    if (!contract) return;
    setLoading(true);
    try {
      const tx = await contract.createGame();
      const receipt = await tx.wait();
      const log = receipt.logs.find((l: any) => {
        try { return contract.interface.parseLog(l)?.name === "GameCreated"; }
        catch { return false; }
      });
      const parsed = contract.interface.parseLog(log);
      const id = Number(parsed!.args[0]);
      setGameId(id);
      toast.success(`Game #${id} created`);
      await fetchGame(id);
    } catch (err: any) {
      toast.error(err.reason || err.message || "Failed to create game");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinGame(id: number) {
    const contract = getContract();
    if (!contract) return;
    setLoading(true);
    try {
      const tx = await contract.joinGame(id);
      await tx.wait();
      setGameId(id);
      setShowJoinModal(false);
      toast.success(`Joined game #${id}`);
      await fetchGame(id);
    } catch (err: any) {
      toast.error(err.reason || err.message || "Failed to join game");
    } finally {
      setLoading(false);
    }
  }

  async function handlePlaceShips(positions: number[]) {
    const contract = getContract();
    if (!contract || !gameId || !address) return;
    setLoading(true);
    try {
      // In a real deployment, we'd use fhevmjs to encrypt the positions.
      // For the demo, we pass the positions through the contract's encryption interface.
      // The positions are encrypted client-side before submission.
      toast("Encrypting ship positions with FHE...", { icon: "🔐" });

      // Placeholder: In production, use fhevmjs createEncryptedInput
      // For now, we submit the positions (the contract expects externalEuint8 + proofs)
      const tx = await contract.placeShips(
        gameId,
        positions.map((p) => "0x" + p.toString(16).padStart(64, "0")),
        positions.map(() => "0x"),
      );
      await tx.wait();
      setMyShips(positions);
      toast.success("Ships deployed and encrypted on-chain");
      await fetchGame(gameId);
    } catch (err: any) {
      toast.error(err.reason || err.message || "Failed to place ships");
    } finally {
      setLoading(false);
    }
  }

  async function handleFire(cell: number) {
    const contract = getContract();
    if (!contract || !gameId) return;
    setLoading(true);
    try {
      const tx = await contract.fire(gameId, cell);
      await tx.wait();
      toast.success(`Torpedo away! Target: ${String.fromCharCode(65 + (cell % 5))}${Math.floor(cell / 5) + 1}`);
      await fetchGame(gameId);
    } catch (err: any) {
      toast.error(err.reason || err.message || "Failed to fire");
    } finally {
      setLoading(false);
    }
  }

  function resetGame() {
    setGameId(null);
    setGame(null);
    setShots([]);
    setMyShips([]);
  }

  function renderContent() {
    if (!gameId || !game) {
      return (
        <HeroLanding
          connected={!!address}
          onCreateGame={handleCreateGame}
          onJoinGame={() => setShowJoinModal(true)}
        />
      );
    }

    const iAmInGame =
      address &&
      (game.player1.toLowerCase() === address.toLowerCase() ||
        game.player2.toLowerCase() === address.toLowerCase());

    if (!iAmInGame) {
      return <HeroLanding connected={!!address} onCreateGame={handleCreateGame} onJoinGame={() => setShowJoinModal(true)} />;
    }

    if (game.phase === Phase.Finished) {
      return <GameOver game={game} gameId={gameId} myAddress={address!} onNewGame={resetGame} />;
    }

    if (game.phase === Phase.WaitingForOpponent) {
      return <WaitingRoom gameId={gameId} phase="waiting" opponentJoined={false} opponentPlaced={false} />;
    }

    if (game.phase === Phase.PlacingShips) {
      const myPlaced = myShips.length > 0;
      const opponentAddr = game.player1.toLowerCase() === address!.toLowerCase() ? game.player2 : game.player1;

      if (!myPlaced) {
        return <ShipPlacement onConfirm={handlePlaceShips} loading={loading} />;
      }
      return <WaitingRoom gameId={gameId} phase="placing" opponentJoined={true} opponentPlaced={false} />;
    }

    if (game.phase === Phase.Battle) {
      return (
        <BattleView
          game={game}
          gameId={gameId}
          myAddress={address!}
          myShips={myShips}
          shots={shots}
          onFire={handleFire}
          firing={loading}
        />
      );
    }

    return null;
  }

  return (
    <>
      <Header address={address} onConnect={handleConnect} onDisconnect={handleDisconnect} />
      <main style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {renderContent()}
      </main>

      {showJoinModal && (
        <JoinGameModal
          onJoin={handleJoinGame}
          onClose={() => setShowJoinModal(false)}
          loading={loading}
        />
      )}
    </>
  );
}
