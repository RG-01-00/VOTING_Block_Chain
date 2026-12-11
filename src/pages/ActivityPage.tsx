import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, ExternalLink, Wallet } from "lucide-react";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useToast } from "../context/ToastContext";
import { fetchRegistryEvents } from "../services/registry";
import { fetchVotingEvents } from "../services/voting";
import type { OnChainActivityItem } from "../types/votechain";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
} from "../components/common/FeedbackPrimitives";
import {
  formatTimestamp,
  getExplorerTxUrl,
  parseBlockchainError,
  shortenAddress,
  shortenHash,
} from "../utils/format";

export function ActivityPage({ data }: { data: VoteChainOverviewState }) {
  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    isWrongNetwork,
    walletAddress,
    chainId,
    readProvider,
    connectWallet,
    switchToExpectedNetwork,
    triggerRefresh,
    refreshCounter,
  } = useBlockchain();
  const { pushToast } = useToast();

  const [events, setEvents] = useState<OnChainActivityItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadWalletEvents = async () => {
      if (!isConfigured || !readProvider || !walletAddress) {
        setEvents([]);
        return;
      }
      setLoadingEvents(true);
      setEventsError(null);
      try {
        const [regEvents, voteEvents] = await Promise.all([
          fetchRegistryEvents(readProvider, walletAddress),
          fetchVotingEvents(readProvider, {
            voterFilter: walletAddress,
            includeAdminEvents: data.isAdmin,
          }),
        ]);
        if (cancelled) return;
        const combined = [...regEvents, ...voteEvents].sort(
          (a, b) => b.blockNumber - a.blockNumber || b.timestamp - a.timestamp
        );
        setEvents(combined);
      } catch (err) {
        if (!cancelled) setEventsError(parseBlockchainError(err));
      } finally {
        if (!cancelled) setLoadingEvents(false);
      }
    };
    void loadWalletEvents();
    return () => {
      cancelled = true;
    };
  }, [
    isConfigured,
    readProvider,
    walletAddress,
    data.isAdmin,
    refreshCounter,
  ]);

  const participatedElections = useMemo(
    () =>
      data.elections.filter((e) => data.walletVotes[e.id]?.hasVoted),
    [data.elections, data.walletVotes]
  );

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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2 border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-blue-400">
          Verifiable Receipts
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">
          My On-Chain Activity
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Wallet-specific registration events, ballot receipts, and verifiable blockchain transactions queried directly from contract event logs.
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
          title="Connect MetaMask to Inspect Your Activity"
          description="Connect your student wallet to query your registration history, cast votes, and transaction hashes from the blockchain."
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
      ) : (
        <div className="space-y-8">
          {/* Wallet Summary */}
          <div className="grid gap-4 rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 sm:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Connected Address</p>
              <p className="font-mono text-sm text-slate-100 tabular-nums">
                {shortenAddress(walletAddress, 6)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Registration Status</p>
              {data.currentStudent ? (
                <RegistrationStatusText status={data.currentStudent.status} />
              ) : (
                <span className="text-xs text-slate-400">Not Registered</span>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Elections Participated</p>
              <p className="font-mono text-xl font-semibold text-white tabular-nums">
                {participatedElections.length}
              </p>
            </div>
          </div>

          {/* Participated Elections */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-100">
              Recorded Ballots
            </h2>
            {participatedElections.length === 0 ? (
              <EmptyState
                title="No votes recorded for this wallet"
                description="Once you cast a ballot in an active election, your verified candidate selection will appear here."
                action={
                  <Link
                    to="/vote"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                  >
                    Open Voting Booth
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {participatedElections.map((election) => {
                  const candId = data.walletVotes[election.id]?.candidateId;
                  const candidate = election.candidates.find(
                    (c) => c.id === candId
                  );
                  return (
                    <div
                      key={election.id}
                      className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-5 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                        <span>Election #{election.id}</span>
                        <Link
                          to={`/results?election=${election.id}`}
                          className="text-blue-400 hover:text-blue-300 font-sans"
                        >
                          View Results
                        </Link>
                      </div>
                      <p className="text-base font-semibold text-slate-100">
                        {election.title}
                      </p>
                      <p className="text-xs text-emerald-400">
                        Voted for:{" "}
                        {candidate
                          ? `${candidate.name} (Candidate #${candId})`
                          : `Candidate #${candId}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Event Log Table */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-100">
              Blockchain Event Receipts ({events.length})
            </h2>
            {eventsError ? (
              <ErrorBanner message={eventsError} />
            ) : loadingEvents ? (
              <CardSkeletonGrid count={1} />
            ) : events.length === 0 ? (
              <EmptyState
                title="No contract events found for this wallet"
                description="Events emitted by StudentRegistry and Voting for this address will appear here automatically."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-800/80 bg-[#0B1120]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800/80 text-xs text-slate-400">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Event</th>
                        <th className="px-5 py-3.5 font-medium">Details</th>
                        <th className="px-5 py-3.5 font-medium">Block</th>
                        <th className="px-5 py-3.5 font-medium">Timestamp</th>
                        <th className="px-5 py-3.5 text-right font-medium">
                          Transaction
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {events.map((ev) => {
                        const explorerUrl = getExplorerTxUrl(
                          chainId,
                          ev.txHash
                        );
                        return (
                          <tr
                            key={ev.id}
                            className="hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="px-5 py-3.5 font-mono text-xs font-medium text-blue-400">
                              {ev.eventName}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-200">
                              {ev.summary}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                              #{ev.blockNumber}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                              {formatTimestamp(ev.timestamp)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
                                <span>{shortenHash(ev.txHash, 5)}</span>
                                <button
                                  type="button"
                                  onClick={() => void copyTxHash(ev.txHash)}
                                  aria-label="Copy transaction hash"
                                  className="text-slate-400 hover:text-white"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                {explorerUrl && (
                                  <a
                                    href={explorerUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="View on block explorer"
                                    className="text-blue-400 hover:text-blue-300"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
