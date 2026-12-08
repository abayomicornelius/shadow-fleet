import { useState, useCallback, useEffect, useRef } from "react";
import { Contract, BrowserProvider, JsonRpcSigner } from "ethers";
import toast from "react-hot-toast";

import OceanBackground from "./components/OceanBackground";
import Header from "./components/Header";
import HeroLanding from "./components/HeroLanding";
import ShipPlacement from "./components/ShipPlacement";
import BattleView from "./components/BattleView";
import GameOver from "./components/GameOver";
import RoundComplete from "./components/RoundComplete";
import WaitingRoom from "./components/WaitingRoom";
import JoinGameModal from "./components/JoinGameModal";
import PassDevice from "./components/PassDevice";
import PvpGameOver from "./components/PvpGameOver";
import HowToPlay from "./components/HowToPlay";
import HighScores, { saveScore, ScoreEntry } from "./components/HighScores";
import {
  SHADOW_FLEET_ADDRESS,
  SHADOW_FLEET_ABI,
  Phase,
  GameState,
  ShotState,
} from "./lib/contract";
import { connectWallet } from "./lib/wallet";
import { DemoEngine, CampaignState, RoundModifier, TacticalUpgrade } from "./lib/demoGame";
import { LocalMultiplayerEngine, PvpState } from "./lib/localMultiplayer";
import { Sound } from "./lib/sound";

const IS_DEMO = !SHADOW_FLEET_ADDRESS;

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

  // Campaign state (demo mode)
  const demoRef = useRef<DemoEngine | null>(null);
  const [campaign, setCampaign] = useState<CampaignState | null>(null);
  const [showRoundEnd, setShowRoundEnd] = useState(false);
  const [sonarResult, setSonarResult] = useState<{ count: number; cells: number[] } | null>(null);

  // UI overlays
  const [showTutorial, setShowTutorial] = useState(false);
  const [showHighScores, setShowHighScores] = useState(false);
  const [lastSavedScore, setLastSavedScore] = useState<number | undefined>(undefined);

  // Local PvP state
  const pvpRef = useRef<LocalMultiplayerEngine | null>(null);
  const [pvpState, setPvpState] = useState<PvpState | null>(null);
  const [pvpMode, setPvpMode] = useState(false);
  const [pvpLastShot, setPvpLastShot] = useState<{ player: number; cell: number; isHit: boolean } | null>(null);

  const getContract = useCallback(() => {
    if (!signer || IS_DEMO) return null;
    return new Contract(SHADOW_FLEET_ADDRESS, SHADOW_FLEET_ABI, signer);
  }, [signer]);

  useEffect(() => {
    if (!window.ethereum) return;
    const onChainChanged = () => {
      if (address) {
        const p = new BrowserProvider(window.ethereum);
        p.getSigner().then((s) => {
          setProvider(p);
          setSigner(s);
        });
      }
    };
    window.ethereum.on("chainChanged", onChainChanged);
    return () => window.ethereum.removeListener("chainChanged", onChainChanged);
  }, [address]);

  async function handleConnect() {
    try {
      if (!window.ethereum) {
        toast.error("MetaMask not detected — install it or enable the extension");
        return;
      }
      toast("Connecting wallet...", { icon: "⏳" });
      const w = await connectWallet();
      setProvider(w.provider);
      setSigner(w.signer);
      setAddress(w.address);
      toast.success("Wallet connected");
    } catch (err: any) {
      console.error("Connect failed:", err);
      toast.error(err?.shortMessage || err?.message || "Failed to connect");
    }
  }

  function handleDisconnect() {
    setProvider(null);
    setSigner(null);
    setAddress(null);
    resetAll();
    toast.success("Disconnected");
  }

  async function fetchGame(id: number) {
    if (IS_DEMO) {
      if (demoRef.current) {
        setGame(demoRef.current.getGame());
        setShots(demoRef.current.getShots());
        setCampaign(demoRef.current.getCampaign());
      }
      return;
    }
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
    if (!gameId || (!signer && !IS_DEMO)) return;
    if (IS_DEMO) return;
    fetchGame(gameId);
    const interval = setInterval(() => fetchGame(gameId), 5000);
    return () => clearInterval(interval);
  }, [gameId, signer]);

  // Watch for round end in demo mode
  useEffect(() => {
    if (IS_DEMO && game?.phase === Phase.Finished && demoRef.current && !showRoundEnd) {
      setTimeout(() => {
        setShowRoundEnd(true);
        setCampaign(demoRef.current!.getCampaign());
      }, 1500);
    }
  }, [game?.phase]);

  async function handleCreateGame() {
    if (IS_DEMO) {
      const addr = address || "0xDemoPlayer1000000000000000000000000000001";
      const engine = new DemoEngine(addr);
      demoRef.current = engine;
      setGameId(1);
      setGame(engine.getGame());
      setCampaign(engine.getCampaign());
      setShowRoundEnd(false);
      Sound.gameStart();
      toast.success("Infinite campaign started — survive as long as you can!");
      if (!address) setAddress(addr);
      return;
    }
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
    if (IS_DEMO) {
      toast("Demo mode — start a new campaign");
      return;
    }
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
    if (IS_DEMO && demoRef.current) {
      setLoading(true);
      toast("Encrypting ship positions with FHE...", { icon: "🔐" });
      await new Promise((r) => setTimeout(r, 800));
      const g = demoRef.current.placeShips(positions);
      setMyShips(positions);
      setGame(g);
      setCampaign(demoRef.current.getCampaign());
      toast.success("Ships deployed — battle begins!");
      setLoading(false);
      return;
    }
    const contract = getContract();
    if (!contract || !gameId || !address) return;
    setLoading(true);
    try {
      toast("Encrypting ship positions with FHE...", { icon: "🔐" });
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
    if (IS_DEMO && demoRef.current) {
      setLoading(true);
      await new Promise((r) => setTimeout(r, 500));

      const prevShots = demoRef.current.getShots().length;
      const result = demoRef.current.fire(cell);

      const playerShot = result.shots[prevShots];
      if (playerShot?.isHit) {
        toast.success("DIRECT HIT — enemy vessel destroyed!");
      } else {
        toast("Splash — no contact", { icon: "〰" });
      }

      if (result.powerUp) {
        toast.success(`${result.powerUp.icon} ${result.powerUp.name} collected!`);
      }
      if (result.chainHit !== null) {
        toast.success(`💥 CHAIN REACTION — bonus hit at ${cellLabel(result.chainHit)}!`);
      }

      setGame(result.game);
      setShots(result.shots.slice(0, prevShots + 1));
      setCampaign(demoRef.current.getCampaign());

      // Extra shot (from power-up or Time Warp) — skip AI turn
      if (demoRef.current.isExtraShotPending() && result.game.phase !== Phase.Finished) {
        setGame(result.game);
        setShots(result.shots);
        setCampaign(demoRef.current.getCampaign());
        toast("⚡ EXTRA SHOT — fire again!", { icon: "⚡" });
        setLoading(false);
        return;
      }

      if (result.shots.length > prevShots + 1 && result.game.phase !== Phase.Finished) {
        await new Promise((r) => setTimeout(r, 1200));
        const aiShot = result.shots[prevShots + 1];
        if (aiShot.isHit) {
          toast.error(`Incoming! Enemy hit ${cellLabel(aiShot.targetCell)}!`);
        } else {
          toast(`Enemy torpedo missed at ${cellLabel(aiShot.targetCell)}`, { icon: "〰" });
        }
      }

      setGame(result.game);
      setShots(result.shots);
      setCampaign(demoRef.current.getCampaign());
      setLoading(false);
      return;
    }
    const contract = getContract();
    if (!contract || !gameId) return;
    setLoading(true);
    try {
      const tx = await contract.fire(gameId, cell);
      await tx.wait();
      toast.success(`Torpedo away! Target: ${cellLabel(cell)}`);
      await fetchGame(gameId);
    } catch (err: any) {
      toast.error(err.reason || err.message || "Failed to fire");
    } finally {
      setLoading(false);
    }
  }

  // ── Ability handlers (demo only) ──────────────────────────────────

  function handleSonar(cell: number) {
    if (!demoRef.current) return;
    const result = demoRef.current.useSonar(cell);
    setSonarResult(result);
    setCampaign(demoRef.current.getCampaign());
    if (result.count > 0) {
      toast.success(`SONAR: ${result.count} ship${result.count > 1 ? "s" : ""} detected in zone!`);
    } else {
      toast("SONAR: No contacts in zone", { icon: "📡" });
    }
    setTimeout(() => setSonarResult(null), 4000);
  }

  async function handleBarrage(cell: number) {
    if (!demoRef.current) return;
    setLoading(true);
    toast("TORPEDO BARRAGE — launching spread pattern...", { icon: "💣" });
    await new Promise((r) => setTimeout(r, 600));

    const result = demoRef.current.useBarrage(cell);
    if (result.hitCells.length > 0) {
      toast.success(`BARRAGE: ${result.hitCells.length} hit${result.hitCells.length > 1 ? "s" : ""}!`);
    } else {
      toast("BARRAGE: All missed", { icon: "〰" });
    }
    if (result.powerUp) {
      toast.success(`${result.powerUp.icon} ${result.powerUp.name} collected!`);
    }

    setGame(result.game);
    setShots(result.shots);
    setCampaign(demoRef.current.getCampaign());

    if (result.game.phase !== Phase.Finished) {
      await new Promise((r) => setTimeout(r, 1000));
      // AI already fired back inside useBarrage
      const lastShot = result.shots[result.shots.length - 1];
      if (lastShot.shooter !== address) {
        if (lastShot.isHit) {
          toast.error(`Enemy hit ${cellLabel(lastShot.targetCell)}!`);
        } else {
          toast(`Enemy missed at ${cellLabel(lastShot.targetCell)}`, { icon: "〰" });
        }
      }
    }

    setGame(demoRef.current.getGame());
    setShots(demoRef.current.getShots());
    setCampaign(demoRef.current.getCampaign());
    setLoading(false);
  }

  function handleEmp() {
    if (!demoRef.current) return;
    const ok = demoRef.current.useEmp();
    if (ok) {
      setCampaign(demoRef.current.getCampaign());
      toast.success("EMP SHIELD activated — next enemy shot jammed!");
    }
  }

  function handleRecon() {
    if (!demoRef.current) return;
    const result = demoRef.current.useRecon();
    if (result) {
      setCampaign(demoRef.current.getCampaign());
      toast.success(`RECON DRONE — enemy ship spotted at ${cellLabel(result.cell)}!`);
    } else {
      toast("RECON: No unknown ships remain", { icon: "🛩️" });
    }
  }

  async function handleAirstrike(row: number) {
    if (!demoRef.current) return;
    setLoading(true);
    toast("AIR STRIKE — carpet bombing row...", { icon: "✈️" });
    await new Promise((r) => setTimeout(r, 800));

    const result = demoRef.current.useAirstrike(row);
    if (result.hitCells.length > 0) {
      toast.success(`AIR STRIKE: ${result.hitCells.length} hit${result.hitCells.length > 1 ? "s" : ""}!`);
    } else {
      toast("AIR STRIKE: Row clear — no contacts", { icon: "〰" });
    }
    if (result.powerUp) {
      toast.success(`${result.powerUp.icon} ${result.powerUp.name} collected!`);
    }

    setGame(result.game);
    setShots(result.shots);
    setCampaign(demoRef.current.getCampaign());

    if (result.game.phase !== Phase.Finished) {
      await new Promise((r) => setTimeout(r, 1000));
      const lastShot = result.shots[result.shots.length - 1];
      if (lastShot.shooter !== address) {
        if (lastShot.isHit) {
          toast.error(`Enemy hit ${cellLabel(lastShot.targetCell)}!`);
        } else {
          toast(`Enemy missed at ${cellLabel(lastShot.targetCell)}`, { icon: "〰" });
        }
      }
    }

    setGame(demoRef.current.getGame());
    setShots(demoRef.current.getShots());
    setCampaign(demoRef.current.getCampaign());
    setLoading(false);
  }

  // ── Local PvP handlers ─────────────────────────────────────────────

  function handleStartPvp() {
    const engine = new LocalMultiplayerEngine();
    pvpRef.current = engine;
    setPvpMode(true);
    setPvpState(engine.getState());
    setPvpLastShot(null);
    setGameId(null);
    setGame(null);
    setShots([]);
    setMyShips([]);
    demoRef.current = null;
    setCampaign(null);
  }

  function handlePvpPlaceShips(positions: number[]) {
    if (!pvpRef.current || !pvpState) return;
    const currentPlayer = pvpState.phase === "p1-place" ? 1 : 2;
    pvpRef.current.placeShips(currentPlayer as 1 | 2, positions);
    setPvpState(pvpRef.current.getState());
  }

  function handlePvpPassReady() {
    if (!pvpRef.current) return;
    pvpRef.current.confirmPassDevice();
    setPvpState(pvpRef.current.getState());
  }

  async function handlePvpFire(cell: number) {
    if (!pvpRef.current || !pvpState) return;
    const currentPlayer = pvpState.phase === "p1-battle" ? 1 : 2;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 500));

    const result = pvpRef.current.fire(currentPlayer as 1 | 2, cell);

    if (result.isHit) {
      Sound.hit();
      toast.success("DIRECT HIT — enemy vessel destroyed!");
    } else {
      Sound.miss();
      toast("Splash — no contact", { icon: "〰" });
    }

    setPvpLastShot({ player: currentPlayer, cell, isHit: result.isHit });
    setPvpState(pvpRef.current.getState());
    setLoading(false);

    if (result.gameOver) {
      Sound.victory();
    }
  }

  function handlePvpRematch() {
    handleStartPvp();
  }

  // ── Round management ──────────────────────────────────────────────

  function handleSelectUpgrade(upgradeId: string) {
    if (!demoRef.current) return;
    demoRef.current.selectUpgrade(upgradeId);
    setCampaign(demoRef.current.getCampaign());
    const u = demoRef.current.getCampaign().upgrades.find((u) => u.id === upgradeId);
    if (u) toast.success(`${u.icon} ${u.name} acquired!`);
  }

  function handleNextRound() {
    if (!demoRef.current) return;
    const c = demoRef.current.advanceRound();
    setCampaign(c);
    setGame(demoRef.current.getGame());
    setShots([]);
    setMyShips([]);
    setShowRoundEnd(false);
    setSonarResult(null);
    toast.success(`Round ${c.round} — ${c.difficulty} difficulty`);
  }

  function resetAll() {
    setGameId(null);
    setGame(null);
    setShots([]);
    setMyShips([]);
    demoRef.current = null;
    setCampaign(null);
    setShowRoundEnd(false);
    setSonarResult(null);
    pvpRef.current = null;
    setPvpState(null);
    setPvpMode(false);
    setPvpLastShot(null);
    setLastSavedScore(undefined);
  }

  // ── Render ────────────────────────────────────────────────────────

  function renderContent() {
    // ── Local PvP mode ──────────────────────────────────────────
    if (pvpMode && pvpRef.current && pvpState) {
      // Game over
      if (pvpState.phase === "finished" && pvpState.winner !== 0) {
        return (
          <PvpGameOver
            winner={pvpState.winner as 1 | 2}
            stats={pvpRef.current.getStats()}
            onRematch={handlePvpRematch}
            onBackToMenu={resetAll}
          />
        );
      }

      // Pass device screens
      if (pvpState.phase === "pass-to-p2-place") {
        return <PassDevice targetPlayer={2} context="place" onReady={handlePvpPassReady} />;
      }
      if (pvpState.phase === "pass-to-p1") {
        return <PassDevice targetPlayer={1} context="battle" onReady={handlePvpPassReady} />;
      }
      if (pvpState.phase === "pass-to-p2") {
        return <PassDevice targetPlayer={2} context="battle" lastShotResult={pvpLastShot} onReady={handlePvpPassReady} />;
      }

      // Ship placement
      if (pvpState.phase === "p1-place" || pvpState.phase === "p2-place") {
        const placingPlayer = pvpState.phase === "p1-place" ? 1 : 2;
        return (
          <div>
            <div style={{
              textAlign: "center",
              fontFamily: "var(--font-mono)",
              fontSize: "0.8rem",
              color: placingPlayer === 1 ? "var(--cyan)" : "var(--green)",
              letterSpacing: "0.1em",
              padding: "0.75rem",
              position: "relative",
              zIndex: 2,
            }}>
              PLAYER {placingPlayer} — DEPLOY YOUR FLEET
            </div>
            <ShipPlacement onConfirm={handlePvpPlaceShips} loading={loading} />
          </div>
        );
      }

      // Battle
      if (pvpState.phase === "p1-battle" || pvpState.phase === "p2-battle") {
        const battlePlayer = pvpState.phase === "p1-battle" ? 1 : 2;
        const playerAddr = pvpRef.current.getPlayerAddr(battlePlayer as 1 | 2);
        const myShipsNow = pvpRef.current.getPlayerShips(battlePlayer as 1 | 2);
        const allShots = pvpRef.current.getShotsForPlayer(battlePlayer as 1 | 2);
        const gameForPlayer = pvpRef.current.getGameForPlayer(battlePlayer as 1 | 2);

        return (
          <div>
            <div style={{
              textAlign: "center",
              fontFamily: "var(--font-mono)",
              fontSize: "0.85rem",
              color: battlePlayer === 1 ? "var(--cyan)" : "var(--green)",
              letterSpacing: "0.1em",
              padding: "0.75rem",
              position: "relative",
              zIndex: 2,
              textShadow: `0 0 15px ${battlePlayer === 1 ? "var(--cyan-glow)" : "var(--green-glow)"}`,
            }}>
              ⚔️ PLAYER {battlePlayer}'S TURN — FIRE AT WILL
            </div>
            <BattleView
              game={gameForPlayer}
              gameId={0}
              myAddress={playerAddr}
              myShips={myShipsNow}
              shots={allShots}
              onFire={handlePvpFire}
              firing={loading}
            />
          </div>
        );
      }
    }

    // Round complete screen (demo mode)
    if (IS_DEMO && showRoundEnd && demoRef.current) {
      const stats = demoRef.current.getLastRoundStats();
      const c = demoRef.current.getCampaign();
      const newAbility = demoRef.current.getNewAbilityUnlocked();
      const upgradeChoices = demoRef.current.getPendingUpgradeChoices();
      const isOver = demoRef.current.isCampaignOver();
      if (stats) {
        if (isOver && lastSavedScore === undefined) {
          const entry: ScoreEntry = {
            score: c.totalScore,
            round: c.round,
            rank: c.rank,
            wins: c.roundsWon,
            losses: c.roundsLost,
            bestStreak: c.bestStreak,
            bestCombo: c.maxCombo,
            upgradeCount: c.upgrades.length,
            date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          };
          saveScore(entry);
          setLastSavedScore(c.totalScore);
        }
        return (
          <RoundComplete
            stats={stats}
            campaign={c}
            newAbility={newAbility}
            canAdvance={demoRef.current.canAdvance() && stats.won}
            isCampaignOver={isOver}
            upgradeChoices={upgradeChoices}
            onSelectUpgrade={handleSelectUpgrade}
            onNextRound={handleNextRound}
            onBackToMenu={resetAll}
            onViewHighScores={() => { resetAll(); setShowHighScores(true); }}
          />
        );
      }
    }

    if (showHighScores) {
      return <HighScores onClose={() => setShowHighScores(false)} highlightScore={lastSavedScore} />;
    }

    if (!gameId || !game) {
      return (
        <HeroLanding
          connected={!!address || IS_DEMO}
          onCreateGame={handleCreateGame}
          onJoinGame={() => IS_DEMO ? handleCreateGame() : setShowJoinModal(true)}
          onLocalPvp={IS_DEMO ? handleStartPvp : undefined}
          onHowToPlay={() => setShowTutorial(true)}
          onHighScores={() => setShowHighScores(true)}
          isDemo={IS_DEMO}
        />
      );
    }

    const iAmInGame =
      address &&
      (game.player1.toLowerCase() === address.toLowerCase() ||
        game.player2.toLowerCase() === address.toLowerCase());

    if (!iAmInGame) {
      return <HeroLanding connected={!!address || IS_DEMO} onCreateGame={handleCreateGame} onJoinGame={() => setShowJoinModal(true)} onLocalPvp={IS_DEMO ? handleStartPvp : undefined} onHowToPlay={() => setShowTutorial(true)} onHighScores={() => setShowHighScores(true)} isDemo={IS_DEMO} />;
    }

    // For non-demo, finished = GameOver screen
    if (!IS_DEMO && game.phase === Phase.Finished) {
      return <GameOver game={game} gameId={gameId} myAddress={address!} onNewGame={resetAll} />;
    }

    if (game.phase === Phase.WaitingForOpponent) {
      return <WaitingRoom gameId={gameId} phase="waiting" opponentJoined={false} opponentPlaced={false} />;
    }

    if (game.phase === Phase.PlacingShips) {
      const myPlaced = myShips.length > 0;
      if (!myPlaced) {
        return <ShipPlacement onConfirm={handlePlaceShips} loading={loading} />;
      }
      return <WaitingRoom gameId={gameId} phase="placing" opponentJoined={true} opponentPlaced={false} />;
    }

    if (game.phase === Phase.Battle || (IS_DEMO && game.phase === Phase.Finished && !showRoundEnd)) {
      return (
        <BattleView
          game={game}
          gameId={gameId}
          myAddress={address!}
          myShips={myShips}
          shots={shots}
          onFire={handleFire}
          firing={loading}
          campaign={IS_DEMO ? campaign : null}
          onUseSonar={IS_DEMO ? handleSonar : undefined}
          onUseBarrage={IS_DEMO ? handleBarrage : undefined}
          onUseEmp={IS_DEMO ? handleEmp : undefined}
          onUseRecon={IS_DEMO ? handleRecon : undefined}
          onUseAirstrike={IS_DEMO ? handleAirstrike : undefined}
          sonarResult={sonarResult}
        />
      );
    }

    return null;
  }

  return (
    <>
      <OceanBackground />
      <div className="scanline-overlay" />
      <div className="vignette-overlay" />

      <Header address={address} onConnect={IS_DEMO ? undefined : handleConnect} onDisconnect={IS_DEMO ? undefined : handleDisconnect} isDemo={IS_DEMO} />
      {IS_DEMO && (
        <div className="demo-banner">
          ◆ {pvpMode ? `LOCAL PVP — ${pvpState?.phase === "finished" ? "GAME OVER" : `TURN ${pvpState?.turnNumber || 0} · P1: ${pvpState?.p1Hits || 0} HITS · P2: ${pvpState?.p2Hits || 0} HITS`}` : campaign ? `ROUND ${campaign.round} · ${campaign.rank} · ${campaign.difficulty}${campaign.winStreak >= 3 ? ` · 🔥${campaign.winStreak} STREAK` : ""}` : "DEMO MODE"} ◆
        </div>
      )}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative", zIndex: 2 }}>
        {renderContent()}
      </main>

      {showJoinModal && (
        <JoinGameModal
          onJoin={handleJoinGame}
          onClose={() => setShowJoinModal(false)}
          loading={loading}
        />
      )}

      {showTutorial && <HowToPlay onClose={() => setShowTutorial(false)} />}
    </>
  );
}

function cellLabel(cell: number): string {
  return `${String.fromCharCode(65 + (cell % 5))}${Math.floor(cell / 5) + 1}`;
}
