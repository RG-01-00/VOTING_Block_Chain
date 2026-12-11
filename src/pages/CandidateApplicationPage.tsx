import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  CandidateApplicationStatus,
  ElectionStatus,
  RegistrationStatus,
} from "../types/votechain";
import type { VoteChainOverviewState } from "../hooks/useVoteChainData";
import { useBlockchain } from "../context/BlockchainContext";
import { useTransaction } from "../hooks/useTransaction";
import { applyAsCandidateTx } from "../services/voting";
import { BackButton } from "../components/common/BackButton";
import {
  CandidateApplicationStatusText,
  CardSkeletonGrid,
  ElectionServiceStatus,
  EmptyState,
  ErrorBanner,
  RegistrationStatusText,
  TransactionStatusPanel,
} from "../components/common/FeedbackPrimitives";
import { formatTimestamp, shortenAddress } from "../utils/format";

export function CandidateApplicationPage({
  data,
}: {
  data: VoteChainOverviewState;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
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

  // Only elections in Created status (before voting starts) accept candidate applications
  const openForApplications = useMemo(
    () => data.elections.filter((e) => e.status === ElectionStatus.Created),
    [data.elections]
  );

  const requestedId = Number(searchParams.get("election"));
  const [selectedElectionId, setSelectedElectionId] = useState<number | null>(
    requestedId || null
  );
  const [candidateName, setCandidateName] = useState("");
  const [manifesto, setManifesto] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (requestedId && openForApplications.some((e) => e.id === requestedId)) {
      setSelectedElectionId(requestedId);
    } else if (
      (!selectedElectionId ||
        !openForApplications.some((e) => e.id === selectedElectionId)) &&
      openForApplications.length > 0
    ) {
      setSelectedElectionId(openForApplications[0].id);
    }
  }, [openForApplications, requestedId, selectedElectionId]);

  // Pre-fill student's registered name for convenience if blank
  useEffect(() => {
    if (data.currentStudent?.name && !candidateName) {
      setCandidateName(data.currentStudent.name);
    }
  }, [data.currentStudent?.name, candidateName]);

  const selectedElection = useMemo(
    () =>
      openForApplications.find((e) => e.id === selectedElectionId) ?? null,
    [openForApplications, selectedElectionId]
  );

  const existingAppForSelected = selectedElection
    ? data.walletCandidateApps[selectedElection.id]
    : undefined;

  const canApplyForSelected =
    Boolean(selectedElection) &&
    (!existingAppForSelected ||
      existingAppForSelected.status === CandidateApplicationStatus.None ||
      existingAppForSelected.status === CandidateApplicationStatus.Rejected);

  const allWalletApplications = useMemo(() => {
    return Object.values(data.walletCandidateApps).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
  }, [data.walletCandidateApps]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!signer || !selectedElection) return;

    if (!candidateName.trim()) {
      setValidationError("Candidate display name is required.");
      return;
    }
    if (!manifesto.trim()) {
      setValidationError("Candidate platform summary is required.");
      return;
    }

    setValidationError(null);
    const res = await txRunner.execute(
      "Candidate Application",
      (onPending) =>
        applyAsCandidateTx(
          signer,
          selectedElection.id,
          candidateName,
          manifesto,
          onPending
        )
    );
    if (res) {
      setManifesto("");
      data.reload();
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/elections" label="Back" />
      </div>

      <div className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800/80">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
          <Award className="h-4 w-4" />
          <span>Candidacy Onboarding</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
          Candidate Applications
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Approved students can apply to stand as candidates in upcoming elections before voting opens. An administrator reviews each application before adding approved candidates to the official ballot.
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
          title="Connect MetaMask to Apply as a Candidate"
          description="Only verified, administrator-approved student wallets can submit candidate applications on-chain."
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
        <CardSkeletonGrid count={2} />
      ) : !data.isCurrentRegistered ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 sm:p-8 space-y-4 dark:border-amber-500/30 dark:bg-amber-950/15">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Approved Student Status Required
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-mono tabular-nums">
                  {shortenAddress(walletAddress)}
                </span>
                <span aria-hidden="true">·</span>
                <RegistrationStatusText
                  status={
                    data.currentStudent?.status ?? RegistrationStatus.None
                  }
                />
              </div>
              <p className="max-w-xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Student registration and candidate applications are separate steps. Your wallet must first be approved in{" "}
                <code className="font-mono">StudentRegistry</code> before you can apply to run in an election.
              </p>
              <div className="pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Open Student Registration
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Application Form for Upcoming (Created) Elections */}
          {openForApplications.length === 0 ? (
            <EmptyState
              title="No upcoming elections accepting candidate applications"
              description="Candidate applications are accepted while an election is in Draft (Created) status, before the administrator starts voting. Active or ended elections no longer accept new candidates."
              action={
                <Link
                  to="/elections"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Explore Elections
                </Link>
              }
            />
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Upcoming Elections Open for Applications ({openForApplications.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {openForApplications.map((election) => {
                    const isSelected = election.id === selectedElection?.id;
                    const app = data.walletCandidateApps[election.id];
                    return (
                      <button
                        key={election.id}
                        type="button"
                        onClick={() => {
                          setSelectedElectionId(election.id);
                          setSearchParams({ election: String(election.id) });
                          txRunner.reset();
                        }}
                        className={`rounded-lg border px-4 py-2.5 text-left text-xs transition-colors ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 text-blue-950 dark:bg-[#101C36] dark:text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          #{election.id}
                        </span>{" "}
                        <span className="font-semibold">{election.title}</span>
                        {app && app.status !== CandidateApplicationStatus.None && (
                          <span className="ml-2 text-blue-600 dark:text-blue-400">
                            ·{" "}
                            {app.status === CandidateApplicationStatus.Pending
                              ? "Pending"
                              : app.status === CandidateApplicationStatus.Approved
                              ? "Approved"
                              : "Rejected"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedElection && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none">
                  <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80">
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        Election #{selectedElection.id} · Voting Window:{" "}
                        {formatTimestamp(selectedElection.startTime)} →{" "}
                        {formatTimestamp(selectedElection.endTime)}
                      </p>
                      <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-100">
                        {selectedElection.title}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {selectedElection.description}
                      </p>
                    </div>
                    {existingAppForSelected && (
                      <CandidateApplicationStatusText
                        status={existingAppForSelected.status}
                      />
                    )}
                  </div>

                  {existingAppForSelected?.status ===
                    CandidateApplicationStatus.Pending && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-200">
                      <p className="font-semibold">
                        Your candidate application is awaiting administrator review.
                      </p>
                      <p className="mt-1">
                        Submitted ballot name:{" "}
                        <strong>{existingAppForSelected.name}</strong> —{" "}
                        {existingAppForSelected.description}
                      </p>
                      <p className="mt-1">
                        Only admin-approved candidates enter the official Voting Booth ballot.
                      </p>
                    </div>
                  )}

                  {existingAppForSelected?.status ===
                    CandidateApplicationStatus.Approved && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-emerald-200">
                      <div className="flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          Your application was approved. You are listed as an official candidate for this election.
                        </span>
                      </div>
                      <p className="mt-1">
                        You remain eligible to cast one vote as an approved student once the voting window opens.
                      </p>
                    </div>
                  )}

                  {existingAppForSelected?.status ===
                    CandidateApplicationStatus.Rejected && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-200">
                      Your previous candidate application for this election was rejected. You may submit an updated application below before the election starts.
                    </div>
                  )}

                  {canApplyForSelected && (
                    <form
                      onSubmit={(e) => void handleSubmit(e)}
                      className="space-y-5"
                    >
                      <div className="space-y-4">
                        <div>
                          <label
                            htmlFor="candidate-name"
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            Ballot Display Name
                          </label>
                          <input
                            id="candidate-name"
                            type="text"
                            value={candidateName}
                            onChange={(e) => setCandidateName(e.target.value)}
                            placeholder="e.g. Nadia Benali"
                            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="candidate-manifesto"
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            Platform Summary & Goals
                          </label>
                          <textarea
                            id="candidate-manifesto"
                            rows={3}
                            value={manifesto}
                            onChange={(e) => setManifesto(e.target.value)}
                            placeholder="Summarize your platform, priorities, and commitments for voters..."
                            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060A15] dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:bg-[#060A15]"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-400">
                        <div className="flex items-start gap-2.5">
                          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                          <p>
                            <strong>Public Candidacy Record:</strong> Your candidate name, platform summary, and wallet address are stored on-chain in{" "}
                            <code className="font-mono text-slate-800 dark:text-slate-300">
                              Voting.sol
                            </code>{" "}
                            for review by the election administrator.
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
                            ? "Submitting Application..."
                            : existingAppForSelected?.status ===
                              CandidateApplicationStatus.Rejected
                            ? "Resubmit Candidate Application"
                            : "Submit Candidate Application"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Wallet's Submitted Candidate Applications Across All Elections */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              My Candidate Applications ({allWalletApplications.length})
            </h2>

            {allWalletApplications.length === 0 ? (
              <EmptyState
                title="No candidate applications submitted yet"
                description="When you apply to run in an upcoming election, its review status will appear here."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {allWalletApplications.map((app) => {
                  const election = data.elections.find(
                    (e) => e.id === app.electionId
                  );
                  return (
                    <div
                      key={`${app.electionId}-${app.applicant}`}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 dark:border-slate-800/80 dark:bg-[#0B1120] dark:shadow-none"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          Election #{app.electionId}
                        </span>
                        <CandidateApplicationStatusText status={app.status} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                          {election ? election.title : `Election #${app.electionId}`}
                        </p>
                        <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                          Ballot Name: {app.name}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {app.description}
                        </p>
                      </div>
                      <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[11px] text-slate-500 dark:border-slate-800/70">
                        <span className="font-mono tabular-nums">
                          Updated {formatTimestamp(app.updatedAt)}
                        </span>
                        <Link
                          to={`/elections/${app.electionId}`}
                          className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          View Election
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
