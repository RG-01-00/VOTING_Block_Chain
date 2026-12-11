import { useEffect } from "react";
import { AlertTriangle, Loader2, ShieldAlert, X } from "lucide-react";
import { useI18n } from "../../context/I18nContext";
import { shortenAddress } from "../../utils/format";

export interface ConfirmDetailRow {
  label: string;
  value: string;
  mono?: boolean;
}

interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  actionName: string;
  walletAddress?: string | null;
  electionLabel?: string;
  candidateLabel?: string;
  detailRows?: ConfirmDetailRow[];
  severity?: "primary" | "warning" | "danger";
  confirmLabel?: string;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionModal({
  isOpen,
  title,
  description,
  actionName,
  walletAddress,
  electionLabel,
  candidateLabel,
  detailRows = [],
  severity = "primary",
  confirmLabel,
  isBusy = false,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isBusy) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isBusy, onCancel]);

  if (!isOpen) return null;

  const confirmButtonClasses =
    severity === "danger"
      ? "bg-rose-600 text-white hover:bg-rose-500"
      : severity === "warning"
      ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
      : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]";

  const iconClasses =
    severity === "danger"
      ? "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
      : severity === "warning"
      ? "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400"
      : "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
      onClick={() => {
        if (!isBusy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClasses}`}
            >
              {severity === "danger" ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                {t.confirm.reviewTransactionTitle}
              </p>
              <h2
                id="confirm-action-title"
                className="text-lg font-semibold text-slate-950 dark:text-slate-100"
              >
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {description && (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {description}
          </p>
        )}

        <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 px-4 py-1 text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-[#070C18]">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.confirm.actionLabel}
            </dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100 text-end">
              {actionName}
            </dd>
          </div>
          {walletAddress && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">
                {t.confirm.walletLabel}
              </dt>
              <dd className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                {shortenAddress(walletAddress, 6)}
              </dd>
            </div>
          )}
          {electionLabel && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">
                {t.confirm.targetElectionLabel}
              </dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 text-end">
                {electionLabel}
              </dd>
            </div>
          )}
          {candidateLabel && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">
                {t.confirm.targetCandidateLabel}
              </dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 text-end">
                {candidateLabel}
              </dd>
            </div>
          )}
          {detailRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-2.5"
            >
              <dt className="text-slate-500 dark:text-slate-400">{row.label}</dt>
              <dd
                className={`text-end text-slate-900 dark:text-slate-100 ${
                  row.mono ? "font-mono tabular-nums" : "font-medium"
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-200">
          {t.confirm.blockchainNotice}
        </p>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${confirmButtonClasses}`}
          >
            {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>
              {isBusy
                ? t.confirm.processingButton
                : confirmLabel || t.confirm.proceedButton}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
