# VoteChain — Phase 1: Smart Contract Architecture

VoteChain is a decentralized student election management system built with Solidity `^0.8.0`, Truffle, and Ganache.

## Smart Contracts

### 1. `contracts/StudentRegistry.sol`
Manages student registration and eligibility on-chain:
- The contract deployer becomes the sole `admin`.
- Students submit registration requests (`requestRegistration(name, studentId)`) from their connected wallet.
- Duplicate pending or approved requests are rejected, and active/pending/revoked student IDs remain reserved for uniqueness.
- Only the `admin` can approve (`approveStudent`), reject (`rejectStudent`), revoke (`revokeStudent`), or restore (`restoreStudent`) student access.
- Rejecting a request releases the claimed student ID and allows the rejected wallet to submit a new registration request without duplicating applicant records.
- Revoked students remain unauthorized (`isRegistered == false`) and cannot self-re-register unless explicitly restored by the administrator via `restoreStudent`.
- `approvedCount` is accurately incremented on approval/restoration and decremented on revocation.
- Emits `RegistrationRequested`, `StudentApproved`, `StudentRejected`, `StudentRevoked`, and `StudentRestored`.

### 2. `contracts/Voting.sol`
Manages multiple independent elections backed by `StudentRegistry`:
- `admin` creates elections (`createElection`), adds candidates (`addCandidate`), starts (`startElection`), and ends (`endElection`) elections.
- Elections must contain at least one candidate before starting, and completed (`Ended`) elections cannot be restarted.
- Only approved students verified via `StudentRegistry.isRegistered(msg.sender)` may call `vote(electionId, candidateId)`.
- Voting is permitted only while the election status is `Active` and `block.timestamp` is within `[startTime, endTime]`.
- Provides `getEffectiveStatus`, `isActivePastEndTime`, and `getElectionState` to clearly distinguish an election that is still marked `Active` in storage from one that has passed its scheduled `endTime` (`Expired`) or been finalized (`Ended`).
- Enforces one vote per student per election and rejects nonexistent election or candidate IDs.
- Exposes public view functions (`getAllElections`, `getElectionResults`, `getElectionCandidates`, `hasVoted`, `getStudentVote`) for transparent auditing.
- Emits `ElectionCreated`, `CandidateAdded`, `ElectionStarted`, `ElectionEnded`, and `VoteCast`.

## Security & On-Chain Visibility Notice

- **Public Student Data:** All student registration details (`wallet`, `name`, `studentId`, status, and timestamps) stored in `StudentRegistry` or emitted via events are permanently and publicly readable on the blockchain.
- **Public Individual Votes (Non-Anonymous):** VoteChain provides transparent, verifiable on-chain voting—not anonymous voting. Each `VoteCast` event and the `getStudentVote(electionId, student)` view function publicly associate a voter's wallet address with the candidate ID they selected.
- **On-Chain Source of Truth:** Eligibility and election state are enforced directly by the smart contracts without relying on an off-chain database.

## Compiling, Deploying, and Testing on Ganache

### Prerequisites
- Node.js (v18+ recommended; v22 verified)
- Truffle (`npm install -g truffle`)
- Ganache GUI or CLI running locally at `http://127.0.0.1:7545` (Chain ID `1337`, Truffle Network ID `5777`)

### 1. Compile Contracts
```bash
truffle compile
```

### 2. Start Ganache
Open Ganache GUI on `127.0.0.1:7545` (Chain ID `1337`), or run:
```bash
npx ganache --host 127.0.0.1 --port 7545 --chain.chainId 1337
```

### 3. Deploy to Ganache
```bash
truffle migrate --reset --network development
```
This runs `migrations/2_deploy_contracts.js`, deploys `StudentRegistry`, passes its address to `Voting`, and prints both deployed contract addresses.

### 4. Run Automated Tests
```bash
truffle test --network development
```
Covers all 10 verification scenarios across `test/StudentRegistry.test.js` and `test/Voting.test.js`.
