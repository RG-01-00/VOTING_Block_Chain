import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  WifiOff,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";
import type { NetworkConnectionStatus } from "../../context/BlockchainContext";
import {
  CandidateApplicationStatus,
  EffectiveElectionState,
  RegistrationStatus,
  TransactionPhase,
  TransactionReceiptSummary,
} from "../../types/votechain";
import {
  getCandidateApplicationStatusLabel,
  getEffectiveElectionLabel,
  getRegistrationStatusLabel,
  shortenHash,
} from "../../utils/format";

export function SkeletonBlock({ className = "h-6 w-full" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-800/60 ${className}`}
      aria-hidden="true"
    />
  );
}

export function CardSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0C1222] dark:shadow-none"
        >
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-6 w-3/4" />
          <SkeletonBlock className="h-12 w-full" />
          <div className="pt-2 flex items-center justify-between">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-9 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs dark:border-slate-800/80 dark:bg-[#0C1222]/80 dark:shadow-none">
      <div className="mx-auto max-w-md space-y-3">
        <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {description}
        </p>
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorBanner({
  title = "Unable to load election data",
  message,
  onRetry,
  action,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-100"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="space-y-1">
            <p className="font-semibold text-rose-950 dark:text-rose-100">
              {title}
            </p>
            <p className="leading-relaxed text-rose-800 dark:text-rose-200/85">
              {message}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {action}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-medium text-rose-800 transition-colors hover:bg-rose-100 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-100 dark:hover:bg-rose-500/20 whitespace-nowrap"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ElectionServiceStatus({
  status,
  expectedNetworkLabel,
  expectedChainId,
  connectedChainId,
  configErrors = [],
  deploymentError,
  onRetry,
  onSwitchNetwork,
}: {
  status: NetworkConnectionStatus;
  expectedNetworkLabel: string;
  expectedChainId?: number;
  connectedChainId?: number | null;
  configErrors?: readonly string[];
  deploymentError?: string | null;
  onRetry?: () => void;
  onSwitchNetwork?: () => void;
}) {
  if (status === "wrong_network") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-300 bg-amber-50 p-6 sm:p-7 dark:border-amber-500/35 dark:bg-amber-950/20"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Wallet Network Mismatch</span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Switch MetaMask to {expectedNetworkLabel}
              {expectedChainId ? ` (Chain ID ${expectedChainId})` : ""}
            </h3>
            <p className="text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/80">
              {connectedChainId !== null && connectedChainId !== undefined
                ? `Your wallet is currently connected to Chain ID ${connectedChainId}. `
                : ""}
              Switch to {expectedNetworkLabel}
              {expectedChainId ? ` (Chain ID ${expectedChainId})` : ""} before submitting transactions.
            </p>
          </div>
          {onSwitchNetwork && (
            <button
              type="button"
              onClick={onSwitchNetwork}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              Switch Network
            </button>
          )}
        </div>
      </div>
    );
  }

  if (status === "unconfigured") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-rose-200 bg-rose-50 p-6 sm:p-8 dark:border-rose-500/35 dark:bg-rose-950/20"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Developer Configuration Error</span>
          </div>
          <div className="space-y-2 max-w-3xl">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Missing or Invalid Blockchain Environment Variables
            </h3>
            <p className="text-sm leading-relaxed text-rose-900/90 dark:text-rose-100/85">
              VoteChain requires deployment settings to be configured in the project{" "}
              <code className="font-mono text-rose-800 dark:text-rose-200">.env</code> file before connecting to smart contracts. No fallback addresses or mock data are active.
            </p>
          </div>
          {configErrors.length > 0 && (
            <ul className="space-y-1.5 rounded-lg border border-rose-200 bg-white p-4 font-mono text-xs text-rose-800 dark:border-rose-500/25 dark:bg-[#080B16]/80 dark:text-rose-200">
              {configErrors.map((err) => (
                <li key={err}>• {err}</li>
              ))}
            </ul>
          )}
          <p className="text-xs text-rose-800 dark:text-rose-200/75">
            Required variables:{" "}
            <code className="font-mono">VITE_RPC_URL</code>,{" "}
            <code className="font-mono">VITE_CHAIN_ID</code>,{" "}
            <code className="font-mono">VITE_NETWORK_NAME</code>,{" "}
            <code className="font-mono">VITE_STUDENT_REGISTRY_ADDRESS</code>,{" "}
            <code className="font-mono">VITE_VOTING_ADDRESS</code>.
          </p>
        </div>
      </div>
    );
  }

  const isOffline = status === "offline";
  const isInvalidSetup = status === "invalid_setup";

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 p-6 sm:p-8 dark:border-rose-500/30 dark:bg-rose-950/20"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
            {isOffline ? (
              <WifiOff className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>
              {isOffline
                ? "RPC Network Unreachable"
                : isInvalidSetup
                ? "Smart Contract Verification Failed"
                : "Connecting to Blockchain"}
            </span>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {isOffline
              ? `Unable to reach ${expectedNetworkLabel}`
              : isInvalidSetup
              ? "Deployed contract validation failed"
              : `Verifying ${expectedNetworkLabel}...`}
          </h3>
          <p className="text-sm leading-relaxed text-rose-900/90 dark:text-rose-100/85">
            {deploymentError ||
              (isOffline
                ? "Cannot reach the RPC endpoint configured in VITE_RPC_URL. Verify the node is running and serving the expected chain ID."
                : "Checking deployed StudentRegistry and Voting contract bytecode and linkage.")}
          </p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2.5 text-sm font-medium text-rose-800 transition-colors hover:bg-rose-100 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-100 dark:hover:bg-rose-500/20 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4" />
            Retry Verification
          </button>
        )}
      </div>
    </div>
  );
}

export function ElectionStateText({
  state,
}: {
  state: EffectiveElectionState;
}) {
  const label = getEffectiveElectionLabel(state);
  let colorClass = "text-slate-600 dark:text-slate-400";
  let Icon = Clock;

  if (state === EffectiveElectionState.Open) {
    colorClass = "text-emerald-700 dark:text-emerald-400";
    Icon = CheckCircle2;
  } else if (state === EffectiveElectionState.Scheduled) {
    colorClass = "text-blue-700 dark:text-blue-400";
    Icon = Clock;
  } else if (state === EffectiveElectionState.Expired) {
    colorClass = "text-amber-700 dark:text-amber-400";
    Icon = ShieldAlert;
  } else if (state === EffectiveElectionState.Ended) {
    colorClass = "text-slate-700 dark:text-slate-300";
    Icon = CheckCircle2;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function RegistrationStatusText({
  status,
}: {
  status: RegistrationStatus;
}) {
  const label = getRegistrationStatusLabel(status);
  let colorClass = "text-slate-600 dark:text-slate-400";
  let Icon = Info;

  if (status === RegistrationStatus.Approved) {
    colorClass = "text-emerald-700 dark:text-emerald-400";
    Icon = CheckCircle2;
  } else if (status === RegistrationStatus.Pending) {
    colorClass = "text-amber-700 dark:text-amber-400";
    Icon = Clock;
  } else if (
    status === RegistrationStatus.Rejected ||
    status === RegistrationStatus.Revoked
  ) {
    colorClass = "text-rose-700 dark:text-rose-400";
    Icon = XCircle;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function CandidateApplicationStatusText({
  status,
}: {
  status: CandidateApplicationStatus;
}) {
  const label = getCandidateApplicationStatusLabel(status);
  let colorClass = "text-slate-600 dark:text-slate-400";
  let Icon = Info;

  if (status === CandidateApplicationStatus.Approved) {
    colorClass = "text-emerald-700 dark:text-emerald-400";
    Icon = CheckCircle2;
  } else if (status === CandidateApplicationStatus.Pending) {
    colorClass = "text-amber-700 dark:text-amber-400";
    Icon = Clock;
  } else if (status === CandidateApplicationStatus.Rejected) {
    colorClass = "text-rose-700 dark:text-rose-400";
    Icon = XCircle;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function TransactionStatusPanel({
  phase,
  pendingHash,
  receipt,
  errorMessage,
  onDismiss,
}: {
  phase: TransactionPhase;
  pendingHash: string | null;
  receipt: TransactionReceiptSummary | null;
  errorMessage: string | null;
  onDismiss?: () => void;
}) {
  if (phase === "idle") return null;

  return (
    <div
      className={`rounded-xl border p-4 text-sm ${
        phase === "confirmed"
          ? "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-emerald-100"
          : phase === "failed"
          ? "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-100"
          : "border-blue-200 bg-blue-50 text-blue-950 dark:border-blue-500/30 dark:bg-blue-950/20 dark:text-blue-100"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {phase === "awaiting_signature" || phase === "pending_confirmation" ? (
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
          ) : phase === "confirmed" ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <div className="space-y-1">
            <p className="font-semibold">
              {phase === "awaiting_signature" && "Waiting for wallet signature"}
              {phase === "pending_confirmation" && "Transaction pending confirmation"}
              {phase === "confirmed" && "Transaction confirmed on-chain"}
              {phase === "failed" && "Transaction reverted or cancelled"}
            </p>
            {phase === "awaiting_signature" && (
              <p className="text-xs text-blue-800 dark:text-blue-200/80">
                Confirm the transaction inside MetaMask to broadcast it to the network.
              </p>
            )}
            {pendingHash && phase === "pending_confirmation" && (
              <p className="font-mono text-xs text-blue-800 dark:text-blue-200/85 tabular-nums">
                Tx Hash: {shortenHash(pendingHash, 10)}
              </p>
            )}
            {receipt && phase === "confirmed" && (
              <div className="space-y-1 text-xs text-emerald-800 dark:text-emerald-200/85">
                <p>{receipt.description}</p>
                <p className="font-mono tabular-nums">
                  Block #{receipt.blockNumber} · Hash {shortenHash(receipt.hash, 10)} · Gas {receipt.gasUsed}
                </p>
              </div>
            )}
            {errorMessage && phase === "failed" && (
              <p className="text-xs text-rose-800 dark:text-rose-200/85">
                {errorMessage}
              </p>
            )}
          </div>
        </div>
        {onDismiss && (phase === "confirmed" || phase === "failed") && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
