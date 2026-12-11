import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  EffectiveElectionState,
  RegistrationStatus,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useTransaction } from "../hooks/useTransaction";
import { castVoteTx } from "../services/voting";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
  TransactionStatusPanel,
} from "../components/common/FeedbackPrimitives";
import { formatTimeRemaining, shortenAddress } from "../utils/format";

type BoothStep = "select" | "review" | "receipt";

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
  const [acknowledgedPublicBallot, setAcknowledgedPublicBallot] =
    useState(false);
  const [step, setStep] = useState<BoothStep>("select");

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

  const handleSelectElection = (id: number) => {
    setSelectedElectionId(id);
    setSelectedCandidateId(null);
    setAcknowledgedPublicBallot(false);
    setStep("select");
    txRunner.reset();
    setSearchParams({ election: String(id) });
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
      setStep("receipt");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2 border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-blue-400">On-Chain Ballot</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">
          Voting Booth
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Select a candidate from an active election, review your selection, and sign the transaction with MetaMask.
        </p>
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
      ) : !data.isCurrentRegistered ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-100">
                Approved Student Registration Required
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="font-mono tabular-nums">
                  {shortenAddress(walletAddress)}
                </span>
                <span aria-hidden="true">·</span>
                <RegistrationStatusText
                  status={
                    data.currentStudent?.status ?? RegistrationStatus.None
                  }
                />
              </div>
              <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                Only students with Approved status in <code className="font-mono">StudentRegistry</code> are eligible to cast votes. Submit or verify your registration status first.
              </p>
              <div className="pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Go to Student Registration
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : openElections.length === 0 ? (
        <EmptyState
          title="No active elections are currently open"
          description="There are no elections in their active voting window right now. Explore upcoming or finalized elections in the directory."
          action={
            <Link
              to="/elections"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Explore Elections
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Election Selector */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-400">
              Open Elections ({openElections.length})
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
                        ? "border-blue-500 bg-[#101C36] text-white"
                        : "border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span className="font-mono text-slate-400 tabular-nums">
                      #{election.id}
                    </span>{" "}
                    <span className="font-semibold">{election.title}</span>
                    {votedHere && (
                      <span className="ml-2 text-emerald-400">· Voted</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {activeElection && (
            <>
              {/* Step Indicator */}
              <div className="flex items-center gap-6 border-b border-slate-800/80 pb-4 text-xs">
                <span
                  className={
                    step === "select"
                      ? "font-semibold text-blue-400"
                      : "text-slate-400"
                  }
                >
                  01. Select Candidate
                </span>
                <span className="text-slate-700">/</span>
                <span
                  className={
                    step === "review"
                      ? "font-semibold text-blue-400"
                      : "text-slate-400"
                  }
                >
                  02. Review Ballot
                </span>
                <span className="text-slate-700">/</span>
                <span
                  className={
                    step === "receipt"
                      ? "font-semibold text-blue-400"
                      : "text-slate-400"
                  }
                >
                  03. Confirmation Receipt
                </span>
              </div>

              {/* Already Voted State (when not just completed in current session) */}
              {walletVote?.hasVoted && step !== "receipt" ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-6 space-y-3">
                  <div className="flex items-center gap-2.5 text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                    <h2 className="text-base font-semibold text-slate-100">
                      Ballot Already Recorded for {activeElection.title}
                    </h2>
                  </div>
                  <p className="text-sm text-slate-300">
                    Your wallet ({shortenAddress(walletAddress)}) already cast a vote for{" "}
                    <span className="font-semibold text-white">
                      Candidate #{walletVote.candidateId}
                    </span>
                    . One vote per student per election is enforced on-chain.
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
                      className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      View My Activity
                    </Link>
                  </div>
                </div>
              ) : step === "select" ? (
                <div className="space-y-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-xl font-semibold text-slate-100">
                        {activeElection.title}
                      </h2>
                      <p className="text-sm text-slate-400">
                        {activeElection.description}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {formatTimeRemaining(activeElection.endTime)}
                    </span>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {activeElection.candidates.map((candidate) => {
                      const isPicked = selectedCandidateId === candidate.id;
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => setSelectedCandidateId(candidate.id)}
                          aria-pressed={isPicked}
                          className={`flex flex-col justify-between rounded-xl border p-6 text-left transition-colors ${
                            isPicked
                              ? "border-blue-500 bg-[#101C36]"
                              : "border-slate-800 bg-[#0B1120] hover:border-slate-700"
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs text-blue-400 tabular-nums">
                                Candidate #{candidate.id}
                              </span>
                              {isPicked && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-300">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Selected
                                </span>
                              )}
                            </div>
                            <p className="text-lg font-semibold text-slate-100">
                              {candidate.name}
                            </p>
                            <p className="text-sm leading-relaxed text-slate-400">
                              {candidate.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!selectedCandidate}
                      onClick={() => {
                        txRunner.reset();
                        setStep("review");
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Review Selection
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : step === "review" && selectedCandidate ? (
                <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 sm:p-8 space-y-6">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-blue-400">
                      Confirm On-Chain Vote
                    </p>
                    <h2 className="text-xl font-semibold text-slate-100">
                      Review Your Ballot Before Signing
                    </h2>
                  </div>

                  <dl className="grid gap-4 border-y border-slate-800/80 py-5 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-slate-400">Election</dt>
                      <dd className="mt-1 font-semibold text-slate-100">
                        #{activeElection.id} · {activeElection.title}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-400">
                        Selected Candidate
                      </dt>
                      <dd className="mt-1 font-semibold text-blue-400">
                        #{selectedCandidate.id} · {selectedCandidate.name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-400">Voter Wallet</dt>
                      <dd className="mt-1 font-mono text-xs text-slate-200 tabular-nums">
                        {shortenAddress(walletAddress, 6)}
                      </dd>
                    </div>
                  </dl>

                  <div className="rounded-xl border border-slate-800 bg-[#080D1A] p-4 text-xs leading-relaxed text-slate-300">
                    <div className="flex items-start gap-2.5">
                      <Eye className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                      <p>
                        <strong>Public Ledger Transparency:</strong> Votes are immutable once mined and cannot be changed. Individual ballot choices (<code className="font-mono">VoteCast</code> events and <code className="font-mono">getStudentVote</code>) are publicly visible on-chain and not anonymous.
                      </p>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acknowledgedPublicBallot}
                      onChange={(e) =>
                        setAcknowledgedPublicBallot(e.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-900 accent-blue-600"
                    />
                    <span>
                      I confirm my selection of <strong>{selectedCandidate.name}</strong> and understand that this vote is permanent and publicly verifiable on-chain.
                    </span>
                  </label>

                  <TransactionStatusPanel
                    phase={txRunner.phase}
                    pendingHash={txRunner.pendingHash}
                    receipt={txRunner.receipt}
                    errorMessage={txRunner.errorMessage}
                    onDismiss={txRunner.reset}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={txRunner.isBusy}
                      onClick={() => setStep("select")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Change Candidate
                    </button>
                    <button
                      type="button"
                      disabled={!acknowledgedPublicBallot || txRunner.isBusy}
                      onClick={() => void handleCastVote()}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {txRunner.isBusy
                        ? "Submitting Vote..."
                        : "Confirm & Sign Vote"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <TransactionStatusPanel
                    phase={txRunner.phase}
                    pendingHash={txRunner.pendingHash}
                    receipt={txRunner.receipt}
                    errorMessage={txRunner.errorMessage}
                  />
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to={`/results?election=${activeElection.id}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                    >
                      View Updated Results
                    </Link>
                    <Link
                      to="/activity"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      Inspect My Activity
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
