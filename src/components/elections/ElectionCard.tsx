import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Users, Vote } from "lucide-react";
import { EffectiveElectionState, type ElectionRecord } from "../../types/votechain";
import { formatDateShort, formatTimeRemaining } from "../../utils/format";
import { ElectionStateText } from "../common/FeedbackPrimitives";

interface ElectionCardProps {
  election: ElectionRecord;
  walletVotedCandidateId?: number;
}

export function ElectionCard({
  election,
  walletVotedCandidateId,
}: ElectionCardProps) {
  const isOpen = election.state.effectiveStatus === EffectiveElectionState.Open;
  const isScheduled =
    election.state.effectiveStatus === EffectiveElectionState.Scheduled;

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none dark:hover:border-slate-700 dark:hover:bg-[#0E1629]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-mono text-slate-500 tabular-nums">
              #{election.id}
            </span>
            <span aria-hidden="true">·</span>
            <ElectionStateText state={election.state.effectiveStatus} />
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
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold tracking-tight text-slate-900 group-hover:text-slate-950 dark:text-slate-100 dark:group-hover:text-white">
            <Link to={`/elections/${election.id}`} className="hover:underline">
              {election.title}
            </Link>
          </h3>
          <p className="line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {election.description}
          </p>
        </div>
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

        {walletVotedCandidateId && walletVotedCandidateId > 0 ? (
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Voted (Candidate #{walletVotedCandidateId})
            </span>
            <Link
              to={`/elections/${election.id}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <Link
              to={`/elections/${election.id}`}
              className="text-xs font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white whitespace-nowrap"
            >
              Inspect Candidates
            </Link>
            {isOpen ? (
              <Link
                to={`/vote?election=${election.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
              >
                Vote Now
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to={`/results?election=${election.id}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap"
              >
                View Results
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
