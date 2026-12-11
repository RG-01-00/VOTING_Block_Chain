import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Activity,
  Award,
  Copy,
  Download,
  FileText,
  Lock,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  Vote,
  Wallet,
  X,
} from "lucide-react";
import {
  CandidateApplicationStatus,
  EffectiveElectionState,
  ElectionStatus,
  RegistrationStatus,
} from "../types/votechain";
import {
  useAdminAuditEvents,
  useAdminCandidateApplications,
  useAdminRoster,
  type VoteChainOverviewState,
} from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useToast } from "../context/ToastContext";
import { useTransaction } from "../hooks/useTransaction";
import {
  approveStudentTx,
  rejectStudentTx,
  restoreStudentTx,
  revokeStudentTx,
} from "../services/registry";
import {
  addCandidateTx,
  approveCandidateApplicationTx,
  createElectionTx,
  endElectionTx,
  rejectCandidateApplicationTx,
  startElectionTx,
} from "../services/voting";
import {
  authenticateAdminCvSession,
  checkCvStorageCapabilities,
  fetchAdminCvBlobUrl,
  fetchAdminCvStatusMap,
  type CvStorageCapabilities,
  type StoredCvMetadata,
} from "../services/candidateCv";
import { BackButton } from "../components/common/BackButton";
import { ConfirmActionModal } from "../components/common/ConfirmActionModal";
import {
  CandidateApplicationStatusText,
  CardSkeletonGrid,
  ElectionServiceStatus,
  ElectionStateText,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
  TransactionStatusPanel,
} from "../components/common/FeedbackPrimitives";
import { RevealSection } from "../components/common/MotionPrimitives";
import { formatTimestamp, shortenHash } from "../utils/format";

type AdminTab = "students" | "applications" | "elections" | "audit";
type RosterFilter = "all" | RegistrationStatus;
type ApplicationFilter = "all" | CandidateApplicationStatus;
type LaunchMode = "save" | "upcoming" | "publish";
interface InitialCandidateDraft {
  name: string;
  description: string;
}

function toLocalInputDefault(offsetMinutes: number): string {
  const date = new Date(Date.now() + offsetMinutes * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminPage({ data }: { data: VoteChainOverviewState }) {
  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    chainId,
    walletAddress,
    signer,
    isWrongNetwork,
    connectWallet,
    switchWallet,
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();
  const { pushToast } = useToast();

  const canManageRegistry = Boolean(
    walletAddress &&
      data.registryAdmin &&
      walletAddress.toLowerCase() === data.registryAdmin.toLowerCase()
  );
  const canManageVoting = Boolean(
    walletAddress &&
      data.votingAdmin &&
      walletAddress.toLowerCase() === data.votingAdmin.toLowerCase()
  );

  const electionIds = useMemo(
    () => data.elections.map((e) => e.id),
    [data.elections]
  );

  const roster = useAdminRoster(canManageRegistry);
  const candidateApps = useAdminCandidateApplications(
    canManageVoting,
    electionIds
  );
  const auditFeed = useAdminAuditEvents(data.isAdmin, data.studentIdByWallet, [
    data.registryAdmin,
    data.votingAdmin,
  ]);
  const txRunner = useTransaction();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const resolvedTabParam: AdminTab =
    initialTabParam === "applications" ||
    initialTabParam === "elections" ||
    initialTabParam === "audit" ||
    initialTabParam === "students"
      ? initialTabParam
      : "students";

  const [tab, setTab] = useState<AdminTab>(resolvedTabParam);
  const [rosterSearch, setRosterSearch] = useState("");
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>("all");
  const [appFilter, setAppFilter] = useState<ApplicationFilter>("all");
  const [publishNeedsCandidateId, setPublishNeedsCandidateId] = useState<
    number | null
  >(null);
  const candidateNameInputRefs = useRef<Record<number, HTMLInputElement | null>>(
    {}
  );
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    actionName: string;
    electionLabel?: string;
    candidateLabel?: string;
    severity: "primary" | "warning" | "danger";
    run: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const param = searchParams.get("tab");
    if (
      param === "students" ||
      param === "applications" ||
      param === "elections" ||
      param === "audit"
    ) {
      setTab(param);
    }
  }, [searchParams]);

  const handleSelectTab = (nextTab: AdminTab) => {
    setTab(nextTab);
    setSearchParams({ tab: nextTab });
  };

  // Restricted off-chain CV review state (in-memory only — never stored in localStorage/sessionStorage)
  const [cvCapabilities, setCvCapabilities] =
    useState<CvStorageCapabilities | null>(null);
  const [adminCvToken, setAdminCvToken] = useState<string | null>(null);
  const [cvMap, setCvMap] = useState<Record<string, StoredCvMetadata>>({});
  const [cvLoading, setCvLoading] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const [cvPreview, setCvPreview] = useState<{
    fileName: string;
    applicant: string;
    electionId: number;
    blobUrl: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void checkCvStorageCapabilities().then((caps) => {
      if (active) setCvCapabilities(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  // Clear privileged CV session token immediately on wallet switch/disconnect
  useEffect(() => {
    setAdminCvToken(null);
    setCvMap({});
    setCvError(null);
    setCvPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev.blobUrl);
      return null;
    });
  }, [walletAddress]);

  useEffect(() => {
    if (!cvPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        URL.revokeObjectURL(cvPreview.blobUrl);
        setCvPreview(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cvPreview]);

  useEffect(() => {
    if (!adminCvToken || !canManageVoting) return;
    let active = true;
    setCvLoading(true);
    setCvError(null);
    void fetchAdminCvStatusMap(adminCvToken, electionIds)
      .then((map) => {
        if (active) setCvMap(map);
      })
      .catch((err) => {
        if (active) {
          setCvError(
            err instanceof Error ? err.message : "Failed to load CV metadata."
          );
        }
      })
      .finally(() => {
        if (active) setCvLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminCvToken, canManageVoting, electionIds]);

  const handleUnlockCvReview = async () => {
    if (!signer || !walletAddress || !canManageVoting) return;
    setCvLoading(true);
    setCvError(null);
    try {
      const session = await authenticateAdminCvSession(signer, walletAddress);
      setAdminCvToken(session.token);
      const map = await fetchAdminCvStatusMap(session.token, electionIds);
      setCvMap(map);
      pushToast({
        variant: "success",
        title: "Admin CV review unlocked",
        description: "Verified on-chain administrator signature for private PDF CVs.",
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to unlock CV review.";
      setCvError(msg);
      pushToast({
        variant: "error",
        title: "CV verification failed",
        description: msg,
      });
    } finally {
      setCvLoading(false);
    }
  };

  const handleOpenCvPreview = async (
    electionId: number,
    applicant: string,
    fileName: string
  ) => {
    if (!adminCvToken) return;
    setCvLoading(true);
    setCvError(null);
    try {
      const blobUrl = await fetchAdminCvBlobUrl(
        adminCvToken,
        electionId,
        applicant
      );
      setCvPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev.blobUrl);
        return {
          electionId,
          applicant,
          fileName,
          blobUrl,
        };
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load candidate CV PDF.";
      setCvError(msg);
      pushToast({
        variant: "error",
        title: "Unable to open CV",
        description: msg,
      });
    } finally {
      setCvLoading(false);
    }
  };

  const handleCloseCvPreview = () => {
    setCvPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev.blobUrl);
      return null;
    });
  };

  // Create Election form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startInput, setStartInput] = useState(() => toLocalInputDefault(0));
  const [endInput, setEndInput] = useState(() => toLocalInputDefault(1440));
  const [initialCandidates, setInitialCandidates] = useState<
    InitialCandidateDraft[]
  >([{ name: "", description: "" }]);
  const [electionFormError, setElectionFormError] = useState<string | null>(
    null
  );

  // Add Candidate per-election state
  const [candNameMap, setCandNameMap] = useState<Record<number, string>>({});
  const [candDescMap, setCandDescMap] = useState<Record<number, string>>({});

  const filteredStudents = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return roster.students.filter((s) => {
      if (rosterFilter !== "all" && s.status !== rosterFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q)
      );
    });
  }, [roster.students, rosterSearch, rosterFilter]);

  const filteredApplications = useMemo(() => {
    return candidateApps.applications.filter(
      (app) => appFilter === "all" || app.status === appFilter
    );
  }, [candidateApps.applications, appFilter]);

  const pendingAppsCount = useMemo(
    () =>
      candidateApps.applications.filter(
        (app) => app.status === CandidateApplicationStatus.Pending
      ).length,
    [candidateApps.applications]
  );

  const handleAddInitialCandidateRow = () => {
    setInitialCandidates((prev) => [...prev, { name: "", description: "" }]);
  };

  const handleUpdateInitialCandidate = (
    index: number,
    field: keyof InitialCandidateDraft,
    value: string
  ) => {
    setInitialCandidates((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveInitialCandidateRow = (index: number) => {
    setInitialCandidates((prev) =>
      prev.length <= 1 ? [{ name: "", description: "" }] : prev.filter((_, i) => i !== index)
    );
  };

  const handleCreateElectionWithMode = async (mode: LaunchMode) => {
    if (!signer) return;

    if (!title.trim() || !description.trim()) {
      setElectionFormError("Election title and description are required.");
      return;
    }

    const startTs = Math.floor(new Date(startInput).getTime() / 1000);
    const endTs = Math.floor(new Date(endInput).getTime() / 1000);
    const nowSec = Math.floor(Date.now() / 1000);

    if (Number.isNaN(startTs) || Number.isNaN(endTs)) {
      setElectionFormError("Provide valid start and end date-time values.");
      return;
    }

    const partiallyFilled = initialCandidates.some(
      (c) =>
        (c.name.trim() && !c.description.trim()) ||
        (!c.name.trim() && c.description.trim())
    );
    if (partiallyFilled) {
      setElectionFormError(
        "Complete both Candidate Name and Platform Summary for every filled candidate row."
      );
      return;
    }

    const filledCandidates = initialCandidates.filter(
      (c) => c.name.trim() && c.description.trim()
    );

    if (mode !== "save" && filledCandidates.length === 0) {
      setElectionFormError(
        "Add at least 1 initial candidate above to publish immediately or schedule upcoming."
      );
      return;
    }

    let effectiveStartTs = startTs;
    if (mode === "upcoming" && startTs <= nowSec) {
      setElectionFormError(
        "Start time must be in the future to schedule an upcoming election."
      );
      return;
    }
    if (mode === "publish") {
      effectiveStartTs = Math.min(startTs, nowSec);
      if (endTs <= nowSec) {
        setElectionFormError(
          "End time must be in the future to publish immediately."
        );
        return;
      }
    }

    if (endTs <= effectiveStartTs) {
      setElectionFormError("End timestamp must be after start timestamp.");
      return;
    }

    setElectionFormError(null);
    const created = await txRunner.execute("Create Election", (onPending) =>
      createElectionTx(
        signer,
        title,
        description,
        effectiveStartTs,
        endTs,
        onPending
      )
    );
    if (!created) return;

    const newElectionId = created.createdElectionId;
    if (newElectionId) {
      for (const cand of filledCandidates) {
        const added = await txRunner.execute("Add Candidate", (onPending) =>
          addCandidateTx(
            signer,
            newElectionId,
            cand.name,
            cand.description,
            onPending
          )
        );
        if (!added) {
          data.reload();
          return;
        }
      }

      if (mode === "upcoming" || mode === "publish") {
        await txRunner.execute(
          mode === "publish" ? "Publish Election" : "Schedule Upcoming Election",
          (onPending) => startElectionTx(signer, newElectionId, onPending)
        );
      }
    }

    setTitle("");
    setDescription("");
    setInitialCandidates([{ name: "", description: "" }]);
    data.reload();
  };

  const handleAddCandidate = async (
    e: FormEvent,
    electionId: number,
    alsoPublish = false
  ) => {
    e.preventDefault();
    if (!signer) return;
    const name = (candNameMap[electionId] || "").trim();
    const desc = (candDescMap[electionId] || "").trim();
    if (!name || !desc) return;

    const res = await txRunner.execute("Add Candidate", (onPending) =>
      addCandidateTx(signer, electionId, name, desc, onPending)
    );
    if (res) {
      setCandNameMap((prev) => ({ ...prev, [electionId]: "" }));
      setCandDescMap((prev) => ({ ...prev, [electionId]: "" }));
      setPublishNeedsCandidateId((prev) => (prev === electionId ? null : prev));

      if (alsoPublish) {
        await txRunner.execute("Publish Election", (onPending) =>
          startElectionTx(signer, electionId, onPending)
        );
      }
      data.reload();
    }
  };

  const handlePublishElectionClick = async (
    electionId: number,
    candidateCount: number
  ) => {
    if (!signer) {
      pushToast({
        variant: "warning",
        title: "Connect administrator wallet",
        description: "Connect MetaMask to publish this election on-chain.",
      });
      return;
    }
    if (candidateCount === 0) {
      setPublishNeedsCandidateId(electionId);
      pushToast({
        variant: "info",
        title: "Add at least 1 candidate to publish",
        description:
          "Enter a candidate below or approve an application to publish this election.",
      });
      setTimeout(() => {
        candidateNameInputRefs.current[electionId]?.focus();
      }, 50);
      return;
    }

    setPublishNeedsCandidateId((prev) => (prev === electionId ? null : prev));
    const started = await txRunner.execute("Publish Election", (onPending) =>
      startElectionTx(signer, electionId, onPending)
    );
    if (started) {
      data.reload();
    }
  };

  const openForCandidatesCount = useMemo(
    () =>
      data.elections.filter((e) => e.status === ElectionStatus.Created).length,
    [data.elections]
  );

  const sortedAdminElections = useMemo(() => {
    return [...data.elections].sort((a, b) => {
      const aOpen = a.status === ElectionStatus.Created ? 0 : 1;
      const bOpen = b.status === ElectionStatus.Created ? 0 : 1;
      if (aOpen !== bOpen) return aOpen - bOpen;
      return b.id - a.id;
    });
  }, [data.elections]);

  const copyTxHash = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
      pushToast({
        variant: "info",
        title: "Transaction hash copied",
        description: hash,
      });
    } catch {
      pushToast({
        variant: "warning",
        title: "Copy unavailable",
        description: hash,
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label="Back" />
      </div>

      <RevealSection className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Administrator Console</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
            Election & Registry Administration
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Manage student approvals, candidate applications, election launches, and audit logs.
          </p>
        </div>
      </RevealSection>

      {!isConfigured ||
      connectionStatus === "invalid_setup" ||
      connectionStatus === "offline" ? (
        <ElectionServiceStatus
          status={connectionStatus}
          expectedNetworkLabel={expectedNetworkLabel}
          expectedChainId={config.expectedChainId}
          connectedChainId={chainId}
          configErrors={configErrors}
          deploymentError={deploymentError || data.error}
          onRetry={() => {
            triggerRefresh();
            data.reload();
          }}
          onSwitchNetwork={() => void switchToExpectedNetwork()}
        />
      ) : data.error ? (
        <ErrorBanner message={data.error} onRetry={data.reload} />
      ) : !walletAddress ? (
        <EmptyState
          title="Connect Administrator Wallet"
          description="Administrative operations are strictly gated on-chain to the contract deployer wallet."
          action={
            <button
              type="button"
              onClick={() => void connectWallet()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Wallet className="h-4 w-4" />
              Connect Wallet
            </button>
          }
        />
      ) : isWrongNetwork ? (
        <ElectionServiceStatus
          status="wrong_network"
          expectedNetworkLabel={expectedNetworkLabel}
          expectedChainId={config.expectedChainId}
          connectedChainId={chainId}
          onSwitchNetwork={() => void switchToExpectedNetwork()}
        />
      ) : data.loading ? (
        <CardSkeletonGrid count={2} />
      ) : !data.isAdmin ? (
        <ErrorBanner
          title="Administrator Authorization Required"
          message={`Signed-in identity (${data.resolveIdentity(walletAddress)}) is not the on-chain administrator account. Administrative controls are disabled.`}
          action={
            <button
              type="button"
              onClick={() => void switchWallet()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
            >
              Switch Wallet
            </button>
          }
        />
      ) : (
        <div className="space-y-8">
          <TransactionStatusPanel
            phase={txRunner.phase}
            pendingHash={txRunner.pendingHash}
            receipt={txRunner.receipt}
            errorMessage={txRunner.errorMessage}
            onDismiss={txRunner.reset}
          />

          {/* Workspace Switcher */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => handleSelectTab("students")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === "students"
                  ? "bg-[#2563EB] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Student Roster ({roster.students.length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab("applications")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === "applications"
                  ? "bg-[#2563EB] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Candidate Applications ({pendingAppsCount} pending)
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab("elections")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === "elections"
                  ? "bg-[#2563EB] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <Vote className="h-3.5 w-3.5" />
              Elections & Publish ({data.elections.length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab("audit")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === "audit"
                  ? "bg-[#2563EB] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Audit Log ({auditFeed.events.length})
            </button>
          </div>

          {canManageVoting && openForCandidatesCount > 0 && tab !== "elections" && (
            <div className="flex flex-col gap-3 rounded-xl border border-emerald-300/80 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-500/30 dark:bg-emerald-950/15">
              <div className="space-y-0.5 text-xs">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {openForCandidatesCount} election{openForCandidatesCount === 1 ? "" : "s"} open for candidates
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Voting is allowed once candidate entries are fulfilled and the administrator publishes this election.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectTab("elections")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
              >
                <Rocket className="h-3.5 w-3.5" />
                Publish Elections
              </button>
            </div>
          )}

          {tab === "students" ? (
            <div className="space-y-6">
              {!canManageRegistry ? (
                <ErrorBanner
                  title="StudentRegistry Admin Access Required"
                  message="Connected wallet is not the StudentRegistry administrator. Student approval, rejection, revocation, and restoration actions are hidden."
                  action={
                    <button
                      type="button"
                      onClick={() => void switchWallet()}
                      className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
                    >
                      Switch Wallet
                    </button>
                  }
                />
              ) : (
                <>
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative w-full lg:max-w-sm">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <input
                        type="search"
                        value={rosterSearch}
                        onChange={(e) => setRosterSearch(e.target.value)}
                        placeholder="Filter by name or Student ID..."
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-4 pl-10 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090E1B]">
                      {(
                        [
                          ["all", "All"],
                          [RegistrationStatus.Pending, "Pending"],
                          [RegistrationStatus.Approved, "Approved"],
                          [RegistrationStatus.Rejected, "Rejected"],
                          [RegistrationStatus.Revoked, "Revoked"],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={String(key)}
                          type="button"
                          onClick={() => setRosterFilter(key)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                            rosterFilter === key
                              ? "bg-[#2563EB] text-white"
                              : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {roster.error ? (
                    <ErrorBanner message={roster.error} />
                  ) : roster.loading ? (
                    <CardSkeletonGrid count={2} />
                  ) : filteredStudents.length === 0 ? (
                    <EmptyState
                      title="No student records match"
                      description="Submitted student registration requests will appear here."
                    />
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-transparent dark:text-slate-400">
                            <tr>
                              <th className="px-5 py-3.5 font-medium">
                                Student
                              </th>
                              <th className="px-5 py-3.5 font-medium">
                                Student ID
                              </th>
                              <th className="px-5 py-3.5 font-medium">
                                Status
                              </th>
                              <th className="px-5 py-3.5 font-medium">
                                Updated
                              </th>
                              <th className="px-5 py-3.5 text-right font-medium">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                            {filteredStudents.map((s) => (
                              <tr
                                key={s.wallet}
                                className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                              >
                                <td className="px-5 py-3.5 font-medium text-slate-950 dark:text-slate-100">
                                  {s.name}
                                </td>
                                <td className="px-5 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                                  {s.studentId}
                                </td>
                                <td className="px-5 py-3.5">
                                  <RegistrationStatusText status={s.status} />
                                </td>
                                <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                  {formatTimestamp(s.updatedAt)}
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  {canManageRegistry && (
                                    <div className="inline-flex items-center gap-2">
                                      {s.status ===
                                        RegistrationStatus.Pending && (
                                        <>
                                          <button
                                            type="button"
                                            disabled={!signer || txRunner.isBusy}
                                            onClick={() =>
                                              signer &&
                                              void txRunner.execute(
                                                "Approve Student",
                                                (onPending) =>
                                                  approveStudentTx(
                                                    signer,
                                                    s.wallet,
                                                    onPending,
                                                    s.studentId
                                                  )
                                              )
                                            }
                                            className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
                                          >
                                            Approve
                                          </button>
                                          <button
                                            type="button"
                                            disabled={!signer || txRunner.isBusy}
                                            onClick={() =>
                                              signer &&
                                              setPendingConfirm({
                                                title: "Reject Student Registration",
                                                description: `Reject the registration request for ${s.name} (${s.studentId})?`,
                                                actionName: "Reject Student",
                                                candidateLabel: `${s.name} (${s.studentId})`,
                                                severity: "danger",
                                                run: async () => {
                                                  await txRunner.execute(
                                                    "Reject Student",
                                                    (onPending) =>
                                                      rejectStudentTx(
                                                        signer,
                                                        s.wallet,
                                                        onPending,
                                                        s.studentId
                                                      )
                                                  );
                                                  setPendingConfirm(null);
                                                },
                                              })
                                            }
                                            className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-950/60"
                                          >
                                            Reject
                                          </button>
                                        </>
                                      )}
                                      {s.status ===
                                        RegistrationStatus.Approved && (
                                        <button
                                          type="button"
                                          disabled={!signer || txRunner.isBusy}
                                          onClick={() =>
                                            signer &&
                                            setPendingConfirm({
                                              title: "Revoke Student Authorization",
                                              description: `Revoke voting and candidacy authorization for ${s.name} (${s.studentId})?`,
                                              actionName: "Revoke Student",
                                              candidateLabel: `${s.name} (${s.studentId})`,
                                              severity: "danger",
                                              run: async () => {
                                                await txRunner.execute(
                                                  "Revoke Student",
                                                  (onPending) =>
                                                    revokeStudentTx(
                                                      signer,
                                                      s.wallet,
                                                      onPending,
                                                      s.studentId
                                                    )
                                                );
                                                setPendingConfirm(null);
                                              },
                                            })
                                          }
                                          className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-950/60"
                                        >
                                          Revoke
                                        </button>
                                      )}
                                      {s.status ===
                                        RegistrationStatus.Revoked && (
                                        <button
                                          type="button"
                                          disabled={!signer || txRunner.isBusy}
                                          onClick={() =>
                                            signer &&
                                            void txRunner.execute(
                                              "Restore Student",
                                              (onPending) =>
                                                restoreStudentTx(
                                                  signer,
                                                  s.wallet,
                                                  onPending,
                                                  s.studentId
                                                )
                                            )
                                          }
                                          className="rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-40"
                                        >
                                          Restore
                                        </button>
                                      )}
                                      {s.status ===
                                        RegistrationStatus.Rejected && (
                                        <span className="text-xs text-slate-500">
                                          Awaiting resubmission
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : tab === "applications" ? (
            <div className="space-y-6">
              {!canManageVoting ? (
                <ErrorBanner
                  title="Voting Admin Access Required"
                  message="Connected wallet is not the Voting contract administrator. Candidate application review actions are disabled."
                />
              ) : (
                <>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Review student applications while an election is open for candidates.
                    </p>
                    <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090E1B]">
                      {(
                        [
                          ["all", "All"],
                          [CandidateApplicationStatus.Pending, "Pending"],
                          [CandidateApplicationStatus.Approved, "Approved"],
                          [CandidateApplicationStatus.Rejected, "Rejected"],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={String(key)}
                          type="button"
                          onClick={() => setAppFilter(key)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                            appFilter === key
                              ? "bg-[#2563EB] text-white"
                              : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Restricted Off-Chain Candidate CV Review Bar */}
                  <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                    <div className="flex items-start gap-2.5 text-xs">
                      {adminCvToken ? (
                        <Unlock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                      )}
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          Private Candidate CV Review
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          {cvCapabilities && !cvCapabilities.supported
                            ? cvCapabilities.reason
                            : adminCvToken
                            ? "CV review unlocked. Click View CV (PDF) on any application with an attached resume."
                            : "Sign once to unlock submitted candidate PDFs."}
                        </p>
                      </div>
                    </div>

                    {cvCapabilities?.supported !== false && !adminCvToken && (
                      <button
                        type="button"
                        disabled={!signer || cvLoading}
                        onClick={() => void handleUnlockCvReview()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40 whitespace-nowrap shrink-0"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {cvLoading ? "Verifying..." : "Unlock CV Review (Sign Once)"}
                      </button>
                    )}
                  </div>

                  {cvError && <ErrorBanner message={cvError} />}

                  {candidateApps.error ? (
                    <ErrorBanner message={candidateApps.error} />
                  ) : candidateApps.loading ? (
                    <CardSkeletonGrid count={2} />
                  ) : filteredApplications.length === 0 ? (
                    <EmptyState
                      title="No candidate applications found"
                      description="Submitted student candidate applications will appear here."
                    />
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-transparent dark:text-slate-400">
                            <tr>
                              <th className="px-5 py-3.5 font-medium">
                                Election
                              </th>
                              <th className="px-5 py-3.5 font-medium">
                                Ballot Name & Platform
                              </th>
                              <th className="px-5 py-3.5 font-medium">
                                Applicant
                              </th>
                              <th className="px-5 py-3.5 font-medium">
                                CV (Private)
                              </th>
                              <th className="px-5 py-3.5 font-medium">
                                Status
                              </th>
                              <th className="px-5 py-3.5 text-right font-medium">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                            {filteredApplications.map((app) => {
                              const election = data.elections.find(
                                (e) => e.id === app.electionId
                              );
                              const canReview =
                                election?.status === ElectionStatus.Created &&
                                app.status === CandidateApplicationStatus.Pending;
                              const cvKey = `${app.electionId}:${app.applicant.toLowerCase()}`;
                              const cvMeta = cvMap[cvKey];
                              const applicantLabel = data.resolveIdentity(app.applicant);
                              const applicantStudent =
                                data.studentByWallet[app.applicant.toLowerCase()];

                              return (
                                <tr
                                  key={`${app.electionId}-${app.applicant}`}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                                >
                                  <td className="px-5 py-3.5 text-xs">
                                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                      #{app.electionId}
                                    </span>{" "}
                                    <span className="font-medium text-slate-900 dark:text-slate-100">
                                      {election?.title ?? ""}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3.5 max-w-md">
                                    <p className="font-medium text-slate-950 dark:text-slate-100">
                                      {app.name}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                      {app.description}
                                    </p>
                                  </td>
                                  <td className="px-5 py-3.5 text-xs">
                                    <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                                      {applicantLabel}
                                    </p>
                                    {applicantStudent?.name && (
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {applicantStudent.name}
                                      </p>
                                    )}
                                  </td>
                                  <td className="px-5 py-3.5 text-xs">
                                    {!adminCvToken ? (
                                      <span className="text-slate-400 dark:text-slate-500">
                                        Unlock CV review
                                      </span>
                                    ) : cvMeta ? (
                                      <button
                                        type="button"
                                        disabled={cvLoading}
                                        onClick={() =>
                                          void handleOpenCvPreview(
                                            app.electionId,
                                            app.applicant,
                                            cvMeta.fileName
                                          )
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-40 dark:border-blue-500/30 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/60"
                                      >
                                        <FileText className="h-3.5 w-3.5" />
                                        View CV (PDF)
                                      </button>
                                    ) : (
                                      <span className="text-slate-400 dark:text-slate-500">
                                        Not provided
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <CandidateApplicationStatusText
                                      status={app.status}
                                    />
                                  </td>
                                  <td className="px-5 py-3.5 text-right">
                                    {canReview ? (
                                      <div className="inline-flex items-center gap-2">
                                        <button
                                          type="button"
                                          disabled={!signer || txRunner.isBusy}
                                          onClick={() =>
                                            signer &&
                                            void txRunner.execute(
                                              "Approve Candidate",
                                              (onPending) =>
                                                approveCandidateApplicationTx(
                                                  signer,
                                                  app.electionId,
                                                  app.applicant,
                                                  onPending,
                                                  applicantLabel
                                                )
                                            )
                                          }
                                          className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          type="button"
                                          disabled={!signer || txRunner.isBusy}
                                          onClick={() =>
                                            signer &&
                                            setPendingConfirm({
                                              title: "Reject Candidate Application",
                                              description: `Reject candidate application "${app.name}" from ${applicantLabel}?`,
                                              actionName: "Reject Candidate",
                                              electionLabel: `#${app.electionId} · ${election?.title ?? ""}`,
                                              candidateLabel: `${app.name} (${applicantLabel})`,
                                              severity: "danger",
                                              run: async () => {
                                                await txRunner.execute(
                                                  "Reject Candidate",
                                                  (onPending) =>
                                                    rejectCandidateApplicationTx(
                                                      signer,
                                                      app.electionId,
                                                      app.applicant,
                                                      onPending,
                                                      applicantLabel
                                                    )
                                                );
                                                setPendingConfirm(null);
                                              },
                                            })
                                          }
                                          className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-950/60"
                                        >
                                          Reject
                                        </button>
                                      </div>
                                    ) : app.status ===
                                        CandidateApplicationStatus.Pending &&
                                      election?.status !==
                                        ElectionStatus.Created ? (
                                      <span className="text-xs text-slate-500">
                                        Election already started
                                      </span>
                                    ) : (
                                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                                        {formatTimestamp(app.updatedAt)}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : tab === "elections" ? (
            <div className="space-y-8">
              {!canManageVoting && (
                <ErrorBanner
                  title="Voting Admin Access Required"
                  message="Connected wallet is not the Voting contract administrator. Election creation and lifecycle controls are disabled."
                />
              )}

              {/* Election Lifecycle & Candidate Management */}
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  Manage Existing Elections ({data.elections.length})
                </h2>

                {data.elections.length === 0 ? (
                  <EmptyState
                    title="No elections created yet"
                    description="Create an election below to open candidate entries, schedule upcoming voting, or publish immediately."
                  />
                ) : (
                  <div className="space-y-4">
                    {sortedAdminElections.map((election) => (
                      <div
                        key={election.id}
                        id={`admin-election-${election.id}`}
                        className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none"
                      >
                        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800/80">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono tabular-nums">
                                #{election.id}
                              </span>
                              <span aria-hidden="true">·</span>
                              <ElectionStateText
                                state={election.state.effectiveStatus}
                              />
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {election.candidateCount} candidates ·{" "}
                                {election.totalVotes} votes
                              </span>
                            </div>
                            <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                              {election.title}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Window: {formatTimestamp(election.startTime)} →{" "}
                              {formatTimestamp(election.endTime)}
                            </p>
                          </div>

                          {canManageVoting && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {election.status === ElectionStatus.Created && (
                                <button
                                  type="button"
                                  disabled={txRunner.isBusy}
                                  onClick={() =>
                                    void handlePublishElectionClick(
                                      election.id,
                                      election.candidateCount
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                                >
                                  <Rocket className="h-3.5 w-3.5" />
                                  Publish Election
                                </button>
                              )}

                              {election.status === ElectionStatus.Active && (
                                <button
                                  type="button"
                                  disabled={!signer || txRunner.isBusy}
                                  onClick={() =>
                                    signer &&
                                    setPendingConfirm({
                                      title: election.state.activePastEndTime
                                        ? "Finalize Expired Election"
                                        : "Close Active Voting Early",
                                      description: election.state.activePastEndTime
                                        ? `Finalize Election #${election.id} (${election.title}) and lock final tallies on-chain?`
                                        : `End voting now for Election #${election.id} (${election.title})? Once closed, no additional ballots can be cast.`,
                                      actionName: election.state.activePastEndTime
                                        ? "Close Expired Voting"
                                        : "Close Voting",
                                      electionLabel: `#${election.id} · ${election.title}`,
                                      severity: "warning",
                                      run: async () => {
                                        await txRunner.execute(
                                          "Close Voting",
                                          (onPending) =>
                                            endElectionTx(
                                              signer,
                                              election.id,
                                              onPending
                                            )
                                        );
                                        setPendingConfirm(null);
                                      },
                                    })
                                  }
                                  className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-950/60"
                                >
                                  {election.state.activePastEndTime
                                    ? "Close Expired Voting"
                                    : "Close Voting"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {election.status === ElectionStatus.Created ? (
                          <div
                            className={`rounded-xl border px-4 py-3 text-xs ${
                              publishNeedsCandidateId === election.id
                                ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/20 dark:text-amber-200"
                                : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-400"
                            }`}
                          >
                            {election.candidateCount === 0
                              ? "Voting is allowed once candidate entries are fulfilled and the administrator publishes this election. Add a candidate below or approve a pending student application."
                              : "Open for Candidates: Candidates ready. Click Publish Election above to activate voting."}
                          </div>
                        ) : election.state.effectiveStatus ===
                          EffectiveElectionState.Scheduled ? (
                          <p className="text-xs text-blue-700 dark:text-blue-400">
                            Upcoming: Voting opens automatically at{" "}
                            <span className="font-mono">
                              {formatTimestamp(election.startTime)}
                            </span>
                            .
                          </p>
                        ) : election.state.effectiveStatus ===
                          EffectiveElectionState.Open ? (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400">
                            Active: Accepting votes from approved students.
                          </p>
                        ) : null}

                        {/* Official Candidates & Direct Add Candidate Form */}
                        <div className="space-y-4">
                          {election.candidates.length > 0 && (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {election.candidates.map((cand) => (
                                <div
                                  key={cand.id}
                                  className="border-t border-slate-200 pt-3 text-xs space-y-1 dark:border-slate-800/80"
                                >
                                  <div className="flex items-center justify-between font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                                    <span>Candidate #{cand.id}</span>
                                    <span>{cand.voteCount} votes</span>
                                  </div>
                                  <p className="font-semibold text-slate-950 dark:text-slate-100">
                                    {cand.name}
                                  </p>
                                  <p className="text-slate-600 dark:text-slate-400">
                                    {cand.description}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          {canManageVoting &&
                            election.status === ElectionStatus.Created && (
                              <form
                                onSubmit={(e) =>
                                  void handleAddCandidate(e, election.id, false)
                                }
                                className="grid gap-3 border-t border-slate-200 pt-4 lg:grid-cols-6 dark:border-slate-800/70"
                              >
                                <input
                                  ref={(el) => {
                                    candidateNameInputRefs.current[election.id] =
                                      el;
                                  }}
                                  type="text"
                                  value={candNameMap[election.id] || ""}
                                  onChange={(e) =>
                                    setCandNameMap((prev) => ({
                                      ...prev,
                                      [election.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Candidate name (direct admin add)"
                                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none lg:col-span-2 dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                                />
                                <input
                                  type="text"
                                  value={candDescMap[election.id] || ""}
                                  onChange={(e) =>
                                    setCandDescMap((prev) => ({
                                      ...prev,
                                      [election.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Platform summary"
                                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none lg:col-span-2 dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                                />
                                <div className="flex flex-wrap items-center gap-2 lg:col-span-2">
                                  <button
                                    type="submit"
                                    disabled={
                                      !canManageVoting ||
                                      txRunner.isBusy ||
                                      !(candNameMap[election.id] || "").trim() ||
                                      !(candDescMap[election.id] || "").trim()
                                    }
                                    className="flex-1 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40 whitespace-nowrap"
                                  >
                                    Add Candidate
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      !canManageVoting ||
                                      txRunner.isBusy ||
                                      !(candNameMap[election.id] || "").trim() ||
                                      !(candDescMap[election.id] || "").trim()
                                    }
                                    onClick={(e) =>
                                      void handleAddCandidate(
                                        e,
                                        election.id,
                                        true
                                      )
                                    }
                                    className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 whitespace-nowrap"
                                  >
                                    Add & Publish
                                  </button>
                                </div>
                              </form>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Create Election Form with Initial Candidates & 3 Launch Modes */}
              {canManageVoting && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleCreateElectionWithMode("save");
                  }}
                  className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-slate-100">
                      <Plus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <h2>Create New Election</h2>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Save as Open for Candidates, schedule upcoming voting, or add initial candidates and publish immediately.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="election-title"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Election Title
                      </label>
                      <input
                        id="election-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Student Senate Presidential Election 2026"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="election-desc"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Description
                      </label>
                      <textarea
                        id="election-desc"
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe the scope and mandate of this election..."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="election-start"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Start Time
                      </label>
                      <input
                        id="election-start"
                        type="datetime-local"
                        value={startInput}
                        onChange={(e) => setStartInput(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:focus:bg-[#060A15]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="election-end"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        End Time
                      </label>
                      <input
                        id="election-end"
                        type="datetime-local"
                        value={endInput}
                        onChange={(e) => setEndInput(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:focus:bg-[#060A15]"
                      />
                    </div>
                  </div>

                  {/* Inline Initial Candidates */}
                  <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Initial Candidates (Optional for Save · Required to Schedule or Publish)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddInitialCandidateRow}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Candidate
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {initialCandidates.map((cand, index) => (
                        <div
                          key={index}
                          className="grid gap-2.5 sm:grid-cols-12 items-center"
                        >
                          <input
                            type="text"
                            value={cand.name}
                            onChange={(e) =>
                              handleUpdateInitialCandidate(
                                index,
                                "name",
                                e.target.value
                              )
                            }
                            placeholder={`Candidate #${index + 1} name`}
                            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:col-span-4 dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                          />
                          <input
                            type="text"
                            value={cand.description}
                            onChange={(e) =>
                              handleUpdateInitialCandidate(
                                index,
                                "description",
                                e.target.value
                              )
                            }
                            placeholder="Platform summary"
                            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:col-span-7 dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveInitialCandidateRow(index)
                            }
                            aria-label={`Remove candidate row ${index + 1}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 sm:col-span-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {electionFormError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {electionFormError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                    <button
                      type="submit"
                      disabled={!canManageVoting || txRunner.isBusy}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Save (Open for Candidates)
                    </button>
                    <button
                      type="button"
                      disabled={!canManageVoting || txRunner.isBusy}
                      onClick={() =>
                        void handleCreateElectionWithMode("upcoming")
                      }
                      className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40"
                    >
                      Schedule Upcoming
                    </button>
                    <button
                      type="button"
                      disabled={!canManageVoting || txRunner.isBusy}
                      onClick={() =>
                        void handleCreateElectionWithMode("publish")
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
                    >
                      <Rocket className="h-3.5 w-3.5" />
                      Publish Immediately
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            /* Global Admin-Only Audit Log */
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  Global Contract Audit Log ({auditFeed.events.length})
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  On-chain event stream across StudentRegistry and Voting contracts.
                </p>
              </div>

              {auditFeed.error ? (
                <ErrorBanner message={auditFeed.error} />
              ) : auditFeed.loading ? (
                <CardSkeletonGrid count={2} />
              ) : auditFeed.events.length === 0 ? (
                <EmptyState
                  title="No contract events recorded yet"
                  description="Registration, candidate application, election lifecycle, and voting events will appear here."
                />
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-transparent dark:text-slate-400">
                        <tr>
                          <th className="px-5 py-3.5 font-medium">Contract</th>
                          <th className="px-5 py-3.5 font-medium">Event</th>
                          <th className="px-5 py-3.5 font-medium">Summary</th>
                          <th className="px-5 py-3.5 font-medium">Block</th>
                          <th className="px-5 py-3.5 font-medium">Timestamp</th>
                          <th className="px-5 py-3.5 text-right font-medium">
                            Tx Hash
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                        {auditFeed.events.map((ev) => (
                          <tr
                            key={ev.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                              {ev.source}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                              {ev.eventName}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-800 dark:text-slate-200">
                              {ev.summary}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              #{ev.blockNumber}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatTimestamp(ev.timestamp)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => void copyTxHash(ev.txHash)}
                                className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white tabular-nums"
                              >
                                <span>{shortenHash(ev.txHash, 5)}</span>
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Restricted Admin PDF CV Preview Modal */}
      {cvPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={handleCloseCvPreview}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cv-preview-title"
            onClick={(e) => e.stopPropagation()}
            className="flex h-[85vh] w-full max-w-4xl flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#0B1120]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  Admin-Only Candidate CV · Election #{cvPreview.electionId}
                </p>
                <h2
                  id="cv-preview-title"
                  className="truncate text-base font-semibold text-slate-950 dark:text-slate-100"
                >
                  {cvPreview.fileName} ({data.resolveIdentity(cvPreview.applicant)})
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={cvPreview.blobUrl}
                  download={cvPreview.fileName}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </a>
                <button
                  type="button"
                  onClick={handleCloseCvPreview}
                  aria-label="Close CV preview"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
              <iframe
                src={cvPreview.blobUrl}
                title={`Candidate CV ${cvPreview.fileName}`}
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
      <ConfirmActionModal
        isOpen={Boolean(pendingConfirm)}
        title={pendingConfirm?.title ?? ""}
        description={pendingConfirm?.description}
        actionName={pendingConfirm?.actionName ?? ""}
        walletAddress={walletAddress}
        electionLabel={pendingConfirm?.electionLabel}
        candidateLabel={pendingConfirm?.candidateLabel}
        severity={pendingConfirm?.severity ?? "warning"}
        isBusy={txRunner.isBusy}
        onConfirm={() => {
          if (pendingConfirm) void pendingConfirm.run();
        }}
        onCancel={() => {
          if (!txRunner.isBusy) setPendingConfirm(null);
        }}
      />
    </div>
  );
}
