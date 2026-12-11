export enum RegistrationStatus {
  None = 0,
  Pending = 1,
  Approved = 2,
  Rejected = 3,
  Revoked = 4,
}

export enum ElectionStatus {
  Created = 0,
  Active = 1,
  Ended = 2,
}

export enum EffectiveElectionState {
  Created = 0,
  Scheduled = 1,
  Open = 2,
  Expired = 3,
  Ended = 4,
}

export interface StudentRecord {
  wallet: string;
  name: string;
  studentId: string;
  status: RegistrationStatus;
  requestedAt: number;
  updatedAt: number;
}

export enum CandidateApplicationStatus {
  None = 0,
  Pending = 1,
  Approved = 2,
  Rejected = 3,
}

export type UserRole =
  | "Administrator"
  | "Approved Student"
  | "Pending Student"
  | "Rejected Student"
  | "Revoked Student"
  | "Unregistered User";

export interface CandidateApplicationRecord {
  electionId: number;
  applicant: string;
  name: string;
  description: string;
  status: CandidateApplicationStatus;
  appliedAt: number;
  updatedAt: number;
}

export interface CandidateRecord {
  id: number;
  name: string;
  description: string;
  voteCount: number;
}

export interface ElectionStateSnapshot {
  storedStatus: ElectionStatus;
  effectiveStatus: EffectiveElectionState;
  votingOpen: boolean;
  activePastEndTime: boolean;
}

export interface ElectionRecord {
  id: number;
  title: string;
  description: string;
  startTime: number;
  endTime: number;
  status: ElectionStatus;
  candidateCount: number;
  totalVotes: number;
  state: ElectionStateSnapshot;
  candidates: CandidateRecord[];
}

export interface ContractAddressesConfig {
  rpcUrl: string;
  expectedChainId: number;
  networkName: string;
  studentRegistryAddress: string;
  votingAddress: string;
}

export type TransactionPhase =
  | "idle"
  | "awaiting_signature"
  | "pending_confirmation"
  | "confirmed"
  | "failed";

export interface TransactionReceiptSummary {
  hash: string;
  blockNumber: number;
  gasUsed: string;
  timestamp: number;
  description: string;
  createdElectionId?: number;
}

export interface OnChainActivityItem {
  id: string;
  source: "StudentRegistry" | "Voting";
  eventName: string;
  summary: string;
  actor: string;
  blockNumber: number;
  timestamp: number;
  txHash: string;
  electionId?: number;
  candidateId?: number;
}

export interface ToastMessage {
  id: string;
  variant: "info" | "success" | "warning" | "error";
  title: string;
  description?: string;
}
