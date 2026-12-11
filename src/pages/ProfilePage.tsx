import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  History,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Vote,
  Wallet,
} from "lucide-react";
import {
  CandidateApplicationStatus,
  RegistrationStatus,
  type AvatarMode,
  type AvatarPresetId,
  type OnChainActivityItem,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useUserAccount } from "../context/UserAccountContext";
import { useI18n } from "../context/I18nContext";
import { useToast } from "../context/ToastContext";
import { validateAvatarFile } from "../services/userAccount";
import { fetchRegistryEvents } from "../services/registry";
import { fetchVotingEvents } from "../services/voting";
import { BackButton } from "../components/common/BackButton";
import { AVATAR_PRESETS, UserAvatar } from "../components/common/UserAvatar";
import {
  CandidateApplicationStatusText,
  EmptyState,
  RegistrationStatusText,
} from "../components/common/FeedbackPrimitives";
import { RevealSection } from "../components/common/MotionPrimitives";
import { formatTimestamp, parseBlockchainError, shortenHash } from "../utils/format";

export function ProfilePage({ data }: { data: VoteChainOverviewState }) {
  const {
    isConfigured,
    walletAddress,
    readProvider,
    connectWallet,
    refreshCounter,
  } = useBlockchain();
  const {
    profile,
    hasActiveSession,
    isSigningIn,
    isSavingProfile,
    authenticateSession,
    saveProfile,
    uploadAvatar,
    deleteAvatar,
  } = useUserAccount();
  const { t, formatRole, formatLocaleDate } = useI18n();
  const { pushToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const [avatarMode, setAvatarMode] = useState<AvatarMode>(profile.avatarMode);
  const [avatarPreset, setAvatarPreset] = useState<AvatarPresetId>(profile.avatarPreset);
  const [academicUnit, setAcademicUnit] = useState(profile.academicUnit);
  const [displayBio, setDisplayBio] = useState(profile.displayBio);
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);

  const [personalEvents, setPersonalEvents] = useState<OnChainActivityItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  useEffect(() => {
    setAvatarMode(profile.avatarMode);
    setAvatarPreset(profile.avatarPreset);
    setAcademicUnit(profile.academicUnit);
    setDisplayBio(profile.displayBio);
  }, [profile]);

  const directoryKey = Object.keys(data.studentIdByWallet).length;

  useEffect(() => {
    let cancelled = false;
    const loadPersonalEvents = async () => {
      if (!isConfigured || !readProvider || !walletAddress) {
        setPersonalEvents([]);
        return;
      }
      setEventsLoading(true);
      setEventsError(null);
      try {
        const [regEvents, voteEvents] = await Promise.all([
          fetchRegistryEvents(readProvider, walletAddress, {
            skipVerification: true,
            studentIdByWallet: data.studentIdByWallet,
          }),
          fetchVotingEvents(readProvider, {
            voterFilter: walletAddress,
            applicantFilter: walletAddress,
            includeAdminEvents: false,
            skipVerification: true,
            studentIdByWallet: data.studentIdByWallet,
            adminAddresses: [data.registryAdmin, data.votingAdmin],
          }),
        ]);
        if (cancelled) return;
        const merged = [...regEvents, ...voteEvents].sort(
          (a, b) => b.blockNumber - a.blockNumber || b.timestamp - a.timestamp
        );
        setPersonalEvents(merged);
      } catch (err) {
        if (!cancelled) setEventsError(parseBlockchainError(err));
      } finally {
        if (!cancelled) setEventsLoading(false);
      }
    };
    void loadPersonalEvents();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConfigured, readProvider, walletAddress, refreshCounter, directoryKey]);

  const votedElections = useMemo(
    () => data.elections.filter((e) => data.walletVotes[e.id]?.hasVoted),
    [data.elections, data.walletVotes]
  );

  const candidateApps = useMemo(
    () =>
      Object.values(data.walletCandidateApps)
        .filter((a) => a.status !== CandidateApplicationStatus.None)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [data.walletCandidateApps]
  );

  const handleCopyWallet = async () => {
    if (!walletAddress) return;
    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 1800);
      pushToast({
        variant: "info",
        title: t.common.copied,
        description: walletAddress,
      });
    } catch {
      pushToast({
        variant: "warning",
        title: t.common.walletAddress,
        description: walletAddress,
      });
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateAvatarFile(file);
    if (validationErr) {
      setAvatarUploadError(validationErr);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setAvatarUploadError(null);
    const ok = await uploadAvatar(file);
    if (ok) {
      setAvatarMode("upload");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveUploadedAvatar = async () => {
    setAvatarUploadError(null);
    const ok = await deleteAvatar();
    if (ok) {
      setAvatarMode("initials");
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    await saveProfile({
      avatarMode,
      avatarPreset,
      academicUnit: academicUnit.trim(),
      displayBio: displayBio.trim(),
    });
  };

  const previewProfile = {
    ...profile,
    avatarMode,
    avatarPreset,
  };

  const regStatus = data.currentStudent?.status ?? RegistrationStatus.None;
  const displayName = data.isAdmin
    ? t.roles.Administrator
    : data.currentStudent?.name || t.roles[data.userRole];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label={t.common.backToHome} />
      </div>

      <RevealSection className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800/80">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
          <User className="h-4 w-4" />
          <span>{t.common.profile}</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
          {t.profile.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {t.profile.subtitle}
        </p>
      </RevealSection>

      {!walletAddress ? (
        <EmptyState
          title={t.profile.connectPromptTitle}
          description={t.profile.connectPromptDesc}
          action={
            <button
              type="button"
              onClick={() => void connectWallet()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Wallet className="h-4 w-4" />
              {t.common.connectWallet}
            </button>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Top Identity Hero Card */}
          <RevealSection className="rounded-2xl border border-slate-200 bg-white/95 p-6 sm:p-8 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-5">
                <UserAvatar
                  walletAddress={walletAddress}
                  displayName={displayName}
                  profile={previewProfile}
                  size="xl"
                />
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-100">
                      {displayName}
                    </h2>
                    {data.isAdmin ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                        <ShieldCheck className="h-4 w-4" />
                        {formatRole(data.userRole)}
                      </span>
                    ) : (
                      <RegistrationStatusText status={regStatus} />
                    )}
                  </div>

                  {profile.academicUnit && (
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                      {profile.academicUnit}
                    </p>
                  )}

                  {profile.displayBio && (
                    <p className="max-w-xl text-sm text-slate-600 dark:text-slate-300">
                      {profile.displayBio}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400 break-all">
                      {walletAddress}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyWallet()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#080D1A] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {copiedWallet ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedWallet ? t.common.copied : t.common.copyAddress}</span>
                    </button>
                  </div>
                </div>
              </div>

              {!data.isAdmin && (
                <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-4 md:border-t-0 md:border-s md:ps-6 md:pt-0 dark:border-slate-800/80">
                  <div>
                    <p className="font-mono text-xl font-semibold text-slate-950 dark:text-white tabular-nums">
                      {votedElections.length}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.profile.accountStatsVotes}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-semibold text-slate-950 dark:text-white tabular-nums">
                      {candidateApps.length}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.profile.accountStatsApplications}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-xl font-semibold text-slate-950 dark:text-white tabular-nums">
                      {personalEvents.length}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.profile.accountStatsEvents}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </RevealSection>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Verified On-Chain Student / Admin Identity */}
            <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 lg:col-span-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  {t.profile.verifiedIdentityTitle}
                </h3>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.profile.verifiedIdentityNote}
                </p>
              </div>

              {data.isAdmin ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs leading-relaxed text-blue-900 space-y-2 dark:border-blue-500/30 dark:bg-blue-950/20 dark:text-blue-200">
                  <p className="font-semibold">
                    {formatRole(data.userRole)}
                  </p>
                  <p>
                    This wallet manages StudentRegistry approvals and Voting governance. Administrators can view candidates and vote tallies across elections, and cannot apply as candidates or cast votes.
                  </p>
                  <div className="pt-1 flex flex-wrap gap-2">
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      {t.nav.menuAdmin}
                    </Link>
                    <Link
                      to="/elections"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-1.5 font-medium text-blue-800 hover:bg-blue-50 dark:border-blue-500/40 dark:bg-transparent dark:text-blue-200"
                    >
                      {t.common.elections}
                    </Link>
                  </div>
                </div>
              ) : (
                <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 px-4 text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-[#080D1A]">
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {t.common.verifiedStudent}
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 text-end">
                      {data.currentStudent?.name || "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {t.common.studentId}
                    </dt>
                    <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {data.currentStudent?.studentId || "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {t.common.status}
                    </dt>
                    <dd>
                      <RegistrationStatusText status={regStatus} />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {t.common.registeredAt}
                    </dt>
                    <dd className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {data.currentStudent?.requestedAt
                        ? formatLocaleDate(data.currentStudent.requestedAt)
                        : "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-slate-500 dark:text-slate-400">
                      {t.common.lastUpdated}
                    </dt>
                    <dd className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {data.currentStudent?.updatedAt
                        ? formatLocaleDate(data.currentStudent.updatedAt)
                        : "—"}
                    </dd>
                  </div>
                </dl>
              )}

              {!data.isAdmin && regStatus === RegistrationStatus.None && (
                <Link
                  to="/register"
                  className="inline-flex w-full items-center justify-center rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  {t.common.registerStudent}
                </Link>
              )}
            </section>

            {/* Editable Preferences & Avatar Customization */}
            <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 lg:col-span-7 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                    {t.profile.preferencesTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.profile.preferencesSubtitle}
                  </p>
                </div>
                {hasActiveSession ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.common.sessionSignedIn}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => void authenticateSession()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-500/40 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
                  >
                    {isSigningIn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isSigningIn ? t.common.signingIn : t.common.signInWithWallet}
                  </button>
                )}
              </div>

              {!hasActiveSession && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-slate-100">
                    {t.profile.signToEditTitle}:
                  </strong>{" "}
                  {t.profile.signToEditDesc}
                </div>
              )}

              <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-5">
                {/* Avatar Mode */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.profile.avatarSectionTitle}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ["initials", t.profile.avatarModeInitials],
                        ["preset", t.profile.avatarModePreset],
                        ["upload", t.profile.avatarModeUpload],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          if (mode === "upload" && !profile.hasUploadedAvatar) {
                            fileInputRef.current?.click();
                            return;
                          }
                          setAvatarMode(mode);
                        }}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                          avatarMode === mode
                            ? "border-blue-500 bg-blue-50 text-blue-900 dark:bg-[#101C36] dark:text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {avatarMode === "preset" && (
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 pt-1">
                      {AVATAR_PRESETS.map((preset) => {
                        const PresetIcon = preset.Icon;
                        const active = avatarPreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setAvatarPreset(preset.id)}
                            title={preset.label}
                            className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-[11px] transition-all ${
                              active
                                ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/40 dark:bg-[#101C36]"
                                : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-[#080D1A]"
                            }`}
                          >
                            <span
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${preset.gradientClass}`}
                            >
                              <PresetIcon className="h-4 w-4" />
                            </span>
                            <span className="truncate max-w-full text-slate-700 dark:text-slate-300">
                              {preset.id}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => void handleAvatarUpload(e)}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      disabled={isSavingProfile}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#080D1A] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      {t.profile.uploadImageBtn}
                    </button>

                    {profile.hasUploadedAvatar && (
                      <button
                        type="button"
                        disabled={isSavingProfile}
                        onClick={() => void handleRemoveUploadedAvatar()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t.profile.removeImageBtn}
                      </button>
                    )}

                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.profile.imageConstraintNote}
                    </span>
                  </div>

                  {avatarUploadError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {avatarUploadError}
                    </p>
                  )}
                </div>

                {/* Academic Unit & Display Bio */}
                <div className="grid gap-4">
                  <div>
                    <label
                      htmlFor="profile-academic-unit"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t.profile.academicUnitLabel}
                    </label>
                    <input
                      id="profile-academic-unit"
                      type="text"
                      maxLength={80}
                      value={academicUnit}
                      onChange={(e) => setAcademicUnit(e.target.value)}
                      placeholder={t.profile.academicUnitPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-display-bio"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t.profile.bioLabel}
                    </label>
                    <textarea
                      id="profile-display-bio"
                      rows={3}
                      maxLength={280}
                      value={displayBio}
                      onChange={(e) => setDisplayBio(e.target.value)}
                      placeholder={t.profile.bioPlaceholder}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingProfile || isSigningIn}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {(isSavingProfile || isSigningIn) ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {isSavingProfile ? t.common.saving : t.profile.saveProfileBtn}
                  </button>
                </div>
              </form>
            </section>
          </div>

          {/* Candidate Application History (Hidden for Admin since admins cannot apply as candidates) */}
          {!data.isAdmin && (
            <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                    {t.profile.candidateHistoryTitle} ({candidateApps.length})
                  </h3>
                </div>
                <Link
                  to="/apply"
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  {t.nav.menuApply}
                </Link>
              </div>

              {candidateApps.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.profile.candidateHistoryEmpty}
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {candidateApps.map((app) => {
                    const election = data.elections.find(
                      (e) => e.id === app.electionId
                    );
                    return (
                      <div
                        key={app.electionId}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 dark:border-slate-800 dark:bg-[#080D1A]"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            #{app.electionId} · {election?.title || ""}
                          </span>
                          <CandidateApplicationStatusText status={app.status} />
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {app.name}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {app.description}
                        </p>
                        <div className="flex items-center justify-between pt-2 text-[11px] text-slate-500">
                          <span className="font-mono tabular-nums">
                            {formatTimestamp(app.updatedAt)}
                          </span>
                          <Link
                            to={`/elections/${app.electionId}`}
                            className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                          >
                            {t.common.openDetails}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Personal Voting & Activity History */}
          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  {t.profile.votingActivityTitle}
                </h3>
              </div>
              <Link
                to="/activity"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                {t.common.viewAll}
              </Link>
            </div>

            {!data.isAdmin && votedElections.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {votedElections.map((election) => {
                  const candId = data.walletVotes[election.id]?.candidateId;
                  const cand = election.candidates.find((c) => c.id === candId);
                  return (
                    <div
                      key={election.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-500/30 dark:bg-emerald-950/15"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          #{election.id} · {election.title}
                        </p>
                        <p className="text-emerald-800 dark:text-emerald-300">
                          <Vote className="inline h-3.5 w-3.5 me-1" />
                          {cand?.name || `Candidate #${candId}`}
                        </p>
                      </div>
                      <Link
                        to={`/elections/${election.id}`}
                        className="font-medium text-blue-700 hover:underline dark:text-blue-400 shrink-0"
                      >
                        {t.common.openDetails}
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}

            {eventsLoading ? (
              <p className="text-xs text-slate-500">{t.common.loading}</p>
            ) : eventsError ? (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {eventsError}
              </p>
            ) : personalEvents.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.profile.votingActivityEmpty}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {personalEvents.slice(0, 10).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-0.5">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {ev.eventName}
                      </span>
                      <p className="text-slate-700 dark:text-slate-300">
                        {ev.summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      <span>{formatTimestamp(ev.timestamp)}</span>
                      <span>{shortenHash(ev.txHash, 4)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
