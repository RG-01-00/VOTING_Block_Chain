import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search, UserCheck, Vote, X } from "lucide-react";
import {
  EffectiveElectionState,
  type CandidateRecord,
  type ElectionRecord,
} from "../../types/votechain";
import { useI18n } from "../../context/I18nContext";
import { ElectionStateText } from "./FeedbackPrimitives";

type SearchStatusFilter =
  | "all"
  | "active"
  | "upcoming"
  | "candidates"
  | "completed";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  elections: ElectionRecord[];
}

export function GlobalSearchModal({
  isOpen,
  onClose,
  elections,
}: GlobalSearchModalProps) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<SearchStatusFilter>("all");

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setStatusFilter("all");
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const statusMatches = (el: ElectionRecord): boolean => {
    const st = el.state.effectiveStatus;
    switch (statusFilter) {
      case "active":
        return st === EffectiveElectionState.Open;
      case "upcoming":
        return st === EffectiveElectionState.Scheduled;
      case "candidates":
        return st === EffectiveElectionState.Created;
      case "completed":
        return (
          st === EffectiveElectionState.Ended ||
          st === EffectiveElectionState.Expired
        );
      default:
        return true;
    }
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const scopedElections = elections.filter(statusMatches);

    const matchedElections = scopedElections.filter((el) => {
      if (!q) return true;
      return (
        el.title.toLowerCase().includes(q) ||
        el.description.toLowerCase().includes(q) ||
        String(el.id) === q ||
        `#${el.id}` === q
      );
    });

    const matchedCandidates: Array<{
      election: ElectionRecord;
      candidate: CandidateRecord;
    }> = [];

    if (q) {
      for (const el of scopedElections) {
        for (const c of el.candidates) {
          if (
            c.name.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q)
          ) {
            matchedCandidates.push({ election: el, candidate: c });
          }
        }
      }
    }

    return {
      elections: matchedElections.slice(0, 12),
      candidates: matchedCandidates.slice(0, 12),
    };
  }, [elections, query, statusFilter]);

  if (!isOpen) return null;

  const filterOptions: Array<{ id: SearchStatusFilter; label: string }> = [
    { id: "all", label: t.electionStates.all },
    { id: "active", label: t.electionStates.active },
    { id: "upcoming", label: t.electionStates.upcoming },
    { id: "candidates", label: t.electionStates.openForCandidates },
    { id: "completed", label: t.electionStates.completed },
  ];

  const hasResults =
    results.elections.length > 0 || results.candidates.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/65 p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.search.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0B1120]"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
          <Search className="h-4.5 w-4.5 shrink-0 text-blue-600 dark:text-blue-400" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search.placeholder}
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Status Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800/80 dark:bg-[#070B16]">
          {filterOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === opt.id
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-5">
          {!hasResults ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {query.trim() ? t.search.noMatches : t.search.emptyQueryHint}
            </div>
          ) : (
            <>
              {results.elections.length > 0 && (
                <div className="space-y-2">
                  <p className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.search.electionsGroup} ({results.elections.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.elections.map((el) => (
                      <button
                        key={el.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(`/elections/${el.id}`);
                        }}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2.5 text-start transition-colors hover:border-blue-300 hover:bg-blue-50/60 dark:border-slate-800/80 dark:bg-[#080E1E] dark:hover:border-blue-500/40 dark:hover:bg-[#101B36]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <Vote className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                              #{el.id}
                            </span>
                            <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {el.title}
                            </span>
                          </div>
                          {el.description && (
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {el.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <ElectionStateText state={el.state.effectiveStatus} />
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400 rtl:rotate-180" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.candidates.length > 0 && (
                <div className="space-y-2">
                  <p className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.search.candidatesGroup} ({results.candidates.length})
                  </p>
                  <div className="space-y-1.5">
                    {results.candidates.map(({ election, candidate }) => (
                      <button
                        key={`${election.id}-${candidate.id}`}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(`/elections/${election.id}`);
                        }}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2.5 text-start transition-colors hover:border-blue-300 hover:bg-blue-50/60 dark:border-slate-800/80 dark:bg-[#080E1E] dark:hover:border-blue-500/40 dark:hover:bg-[#101B36]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {candidate.name}
                            </span>
                          </div>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {t.search.candidateInElection} #{election.id} ·{" "}
                            {election.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                            {candidate.voteCount} {t.common.votes}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400 rtl:rotate-180" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-[#070B16] dark:text-slate-400">
          <span>{t.search.title}</span>
          <span>{t.search.hint}</span>
        </div>
      </div>
    </div>
  );
}
