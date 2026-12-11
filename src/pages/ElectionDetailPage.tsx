import { Link, useParams } from "react-router-dom";
import { ArrowRight, Award, BarChart3, Calendar, Vote } from "lucide-react";
import {
  EffectiveElectionState,
  ElectionStatus,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { BackButton } from "../components/common/BackButton";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  ElectionStateText,
  EmptyState,
  ErrorBanner,
} from "../components/common/FeedbackPrimitives";
import {
  formatTimestamp,
  getStoredElectionLabel,
} from "../utils/format";

export function ElectionDetailPage({ data }: { data: VoteChainOverviewState }) {
  const { id } = useParams<{ id: string }>();
  const electionId = Number(id);
  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    chainId,
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();

  const election = data.elections.find((e) => e.id === electionId);
  const walletVote = election ? data.walletVotes[election.id] : undefined;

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
              {election.state.activePastEndTime && (
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Scheduled end time elapsed — awaiting admin finalization
                </span>
              )}
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
                {election.title}
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {election.description}
              </p>
            </div>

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
              {election.state.effectiveStatus === EffectiveElectionState.Open &&
                !walletVote?.hasVoted && (
                  <Link
                    to={`/vote?election=${election.id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                  >
                    Proceed to Voting Booth
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              {election.status === ElectionStatus.Created &&
                data.isCurrentRegistered && (
                  <Link
                    to={`/apply?election=${election.id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Apply as Candidate
                  </Link>
                )}
              <Link
                to={`/results?election=${election.id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                View Live Analytics
              </Link>
              {walletVote?.hasVoted && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Your wallet voted for Candidate #{walletVote.candidateId}
                </span>
              )}
            </div>
          </div>

          {/* Official Candidates List */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                Official Approved Candidates ({election.candidates.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Only administrator-approved candidates appear on the official ballot.
              </p>
            </div>

            {election.candidates.length === 0 ? (
              <EmptyState
                title="No approved candidates yet"
                description="Approved candidate applications and administrator-added candidates for this election will appear here once finalized."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {election.candidates.map((candidate) => {
                  const pct =
                    election.totalVotes > 0
                      ? ((candidate.voteCount / election.totalVotes) * 100).toFixed(1)
                      : "0.0";
                  const isUserPick =
                    walletVote?.hasVoted && walletVote.candidateId === candidate.id;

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
                          <span className="font-mono text-xs text-blue-600 dark:text-blue-400 tabular-nums">
                            Candidate #{candidate.id}
                          </span>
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
            )}
          </div>
        </>
      )}
    </div>
  );
}
