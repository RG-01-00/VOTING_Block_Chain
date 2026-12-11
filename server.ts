import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import express, { type NextFunction, type Request, type Response } from "express";
import { Contract, JsonRpcProvider, getAddress, isAddress, verifyMessage } from "ethers";

dotenv.config();

const PORT = 3000;
const HOST = "0.0.0.0";
const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB
const NONCE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

const CV_STORAGE_ROOT = path.resolve(process.cwd(), ".votechain-storage", "candidate-cvs");
const CV_INDEX_PATH = path.resolve(CV_STORAGE_ROOT, "cv-index.json");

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
  action: "upload" | "admin-session";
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

function buildAuthMessage(
  action: "upload" | "admin-session",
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
  return [
    "VoteChain Administrator CV Review Session",
    `Administrator: ${getAddress(address)}`,
    `Nonce: ${nonce}`,
  ].join("\n");
}

function signAdminToken(adminAddress: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ address: getAddress(adminAddress), expiresAt }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(payload)
    .digest("base64url");
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminToken(token: string): { address: string; expiresAt: number } | null {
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
    ) as { address?: string; expiresAt?: number };
    if (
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
