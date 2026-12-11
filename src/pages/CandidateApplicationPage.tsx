import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Award } from "lucide-react";
import {
  CandidateApplicationStatus,
  ElectionStatus,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { BackButton } from "../components/common/BackButton";
import { CandidateApplicationForm } from "../components/elections/CandidateApplicationForm";
import {
  CandidateApplicationStatusText,
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
} from "../components/common/FeedbackPrimitives";
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from "../components/common/MotionPrimitives";
import { formatTimestamp } from "../utils/format";

export function CandidateApplicationPage({
  data,
}: {
  data: VoteChainOverviewState;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    chainId,
    isWrongNetwork,
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();

  const openForApplications = useMemo(
    () => data.elections.filter((e) => e.status === ElectionStatus.Created),
    [data.elections]
  );

  const requestedId = Number(searchParams.get("election"));
  const [selectedElectionId, setSelectedElectionId] = useState<number | null>(
    requestedId || null
  );

  useEffect(() => {
    if (requestedId && openForApplications.some((e) => e.id === requestedId)) {
      setSelectedElectionId(requestedId);
    } else if (
      (!selectedElectionId ||
        !openForApplications.some((e) => e.id === selectedElectionId)) &&
      openForApplications.length > 0
    ) {
      setSelectedElectionId(openForApplications[0].id);
    }
  }, [openForApplications, requestedId, selectedElectionId]);

  const selectedElection = useMemo(
    () =>
      openForApplications.find((e) => e.id === selectedElectionId) ?? null,
    [openForApplications, selectedElectionId]
  );

  const allWalletApplications = useMemo(() => {
    return Object.values(data.walletCandidateApps).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  }, [data.walletCandidateApps]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/elections" label="Back" />
      </div>

      <RevealSection className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800/80">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
          <Award className="h-4 w-4" />
          <span>Candidacy Onboarding</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
          Candidate Applications
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Approved students can apply for elections currently open for candidates before voting is published.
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
        <EmptyState
          title="Administrators Cannot Apply as Candidates"
          description="Administrator wallets oversee elections, view candidates, and review student submissions. Candidate applications are reserved for approved students."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/admin?tab=applications"
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Review Candidate Applications
              </Link>
              <Link
                to="/elections"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
              >
                View Elections & Candidates
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-8">
          {openForApplications.length === 0 ? (
            <EmptyState
              title="No elections currently open for candidate applications"
              description="Candidate applications are accepted before an election is published by an administrator."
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
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Elections Accepting Applications ({openForApplications.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {openForApplications.map((election) => {
                    const isSelected = election.id === selectedElection?.id;
                    const app = data.walletCandidateApps[election.id];
                    return (
                      <button
                        key={election.id}
                        type="button"
                        onClick={() => {
                          setSelectedElectionId(election.id);
                          setSearchParams({ election: String(election.id) });
                        }}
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
                        {app && app.status !== CandidateApplicationStatus.None && (
                          <span className="ml-2 text-blue-600 dark:text-blue-400">
                            ·{" "}
                            {app.status === CandidateApplicationStatus.Pending
                              ? "Pending"
                              : app.status === CandidateApplicationStatus.Approved
                              ? "Approved"
                              : "Rejected"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedElection && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
                  <CandidateApplicationForm
                    election={selectedElection}
                    isCurrentRegistered={data.isCurrentRegistered}
                    currentStudent={data.currentStudent}
                    existingApplication={
                      data.walletCandidateApps[selectedElection.id]
                    }
                    isAdmin={data.isAdmin}
                    onSubmitted={data.reload}
                  />
                </div>
              )}
            </div>
          )}

          {/* Wallet's Submitted Candidate Applications Across All Elections */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              My Candidate Applications ({allWalletApplications.length})
            </h2>

            {allWalletApplications.length === 0 ? (
              <EmptyState
                title="No candidate applications submitted yet"
                description="When you apply to run in an election, its review status will appear here."
              />
            ) : (
              <StaggerGrid className="grid gap-4 sm:grid-cols-2">
                {allWalletApplications.map((app) => {
                  const election = data.elections.find(
                    (e) => e.id === app.electionId
                  );
                  return (
                    <StaggerItem key={`${app.electionId}-${app.applicant}`}>
                      <div className="h-full rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs space-y-3 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            Election #{app.electionId}
                          </span>
                          <CandidateApplicationStatusText status={app.status} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                            {election ? election.title : `Election #${app.electionId}`}
                          </p>
                          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                            Ballot Name: {app.name}
                          </p>
                          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {app.description}
                          </p>
                        </div>
                        <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[11px] text-slate-500 dark:border-slate-800/70">
                          <span className="font-mono tabular-nums">
                            Updated {formatTimestamp(app.updatedAt)}
                          </span>
                          <Link
                            to={`/elections/${app.electionId}`}
                            className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            View Election
                          </Link>
                        </div>
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
