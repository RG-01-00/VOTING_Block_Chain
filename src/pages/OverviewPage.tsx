import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  FileCheck2,
  Shield,
  UserCheck,
  Vote,
} from "lucide-react";
import {
  EffectiveElectionState,
  RegistrationStatus,
  type ElectionRecord,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { HeroFilamentVisual } from "../components/dashboard/HeroFilamentVisual";
import { ElectionCard } from "../components/elections/ElectionCard";
import { CandidateApplicationModal } from "../components/elections/CandidateApplicationModal";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
} from "../components/common/FeedbackPrimitives";
import { shortenAddress } from "../utils/format";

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

  const [applyModalElection, setApplyModalElection] =
    useState<ElectionRecord | null>(null);

  const activeElections = data.elections.filter(
    (e) => e.state.effectiveStatus === EffectiveElectionState.Open
  );
  const upcomingElections = data.elections.filter(
    (e) => e.state.effectiveStatus === EffectiveElectionState.Scheduled
  );
  const draftElections = data.elections.filter(
    (e) => e.state.effectiveStatus === EffectiveElectionState.Created
  );
  const completedElections = data.elections.filter(
    (e) =>
      e.state.effectiveStatus === EffectiveElectionState.Ended ||
      e.state.effectiveStatus === EffectiveElectionState.Expired
  );

  const totalVotesCast = data.elections.reduce((acc, e) => acc + e.totalVotes, 0);

  const previewElections =
    activeElections.length > 0
      ? activeElections.slice(0, 3)
      : upcomingElections.length > 0
      ? upcomingElections.slice(0, 3)
      : data.elections.slice(0, 3);

  const regStatus = data.currentStudent?.status ?? RegistrationStatus.None;

  const workflowSteps = [
    {
      step: "01",
      title: "Student Registration",
      detail:
        "Submit your full name and university student ID to StudentRegistry. Administrator approval unlocks voter and candidate eligibility.",
      icon: UserCheck,
      to: "/register",
      action: "Open Registration",
    },
    {
      step: "02",
      title: "Candidate Application",
      detail:
        "Approved students can apply to run in Draft elections before launch. Admins review applications and optional CVs before adding candidates.",
      icon: Award,
      to: "/apply",
      action: "Candidate Portal",
    },
    {
      step: "03",
      title: "Vote in Active Elections",
      detail:
        "Open any active election card, select an approved candidate, confirm your ballot dialog, and sign once with MetaMask.",
      icon: Vote,
      to: "/elections",
      action: "Browse Elections",
    },
    {
      step: "04",
      title: "Verify Results",
      detail:
        "Audit live candidate totals, election lifecycle states, and your own transaction receipts directly from the ledger.",
      icon: FileCheck2,
      to: "/results",
      action: "Inspect Results",
    },
  ];

  const metricsReady =
    isConfigured &&
    !data.error &&
    connectionStatus !== "invalid_setup" &&
    connectionStatus !== "offline";

  const electionSections = [
    {
      key: "active",
      eyebrow: "Currently Accepting Ballots",
      title: "Active Elections",
      elections: activeElections,
    },
    {
      key: "upcoming",
      eyebrow: "Published · Scheduled Start",
      title: "Upcoming Elections",
      elections: upcomingElections,
    },
    {
      key: "draft",
      eyebrow: "Pre-Launch · Candidate Applications Open",
      title: "Draft Elections",
      elections: draftElections,
    },
    {
      key: "completed",
      eyebrow: "Voting Closed · Results Available",
      title: "Completed Elections",
      elections: completedElections,
    },
  ].filter((section) => section.elections.length > 0);

  return (
    <div className="divide-y divide-slate-200 dark:divide-slate-800/60">
      {/* HERO SECTION — Dual-Theme Atmospheric Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-[#EFF6FF] to-[#DBEAFE] dark:bg-[#030612] dark:from-[#030612] dark:via-[#030612] dark:to-[#030612]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block dark:hidden"
          style={{
            background:
              "radial-gradient(60% 68% at 14% 92%, rgba(59, 130, 246, 0.22) 0%, rgba(147, 197, 253, 0.12) 45%, rgba(248, 250, 252, 0) 78%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden dark:block"
          style={{
            background:
              "radial-gradient(62% 72% at 14% 92%, rgba(29, 78, 216, 0.72) 0%, rgba(15, 42, 118, 0.34) 44%, rgba(3, 6, 18, 0) 78%), radial-gradient(48% 48% at 54% 48%, rgba(37, 99, 235, 0.16) 0%, rgba(3, 6, 18, 0) 72%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <h1 className="headline-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                <span className="text-slate-950 dark:text-white">
                  Verifiable{" "}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  student
                </span>
                <br />
                <span className="text-slate-500 dark:text-slate-400">
                  governance{" "}
                </span>
                <span className="text-slate-950 dark:text-white">
                  on-chain
                </span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Browse active, upcoming, draft, and completed university elections, apply as a candidate, and cast verifiable ballots directly on the Ethereum ledger.
              </p>

              {walletAddress && (
                <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-300/80 pt-4 text-xs text-slate-700 dark:border-slate-800/80 dark:text-slate-300">
                  <span className="font-semibold text-blue-700 dark:text-blue-400">
                    {data.userRole}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                    {shortenAddress(walletAddress)}
                  </span>
                  {data.currentStudent && (
                    <>
                      <span aria-hidden="true">·</span>
                      <RegistrationStatusText status={data.currentStudent.status} />
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <HeroFilamentVisual />
            </div>
          </div>

          <div className="mt-10 grid items-end gap-10 border-t border-slate-300/80 pt-8 lg:grid-cols-12 dark:border-white/10">
            <div className="grid grid-cols-3 gap-6 lg:col-span-6">
              <div className="space-y-1">
                <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums sm:text-3xl dark:text-white">
                  {data.loading ? "…" : metricsReady ? data.elections.length : "—"}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Total Elections
                </p>
              </div>
              <div className="border-l border-slate-300/80 pl-6 space-y-1 dark:border-white/15">
                <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums sm:text-3xl dark:text-white">
                  {data.loading ? "…" : metricsReady ? data.approvedCount : "—"}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Approved Voters
                </p>
              </div>
              <div className="border-l border-slate-300/80 pl-6 space-y-1 dark:border-white/15">
                <p className="font-mono text-2xl font-semibold text-slate-950 tabular-nums sm:text-3xl dark:text-white">
                  {data.loading ? "…" : metricsReady ? totalVotesCast : "—"}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  On-Chain Votes
                </p>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-6 lg:pl-8">
              <div className="space-y-2">
                <p className="text-base font-semibold text-slate-950 dark:text-white">
                  Transparent campus ballots, enforced by smart contracts.
                </p>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Anyone can inspect elections and live results without a wallet. Connect MetaMask when registering, applying as a candidate, or casting your vote.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/elections"
                  className="inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 whitespace-nowrap"
                >
                  Explore Elections
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 underline decoration-slate-400 underline-offset-4 transition-colors hover:text-slate-950 hover:decoration-slate-900 dark:text-slate-200 dark:decoration-slate-500 dark:hover:text-white dark:hover:decoration-white whitespace-nowrap"
                >
                  How It Works
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROLE & ELIGIBILITY STATUS BANNER FOR CONNECTED WALLET */}
      {walletAddress && isConfigured && !data.error && (
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="font-semibold text-slate-950 dark:text-slate-100">
                  {data.userRole}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {shortenAddress(walletAddress, 6)}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {data.isAdmin
                  ? "You are signed in with the administrator wallet. Save drafts, publish elections, review candidate applications, and manage student registrations in Administration."
                  : regStatus === RegistrationStatus.Approved
                  ? "Your student registration is approved. You can vote in active elections and apply as a candidate for Draft elections."
                  : regStatus === RegistrationStatus.Pending
                  ? "Your student registration is Pending Review. Voting and candidate applications remain locked until an administrator approves your request."
                  : regStatus === RegistrationStatus.Rejected
                  ? "Your registration request was Rejected. Review and resubmit your student credentials in Student Registration."
                  : regStatus === RegistrationStatus.Revoked
                  ? "Your voter authorization was Revoked by an administrator. Contact the election administrator to restore eligibility."
                  : "Register your student wallet in Student Registration to unlock voting and candidate applications."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {data.isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  Open Administration
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
              {!data.isAdmin && regStatus === RegistrationStatus.Approved && (
                <>
                  <Link
                    to="/apply"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Candidate Applications
                  </Link>
                  <Link
                    to="/vote"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    Voting Booth
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </>
              )}
              {!data.isAdmin && regStatus !== RegistrationStatus.Approved && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  {regStatus === RegistrationStatus.None
                    ? "Register Wallet"
                    : "View Registration Status"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ON-CHAIN ELECTIONS BY LIFECYCLE SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Live Blockchain State
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
              Student Elections
            </h2>
            {metricsReady && data.elections.length > 0 && (
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                {activeElections.length} active · {upcomingElections.length} upcoming ·{" "}
                {draftElections.length} draft · {completedElections.length} completed
              </p>
            )}
          </div>
          <Link
            to="/elections"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap"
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
        ) : data.elections.length === 0 ? (
          <EmptyState
            title="No elections have been created on-chain yet"
            description="Once the administrator saves or publishes an election on the Voting contract, it will appear here automatically."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/elections"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                >
                  Browse Directory
                </Link>
                {!walletAddress && (
                  <button
                    type="button"
                    onClick={() => void connectWallet()}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Connect Wallet
                  </button>
                )}
              </div>
            }
          />
        ) : (
          <div className="space-y-12">
            {electionSections.map((section) => (
              <div key={section.key} className="space-y-5">
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-3 dark:border-slate-800/80">
                  <div>
                    <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      {section.eyebrow}
                    </p>
                    <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                      {section.title} ({section.elections.length})
                    </h3>
                  </div>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {section.elections.map((election) => (
                    <ElectionCard
                      key={election.id}
                      election={election}
                      isAdmin={data.isAdmin}
                      walletVotedCandidateId={
                        data.walletVotes[election.id]?.candidateId
                      }
                      candidateApplication={
                        data.walletCandidateApps[election.id]
                      }
                      onApplyAsCandidate={(target) =>
                        setApplyModalElection(target)
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* HOW VOTECHAIN WORKS */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-10 max-w-2xl space-y-2">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Election Lifecycle
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
            How VoteChain Works
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Student registration, candidate applications, and ballot casting are separated and enforced directly by deployed Ethereum smart contracts.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {workflowSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.detail}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800/60">
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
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

      {/* TRANSPARENCY SECTION */}
      <section
        id="transparency"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
              <Eye className="h-4 w-4" />
              <span>Public Ledger Verification</span>
            </div>
            <h2 className="headline-balance text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
              Auditable verification without a hidden database
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              VoteChain enforces one vote per approved student per election directly inside{" "}
              <code className="font-mono text-slate-800 dark:text-slate-300">
                Voting.sol
              </code>
              , querying{" "}
              <code className="font-mono text-slate-800 dark:text-slate-300">
                StudentRegistry.sol
              </code>{" "}
              before accepting any candidate application or ballot.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-2 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                Personal Verifiable Receipts
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Each student can inspect their own registration history, candidate applications, and cast ballot transaction hashes inside My Activity.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-2 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
              <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                Public Ballots (Non-Anonymous)
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Student registration metadata and individual ballot choices recorded via{" "}
                <code className="font-mono text-slate-800 dark:text-slate-300">
                  VoteCast
                </code>{" "}
                and{" "}
                <code className="font-mono text-slate-800 dark:text-slate-300">
                  getStudentVote
                </code>{" "}
                are publicly verifiable on-chain.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ELECTION PREVIEW — Candidate Directory */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Candidate Directory
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
              Election & Candidate Preview
            </h2>
          </div>
          <Link
            to="/results"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap"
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
            description="Once the contract administrator creates an election and approves candidates, their profiles and schedules will appear here automatically."
          />
        ) : (
          <div className="space-y-6">
            {previewElections.map((election) => (
              <div
                key={election.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none"
              >
                <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/70">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">
                        Election #{election.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{election.candidateCount} approved candidates</span>
                    </div>
                    <h3 className="text-xl font-semibold text-slate-950 dark:text-slate-100">
                      {election.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {election.description}
                    </p>
                  </div>
                  <Link
                    to={`/elections/${election.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white whitespace-nowrap self-start sm:self-center"
                  >
                    Open Election
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {election.candidates.length === 0 ? (
                  <p className="pt-5 text-sm text-slate-500">
                    No approved candidates added to this election yet.
                  </p>
                ) : (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {election.candidates.map((cand) => (
                      <div
                        key={cand.id}
                        className="border-t border-slate-200 pt-4 space-y-1.5 dark:border-slate-800/80"
                      >
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>Candidate #{cand.id}</span>
                          <span>{cand.voteCount} votes</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                          {cand.name}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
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
        onSubmitted={data.reload}
      />
    </div>
  );
}
