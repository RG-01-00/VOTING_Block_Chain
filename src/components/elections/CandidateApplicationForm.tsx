import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Info,
  ShieldAlert,
  Trash2,
  Upload,
  Wallet,
} from "lucide-react";
import {
  CandidateApplicationStatus,
  ElectionStatus,
  RegistrationStatus,
  type CandidateApplicationRecord,
  type ElectionRecord,
  type StudentRecord,
} from "../../types/votechain";
import { useBlockchain } from "../../context/BlockchainContext";
import { useToast } from "../../context/ToastContext";
import { useTransaction } from "../../hooks/useTransaction";
import { applyAsCandidateTx } from "../../services/voting";
import {
  checkCvStorageCapabilities,
  uploadCandidateCv,
  validateCvFile,
  type CvStorageCapabilities,
} from "../../services/candidateCv";
import {
  CandidateApplicationStatusText,
  RegistrationStatusText,
  TransactionStatusPanel,
} from "../common/FeedbackPrimitives";
import { ConfirmActionModal } from "../common/ConfirmActionModal";
import { formatTimestamp } from "../../utils/format";

interface CandidateApplicationFormProps {
  election: ElectionRecord;
  isCurrentRegistered: boolean;
  currentStudent: StudentRecord | null;
  existingApplication?: CandidateApplicationRecord;
  isAdmin?: boolean;
  onSubmitted?: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function CandidateApplicationForm({
  election,
  isCurrentRegistered,
  currentStudent,
  existingApplication,
  isAdmin = false,
  onSubmitted,
}: CandidateApplicationFormProps) {
  const {
    walletAddress,
    signer,
    isWrongNetwork,
    expectedNetworkLabel,
    connectWallet,
    switchToExpectedNetwork,
  } = useBlockchain();
  const { pushToast } = useToast();
  const txRunner = useTransaction();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [candidateName, setCandidateName] = useState(
    currentStudent?.name ?? ""
  );
  const [manifesto, setManifesto] = useState("");
  const [selectedCv, setSelectedCv] = useState<File | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);
  const [cvCapabilities, setCvCapabilities] =
    useState<CvStorageCapabilities | null>(null);
  const [cvUploading, setCvUploading] = useState(false);
  const [cvUploadedName, setCvUploadedName] = useState<string | null>(null);
  const [cvUploadFailure, setCvUploadFailure] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (currentStudent?.name && !candidateName) {
      setCandidateName(currentStudent.name);
    }
  }, [currentStudent?.name, candidateName]);

  useEffect(() => {
    let active = true;
    void checkCvStorageCapabilities().then((caps) => {
      if (active) setCvCapabilities(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  const regStatus = currentStudent?.status ?? RegistrationStatus.None;
  const appStatus = existingApplication?.status ?? CandidateApplicationStatus.None;
  const electionAcceptsApplications = election.status === ElectionStatus.Created;

  const canSubmit =
    !isAdmin &&
    electionAcceptsApplications &&
    isCurrentRegistered &&
    (appStatus === CandidateApplicationStatus.None ||
      appStatus === CandidateApplicationStatus.Rejected);

  const handleCvChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const error = validateCvFile(file);
    if (error) {
      setCvError(error);
      setSelectedCv(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setCvError(null);
    setCvUploadFailure(null);
    setSelectedCv(file);
  };

  const handleRemoveCv = () => {
    setSelectedCv(null);
    setCvError(null);
    setCvUploadFailure(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!signer || !walletAddress || isAdmin) return;

    if (!candidateName.trim()) {
      setValidationError("Candidate display name is required.");
      return;
    }
    if (!manifesto.trim()) {
      setValidationError("Candidate platform summary is required.");
      return;
    }
    if (selectedCv) {
      const fileErr = validateCvFile(selectedCv);
      if (fileErr) {
        setCvError(fileErr);
        return;
      }
      if (cvCapabilities && !cvCapabilities.supported) {
        setCvError(
          cvCapabilities.reason ||
            "Off-chain CV storage backend is unavailable. Remove the PDF to submit without a CV."
        );
        return;
      }
    }

    setValidationError(null);
    setCvUploadFailure(null);
    setCvUploadedName(null);
    setConfirmOpen(true);
  };

  const executeConfirmedApplication = async () => {
    if (!signer || !walletAddress || isAdmin) return;

    const txReceipt = await txRunner.execute(
      "Candidate Application",
      (onPending) =>
        applyAsCandidateTx(
          signer,
          election.id,
          candidateName,
          manifesto,
          onPending
        )
    );

    if (!txReceipt) return;
    setConfirmOpen(false);

    if (selectedCv && cvCapabilities?.supported) {
      setCvUploading(true);
      try {
        const stored = await uploadCandidateCv(
          signer,
          election.id,
          walletAddress,
          selectedCv
        );
        setCvUploadedName(stored.fileName);
        pushToast({
          variant: "success",
          title: "Optional CV stored securely",
          description: `${stored.fileName} is restricted to authorized election administrators.`,
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "CV upload failed after on-chain application succeeded.";
        setCvUploadFailure(msg);
        pushToast({
          variant: "warning",
          title: "On-chain application saved; CV upload failed",
          description: msg,
        });
      } finally {
        setCvUploading(false);
      }
    }

    setManifesto("");
    setSelectedCv(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    onSubmitted?.();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80">
        <div className="space-y-1">
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Election #{election.id} · Window: {formatTimestamp(election.startTime)}{" "}
            → {formatTimestamp(election.endTime)}
          </p>
          <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
            {election.title}
          </h3>
        </div>
        {existingApplication &&
          existingApplication.status !== CandidateApplicationStatus.None && (
            <CandidateApplicationStatusText status={existingApplication.status} />
          )}
      </div>

      {!walletAddress ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3 dark:border-slate-800 dark:bg-[#080D1A]">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Connect MetaMask to Apply as a Candidate
          </p>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Only approved students can submit candidate applications. Connect your MetaMask student wallet to check eligibility and apply.
          </p>
          <button
            type="button"
            onClick={() => void connectWallet()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Wallet className="h-3.5 w-3.5" />
            Connect Wallet
          </button>
        </div>
      ) : isWrongNetwork ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 space-y-3 dark:border-amber-500/30 dark:bg-amber-950/20">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Switch MetaMask to {expectedNetworkLabel}
          </p>
          <p className="text-xs text-amber-900 dark:text-amber-200">
            Your wallet is connected to a different network. Switch networks before applying.
          </p>
          <button
            type="button"
            onClick={() => void switchToExpectedNetwork()}
            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            Switch Network
          </button>
        </div>
      ) : isAdmin ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 space-y-3 dark:border-blue-500/30 dark:bg-blue-950/20">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Administrators Cannot Apply as Candidates
              </p>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Administrator accounts can only view candidates, review student applications, and manage elections. Candidate self-applications are restricted to approved student wallets.
              </p>
              <Link
                to="/admin?tab=applications"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Review Student Applications
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : !isCurrentRegistered ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 space-y-3 dark:border-amber-500/30 dark:bg-amber-950/15">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Approved Student Registration Required
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-mono tabular-nums">
                  {currentStudent?.studentId || "Unregistered Student"}
                </span>
                <span aria-hidden="true">·</span>
                <RegistrationStatusText status={regStatus} />
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Complete student registration first before applying as a candidate.
              </p>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Open Student Registration
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : !electionAcceptsApplications ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300">
          Candidate applications for this election are closed because the election has already been published or ended.
        </div>
      ) : appStatus === CandidateApplicationStatus.Pending ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-200 space-y-1.5">
          <p className="font-semibold">
            Your candidate application is Pending Review.
          </p>
          {existingApplication && (
            <p>
              Submitted name: <strong>{existingApplication.name}</strong> —{" "}
              {existingApplication.description}
            </p>
          )}
          <p>
            Duplicate applications for the same election are blocked. Once an administrator approves your application, you will appear in the official candidate list.
          </p>
        </div>
      ) : appStatus === CandidateApplicationStatus.Approved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-emerald-200 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Your application was Approved. You are on the official candidate list.
            </span>
          </div>
          <p>
            You remain eligible to cast one vote as an approved student once the voting window opens.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {appStatus === CandidateApplicationStatus.Rejected && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-200">
              Your previous candidate application for this election was rejected. You may submit an updated application below before the election is published.
            </div>
          )}

          <div>
            <label
              htmlFor={`cand-name-${election.id}`}
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Ballot Display Name
            </label>
            <input
              id={`cand-name-${election.id}`}
              type="text"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              placeholder="e.g. Nadia Benali"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
            />
          </div>

          <div>
            <label
              htmlFor={`cand-manifesto-${election.id}`}
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Platform Summary & Goals
            </label>
            <textarea
              id={`cand-manifesto-${election.id}`}
              rows={3}
              value={manifesto}
              onChange={(e) => setManifesto(e.target.value)}
              placeholder="Summarize your platform, priorities, and commitments for voters..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
            />
          </div>

          {/* Optional CV Upload (PDF only, stored off-chain & restricted to admins) */}
          <div className="space-y-2">
            <label
              htmlFor={`cand-cv-${election.id}`}
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Upload CV (Optional)
            </label>

            <input
              ref={fileInputRef}
              id={`cand-cv-${election.id}`}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleCvChange}
              disabled={cvCapabilities !== null && !cvCapabilities.supported}
              className="sr-only"
            />

            {cvCapabilities && !cvCapabilities.supported ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Off-chain CV upload unavailable in current runtime
                    </p>
                    <p>{cvCapabilities.reason}</p>
                    <p>
                      You may still submit your candidate application on-chain without a CV.
                    </p>
                  </div>
                </div>
              </div>
            ) : selectedCv ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-xs dark:border-slate-700 dark:bg-[#060A15]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {selectedCv.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      PDF · {formatFileSize(selectedCv.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCv}
                    aria-label="Remove selected CV"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200 dark:hover:bg-rose-950/60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-left text-xs transition-colors hover:border-blue-500 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-[#060A15] dark:hover:border-blue-500/60 dark:hover:bg-[#0B1325]"
              >
                <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                  <Upload className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span>Select PDF document (max 5 MB)</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Optional
                </span>
              </button>
            )}

            {cvError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {cvError}
              </p>
            )}

            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              CV PDFs are never stored on the blockchain or exposed publicly. Documents are stored privately off-chain and accessible only to verified election administrators during review.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-400">
            <div className="flex items-start gap-2.5">
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <p>
                Only administrator-approved candidates enter the official ballot.
              </p>
            </div>
          </div>

          {validationError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {validationError}
            </p>
          )}

          {cvUploadedName && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-emerald-200">
              CV <strong>{cvUploadedName}</strong> uploaded securely off-chain for administrator review.
            </div>
          )}

          {cvUploadFailure && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-200">
              Your on-chain application succeeded, but the optional CV upload failed: {cvUploadFailure}
            </div>
          )}

          <TransactionStatusPanel
            phase={txRunner.phase}
            pendingHash={txRunner.pendingHash}
            receipt={txRunner.receipt}
            errorMessage={txRunner.errorMessage}
            onDismiss={txRunner.reset}
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canSubmit || txRunner.isBusy || cvUploading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {txRunner.isBusy
                ? "Submitting Application..."
                : cvUploading
                ? "Uploading Optional CV..."
                : appStatus === CandidateApplicationStatus.Rejected
                ? "Resubmit Candidate Application"
                : "Submit Candidate Application"}
            </button>
          </div>
        </form>
      )}

      <ConfirmActionModal
        isOpen={confirmOpen}
        title="Confirm Candidate Application"
        description="Review your candidacy details before signing the smart contract transaction."
        actionName="Apply as Candidate"
        walletAddress={walletAddress}
        electionLabel={`#${election.id} · ${election.title}`}
        candidateLabel={candidateName.trim()}
        detailRows={[
          {
            label: "Optional PDF CV",
            value: selectedCv ? selectedCv.name : "None attached",
          },
        ]}
        isBusy={txRunner.isBusy || cvUploading}
        onConfirm={() => void executeConfirmedApplication()}
        onCancel={() => {
          if (!txRunner.isBusy && !cvUploading) setConfirmOpen(false);
        }}
      />
    </div>
  );
}
