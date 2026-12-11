import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import { useUserAccount } from "../context/UserAccountContext";
import { useI18n } from "../context/I18nContext";
import { useBlockchain } from "../context/BlockchainContext";
import type {
  AppNotificationItem,
  NotificationCategory,
} from "../types/votechain";
import { BackButton } from "../components/common/BackButton";
import { EmptyState } from "../components/common/FeedbackPrimitives";
import { RevealSection } from "../components/common/MotionPrimitives";

function getSeverityStyles(severity: AppNotificationItem["severity"]) {
  switch (severity) {
    case "success":
      return {
        Icon: CheckCircle2,
        iconClass: "text-emerald-600 dark:text-emerald-400",
        bgClass: "bg-emerald-50 dark:bg-emerald-950/30",
      };
    case "warning":
      return {
        Icon: AlertTriangle,
        iconClass: "text-amber-600 dark:text-amber-400",
        bgClass: "bg-amber-50 dark:bg-amber-950/30",
      };
    case "error":
      return {
        Icon: XCircle,
        iconClass: "text-rose-600 dark:text-rose-400",
        bgClass: "bg-rose-50 dark:bg-rose-950/30",
      };
    default:
      return {
        Icon: Info,
        iconClass: "text-blue-600 dark:text-blue-400",
        bgClass: "bg-blue-50 dark:bg-blue-950/30",
      };
  }
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { walletAddress } = useBlockchain();
  const {
    notifications,
    unreadCount,
    hasActiveSession,
    isSigningIn,
    authenticateSession,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
  } = useUserAccount();
  const { t, formatLocaleDate } = useI18n();

  const [readFilter, setReadFilter] = useState<"all" | "unread">("all");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | NotificationCategory
  >("all");

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      if (readFilter === "unread" && item.read) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [notifications, readFilter, categoryFilter]);

  const categories: Array<{
    key: "all" | NotificationCategory;
    label: string;
  }> = [
    { key: "all", label: t.notifications.categories.all },
    { key: "registration", label: t.notifications.categories.registration },
    { key: "candidate", label: t.notifications.categories.candidate },
    { key: "election", label: t.notifications.categories.election },
    { key: "deadline", label: t.notifications.categories.deadline },
    { key: "transaction", label: t.notifications.categories.transaction },
    { key: "system", label: t.notifications.categories.system },
  ];

  const handleOpenItem = (item: AppNotificationItem) => {
    void markNotificationRead(item.id);
    if (item.targetRoute) {
      navigate(item.targetRoute);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label={t.common.backToHome} />
      </div>

      <RevealSection className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
            <Bell className="h-4 w-4" />
            <span>{t.common.notifications}</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
            {t.notifications.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.notifications.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {unreadCount > 0
              ? `${unreadCount} ${t.notifications.unreadCount}`
              : t.notifications.allCaughtUp}
          </span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {t.notifications.markAllRead}
            </button>
          )}
        </div>
      </RevealSection>

      {walletAddress && !hasActiveSession && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/80 p-4 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-blue-500/30 dark:bg-blue-950/20">
          <p className="text-blue-900 dark:text-blue-200">
            {t.notifications.signToSyncNote}
          </p>
          <button
            type="button"
            disabled={isSigningIn}
            onClick={() => void authenticateSession()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isSigningIn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isSigningIn ? t.common.signingIn : t.common.signInWithWallet}
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090E1B]">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryFilter(cat.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat.key
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090E1B]">
          {(
            [
              ["all", t.notifications.filterAll],
              ["unread", t.notifications.filterUnread],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setReadFilter(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                readFilter === key
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t.notifications.emptyTitle}
          description={t.notifications.emptyDesc}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const { Icon, iconClass, bgClass } = getSeverityStyles(item.severity);
            const catLabel =
              t.notifications.categories[item.category] || item.category;

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 sm:p-5 transition-colors ${
                  item.read
                    ? "border-slate-200 bg-white/85 dark:border-slate-800/80 dark:bg-[#0B1120]/85"
                    : "border-blue-300 bg-white shadow-xs dark:border-blue-500/40 dark:bg-[#0E162B]"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <button
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="flex items-start gap-3.5 text-start flex-1 min-w-0"
                  >
                    <span
                      className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bgClass}`}
                    >
                      <Icon className={`h-4 w-4 ${iconClass}`} />
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {catLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formatLocaleDate(item.timestamp)}
                        </span>
                        {!item.read && (
                          <span className="inline-block h-2 w-2 rounded-full bg-[#2563EB]" />
                        )}
                      </div>
                      <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                        {item.title}
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.description}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => void markNotificationRead(item.id)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#080D1A] dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        {t.notifications.markRead}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void dismissNotification(item.id)}
                      aria-label={t.notifications.dismiss}
                      title={t.notifications.dismiss}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
