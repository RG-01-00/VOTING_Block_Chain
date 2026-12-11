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
import { lookupVoterChoice } from "../services/voting";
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
  parseBlockchainError,
  shortenAddress,
} from "../utils/format";

const CHART_COLORS = [
  "#3B82F6",
  "#60A5FA",
  "#1D4ED8",
  "#38BDF8",
  "#818CF8",
  "#2DD4BF",
];

export function ResultsPage({ data }: { data: VoteChainOverviewState }) {
  const [searchParams, setSearchParams] = useSearchParams();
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

  const [lookupAddress, setLookupAddress] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    address: string;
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
    if (!isAddress(lookupAddress.trim())) {
      setLookupError("Enter a valid Ethereum wallet address.");
      return;
    }

    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await lookupVoterChoice(
        readProvider,
        selectedElection.id,
        lookupAddress.trim()
      );
      setLookupResult({
        address: lookupAddress.trim(),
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-medium text-blue-400">
            On-Chain Analytics
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-100">
            Results & Analytics
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
            Real-time candidate vote totals and public voter verification computed directly from <code className="font-mono text-slate-300">Voting.sol</code>.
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
                    ? "border-blue-500 bg-[#101C36] text-white"
                    : "border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700"
                }`}
              >
                <span className="font-mono text-slate-400 tabular-nums">
                  #{election.id}
                </span>{" "}
                {election.title}
              </button>
            ))}
          </div>

          {selectedElection && (
            <div className="space-y-8">
              {/* Summary Strip */}
              <div className="grid gap-4 rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 sm:grid-cols-4">
                <div className="space-y-1">
                  <p className="text-xs text-slate-400">Effective State</p>
                  <ElectionStateText
                    state={selectedElection.state.effectiveStatus}
                  />
                  <p className="text-[11px] text-slate-500">
                    Stored:{" "}
                    {getStoredElectionLabel(selectedElection.state.storedStatus)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-400">Total Votes Cast</p>
                  <p className="font-mono text-2xl font-semibold text-white tabular-nums">
                    {selectedElection.totalVotes}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-400">Turnout vs Approved</p>
                  <p className="font-mono text-2xl font-semibold text-white tabular-nums">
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
                  <p className="text-xs text-slate-400">Scheduled End</p>
                  <p className="font-mono text-xs text-slate-200 tabular-nums">
                    {formatTimestamp(selectedElection.endTime)}
                  </p>
                </div>
              </div>

              {selectedElection.state.activePastEndTime && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 px-5 py-3.5 text-xs text-amber-200">
                  Note: This election is still marked <strong>Active</strong> in contract storage, but its scheduled end timestamp has passed. Voting is closed on-chain while awaiting administrator finalization.
                </div>
              )}

              {/* Charts Grid */}
              {selectedElection.candidates.length === 0 ? (
                <EmptyState
                  title="No candidates registered for this election"
                  description="Vote distribution charts will render once candidates are added."
                />
              ) : (
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 lg:col-span-7">
                    <h2 className="mb-4 text-sm font-semibold text-slate-100">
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
                            stroke="rgba(148,163,184,0.12)"
                          />
                          <XAxis
                            dataKey="name"
                            stroke="#94A3B8"
                            fontSize={12}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            stroke="#94A3B8"
                            fontSize={12}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#080D1A",
                              border: "1px solid #1E293B",
                              borderRadius: "8px",
                              color: "#F1F5F9",
                              fontSize: "12px",
                            }}
                          />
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

                  <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 lg:col-span-5">
                    <h2 className="mb-4 text-sm font-semibold text-slate-100">
                      Vote Share Distribution
                    </h2>
                    {selectedElection.totalVotes === 0 ? (
                      <div className="flex h-72 items-center justify-center text-center text-xs text-slate-400">
                        No votes have been cast in this election yet.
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
                            <Tooltip
                              contentStyle={{
                                backgroundColor: "#080D1A",
                                border: "1px solid #1E293B",
                                borderRadius: "8px",
                                color: "#F1F5F9",
                                fontSize: "12px",
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tabular Results Breakdown */}
              <div className="overflow-hidden rounded-xl border border-slate-800/80 bg-[#0B1120]">
                <div className="border-b border-slate-800/80 px-6 py-4">
                  <h2 className="text-sm font-semibold text-slate-100">
                    Candidate Tally Table
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800/80 text-xs text-slate-400">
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
                    <tbody className="divide-y divide-slate-800/70">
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
                            className="hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="px-6 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                              #{cand.id}
                            </td>
                            <td className="px-6 py-3.5 font-medium text-slate-100">
                              {cand.name}
                            </td>
                            <td className="px-6 py-3.5 text-xs text-slate-400">
                              {cand.description}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono text-slate-100 tabular-nums">
                              {cand.voteCount}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-300 tabular-nums">
                              {pct}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Public On-Chain Ballot Verification Lookup */}
              <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-slate-100">
                    Public Voter Verification Lookup
                  </h2>
                  <p className="text-xs text-slate-400">
                    Because VoteChain ballots are publicly verifiable (non-anonymous), anyone can verify whether an address voted and which candidate ID was recorded on-chain.
                  </p>
                </div>

                <form
                  onSubmit={(e) => void handleVoterLookup(e)}
                  className="flex flex-col gap-3 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={lookupAddress}
                      onChange={(e) => setLookupAddress(e.target.value)}
                      placeholder="Enter student wallet address (0x...)"
                      className="w-full rounded-lg border border-slate-800 bg-[#060A15] py-2.5 pr-4 pl-10 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap"
                  >
                    {lookupLoading ? "Checking..." : "Verify Address"}
                  </button>
                </form>

                {lookupError && (
                  <p className="text-xs text-rose-400">{lookupError}</p>
                )}

                {lookupResult && (
                  <div className="rounded-lg border border-slate-800 bg-[#070B17] px-4 py-3 text-xs text-slate-300 font-mono tabular-nums">
                    {shortenAddress(lookupResult.address, 6)}:{" "}
                    {lookupResult.hasVoted ? (
                      <span className="text-emerald-400">
                        Voted for Candidate #{lookupResult.candidateId}
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Has not voted in Election #{selectedElection.id}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
