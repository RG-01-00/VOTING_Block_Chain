import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import express, { type NextFunction, type Request, type Response } from "express";
import { Contract, JsonRpcProvider, getAddress, isAddress, verifyMessage } from "ethers";

dotenv.config();

const PORT = 3001;
const HOST = "0.0.0.0";
const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const NONCE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

const CV_STORAGE_ROOT = path.resolve(process.cwd(), ".votechain-storage", "candidate-cvs");
const CV_INDEX_PATH = path.resolve(CV_STORAGE_ROOT, "cv-index.json");
const USER_STORAGE_ROOT = path.resolve(process.cwd(), ".votechain-storage", "user-accounts");
const USER_PROFILES_DIR = path.resolve(USER_STORAGE_ROOT, "accounts");
const USER_AVATARS_DIR = path.resolve(USER_STORAGE_ROOT, "avatars");

const TOKEN_SECRET = process.env.SESSION_SECRET
  ? crypto.createHash("sha256").update(process.env.SESSION_SECRET).digest()
  : crypto.randomBytes(32);

const STUDENT_REGISTRY_MINI_ABI = [
  "function isRegistered(address _student) view returns (bool)",
] as const;

const VOTING_MINI_ABI = [
  "function admin() view returns (address)",
] as const;

interface NonceRecord {
  action: "upload" | "admin-session" | "user-session";
  address: string;
  electionId?: number;
  expiresAt: number;
}

export interface StoredCvMetadata {
  electionId: number;
  applicant: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  uploadedAt: number;
}

type StoredLanguage = "en" | "fr" | "ar";
type StoredAvatarMode = "initials" | "preset" | "upload";
type StoredAvatarPreset = "cobalt" | "indigo" | "emerald" | "amber" | "violet" | "teal";
type StoredAvatarMime = "image/png" | "image/jpeg" | "image/webp";

interface StoredUserAccountFile {
  wallet: string;
  profile: {
    wallet: string;
    avatarMode: StoredAvatarMode;
    avatarPreset: StoredAvatarPreset;
    hasUploadedAvatar: boolean;
    avatarMime: StoredAvatarMime | null;
    avatarUpdatedAt: number | null;
    displayBio: string;
    academicUnit: string;
    createdAt: number;
    updatedAt: number;
  };
  settings: {
    language: StoredLanguage;
    notifications: {
      registration: boolean;
      candidate: boolean;
      election: boolean;
      deadline: boolean;
      transaction: boolean;
      system: boolean;
    };
    onboardingCompleted: boolean;
  };
  notifications: {
    readIds: string[];
    dismissedIds: string[];
    updatedAt: number;
  };
}

const VALID_PRESETS = new Set<StoredAvatarPreset>([
  "cobalt",
  "indigo",
  "emerald",
  "amber",
  "violet",
  "teal",
]);
const VALID_AVATAR_MODES = new Set<StoredAvatarMode>(["initials", "preset", "upload"]);
const VALID_LANGUAGES = new Set<StoredLanguage>(["en", "fr", "ar"]);
const VALID_NOTIFICATION_CATEGORIES = [
  "registration",
  "candidate",
  "election",
  "deadline",
  "transaction",
  "system",
] as const;

const pendingNonces = new Map<string, NonceRecord>();

function ensureStorageDir(): void {
  fs.mkdirSync(CV_STORAGE_ROOT, { recursive: true });
}

function pruneExpiredNonces(): void {
  const now = Date.now();
  for (const [key, entry] of pendingNonces.entries()) {
    if (entry.expiresAt <= now) {
      pendingNonces.delete(key);
    }
  }
}

function readCvIndex(): Record<string, StoredCvMetadata> {
  ensureStorageDir();
  if (!fs.existsSync(CV_INDEX_PATH)) return {};
  try {
    const raw = fs.readFileSync(CV_INDEX_PATH, "utf8");
    const parsed = JSON.parse(raw) as Record<string, StoredCvMetadata>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeCvIndex(index: Record<string, StoredCvMetadata>): void {
  ensureStorageDir();
  const tmpPath = `${CV_INDEX_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(index, null, 2), "utf8");
  fs.renameSync(tmpPath, CV_INDEX_PATH);
}

function makeCvKey(electionId: number, normalizedAddress: string): string {
  return `${electionId}:${normalizedAddress.toLowerCase()}`;
}

function resolveSafeCvFilePath(electionId: number, normalizedAddress: string): string {
  if (!Number.isInteger(electionId) || electionId <= 0) {
    throw new Error("Invalid election ID");
  }
  const safeAddr = getAddress(normalizedAddress).toLowerCase();
  const fileName = `${electionId}_${safeAddr}.pdf`;
  const resolved = path.resolve(CV_STORAGE_ROOT, fileName);
  if (!resolved.startsWith(CV_STORAGE_ROOT + path.sep)) {
    throw new Error("Invalid storage path");
  }
  return resolved;
}

function sanitizePdfFilename(rawName: string): string {
  const base = path.basename(String(rawName || "candidate-cv.pdf"));
  const cleaned = base
    .replace(/[\r\n"\\/:*?<>|\x00-\x1f]/g, "_")
    .trim()
    .slice(0, 120);
  if (!cleaned) return "candidate-cv.pdf";
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

function ensureUserStorageDirs(): void {
  fs.mkdirSync(USER_PROFILES_DIR, { recursive: true });
  fs.mkdirSync(USER_AVATARS_DIR, { recursive: true });
}

function resolveSafeAccountJsonPath(address: string): string {
  const safeAddr = getAddress(address).toLowerCase();
  const resolved = path.resolve(USER_PROFILES_DIR, `${safeAddr}.json`);
  if (!resolved.startsWith(USER_PROFILES_DIR + path.sep)) {
    throw new Error("Invalid user account storage path");
  }
  return resolved;
}

function resolveSafeAvatarPath(address: string): string {
  const safeAddr = getAddress(address).toLowerCase();
  const resolved = path.resolve(USER_AVATARS_DIR, `${safeAddr}.bin`);
  if (!resolved.startsWith(USER_AVATARS_DIR + path.sep)) {
    throw new Error("Invalid avatar storage path");
  }
  return resolved;
}

function createDefaultUserAccount(address: string): StoredUserAccountFile {
  const checksum = getAddress(address);
  const now = Math.floor(Date.now() / 1000);
  return {
    wallet: checksum,
    profile: {
      wallet: checksum,
      avatarMode: "initials",
      avatarPreset: "cobalt",
      hasUploadedAvatar: false,
      avatarMime: null,
      avatarUpdatedAt: null,
      displayBio: "",
      academicUnit: "",
      createdAt: now,
      updatedAt: now,
    },
    settings: {
      language: "en",
      notifications: {
        registration: true,
        candidate: true,
        election: true,
        deadline: true,
        transaction: true,
        system: true,
      },
      onboardingCompleted: false,
    },
    notifications: {
      readIds: [],
      dismissedIds: [],
      updatedAt: now,
    },
  };
}

function readUserAccount(address: string): StoredUserAccountFile {
  ensureUserStorageDirs();
  const checksum = getAddress(address);
  const filePath = resolveSafeAccountJsonPath(checksum);
  const fallback = createDefaultUserAccount(checksum);
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<StoredUserAccountFile>;
    return {
      wallet: checksum,
      profile: {
        ...fallback.profile,
        ...(raw.profile ?? {}),
        wallet: checksum,
      },
      settings: {
        ...fallback.settings,
        ...(raw.settings ?? {}),
        notifications: {
          ...fallback.settings.notifications,
          ...(raw.settings?.notifications ?? {}),
        },
      },
      notifications: {
        ...fallback.notifications,
        ...(raw.notifications ?? {}),
        readIds: Array.isArray(raw.notifications?.readIds) ? raw.notifications.readIds : [],
        dismissedIds: Array.isArray(raw.notifications?.dismissedIds)
          ? raw.notifications.dismissedIds
          : [],
      },
    };
  } catch {
    return fallback;
  }
}

function writeUserAccount(address: string, record: StoredUserAccountFile): void {
  ensureUserStorageDirs();
  const filePath = resolveSafeAccountJsonPath(address);
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

function toPublicProfile(record: StoredUserAccountFile) {
  return {
    wallet: record.profile.wallet,
    avatarMode: record.profile.avatarMode,
    avatarPreset: record.profile.avatarPreset,
    hasUploadedAvatar: record.profile.hasUploadedAvatar,
    avatarUpdatedAt: record.profile.avatarUpdatedAt,
    displayBio: record.profile.displayBio,
    academicUnit: record.profile.academicUnit,
    createdAt: record.profile.createdAt,
    updatedAt: record.profile.updatedAt,
  };
}

function toPublicAccountState(record: StoredUserAccountFile) {
  return {
    wallet: record.wallet,
    profile: toPublicProfile(record),
    settings: record.settings,
    notifications: record.notifications,
  };
}

function detectSafeImageMime(buffer: Buffer): StoredAvatarMime | null {
  if (buffer.length < 12) return null;
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG signature: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  // WebP signature: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function sanitizeIdList(input: unknown): string[] | null {
  if (!Array.isArray(input) || input.length > 500) return null;
  const set = new Set<string>();
  for (const item of input) {
    if (typeof item !== "string") return null;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 160) return null;
    set.add(trimmed);
  }
  return Array.from(set);
}

function buildAuthMessage(
  action: "upload" | "admin-session" | "user-session",
  address: string,
  nonce: string,
  electionId?: number
): string {
  if (action === "upload") {
    return [
      "VoteChain Candidate CV Upload Authorization",
      `Applicant: ${getAddress(address)}`,
      `Election ID: ${electionId}`,
      `Nonce: ${nonce}`,
    ].join("\n");
  }
  if (action === "user-session") {
    return [
      "VoteChain Account Session Authorization",
      `Wallet: ${getAddress(address)}`,
      `Nonce: ${nonce}`,
    ].join("\n");
  }
  return [
    "VoteChain Administrator CV Review Session",
    `Administrator: ${getAddress(address)}`,
    `Nonce: ${nonce}`,
  ].join("\n");
}

type TokenScope = "admin-cv" | "user-account";

function signScopedToken(
  address: string,
  scope: TokenScope
): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ address: getAddress(address), expiresAt, scope }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(payload)
    .digest("base64url");
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyScopedToken(
  token: string,
  expectedScope: TokenScope
): { address: string; expiresAt: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(payloadB64)
    .digest("base64url");

  const sigBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { address?: string; expiresAt?: number; scope?: string };
    if (
      parsed.scope !== expectedScope ||
      !parsed.address ||
      !isAddress(parsed.address) ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= Date.now()
    ) {
      return null;
    }
    return { address: getAddress(parsed.address), expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

function signAdminToken(adminAddress: string): { token: string; expiresAt: number } {
  return signScopedToken(adminAddress, "admin-cv");
}

function verifyAdminToken(token: string): { address: string; expiresAt: number } | null {
  return verifyScopedToken(token, "admin-cv");
}

function signUserToken(walletAddress: string): { token: string; expiresAt: number } {
  return signScopedToken(walletAddress, "user-account");
}

function verifyUserToken(token: string): { address: string; expiresAt: number } | null {
  return verifyScopedToken(token, "user-account");
}

function getRpcConfig() {
  const rpcUrl = (process.env.VITE_RPC_URL || "").trim();
  const registryAddress = (process.env.VITE_STUDENT_REGISTRY_ADDRESS || "").trim();
  const votingAddress = (process.env.VITE_VOTING_ADDRESS || "").trim();
  const configured =
    Boolean(rpcUrl) && isAddress(registryAddress) && isAddress(votingAddress);
  return { rpcUrl, registryAddress, votingAddress, configured };
}

async function verifyApprovedStudentOnChain(applicant: string): Promise<boolean> {
  const { rpcUrl, registryAddress, configured } = getRpcConfig();
  if (!configured) {
    throw new Error("Blockchain RPC environment variables are not configured on server.");
  }
  const provider = new JsonRpcProvider(rpcUrl, undefined, { batchMaxCount: 1 });
  const registry = new Contract(registryAddress, STUDENT_REGISTRY_MINI_ABI, provider);
  return Boolean(await registry.isRegistered(getAddress(applicant)));
}

async function fetchVotingAdminOnChain(): Promise<string> {
  const { rpcUrl, votingAddress, configured } = getRpcConfig();
  if (!configured) {
    throw new Error("Blockchain RPC environment variables are not configured on server.");
  }
  const provider = new JsonRpcProvider(rpcUrl, undefined, { batchMaxCount: 1 });
  const voting = new Contract(votingAddress, VOTING_MINI_ABI, provider);
  const adminAddr = (await voting.admin()) as string;
  return getAddress(adminAddr);
}

interface AdminRequest extends Request {
  adminAddress?: string;
}

interface UserRequest extends Request {
  userAddress?: string;
}

function requireUserSession(req: UserRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Wallet session authorization token required." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const session = verifyUserToken(token);
  if (!session) {
    res.status(401).json({ error: "Account session expired or invalid. Please sign in again." });
    return;
  }
  req.userAddress = session.address;
  next();
}

async function requireAdminSession(
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Administrator authorization token required." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const session = verifyAdminToken(token);
  if (!session) {
    res.status(401).json({ error: "Administrator session expired or invalid." });
    return;
  }

  try {
    const onChainAdmin = await fetchVotingAdminOnChain();
    if (onChainAdmin.toLowerCase() !== session.address.toLowerCase()) {
      res.status(403).json({ error: "Wallet is not the Voting contract administrator." });
      return;
    }
    req.adminAddress = onChainAdmin;
    next();
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? `Unable to verify administrator status against blockchain RPC: ${err.message}`
          : "Unable to verify administrator status against blockchain RPC.",
    });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  // Check whether off-chain CV storage + RPC verification is available
  app.get("/api/candidate-cv/capabilities", async (_req, res) => {
    const cfg = getRpcConfig();
    if (!cfg.configured) {
      res.json({
        supported: false,
        reason:
          "Server blockchain environment variables (VITE_RPC_URL, VITE_STUDENT_REGISTRY_ADDRESS, VITE_VOTING_ADDRESS) are not configured.",
      });
      return;
    }
    try {
      await fetchVotingAdminOnChain();
      res.json({
        supported: true,
        maxSizeBytes: MAX_CV_BYTES,
      });
    } catch {
      res.json({
        supported: false,
        reason:
          "Express backend cannot reach the configured blockchain RPC node (VITE_RPC_URL) to verify student/admin signatures.",
      });
    }
  });

  // Step 1: Issue single-use nonce challenge for CV upload or admin session
  app.post("/api/candidate-cv/challenge", (req, res) => {
    const { action, address, electionId } = req.body as {
      action?: string;
      address?: string;
      electionId?: unknown;
    };

    if (action !== "upload" && action !== "admin-session") {
      res.status(400).json({ error: "Invalid challenge action." });
      return;
    }
    if (!address || !isAddress(address)) {
      res.status(400).json({ error: "Valid Ethereum address is required." });
      return;
    }

    let parsedElectionId: number | undefined;
    if (action === "upload") {
      const id = Number(electionId);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: "Valid election ID is required." });
        return;
      }
      parsedElectionId = id;
    }

    pruneExpiredNonces();
    const nonce = crypto.randomBytes(16).toString("hex");
    const checksumAddress = getAddress(address);
    pendingNonces.set(nonce, {
      action,
      address: checksumAddress,
      electionId: parsedElectionId,
      expiresAt: Date.now() + NONCE_TTL_MS,
    });

    const message = buildAuthMessage(
      action,
      checksumAddress,
      nonce,
      parsedElectionId
    );
    res.json({ nonce, message });
  });

  // Step 2a: Student uploads optional PDF CV off-chain (never stored on blockchain or public static dir)
  app.post("/api/candidate-cv", async (req, res) => {
    const {
      electionId,
      applicant,
      fileName,
      mimeType,
      fileBase64,
      nonce,
      signature,
    } = req.body as {
      electionId?: unknown;
      applicant?: string;
      fileName?: string;
      mimeType?: string;
      fileBase64?: string;
      nonce?: string;
      signature?: string;
    };

    const parsedId = Number(electionId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      res.status(400).json({ error: "Invalid election ID." });
      return;
    }
    if (!applicant || !isAddress(applicant)) {
      res.status(400).json({ error: "Invalid applicant wallet address." });
      return;
    }
    if (!nonce || !signature || typeof nonce !== "string" || typeof signature !== "string") {
      res.status(400).json({ error: "Wallet signature and nonce are required." });
      return;
    }

    const nonceEntry = pendingNonces.get(nonce);
    pendingNonces.delete(nonce);

    const checksumApplicant = getAddress(applicant);
    if (
      !nonceEntry ||
      nonceEntry.expiresAt <= Date.now() ||
      nonceEntry.action !== "upload" ||
      nonceEntry.electionId !== parsedId ||
      nonceEntry.address.toLowerCase() !== checksumApplicant.toLowerCase()
    ) {
      res.status(401).json({ error: "Upload authorization challenge is invalid or expired." });
      return;
    }

    const expectedMessage = buildAuthMessage("upload", checksumApplicant, nonce, parsedId);
    try {
      const recovered = verifyMessage(expectedMessage, signature);
      if (recovered.toLowerCase() !== checksumApplicant.toLowerCase()) {
        res.status(401).json({ error: "Wallet signature does not match applicant address." });
        return;
      }
    } catch {
      res.status(401).json({ error: "Invalid wallet signature." });
      return;
    }

    // Verify on-chain that the applicant is an approved student
    try {
      const isApproved = await verifyApprovedStudentOnChain(checksumApplicant);
      if (!isApproved) {
        res.status(403).json({
          error: "Only administrator-approved students can upload a candidate CV.",
        });
        return;
      }
    } catch (err) {
      res.status(503).json({
        error:
          err instanceof Error
            ? `Cannot verify student eligibility on-chain: ${err.message}`
            : "Cannot verify student eligibility on-chain.",
      });
      return;
    }

    // Validate PDF type and byte content
    if (
      mimeType !== "application/pdf" ||
      typeof fileName !== "string" ||
      !fileName.toLowerCase().endsWith(".pdf")
    ) {
      res.status(400).json({ error: "Only PDF files (.pdf) are accepted for CV uploads." });
      return;
    }

    if (typeof fileBase64 !== "string" || fileBase64.length === 0) {
      res.status(400).json({ error: "Uploaded CV file payload is empty." });
      return;
    }

    const pdfBuffer = Buffer.from(fileBase64, "base64");
    if (pdfBuffer.length === 0 || pdfBuffer.length > MAX_CV_BYTES) {
      res.status(400).json({ error: "CV PDF must be non-empty and 5 MB or smaller." });
      return;
    }

    // Verify PDF magic header (%PDF-)
    if (pdfBuffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      res.status(400).json({ error: "Uploaded file is not a valid PDF document." });
      return;
    }

    const sanitizedName = sanitizePdfFilename(fileName);
    const sha256 = crypto.createHash("sha256").update(pdfBuffer).digest("hex");

    try {
      ensureStorageDir();
      const targetPath = resolveSafeCvFilePath(parsedId, checksumApplicant);
      fs.writeFileSync(targetPath, pdfBuffer);

      const index = readCvIndex();
      index[makeCvKey(parsedId, checksumApplicant)] = {
        electionId: parsedId,
        applicant: checksumApplicant,
        fileName: sanitizedName,
        sizeBytes: pdfBuffer.length,
        sha256,
        uploadedAt: Math.floor(Date.now() / 1000),
      };
      writeCvIndex(index);

      res.json({
        stored: true,
        fileName: sanitizedName,
        sizeBytes: pdfBuffer.length,
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error ? err.message : "Failed to save CV document off-chain.",
      });
    }
  });

  // Step 2b: Administrator authenticates via MetaMask signature to review CVs
  app.post("/api/admin/session", async (req, res) => {
    const { address, nonce, signature } = req.body as {
      address?: string;
      nonce?: string;
      signature?: string;
    };

    if (!address || !isAddress(address) || !nonce || !signature) {
      res.status(400).json({ error: "Address, nonce, and signature are required." });
      return;
    }

    const nonceEntry = pendingNonces.get(nonce);
    pendingNonces.delete(nonce);

    const checksumAddr = getAddress(address);
    if (
      !nonceEntry ||
      nonceEntry.expiresAt <= Date.now() ||
      nonceEntry.action !== "admin-session" ||
      nonceEntry.address.toLowerCase() !== checksumAddr.toLowerCase()
    ) {
      res.status(401).json({ error: "Administrator challenge is invalid or expired." });
      return;
    }

    const expectedMessage = buildAuthMessage("admin-session", checksumAddr, nonce);
    try {
      const recovered = verifyMessage(expectedMessage, signature);
      if (recovered.toLowerCase() !== checksumAddr.toLowerCase()) {
        res.status(401).json({ error: "Signature does not match administrator wallet." });
        return;
      }
    } catch {
      res.status(401).json({ error: "Invalid wallet signature." });
      return;
    }

    try {
      const onChainAdmin = await fetchVotingAdminOnChain();
      if (onChainAdmin.toLowerCase() !== checksumAddr.toLowerCase()) {
        res.status(403).json({
          error: "Connected wallet is not the on-chain Voting contract administrator.",
        });
        return;
      }
      const session = signAdminToken(onChainAdmin);
      res.json(session);
    } catch (err) {
      res.status(503).json({
        error:
          err instanceof Error
            ? `Cannot verify administrator address against RPC: ${err.message}`
            : "Cannot verify administrator address against RPC.",
      });
    }
  });

  // Admin-only CV metadata lookup
  app.get("/api/admin/candidate-cvs/status", requireAdminSession, (req, res) => {
    const rawIds = String(req.query.electionIds || "");
    const allowedIds = new Set(
      rawIds
        .split(",")
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isInteger(n) && n > 0)
    );

    const index = readCvIndex();
    const filtered: Record<string, StoredCvMetadata> = {};
    for (const [key, entry] of Object.entries(index)) {
      if (allowedIds.size === 0 || allowedIds.has(entry.electionId)) {
        filtered[key] = entry;
      }
    }
    res.json({ cvs: filtered });
  });

  // Admin-only restricted CV PDF retrieval (never publicly linked or served statically)
  app.get(
    "/api/admin/candidate-cvs/:electionId/:applicant",
    requireAdminSession,
    (req, res) => {
      const parsedId = Number(req.params.electionId);
      const applicant = String(req.params.applicant || "");
      if (!Number.isInteger(parsedId) || parsedId <= 0 || !isAddress(applicant)) {
        res.status(400).json({ error: "Invalid election ID or applicant address." });
        return;
      }

      const checksumApplicant = getAddress(applicant);
      const index = readCvIndex();
      const meta = index[makeCvKey(parsedId, checksumApplicant)];
      if (!meta) {
        res.status(404).json({ error: "No CV uploaded for this candidate application." });
        return;
      }

      try {
        const filePath = resolveSafeCvFilePath(parsedId, checksumApplicant);
        if (!fs.existsSync(filePath)) {
          res.status(404).json({ error: "CV document file not found on server." });
          return;
        }
        const safeDisplayName = sanitizePdfFilename(meta.fileName);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `inline; filename="${safeDisplayName}"`
        );
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "no-store");
        fs.createReadStream(filePath).pipe(res);
      } catch {
        res.status(400).json({ error: "Invalid document reference." });
      }
    }
  );

  // =========================================================================
  // User Account, Profile, Settings & Notification Read-State Persistence APIs
  // =========================================================================

  app.get("/api/user/capabilities", (_req, res) => {
    res.json({
      supported: true,
      maxAvatarBytes: MAX_AVATAR_BYTES,
    });
  });

  app.post("/api/user/challenge", (req, res) => {
    const { address } = req.body as { address?: string };
    if (!address || !isAddress(address)) {
      res.status(400).json({ error: "Valid Ethereum wallet address is required." });
      return;
    }
    pruneExpiredNonces();
    const nonce = crypto.randomBytes(16).toString("hex");
    const checksumAddress = getAddress(address);
    pendingNonces.set(nonce, {
      action: "user-session",
      address: checksumAddress,
      expiresAt: Date.now() + NONCE_TTL_MS,
    });
    const message = buildAuthMessage("user-session", checksumAddress, nonce);
    res.json({ nonce, message });
  });

  app.post("/api/user/session", (req, res) => {
    const { address, nonce, signature } = req.body as {
      address?: string;
      nonce?: string;
      signature?: string;
    };

    if (!address || !isAddress(address) || !nonce || !signature) {
      res.status(400).json({ error: "Address, nonce, and signature are required." });
      return;
    }

    const nonceEntry = pendingNonces.get(nonce);
    pendingNonces.delete(nonce);

    const checksumAddr = getAddress(address);
    if (
      !nonceEntry ||
      nonceEntry.expiresAt <= Date.now() ||
      nonceEntry.action !== "user-session" ||
      nonceEntry.address.toLowerCase() !== checksumAddr.toLowerCase()
    ) {
      res.status(401).json({ error: "Account authorization challenge is invalid or expired." });
      return;
    }

    const expectedMessage = buildAuthMessage("user-session", checksumAddr, nonce);
    try {
      const recovered = verifyMessage(expectedMessage, signature);
      if (recovered.toLowerCase() !== checksumAddr.toLowerCase()) {
        res.status(401).json({ error: "Wallet signature does not match wallet address." });
        return;
      }
    } catch {
      res.status(401).json({ error: "Invalid wallet signature." });
      return;
    }

    const existing = readUserAccount(checksumAddr);
    writeUserAccount(checksumAddr, existing);
    const session = signUserToken(checksumAddr);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      state: toPublicAccountState(existing),
    });
  });

  // Public display profile only (avatar metadata + bio/unit — never settings or private states)
  app.get("/api/profile/:address", (req, res) => {
    const rawAddr = String(req.params.address || "");
    if (!isAddress(rawAddr)) {
      res.status(400).json({ error: "Invalid wallet address." });
      return;
    }
    const record = readUserAccount(rawAddr);
    res.json({ profile: toPublicProfile(record) });
  });

  app.get("/api/profile/:address/avatar", (req, res) => {
    const rawAddr = String(req.params.address || "");
    if (!isAddress(rawAddr)) {
      res.status(400).json({ error: "Invalid wallet address." });
      return;
    }
    const record = readUserAccount(rawAddr);
    if (!record.profile.hasUploadedAvatar || !record.profile.avatarMime) {
      res.status(404).json({ error: "No uploaded avatar found for this wallet." });
      return;
    }
    try {
      const avatarPath = resolveSafeAvatarPath(rawAddr);
      if (!fs.existsSync(avatarPath)) {
        res.status(404).json({ error: "Avatar file not found." });
        return;
      }
      res.setHeader("Content-Type", record.profile.avatarMime);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "no-store");
      fs.createReadStream(avatarPath).pipe(res);
    } catch {
      res.status(400).json({ error: "Invalid avatar reference." });
    }
  });

  app.get("/api/user/state", requireUserSession, (req: UserRequest, res) => {
    const addr = req.userAddress!;
    const record = readUserAccount(addr);
    res.json({ state: toPublicAccountState(record) });
  });

  app.put("/api/user/profile", requireUserSession, (req: UserRequest, res) => {
    const addr = req.userAddress!;
    const { avatarMode, avatarPreset, displayBio, academicUnit } = req.body as {
      avatarMode?: unknown;
      avatarPreset?: unknown;
      displayBio?: unknown;
      academicUnit?: unknown;
    };

    const record = readUserAccount(addr);

    if (avatarMode !== undefined) {
      if (
        typeof avatarMode !== "string" ||
        !VALID_AVATAR_MODES.has(avatarMode as StoredAvatarMode)
      ) {
        res.status(400).json({ error: "Invalid avatar display mode." });
        return;
      }
      if (avatarMode === "upload" && !record.profile.hasUploadedAvatar) {
        res.status(400).json({ error: "Upload a profile image before selecting uploaded mode." });
        return;
      }
      record.profile.avatarMode = avatarMode as StoredAvatarMode;
    }

    if (avatarPreset !== undefined) {
      if (
        typeof avatarPreset !== "string" ||
        !VALID_PRESETS.has(avatarPreset as StoredAvatarPreset)
      ) {
        res.status(400).json({ error: "Invalid avatar preset selection." });
        return;
      }
      record.profile.avatarPreset = avatarPreset as StoredAvatarPreset;
    }

    if (displayBio !== undefined) {
      if (typeof displayBio !== "string") {
        res.status(400).json({ error: "Display bio must be a string." });
        return;
      }
      record.profile.displayBio = displayBio.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "").trim().slice(0, 280);
    }

    if (academicUnit !== undefined) {
      if (typeof academicUnit !== "string") {
        res.status(400).json({ error: "Department or academic unit must be a string." });
        return;
      }
      record.profile.academicUnit = academicUnit.replace(/[\x00-\x1f]/g, "").trim().slice(0, 100);
    }

    record.profile.updatedAt = Math.floor(Date.now() / 1000);
    writeUserAccount(addr, record);
    res.json({ profile: toPublicProfile(record) });
  });

  app.post("/api/user/avatar", requireUserSession, (req: UserRequest, res) => {
    const addr = req.userAddress!;
    const { mimeType, fileBase64 } = req.body as {
      mimeType?: unknown;
      fileBase64?: unknown;
    };

    if (typeof fileBase64 !== "string" || fileBase64.length === 0) {
      res.status(400).json({ error: "Avatar image payload is empty." });
      return;
    }

    const imgBuffer = Buffer.from(fileBase64, "base64");
    if (imgBuffer.length === 0 || imgBuffer.length > MAX_AVATAR_BYTES) {
      res.status(400).json({ error: "Avatar image must be non-empty and 2 MB or smaller." });
      return;
    }

    const detectedMime = detectSafeImageMime(imgBuffer);
    if (!detectedMime) {
      res.status(400).json({
        error: "Unsupported image format. Only PNG, JPEG, and WebP images are accepted.",
      });
      return;
    }

    if (typeof mimeType === "string" && mimeType !== detectedMime) {
      res.status(400).json({ error: "Image file signature does not match declared image type." });
      return;
    }

    try {
      ensureUserStorageDirs();
      const avatarPath = resolveSafeAvatarPath(addr);
      fs.writeFileSync(avatarPath, imgBuffer);

      const record = readUserAccount(addr);
      const now = Math.floor(Date.now() / 1000);
      record.profile.hasUploadedAvatar = true;
      record.profile.avatarMime = detectedMime;
      record.profile.avatarMode = "upload";
      record.profile.avatarUpdatedAt = now;
      record.profile.updatedAt = now;
      writeUserAccount(addr, record);

      res.json({ profile: toPublicProfile(record) });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to store avatar image.",
      });
    }
  });

  app.delete("/api/user/avatar", requireUserSession, (req: UserRequest, res) => {
    const addr = req.userAddress!;
    try {
      const avatarPath = resolveSafeAvatarPath(addr);
      if (fs.existsSync(avatarPath)) {
        fs.unlinkSync(avatarPath);
      }
      const record = readUserAccount(addr);
      const now = Math.floor(Date.now() / 1000);
      record.profile.hasUploadedAvatar = false;
      record.profile.avatarMime = null;
      record.profile.avatarUpdatedAt = now;
      if (record.profile.avatarMode === "upload") {
        record.profile.avatarMode = "initials";
      }
      record.profile.updatedAt = now;
      writeUserAccount(addr, record);
      res.json({ profile: toPublicProfile(record) });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to remove uploaded avatar.",
      });
    }
  });

  app.put("/api/user/settings", requireUserSession, (req: UserRequest, res) => {
    const addr = req.userAddress!;
    const { language, notifications, onboardingCompleted } = req.body as {
      language?: unknown;
      notifications?: Record<string, unknown>;
      onboardingCompleted?: unknown;
    };

    const record = readUserAccount(addr);

    if (language !== undefined) {
      if (typeof language !== "string" || !VALID_LANGUAGES.has(language as StoredLanguage)) {
        res.status(400).json({ error: "Unsupported language code." });
        return;
      }
      record.settings.language = language as StoredLanguage;
    }

    if (notifications !== undefined) {
      if (!notifications || typeof notifications !== "object") {
        res.status(400).json({ error: "Invalid notification preferences payload." });
        return;
      }
      for (const cat of VALID_NOTIFICATION_CATEGORIES) {
        if (notifications[cat] !== undefined) {
          if (typeof notifications[cat] !== "boolean") {
            res.status(400).json({ error: `Notification preference '${cat}' must be boolean.` });
            return;
          }
          record.settings.notifications[cat] = notifications[cat] as boolean;
        }
      }
    }

    if (onboardingCompleted !== undefined) {
      if (typeof onboardingCompleted !== "boolean") {
        res.status(400).json({ error: "onboardingCompleted must be boolean." });
        return;
      }
      record.settings.onboardingCompleted = onboardingCompleted;
    }

    writeUserAccount(addr, record);
    res.json({ settings: record.settings });
  });

  app.put("/api/user/notifications", requireUserSession, (req: UserRequest, res) => {
    const addr = req.userAddress!;
    const { readIds, dismissedIds } = req.body as {
      readIds?: unknown;
      dismissedIds?: unknown;
    };

    const record = readUserAccount(addr);

    if (readIds !== undefined) {
      const sanitized = sanitizeIdList(readIds);
      if (!sanitized) {
        res.status(400).json({ error: "Invalid readIds notification list." });
        return;
      }
      record.notifications.readIds = sanitized;
    }

    if (dismissedIds !== undefined) {
      const sanitized = sanitizeIdList(dismissedIds);
      if (!sanitized) {
        res.status(400).json({ error: "Invalid dismissedIds notification list." });
        return;
      }
      record.notifications.dismissedIds = sanitized;
    }

    record.notifications.updatedAt = Math.floor(Date.now() / 1000);
    writeUserAccount(addr, record);
    res.json({ notifications: record.notifications });
  });

  // Mount Vite middleware in dev, or serve static dist/ in production
  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`VoteChain server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
