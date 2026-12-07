import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { expect } from "chai";
import { ethers as EthersT } from "ethers";
import { ethers, fhevm } from "hardhat";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { ShadowFleet, ShadowFleet__factory } from "../types";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("ShadowFleet")) as ShadowFleet__factory;
  const contract = (await factory.deploy()) as ShadowFleet;
  const address = await contract.getAddress();
  return { contract, address };
}

async function encryptPosition(contractAddr: string, signer: HardhatEthersSigner, value: number) {
  const input = await fhevm.createEncryptedInput(contractAddr, signer.address).add8(value).encrypt();
  return { handle: input.handles[0], proof: input.inputProof };
}

async function encryptShipPositions(
  contractAddr: string,
  signer: HardhatEthersSigner,
  positions: number[],
) {
  const handles: string[] = [];
  const proofs: string[] = [];
  for (const pos of positions) {
    const enc = await encryptPosition(contractAddr, signer, pos);
    handles.push(enc.handle);
    proofs.push(enc.proof);
  }
  return { handles, proofs };
}

describe("ShadowFleet", function () {
  let signers: Signers;
  let contract: ShadowFleet;
  let contractAddress: string;

  before(async function () {
    const ethSigners = await ethers.getSigners();
    signers = { deployer: ethSigners[0], alice: ethSigners[1], bob: ethSigners[2] };
  });

  beforeEach(async function () {
    if (!fhevm.isMock) {
      console.warn("This test suite requires the FHEVM mock environment");
      this.skip();
    }
    ({ contract, address: contractAddress } = await deployFixture());
  });

  describe("Game creation and joining", function () {
    it("should create a new game", async function () {
      const tx = await contract.connect(signers.alice).createGame();
      await tx.wait();

      const game = await contract.getGame(1);
      expect(game.player1).to.eq(signers.alice.address);
      expect(game.player2).to.eq(EthersT.ZeroAddress);
      expect(game.phase).to.eq(0); // WaitingForOpponent
    });

    it("should let another player join", async function () {
      await (await contract.connect(signers.alice).createGame()).wait();
      await (await contract.connect(signers.bob).joinGame(1)).wait();

      const game = await contract.getGame(1);
      expect(game.player2).to.eq(signers.bob.address);
      expect(game.phase).to.eq(1); // PlacingShips
    });

    it("should reject self-join", async function () {
      await (await contract.connect(signers.alice).createGame()).wait();
      await expect(contract.connect(signers.alice).joinGame(1)).to.be.revertedWith(
        "Cannot join your own game",
      );
    });

    it("should reject joining a full game", async function () {
      await (await contract.connect(signers.alice).createGame()).wait();
      await (await contract.connect(signers.bob).joinGame(1)).wait();
      await expect(contract.connect(signers.deployer).joinGame(1)).to.be.revertedWithCustomError(
        contract,
        "WrongPhase",
      );
    });
  });

  describe("Ship placement", function () {
    beforeEach(async function () {
      await (await contract.connect(signers.alice).createGame()).wait();
      await (await contract.connect(signers.bob).joinGame(1)).wait();
    });

    it("should let both players place ships and transition to Battle", async function () {
      const aliceShips = await encryptShipPositions(contractAddress, signers.alice, [0, 1, 2, 3, 4]);
      await (
        await contract
          .connect(signers.alice)
          .placeShips(1, aliceShips.handles as any, aliceShips.proofs as any)
      ).wait();

      expect(await contract.hasPlacedShips(1, signers.alice.address)).to.be.true;
      let game = await contract.getGame(1);
      expect(game.phase).to.eq(1); // Still PlacingShips

      const bobShips = await encryptShipPositions(contractAddress, signers.bob, [20, 21, 22, 23, 24]);
      await (
        await contract
          .connect(signers.bob)
          .placeShips(1, bobShips.handles as any, bobShips.proofs as any)
      ).wait();

      game = await contract.getGame(1);
      expect(game.phase).to.eq(2); // Battle
      expect(game.currentTurn).to.eq(signers.alice.address);
    });

    it("should reject double placement", async function () {
      const ships = await encryptShipPositions(contractAddress, signers.alice, [0, 1, 2, 3, 4]);
      await (
        await contract.connect(signers.alice).placeShips(1, ships.handles as any, ships.proofs as any)
      ).wait();

      const ships2 = await encryptShipPositions(contractAddress, signers.alice, [5, 6, 7, 8, 9]);
      await expect(
        contract.connect(signers.alice).placeShips(1, ships2.handles as any, ships2.proofs as any),
      ).to.be.revertedWithCustomError(contract, "AlreadyPlaced");
    });
  });

  describe("Battle", function () {
    beforeEach(async function () {
      await (await contract.connect(signers.alice).createGame()).wait();
      await (await contract.connect(signers.bob).joinGame(1)).wait();

      // Alice ships at cells 0-4, Bob ships at cells 20-24
      const aliceShips = await encryptShipPositions(contractAddress, signers.alice, [0, 1, 2, 3, 4]);
      await (
        await contract
          .connect(signers.alice)
          .placeShips(1, aliceShips.handles as any, aliceShips.proofs as any)
      ).wait();

      const bobShips = await encryptShipPositions(contractAddress, signers.bob, [20, 21, 22, 23, 24]);
      await (
        await contract
          .connect(signers.bob)
          .placeShips(1, bobShips.handles as any, bobShips.proofs as any)
      ).wait();
    });

    it("should let the current player fire and resolve a hit", async function () {
      // Alice fires at cell 20 (Bob's ship)
      const tx = await contract.connect(signers.alice).fire(1, 20);
      const receipt = await tx.wait();

      const shotFiredLog = receipt!.logs.find((l) => {
        try {
          return contract.interface.parseLog(l)?.name === "ShotFired";
        } catch {
          return false;
        }
      });
      expect(shotFiredLog).to.not.be.undefined;

      const parsed = contract.interface.parseLog(shotFiredLog!);
      const encryptedHit = parsed!.args.encryptedHit;

      const decryptResult = await fhevm.publicDecrypt([encryptedHit]);
      await (
        await contract.resolveShot(
          1,
          0,
          decryptResult.abiEncodedClearValues,
          decryptResult.decryptionProof,
        )
      ).wait();

      const shot = await contract.getShot(1, 0);
      expect(shot.resolved).to.be.true;
      expect(shot.isHit).to.be.true;

      const game = await contract.getGame(1);
      expect(game.p1Hits).to.eq(1);
    });

    it("should resolve a miss correctly", async function () {
      // Alice fires at cell 10 (empty on Bob's grid)
      const tx = await contract.connect(signers.alice).fire(1, 10);
      const receipt = await tx.wait();

      const shotFiredLog = receipt!.logs.find((l) => {
        try {
          return contract.interface.parseLog(l)?.name === "ShotFired";
        } catch {
          return false;
        }
      });

      const parsed = contract.interface.parseLog(shotFiredLog!);
      const encryptedHit = parsed!.args.encryptedHit;

      const decryptResult = await fhevm.publicDecrypt([encryptedHit]);
      await (
        await contract.resolveShot(
          1,
          0,
          decryptResult.abiEncodedClearValues,
          decryptResult.decryptionProof,
        )
      ).wait();

      const shot = await contract.getShot(1, 0);
      expect(shot.resolved).to.be.true;
      expect(shot.isHit).to.be.false;

      const game = await contract.getGame(1);
      expect(game.p1Hits).to.eq(0);
    });

    it("should enforce turn order", async function () {
      // Bob tries to fire when it's Alice's turn
      await expect(contract.connect(signers.bob).fire(1, 20)).to.be.revertedWithCustomError(
        contract,
        "NotYourTurn",
      );
    });

    it("should reject firing at the same cell twice", async function () {
      await (await contract.connect(signers.alice).fire(1, 20)).wait();

      // Bob's turn
      await (await contract.connect(signers.bob).fire(1, 0)).wait();

      // Alice tries cell 20 again
      await expect(contract.connect(signers.alice).fire(1, 20)).to.be.revertedWithCustomError(
        contract,
        "CellAlreadyTargeted",
      );
    });

    it("should reject out-of-range cells", async function () {
      await expect(contract.connect(signers.alice).fire(1, 25)).to.be.revertedWithCustomError(
        contract,
        "CellOutOfRange",
      );
    });

    it("should declare a winner after 5 hits", async function () {
      // Alice fires at all of Bob's ships (cells 20-24)
      // After each of Alice's shots, Bob fires at empty cells to pass the turn
      const bobShipCells = [20, 21, 22, 23, 24];
      const bobEmptyShots = [10, 11, 12, 13, 14];

      for (let i = 0; i < 5; i++) {
        // Alice fires at Bob's ship
        const aliceTx = await contract.connect(signers.alice).fire(1, bobShipCells[i]);
        const aliceReceipt = await aliceTx.wait();
        const aliceLog = aliceReceipt!.logs.find((l) => {
          try {
            return contract.interface.parseLog(l)?.name === "ShotFired";
          } catch {
            return false;
          }
        });
        const aliceParsed = contract.interface.parseLog(aliceLog!);
        const aliceDecrypt = await fhevm.publicDecrypt([aliceParsed!.args.encryptedHit]);
        await (
          await contract.resolveShot(1, i * 2, aliceDecrypt.abiEncodedClearValues, aliceDecrypt.decryptionProof)
        ).wait();

        if (i < 4) {
          // Bob fires at empty cell
          const bobTx = await contract.connect(signers.bob).fire(1, bobEmptyShots[i]);
          const bobReceipt = await bobTx.wait();
          const bobLog = bobReceipt!.logs.find((l) => {
            try {
              return contract.interface.parseLog(l)?.name === "ShotFired";
            } catch {
              return false;
            }
          });
          const bobParsed = contract.interface.parseLog(bobLog!);
          const bobDecrypt = await fhevm.publicDecrypt([bobParsed!.args.encryptedHit]);
          await (
            await contract.resolveShot(
              1,
              i * 2 + 1,
              bobDecrypt.abiEncodedClearValues,
              bobDecrypt.decryptionProof,
            )
          ).wait();
        }
      }

      const game = await contract.getGame(1);
      expect(game.phase).to.eq(3); // Finished
      expect(game.winner).to.eq(signers.alice.address);
      expect(game.p1Hits).to.eq(5);
    });
  });
});
