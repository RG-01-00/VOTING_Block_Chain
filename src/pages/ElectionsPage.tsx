import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  EffectiveElectionState,
  type ElectionRecord,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { ElectionCard } from "../components/elections/ElectionCard";
import { CandidateApplicationModal } from "../components/elections/CandidateApplicationModal";
import { BackButton } from "../components/common/BackButton";
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from "../components/common/MotionPrimitives";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
} from "../components/common/FeedbackPrimitives";

type FilterValue =
  | "all"
  | "open"
  | "scheduled"
  | "draft"
  | "expired"
  | "ended";

const FILTERS: { key: FilterValue; label: string }[] = [
  { key: "all", label: "All Elections" },
  { key: "open", label: "Active" },
  { key: "scheduled", label: "Upcoming" },
  { key: "draft", label: "Open for Candidates" },
  { key: "expired", label: "Expired" },
  { key: "ended", label: "Completed" },
];

export function ElectionsPage({ data }: { data: VoteChainOverviewState }) {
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
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterValue>("all");
  const [applyModalElection, setApplyModalElection] =
    useState<ElectionRecord | null>(null);

  const filteredElections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.elections.filter((election) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "open" &&
          election.state.effectiveStatus === EffectiveElectionState.Open) ||
        (statusFilter === "scheduled" &&
          election.state.effectiveStatus === EffectiveElectionState.Scheduled) ||
        (statusFilter === "draft" &&
          election.state.effectiveStatus === EffectiveElectionState.Created) ||
        (statusFilter === "expired" &&
          election.state.effectiveStatus === EffectiveElectionState.Expired) ||
        (statusFilter === "ended" &&
          election.state.effectiveStatus === EffectiveElectionState.Ended);

      if (!matchesStatus) return false;
      if (!q) return true;

      const candidateMatch = election.candidates.some(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
      return (
        election.title.toLowerCase().includes(q) ||
        election.description.toLowerCase().includes(q) ||
        String(election.id) === q ||
        candidateMatch
      );
    });
  }, [data.elections, searchQuery, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label="Back" />
      </div>

      <RevealSection className="flex flex-col gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80">
        <div className="space-y-2">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Election Directory
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
            Explore Elections
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Select any election to view candidates, apply, vote, or inspect live results.
          </p>
        </div>
        <div className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          {data.elections.length} total on-chain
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
      ) : (
        <>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search elections, candidates, or ID..."
                aria-label="Search elections"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div
              role="group"
              aria-label="Filter elections by status"
              className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800/80 dark:bg-[#090E1B]"
            >
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    statusFilter === f.key
                      ? "bg-[#2563EB] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {data.loading ? (
            <CardSkeletonGrid count={6} />
          ) : filteredElections.length === 0 ? (
            <EmptyState
              title="No matching elections found"
              description={
                data.elections.length === 0
                  ? "No elections created yet."
                  : "Adjust your search or status filter."
              }
              action={
                data.elections.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Reset Filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <StaggerGrid className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredElections.map((election) => (
                <StaggerItem key={election.id} className="flex">
                  <div className="flex-1 flex flex-col">
                    <ElectionCard
                      election={election}
                      isAdmin={data.isAdmin}
                      walletVotedCandidateId={
                        data.walletVotes[election.id]?.candidateId
                      }
                      candidateApplication={data.walletCandidateApps[election.id]}
                      onApplyAsCandidate={(target) =>
                        setApplyModalElection(target)
                      }
                    />
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </>
      )}

      <CandidateApplicationModal
        election={applyModalElection}
        isOpen={Boolean(applyModalElection)}
        onClose={() => setApplyModalElection(null)}
        isCurrentRegistered={data.isCurrentRegistered}
        currentStudent={data.currentStudent}
        existingApplication={
          applyModalElection
            ? data.walletCandidateApps[applyModalElection.id]
            : undefined
        }
        isAdmin={data.isAdmin}
        onSubmitted={data.reload}
      />
    </div>
  );
}
