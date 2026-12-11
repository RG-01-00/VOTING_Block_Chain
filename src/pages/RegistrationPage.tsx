import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Eye, Wallet } from "lucide-react";
import { RegistrationStatus } from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useTransaction } from "../hooks/useTransaction";
import { submitRegistrationRequest } from "../services/registry";
import {
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
  TransactionStatusPanel,
} from "../components/common/FeedbackPrimitives";
import { formatTimestamp, shortenAddress } from "../utils/format";

export function RegistrationPage({ data }: { data: VoteChainOverviewState }) {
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

  const student = data.currentStudent;
  const status = student?.status ?? RegistrationStatus.None;
  const canSubmitForm =
    status === RegistrationStatus.None || status === RegistrationStatus.Rejected;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!signer) return;

    if (!fullName.trim()) {
      setValidationError("Full student name is required.");
      return;
    }
    if (!studentId.trim()) {
      setValidationError("University student ID is required.");
      return;
    }

    setValidationError(null);
    const result = await txRunner.execute("Registration Request", (onPending) =>
      submitRegistrationRequest(signer, fullName, studentId, onPending)
    );
    if (result) {
      setFullName("");
      setStudentId("");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2 border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-blue-400">Voter Eligibility</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">
          Student Registration
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Submit your wallet address and academic identifier to <code className="font-mono text-slate-300">StudentRegistry.sol</code>. Only administrator-approved students are eligible to vote.
        </p>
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
      ) : !walletAddress ? (
        <EmptyState
          title="Connect MetaMask to Register"
          description="Your Ethereum wallet address serves as your verifiable voter identity. Connect MetaMask to view your registration status or submit a new request."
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
      ) : (
        <div className="space-y-6">
          {/* Current Status Card */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#0B1120] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-slate-400">Connected Wallet</p>
                <p className="font-mono text-sm text-slate-100 tabular-nums">
                  {shortenAddress(walletAddress, 8)}
                </p>
              </div>
              <RegistrationStatusText status={status} />
            </div>

            {status !== RegistrationStatus.None && student && (
              <dl className="grid gap-4 border-t border-slate-800/80 pt-5 text-xs sm:grid-cols-3">
                <div>
                  <dt className="text-slate-400">Registered Name</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-100">
                    {student.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Student ID</dt>
                  <dd className="mt-1 font-mono text-sm text-slate-100">
                    {student.studentId}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Last Updated</dt>
                  <dd className="mt-1 font-mono text-slate-300 tabular-nums">
                    {formatTimestamp(student.updatedAt)}
                  </dd>
                </div>
              </dl>
            )}

            {status === RegistrationStatus.Approved && (
              <div className="flex flex-col gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Your wallet is approved to vote in all active elections.
                </span>
                <Link
                  to="/vote"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap self-start"
                >
                  Enter Voting Booth
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {status === RegistrationStatus.Pending && (
              <p className="border-t border-slate-800/80 pt-5 text-xs leading-relaxed text-amber-300/90">
                Your registration request is queued on-chain. Once the election administrator approves your request, voting access unlocks automatically.
              </p>
            )}

            {status === RegistrationStatus.Rejected && (
              <p className="border-t border-slate-800/80 pt-5 text-xs leading-relaxed text-rose-300/90">
                Your previous registration request was rejected and your claimed Student ID was released. You may submit a new registration request below with corrected details.
              </p>
            )}

            {status === RegistrationStatus.Revoked && (
              <p className="border-t border-slate-800/80 pt-5 text-xs leading-relaxed text-rose-300/90">
                Your wallet authorization has been revoked by the administrator. Revoked wallets cannot self-re-register and must be explicitly restored by an administrator.
              </p>
            )}
          </div>

          {/* Registration / Resubmission Form */}
          {canSubmitForm && (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="rounded-2xl border border-slate-800/80 bg-[#0B1120] p-6 sm:p-8 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-slate-100">
                  {status === RegistrationStatus.Rejected
                    ? "Submit Updated Registration Request"
                    : "Submit Registration Request"}
                </h2>
                <p className="text-xs text-slate-400">
                  Provide your official full name and academic student identifier.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="student-name"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Full Name
                  </label>
                  <input
                    id="student-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Nadia Benali"
                    className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#060A15] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="student-id"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Student ID
                  </label>
                  <input
                    id="student-id"
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. STU-2026-0412"
                    className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#060A15] px-3.5 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#080D1A] p-4 text-xs leading-relaxed text-slate-400">
                <div className="flex items-start gap-2.5">
                  <Eye className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                  <p>
                    <strong>Public On-Chain Record:</strong> Your wallet address, full name, and student ID are stored in <code className="font-mono text-slate-300">StudentRegistry</code> and emitted in public blockchain events.
                  </p>
                </div>
              </div>

              {validationError && (
                <p className="text-xs font-medium text-rose-400">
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
          )}
        </div>
      )}
    </div>
  );
}
