import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Eye,
  Plus,
  Rocket,
  ShieldAlert,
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
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useToast } from "../context/ToastContext";
import { useTransaction } from "../hooks/useTransaction";
import {
  addCandidateTx,
  castVoteTx,
  startElectionTx,
} from "../services/voting";
import { BackButton } from "../components/common/BackButton";
import { CandidateApplicationModal } from "../components/elections/CandidateApplicationModal";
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
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from "../components/common/MotionPrimitives";
import {
  formatTimestamp,
  formatTimeRemaining,
  getStoredElectionLabel,
} from "../utils/format";

export function ElectionDetailPage({ data }: { data: VoteChainOverviewState }) {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const electionId = Number(id);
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
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();

  const { pushToast } = useToast();
  const txRunner = useTransaction();
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [publishPanelOpen, setPublishPanelOpen] = useState(false);
  const [quickCandName, setQuickCandName] = useState("");
  const [quickCandDesc, setQuickCandDesc] = useState("");
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(
    null
  );
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [acknowledgedPublicBallot, setAcknowledgedPublicBallot] =
    useState(false);

  const election = data.elections.find((e) => e.id === electionId);
  const walletVote = election ? data.walletVotes[election.id] : undefined;
  const walletApplication = election
    ? data.walletCandidateApps[election.id]
    : undefined;

  useEffect(() => {
    setSelectedCandidateId(null);
    setConfirmDialogOpen(false);
    setAcknowledgedPublicBallot(false);
    setPublishPanelOpen(false);
    setQuickCandName("");
    setQuickCandDesc("");
    txRunner.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [electionId]);

  useEffect(() => {
    if (location.hash === "#ballot") {
      const el = document.getElementById("ballot");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (
      location.hash === "#publish" &&
      data.isAdmin &&
      election?.status === ElectionStatus.Created
    ) {
      setPublishPanelOpen(true);
    }
  }, [location.hash, election?.id, election?.status, data.isAdmin]);

  useEffect(() => {
    if (!confirmDialogOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !txRunner.isBusy) {
        setConfirmDialogOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDialogOpen, txRunner.isBusy]);

  const selectedCandidate = useMemo(
    () =>
      election?.candidates.find((c) => c.id === selectedCandidateId) ?? null,
    [election, selectedCandidateId]
  );

  const isOpenForVoting =
    election?.state.effectiveStatus === EffectiveElectionState.Open;
  const canApplyAsCandidate =
    !data.isAdmin &&
    election?.status === ElectionStatus.Created &&
    walletApplication?.status !== CandidateApplicationStatus.Pending &&
    walletApplication?.status !== CandidateApplicationStatus.Approved;

  const identityLabel = data.resolveIdentity(walletAddress);
  const regStatus = data.currentStudent?.status ?? RegistrationStatus.None;
  const ineligibleVoteReason = data.isAdmin
    ? "Administrators cannot vote. You can view candidates and vote counts below."
    : !walletAddress
    ? "Connect MetaMask to vote."
    : isWrongNetwork
    ? `Switch MetaMask to ${expectedNetworkLabel} (Chain ID ${config.expectedChainId}) to vote.`
    : regStatus === RegistrationStatus.Pending
    ? "Student registration is Pending approval."
    : regStatus === RegistrationStatus.Rejected
    ? "Student registration was Rejected. Resubmit and obtain approval to vote."
    : regStatus === RegistrationStatus.Revoked
    ? "Voter authorization has been Revoked."
    : "Complete student registration first to unlock voting.";

  const canCastVoteNow =
    !data.isAdmin &&
    Boolean(isOpenForVoting) &&
    Boolean(walletAddress) &&
    !isWrongNetwork &&
    data.isCurrentRegistered &&
    !walletVote?.hasVoted &&
    (election?.candidates.length ?? 0) > 0;

  const showResultsSection = Boolean(
    election &&
      (election.totalVotes > 0 ||
        election.state.effectiveStatus === EffectiveElectionState.Open ||
        election.state.effectiveStatus === EffectiveElectionState.Ended ||
        election.state.effectiveStatus === EffectiveElectionState.Expired)
  );

  const sortedResults = useMemo(() => {
    if (!election) return [];
    return [...election.candidates].sort((a, b) => b.voteCount - a.voteCount);
  }, [election]);

  const handleOpenVoteConfirm = () => {
    if (!canCastVoteNow || !selectedCandidate) return;
    txRunner.reset();
    setAcknowledgedPublicBallot(false);
    setConfirmDialogOpen(true);
  };

  const handleConfirmVote = async () => {
    if (!signer || !election || !selectedCandidate) return;
    const res = await txRunner.execute("Cast Vote", (onPending) =>
      castVoteTx(
        signer,
        election.id,
        selectedCandidate.id,
        selectedCandidate.name,
        onPending
      )
    );
    if (res) {
      setConfirmDialogOpen(false);
      setSelectedCandidateId(null);
      data.reload();
    }
  };

  const handlePublishClick = async () => {
    if (!election || !data.isAdmin) return;
    if (!signer) {
      pushToast({
        variant: "warning",
        title: "Connect administrator wallet",
        description: "Connect your MetaMask administrator wallet to publish this election.",
      });
      return;
    }
    if (election.candidateCount === 0) {
      setPublishPanelOpen(true);
      pushToast({
        variant: "info",
        title: "Add at least 1 candidate to publish",
        description:
          "The Voting contract requires at least 1 candidate before starting an election.",
      });
      return;
    }
    const res = await txRunner.execute("Publish Election", (onPending) =>
      startElectionTx(signer, election.id, onPending)
    );
    if (res) {
      setPublishPanelOpen(false);
      data.reload();
    }
  };

  const handleQuickAddAndPublish = async (
    e: FormEvent,
    alsoPublish: boolean
  ) => {
    e.preventDefault();
    if (!signer || !election) return;
    const name = quickCandName.trim();
    const desc = quickCandDesc.trim();
    if (!name || !desc) return;

    const added = await txRunner.execute("Add Candidate", (onPending) =>
      addCandidateTx(signer, election.id, name, desc, onPending)
    );
    if (!added) return;

    setQuickCandName("");
    setQuickCandDesc("");

    if (alsoPublish) {
      const published = await txRunner.execute("Publish Election", (onPending) =>
        startElectionTx(signer, election.id, onPending)
      );
      if (published) {
        setPublishPanelOpen(false);
      }
    }
    data.reload();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <BackButton fallbackTo="/elections" label="Back to Explore Elections" />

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
      ) : data.loading ? (
        <CardSkeletonGrid count={2} />
      ) : !election ? (
        <EmptyState
          title="Election not found"
          description={`Election #${id || "?"} does not exist on the deployed Voting contract.`}
          action={
            <Link
              to="/elections"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Return to Directory
            </Link>
          }
        />
      ) : (
        <>
          {/* Election Header */}
          <RevealSection className="rounded-2xl border border-slate-200 bg-white/95 p-6 sm:p-8 shadow-xs space-y-6 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  Election #{election.id}
                </span>
                <span aria-hidden="true">·</span>
                <ElectionStateText state={election.state.effectiveStatus} />
                <span aria-hidden="true">·</span>
                <span>
                  {getStoredElectionLabel(election.state.storedStatus)}
                </span>
              </div>
              {isOpenForVoting ? (
                <span className="font-mono text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatTimeRemaining(election.endTime)}
                </span>
              ) : election.state.activePastEndTime ? (
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Voting window ended — awaiting finalization
                </span>
              ) : null}
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
                {election.title}
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {election.description}
              </p>
            </div>

            {/* Lifecycle context banner */}
            {election.status === ElectionStatus.Created && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300">
                <strong>Open for Candidates:</strong> Voting is allowed once candidate entries are fulfilled and the administrator publishes this election.
              </div>
            )}

            {election.state.effectiveStatus === EffectiveElectionState.Scheduled && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 dark:border-blue-500/30 dark:bg-blue-950/20 dark:text-blue-200">
                <strong>Upcoming:</strong> Voting opens on{" "}
                <span className="font-mono">{formatTimestamp(election.startTime)}</span>.
              </div>
            )}

            <div className="grid gap-4 border-t border-slate-200 pt-5 text-xs sm:grid-cols-3 dark:border-slate-800/80">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  Voting Window Start
                </span>
                <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatTimestamp(election.startTime)}
                </p>
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  Voting Window End
                </span>
                <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatTimestamp(election.endTime)}
                </p>
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Vote className="h-3.5 w-3.5" />
                  Total Cast Votes
                </span>
                <p className="font-mono text-lg font-semibold text-slate-950 dark:text-white tabular-nums">
                  {election.totalVotes}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {data.isAdmin && election.status === ElectionStatus.Created && (
                <button
                  type="button"
                  disabled={txRunner.isBusy}
                  onClick={() => void handlePublishClick()}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  {txRunner.isBusy ? "Publishing..." : "Publish Election"}
                </button>
              )}

              {canApplyAsCandidate && (
                <button
                  type="button"
                  onClick={() => setApplyModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                >
                  <Award className="h-3.5 w-3.5" />
                  Apply as Candidate
                </button>
              )}

              {walletApplication && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#080D1A]">
                  <span className="text-slate-500 dark:text-slate-400">
                    Your Application:
                  </span>
                  <CandidateApplicationStatusText
                    status={walletApplication.status}
                  />
                </div>
              )}

              <Link
                to={`/results?election=${election.id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                View Full Analytics
              </Link>
            </div>

            {data.isAdmin &&
              election.status === ElectionStatus.Created &&
              publishPanelOpen && (
                <div
                  id="publish-panel"
                  className="rounded-xl border border-emerald-300/80 bg-emerald-50/70 p-4 space-y-3 dark:border-emerald-500/30 dark:bg-emerald-950/15"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {election.candidateCount === 0
                          ? "Add First Candidate to Publish Election"
                          : "Ready to Publish Election"}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        {election.candidateCount === 0
                          ? "Add at least one candidate to publish this election."
                          : "Ready to publish this election."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPublishPanelOpen(false)}
                      aria-label="Close publish helper"
                      className="rounded-md p-1 text-slate-500 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {election.candidateCount === 0 ? (
                    <form
                      onSubmit={(e) => void handleQuickAddAndPublish(e, true)}
                      className="grid gap-2.5 sm:grid-cols-6"
                    >
                      <input
                        type="text"
                        required
                        value={quickCandName}
                        onChange={(e) => setQuickCandName(e.target.value)}
                        placeholder="Candidate name"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:col-span-2 dark:border-slate-700 dark:bg-[#060A15] dark:text-slate-100"
                      />
                      <input
                        type="text"
                        required
                        value={quickCandDesc}
                        onChange={(e) => setQuickCandDesc(e.target.value)}
                        placeholder="Platform summary"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:col-span-2 dark:border-slate-700 dark:bg-[#060A15] dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        disabled={
                          txRunner.isBusy ||
                          !quickCandName.trim() ||
                          !quickCandDesc.trim()
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 sm:col-span-2 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add & Publish Election
                      </button>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={txRunner.isBusy}
                        onClick={() => void handlePublishClick()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        Publish Election Now
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <Link
                      to="/admin?tab=applications"
                      className="font-medium text-blue-700 hover:underline dark:text-blue-400"
                    >
                      Review Candidate Applications →
                    </Link>
                    <Link
                      to="/admin?tab=elections"
                      className="font-medium text-slate-600 hover:underline dark:text-slate-400"
                    >
                      Open Admin Console →
                    </Link>
                  </div>
                </div>
              )}
          </RevealSection>

          {/* Transaction feedback banner */}
          {txRunner.phase !== "idle" && !confirmDialogOpen && (
            <TransactionStatusPanel
              phase={txRunner.phase}
              pendingHash={txRunner.pendingHash}
              receipt={txRunner.receipt}
              errorMessage={txRunner.errorMessage}
              onDismiss={txRunner.reset}
            />
          )}

          {/* Official Candidates & Direct Voting Ballot */}
          <section id="ballot" className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                  Official Approved Candidates ({election.candidates.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {data.isAdmin
                    ? "Administrator view-only mode: inspect approved candidates and live vote counts."
                    : isOpenForVoting && !walletVote?.hasVoted
                    ? "Select one candidate below and click Vote to review and confirm your ballot."
                    : "Only administrator-approved candidates appear on the official ballot."}
                </p>
              </div>
              {isOpenForVoting && !data.isAdmin && (
                <Link
                  to={`/vote?election=${election.id}`}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Open Dedicated Voting Booth
                </Link>
              )}
            </div>

            {walletVote?.hasVoted && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-2 dark:border-emerald-500/30 dark:bg-emerald-950/15">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    You have already voted
                  </h3>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Student <span className="font-mono">{identityLabel}</span> recorded a vote for{" "}
                  <strong className="text-slate-950 dark:text-white">
                    {election.candidates.find(
                      (c) => c.id === walletVote.candidateId
                    )?.name ?? `Candidate #${walletVote.candidateId}`}
                  </strong>{" "}
                  (Candidate #{walletVote.candidateId}).
                </p>
              </div>
            )}

            {election.candidates.length === 0 ? (
              <EmptyState
                title="No approved candidates yet"
                description={
                  election.status === ElectionStatus.Created
                    ? "Approved candidate applications and administrator additions will appear here."
                    : "No candidates registered for this election."
                }
                action={
                  canApplyAsCandidate ? (
                    <button
                      type="button"
                      onClick={() => setApplyModalOpen(true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      <Award className="h-3.5 w-3.5" />
                      Apply as Candidate
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <StaggerGrid className="grid gap-4 md:grid-cols-2">
                  {election.candidates.map((candidate) => {
                    const pct =
                      election.totalVotes > 0
                        ? (
                            (candidate.voteCount / election.totalVotes) *
                            100
                          ).toFixed(1)
                        : "0.0";
                    const isUserPick =
                      walletVote?.hasVoted &&
                      walletVote.candidateId === candidate.id;
                    const isSelected =
                      !data.isAdmin &&
                      isOpenForVoting &&
                      !walletVote?.hasVoted &&
                      selectedCandidateId === candidate.id;

                    if (!data.isAdmin && isOpenForVoting && !walletVote?.hasVoted) {
                      return (
                        <StaggerItem key={candidate.id} className="flex">
                        <button
                          type="button"
                          onClick={() => setSelectedCandidateId(candidate.id)}
                          aria-pressed={isSelected}
                          className={`flex flex-1 flex-col justify-between rounded-xl border p-6 text-left transition-all ${
                            isSelected
                              ? "border-blue-500 bg-blue-50/85 shadow-sm ring-1 ring-blue-500/30 dark:bg-[#101C36] dark:ring-blue-400/30"
                              : "border-slate-200 bg-white/95 shadow-xs hover:border-slate-300 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none dark:hover:border-slate-700"
                          }`}
                        >
                          <div className="space-y-3 w-full">
                            <div className="flex items-start justify-between gap-4">
                              <div className="space-y-1">
                                <span className="font-mono text-xs text-blue-600 dark:text-blue-400 tabular-nums">
                                  Candidate #{candidate.id}
                                </span>
                                <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                                  {candidate.name}
                                </h3>
                              </div>
                              <span
                                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                  isSelected
                                    ? "border-blue-600 bg-blue-600 text-white dark:border-blue-400 dark:bg-blue-500"
                                    : "border-slate-300 dark:border-slate-700"
                                }`}
                              >
                                {isSelected && (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                              </span>
                            </div>

                            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                              {candidate.description}
                            </p>
                          </div>

                          <div className="mt-4 w-full border-t border-slate-200 pt-3 flex items-center justify-between text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                            <span className="font-mono tabular-nums">
                              {candidate.voteCount} votes ({pct}%)
                            </span>
                            <span
                              className={
                                isSelected
                                  ? "font-semibold text-blue-700 dark:text-blue-300"
                                  : ""
                              }
                            >
                              {isSelected ? "Selected for Ballot" : "Click to select"}
                            </span>
                          </div>
                        </button>
                        </StaggerItem>
                      );
                    }

                    return (
                      <StaggerItem key={candidate.id}>
                      <div
                        className={`h-full rounded-xl border p-6 space-y-4 shadow-xs dark:shadow-none ${
                          isUserPick
                            ? "border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-950/15"
                            : "border-slate-200 bg-white/95 dark:border-slate-800/80 dark:bg-[#0B1120]/95"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-blue-600 dark:text-blue-400 tabular-nums">
                                Candidate #{candidate.id}
                              </span>
                              {isUserPick && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Your Vote
                                </span>
                              )}
                            </div>
                            <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                              {candidate.name}
                            </h3>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="text-base font-semibold text-slate-950 dark:text-white">
                              {candidate.voteCount}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {pct}%
                            </p>
                          </div>
                        </div>

                        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {candidate.description}
                        </p>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800/80">
                          <div
                            className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      </StaggerItem>
                    );
                  })}
                </StaggerGrid>

                {/* Visible Vote Bar with Explicit Eligibility Guidance */}
                {data.isAdmin ? (
                  <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/75 p-4 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-blue-500/30 dark:bg-blue-950/20">
                    <div className="flex items-start gap-2.5 text-blue-900 dark:text-blue-200">
                      <Eye className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                      <p className="leading-relaxed">
                        <strong>Administrator View-Only Mode:</strong> Administrators cannot apply as candidates or vote. You can view candidates and live vote counts above or manage elections in Admin Governance.
                      </p>
                    </div>
                    <Link
                      to={`/results?election=${election.id}`}
                      className="rounded-lg border border-blue-300 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-500/40 dark:bg-[#0B1120] dark:text-blue-300 whitespace-nowrap shrink-0"
                    >
                      View Results & Analytics
                    </Link>
                  </div>
                ) : isOpenForVoting && !walletVote?.hasVoted && (
                  <div className="rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs space-y-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                    {!canCastVoteNow && (
                      <div className="flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/15">
                        <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <div className="space-y-1">
                            {walletAddress && !isWrongNetwork && (
                              <div className="flex items-center gap-2">
                                <span className="font-mono">
                                  {identityLabel}
                                </span>
                                <span aria-hidden="true">·</span>
                                <RegistrationStatusText status={regStatus} />
                              </div>
                            )}
                            <p className="leading-relaxed">
                              {ineligibleVoteReason}
                            </p>
                          </div>
                        </div>

                        {!walletAddress ? (
                          <button
                            type="button"
                            onClick={() => void connectWallet()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                          >
                            <Wallet className="h-3.5 w-3.5" />
                            Connect Wallet
                          </button>
                        ) : isWrongNetwork ? (
                          <button
                            type="button"
                            onClick={() => void switchToExpectedNetwork()}
                            className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-500 whitespace-nowrap shrink-0"
                          >
                            Switch Network
                          </button>
                        ) : (
                          <Link
                            to="/register"
                            className="rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                          >
                            Student Registration
                          </Link>
                        )}
                      </div>
                    )}

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {!canCastVoteNow
                          ? "Voting is disabled until eligibility requirements above are met."
                          : selectedCandidate
                          ? `Ready to cast ballot for ${selectedCandidate.name} (Candidate #${selectedCandidate.id}).`
                          : "Select one candidate card above to cast your vote."}
                      </p>
                      <button
                        type="button"
                        disabled={!canCastVoteNow || !selectedCandidate || txRunner.isBusy}
                        onClick={handleOpenVoteConfirm}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                      >
                        <Vote className="h-4 w-4" />
                        Vote
                      </button>
                    </div>
                  </div>
                )}

                {!data.isAdmin && !isOpenForVoting && !walletVote?.hasVoted && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-400">
                    {election.state.effectiveStatus ===
                    EffectiveElectionState.Created
                      ? "Voting is allowed once candidate entries are fulfilled and the administrator publishes this election."
                      : election.state.effectiveStatus ===
                        EffectiveElectionState.Scheduled
                      ? `Voting is scheduled to open at ${formatTimestamp(election.startTime)}.`
                      : "Voting has closed for this election."}
                  </div>
                )}
              </>
            )}
          </section>

          {/* Election Results Summary */}
          {showResultsSection && election.candidates.length > 0 && (
            <RevealSection className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                    {isOpenForVoting ? "Live Tallies" : "Election Results"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Total verified ballots recorded on-chain:{" "}
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {election.totalVotes}
                    </span>
                  </p>
                </div>
                <Link
                  to={`/results?election=${election.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Detailed Charts & Verification
                </Link>
              </div>

              <div className="space-y-3">
                {sortedResults.map((cand, index) => {
                  const pct =
                    election.totalVotes > 0
                      ? ((cand.voteCount / election.totalVotes) * 100).toFixed(1)
                      : "0.0";
                  return (
                    <div key={cand.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-400 tabular-nums">
                            #{index + 1}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {cand.name}
                          </span>
                        </div>
                        <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                          {cand.voteCount} votes ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800/80">
                        <div
                          className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </RevealSection>
          )}
        </>
      )}

      {/* Candidate Application Modal */}
      <CandidateApplicationModal
        election={election ?? null}
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        isCurrentRegistered={data.isCurrentRegistered}
        currentStudent={data.currentStudent}
        existingApplication={walletApplication}
        isAdmin={data.isAdmin}
        onSubmitted={data.reload}
      />

      {/* Vote Confirmation Modal Dialog */}
      {confirmDialogOpen && election && selectedCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          onClick={() => {
            if (!txRunner.isBusy) setConfirmDialogOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-confirm-vote-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 dark:border-slate-800 dark:bg-[#0B1120]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  Confirm On-Chain Vote
                </p>
                <h2
                  id="detail-confirm-vote-title"
                  className="text-xl font-semibold text-slate-950 dark:text-slate-100"
                >
                  Confirm Your Ballot Before Signing
                </h2>
              </div>
              <button
                type="button"
                disabled={txRunner.isBusy}
                onClick={() => setConfirmDialogOpen(false)}
                aria-label="Close vote confirmation dialog"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-[#080D1A]">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Election
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  #{election.id} · {election.title}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Selected Candidate
                </dt>
                <dd className="mt-0.5 font-semibold text-blue-600 dark:text-blue-400">
                  #{selectedCandidate.id} · {selectedCandidate.name}
                </dd>
                <dd className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {selectedCandidate.description}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">
                  Voter ID
                </dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-800 dark:text-slate-200 tabular-nums">
                  {identityLabel}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <p>
                  <strong>Immutable Public Ballot:</strong> Once signed in MetaMask and mined, your vote cannot be changed or cast twice. Vote choices are publicly auditable on-chain.
                </p>
              </div>
            </div>

            <label className="flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledgedPublicBallot}
                disabled={txRunner.isBusy}
                onChange={(e) => setAcknowledgedPublicBallot(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 bg-white accent-blue-600 dark:border-slate-700 dark:bg-slate-900"
              />
              <span>
                I confirm my vote for <strong>{selectedCandidate.name}</strong> and understand this transaction is permanent.
              </span>
            </label>

            <TransactionStatusPanel
              phase={txRunner.phase}
              pendingHash={txRunner.pendingHash}
              receipt={txRunner.receipt}
              errorMessage={txRunner.errorMessage}
              onDismiss={txRunner.reset}
            />

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={txRunner.isBusy}
                onClick={() => setConfirmDialogOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!acknowledgedPublicBallot || txRunner.isBusy}
                onClick={() => void handleConfirmVote()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {txRunner.isBusy ? "Submitting Vote..." : "Confirm & Sign Vote"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
