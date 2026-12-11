import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileCheck2,
  Shield,
  UserCheck,
  Vote,
} from "lucide-react";
import { EffectiveElectionState } from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { HeroFilamentVisual } from "../components/dashboard/HeroFilamentVisual";
import { ElectionCard } from "../components/elections/ElectionCard";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
} from "../components/common/FeedbackPrimitives";
import { formatTimestamp, shortenAddress, shortenHash } from "../utils/format";

interface OverviewPageProps {
  data: VoteChainOverviewState;
}

export function OverviewPage({ data }: OverviewPageProps) {
  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    chainId,
    walletAddress,
    connectWallet,
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();

  const openElections = data.elections.filter(
    (e) => e.state.effectiveStatus === EffectiveElectionState.Open
  );
  const upcomingElections = data.elections.filter(
    (e) =>
      e.state.effectiveStatus === EffectiveElectionState.Scheduled ||
      e.state.effectiveStatus === EffectiveElectionState.Created
  );
  const totalVotesCast = data.elections.reduce((acc, e) => acc + e.totalVotes, 0);

  const previewElections =
    upcomingElections.length > 0 ? upcomingElections.slice(0, 3) : data.elections.slice(0, 3);

  const workflowSteps = [
    {
      step: "01",
      title: "Register",
      detail:
        "Connect your student wallet and submit your full name and university student ID to StudentRegistry.",
      icon: UserCheck,
      to: "/register",
      action: "Open Registration",
    },
    {
      step: "02",
      title: "Get Approved",
      detail:
        "The election administrator verifies eligibility on-chain, transitioning your wallet to Approved status.",
      icon: Shield,
      to: "/register",
      action: "Check Status",
    },
    {
      step: "03",
      title: "Vote",
      detail:
        "Cast one verifiable ballot per open election inside the guided Voting Booth via MetaMask.",
      icon: Vote,
      to: "/vote",
      action: "Enter Booth",
    },
    {
      step: "04",
      title: "Verify Results",
      detail:
        "Audit live candidate totals, election lifecycle states, and transaction receipts on-chain.",
      icon: FileCheck2,
      to: "/results",
      action: "Inspect Results",
    },
  ];

  return (
    <div className="divide-y divide-slate-800/60">
      {/* 2. HERO SECTION — Atmospheric Midnight Navy + Electric Blue Wash */}
      <section className="relative overflow-hidden bg-[#030612]">
        {/* Luminous atmospheric radial glow matching visual reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(62% 72% at 14% 92%, rgba(29, 78, 216, 0.72) 0%, rgba(15, 42, 118, 0.34) 44%, rgba(3, 6, 18, 0) 78%), radial-gradient(48% 48% at 54% 48%, rgba(37, 99, 235, 0.16) 0%, rgba(3, 6, 18, 0) 72%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Top-left Dual-Tone Display Headline */}
            <div className="space-y-6 lg:col-span-6">
              <h1 className="headline-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                <span className="text-white">Verifiable </span>
                <span className="text-slate-400">student</span>
                <br />
                <span className="text-slate-400">governance </span>
                <span className="text-white">on-chain</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-300">
                Browse active university elections, inspect candidate platforms, and verify every ballot directly on the Ethereum ledger—without a centralized database.
              </p>

              {walletAddress && data.currentStudent && (
                <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  <span className="font-mono text-slate-400 tabular-nums">
                    {shortenAddress(walletAddress)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <RegistrationStatusText status={data.currentStudent.status} />
                </div>
              )}
            </div>

            {/* Central Cryptographic Filament Visual */}
            <div className="lg:col-span-6">
              <HeroFilamentVisual />
            </div>
          </div>

          {/* Bottom Split Row: Real On-Chain Metrics (Left) + Value Statement & Dual CTAs (Right) */}
          <div className="mt-10 grid items-end gap-10 border-t border-white/10 pt-8 lg:grid-cols-12">
            <div className="grid grid-cols-3 gap-6 lg:col-span-6">
              <div className="space-y-1">
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  {data.loading
                    ? "…"
                    : isConfigured &&
                      !data.error &&
                      connectionStatus !== "invalid_setup" &&
                      connectionStatus !== "offline"
                    ? openElections.length
                    : "—"}
                </p>
                <p className="text-xs text-slate-300">Open Elections</p>
              </div>
              <div className="border-l border-white/15 pl-6 space-y-1">
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  {data.loading
                    ? "…"
                    : isConfigured &&
                      !data.error &&
                      connectionStatus !== "invalid_setup" &&
                      connectionStatus !== "offline"
                    ? data.approvedCount
                    : "—"}
                </p>
                <p className="text-xs text-slate-300">Approved Voters</p>
              </div>
              <div className="border-l border-white/15 pl-6 space-y-1">
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  {data.loading
                    ? "…"
                    : isConfigured &&
                      !data.error &&
                      connectionStatus !== "invalid_setup" &&
                      connectionStatus !== "offline"
                    ? totalVotesCast
                    : "—"}
                </p>
                <p className="text-xs text-slate-300">On-Chain Votes</p>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-6 lg:pl-8">
              <div className="space-y-2">
                <p className="text-base font-semibold text-white">
                  Transparent campus ballots, enforced by smart contracts.
                </p>
                <p className="text-sm leading-relaxed text-slate-300">
                  Anyone can inspect open elections and live results without a wallet. Connect MetaMask only when registering or casting your vote.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/elections"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200 whitespace-nowrap"
                >
                  Explore Elections
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-200 underline decoration-slate-500 underline-offset-4 transition-colors hover:text-white hover:decoration-white whitespace-nowrap"
                >
                  How It Works
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. LIVE ELECTION SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-blue-400">
              Live Blockchain State
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
              Active Student Elections
            </h2>
          </div>
          <Link
            to="/elections"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
          >
            View all elections
            <ArrowRight className="h-4 w-4" />
          </Link>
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
        ) : openElections.length === 0 ? (
          <EmptyState
            title="No elections are currently open for voting"
            description="All live elections fetched from the Voting contract will appear here as soon as an election enters its active voting window."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/elections"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                >
                  Browse All Elections
                </Link>
                {!walletAddress && (
                  <button
                    type="button"
                    onClick={() => void connectWallet()}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    Connect Wallet
                  </button>
                )}
              </div>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {openElections.map((election) => (
              <ElectionCard
                key={election.id}
                election={election}
                walletVotedCandidateId={data.walletVotes[election.id]?.candidateId}
              />
            ))}
          </div>
        )}

        {/* Recent On-Chain Events Feed */}
        {isConfigured && !data.error && data.recentEvents.length > 0 && (
          <div className="mt-12 border-t border-slate-800/70 pt-10">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">
                Recent On-Chain Events
              </h3>
              <Link
                to="/activity"
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Wallet activity
              </Link>
            </div>
            <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#0A0F1E]">
              {data.recentEvents.slice(0, 5).map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-col gap-2 px-5 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-mono font-medium text-blue-400">
                      {ev.eventName}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-200">{ev.summary}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-slate-500 tabular-nums shrink-0">
                    <span>Block #{ev.blockNumber}</span>
                    {ev.timestamp > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimestamp(ev.timestamp)}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{shortenHash(ev.txHash, 4)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. HOW VOTECHAIN WORKS */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-10 max-w-2xl space-y-2">
          <p className="text-xs font-medium text-blue-400">Election Lifecycle</p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
            How VoteChain Works
          </h2>
          <p className="text-sm leading-relaxed text-slate-400">
            Every stage from student identity verification to final tallying is governed directly by deployed Ethereum smart contracts.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {workflowSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0B1120] p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-blue-400 tabular-nums">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-100">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {item.detail}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-800/60">
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    {item.action}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. TRANSPARENCY SECTION */}
      <section
        id="transparency"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-400">
              <Eye className="h-4 w-4" />
              <span>Public Ledger Verification</span>
            </div>
            <h2 className="headline-balance text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
              Auditable verification without a hidden database
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              VoteChain enforces one vote per approved student per election directly inside <code className="font-mono text-slate-300">Voting.sol</code>, querying <code className="font-mono text-slate-300">StudentRegistry.sol</code> before accepting any ballot.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 space-y-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <h3 className="text-base font-semibold text-slate-100">
                Immutable Transaction Receipts
              </h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Every registration request, administrative decision, and cast vote emits an indexed blockchain event tied to a verifiable transaction hash and block number.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-6 space-y-2">
              <Eye className="h-4 w-4 text-blue-400" />
              <h3 className="text-base font-semibold text-slate-100">
                Public Ballots (Non-Anonymous)
              </h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Student registration metadata and individual ballot choices recorded via <code className="font-mono text-slate-300">VoteCast</code> and <code className="font-mono text-slate-300">getStudentVote</code> are publicly visible on-chain for full auditability.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ELECTION PREVIEW — Upcoming Elections & Candidate Profiles */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-blue-400">
              Candidate Directory
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
              Election & Candidate Preview
            </h2>
          </div>
          <Link
            to="/results"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
          >
            Results & Analytics
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {!isConfigured ? (
          <EmptyState
            title="Blockchain environment configuration required"
            description="Live election and candidate previews will load once all required VITE_* variables are configured in .env."
          />
        ) : data.error ||
          connectionStatus === "invalid_setup" ||
          connectionStatus === "offline" ? (
          <EmptyState
            title="Contract verification failed"
            description={
              deploymentError ||
              data.error ||
              "Unable to verify deployed StudentRegistry and Voting contracts."
            }
          />
        ) : data.loading ? (
          <CardSkeletonGrid count={2} />
        ) : previewElections.length === 0 ? (
          <EmptyState
            title="No elections created on-chain yet"
            description="Once the contract administrator creates an election and registers candidates, their profiles and schedules will appear here automatically."
          />
        ) : (
          <div className="space-y-6">
            {previewElections.map((election) => (
              <div
                key={election.id}
                className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-6"
              >
                <div className="flex flex-col gap-3 border-b border-slate-800/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 text-xs text-slate-400">
                      <span className="font-mono tabular-nums">
                        Election #{election.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{election.candidateCount} candidates</span>
                    </div>
                    <h3 className="text-xl font-semibold text-slate-100">
                      {election.title}
                    </h3>
                    <p className="text-sm text-slate-400">
                      {election.description}
                    </p>
                  </div>
                  <Link
                    to={`/elections/${election.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap self-start sm:self-center"
                  >
                    Open Election
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {election.candidates.length === 0 ? (
                  <p className="pt-5 text-sm text-slate-500">
                    No candidates added to this election yet.
                  </p>
                ) : (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {election.candidates.map((cand) => (
                      <div
                        key={cand.id}
                        className="border-t border-slate-800/80 pt-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                          <span>Candidate #{cand.id}</span>
                          <span>{cand.voteCount} votes</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-100">
                          {cand.name}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-400">
                          {cand.description}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
