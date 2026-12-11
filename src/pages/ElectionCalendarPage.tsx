import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutList,
} from "lucide-react";
import {
  EffectiveElectionState,
  type ElectionRecord,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useI18n } from "../context/I18nContext";
import { BackButton } from "../components/common/BackButton";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  ElectionStateText,
  EmptyState,
  ErrorBanner,
} from "../components/common/FeedbackPrimitives";
import { RevealSection } from "../components/common/MotionPrimitives";

interface CalendarMilestone {
  election: ElectionRecord;
  kind: "candidate" | "voting" | "completed";
  startDate: Date;
  endDate: Date;
}

function sameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function dayWithinRange(day: Date, start: Date, end: Date): boolean {
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const rangeStart = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate()
  ).getTime();
  const rangeEnd = new Date(
    end.getFullYear(),
    end.getMonth(),
    end.getDate()
  ).getTime();
  return dayStart >= rangeStart && dayStart <= rangeEnd;
}

export function ElectionCalendarPage({
  data,
}: {
  data: VoteChainOverviewState;
}) {
  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    chainId,
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();
  const { t, language, formatLocaleDate } = useI18n();

  const [viewMode, setViewMode] = useState<"month" | "list">("month");
  const [cursorDate, setCursorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const locale = language === "ar" ? "ar" : language === "fr" ? "fr-FR" : "en-US";

  // Strict derivation from smart contract startTime, endTime, and effectiveStatus
  const milestones = useMemo<CalendarMilestone[]>(() => {
    return data.elections.map((election) => {
      const eff = election.state.effectiveStatus;
      const startDate = new Date(election.startTime * 1000);
      const endDate = new Date(election.endTime * 1000);
      if (eff === EffectiveElectionState.Created) {
        const now = new Date();
        const candidateWindowStart =
          now.getTime() < startDate.getTime() ? now : startDate;
        return {
          election,
          kind: "candidate",
          startDate: candidateWindowStart,
          endDate: startDate,
        };
      }
      if (
        eff === EffectiveElectionState.Ended ||
        eff === EffectiveElectionState.Expired
      ) {
        return {
          election,
          kind: "completed",
          startDate,
          endDate,
        };
      }
      return {
        election,
        kind: "voting",
        startDate,
        endDate,
      };
    });
  }, [data.elections]);

  const monthLabel = cursorDate.toLocaleString(locale, {
    month: "long",
    year: "numeric",
  });

  const weekdayHeaders = useMemo(() => {
    const baseSunday = new Date(2025, 0, 5); // Sunday
    return Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date(baseSunday);
      d.setDate(baseSunday.getDate() + idx);
      return d.toLocaleDateString(locale, { weekday: "short" });
    });
  }, [locale]);

  const calendarDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadOffset = firstDay.getDay();
    const cells: Array<{ date: Date; inMonth: boolean }> = [];

    for (let i = leadOffset - 1; i >= 0; i--) {
      cells.push({
        date: new Date(year, month, -i),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        date: new Date(year, month, d),
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextOffset = cells.length - (leadOffset + daysInMonth) + 1;
      cells.push({
        date: new Date(year, month + 1, nextOffset),
        inMonth: false,
      });
    }
    return cells;
  }, [cursorDate]);

  const monthMilestones = useMemo(() => {
    const monthStart = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      1
    ).getTime();
    const monthEnd = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth() + 1,
      0,
      23,
      59,
      59
    ).getTime();
    return milestones
      .filter(
        (m) =>
          m.endDate.getTime() >= monthStart &&
          m.startDate.getTime() <= monthEnd
      )
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  }, [milestones, cursorDate]);

  const today = new Date();

  const shiftMonth = (delta: number) => {
    setCursorDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label={t.common.backToHome} />
      </div>

      <RevealSection className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
            <CalendarDays className="h-4 w-4" />
            <span>{t.common.calendar}</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
            {t.calendar.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.calendar.subtitle}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090E1B] shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("month")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === "month"
                ? "bg-[#2563EB] text-white"
                : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            {t.calendar.monthView}
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === "list"
                ? "bg-[#2563EB] text-white"
                : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" />
            {t.calendar.listView}
          </button>
        </div>
      </RevealSection>

      {/* Legend & Honesty Notice */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80 dark:bg-[#0B1120]/95">
        <p className="text-slate-600 dark:text-slate-400">
          {t.calendar.derivedNotice}
        </p>
        <div className="flex flex-wrap items-center gap-4 shrink-0 font-medium">
          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            {t.calendar.eventCandidateWindow}
          </span>
          <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            {t.calendar.eventVotingWindow}
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            {t.calendar.eventCompleted}
          </span>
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
          title={t.calendar.noEventsTitle}
          description={t.calendar.noEventsThisMonth}
        />
      ) : viewMode === "month" ? (
        <div className="space-y-4">
          {/* Month Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100 capitalize">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {t.calendar.previousMonth}
              </button>
              <button
                type="button"
                onClick={() =>
                  setCursorDate(new Date(today.getFullYear(), today.getMonth(), 1))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.calendar.today}
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.calendar.nextMonth}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1120]/95">
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300">
              {weekdayHeaders.map((dayName) => (
                <div key={dayName} className="py-2.5">
                  {dayName}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/80 dark:divide-slate-800/70">
              {calendarDays.map(({ date, inMonth }) => {
                const dayEvents = milestones.filter((m) =>
                  dayWithinRange(date, m.startDate, m.endDate)
                );
                const isToday = sameLocalDay(date, today);

                return (
                  <div
                    key={date.toISOString()}
                    className={`min-h-[6.5rem] p-2 space-y-1.5 ${
                      inMonth
                        ? "bg-transparent"
                        : "bg-slate-50/70 text-slate-400 dark:bg-[#070B16]/70 dark:text-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs tabular-nums ${
                          isToday
                            ? "bg-[#2563EB] font-semibold text-white"
                            : inMonth
                            ? "text-slate-800 dark:text-slate-200"
                            : "text-slate-400 dark:text-slate-600"
                        }`}
                      >
                        {date.getDate()}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((m) => {
                        const itemStyle =
                          m.kind === "candidate"
                            ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-500/30"
                            : m.kind === "completed"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-500/30"
                            : "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-500/30";
                        return (
                          <Link
                            key={`${m.election.id}-${m.kind}`}
                            to={`/elections/${m.election.id}`}
                            title={m.election.title}
                            className={`block truncate rounded border px-1.5 py-0.5 text-[10px] font-medium hover:opacity-85 ${itemStyle}`}
                          >
                            #{m.election.id} {m.election.title}
                          </Link>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <span className="block font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          +{dayEvents.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {monthMilestones.length === 0 && (
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-2">
              {t.calendar.noEventsThisMonth}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {milestones
            .slice()
            .sort((a, b) => b.election.startTime - a.election.startTime)
            .map((m) => (
              <Link
                key={m.election.id}
                to={`/elections/${m.election.id}`}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white/95 p-5 transition-all hover:border-blue-400 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:hover:border-blue-500/60"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      #{m.election.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <ElectionStateText state={m.election.state.effectiveStatus} />
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-blue-600 dark:text-blue-400">
                      {m.kind === "candidate"
                        ? t.calendar.eventCandidateWindow
                        : m.kind === "completed"
                        ? t.calendar.eventCompleted
                        : t.calendar.eventVotingWindow}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                    {m.election.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {m.election.description}
                  </p>
                </div>
                <div className="space-y-1 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums shrink-0 sm:text-end">
                  <p>
                    {t.calendar.startsLabel}: {formatLocaleDate(m.election.startTime)}
                  </p>
                  <p>
                    {t.calendar.endsLabel}: {formatLocaleDate(m.election.endTime)}
                  </p>
                </div>
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}
