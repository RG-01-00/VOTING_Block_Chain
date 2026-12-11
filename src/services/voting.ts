import type { BrowserProvider, JsonRpcProvider, Signer } from "ethers";
import {
  CandidateApplicationRecord,
  CandidateApplicationStatus,
  CandidateRecord,
  EffectiveElectionState,
  ElectionRecord,
  ElectionStateSnapshot,
  ElectionStatus,
  OnChainActivityItem,
  TransactionReceiptSummary,
} from "../types/votechain";
import { DEPLOYMENT_CONFIG } from "./config";
import { getVotingContract, verifyContractDeployed } from "./blockchain";
import { resolveStudentLabel } from "../utils/format";

function mapCandidate(raw: {
  id: bigint | number;
  name: string;
  description: string;
  voteCount: bigint | number;
}): CandidateRecord {
  return {
    id: Number(raw.id),
    name: raw.name,
    description: raw.description,
    voteCount: Number(raw.voteCount),
  };
}

function mapCandidateApplication(raw: {
  electionId: bigint | number;
  applicant: string;
  name: string;
  description: string;
  status: bigint | number;
  appliedAt: bigint | number;
  updatedAt: bigint | number;
}): CandidateApplicationRecord {
  return {
    electionId: Number(raw.electionId),
    applicant: raw.applicant,
    name: raw.name,
    description: raw.description,
    status: Number(raw.status) as CandidateApplicationStatus,
    appliedAt: Number(raw.appliedAt),
    updatedAt: Number(raw.updatedAt),
  };
}

export async function fetchAllElections(
  provider: BrowserProvider | JsonRpcProvider,
  options?: { skipVerification?: boolean }
): Promise<{
  admin: string;
  linkedRegistryAddress: string;
  elections: ElectionRecord[];
}> {
  if (!options?.skipVerification) {
    await verifyContractDeployed(
      provider,
      DEPLOYMENT_CONFIG.votingAddress,
      "Voting"
    );
  }
  const contract = getVotingContract(provider);

  const [admin, linkedRegistryAddress, rawElections] = await Promise.all([
    contract.admin() as Promise<string>,
    contract.studentRegistry() as Promise<string>,
    contract.getAllElections(),
  ]);

  if (
    !linkedRegistryAddress ||
    linkedRegistryAddress.toLowerCase() !==
      DEPLOYMENT_CONFIG.studentRegistryAddress.toLowerCase()
  ) {
    throw new Error(
      `Contract mismatch: Voting (${DEPLOYMENT_CONFIG.votingAddress}) references StudentRegistry at ${linkedRegistryAddress}, which does not match VITE_STUDENT_REGISTRY_ADDRESS (${DEPLOYMENT_CONFIG.studentRegistryAddress}).`
    );
  }

  const elections: ElectionRecord[] = await Promise.all(
    rawElections.map(
      async (raw: {
        id: bigint | number;
        title: string;
        description: string;
        startTime: bigint | number;
        endTime: bigint | number;
        status: bigint | number;
        candidateCount: bigint | number;
        totalVotes: bigint | number;
      }) => {
        const id = Number(raw.id);
        const [rawState, rawCandidates] = await Promise.all([
          contract.getElectionState(id),
          contract.getElectionCandidates(id),
        ]);

        const state: ElectionStateSnapshot = {
          storedStatus: Number(rawState[0]) as ElectionStatus,
          effectiveStatus: Number(rawState[1]) as EffectiveElectionState,
          votingOpen: Boolean(rawState[2]),
          activePastEndTime: Boolean(rawState[3]),
        };

        return {
          id,
          title: raw.title,
          description: raw.description,
          startTime: Number(raw.startTime),
          endTime: Number(raw.endTime),
          status: Number(raw.status) as ElectionStatus,
          candidateCount: Number(raw.candidateCount),
          totalVotes: Number(raw.totalVotes),
          state,
          candidates: rawCandidates.map(mapCandidate),
        };
      }
    )
  );

  return {
    admin,
    linkedRegistryAddress,
    elections,
  };
}

export async function fetchWalletVoteMap(
  provider: BrowserProvider | JsonRpcProvider,
  electionIds: number[],
  walletAddress: string
): Promise<Record<number, { hasVoted: boolean; candidateId: number }>> {
  if (!walletAddress || electionIds.length === 0) return {};
  const contract = getVotingContract(provider);

  const entries = await Promise.all(
    electionIds.map(async (id) => {
      const [voted, candidateId] = await Promise.all([
        contract.hasVoted(id, walletAddress) as Promise<boolean>,
        contract.getStudentVote(id, walletAddress) as Promise<bigint>,
      ]);
      return [id, { hasVoted: voted, candidateId: Number(candidateId) }] as const;
    })
  );

  return Object.fromEntries(entries);
}

export async function fetchWalletCandidateApplications(
  provider: BrowserProvider | JsonRpcProvider,
  electionIds: number[],
  walletAddress: string
): Promise<Record<number, CandidateApplicationRecord>> {
  if (!walletAddress || electionIds.length === 0) return {};
  const contract = getVotingContract(provider);

  const results = await Promise.allSettled(
    electionIds.map(async (id) => {
      const raw = await contract.getCandidateApplication(id, walletAddress);
      return [id, mapCandidateApplication(raw)] as const;
    })
  );

  const map: Record<number, CandidateApplicationRecord> = {};
  for (const res of results) {
    if (res.status === "fulfilled") {
      const [id, record] = res.value;
      if (record.status !== CandidateApplicationStatus.None) {
        map[id] = record;
      }
    }
  }
  return map;
}

export async function fetchAllCandidateApplications(
  provider: BrowserProvider | JsonRpcProvider,
  electionIds: number[]
): Promise<CandidateApplicationRecord[]> {
  if (electionIds.length === 0) return [];
  const contract = getVotingContract(provider);

  const lists = await Promise.all(
    electionIds.map(async (id) => {
      const rawList = await contract.getElectionCandidateApplications(id);
      return rawList.map(mapCandidateApplication) as CandidateApplicationRecord[];
    })
  );

  return lists
    .flat()
    .filter((app) => app.status !== CandidateApplicationStatus.None)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function lookupVoterChoice(
  provider: BrowserProvider | JsonRpcProvider,
  electionId: number,
  walletAddress: string
): Promise<{ hasVoted: boolean; candidateId: number }> {
  await verifyContractDeployed(
    provider,
    DEPLOYMENT_CONFIG.votingAddress,
    "Voting"
  );
  const contract = getVotingContract(provider);
  const [voted, candidateId] = await Promise.all([
    contract.hasVoted(electionId, walletAddress) as Promise<boolean>,
    contract.getStudentVote(electionId, walletAddress) as Promise<bigint>,
  ]);
  return { hasVoted: voted, candidateId: Number(candidateId) };
}

export async function castVoteTx(
  signer: Signer,
  electionId: number,
  candidateId: number,
  candidateName: string,
  onPending?: (txHash: string) => void
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.vote(electionId, candidateId);
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Voted for ${candidateName} in Election #${electionId}`,
  };
}

export async function applyAsCandidateTx(
  signer: Signer,
  electionId: number,
  name: string,
  description: string,
  onPending?: (txHash: string) => void
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.applyAsCandidate(
    electionId,
    name.trim(),
    description.trim()
  );
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Submitted candidate application "${name.trim()}" for Election #${electionId}`,
  };
}

export async function approveCandidateApplicationTx(
  signer: Signer,
  electionId: number,
  applicantAddress: string,
  onPending?: (txHash: string) => void,
  applicantLabel?: string
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.approveCandidateApplication(
    electionId,
    applicantAddress
  );
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Approved candidate application (${applicantLabel || "student"}) for Election #${electionId}`,
  };
}

export async function rejectCandidateApplicationTx(
  signer: Signer,
  electionId: number,
  applicantAddress: string,
  onPending?: (txHash: string) => void,
  applicantLabel?: string
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.rejectCandidateApplication(
    electionId,
    applicantAddress
  );
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Rejected candidate application (${applicantLabel || "student"}) for Election #${electionId}`,
  };
}

export async function createElectionTx(
  signer: Signer,
  title: string,
  description: string,
  startTime: number,
  endTime: number,
  onPending?: (txHash: string) => void
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.createElection(
    title.trim(),
    description.trim(),
    startTime,
    endTime
  );
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();

  let createdElectionId: number | undefined;
  for (const log of receipt.logs ?? []) {
    try {
      const parsed = contract.interface.parseLog({
        topics: [...log.topics],
        data: log.data,
      });
      if (parsed?.name === "ElectionCreated") {
        createdElectionId = Number(parsed.args[0]);
        break;
      }
    } catch {
      // Ignore unrelated logs
    }
  }

  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Created election "${title.trim()}"`,
    createdElectionId,
  };
}

export async function addCandidateTx(
  signer: Signer,
  electionId: number,
  name: string,
  description: string,
  onPending?: (txHash: string) => void
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.addCandidate(
    electionId,
    name.trim(),
    description.trim()
  );
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Added candidate "${name.trim()}" to Election #${electionId}`,
  };
}

export async function startElectionTx(
  signer: Signer,
  electionId: number,
  onPending?: (txHash: string) => void
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.startElection(electionId);
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Started Election #${electionId}`,
  };
}

export async function endElectionTx(
  signer: Signer,
  electionId: number,
  onPending?: (txHash: string) => void
): Promise<TransactionReceiptSummary> {
  const contract = getVotingContract(signer);
  const tx = await contract.endElection(electionId);
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Finalized Election #${electionId}`,
  };
}

export async function fetchVotingEvents(
  provider: BrowserProvider | JsonRpcProvider,
  options?: {
    voterFilter?: string | null;
    applicantFilter?: string | null;
    includeAdminEvents?: boolean;
    skipVerification?: boolean;
    studentIdByWallet?: Record<string, string>;
    adminAddresses?: Array<string | null | undefined>;
  }
): Promise<OnChainActivityItem[]> {
  if (!options?.skipVerification) {
    await verifyContractDeployed(
      provider,
      DEPLOYMENT_CONFIG.votingAddress,
      "Voting"
    );
  }
  const contract = getVotingContract(provider);
  const voterFilter = options?.voterFilter || null;
  const applicantFilter = options?.applicantFilter ?? voterFilter;
  const includeAdmin = options?.includeAdminEvents ?? false;
  const studentIdByWallet = options?.studentIdByWallet;
  const adminAddresses = options?.adminAddresses;

  const queries = [
    contract.queryFilter(
      contract.filters.VoteCast(null, null, voterFilter),
      0,
      "latest"
    ),
    contract.queryFilter(
      contract.filters.CandidateApplicationSubmitted(null, applicantFilter),
      0,
      "latest"
    ),
    contract.queryFilter(
      contract.filters.CandidateApplicationApproved(null, applicantFilter),
      0,
      "latest"
    ),
    contract.queryFilter(
      contract.filters.CandidateApplicationRejected(null, applicantFilter),
      0,
      "latest"
    ),
  ];

  if (includeAdmin) {
    queries.push(
      contract.queryFilter(contract.filters.ElectionCreated(), 0, "latest"),
      contract.queryFilter(contract.filters.CandidateAdded(), 0, "latest"),
      contract.queryFilter(contract.filters.ElectionStarted(), 0, "latest"),
      contract.queryFilter(contract.filters.ElectionEnded(), 0, "latest")
    );
  }

  const settled = await Promise.allSettled(queries);
  const getLogs = (idx: number) =>
    settled[idx]?.status === "fulfilled" ? settled[idx].value : [];

  const voteLogs = getLogs(0);
  const appSubmittedLogs = getLogs(1);
  const appApprovedLogs = getLogs(2);
  const appRejectedLogs = getLogs(3);
  const createdLogs = includeAdmin ? getLogs(4) : [];
  const addedLogs = includeAdmin ? getLogs(5) : [];
  const startedLogs = includeAdmin ? getLogs(6) : [];
  const endedLogs = includeAdmin ? getLogs(7) : [];

  const items: OnChainActivityItem[] = [];

  const blockNumbersToFetch = new Set<number>();
  if (includeAdmin) {
    for (const log of [...createdLogs, ...addedLogs]) {
      if ("args" in log) blockNumbersToFetch.add(log.blockNumber);
    }
  }
  const blockTimestampCache = new Map<number, number>();
  if (blockNumbersToFetch.size > 0) {
    await Promise.all(
      Array.from(blockNumbersToFetch).map(async (bn) => {
        try {
          const block = await provider.getBlock(bn);
          blockTimestampCache.set(bn, block ? Number(block.timestamp) : 0);
        } catch {
          blockTimestampCache.set(bn, 0);
        }
      })
    );
  }

  for (const log of voteLogs) {
    if (!("args" in log)) continue;
    const electionId = Number(log.args[0]);
    const candidateId = Number(log.args[1]);
    const voter = String(log.args[2]);
    const ts = Number(log.args[3]);
    const voterLabel = resolveStudentLabel(
      voter,
      studentIdByWallet,
      adminAddresses
    );
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "Voting",
      eventName: "VoteCast",
      summary: `${voterLabel} voted for Candidate #${candidateId} in Election #${electionId}`,
      actor: voter,
      blockNumber: log.blockNumber,
      timestamp: ts,
      txHash: log.transactionHash,
      electionId,
      candidateId,
    });
  }

  for (const log of appSubmittedLogs) {
    if (!("args" in log)) continue;
    const electionId = Number(log.args[0]);
    const applicant = String(log.args[1]);
    const name = String(log.args[2]);
    const ts = Number(log.args[3]);
    const applicantLabel = resolveStudentLabel(
      applicant,
      studentIdByWallet,
      adminAddresses
    );
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "Voting",
      eventName: "CandidateApplicationSubmitted",
      summary: `${applicantLabel} applied as "${name}" in Election #${electionId}`,
      actor: applicant,
      blockNumber: log.blockNumber,
      timestamp: ts,
      txHash: log.transactionHash,
      electionId,
    });
  }

  for (const log of appApprovedLogs) {
    if (!("args" in log)) continue;
    const electionId = Number(log.args[0]);
    const applicant = String(log.args[1]);
    const candidateId = Number(log.args[2]);
    const name = String(log.args[3]);
    const ts = Number(log.args[4]);
    const applicantLabel = resolveStudentLabel(
      applicant,
      studentIdByWallet,
      adminAddresses
    );
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "Voting",
      eventName: "CandidateApplicationApproved",
      summary: `Approved "${name}" (#${candidateId}) for ${applicantLabel} in Election #${electionId}`,
      actor: applicant,
      blockNumber: log.blockNumber,
      timestamp: ts,
      txHash: log.transactionHash,
      electionId,
      candidateId,
    });
  }

  for (const log of appRejectedLogs) {
    if (!("args" in log)) continue;
    const electionId = Number(log.args[0]);
    const applicant = String(log.args[1]);
    const ts = Number(log.args[2]);
    const applicantLabel = resolveStudentLabel(
      applicant,
      studentIdByWallet,
      adminAddresses
    );
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "Voting",
      eventName: "CandidateApplicationRejected",
      summary: `Rejected candidate application (${applicantLabel}) in Election #${electionId}`,
      actor: applicant,
      blockNumber: log.blockNumber,
      timestamp: ts,
      txHash: log.transactionHash,
      electionId,
    });
  }

  if (includeAdmin) {
    for (const log of createdLogs) {
      if (!("args" in log)) continue;
      const electionId = Number(log.args[0]);
      const title = String(log.args[1]);
      items.push({
        id: `${log.transactionHash}-${log.index}`,
        source: "Voting",
        eventName: "ElectionCreated",
        summary: `Election #${electionId} "${title}" created`,
        actor: "Administrator",
        blockNumber: log.blockNumber,
        timestamp: blockTimestampCache.get(log.blockNumber) ?? 0,
        txHash: log.transactionHash,
        electionId,
      });
    }

    for (const log of addedLogs) {
      if (!("args" in log)) continue;
      const electionId = Number(log.args[0]);
      const candidateId = Number(log.args[1]);
      const name = String(log.args[2]);
      items.push({
        id: `${log.transactionHash}-${log.index}`,
        source: "Voting",
        eventName: "CandidateAdded",
        summary: `Candidate #${candidateId} "${name}" added to Election #${electionId}`,
        actor: "Administrator",
        blockNumber: log.blockNumber,
        timestamp: blockTimestampCache.get(log.blockNumber) ?? 0,
        txHash: log.transactionHash,
        electionId,
        candidateId,
      });
    }

    for (const log of startedLogs) {
      if (!("args" in log)) continue;
      const electionId = Number(log.args[0]);
      const ts = Number(log.args[1]);
      items.push({
        id: `${log.transactionHash}-${log.index}`,
        source: "Voting",
        eventName: "ElectionStarted",
        summary: `Election #${electionId} opened for voting`,
        actor: "Administrator",
        blockNumber: log.blockNumber,
        timestamp: ts,
        txHash: log.transactionHash,
        electionId,
      });
    }

    for (const log of endedLogs) {
      if (!("args" in log)) continue;
      const electionId = Number(log.args[0]);
      const ts = Number(log.args[1]);
      items.push({
        id: `${log.transactionHash}-${log.index}`,
        source: "Voting",
        eventName: "ElectionEnded",
        summary: `Election #${electionId} finalized`,
        actor: "Administrator",
        blockNumber: log.blockNumber,
        timestamp: ts,
        txHash: log.transactionHash,
        electionId,
      });
    }
  }

  return items;
}
