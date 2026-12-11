import { useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  Award,
  Copy,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  Vote,
  Wallet,
} from "lucide-react";
import {
  CandidateApplicationStatus,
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
import { BackButton } from "../components/common/BackButton";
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
import { formatTimestamp, shortenAddress, shortenHash } from "../utils/format";

type AdminTab = "students" | "applications" | "elections" | "audit";
type RosterFilter = "all" | RegistrationStatus;
type ApplicationFilter = "all" | CandidateApplicationStatus;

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
  const auditFeed = useAdminAuditEvents(data.isAdmin);
  const txRunner = useTransaction();

  const [tab, setTab] = useState<AdminTab>("students");
  const [rosterSearch, setRosterSearch] = useState("");
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>("all");
  const [appFilter, setAppFilter] = useState<ApplicationFilter>("all");

  // Create Election form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startInput, setStartInput] = useState(() => toLocalInputDefault(2));
  const [endInput, setEndInput] = useState(() => toLocalInputDefault(1440));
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
        s.studentId.toLowerCase().includes(q) ||
        s.wallet.toLowerCase().includes(q)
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

  const handleCreateElection = async (e: FormEvent) => {
    e.preventDefault();
    if (!signer) return;

    if (!title.trim() || !description.trim()) {
      setElectionFormError("Election title and description are required.");
      return;
    }

    const startTs = Math.floor(new Date(startInput).getTime() / 1000);
    const endTs = Math.floor(new Date(endInput).getTime() / 1000);

    if (Number.isNaN(startTs) || Number.isNaN(endTs)) {
      setElectionFormError("Provide valid start and end date-time values.");
      return;
    }
    if (endTs <= startTs) {
      setElectionFormError("End timestamp must be after start timestamp.");
      return;
    }

    setElectionFormError(null);
    const res = await txRunner.execute("Create Election", (onPending) =>
      createElectionTx(
        signer,
        title,
        description,
        startTs,
        endTs,
        onPending
      )
    );
    if (res) {
      setTitle("");
      setDescription("");
    }
  };

  const handleAddCandidate = async (e: FormEvent, electionId: number) => {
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
    }
  };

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

      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Administrator Console</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
            Election & Registry Administration
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Authorized contract controls for student registration decisions, candidate application reviews, election creation, direct candidate additions, and audit logging.
          </p>
        </div>
      </div>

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
          message={`Connected wallet ${shortenAddress(walletAddress)} does not match the on-chain administrator address (${
            data.registryAdmin
              ? shortenAddress(data.registryAdmin)
              : "unverified"
          }). Administrative controls are disabled.`}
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
              onClick={() => setTab("students")}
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
              onClick={() => setTab("applications")}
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
              onClick={() => setTab("elections")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === "elections"
                  ? "bg-[#2563EB] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <Vote className="h-3.5 w-3.5" />
              Elections & Candidates ({data.elections.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("audit")}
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
                        placeholder="Filter by name, ID, or wallet..."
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
                      description="Student registration requests submitted to StudentRegistry will appear here for approval or management."
                    />
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-transparent dark:text-slate-400">
                            <tr>
                              <th className="px-5 py-3.5 font-medium">
                                Student
                              </th>
                              <th className="px-5 py-3.5 font-medium">ID</th>
                              <th className="px-5 py-3.5 font-medium">
                                Wallet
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
                                <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                  {shortenAddress(s.wallet, 5)}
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
                                                    onPending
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
                                              void txRunner.execute(
                                                "Reject Student",
                                                (onPending) =>
                                                  rejectStudentTx(
                                                    signer,
                                                    s.wallet,
                                                    onPending
                                                  )
                                              )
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
                                            void txRunner.execute(
                                              "Revoke Student",
                                              (onPending) =>
                                                revokeStudentTx(
                                                  signer,
                                                  s.wallet,
                                                  onPending
                                                )
                                            )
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
                                                  onPending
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
                      Approving an application automatically registers the applicant as an official candidate while the election is in Created status.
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

                  {candidateApps.error ? (
                    <ErrorBanner message={candidateApps.error} />
                  ) : candidateApps.loading ? (
                    <CardSkeletonGrid count={2} />
                  ) : filteredApplications.length === 0 ? (
                    <EmptyState
                      title="No candidate applications found"
                      description="Candidate applications submitted by approved students for upcoming elections will appear here."
                    />
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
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
                                Applicant Wallet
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
                                  <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                    {shortenAddress(app.applicant, 5)}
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
                                                  onPending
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
                                            void txRunner.execute(
                                              "Reject Candidate",
                                              (onPending) =>
                                                rejectCandidateApplicationTx(
                                                  signer,
                                                  app.electionId,
                                                  app.applicant,
                                                  onPending
                                                )
                                            )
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

              {/* Create Election Form */}
              {canManageVoting && (
                <form
                  onSubmit={(e) => void handleCreateElection(e)}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-slate-100">
                    <Plus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <h2>Create New Election</h2>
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
                        placeholder="Describe the scope, eligibility, and mandate of this election..."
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

                  {electionFormError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {electionFormError}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!canManageVoting || txRunner.isBusy}
                      className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40"
                    >
                      Create Election On-Chain
                    </button>
                  </div>
                </form>
              )}

              {/* Election Lifecycle & Candidate Management */}
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  Manage Existing Elections ({data.elections.length})
                </h2>

                {data.elections.length === 0 ? (
                  <EmptyState
                    title="No elections created yet"
                    description="Create your first election above, approve or add candidates, and start voting."
                  />
                ) : (
                  <div className="space-y-4">
                    {data.elections.map((election) => (
                      <div
                        key={election.id}
                        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none"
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
                                  disabled={
                                    !signer ||
                                    election.candidateCount === 0 ||
                                    txRunner.isBusy
                                  }
                                  onClick={() =>
                                    signer &&
                                    void txRunner.execute(
                                      "Start Election",
                                      (onPending) =>
                                        startElectionTx(
                                          signer,
                                          election.id,
                                          onPending
                                        )
                                    )
                                  }
                                  title={
                                    election.candidateCount === 0
                                      ? "Approve or add at least one candidate before starting"
                                      : "Start election"
                                  }
                                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  Start Election
                                </button>
                              )}

                              {election.status === ElectionStatus.Active && (
                                <button
                                  type="button"
                                  disabled={!signer || txRunner.isBusy}
                                  onClick={() =>
                                    signer &&
                                    void txRunner.execute(
                                      "End Election",
                                      (onPending) =>
                                        endElectionTx(
                                          signer,
                                          election.id,
                                          onPending
                                        )
                                    )
                                  }
                                  className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-950/60"
                                >
                                  {election.state.activePastEndTime
                                    ? "Finalize Expired Election"
                                    : "End Election"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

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
                                  void handleAddCandidate(e, election.id)
                                }
                                className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-5 dark:border-slate-800/70"
                              >
                                <input
                                  type="text"
                                  value={candNameMap[election.id] || ""}
                                  onChange={(e) =>
                                    setCandNameMap((prev) => ({
                                      ...prev,
                                      [election.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Candidate name (direct admin add)"
                                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:col-span-2 dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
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
                                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none sm:col-span-2 dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                                />
                                <button
                                  type="submit"
                                  disabled={
                                    !canManageVoting ||
                                    txRunner.isBusy ||
                                    !(candNameMap[election.id] || "").trim() ||
                                    !(candDescMap[election.id] || "").trim()
                                  }
                                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40"
                                >
                                  Add Candidate
                                </button>
                              </form>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Global Admin-Only Audit Log */
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  Global Contract Audit Log ({auditFeed.events.length})
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Complete event stream across StudentRegistry and Voting contracts, restricted to the administrator console.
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
    </div>
  );
}
