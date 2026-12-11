import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  History,
  Shield,
  UserCheck,
  Vote,
} from "lucide-react";
import {
  CandidateApplicationStatus,
  EffectiveElectionState,
  RegistrationStatus,
  type ElectionRecord,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useUserAccount } from "../context/UserAccountContext";
import { useI18n } from "../context/I18nContext";
import { HeroFilamentVisual } from "../components/dashboard/HeroFilamentVisual";
import { ElectionCard } from "../components/elections/ElectionCard";
import { CandidateApplicationModal } from "../components/elections/CandidateApplicationModal";
import { UserAvatar } from "../components/common/UserAvatar";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
} from "../components/common/FeedbackPrimitives";
import {
  HeroMotionBlock,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from "../components/common/MotionPrimitives";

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

  const { profile, notifications } = useUserAccount();
  const { t, formatRole, formatLocaleDate } = useI18n();

  const [applyModalElection, setApplyModalElection] =
    useState<ElectionRecord | null>(null);

  const activeElections = data.elections.filter(
    (e) => e.state.effectiveStatus === EffectiveElectionState.Open
  );
  const upcomingElections = data.elections.filter(
    (e) => e.state.effectiveStatus === EffectiveElectionState.Scheduled
  );
  const openForCandidatesElections = data.elections.filter(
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
  const identityLabel = data.resolveIdentity(walletAddress);

  const workflowSteps = [
    {
      step: "01",
      title: "Student Registration",
      detail:
        "Submit your name and Student ID. Administrator approval unlocks voting and candidate eligibility.",
      icon: UserCheck,
      to: "/register",
      action: "Open Registration",
    },
    {
      step: "02",
      title: "Candidate Application",
      detail:
        "Approved students apply to run while elections are open for candidates. Admins review applications.",
      icon: Award,
      to: "/apply",
      action: "Candidate Portal",
    },
    {
      step: "03",
      title: "Cast Your Ballot",
      detail:
        "Open any active election card, select an approved candidate, and sign once with MetaMask.",
      icon: Vote,
      to: "/elections",
      action: "Browse Elections",
    },
    {
      step: "04",
      title: "Verify Results",
      detail:
        "Audit live candidate totals and verify voter participation by Student ID on-chain.",
      icon: FileCheck2,
      to: "/results",
      action: "Inspect Results",
    },
  ];

  const walletApplications = Object.values(data.walletCandidateApps)
    .filter((a) => a.status !== CandidateApplicationStatus.None)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const upcomingDeadlines = [...activeElections, ...upcomingElections]
    .slice()
    .sort((a, b) => {
      const aTs =
        a.state.effectiveStatus === EffectiveElectionState.Open
          ? a.endTime
          : a.startTime;
      const bTs =
        b.state.effectiveStatus === EffectiveElectionState.Open
          ? b.endTime
          : b.startTime;
      return aTs - bTs;
    })
    .slice(0, 3);

  const recentNotifications = notifications.slice(0, 3);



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
      note: null,
      elections: activeElections,
    },
    {
      key: "upcoming",
      eyebrow: "Published · Scheduled Start",
      title: "Upcoming Elections",
      note: null,
      elections: upcomingElections,
    },
    {
      key: "open-candidates",
      eyebrow: "Pre-Launch · Candidate Applications Open",
      title: "Open for Candidates",
      note: "Voting is allowed once candidate entries are fulfilled and the administrator publishes this election.",
      elections: openForCandidatesElections,
    },
    {
      key: "completed",
      eyebrow: "Voting Closed · Results Available",
      title: "Completed Elections",
      note: null,
      elections: completedElections,
    },
  ].filter((section) => section.elections.length > 0);

  return (
    <div className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
      {/* HERO SECTION — Translucent over WebGL shader background */}
      <section className="relative overflow-hidden bg-transparent">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block dark:hidden"
          style={{
            background:
              "radial-gradient(62% 72% at 14% 92%, rgba(37, 99, 235, 0.20) 0%, rgba(56, 189, 248, 0.12) 45%, rgba(216, 231, 250, 0) 78%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden dark:block"
          style={{
            background:
              "radial-gradient(62% 72% at 14% 92%, rgba(29, 78, 216, 0.28) 0%, rgba(15, 42, 118, 0.14) 44%, rgba(3, 6, 18, 0) 78%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <HeroMotionBlock className="space-y-6 lg:col-span-6">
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
              <p className="max-w-xl text-base leading-relaxed text-slate-700 dark:text-slate-300">
                Browse active, upcoming, candidate-open, and completed university elections, apply as a candidate, and cast verifiable ballots on-chain.
              </p>
            </HeroMotionBlock>

            <HeroMotionBlock delay={0.12} className="lg:col-span-6">
              <HeroFilamentVisual />
            </HeroMotionBlock>
          </div>

          <HeroMotionBlock
            delay={0.2}
            className="mt-10 grid items-end gap-10 border-t border-slate-300/80 pt-8 lg:grid-cols-12 dark:border-white/10"
          >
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
                  Inspect elections and live tallies publicly. Connect MetaMask to register, apply as a candidate, or cast a vote.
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
          </HeroMotionBlock>
        </div>
      </section>

      {/* PERSONALIZED STUDENT / ADMIN HUB — Shown when wallet is connected */}
      {walletAddress && isConfigured && !data.error && (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-5">
          <RevealSection className="rounded-2xl border border-blue-200/85 bg-white/95 p-6 shadow-sm shadow-blue-950/5 space-y-6 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5 dark:border-slate-800/70">
              <div className="flex items-center gap-4 min-w-0">
                <UserAvatar
                  walletAddress={walletAddress}
                  displayName={
                    data.isAdmin
                      ? t.roles.Administrator
                      : data.currentStudent?.name || formatRole(data.userRole)
                  }
                  profile={profile}
                  size="md"
                />
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <span className="font-semibold text-slate-950 dark:text-slate-100">
                      {data.isAdmin
                        ? formatRole(data.userRole)
                        : data.currentStudent?.name || formatRole(data.userRole)}
                    </span>
                    {identityLabel !== data.userRole &&
                      identityLabel !== "Unregistered Student" && (
                        <>
                          <span aria-hidden="true" className="text-slate-400">
                            ·
                          </span>
                          <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                            {identityLabel}
                          </span>
                        </>
                      )}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {data.isAdmin
                      ? "Signed in as Administrator. Manage students, review applications, and view candidates and votes."
                      : regStatus === RegistrationStatus.Approved
                      ? t.dashboard.studentHubSubtitle
                      : regStatus === RegistrationStatus.Pending
                      ? t.dashboard.pendingApprovalNote
                      : t.dashboard.unregisteredSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {data.isAdmin ? (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    {t.nav.menuAdmin}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : regStatus === RegistrationStatus.Approved ? (
                  <>
                    <Link
                      to="/apply"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      {t.nav.menuApply}
                    </Link>
                    <Link
                      to="/vote"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                    >
                      {t.nav.menuVote}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    {t.dashboard.completeRegistrationCta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}

                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {t.dashboard.viewProfile}
                </Link>
                <Link
                  to="/calendar"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <CalendarDays className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  {t.common.calendar}
                </Link>
                <Link
                  to="/activity"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <History className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  {t.dashboard.myActivity}
                </Link>
              </div>
            </div>

            {/* Hub Summary Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* Column 1: Active Ballots / Elections */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#080D1A]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {data.isAdmin
                      ? `${t.electionStates.active} (${activeElections.length})`
                      : t.dashboard.availableToVote}
                  </span>
                  <Link
                    to="/elections"
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {t.common.viewAll}
                  </Link>
                </div>
                {activeElections.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.dashboard.noActiveBallots}
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {activeElections.slice(0, 3).map((el) => {
                      const voted = data.walletVotes[el.id]?.hasVoted;
                      return (
                        <li
                          key={el.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <Link
                            to={`/elections/${el.id}`}
                            className="truncate font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400"
                          >
                            #{el.id} {el.title}
                          </Link>
                          {data.isAdmin ? (
                            <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                              {el.totalVotes} {t.common.votes}
                            </span>
                          ) : voted ? (
                            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                              {t.dashboard.alreadyVoted}
                            </span>
                          ) : (
                            <Link
                              to={`/elections/${el.id}#ballot`}
                              className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400 shrink-0"
                            >
                              {t.dashboard.castVoteNow}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Column 2: Upcoming Deadlines */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#080D1A]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {t.dashboard.upcomingDeadlinesTitle}
                  </span>
                  <Link
                    to="/calendar"
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {t.common.calendar}
                  </Link>
                </div>
                {upcomingDeadlines.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.dashboard.noDeadlinesSoon}
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {upcomingDeadlines.map((el) => {
                      const isActiveNow =
                        el.state.effectiveStatus === EffectiveElectionState.Open;
                      return (
                        <li key={el.id} className="space-y-0.5">
                          <Link
                            to={`/elections/${el.id}`}
                            className="block truncate font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400"
                          >
                            #{el.id} {el.title}
                          </Link>
                          <p className="flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <Clock className="h-3 w-3 shrink-0" />
                            {isActiveNow
                              ? t.dashboard.votingEndsIn
                              : t.dashboard.votingStartsIn}{" "}
                            {formatLocaleDate(
                              isActiveNow ? el.endTime : el.startTime
                            )}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Column 3: My Candidate Applications (Students) OR Upcoming Elections (Admin) */}
              {!data.isAdmin ? (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#080D1A]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {t.dashboard.myApplicationsTitle}
                    </span>
                    <Link
                      to="/apply"
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {t.common.viewAll}
                    </Link>
                  </div>
                  {walletApplications.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.dashboard.noApplicationsYet}
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {walletApplications.slice(0, 3).map((app) => (
                        <li
                          key={app.electionId}
                          className="flex items-center justify-between gap-2"
                        >
                          <Link
                            to={`/elections/${app.electionId}`}
                            className="truncate font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200"
                          >
                            #{app.electionId} · {app.name}
                          </Link>
                          <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 shrink-0">
                            {app.status === CandidateApplicationStatus.Approved
                              ? "Approved"
                              : app.status === CandidateApplicationStatus.Pending
                              ? "Pending"
                              : "Rejected"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#080D1A]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {t.dashboard.upcomingElectionsTitle}
                    </span>
                    <Link
                      to="/admin?tab=elections"
                      className="text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {t.common.admin}
                    </Link>
                  </div>
                  {upcomingElections.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.dashboard.noUpcomingElections}
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {upcomingElections.slice(0, 3).map((el) => (
                        <li key={el.id} className="truncate">
                          <Link
                            to={`/elections/${el.id}`}
                            className="font-medium text-slate-800 hover:text-blue-600 dark:text-slate-200"
                          >
                            #{el.id} · {el.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Column 4: Recent Notifications */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5 dark:border-slate-800 dark:bg-[#080D1A]">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    <Bell className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    {t.dashboard.recentNotificationsTitle}
                  </span>
                  <Link
                    to="/notifications"
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {t.common.viewAll}
                  </Link>
                </div>
                {recentNotifications.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.dashboard.noRecentNotifications}
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {recentNotifications.map((n) => (
                      <li key={n.id} className="truncate">
                        <Link
                          to={n.targetRoute || "/notifications"}
                          className={`block truncate hover:text-blue-600 dark:hover:text-blue-400 ${
                            n.read
                              ? "text-slate-600 dark:text-slate-400"
                              : "font-semibold text-slate-900 dark:text-slate-100"
                          }`}
                        >
                          {n.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </RevealSection>
        </section>
      )}

      {/* ON-CHAIN ELECTIONS BY LIFECYCLE SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        <RevealSection className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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
                {openForCandidatesElections.length} open for candidates ·{" "}
                {completedElections.length} completed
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
            title="No elections created yet"
            description="Created or published elections will appear here automatically."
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
                <RevealSection className="space-y-1 border-b border-slate-200 pb-3 dark:border-slate-800/80">
                  <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                    {section.eyebrow}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                    {section.title} ({section.elections.length})
                  </h3>
                  {section.note && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {section.note}
                    </p>
                  )}
                </RevealSection>
                <StaggerGrid className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {section.elections.map((election) => (
                    <StaggerItem key={election.id} className="flex">
                      <div className="flex-1 flex flex-col">
                        <ElectionCard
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
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerGrid>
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
        <RevealSection className="mb-10 max-w-2xl space-y-2">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Election Lifecycle
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
            How VoteChain Works
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Registration, candidacy, and ballot casting enforced directly by smart contracts.
          </p>
        </RevealSection>

        <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {workflowSteps.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step} className="flex">
                <div className="flex flex-1 flex-col justify-between rounded-xl border border-blue-200/85 bg-white/90 p-6 shadow-sm shadow-blue-950/5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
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
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* TRANSPARENCY SECTION */}
      <section
        id="transparency"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <RevealSection className="space-y-4 lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
              <Eye className="h-4 w-4" />
              <span>Public Ledger Verification</span>
            </div>
            <h2 className="headline-balance text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-100">
              Auditable verification without a hidden database
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              One vote per approved student per election is verified and recorded directly on-chain.
            </p>
          </RevealSection>

          <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <StaggerItem>
              <div className="h-full rounded-xl border border-blue-200/85 bg-white/90 p-6 shadow-sm shadow-blue-950/5 space-y-2 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  Personal Verifiable Receipts
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Inspect your registration history, applications, and cast ballot transaction hashes in My Activity.
                </p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="h-full rounded-xl border border-blue-200/85 bg-white/90 p-6 shadow-sm shadow-blue-950/5 space-y-2 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
                <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                  Student ID Auditability
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Verify election tallies and confirm student participation directly by Student ID inside Results.
                </p>
              </div>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </section>

      {/* ELECTION PREVIEW — Candidate Directory */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <RevealSection className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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
        </RevealSection>

        {!isConfigured ? (
          <EmptyState
            title="Blockchain environment configuration required"
            description="Configure required VITE_* variables in .env to load elections."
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
            title="No elections created yet"
            description="Created elections and approved candidates will appear here automatically."
          />
        ) : (
          <StaggerGrid className="space-y-6">
            {previewElections.map((election) => (
              <StaggerItem key={election.id}>
                <div className="rounded-xl border border-blue-200/85 bg-white/90 p-6 shadow-sm shadow-blue-950/5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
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
                      No approved candidates yet.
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
              </StaggerItem>
            ))}
          </StaggerGrid>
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
        isAdmin={data.isAdmin}
        onSubmitted={data.reload}
      />
    </div>
  );
}
