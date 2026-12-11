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
  formatTimestamp,
  formatTimeRemaining,
  getStoredElectionLabel,
  shortenAddress,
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
    election?.status === ElectionStatus.Created &&
    walletApplication?.status !== CandidateApplicationStatus.Pending &&
    walletApplication?.status !== CandidateApplicationStatus.Approved;

  const regStatus = data.currentStudent?.status ?? RegistrationStatus.None;
  const ineligibleVoteReason = !walletAddress
    ? "Connect your MetaMask wallet to cast your on-chain vote."
    : isWrongNetwork
    ? `Switch MetaMask to ${expectedNetworkLabel} (Chain ID ${config.expectedChainId}) to cast your vote.`
    : regStatus === RegistrationStatus.Pending
    ? "Your student registration is Pending approval. Approved student status is required to vote (candidate status is not required)."
    : regStatus === RegistrationStatus.Rejected
    ? "Your student registration was Rejected. Resubmit and obtain approval before voting."
    : regStatus === RegistrationStatus.Revoked
    ? "Your student voting authorization has been Revoked by an administrator."
    : "Only approved students can vote (being a candidate is not required). Register your wallet first.";

  const canCastVoteNow =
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
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  Election #{election.id}
                </span>
                <span aria-hidden="true">·</span>
                <ElectionStateText state={election.state.effectiveStatus} />
                <span aria-hidden="true">·</span>
                <span>
                  Contract status: {getStoredElectionLabel(election.state.storedStatus)}
                </span>
              </div>
              {isOpenForVoting ? (
                <span className="font-mono text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatTimeRemaining(election.endTime)}
                </span>
              ) : election.state.activePastEndTime ? (
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Scheduled end time elapsed — awaiting admin finalization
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

            {/* Lifecycle context banner for Draft / Upcoming */}
            {election.status === ElectionStatus.Created && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300">
                <strong>Draft Election:</strong> Candidate applications and administrator candidate additions are open while this election is in Draft status. Voting opens once the administrator publishes this election.
              </div>
            )}

            {election.state.effectiveStatus === EffectiveElectionState.Scheduled && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 dark:border-blue-500/30 dark:bg-blue-950/20 dark:text-blue-200">
                <strong>Upcoming Election:</strong> Published by administrator. Voting automatically opens on{" "}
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
                          ? "The deployed Voting smart contract requires at least 1 candidate before an election can be published. Add a candidate below or approve a pending student application."
                          : "Click Publish Election Now to move this election out of Draft status."}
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
                      Review Student Candidate Applications →
                    </Link>
                    <Link
                      to="/admin?tab=elections"
                      className="font-medium text-slate-600 hover:underline dark:text-slate-400"
                    >
                      Open Admin Elections Console →
                    </Link>
                  </div>
                </div>
              )}
          </div>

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
                  {isOpenForVoting && !walletVote?.hasVoted
                    ? "Select one candidate below and click Vote to review and confirm your ballot."
                    : "Only administrator-approved candidates appear on the official ballot."}
                </p>
              </div>
              {isOpenForVoting && (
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
                  Your wallet ({walletAddress ? shortenAddress(walletAddress) : ""}) recorded its on-chain vote for{" "}
                  <strong className="text-slate-950 dark:text-white">
                    {election.candidates.find(
                      (c) => c.id === walletVote.candidateId
                    )?.name ?? `Candidate #${walletVote.candidateId}`}
                  </strong>{" "}
                  (Candidate #{walletVote.candidateId}). One vote per approved student per election is enforced on-chain.
                </p>
              </div>
            )}

            {election.candidates.length === 0 ? (
              <EmptyState
                title="No approved candidates yet"
                description={
                  election.status === ElectionStatus.Created
                    ? "Approved candidate applications and administrator-added candidates for this election will appear here once finalized."
                    : "No official candidates were registered for this election."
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
                <div className="grid gap-4 md:grid-cols-2">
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
                      isOpenForVoting &&
                      !walletVote?.hasVoted &&
                      selectedCandidateId === candidate.id;

                    if (isOpenForVoting && !walletVote?.hasVoted) {
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => setSelectedCandidateId(candidate.id)}
                          aria-pressed={isSelected}
                          className={`flex flex-col justify-between rounded-xl border p-6 text-left transition-all ${
                            isSelected
                              ? "border-blue-500 bg-blue-50/75 shadow-sm ring-1 ring-blue-500/30 dark:bg-[#101C36] dark:ring-blue-400/30"
                              : "border-slate-200 bg-white shadow-xs hover:border-slate-300 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none dark:hover:border-slate-700"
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
                      );
                    }

                    return (
                      <div
                        key={candidate.id}
                        className={`rounded-xl border p-6 space-y-4 shadow-xs dark:shadow-none ${
                          isUserPick
                            ? "border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-950/15"
                            : "border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0B1120]"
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
                    );
                  })}
                </div>

                {/* Visible Vote Bar with Explicit Eligibility Guidance */}
                {isOpenForVoting && !walletVote?.hasVoted && (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
                    {!canCastVoteNow && (
                      <div className="flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/15">
                        <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <div className="space-y-1">
                            {walletAddress && !isWrongNetwork && (
                              <div className="flex items-center gap-2">
                                <span className="font-mono">
                                  {shortenAddress(walletAddress)}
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

                {!isOpenForVoting && !walletVote?.hasVoted && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-400">
                    {election.state.effectiveStatus ===
                    EffectiveElectionState.Created
                      ? "Voting is not open yet because this election is still in Draft status."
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
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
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
            </section>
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
        onSubmitted={data.reload}
      />

      {/* Vote Confirmation Modal Dialog */}
      {confirmDialogOpen && election && selectedCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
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
                  Voter Wallet
                </dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-800 dark:text-slate-200 tabular-nums">
                  {walletAddress ? shortenAddress(walletAddress, 6) : ""}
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
