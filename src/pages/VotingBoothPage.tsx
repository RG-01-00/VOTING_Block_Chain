import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eye,
  ShieldAlert,
  Vote,
  Wallet,
  X,
} from "lucide-react";
import {
  EffectiveElectionState,
  RegistrationStatus,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useTransaction } from "../hooks/useTransaction";
import { castVoteTx } from "../services/voting";
import { BackButton } from "../components/common/BackButton";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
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
import { formatTimeRemaining } from "../utils/format";

export function VotingBoothPage({ data }: { data: VoteChainOverviewState }) {
  const [searchParams, setSearchParams] = useSearchParams();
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

  const txRunner = useTransaction();

  // Voting Booth displays ONLY active (Open) elections and officially approved candidates
  const openElections = useMemo(
    () =>
      data.elections.filter(
        (e) => e.state.effectiveStatus === EffectiveElectionState.Open
      ),
    [data.elections]
  );

  const requestedId = Number(searchParams.get("election"));
  const [selectedElectionId, setSelectedElectionId] = useState<number | null>(
    requestedId || null
  );
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(
    null
  );
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [acknowledgedPublicBallot, setAcknowledgedPublicBallot] =
    useState(false);

  useEffect(() => {
    if (requestedId && openElections.some((e) => e.id === requestedId)) {
      setSelectedElectionId(requestedId);
    } else if (
      (!selectedElectionId ||
        !openElections.some((e) => e.id === selectedElectionId)) &&
      openElections.length > 0
    ) {
      setSelectedElectionId(openElections[0].id);
    }
  }, [openElections, requestedId, selectedElectionId]);

  // Close confirmation dialog on Escape when not awaiting a wallet/tx response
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

  const activeElection = useMemo(
    () => openElections.find((e) => e.id === selectedElectionId) ?? null,
    [openElections, selectedElectionId]
  );

  const selectedCandidate = useMemo(
    () =>
      activeElection?.candidates.find((c) => c.id === selectedCandidateId) ??
      null,
    [activeElection, selectedCandidateId]
  );

  const walletVote = activeElection
    ? data.walletVotes[activeElection.id]
    : undefined;

  const regStatus = data.currentStudent?.status ?? RegistrationStatus.None;
  const identityLabel = data.resolveIdentity(walletAddress);

  const handleSelectElection = (id: number) => {
    setSelectedElectionId(id);
    setSelectedCandidateId(null);
    setConfirmDialogOpen(false);
    setAcknowledgedPublicBallot(false);
    txRunner.reset();
    setSearchParams({ election: String(id) });
  };

  const handleOpenConfirmDialog = () => {
    if (!selectedCandidate || walletVote?.hasVoted) return;
    txRunner.reset();
    setAcknowledgedPublicBallot(false);
    setConfirmDialogOpen(true);
  };

  const handleCastVote = async () => {
    if (!signer || !activeElection || !selectedCandidate) return;
    const result = await txRunner.execute("Cast Vote", (onPending) =>
      castVoteTx(
        signer,
        activeElection.id,
        selectedCandidate.id,
        selectedCandidate.name,
        onPending
      )
    );
    if (result) {
      setConfirmDialogOpen(false);
      data.reload();
    }
  };

  const eligibilityReason =
    regStatus === RegistrationStatus.Pending
      ? "Your student registration is Pending approval."
      : regStatus === RegistrationStatus.Rejected
      ? "Your registration request was Rejected. Update and resubmit to become eligible."
      : regStatus === RegistrationStatus.Revoked
      ? "Your voting authorization has been Revoked."
      : "Complete student registration first to unlock voting.";

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/elections" label="Back" />
      </div>

      <RevealSection className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800/80">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
          <Vote className="h-4 w-4" />
          <span>On-Chain Ballot</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
          Voting Booth
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Choose an active election, select a candidate, and confirm your vote.
        </p>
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
          title="Connect MetaMask to Enter the Voting Booth"
          description="Browsing elections and results is public, but casting an on-chain vote requires an approved student wallet signature."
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
      ) : data.isAdmin ? (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50/80 p-6 sm:flex-row sm:items-center sm:justify-between dark:border-blue-500/30 dark:bg-blue-950/20">
            <div className="flex items-start gap-3">
              <Eye className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Administrator View-Only Mode
                </h2>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  Administrators cannot vote or apply as candidates. You can inspect active candidates and live vote counts below, or open Results & Analytics.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/results"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                View Results
              </Link>
              <Link
                to="/admin"
                className="rounded-lg border border-blue-300 bg-white px-4 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-500/40 dark:bg-[#0B1120] dark:text-blue-300"
              >
                Admin Governance
              </Link>
            </div>
          </div>

          {openElections.length === 0 ? (
            <EmptyState
              title="No active elections are currently open"
              description="Active elections and their candidate vote totals appear here while voting is open."
              action={
                <Link
                  to="/elections"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Explore Elections
                </Link>
              }
            />
          ) : (
            <div className="space-y-6">
              {openElections.map((el) => (
                <div
                  key={el.id}
                  className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800/70">
                    <div>
                      <p className="font-mono text-xs text-blue-600 dark:text-blue-400 tabular-nums">
                        Election #{el.id} · {el.totalVotes} votes
                      </p>
                      <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                        {el.title}
                      </h3>
                    </div>
                    <Link
                      to={`/elections/${el.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200"
                    >
                      Open Election Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {el.candidates.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No approved candidates on this election.
                    </p>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {el.candidates.map((cand) => {
                        const pct =
                          el.totalVotes > 0
                            ? ((cand.voteCount / el.totalVotes) * 100).toFixed(1)
                            : "0.0";
                        return (
                          <div
                            key={cand.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 dark:border-slate-800 dark:bg-[#080D1A]"
                          >
                            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                              <span className="text-blue-600 dark:text-blue-400">
                                Candidate #{cand.id}
                              </span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {cand.voteCount} votes ({pct}%)
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                              {cand.name}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              {cand.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : !data.isCurrentRegistered ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 sm:p-8 space-y-4 dark:border-amber-500/30 dark:bg-amber-950/15">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Approved Student Status Required to Vote
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-mono tabular-nums">
                  {identityLabel}
                </span>
                <span aria-hidden="true">·</span>
                <RegistrationStatusText status={regStatus} />
              </div>
              <p className="max-w-xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {eligibilityReason}
              </p>
              <div className="pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Open Student Registration
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : openElections.length === 0 ? (
        <EmptyState
          title="No active elections are currently open"
          description="Only elections in their active voting window appear in the Voting Booth. Explore upcoming or finalized elections in the directory."
          action={
            <Link
              to="/elections"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Explore Elections
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Active Election Selector */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Active Elections ({openElections.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {openElections.map((election) => {
                const isSelected = election.id === activeElection?.id;
                const votedHere = data.walletVotes[election.id]?.hasVoted;
                return (
                  <button
                    key={election.id}
                    type="button"
                    onClick={() => handleSelectElection(election.id)}
                    className={`rounded-lg border px-4 py-2.5 text-left text-xs transition-colors ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 text-blue-950 dark:bg-[#101C36] dark:text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      #{election.id}
                    </span>{" "}
                    <span className="font-semibold">{election.title}</span>
                    {votedHere && (
                      <span className="ml-2 text-emerald-600 dark:text-emerald-400">
                        · Voted
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Persistent Transaction Status Banner after voting or failure */}
          {txRunner.phase !== "idle" && !confirmDialogOpen && (
            <TransactionStatusPanel
              phase={txRunner.phase}
              pendingHash={txRunner.pendingHash}
              receipt={txRunner.receipt}
              errorMessage={txRunner.errorMessage}
              onDismiss={txRunner.reset}
            />
          )}

          {activeElection && (
            <>
              {walletVote?.hasVoted ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-3 dark:border-emerald-500/30 dark:bg-emerald-950/15">
                  <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      You have already voted in {activeElection.title}
                    </h2>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    Student <span className="font-mono">{identityLabel}</span> cast its ballot for{" "}
                    <span className="font-semibold text-slate-950 dark:text-white">
                      {activeElection.candidates.find(
                        (c) => c.id === walletVote.candidateId
                      )?.name ?? `Candidate #${walletVote.candidateId}`}
                    </span>{" "}
                    (Candidate #{walletVote.candidateId}).
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      to={`/results?election=${activeElection.id}`}
                      className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                    >
                      View Live Results
                    </Link>
                    <Link
                      to="/activity"
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      View My Activity
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-100">
                        {activeElection.title}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {activeElection.description}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                      {formatTimeRemaining(activeElection.endTime)}
                    </span>
                  </div>

                  {activeElection.candidates.length === 0 ? (
                    <EmptyState
                      title="No approved candidates on this ballot"
                      description="There are currently no approved candidates registered for this active election."
                    />
                  ) : (
                    <>
                      <StaggerGrid className="grid gap-4 md:grid-cols-2">
                        {activeElection.candidates.map((candidate) => {
                          const isPicked =
                            selectedCandidateId === candidate.id;
                          return (
                            <StaggerItem key={candidate.id} className="flex">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedCandidateId(candidate.id)
                                }
                                aria-pressed={isPicked}
                                className={`flex flex-1 flex-col justify-between rounded-xl border p-6 text-left transition-colors ${
                                  isPicked
                                    ? "border-blue-500 bg-blue-50/85 shadow-xs dark:bg-[#101C36]"
                                    : "border-slate-200 bg-white/95 shadow-xs hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120]/95 dark:shadow-none dark:hover:border-slate-700"
                                }`}
                              >
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="font-mono text-xs text-blue-600 dark:text-blue-400 tabular-nums">
                                      Candidate #{candidate.id}
                                    </span>
                                    {isPicked && (
                                      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-300">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Selected
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                                    {candidate.name}
                                  </p>
                                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                                    {candidate.description}
                                  </p>
                                </div>
                              </button>
                            </StaggerItem>
                          );
                        })}
                      </StaggerGrid>

                      <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80">
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {selectedCandidate
                            ? `Selected: ${selectedCandidate.name} (Candidate #${selectedCandidate.id})`
                            : "Select a candidate card above to cast your vote."}
                        </p>
                        <button
                          type="button"
                          disabled={!selectedCandidate || txRunner.isBusy}
                          onClick={handleOpenConfirmDialog}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                        >
                          <Vote className="h-4 w-4" />
                          Vote
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Confirmation Modal Dialog Before Signing */}
      {confirmDialogOpen && activeElection && selectedCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          onClick={() => {
            if (!txRunner.isBusy) setConfirmDialogOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-vote-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 dark:border-slate-800 dark:bg-[#0B1120]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  Confirm On-Chain Vote
                </p>
                <h2
                  id="confirm-vote-title"
                  className="text-xl font-semibold text-slate-950 dark:text-slate-100"
                >
                  Confirm Your Ballot Before Signing
                </h2>
              </div>
              <button
                type="button"
                disabled={txRunner.isBusy}
                onClick={() => setConfirmDialogOpen(false)}
                aria-label="Close confirmation dialog"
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
                  #{activeElection.id} · {activeElection.title}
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
                onClick={() => void handleCastVote()}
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
