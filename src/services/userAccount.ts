import type { Signer } from "ethers";
import type {
  AvatarMode,
  AvatarPresetId,
  NotificationReadState,
  UserAccountState,
  UserProfileRecord,
  UserSettingsRecord,
} from "../types/votechain";

export const MAX_AVATAR_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return "Please select a PNG, JPEG, or WebP image file.";
  }
  if (file.size === 0) {
    return "Selected image file is empty.";
  }
  if (file.size > MAX_AVATAR_FILE_SIZE_BYTES) {
    return "Profile picture must be 2 MB or smaller.";
  }
  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read selected image file."));
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) {
        reject(new Error("Unable to encode selected image."));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.readAsDataURL(file);
  });
}

export function getPublicAvatarUrl(
  walletAddress: string,
  cacheBust?: number | null
): string {
  const qs = cacheBust ? `?v=${cacheBust}` : "";
  return `/api/profile/${encodeURIComponent(walletAddress)}/avatar${qs}`;
}

export async function fetchPublicUserProfile(
  walletAddress: string
): Promise<UserProfileRecord | null> {
  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(walletAddress)}`
    );
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;
    const data = (await res.json()) as { profile?: UserProfileRecord };
    return data.profile ?? null;
  } catch {
    return null;
  }
}

export async function authenticateUserSession(
  signer: Signer,
  walletAddress: string
): Promise<{
  token: string;
  expiresAt: number;
  state: UserAccountState;
}> {
  const challengeRes = await fetch("/api/user/challenge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address: walletAddress }),
  });

  if (!challengeRes.ok) {
    const body = (await challengeRes.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(
      body.error || "Unable to initiate wallet-signed account session."
    );
  }

  const { nonce, message } = (await challengeRes.json()) as {
    nonce: string;
    message: string;
  };
  const signature = await signer.signMessage(message);

  const sessionRes = await fetch("/api/user/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      address: walletAddress,
      nonce,
      signature,
    }),
  });

  const payload = (await sessionRes.json().catch(() => ({}))) as {
    token?: string;
    expiresAt?: number;
    state?: UserAccountState;
    error?: string;
  };
  if (!sessionRes.ok || !payload.token || !payload.state) {
    throw new Error(
      payload.error || "Wallet account session verification failed."
    );
  }

  return {
    token: payload.token,
    expiresAt: payload.expiresAt ?? Date.now() + 3600_000,
    state: payload.state,
  };
}

export async function fetchAuthenticatedUserState(
  token: string
): Promise<UserAccountState> {
  const res = await fetch("/api/user/state", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = (await res.json().catch(() => ({}))) as {
    state?: UserAccountState;
    error?: string;
  };
  if (!res.ok || !payload.state) {
    throw new Error(payload.error || "Unable to load account state.");
  }
  return payload.state;
}

export async function updateUserProfile(
  token: string,
  updates: {
    avatarMode?: AvatarMode;
    avatarPreset?: AvatarPresetId;
    displayBio?: string;
    academicUnit?: string;
  }
): Promise<UserProfileRecord> {
  const res = await fetch("/api/user/profile", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    profile?: UserProfileRecord;
    error?: string;
  };
  if (!res.ok || !payload.profile) {
    throw new Error(payload.error || "Failed to update user profile.");
  }
  return payload.profile;
}

export async function uploadUserAvatar(
  token: string,
  file: File
): Promise<UserProfileRecord> {
  const validationErr = validateAvatarFile(file);
  if (validationErr) throw new Error(validationErr);

  const fileBase64 = await fileToBase64(file);
  const res = await fetch("/api/user/avatar", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      mimeType: file.type,
      fileBase64,
    }),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    profile?: UserProfileRecord;
    error?: string;
  };
  if (!res.ok || !payload.profile) {
    throw new Error(payload.error || "Failed to upload avatar image.");
  }
  return payload.profile;
}

export async function removeUserAvatar(
  token: string
): Promise<UserProfileRecord> {
  const res = await fetch("/api/user/avatar", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = (await res.json().catch(() => ({}))) as {
    profile?: UserProfileRecord;
    error?: string;
  };
  if (!res.ok || !payload.profile) {
    throw new Error(payload.error || "Failed to remove avatar image.");
  }
  return payload.profile;
}

export async function updateUserSettings(
  token: string,
  updates: Partial<UserSettingsRecord>
): Promise<UserSettingsRecord> {
  const res = await fetch("/api/user/settings", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    settings?: UserSettingsRecord;
    error?: string;
  };
  if (!res.ok || !payload.settings) {
    throw new Error(payload.error || "Failed to save settings.");
  }
  return payload.settings;
}

export async function updateUserNotificationState(
  token: string,
  updates: { readIds?: string[]; dismissedIds?: string[] }
): Promise<NotificationReadState> {
  const res = await fetch("/api/user/notifications", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    notifications?: NotificationReadState;
    error?: string;
  };
  if (!res.ok || !payload.notifications) {
    throw new Error(payload.error || "Failed to update notification state.");
  }
  return payload.notifications;
}
