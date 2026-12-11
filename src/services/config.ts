import { isAddress } from "ethers";
import type { ContractAddressesConfig } from "../types/votechain";

function readEnv(key: string): string {
  const value = (import.meta.env as Record<string, string | boolean | undefined>)[
    key
  ];
  return typeof value === "string" ? value.trim() : "";
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const rawRpcUrl = readEnv("VITE_RPC_URL");
const rawChainId = readEnv("VITE_CHAIN_ID");
const rawNetworkName = readEnv("VITE_NETWORK_NAME");
const rawStudentRegistryAddress = readEnv("VITE_STUDENT_REGISTRY_ADDRESS");
const rawVotingAddress = readEnv("VITE_VOTING_ADDRESS");

const parsedChainId = Number(rawChainId);
const hasValidChainId =
  rawChainId.length > 0 &&
  Number.isInteger(parsedChainId) &&
  parsedChainId > 0;

const configIssues: string[] = [];
const missingVars: string[] = [];

if (!rawRpcUrl) {
  missingVars.push("VITE_RPC_URL");
  configIssues.push("VITE_RPC_URL is not set.");
} else if (!isValidHttpUrl(rawRpcUrl)) {
  configIssues.push("VITE_RPC_URL must be a valid http(s) RPC endpoint URL.");
}

if (!rawChainId) {
  missingVars.push("VITE_CHAIN_ID");
  configIssues.push("VITE_CHAIN_ID is not set.");
} else if (!hasValidChainId) {
  configIssues.push("VITE_CHAIN_ID must be a positive integer chain ID.");
}

if (!rawNetworkName) {
  missingVars.push("VITE_NETWORK_NAME");
  configIssues.push("VITE_NETWORK_NAME is not set.");
}

if (!rawStudentRegistryAddress) {
  missingVars.push("VITE_STUDENT_REGISTRY_ADDRESS");
  configIssues.push("VITE_STUDENT_REGISTRY_ADDRESS is not set.");
} else if (!isAddress(rawStudentRegistryAddress)) {
  configIssues.push(
    "VITE_STUDENT_REGISTRY_ADDRESS is not a valid Ethereum contract address."
  );
}

if (!rawVotingAddress) {
  missingVars.push("VITE_VOTING_ADDRESS");
  configIssues.push("VITE_VOTING_ADDRESS is not set.");
} else if (!isAddress(rawVotingAddress)) {
  configIssues.push(
    "VITE_VOTING_ADDRESS is not a valid Ethereum contract address."
  );
}

if (
  isAddress(rawStudentRegistryAddress) &&
  isAddress(rawVotingAddress) &&
  rawStudentRegistryAddress.toLowerCase() === rawVotingAddress.toLowerCase()
) {
  configIssues.push(
    "VITE_STUDENT_REGISTRY_ADDRESS and VITE_VOTING_ADDRESS must reference distinct deployed contracts."
  );
}

export const DEPLOYMENT_CONFIG: ContractAddressesConfig = {
  rpcUrl: isValidHttpUrl(rawRpcUrl) ? rawRpcUrl : "",
  expectedChainId: hasValidChainId ? parsedChainId : 0,
  networkName: rawNetworkName,
  studentRegistryAddress: isAddress(rawStudentRegistryAddress)
    ? rawStudentRegistryAddress
    : "",
  votingAddress: isAddress(rawVotingAddress) ? rawVotingAddress : "",
};

export const MISSING_ENV_VARS: readonly string[] = missingVars;
export const CONFIG_VALIDATION_ERRORS: readonly string[] = configIssues;
export const IS_DEPLOYMENT_CONFIGURED = configIssues.length === 0;

export const EXPECTED_NETWORK_LABEL =
  DEPLOYMENT_CONFIG.networkName ||
  (DEPLOYMENT_CONFIG.expectedChainId > 0
    ? `Chain #${DEPLOYMENT_CONFIG.expectedChainId}`
    : "Unconfigured Network");

export const STUDENT_REGISTRY_ABI = [
  "function admin() view returns (address)",
  "function approvedCount() view returns (uint256)",
  "function requestRegistration(string _name, string _studentId) external",
  "function approveStudent(address _student) external",
  "function rejectStudent(address _student) external",
  "function revokeStudent(address _student) external",
  "function restoreStudent(address _student) external",
  "function isRegistered(address _student) view returns (bool)",
  "function isPending(address _student) view returns (bool)",
  "function getStudentStatus(address _student) view returns (uint8)",
  "function getStudent(address _student) view returns ((address wallet, string name, string studentId, uint8 status, uint256 requestedAt, uint256 updatedAt))",
  "function getApplicantCount() view returns (uint256)",
  "function getAllApplicants() view returns (address[])",
  "function getAllStudents() view returns ((address wallet, string name, string studentId, uint8 status, uint256 requestedAt, uint256 updatedAt)[])",
  "event RegistrationRequested(address indexed student, string name, string studentId, uint256 timestamp)",
  "event StudentApproved(address indexed student, uint256 timestamp)",
  "event StudentRejected(address indexed student, uint256 timestamp)",
  "event StudentRevoked(address indexed student, uint256 timestamp)",
  "event StudentRestored(address indexed student, uint256 timestamp)",
] as const;

export const VOTING_ABI = [
  "function admin() view returns (address)",
  "function studentRegistry() view returns (address)",
  "function electionCount() view returns (uint256)",
  "function createElection(string _title, string _description, uint256 _startTime, uint256 _endTime) external returns (uint256)",
  "function applyAsCandidate(uint256 _electionId, string _name, string _description) external",
  "function approveCandidateApplication(uint256 _electionId, address _applicant) external returns (uint256)",
  "function rejectCandidateApplication(uint256 _electionId, address _applicant) external",
  "function addCandidate(uint256 _electionId, string _name, string _description) external returns (uint256)",
  "function startElection(uint256 _electionId) external",
  "function endElection(uint256 _electionId) external",
  "function vote(uint256 _electionId, uint256 _candidateId) external",
  "function getElectionCount() view returns (uint256)",
  "function getElection(uint256 _electionId) view returns ((uint256 id, string title, string description, uint256 startTime, uint256 endTime, uint8 status, uint256 candidateCount, uint256 totalVotes))",
  "function getAllElections() view returns ((uint256 id, string title, string description, uint256 startTime, uint256 endTime, uint8 status, uint256 candidateCount, uint256 totalVotes)[])",
  "function getCandidate(uint256 _electionId, uint256 _candidateId) view returns ((uint256 id, string name, string description, uint256 voteCount))",
  "function getElectionCandidates(uint256 _electionId) view returns ((uint256 id, string name, string description, uint256 voteCount)[])",
  "function getCandidateApplication(uint256 _electionId, address _applicant) view returns ((uint256 electionId, address applicant, string name, string description, uint8 status, uint256 appliedAt, uint256 updatedAt))",
  "function getElectionCandidateApplications(uint256 _electionId) view returns ((uint256 electionId, address applicant, string name, string description, uint8 status, uint256 appliedAt, uint256 updatedAt)[])",
  "function getElectionResults(uint256 _electionId) view returns ((uint256 id, string name, string description, uint256 voteCount)[] candidateResults, uint256 totalVotes, uint8 status)",
  "function hasVoted(uint256 _electionId, address _student) view returns (bool)",
  "function getStudentVote(uint256 _electionId, address _student) view returns (uint256)",
  "function isVotingOpen(uint256 _electionId) view returns (bool)",
  "function isActivePastEndTime(uint256 _electionId) view returns (bool)",
  "function getEffectiveStatus(uint256 _electionId) view returns (uint8)",
  "function getElectionState(uint256 _electionId) view returns (uint8 storedStatus, uint8 effectiveStatus, bool votingOpen, bool activePastEndTime)",
  "event ElectionCreated(uint256 indexed electionId, string title, uint256 startTime, uint256 endTime)",
  "event CandidateAdded(uint256 indexed electionId, uint256 indexed candidateId, string name)",
  "event CandidateApplicationSubmitted(uint256 indexed electionId, address indexed applicant, string name, uint256 timestamp)",
  "event CandidateApplicationApproved(uint256 indexed electionId, address indexed applicant, uint256 indexed candidateId, string name, uint256 timestamp)",
  "event CandidateApplicationRejected(uint256 indexed electionId, address indexed applicant, uint256 timestamp)",
  "event ElectionStarted(uint256 indexed electionId, uint256 timestamp)",
  "event ElectionEnded(uint256 indexed electionId, uint256 timestamp)",
  "event VoteCast(uint256 indexed electionId, uint256 indexed candidateId, address indexed voter, uint256 timestamp)",
] as const;
