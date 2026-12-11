import { useCallback, useEffect, useState } from "react";
import { useBlockchain } from "../context/BlockchainContext";
import {
  fetchAllCandidateApplications,
  fetchAllElections,
  fetchVotingEvents,
  fetchWalletCandidateApplications,
  fetchWalletVoteMap,
} from "../services/voting";
import {
  fetchAllStudents,
  fetchRegistryEvents,
  fetchRegistryOverview,
} from "../services/registry";
import {
  RegistrationStatus,
  type CandidateApplicationRecord,
  type ElectionRecord,
  type OnChainActivityItem,
  type StudentRecord,
  type UserRole,
} from "../types/votechain";
import { parseBlockchainError } from "../utils/format";

export interface VoteChainOverviewState {
  loading: boolean;
  error: string | null;
  registryAdmin: string | null;
  votingAdmin: string | null;
  isAdmin: boolean;
  userRole: UserRole;
  approvedCount: number;
  applicantCount: number;
  currentStudent: StudentRecord | null;
  isCurrentRegistered: boolean;
  elections: ElectionRecord[];
  walletVotes: Record<number, { hasVoted: boolean; candidateId: number }>;
  walletCandidateApps: Record<number, CandidateApplicationRecord>;
  reload: () => void;
}

export function useVoteChainData(): VoteChainOverviewState {
  const {
    isConfigured,
    connectionStatus,
    deploymentError,
    readProvider,
    walletAddress,
    refreshCounter,
  } = useBlockchain();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registryAdmin, setRegistryAdmin] = useState<string | null>(null);
  const [votingAdmin, setVotingAdmin] = useState<string | null>(null);
  const [approvedCount, setApprovedCount] = useState(0);
  const [applicantCount, setApplicantCount] = useState(0);
  const [currentStudent, setCurrentStudent] = useState<StudentRecord | null>(
    null
  );
  const [isCurrentRegistered, setIsCurrentRegistered] = useState(false);
  const [elections, setElections] = useState<ElectionRecord[]>([]);
  const [walletVotes, setWalletVotes] = useState<
    Record<number, { hasVoted: boolean; candidateId: number }>
  >({});
  const [walletCandidateApps, setWalletCandidateApps] = useState<
    Record<number, CandidateApplicationRecord>
  >({});
  const [localTick, setLocalTick] = useState(0);

  const reload = useCallback(() => {
    setLocalTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const clearData = (nextError: string | null) => {
      setLoading(false);
      setError(nextError);
      setElections([]);
      setCurrentStudent(null);
      setIsCurrentRegistered(false);
      setWalletVotes({});
      setWalletCandidateApps({});
      setRegistryAdmin(null);
      setVotingAdmin(null);
      setApprovedCount(0);
      setApplicantCount(0);
    };

    const load = async () => {
      if (!isConfigured || !readProvider) {
        clearData(null);
        return;
      }

      if (
        connectionStatus === "offline" ||
        connectionStatus === "invalid_setup"
      ) {
        clearData(deploymentError);
        return;
      }

      // Wait for BlockchainContext startup deployment verification before querying contracts
      if (connectionStatus === "connecting") {
        setLoading(true);
        return;
      }

      setLoading(true);
      setError(null);
      setCurrentStudent(null);
      setIsCurrentRegistered(false);
      setWalletVotes({});
      setWalletCandidateApps({});

      try {
        const [regOverview, votingData] = await Promise.all([
          fetchRegistryOverview(readProvider, walletAddress, {
            skipVerification: true,
          }),
          fetchAllElections(readProvider, { skipVerification: true }),
        ]);

        const electionIds = votingData.elections.map((e) => e.id);
        const [voteMapResult, candidateAppsResult] = await Promise.allSettled([
          walletAddress && electionIds.length > 0
            ? fetchWalletVoteMap(readProvider, electionIds, walletAddress)
            : Promise.resolve(
                {} as Record<number, { hasVoted: boolean; candidateId: number }>
              ),
          walletAddress && electionIds.length > 0
            ? fetchWalletCandidateApplications(
                readProvider,
                electionIds,
                walletAddress
              )
            : Promise.resolve({} as Record<number, CandidateApplicationRecord>),
        ]);

        if (cancelled) return;

        const voteMap =
          voteMapResult.status === "fulfilled" ? voteMapResult.value : {};
        const appsMap =
          candidateAppsResult.status === "fulfilled"
            ? candidateAppsResult.value
            : {};

        setRegistryAdmin(regOverview.admin);
        setVotingAdmin(votingData.admin);
        setApprovedCount(regOverview.approvedCount);
        setApplicantCount(regOverview.applicantCount);
        setCurrentStudent(regOverview.currentStudent);
        setIsCurrentRegistered(regOverview.isCurrentRegistered);
        setElections(votingData.elections);
        setWalletVotes(voteMap);
        setWalletCandidateApps(appsMap);
      } catch (err) {
        if (cancelled) return;
        clearData(parseBlockchainError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    isConfigured,
    connectionStatus,
    deploymentError,
    readProvider,
    walletAddress,
    refreshCounter,
    localTick,
  ]);

  const isAdmin = Boolean(
    walletAddress &&
      ((registryAdmin &&
        walletAddress.toLowerCase() === registryAdmin.toLowerCase()) ||
        (votingAdmin &&
          walletAddress.toLowerCase() === votingAdmin.toLowerCase()))
  );

  let userRole: UserRole = "Unregistered User";
  if (isAdmin) {
    userRole = "Administrator";
  } else if (walletAddress && currentStudent) {
    switch (currentStudent.status) {
      case RegistrationStatus.Approved:
        userRole = "Approved Student";
        break;
      case RegistrationStatus.Pending:
        userRole = "Pending Student";
        break;
      case RegistrationStatus.Rejected:
        userRole = "Rejected Student";
        break;
      case RegistrationStatus.Revoked:
        userRole = "Revoked Student";
        break;
      default:
        userRole = "Unregistered User";
    }
  }

  return {
    loading,
    error,
    registryAdmin,
    votingAdmin,
    isAdmin,
    userRole,
    approvedCount,
    applicantCount,
    currentStudent,
    isCurrentRegistered,
    elections,
    walletVotes,
    walletCandidateApps,
    reload,
  };
}

export function useAdminRoster(enabled: boolean) {
  const { isConfigured, connectionStatus, readProvider, refreshCounter } =
    useBlockchain();
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (
        !enabled ||
        !isConfigured ||
        !readProvider ||
        connectionStatus === "offline" ||
        connectionStatus === "invalid_setup" ||
        connectionStatus === "connecting"
      ) {
        setStudents([]);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const list = await fetchAllStudents(readProvider, {
          skipVerification: true,
        });
        if (!cancelled) setStudents(list);
      } catch (err) {
        if (!cancelled) setError(parseBlockchainError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled, isConfigured, connectionStatus, readProvider, refreshCounter]);

  return { students, loading, error };
}

export function useAdminCandidateApplications(
  enabled: boolean,
  electionIds: number[]
) {
  const { isConfigured, connectionStatus, readProvider, refreshCounter } =
    useBlockchain();
  const [applications, setApplications] = useState<CandidateApplicationRecord[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const electionKey = electionIds.join(",");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (
        !enabled ||
        !isConfigured ||
        !readProvider ||
        connectionStatus === "offline" ||
        connectionStatus === "invalid_setup" ||
        connectionStatus === "connecting" ||
        electionIds.length === 0
      ) {
        setApplications([]);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const list = await fetchAllCandidateApplications(
          readProvider,
          electionIds
        );
        if (!cancelled) setApplications(list);
      } catch (err) {
        if (!cancelled) setError(parseBlockchainError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    enabled,
    isConfigured,
    connectionStatus,
    readProvider,
    refreshCounter,
    electionKey,
  ]);

  return { applications, loading, error };
}

export function useAdminAuditEvents(enabled: boolean) {
  const { isConfigured, connectionStatus, readProvider, refreshCounter } =
    useBlockchain();
  const [events, setEvents] = useState<OnChainActivityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (
        !enabled ||
        !isConfigured ||
        !readProvider ||
        connectionStatus === "offline" ||
        connectionStatus === "invalid_setup" ||
        connectionStatus === "connecting"
      ) {
        setEvents([]);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const [regEvents, voteEvents] = await Promise.all([
          fetchRegistryEvents(readProvider, null, { skipVerification: true }),
          fetchVotingEvents(readProvider, {
            voterFilter: null,
            applicantFilter: null,
            includeAdminEvents: true,
            skipVerification: true,
          }),
        ]);
        if (cancelled) return;
        const merged = [...regEvents, ...voteEvents].sort(
          (a, b) => b.blockNumber - a.blockNumber || b.timestamp - a.timestamp
        );
        setEvents(merged);
      } catch (err) {
        if (!cancelled) setError(parseBlockchainError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled, isConfigured, connectionStatus, readProvider, refreshCounter]);

  return { events, loading, error };
}
