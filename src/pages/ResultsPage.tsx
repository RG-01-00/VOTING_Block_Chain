import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { isAddress } from "ethers";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Search } from "lucide-react";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useTheme } from "../context/ThemeContext";
import { lookupVoterChoice } from "../services/voting";
import { BackButton } from "../components/common/BackButton";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  ElectionStateText,
  EmptyState,
  ErrorBanner,
} from "../components/common/FeedbackPrimitives";
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from "../components/common/MotionPrimitives";
import {
  formatTimestamp,
  getStoredElectionLabel,
  parseBlockchainError,
} from "../utils/format";

const CHART_COLORS = [
  "#2563EB",
  "#3B82F6",
  "#0EA5E9",
  "#6366F1",
  "#14B8A6",
  "#F59E0B",
];

export function ResultsPage({ data }: { data: VoteChainOverviewState }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { theme } = useTheme();
  const isLight = theme === "light";

  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    chainId,
    readProvider,
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();

  const requestedId = Number(searchParams.get("election"));
  const [selectedId, setSelectedId] = useState<number | null>(
    requestedId || null
  );

  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    identity: string;
    hasVoted: boolean;
    candidateId: number;
  } | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    if (requestedId && data.elections.some((e) => e.id === requestedId)) {
      setSelectedId(requestedId);
    } else if (!selectedId && data.elections.length > 0) {
      setSelectedId(data.elections[0].id);
    }
  }, [data.elections, requestedId, selectedId]);

  const selectedElection = useMemo(
    () => data.elections.find((e) => e.id === selectedId) ?? null,
    [data.elections, selectedId]
  );

  const chartData = useMemo(() => {
    if (!selectedElection) return [];
    return selectedElection.candidates.map((c) => {
      const share =
        selectedElection.totalVotes > 0
          ? Number(((c.voteCount / selectedElection.totalVotes) * 100).toFixed(1))
          : 0;
      return {
        id: c.id,
        name: c.name,
        votes: c.voteCount,
        share,
      };
    });
  }, [selectedElection]);

  const handleVoterLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedElection || !readProvider) return;
    const trimmed = lookupQuery.trim();
    if (!trimmed) {
      setLookupError("Enter a Student ID (e.g. STU-2026-0412).");
      return;
    }

    const mappedWallet = data.walletByStudentId[trimmed.toUpperCase()];
    const targetAddress = mappedWallet || (isAddress(trimmed) ? trimmed : "");

    if (!targetAddress) {
      setLookupResult(null);
      setLookupError(`No registered student found for "${trimmed}".`);
      return;
    }

    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await lookupVoterChoice(
        readProvider,
        selectedElection.id,
        targetAddress
      );
      setLookupResult({
        identity: mappedWallet
          ? trimmed.toUpperCase()
          : data.resolveIdentity(targetAddress),
        hasVoted: res.hasVoted,
        candidateId: res.candidateId,
      });
    } catch (err) {
      setLookupError(parseBlockchainError(err));
      setLookupResult(null);
    } finally {
      setLookupLoading(false);
    }
  };

  const chartGridColor = isLight
    ? "rgba(148,163,184,0.28)"
    : "rgba(148,163,184,0.12)";
  const chartAxisColor = isLight ? "#475569" : "#94A3B8";
  const tooltipStyle = isLight
    ? {
        backgroundColor: "#FFFFFF",
        border: "1px solid #E2E8F0",
        borderRadius: "8px",
        color: "#0F172A",
        fontSize: "12px",
      }
    : {
        backgroundColor: "#080D1A",
        border: "1px solid #1E293B",
        borderRadius: "8px",
        color: "#F1F5F9",
        fontSize: "12px",
      };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/elections" label="Back" />
      </div>

      <RevealSection className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80">
        <div className="space-y-2">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            On-Chain Analytics
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
            Results & Analytics
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Real-time candidate vote totals and Student ID verification directly from the ledger.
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
      ) : data.loading ? (
        <CardSkeletonGrid count={3} />
      ) : data.elections.length === 0 ? (
        <EmptyState
          title="No elections available to analyze"
          description="Results and turnout charts will populate automatically once an election is created on-chain."
        />
      ) : (
        <>
          {/* Election Selector */}
          <div className="flex flex-wrap gap-2">
            {data.elections.map((election) => (
              <button
                key={election.id}
                type="button"
                onClick={() => {
                  setSelectedId(election.id);
                  setLookupResult(null);
                  setLookupError(null);
                  setSearchParams({ election: String(election.id) });
                }}
                className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
                  election.id === selectedElection?.id
                    ? "border-blue-500 bg-blue-50 text-blue-950 dark:bg-[#101C36] dark:text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  #{election.id}
                </span>{" "}
                {election.title}
              </button>
            ))}
          </div>

          {selectedElection && (
            <div className="space-y-8">
              {/* Summary Strip */}
              <RevealSection className="grid gap-4 rounded-xl border border-slate-200 bg-white/95 p-6 shadow-xs sm:grid-cols-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Effective State
                  </p>
                  <ElectionStateText
                    state={selectedElection.state.effectiveStatus}
                  />
                  <p className="text-[11px] text-slate-500">
                    {getStoredElectionLabel(selectedElection.state.storedStatus)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Total Votes Cast
                  </p>
                  <p className="font-mono text-2xl font-semibold text-slate-950 dark:text-white tabular-nums">
                    {selectedElection.totalVotes}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Turnout vs Approved
                  </p>
                  <p className="font-mono text-2xl font-semibold text-slate-950 dark:text-white tabular-nums">
                    {data.approvedCount > 0
                      ? `${Math.min(
                          100,
                          Math.round(
                            (selectedElection.totalVotes / data.approvedCount) *
                              100
                          )
                        )}%`
                      : "—"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Scheduled End
                  </p>
                  <p className="font-mono text-xs text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatTimestamp(selectedElection.endTime)}
                  </p>
                </div>
              </RevealSection>

              {selectedElection.state.activePastEndTime && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/15 dark:text-amber-200">
                  Voting window ended — awaiting administrator finalization.
                </div>
              )}

              {/* Charts Grid */}
              {selectedElection.candidates.length === 0 ? (
                <EmptyState
                  title="No approved candidates registered for this election"
                  description="Vote distribution charts will render once candidates are approved."
                />
              ) : (
                <StaggerGrid className="grid gap-6 lg:grid-cols-12">
                  <StaggerItem className="lg:col-span-7">
                  <div className="h-full rounded-xl border border-slate-200 bg-white/95 p-6 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                    <h2 className="mb-4 text-sm font-semibold text-slate-950 dark:text-slate-100">
                      Votes by Candidate
                    </h2>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={chartData}
                          margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={chartGridColor}
                          />
                          <XAxis
                            dataKey="name"
                            stroke={chartAxisColor}
                            fontSize={12}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            stroke={chartAxisColor}
                            fontSize={12}
                            tickLine={false}
                          />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar dataKey="votes" radius={[6, 6, 0, 0]}>
                            {chartData.map((_, index) => (
                              <Cell
                                key={`bar-${index}`}
                                fill={
                                  CHART_COLORS[index % CHART_COLORS.length]
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  </StaggerItem>

                  <StaggerItem className="lg:col-span-5">
                  <div className="h-full rounded-xl border border-slate-200 bg-white/95 p-6 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                    <h2 className="mb-4 text-sm font-semibold text-slate-950 dark:text-slate-100">
                      Vote Share Distribution
                    </h2>
                    {selectedElection.totalVotes === 0 ? (
                      <div className="flex h-72 items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
                        No votes cast yet.
                      </div>
                    ) : (
                      <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartData}
                              dataKey="votes"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={58}
                              outerRadius={92}
                              paddingAngle={3}
                            >
                              {chartData.map((_, index) => (
                                <Cell
                                  key={`pie-${index}`}
                                  fill={
                                    CHART_COLORS[index % CHART_COLORS.length]
                                  }
                                />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                  </StaggerItem>
                </StaggerGrid>
              )}

              {/* Tabular Results Breakdown */}
              <RevealSection className="overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800/80">
                  <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                    Candidate Tally Table
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-transparent dark:text-slate-400">
                      <tr>
                        <th className="px-6 py-3 font-medium">ID</th>
                        <th className="px-6 py-3 font-medium">Candidate</th>
                        <th className="px-6 py-3 font-medium">Platform</th>
                        <th className="px-6 py-3 text-right font-medium">
                          Votes
                        </th>
                        <th className="px-6 py-3 text-right font-medium">
                          Share
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                      {selectedElection.candidates.map((cand) => {
                        const pct =
                          selectedElection.totalVotes > 0
                            ? (
                                (cand.voteCount / selectedElection.totalVotes) *
                                100
                              ).toFixed(1)
                            : "0.0";
                        return (
                          <tr
                            key={cand.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="px-6 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              #{cand.id}
                            </td>
                            <td className="px-6 py-3.5 font-medium text-slate-950 dark:text-slate-100">
                              {cand.name}
                            </td>
                            <td className="px-6 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                              {cand.description}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono text-slate-950 dark:text-slate-100 tabular-nums">
                              {cand.voteCount}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                              {pct}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </RevealSection>

              {/* Public On-Chain Ballot Verification Lookup */}
              <RevealSection className="rounded-xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                    Public Voter Verification Lookup
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Verify whether a Student ID voted and which candidate was recorded on-chain.
                  </p>
                </div>

                <form
                  onSubmit={(e) => void handleVoterLookup(e)}
                  className="flex flex-col gap-3 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={lookupQuery}
                      onChange={(e) => setLookupQuery(e.target.value)}
                      placeholder="Enter Student ID (e.g. STU-2026-0412)"
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pr-4 pl-10 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap"
                  >
                    {lookupLoading ? "Checking..." : "Verify Student ID"}
                  </button>
                </form>

                {lookupError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {lookupError}
                  </p>
                )}

                {lookupResult && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 font-mono tabular-nums dark:border-slate-800 dark:bg-[#070B17] dark:text-slate-300">
                    {lookupResult.identity}:{" "}
                    {lookupResult.hasVoted ? (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Voted for Candidate #{lookupResult.candidateId}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        Has not voted in Election #{selectedElection.id}
                      </span>
                    )}
                  </div>
                )}
              </RevealSection>
            </div>
          )}
        </>
      )}
    </div>
  );
}
