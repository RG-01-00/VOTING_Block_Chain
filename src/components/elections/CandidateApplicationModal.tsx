import { useEffect } from "react";
import { Award, X } from "lucide-react";
import type {
  CandidateApplicationRecord,
  ElectionRecord,
  StudentRecord,
} from "../../types/votechain";
import { CandidateApplicationForm } from "./CandidateApplicationForm";

interface CandidateApplicationModalProps {
  election: ElectionRecord | null;
  isOpen: boolean;
  onClose: () => void;
  isCurrentRegistered: boolean;
  currentStudent: StudentRecord | null;
  existingApplication?: CandidateApplicationRecord;
  isAdmin?: boolean;
  onSubmitted?: () => void;
}

export function CandidateApplicationModal({
  election,
  isOpen,
  onClose,
  isCurrentRegistered,
  currentStudent,
  existingApplication,
  isAdmin = false,
  onSubmitted,
}: CandidateApplicationModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !election) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="candidate-app-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="my-8 w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
              <Award className="h-4 w-4" />
              <span>Candidate Application</span>
            </div>
            <h2
              id="candidate-app-modal-title"
              className="text-xl font-semibold text-slate-950 dark:text-slate-100"
            >
              Apply as Candidate
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close candidate application modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <CandidateApplicationForm
          election={election}
          isCurrentRegistered={isCurrentRegistered}
          currentStudent={currentStudent}
          existingApplication={existingApplication}
          isAdmin={isAdmin}
          onSubmitted={onSubmitted}
        />
      </div>
    </div>
  );
}
