import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, CheckCircle2, Eye, ShieldCheck, Wallet } from "lucide-react";
import { RegistrationStatus } from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useTransaction } from "../hooks/useTransaction";
import { submitRegistrationRequest } from "../services/registry";
import { BackButton } from "../components/common/BackButton";
import { ConfirmActionModal } from "../components/common/ConfirmActionModal";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
  TransactionStatusPanel,
} from "../components/common/FeedbackPrimitives";
import { RevealSection } from "../components/common/MotionPrimitives";
import { formatTimestamp } from "../utils/format";

interface RegistrationPageProps {
  data: VoteChainOverviewState;
  onRegistrationCompleted?: (studentId: string) => void;
}

export function RegistrationPage({
  data,
  onRegistrationCompleted,
}: RegistrationPageProps) {
  const {
    config,
    configErrors,
    deploymentError,
    isConfigured,
    connectionStatus,
    expectedNetworkLabel,
    chainId,
    walletAddress,
    signer,
    isWrongNetwork,
    connectWallet,
    switchToExpectedNetwork,
    triggerRefresh,
  } = useBlockchain();

  const txRunner = useTransaction();

  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const student = data.currentStudent;
  const status = student?.status ?? RegistrationStatus.None;
  const canSubmitForm =
    !data.isAdmin &&
    (status === RegistrationStatus.None ||
      status === RegistrationStatus.Rejected);
  const identityLabel = student?.studentId || data.resolveIdentity(walletAddress);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!signer || data.isAdmin) return;

    const cleanName = fullName.trim();
    const cleanId = studentId.trim();

    if (!cleanName) {
      setValidationError("Full student name is required.");
      return;
    }
    if (!cleanId) {
      setValidationError("University student ID is required.");
      return;
    }

    setValidationError(null);
    setConfirmOpen(true);
  };

  const executeRegistration = async () => {
    if (!signer || data.isAdmin) return;
    const cleanName = fullName.trim();
    const cleanId = studentId.trim();
    if (!cleanName || !cleanId) return;

    const result = await txRunner.execute("Registration Request", (onPending) =>
      submitRegistrationRequest(signer, cleanName, cleanId, onPending)
    );
    if (result) {
      setConfirmOpen(false);
      setFullName("");
      setStudentId("");
      data.reload();
      onRegistrationCompleted?.(cleanId);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label="Back" />
      </div>

      <RevealSection className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800/80">
        <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
          Voter Eligibility
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
          Student Registration
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Submit your full name and Student ID. Administrator approval unlocks voting and candidate applications.
        </p>
      </RevealSection>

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
      ) : !walletAddress ? (
        <EmptyState
          title="Connect MetaMask to Register"
          description="Connect your MetaMask account to check your registration status or submit your Student ID."
          action={
            <button
              type="button"
              onClick={() => void connectWallet()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Wallet className="h-4 w-4" />
              Connect Wallet
            </button>
          }
        />
      ) : isWrongNetwork ? (
        <ElectionServiceStatus
          status="wrong_network"
          expectedNetworkLabel={expectedNetworkLabel}
          expectedChainId={config.expectedChainId}
          connectedChainId={chainId}
          onSwitchNetwork={() => void switchToExpectedNetwork()}
        />
      ) : data.loading ? (
        <CardSkeletonGrid count={1} />
      ) : data.isAdmin ? (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/80 p-6 sm:p-8 space-y-4 dark:border-blue-500/30 dark:bg-blue-950/20">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Administrator Wallet Detected
              </h2>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Administrator accounts approve or reject student registrations and view candidates and vote counts. Administrators do not register as student voters or candidates.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  to="/admin?tab=students"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Open Student Approvals
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/elections"
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-300 bg-white px-4 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-500/40 dark:bg-[#0B1120] dark:text-blue-300"
                >
                  View Elections
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Current Status Card */}
          <RevealSection className="rounded-2xl border border-slate-200 bg-white/95 p-6 sm:p-8 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Student Identity
                </p>
                <p className="font-mono text-sm text-slate-900 dark:text-slate-100 tabular-nums">
                  {identityLabel}
                </p>
              </div>
              <RegistrationStatusText status={status} />
            </div>

            {status !== RegistrationStatus.None && student && (
              <dl className="grid gap-4 border-t border-slate-200 pt-5 text-xs sm:grid-cols-3 dark:border-slate-800/80">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">
                    Registered Name
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-950 dark:text-slate-100">
                    {student.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">
                    Student ID
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-slate-950 dark:text-slate-100">
                    {student.studentId}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">
                    Last Updated
                  </dt>
                  <dd className="mt-1 font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatTimestamp(student.updatedAt)}
                  </dd>
                </div>
              </dl>
            )}

            {status === RegistrationStatus.Approved && (
              <div className="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Approved to vote and apply as a candidate.
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to="/apply"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Apply as Candidate
                  </Link>
                  <Link
                    to="/vote"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    Enter Voting Booth
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {status === RegistrationStatus.Pending && (
              <p className="border-t border-slate-200 pt-5 text-xs leading-relaxed text-amber-800 dark:border-slate-800/80 dark:text-amber-300/90">
                Awaiting administrator approval before voting or applying as a candidate.
              </p>
            )}

            {status === RegistrationStatus.Rejected && (
              <p className="border-t border-slate-200 pt-5 text-xs leading-relaxed text-rose-700 dark:border-slate-800/80 dark:text-rose-300/90">
                Previous request was rejected. Submit corrected details below.
              </p>
            )}

            {status === RegistrationStatus.Revoked && (
              <p className="border-t border-slate-200 pt-5 text-xs leading-relaxed text-rose-700 dark:border-slate-800/80 dark:text-rose-300/90">
                Authorization revoked by administrator. Contact an administrator to restore access.
              </p>
            )}
          </RevealSection>

          {/* Registration / Resubmission Form */}
          {canSubmitForm && (
            <RevealSection delay={0.05}>
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-slate-200 bg-white/95 p-6 sm:p-8 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none"
              >
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                    {status === RegistrationStatus.Rejected
                      ? "Resubmit Registration Request"
                      : "Submit Registration Request"}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Enter your official full name and university Student ID.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="student-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Full Name
                    </label>
                    <input
                      id="student-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Nadia Benali"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="student-id"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Student ID
                    </label>
                    <input
                      id="student-id"
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g. STU-2026-0412"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-400">
                  <div className="flex items-start gap-2.5">
                    <Eye className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <p>
                      Your name and Student ID are recorded on-chain for voter verification.
                    </p>
                  </div>
                </div>

                {validationError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {validationError}
                  </p>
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
                    disabled={txRunner.isBusy}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {txRunner.isBusy
                      ? "Submitting Request..."
                      : "Submit Registration"}
                  </button>
                </div>
              </form>
            </RevealSection>
          )}
        </div>
      )}

      <ConfirmActionModal
        isOpen={confirmOpen}
        title="Confirm Student Registration"
        description="Verify your official Full Name and Student ID before signing in MetaMask."
        actionName="Submit Registration Request"
        walletAddress={walletAddress}
        detailRows={[
          { label: "Full Name", value: fullName.trim() },
          { label: "Student ID", value: studentId.trim(), mono: true },
        ]}
        isBusy={txRunner.isBusy}
        onConfirm={() => void executeRegistration()}
        onCancel={() => {
          if (!txRunner.isBusy) setConfirmOpen(false);
        }}
      />
    </div>
  );
}
