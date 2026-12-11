import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Info,
  X,
} from "lucide-react";
import { useUserAccount } from "../../context/UserAccountContext";
import { useI18n } from "../../context/I18nContext";

export function NotificationBell() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
  } = useUserAccount();
  const { t, formatLocaleDate } = useI18n();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (target && !containerRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open]);

  const previewItems = notifications.slice(0, 6);

  const renderSeverityIcon = (
    severity: "info" | "success" | "warning" | "error"
  ) => {
    if (severity === "success") {
      return (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
      );
    }
    if (severity === "warning") {
      return (
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      );
    }
    if (severity === "error") {
      return (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
      );
    }
    return (
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={t.common.notifications}
        title={t.common.notifications}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200 bg-white text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-[#0E172E] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-[#152242]"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -end-1 inline-flex min-w-[1.125rem] h-[1.125rem] items-center justify-center rounded-full bg-[#2563EB] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.notifications.title}
          className="absolute end-0 top-11 z-50 w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0A1020] dark:shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-[#070B16]">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.notifications.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {unreadCount > 0
                  ? `${unreadCount} ${t.notifications.unreadCount}`
                  : t.notifications.allCaughtUp}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>{t.notifications.markAllRead}</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {previewItems.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {t.notifications.emptyTitle}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t.notifications.emptyDesc}
                </p>
              </div>
            ) : (
              previewItems.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-2.5 px-4 py-3 transition-colors ${
                    item.read
                      ? "bg-white dark:bg-[#0A1020]"
                      : "bg-blue-50/60 dark:bg-[#0F1B36]/80"
                  }`}
                >
                  {renderSeverityIcon(item.severity)}
                  <button
                    type="button"
                    onClick={() => {
                      void markNotificationRead(item.id);
                      setOpen(false);
                      if (item.targetRoute) navigate(item.targetRoute);
                    }}
                    className="min-w-0 flex-1 text-start"
                  >
                    <p
                      className={`text-xs leading-snug ${
                        item.read
                          ? "font-medium text-slate-700 dark:text-slate-300"
                          : "font-semibold text-slate-950 dark:text-white"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.description}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {formatLocaleDate(item.timestamp)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void dismissNotification(item.id)}
                    aria-label={t.notifications.dismiss}
                    title={t.notifications.dismiss}
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-slate-200/80 bg-slate-50/90 px-4 py-2.5 dark:border-slate-800 dark:bg-[#070B16]">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="block w-full text-center text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              {t.notifications.openCenter}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
