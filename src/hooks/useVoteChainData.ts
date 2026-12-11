import { useCallback, useEffect, useState } from "react";
import { useBlockchain } from "../context/BlockchainContext";
import {
  fetchAllElections,
  fetchVotingEvents,
  fetchWalletVoteMap,
} from "../services/voting";
import {
  fetchAllStudents,
  fetchRegistryEvents,
  fetchRegistryOverview,
} from "../services/registry";
import type {
  ElectionRecord,
  OnChainActivityItem,
  StudentRecord,
} from "../types/votechain";
import { parseBlockchainError } from "../utils/format";

export interface VoteChainOverviewState {
  loading: boolean;
  error: string | null;
  registryAdmin: string | null;
  votingAdmin: string | null;
  isAdmin: boolean;
  approvedCount: number;
  applicantCount: number;
  currentStudent: StudentRecord | null;
  isCurrentRegistered: boolean;
  elections: ElectionRecord[];
  walletVotes: Record<number, { hasVoted: boolean; candidateId: number }>;
  recentEvents: OnChainActivityItem[];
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
  const [recentEvents, setRecentEvents] = useState<OnChainActivityItem[]>([]);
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
      setRecentEvents([]);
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

      try {
        // Core contract reads run first; event log errors must not wipe out live election data.
        const [regOverview, votingData] = await Promise.all([
          fetchRegistryOverview(readProvider, walletAddress, {
            skipVerification: true,
          }),
          fetchAllElections(readProvider, { skipVerification: true }),
        ]);

        const [voteMapResult, regEventsResult, voteEventsResult] =
          await Promise.allSettled([
            walletAddress && votingData.elections.length > 0
              ? fetchWalletVoteMap(
                  readProvider,
                  votingData.elections.map((e) => e.id),
                  walletAddress
                )
              : Promise.resolve(
                  {} as Record<
                    number,
                    { hasVoted: boolean; candidateId: number }
                  >
                ),
            fetchRegistryEvents(readProvider, undefined, {
              skipVerification: true,
            }),
            fetchVotingEvents(readProvider, {
              includeAdminEvents: true,
              skipVerification: true,
            }),
          ]);

        if (cancelled) return;

        const voteMap =
          voteMapResult.status === "fulfilled" ? voteMapResult.value : {};
        const regEvents =
          regEventsResult.status === "fulfilled" ? regEventsResult.value : [];
        const voteEvents =
          voteEventsResult.status === "fulfilled"
            ? voteEventsResult.value
            : [];

        const mergedEvents = [...regEvents, ...voteEvents].sort(
          (a, b) => b.blockNumber - a.blockNumber || b.timestamp - a.timestamp
        );

        setRegistryAdmin(regOverview.admin);
        setVotingAdmin(votingData.admin);
        setApprovedCount(regOverview.approvedCount);
        setApplicantCount(regOverview.applicantCount);
        setCurrentStudent(regOverview.currentStudent);
        setIsCurrentRegistered(regOverview.isCurrentRegistered);
        setElections(votingData.elections);
        setWalletVotes(voteMap);
        setRecentEvents(mergedEvents);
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

  return {
    loading,
    error,
    registryAdmin,
    votingAdmin,
    isAdmin,
    approvedCount,
    applicantCount,
    currentStudent,
    isCurrentRegistered,
    elections,
    walletVotes,
    recentEvents,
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
