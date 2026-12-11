import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, CheckCircle2, HelpCircle, UserCheck, Vote, X } from "lucide-react";
import { useI18n } from "../../context/I18nContext";

interface OnboardingGuideModalProps {
  isOpen: boolean;
  studentId?: string | null;
  onClose: () => void;
}

const STEP_ICONS = [UserCheck, Award, Vote] as const;

export function OnboardingGuideModal({
  isOpen,
  studentId,
  onClose,
}: OnboardingGuideModalProps) {
  const { t } = useI18n();
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const steps = t.onboarding.steps;
  const current = steps[stepIndex] ?? steps[0];
  const Icon = STEP_ICONS[stepIndex] ?? UserCheck;
  const isLast = stepIndex === steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {studentId
                  ? `${t.onboarding.registeredNote}: ${studentId}`
                  : t.onboarding.badge}
              </span>
            </div>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {t.onboarding.welcomeTitle} · {stepIndex + 1}/{steps.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3 dark:border-slate-800 dark:bg-[#080D1A]">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
            <Icon className="h-5 w-5" />
          </div>
          <h2
            id="onboarding-guide-title"
            className="text-lg font-semibold text-slate-950 dark:text-slate-100"
          >
            {current.title}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {current.body}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {steps.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-5 bg-[#2563EB]"
                    : "w-1.5 bg-slate-300 dark:bg-slate-700"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {t.common.skipForNow}
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                {t.onboarding.gotIt}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((i) => Math.min(steps.length - 1, i + 1))
                }
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                {t.calendar.nextMonth}
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200/80 pt-3 dark:border-slate-800/80">
          <Link
            to="/help"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>{t.onboarding.openHelpCenter}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
