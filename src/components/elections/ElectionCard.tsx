import type { KeyboardEvent, MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Eye,
  Users,
  Vote,
} from "lucide-react";
import {
  CandidateApplicationStatus,
  EffectiveElectionState,
  ElectionStatus,
  type CandidateApplicationRecord,
  type ElectionRecord,
} from "../../types/votechain";
import { formatDateShort, formatTimeRemaining } from "../../utils/format";
import {
  CandidateApplicationStatusText,
  ElectionStateText,
} from "../common/FeedbackPrimitives";

interface ElectionCardProps {
  election: ElectionRecord;
  walletVotedCandidateId?: number;
  candidateApplication?: CandidateApplicationRecord;
  onApplyAsCandidate?: (election: ElectionRecord) => void;
  isAdmin?: boolean;
}

export function ElectionCard({
  election,
  walletVotedCandidateId,
  candidateApplication,
  onApplyAsCandidate,
  isAdmin = false,
}: ElectionCardProps) {
  const navigate = useNavigate();

  const effective = election.state.effectiveStatus;
  const isOpen = effective === EffectiveElectionState.Open;
  const isScheduled = effective === EffectiveElectionState.Scheduled;
  const isCreated = election.status === ElectionStatus.Created;
  const hasResults =
    election.totalVotes > 0 ||
    isOpen ||
    effective === EffectiveElectionState.Ended ||
    effective === EffectiveElectionState.Expired;

  const appStatus = candidateApplication?.status ?? CandidateApplicationStatus.None;
  const canOpenApplyModal =
    !isAdmin &&
    isCreated &&
    Boolean(onApplyAsCandidate) &&
    appStatus !== CandidateApplicationStatus.Pending &&
    appStatus !== CandidateApplicationStatus.Approved;

  const openDetails = () => {
    navigate(`/elections/${election.id}`);
  };

  const handleCardKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openDetails();
    }
  };

  const stopProp = (e: MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={`Open election #${election.id}: ${election.title}`}
      onClick={openDetails}
      onKeyDown={handleCardKeyDown}
      className="group flex flex-1 cursor-pointer flex-col justify-between rounded-xl border border-blue-200/85 bg-white/90 p-6 shadow-sm shadow-blue-950/5 transition-all hover:-translate-y-0.5 hover:border-blue-400/80 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none dark:hover:border-blue-500/60 dark:hover:bg-[#0E1629]"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-mono text-slate-500 tabular-nums">
              #{election.id}
            </span>
            <span aria-hidden="true">·</span>
            <ElectionStateText state={effective} />
          </div>
          {isOpen && (
            <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              {formatTimeRemaining(election.endTime)}
            </span>
          )}
          {isScheduled && (
            <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              Opens {formatDateShort(election.startTime)}
            </span>
          )}
          {isCreated && (
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Accepting applications
            </span>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold tracking-tight text-slate-900 group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-300">
            {election.title}
          </h3>
          <p className="line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {election.description}
          </p>
        </div>

        {candidateApplication &&
          candidateApplication.status !== CandidateApplicationStatus.None && (
            <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800/60">
              <span className="text-slate-500 dark:text-slate-400">
                Your application:
              </span>
              <CandidateApplicationStatusText
                status={candidateApplication.status}
              />
            </div>
          )}
      </div>

      <div className="mt-6 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800/70">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-500" />
            {election.candidateCount}{" "}
            {election.candidateCount === 1 ? "candidate" : "candidates"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Vote className="h-3.5 w-3.5 text-slate-500" />
            {election.totalVotes}{" "}
            {election.totalVotes === 1 ? "vote" : "votes"}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2.5"
          onClick={stopProp}
        >
          <div className="flex flex-wrap items-center gap-2">
            {!isAdmin && walletVotedCandidateId && walletVotedCandidateId > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Voted (Candidate #{walletVotedCandidateId})
              </span>
            ) : isOpen ? (
              isAdmin ? (
                <Link
                  to={`/elections/${election.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-500/40 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50 whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Candidates & Votes
                </Link>
              ) : (
                <Link
                  to={`/elections/${election.id}#ballot`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  Vote
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )
            ) : (
              <>
                {isAdmin && isCreated && (
                  <Link
                    to={`/elections/${election.id}#publish`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
                  >
                    Publish Election
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                {canOpenApplyModal && (
                  <button
                    type="button"
                    onClick={() => onApplyAsCandidate?.(election)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Apply as Candidate
                  </button>
                )}
                {!isAdmin && !canOpenApplyModal && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 group-hover:text-blue-600 dark:text-slate-400 dark:group-hover:text-blue-400">
                    Open Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </>
            )}
          </div>

          {hasResults && (
            <Link
              to={`/results?election=${election.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:border-slate-700 dark:bg-[#0E1629] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white whitespace-nowrap"
            >
              <BarChart3 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              View Results
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
