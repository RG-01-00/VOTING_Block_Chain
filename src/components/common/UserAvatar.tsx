import { useEffect, useState } from "react";
import { Award, Compass, GraduationCap, ShieldCheck, Sparkles, Vote } from "lucide-react";
import type { AvatarPresetId, UserProfileRecord } from "../../types/votechain";
import { getPublicAvatarUrl } from "../../services/userAccount";

export interface AvatarPresetMeta {
  id: AvatarPresetId;
  label: string;
  gradientClass: string;
  Icon: typeof GraduationCap;
}

export const AVATAR_PRESETS: AvatarPresetMeta[] = [
  {
    id: "cobalt",
    label: "Academic Cobalt",
    gradientClass: "from-blue-600 to-indigo-700 text-white",
    Icon: GraduationCap,
  },
  {
    id: "indigo",
    label: "Governance Indigo",
    gradientClass: "from-indigo-600 to-violet-700 text-white",
    Icon: ShieldCheck,
  },
  {
    id: "emerald",
    label: "Verified Emerald",
    gradientClass: "from-emerald-600 to-teal-700 text-white",
    Icon: Vote,
  },
  {
    id: "amber",
    label: "Honors Amber",
    gradientClass: "from-amber-500 to-orange-600 text-white",
    Icon: Award,
  },
  {
    id: "violet",
    label: "Senate Violet",
    gradientClass: "from-violet-600 to-fuchsia-700 text-white",
    Icon: Sparkles,
  },
  {
    id: "teal",
    label: "Campus Teal",
    gradientClass: "from-cyan-600 to-blue-700 text-white",
    Icon: Compass,
  },
];

const SIZE_CLASSES = {
  xs: "h-7 w-7 text-[11px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
} as const;

const ICON_SIZE_CLASSES = {
  xs: "h-3.5 w-3.5",
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-7 w-7",
  xl: "h-10 w-10",
} as const;

function computeInitials(
  displayName?: string | null,
  walletAddress?: string | null
): string {
  const cleaned = (displayName || "").trim();
  if (cleaned) {
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  if (walletAddress && walletAddress.length >= 6) {
    return walletAddress.slice(2, 4).toUpperCase();
  }
  return "VC";
}

interface UserAvatarProps {
  walletAddress?: string | null;
  displayName?: string | null;
  profile?: UserProfileRecord | null;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}

export function UserAvatar({
  walletAddress,
  displayName,
  profile,
  size = "sm",
  className = "",
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const uploadedUrl =
    profile?.avatarMode === "upload" &&
    profile.hasUploadedAvatar &&
    walletAddress
      ? getPublicAvatarUrl(walletAddress, profile.avatarUpdatedAt)
      : null;

  useEffect(() => {
    setImgFailed(false);
  }, [uploadedUrl]);

  const sizeClass = SIZE_CLASSES[size];

  if (uploadedUrl && !imgFailed) {
    return (
      <img
        src={uploadedUrl}
        alt={displayName ? `${displayName} avatar` : "User avatar"}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-blue-200 object-cover dark:border-slate-700 ${className}`}
      />
    );
  }

  if (profile?.avatarMode === "preset") {
    const preset =
      AVATAR_PRESETS.find((p) => p.id === profile.avatarPreset) ??
      AVATAR_PRESETS[0];
    const Icon = preset.Icon;
    return (
      <span
        aria-hidden="true"
        className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${preset.gradientClass} font-semibold shadow-xs ${className}`}
      >
        <Icon className={ICON_SIZE_CLASSES[size]} />
      </span>
    );
  }

  const initials = computeInitials(displayName, walletAddress);
  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-blue-300/70 bg-gradient-to-br from-blue-600 to-indigo-700 font-semibold text-white dark:border-blue-500/40 ${className}`}
    >
      {initials}
    </span>
  );
}
