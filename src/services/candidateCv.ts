import type { Signer } from "ethers";

export const MAX_CV_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface CvStorageCapabilities {
  supported: boolean;
  maxSizeBytes?: number;
  reason?: string;
}

export interface StoredCvMetadata {
  electionId: number;
  applicant: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  uploadedAt: number;
}

export async function checkCvStorageCapabilities(): Promise<CvStorageCapabilities> {
  try {
    const res = await fetch("/api/candidate-cv/capabilities");
    if (!res.ok) {
      return {
        supported: false,
        reason:
          "Secure off-chain CV backend route is not active. Start the full-stack server (npm run dev / tsx server.ts) to enable restricted CV uploads.",
      };
    }
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return {
        supported: false,
        reason:
          "Secure off-chain CV backend route is unavailable in standalone Vite mode. Run npm run dev (tsx server.ts) for CV uploads.",
      };
    }
    return (await res.json()) as CvStorageCapabilities;
  } catch {
    return {
      supported: false,
      reason:
        "Unable to reach the VoteChain backend server for CV storage.",
    };
  }
}

export function validateCvFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  if (file.type !== "application/pdf" && !lowerName.endsWith(".pdf")) {
    return "Please select a valid PDF file (.pdf).";
  }
  if (file.size === 0) {
    return "The selected PDF file is empty.";
  }
  if (file.size > MAX_CV_FILE_SIZE_BYTES) {
    return "CV PDF must be 5 MB or smaller.";
  }
  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read selected PDF file."));
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) {
        reject(new Error("Unable to encode PDF file."));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadCandidateCv(
  signer: Signer,
  electionId: number,
  applicantAddress: string,
  file: File
): Promise<{ fileName: string; sizeBytes: number }> {
  const challengeRes = await fetch("/api/candidate-cv/challenge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "upload",
      address: applicantAddress,
      electionId,
    }),
  });

  if (!challengeRes.ok) {
    const body = (await challengeRes.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(body.error || "Unable to initiate secure CV upload.");
  }

  const { nonce, message } = (await challengeRes.json()) as {
    nonce: string;
    message: string;
  };
  const signature = await signer.signMessage(message);
  const fileBase64 = await fileToBase64(file);

  const uploadRes = await fetch("/api/candidate-cv", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      electionId,
      applicant: applicantAddress,
      fileName: file.name,
      mimeType: "application/pdf",
      fileBase64,
      nonce,
      signature,
    }),
  });

  const payload = (await uploadRes.json().catch(() => ({}))) as {
    fileName?: string;
    sizeBytes?: number;
    error?: string;
  };
  if (!uploadRes.ok || !payload.fileName) {
    throw new Error(payload.error || "Failed to store candidate CV off-chain.");
  }

  return {
    fileName: payload.fileName,
    sizeBytes: payload.sizeBytes ?? file.size,
  };
}

export async function authenticateAdminCvSession(
  signer: Signer,
  adminAddress: string
): Promise<{ token: string; expiresAt: number }> {
  const challengeRes = await fetch("/api/candidate-cv/challenge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "admin-session",
      address: adminAddress,
    }),
  });
  if (!challengeRes.ok) {
    const body = (await challengeRes.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(body.error || "Failed to request admin verification challenge.");
  }
  const { nonce, message } = (await challengeRes.json()) as {
    nonce: string;
    message: string;
  };
  const signature = await signer.signMessage(message);

  const sessionRes = await fetch("/api/admin/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      address: adminAddress,
      nonce,
      signature,
    }),
  });
  const payload = (await sessionRes.json().catch(() => ({}))) as {
    token?: string;
    expiresAt?: number;
    error?: string;
  };
  if (!sessionRes.ok || !payload.token) {
    throw new Error(payload.error || "Administrator CV session verification failed.");
  }
  return {
    token: payload.token,
    expiresAt: payload.expiresAt ?? Date.now() + 3600_000,
  };
}

export async function fetchAdminCvStatusMap(
  adminToken: string,
  electionIds: number[]
): Promise<Record<string, StoredCvMetadata>> {
  const qs = electionIds.length > 0 ? `?electionIds=${electionIds.join(",")}` : "";
  const res = await fetch(`/api/admin/candidate-cvs/status${qs}`, {
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || "Unable to fetch candidate CV metadata.");
  }
  const payload = (await res.json()) as { cvs: Record<string, StoredCvMetadata> };
  return payload.cvs || {};
}

export async function fetchAdminCvBlobUrl(
  adminToken: string,
  electionId: number,
  applicantAddress: string
): Promise<string> {
  const res = await fetch(
    `/api/admin/candidate-cvs/${electionId}/${encodeURIComponent(applicantAddress)}`,
    {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    }
  );
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || "Unable to load candidate CV PDF.");
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
