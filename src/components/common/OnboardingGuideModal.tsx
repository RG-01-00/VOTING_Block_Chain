import { useEffect, useState } from "react";
import { Award, CheckCircle2, UserCheck, Vote, X } from "lucide-react";

interface OnboardingGuideModalProps {
  isOpen: boolean;
  studentId?: string | null;
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    step: "Step 1 of 3",
    title: "Registration Submitted",
    description:
      "An administrator will review and approve your Student ID. Once approved, voting and candidate applications unlock automatically.",
    Icon: UserCheck,
  },
  {
    step: "Step 2 of 3",
    title: "Apply or Vote",
    description:
      "Approved students can apply to run in Open for Candidates elections or cast one ballot per election once voting opens.",
    Icon: Award,
  },
  {
    step: "Step 3 of 3",
    title: "Verify by Student ID",
    description:
      "Track your ballots in My Activity or verify participation in Results using your Student ID.",
    Icon: Vote,
  },
] as const;

export function OnboardingGuideModal({
  isOpen,
  studentId,
  onClose,
}: OnboardingGuideModalProps) {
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

  const current = GUIDE_STEPS[stepIndex];
  const Icon = current.Icon;
  const isLast = stepIndex === GUIDE_STEPS.length - 1;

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
                {studentId ? `Quick Guide · ${studentId}` : "VoteChain Guide"}
              </span>
            </div>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {current.step}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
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
            {current.description}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {GUIDE_STEPS.map((_, idx) => (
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
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Back
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Got it
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))
                }
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
