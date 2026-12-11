import type { BrowserProvider, JsonRpcProvider, Signer } from "ethers";
import {
  OnChainActivityItem,
  RegistrationStatus,
  StudentRecord,
  TransactionReceiptSummary,
} from "../types/votechain";
import { DEPLOYMENT_CONFIG } from "./config";
import {
  getStudentRegistryContract,
  verifyContractDeployed,
} from "./blockchain";
import { resolveStudentLabel } from "../utils/format";

function mapStudentStruct(raw: {
  wallet: string;
  name: string;
  studentId: string;
  status: bigint | number;
  requestedAt: bigint | number;
  updatedAt: bigint | number;
}): StudentRecord {
  return {
    wallet: raw.wallet,
    name: raw.name,
    studentId: raw.studentId,
    status: Number(raw.status) as RegistrationStatus,
    requestedAt: Number(raw.requestedAt),
    updatedAt: Number(raw.updatedAt),
  };
}

export async function fetchRegistryOverview(
  provider: BrowserProvider | JsonRpcProvider,
  connectedWallet?: string | null,
  options?: { skipVerification?: boolean }
): Promise<{
  admin: string;
  approvedCount: number;
  applicantCount: number;
  currentStudent: StudentRecord | null;
  isCurrentRegistered: boolean;
}> {
  if (!options?.skipVerification) {
    await verifyContractDeployed(
      provider,
      DEPLOYMENT_CONFIG.studentRegistryAddress,
      "StudentRegistry"
    );
  }
  const contract = getStudentRegistryContract(provider);

  const [admin, approvedCount, applicantCount] = await Promise.all([
    contract.admin() as Promise<string>,
    contract.approvedCount() as Promise<bigint>,
    contract.getApplicantCount() as Promise<bigint>,
  ]);

  let currentStudent: StudentRecord | null = null;
  let isCurrentRegistered = false;

  if (connectedWallet) {
    const [rawStudent, registered] = await Promise.all([
      contract.getStudent(connectedWallet),
      contract.isRegistered(connectedWallet) as Promise<boolean>,
    ]);
    currentStudent = mapStudentStruct(rawStudent);
    isCurrentRegistered = registered;
  }

  return {
    admin,
    approvedCount: Number(approvedCount),
    applicantCount: Number(applicantCount),
    currentStudent,
    isCurrentRegistered,
  };
}

export async function fetchAllStudents(
  provider: BrowserProvider | JsonRpcProvider,
  options?: { skipVerification?: boolean }
): Promise<StudentRecord[]> {
  if (!options?.skipVerification) {
    await verifyContractDeployed(
      provider,
      DEPLOYMENT_CONFIG.studentRegistryAddress,
      "StudentRegistry"
    );
  }
  const contract = getStudentRegistryContract(provider);
  const rawList = await contract.getAllStudents();
  return rawList.map(mapStudentStruct);
}

export async function submitRegistrationRequest(
  signer: Signer,
  name: string,
  studentId: string,
  onPending?: (txHash: string) => void
): Promise<TransactionReceiptSummary> {
  const contract = getStudentRegistryContract(signer);
  const tx = await contract.requestRegistration(name.trim(), studentId.trim());
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Registration requested for ${name.trim()} (${studentId.trim()})`,
  };
}

export async function approveStudentTx(
  signer: Signer,
  studentAddress: string,
  onPending?: (txHash: string) => void,
  studentLabel?: string
): Promise<TransactionReceiptSummary> {
  const contract = getStudentRegistryContract(signer);
  const tx = await contract.approveStudent(studentAddress);
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Approved student ${studentLabel || "registration"}`,
  };
}

export async function rejectStudentTx(
  signer: Signer,
  studentAddress: string,
  onPending?: (txHash: string) => void,
  studentLabel?: string
): Promise<TransactionReceiptSummary> {
  const contract = getStudentRegistryContract(signer);
  const tx = await contract.rejectStudent(studentAddress);
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Rejected student ${studentLabel || "registration"}`,
  };
}

export async function revokeStudentTx(
  signer: Signer,
  studentAddress: string,
  onPending?: (txHash: string) => void,
  studentLabel?: string
): Promise<TransactionReceiptSummary> {
  const contract = getStudentRegistryContract(signer);
  const tx = await contract.revokeStudent(studentAddress);
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Revoked authorization for ${studentLabel || "student"}`,
  };
}

export async function restoreStudentTx(
  signer: Signer,
  studentAddress: string,
  onPending?: (txHash: string) => void,
  studentLabel?: string
): Promise<TransactionReceiptSummary> {
  const contract = getStudentRegistryContract(signer);
  const tx = await contract.restoreStudent(studentAddress);
  if (onPending) onPending(tx.hash);
  const receipt = await tx.wait();
  return {
    hash: receipt.hash,
    blockNumber: Number(receipt.blockNumber),
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : "0",
    timestamp: Math.floor(Date.now() / 1000),
    description: `Restored authorization for ${studentLabel || "student"}`,
  };
}

export async function fetchRegistryEvents(
  provider: BrowserProvider | JsonRpcProvider,
  filterWallet?: string | null,
  options?: {
    skipVerification?: boolean;
    studentIdByWallet?: Record<string, string>;
  }
): Promise<OnChainActivityItem[]> {
  if (!options?.skipVerification) {
    await verifyContractDeployed(
      provider,
      DEPLOYMENT_CONFIG.studentRegistryAddress,
      "StudentRegistry"
    );
  }
  const contract = getStudentRegistryContract(provider);
  const target = filterWallet || null;

  const [reqLogs, appLogs, rejLogs, revLogs, resLogs] = await Promise.all([
    contract.queryFilter(contract.filters.RegistrationRequested(target), 0, "latest"),
    contract.queryFilter(contract.filters.StudentApproved(target), 0, "latest"),
    contract.queryFilter(contract.filters.StudentRejected(target), 0, "latest"),
    contract.queryFilter(contract.filters.StudentRevoked(target), 0, "latest"),
    contract.queryFilter(contract.filters.StudentRestored(target), 0, "latest"),
  ]);

  const items: OnChainActivityItem[] = [];
  const labelMap: Record<string, string> = { ...(options?.studentIdByWallet ?? {}) };

  for (const log of reqLogs) {
    if (!("args" in log)) continue;
    const student = String(log.args[0]);
    const name = String(log.args[1]);
    const studentId = String(log.args[2]);
    const ts = Number(log.args[3]);
    if (!labelMap[student.toLowerCase()] && studentId) {
      labelMap[student.toLowerCase()] = studentId;
    }
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "StudentRegistry",
      eventName: "RegistrationRequested",
      summary: `${name} (${studentId}) requested registration`,
      actor: student,
      blockNumber: log.blockNumber,
      timestamp: ts,
      txHash: log.transactionHash,
    });
  }

  for (const log of appLogs) {
    if (!("args" in log)) continue;
    const student = String(log.args[0]);
    const label = resolveStudentLabel(student, labelMap);
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "StudentRegistry",
      eventName: "StudentApproved",
      summary: `Registration approved for ${label}`,
      actor: student,
      blockNumber: log.blockNumber,
      timestamp: Number(log.args[1]),
      txHash: log.transactionHash,
    });
  }

  for (const log of rejLogs) {
    if (!("args" in log)) continue;
    const student = String(log.args[0]);
    const label = resolveStudentLabel(student, labelMap);
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "StudentRegistry",
      eventName: "StudentRejected",
      summary: `Registration rejected for ${label}`,
      actor: student,
      blockNumber: log.blockNumber,
      timestamp: Number(log.args[1]),
      txHash: log.transactionHash,
    });
  }

  for (const log of revLogs) {
    if (!("args" in log)) continue;
    const student = String(log.args[0]);
    const label = resolveStudentLabel(student, labelMap);
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "StudentRegistry",
      eventName: "StudentRevoked",
      summary: `Authorization revoked for ${label}`,
      actor: student,
      blockNumber: log.blockNumber,
      timestamp: Number(log.args[1]),
      txHash: log.transactionHash,
    });
  }

  for (const log of resLogs) {
    if (!("args" in log)) continue;
    const student = String(log.args[0]);
    const label = resolveStudentLabel(student, labelMap);
    items.push({
      id: `${log.transactionHash}-${log.index}`,
      source: "StudentRegistry",
      eventName: "StudentRestored",
      summary: `Authorization restored for ${label}`,
      actor: student,
      blockNumber: log.blockNumber,
      timestamp: Number(log.args[1]),
      txHash: log.transactionHash,
    });
  }

  return items;
}
