import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, ExternalLink, Wallet } from "lucide-react";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useToast } from "../context/ToastContext";
import { fetchRegistryEvents } from "../services/registry";
import { fetchVotingEvents } from "../services/voting";
import type { OnChainActivityItem } from "../types/votechain";
import { BackButton } from "../components/common/BackButton";
import {
  CandidateApplicationStatusText,
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
} from "../components/common/FeedbackPrimitives";
import {
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from "../components/common/MotionPrimitives";
import {
  formatTimestamp,
  getExplorerTxUrl,
  parseBlockchainError,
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

  const directoryKey = Object.keys(data.studentIdByWallet).length;

  // Strictly scoped to the connected wallet's own registration, candidate applications, and vote transactions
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
          fetchRegistryEvents(readProvider, walletAddress, {
            skipVerification: true,
            studentIdByWallet: data.studentIdByWallet,
          }),
          fetchVotingEvents(readProvider, {
            voterFilter: walletAddress,
            applicantFilter: walletAddress,
            includeAdminEvents: false,
            skipVerification: true,
            studentIdByWallet: data.studentIdByWallet,
            adminAddresses: [data.registryAdmin, data.votingAdmin],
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConfigured, readProvider, walletAddress, refreshCounter, directoryKey]);

  const participatedElections = useMemo(
    () => data.elections.filter((e) => data.walletVotes[e.id]?.hasVoted),
    [data.elections, data.walletVotes]
  );

  const walletApplications = useMemo(
    () =>
      Object.values(data.walletCandidateApps).sort(
        (a, b) => b.updatedAt - a.updatedAt
      ),
    [data.walletCandidateApps]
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
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label="Back" />
      </div>

      <RevealSection className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800/80">
        <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
          Personal Verifiable Receipts
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
          My On-Chain Activity
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Your registration history, candidate applications, ballot receipts, and transaction hashes.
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
          title="Connect MetaMask to Inspect Your Activity"
          description="Connect your wallet to inspect your personal registration status, candidate applications, cast votes, and transaction hashes."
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
          {/* Identity & Role Summary */}
          <RevealSection className="grid gap-4 rounded-xl border border-slate-200 bg-white/95 p-6 shadow-xs sm:grid-cols-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Identity / Student ID
              </p>
              <p className="font-mono text-sm text-slate-900 dark:text-slate-100 tabular-nums">
                {data.resolveIdentity(walletAddress)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Account Role
              </p>
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                {data.userRole}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Student Registration
              </p>
              {data.currentStudent ? (
                <RegistrationStatusText status={data.currentStudent.status} />
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Not Registered
                </span>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Votes Cast
              </p>
              <p className="font-mono text-xl font-semibold text-slate-950 dark:text-white tabular-nums">
                {participatedElections.length}
              </p>
            </div>
          </RevealSection>

          {/* Wallet Candidate Applications */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
              My Candidate Applications ({walletApplications.length})
            </h2>
            {walletApplications.length === 0 ? (
              <EmptyState
                title="No candidate applications submitted"
                description="Approved students who apply to stand as candidates in upcoming elections will see their application status here."
                action={
                  data.isCurrentRegistered ? (
                    <Link
                      to="/apply"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Open Candidate Applications
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <StaggerGrid className="grid gap-4 sm:grid-cols-2">
                {walletApplications.map((app) => {
                  const election = data.elections.find(
                    (e) => e.id === app.electionId
                  );
                  return (
                    <StaggerItem key={`${app.electionId}-${app.applicant}`}>
                      <div className="h-full rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs space-y-2 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            Election #{app.electionId}
                          </span>
                          <CandidateApplicationStatusText status={app.status} />
                        </div>
                        <p className="text-base font-semibold text-slate-950 dark:text-slate-100">
                          {election ? election.title : `Election #${app.electionId}`}
                        </p>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          Ballot Name: <strong>{app.name}</strong>
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {app.description}
                        </p>
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            )}
          </div>

          {/* Participated Elections */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
              My Recorded Ballots ({participatedElections.length})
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
              <StaggerGrid className="grid gap-4 sm:grid-cols-2">
                {participatedElections.map((election) => {
                  const candId = data.walletVotes[election.id]?.candidateId;
                  const candidate = election.candidates.find(
                    (c) => c.id === candId
                  );
                  return (
                    <StaggerItem key={election.id}>
                      <div className="h-full rounded-xl border border-slate-200 bg-white/95 p-5 shadow-xs space-y-2 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>Election #{election.id}</span>
                          <Link
                            to={`/results?election=${election.id}`}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-sans"
                          >
                            View Results
                          </Link>
                        </div>
                        <p className="text-base font-semibold text-slate-950 dark:text-slate-100">
                          {election.title}
                        </p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400">
                          Voted for:{" "}
                          {candidate
                            ? `${candidate.name} (Candidate #${candId})`
                            : `Candidate #${candId}`}
                        </p>
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            )}
          </div>

          {/* Personal Transaction Receipts Table */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
              My Transaction Receipts ({events.length})
            </h2>
            {eventsError ? (
              <ErrorBanner message={eventsError} />
            ) : loadingEvents ? (
              <CardSkeletonGrid count={1} />
            ) : events.length === 0 ? (
              <EmptyState
                title="No personal transactions found for this wallet"
                description="Your registration requests, candidate applications, and cast votes will appear here with verifiable transaction hashes."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-transparent dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Action</th>
                        <th className="px-5 py-3.5 font-medium">Details</th>
                        <th className="px-5 py-3.5 font-medium">Block</th>
                        <th className="px-5 py-3.5 font-medium">Timestamp</th>
                        <th className="px-5 py-3.5 text-right font-medium">
                          Transaction
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                      {events.map((ev) => {
                        const explorerUrl = getExplorerTxUrl(
                          chainId,
                          ev.txHash
                        );
                        return (
                          <tr
                            key={ev.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="px-5 py-3.5 font-mono text-xs font-medium text-blue-600 dark:text-blue-400">
                              {ev.eventName}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-800 dark:text-slate-200">
                              {ev.summary}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              #{ev.blockNumber}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatTimestamp(ev.timestamp)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                                <span>{shortenHash(ev.txHash, 5)}</span>
                                <button
                                  type="button"
                                  onClick={() => void copyTxHash(ev.txHash)}
                                  aria-label="Copy transaction hash"
                                  className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                {explorerUrl && (
                                  <a
                                    href={explorerUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="View on block explorer"
                                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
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
