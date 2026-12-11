import { DEPLOYMENT_CONFIG } from "../services/config";
import {
  CandidateApplicationStatus,
  EffectiveElectionState,
  ElectionStatus,
  RegistrationStatus,
} from "../types/votechain";

export function shortenAddress(address: string, chars = 4): string {
  if (!address || address.length < 10) return address || "";
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function shortenHash(hash: string, chars = 6): string {
  if (!hash || hash.length < 16) return hash || "";
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`;
}

export function formatTimestamp(unixSeconds: number): string {
  if (!unixSeconds || unixSeconds <= 0) return "—";
  const date = new Date(unixSeconds * 1000);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDateShort(unixSeconds: number): string {
  if (!unixSeconds || unixSeconds <= 0) return "—";
  const date = new Date(unixSeconds * 1000);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatTimeRemaining(targetUnixSeconds: number, nowUnixSeconds?: number): string {
  const now = nowUnixSeconds ?? Math.floor(Date.now() / 1000);
  const diff = targetUnixSeconds - now;
  if (diff <= 0) return "Elapsed";
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h remaining`;
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${Math.max(1, minutes)}m remaining`;
}

export function getRegistrationStatusLabel(status: RegistrationStatus): string {
  switch (status) {
    case RegistrationStatus.Pending:
      return "Pending Review";
    case RegistrationStatus.Approved:
      return "Approved";
    case RegistrationStatus.Rejected:
      return "Rejected";
    case RegistrationStatus.Revoked:
      return "Revoked";
    default:
      return "Not Registered";
  }
}

export function getCandidateApplicationStatusLabel(
  status: CandidateApplicationStatus
): string {
  switch (status) {
    case CandidateApplicationStatus.Pending:
      return "Pending Review";
    case CandidateApplicationStatus.Approved:
      return "Approved Candidate";
    case CandidateApplicationStatus.Rejected:
      return "Rejected";
    default:
      return "Not Applied";
  }
}

export function getEffectiveElectionLabel(state: EffectiveElectionState): string {
  switch (state) {
    case EffectiveElectionState.Created:
      return "Open for Candidates";
    case EffectiveElectionState.Scheduled:
      return "Upcoming";
    case EffectiveElectionState.Open:
      return "Open";
    case EffectiveElectionState.Expired:
      return "Expired (Awaiting Finalization)";
    case EffectiveElectionState.Ended:
      return "Ended";
    default:
      return "Unknown";
  }
}

export function resolveStudentLabel(
  address: string | null | undefined,
  studentIdByWallet?: Record<string, string>,
  adminAddresses?: Array<string | null | undefined>
): string {
  if (!address) return "Guest";
  const lower = address.toLowerCase();
  if (
    adminAddresses?.some(
      (adminAddr) => adminAddr && adminAddr.toLowerCase() === lower
    )
  ) {
    return "Administrator";
  }
  const studentId = studentIdByWallet?.[lower];
  if (studentId) return studentId;
  return "Unregistered Student";
}

export function getStoredElectionLabel(status: ElectionStatus): string {
  switch (status) {
    case ElectionStatus.Created:
      return "Created";
    case ElectionStatus.Active:
      return "Active";
    case ElectionStatus.Ended:
      return "Ended";
    default:
      return "Unknown";
  }
}

export function getNetworkName(chainId: number | null): string {
  if (chainId === null) return "Disconnected";
  if (
    DEPLOYMENT_CONFIG.expectedChainId > 0 &&
    chainId === DEPLOYMENT_CONFIG.expectedChainId &&
    DEPLOYMENT_CONFIG.networkName
  ) {
    return DEPLOYMENT_CONFIG.networkName;
  }
  return `Chain #${chainId}`;
}

export function getExplorerTxUrl(chainId: number | null, txHash: string): string | null {
  if (!txHash) return null;
  if (chainId === 1) return `https://etherscan.io/tx/${txHash}`;
  if (chainId === 11155111) return `https://sepolia.etherscan.io/tx/${txHash}`;
  return null;
}

export function parseBlockchainError(error: unknown): string {
  if (!error) return "An unknown blockchain error occurred.";
  if (typeof error === "string") return error;

  const errObj = error as Record<string, unknown>;
  const code = errObj.code;
  if (code === 4001 || code === "ACTION_REJECTED") {
    return "Transaction signature was rejected in your wallet.";
  }

  const reason = typeof errObj.reason === "string" ? errObj.reason : "";
  if (reason) return reason;

  const shortMessage =
    typeof errObj.shortMessage === "string" ? errObj.shortMessage : "";

  const info = errObj.info as Record<string, unknown> | undefined;
  const nestedError = info?.error as Record<string, unknown> | undefined;
  const nestedMsg =
    typeof nestedError?.message === "string" ? nestedError.message : "";

  const rawMsg =
    nestedMsg ||
    shortMessage ||
    (typeof errObj.message === "string" ? errObj.message : "");

  if (rawMsg.includes("user rejected")) {
    return "Transaction signature was rejected in your wallet.";
  }

  const revertMatch = rawMsg.match(/revert\s+([^"\n]+)/i);
  if (revertMatch?.[1]) {
    return revertMatch[1].trim();
  }

  if (rawMsg.includes("Failed to fetch") || rawMsg.includes("ECONNREFUSED")) {
    return "Unable to reach the configured RPC network (VITE_RPC_URL). Verify the blockchain node is running and accessible.";
  }

  return rawMsg || "Blockchain request failed.";
}
