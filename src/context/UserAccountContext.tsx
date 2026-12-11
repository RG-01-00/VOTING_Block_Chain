import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  CandidateApplicationStatus,
  EffectiveElectionState,
  RegistrationStatus,
  type AppNotificationItem,
  type AvatarMode,
  type AvatarPresetId,
  type CandidateApplicationRecord,
  type ElectionRecord,
  type LanguageCode,
  type NotificationCategory,
  type NotificationPreferences,
  type OnChainActivityItem,
  type SessionTxEvent,
  type StudentRecord,
  type UserProfileRecord,
  type UserSettingsRecord,
} from "../types/votechain";
import { useBlockchain } from "./BlockchainContext";
import { useI18n } from "./I18nContext";
import { useToast } from "./ToastContext";
import {
  authenticateUserSession,
  fetchPublicUserProfile,
  removeUserAvatar,
  updateUserNotificationState,
  updateUserProfile,
  updateUserSettings,
  uploadUserAvatar,
} from "../services/userAccount";

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  registration: true,
  candidate: true,
  election: true,
  deadline: true,
  transaction: true,
  system: true,
};

function makeDefaultProfile(wallet = ""): UserProfileRecord {
  return {
    wallet,
    avatarMode: "initials",
    avatarPreset: "cobalt",
    hasUploadedAvatar: false,
    avatarUpdatedAt: null,
    displayBio: "",
    academicUnit: "",
    createdAt: 0,
    updatedAt: 0,
  };
}

function makeDefaultSettings(language: LanguageCode): UserSettingsRecord {
  return {
    language,
    notifications: { ...DEFAULT_NOTIFICATION_PREFS },
    onboardingCompleted: false,
  };
}

export interface BlockchainNotificationInput {
  elections: ElectionRecord[];
  currentStudent: StudentRecord | null;
  isAdmin: boolean;
  students: StudentRecord[];
  walletCandidateApps: Record<number, CandidateApplicationRecord>;
  pendingApplicationsByElection: Record<number, CandidateApplicationRecord[]>;
  registryEvents: OnChainActivityItem[];
  votingEvents: OnChainActivityItem[];
}

interface UserAccountContextValue {
  profile: UserProfileRecord;
  settings: UserSettingsRecord;
  hasActiveSession: boolean;
  isLoadingProfile: boolean;
  isSigningIn: boolean;
  isSavingProfile: boolean;
  notifications: AppNotificationItem[];
  unreadCount: number;
  sessionTxEvents: SessionTxEvent[];
  authenticateSession: () => Promise<boolean>;
  saveProfile: (updates: {
    avatarMode?: AvatarMode;
    avatarPreset?: AvatarPresetId;
    displayBio?: string;
    academicUnit?: string;
  }) => Promise<boolean>;
  uploadAvatar: (file: File) => Promise<boolean>;
  deleteAvatar: () => Promise<boolean>;
  changeLanguage: (lang: LanguageCode) => Promise<void>;
  saveNotificationPrefs: (prefs: NotificationPreferences) => Promise<boolean>;
  markOnboardingCompleted: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  dismissNotification: (id: string) => Promise<void>;
  recordTxEvent: (event: Omit<SessionTxEvent, "id" | "timestamp">) => void;
  updateNotificationSourceData: (input: BlockchainNotificationInput) => void;
}

const UserAccountContext = createContext<UserAccountContextValue | null>(null);

export function UserAccountProvider({ children }: { children: ReactNode }) {
  const { walletAddress, signer, isWrongNetwork, config, expectedNetworkLabel } =
    useBlockchain();
  const expectedChainId = config.expectedChainId;
  const networkName = config.networkName || expectedNetworkLabel;
  const { language, setLanguage } = useI18n();
  const { pushToast } = useToast();

  // In-memory only Bearer session token (never stored in localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number>(0);

  const [profile, setProfile] = useState<UserProfileRecord>(() => makeDefaultProfile());
  const [settings, setSettings] = useState<UserSettingsRecord>(() =>
    makeDefaultSettings(language)
  );
  const [readIds, setReadIds] = useState<string[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [sessionTxEvents, setSessionTxEvents] = useState<SessionTxEvent[]>([]);
  const [chainData, setChainData] = useState<BlockchainNotificationInput | null>(
    null
  );

  const hasActiveSession = Boolean(
    sessionToken && walletAddress && sessionExpiresAt > Date.now() + 5_000
  );

  // Reset in-memory token and load public profile whenever wallet changes
  useEffect(() => {
    setSessionToken(null);
    setSessionExpiresAt(0);
    setReadIds([]);
    setDismissedIds([]);
    setSettings((prev) => ({ ...makeDefaultSettings(language), language: prev.language }));

    if (!walletAddress) {
      setProfile(makeDefaultProfile());
      return;
    }

    let cancelled = false;
    setIsLoadingProfile(true);
    void fetchPublicUserProfile(walletAddress)
      .then((pubProfile) => {
        if (cancelled) return;
        setProfile(pubProfile ?? makeDefaultProfile(walletAddress));
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProfile(false);
      });

    return () => {
      cancelled = true;
    };
  }, [walletAddress]);

  // Keep local settings language synchronized with active UI language
  useEffect(() => {
    setSettings((prev) =>
      prev.language === language ? prev : { ...prev, language }
    );
  }, [language]);

  const authenticateSessionInternal = useCallback(async (): Promise<string | null> => {
    if (!walletAddress || !signer) {
      pushToast({
        variant: "warning",
        title: "Wallet connection required",
        description: "Connect MetaMask before signing your account session.",
      });
      return null;
    }

    if (sessionToken && sessionExpiresAt > Date.now() + 15_000) {
      return sessionToken;
    }

    setIsSigningIn(true);
    try {
      const auth = await authenticateUserSession(signer, walletAddress);
      setSessionToken(auth.token);
      setSessionExpiresAt(auth.expiresAt);
      setProfile(auth.state.profile);
      setSettings(auth.state.settings);
      setReadIds(auth.state.notifications.readIds);
      setDismissedIds(auth.state.notifications.dismissedIds);
      if (auth.state.settings.language !== language) {
        setLanguage(auth.state.settings.language);
      }
      return auth.token;
    } catch (err) {
      pushToast({
        variant: "error",
        title: "Wallet sign-in cancelled or failed",
        description: err instanceof Error ? err.message : "Unable to verify session.",
      });
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, [walletAddress, signer, sessionToken, sessionExpiresAt, language, setLanguage, pushToast]);

  const authenticateSession = useCallback(async () => {
    const token = await authenticateSessionInternal();
    if (token) {
      pushToast({
        variant: "success",
        title: "Account session verified",
        description: "Profile customization and preference persistence unlocked.",
      });
      return true;
    }
    return false;
  }, [authenticateSessionInternal, pushToast]);

  const saveProfile = useCallback(
    async (updates: {
      avatarMode?: AvatarMode;
      avatarPreset?: AvatarPresetId;
      displayBio?: string;
      academicUnit?: string;
    }) => {
      const token = await authenticateSessionInternal();
      if (!token) return false;
      setIsSavingProfile(true);
      try {
        const nextProfile = await updateUserProfile(token, updates);
        setProfile(nextProfile);
        pushToast({
          variant: "success",
          title: "Profile updated",
          description: "Your display preferences have been saved.",
        });
        return true;
      } catch (err) {
        pushToast({
          variant: "error",
          title: "Profile update failed",
          description: err instanceof Error ? err.message : "Unable to save profile.",
        });
        return false;
      } finally {
        setIsSavingProfile(false);
      }
    },
    [authenticateSessionInternal, pushToast]
  );

  const uploadAvatar = useCallback(
    async (file: File) => {
      const token = await authenticateSessionInternal();
      if (!token) return false;
      setIsSavingProfile(true);
      try {
        const nextProfile = await uploadUserAvatar(token, file);
        setProfile(nextProfile);
        pushToast({
          variant: "success",
          title: "Profile picture uploaded",
          description: "Your custom avatar image is now active.",
        });
        return true;
      } catch (err) {
        pushToast({
          variant: "error",
          title: "Avatar upload failed",
          description: err instanceof Error ? err.message : "Unable to upload image.",
        });
        return false;
      } finally {
        setIsSavingProfile(false);
      }
    },
    [authenticateSessionInternal, pushToast]
  );

  const deleteAvatar = useCallback(async () => {
    const token = await authenticateSessionInternal();
    if (!token) return false;
    setIsSavingProfile(true);
    try {
      const nextProfile = await removeUserAvatar(token);
      setProfile(nextProfile);
      pushToast({
        variant: "info",
        title: "Uploaded photo removed",
      });
      return true;
    } catch (err) {
      pushToast({
        variant: "error",
        title: "Failed to remove photo",
        description: err instanceof Error ? err.message : "Unable to remove avatar.",
      });
      return false;
    } finally {
      setIsSavingProfile(false);
    }
  }, [authenticateSessionInternal, pushToast]);

  const changeLanguage = useCallback(
    async (nextLang: LanguageCode) => {
      setLanguage(nextLang);
      setSettings((prev) => ({ ...prev, language: nextLang }));
      if (sessionToken && sessionExpiresAt > Date.now() + 5_000) {
        try {
          const saved = await updateUserSettings(sessionToken, { language: nextLang });
          setSettings(saved);
        } catch {
          // Local language still applies cleanly
        }
      }
    },
    [setLanguage, sessionToken, sessionExpiresAt]
  );

  const saveNotificationPrefs = useCallback(
    async (prefs: NotificationPreferences) => {
      const token = await authenticateSessionInternal();
      if (!token) return false;
      try {
        const saved = await updateUserSettings(token, { notifications: prefs });
        setSettings(saved);
        pushToast({
          variant: "success",
          title: "Notification preferences saved",
        });
        return true;
      } catch (err) {
        pushToast({
          variant: "error",
          title: "Could not save notification preferences",
          description: err instanceof Error ? err.message : "Request failed.",
        });
        return false;
      }
    },
    [authenticateSessionInternal, pushToast]
  );

  const markOnboardingCompleted = useCallback(async () => {
    setSettings((prev) => ({ ...prev, onboardingCompleted: true }));
    if (sessionToken && sessionExpiresAt > Date.now() + 5_000) {
      try {
        const saved = await updateUserSettings(sessionToken, {
          onboardingCompleted: true,
        });
        setSettings(saved);
      } catch {
        // Ignore silent background sync error
      }
    }
  }, [sessionToken, sessionExpiresAt]);

  const persistNotificationArrays = useCallback(
    async (nextRead: string[], nextDismissed: string[]) => {
      if (sessionToken && sessionExpiresAt > Date.now() + 5_000) {
        try {
          const updated = await updateUserNotificationState(sessionToken, {
            readIds: nextRead.slice(-500),
            dismissedIds: nextDismissed.slice(-500),
          });
          setReadIds(updated.readIds);
          setDismissedIds(updated.dismissedIds);
        } catch {
          // Retain optimistic state for active session
        }
      }
    },
    [sessionToken, sessionExpiresAt]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      const nextRead = readIds.includes(id) ? readIds : [...readIds, id];
      setReadIds(nextRead);
      await persistNotificationArrays(nextRead, dismissedIds);
    },
    [readIds, dismissedIds, persistNotificationArrays]
  );

  const dismissNotification = useCallback(
    async (id: string) => {
      const nextDismissed = dismissedIds.includes(id)
        ? dismissedIds
        : [...dismissedIds, id];
      setDismissedIds(nextDismissed);
      await persistNotificationArrays(readIds, nextDismissed);
    },
    [readIds, dismissedIds, persistNotificationArrays]
  );

  const recordTxEvent = useCallback(
    (event: Omit<SessionTxEvent, "id" | "timestamp">) => {
      const nowSec = Math.floor(Date.now() / 1000);
      const id = `tx:${event.status}:${event.txHash || `${nowSec}:${Math.random().toString(36).slice(2, 7)}`}`;
      setSessionTxEvents((prev) => [
        {
          ...event,
          id,
          timestamp: nowSec,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const updateNotificationSourceData = useCallback(
    (input: BlockchainNotificationInput) => {
      setChainData(input);
    },
    []
  );

  // Build real, deduplicated notifications from blockchain state, schedules, and session transactions
  const allNotifications = useMemo<AppNotificationItem[]>(() => {
    const list: AppNotificationItem[] = [];
    const seenIds = new Set<string>();
    const readSet = new Set(readIds);
    const dismissedSet = new Set(dismissedIds);
    const nowSec = Math.floor(Date.now() / 1000);
    const walletLower = walletAddress?.toLowerCase() ?? "";

    const pushItem = (
      item: Omit<AppNotificationItem, "read" | "dismissed">
    ) => {
      if (seenIds.has(item.id)) return;
      if (!settings.notifications[item.category as NotificationCategory]) return;
      seenIds.add(item.id);
      list.push({
        ...item,
        read: readSet.has(item.id),
        dismissed: dismissedSet.has(item.id),
      });
    };

    // 1. Network mismatch system alert
    if (walletAddress && isWrongNetwork) {
      pushItem({
        id: `system:wrong-network:${expectedChainId}`,
        category: "system",
        title: `Wrong network selected (Expected ${networkName})`,
        description: `Switch MetaMask to Chain ID ${expectedChainId} to interact with VoteChain contracts.`,
        timestamp: nowSec,
        targetRoute: "/settings",
        severity: "warning",
      });
    }

    // 2. Session transaction confirmations / failures
    for (const tx of sessionTxEvents) {
      pushItem({
        id: tx.id,
        category: "transaction",
        title:
          tx.status === "confirmed"
            ? `${tx.actionLabel} confirmed`
            : `${tx.actionLabel} failed`,
        description: tx.description,
        timestamp: tx.timestamp,
        targetRoute: "/activity",
        severity: tx.status === "confirmed" ? "success" : "error",
        txHash: tx.txHash,
      });
    }

    if (chainData) {
      // 3. Student Registration State & Wallet-Scoped Registry Events
      if (walletAddress && chainData.currentStudent) {
        const s = chainData.currentStudent;
        const ts = s.updatedAt || s.requestedAt || nowSec;
        if (s.status === RegistrationStatus.Pending) {
          pushItem({
            id: `reg:status:${walletLower}:pending:${ts}`,
            category: "registration",
            title: "Student registration pending approval",
            description: `Student ID ${s.studentId} is awaiting administrator review on-chain.`,
            timestamp: ts,
            targetRoute: "/register",
            severity: "info",
          });
        } else if (s.status === RegistrationStatus.Approved) {
          pushItem({
            id: `reg:status:${walletLower}:approved:${ts}`,
            category: "registration",
            title: "Student identity approved on-chain",
            description: `${s.name} (${s.studentId}) is verified to vote and apply as a candidate.`,
            timestamp: ts,
            targetRoute: "/profile",
            severity: "success",
          });
        } else if (s.status === RegistrationStatus.Rejected) {
          pushItem({
            id: `reg:status:${walletLower}:rejected:${ts}`,
            category: "registration",
            title: "Student registration rejected",
            description: `Your registration for Student ID ${s.studentId} was rejected on-chain.`,
            timestamp: ts,
            targetRoute: "/register",
            severity: "error",
          });
        } else if (s.status === RegistrationStatus.Revoked) {
          pushItem({
            id: `reg:status:${walletLower}:revoked:${ts}`,
            category: "registration",
            title: "Student verification revoked",
            description: `Administrator revoked voting authorization for ${s.studentId}.`,
            timestamp: ts,
            targetRoute: "/register",
            severity: "warning",
          });
        }
      }

      // Admin pending registration queue notification
      if (chainData.isAdmin) {
        const pendingCount = chainData.students.filter(
          (st) => st.status === RegistrationStatus.Pending
        ).length;
        if (pendingCount > 0) {
          pushItem({
            id: `admin:pending-students:${pendingCount}`,
            category: "registration",
            title: `${pendingCount} student registration(s) awaiting review`,
            description: "Open Admin Governance to approve or reject submitted Student IDs.",
            timestamp: nowSec,
            targetRoute: "/admin",
            severity: "info",
          });
        }

        const pendingAppsCount = Object.values(
          chainData.pendingApplicationsByElection
        ).reduce((sum, arr) => sum + arr.length, 0);
        if (pendingAppsCount > 0) {
          pushItem({
            id: `admin:pending-apps:${pendingAppsCount}`,
            category: "candidate",
            title: `${pendingAppsCount} candidate application(s) pending`,
            description: "Review pending student candidate submissions in Admin Governance.",
            timestamp: nowSec,
            targetRoute: "/admin",
            severity: "info",
          });
        }
      }

      // 4. Candidate Application Notifications for connected wallet
      if (walletAddress) {
        for (const app of Object.values(chainData.walletCandidateApps)) {
          if (app.status === CandidateApplicationStatus.None) continue;
          const ts = app.updatedAt || app.appliedAt || nowSec;
          const electionTitle =
            chainData.elections.find((e) => e.id === app.electionId)?.title ||
            `Election #${app.electionId}`;
          if (app.status === CandidateApplicationStatus.Pending) {
            pushItem({
              id: `cand:${walletLower}:${app.electionId}:pending:${ts}`,
              category: "candidate",
              title: `Candidate application pending — ${electionTitle}`,
              description: `Your application as "${app.name}" is awaiting administrator approval.`,
              timestamp: ts,
              targetRoute: `/elections/${app.electionId}`,
              severity: "info",
              electionId: app.electionId,
            });
          } else if (app.status === CandidateApplicationStatus.Approved) {
            pushItem({
              id: `cand:${walletLower}:${app.electionId}:approved:${ts}`,
              category: "candidate",
              title: `Candidacy approved — ${electionTitle}`,
              description: `You are listed on the official ballot for ${electionTitle}.`,
              timestamp: ts,
              targetRoute: `/elections/${app.electionId}`,
              severity: "success",
              electionId: app.electionId,
            });
          } else if (app.status === CandidateApplicationStatus.Rejected) {
            pushItem({
              id: `cand:${walletLower}:${app.electionId}:rejected:${ts}`,
              category: "candidate",
              title: `Candidacy rejected — ${electionTitle}`,
              description: `Your candidate submission for ${electionTitle} was not approved.`,
              timestamp: ts,
              targetRoute: `/elections/${app.electionId}`,
              severity: "warning",
              electionId: app.electionId,
            });
          }
        }
      }

      // 5. Election Lifecycle & Deadline Alerts derived strictly from on-chain elections
      for (const el of chainData.elections) {
        if (el.state.effectiveStatus === EffectiveElectionState.Open) {
          pushItem({
            id: `election:open:${el.id}:${el.startTime}`,
            category: "election",
            title: `Election Open for Voting — ${el.title}`,
            description: `Election #${el.id} is currently active (${el.totalVotes} vote(s) recorded).`,
            timestamp: el.startTime || nowSec,
            targetRoute: `/elections/${el.id}`,
            severity: "info",
            electionId: el.id,
          });

          const remainingSec = el.endTime - nowSec;
          if (remainingSec > 0 && remainingSec <= 24 * 3600) {
            const hrs = Math.max(1, Math.ceil(remainingSec / 3600));
            pushItem({
              id: `deadline:ending:${el.id}:${el.endTime}`,
              category: "deadline",
              title: `Voting closes soon — ${el.title}`,
              description: `Voting window closes in approximately ${hrs} hour(s).`,
              timestamp: nowSec,
              targetRoute: `/elections/${el.id}`,
              severity: "warning",
              electionId: el.id,
            });
          }
        } else if (
          el.state.effectiveStatus === EffectiveElectionState.Scheduled ||
          el.state.effectiveStatus === EffectiveElectionState.Created
        ) {
          const untilStart = el.startTime - nowSec;
          if (untilStart > 0 && untilStart <= 48 * 3600) {
            const hrs = Math.max(1, Math.ceil(untilStart / 3600));
            pushItem({
              id: `deadline:starting:${el.id}:${el.startTime}`,
              category: "deadline",
              title: `Voting starts soon — ${el.title}`,
              description: `Voting begins in approximately ${hrs} hour(s).`,
              timestamp: el.startTime,
              targetRoute: `/elections/${el.id}`,
              severity: "info",
              electionId: el.id,
            });
          }
        } else if (
          el.state.effectiveStatus === EffectiveElectionState.Ended ||
          el.state.effectiveStatus === EffectiveElectionState.Expired
        ) {
          pushItem({
            id: `election:ended:${el.id}:${el.endTime}`,
            category: "election",
            title: `Election Completed — ${el.title}`,
            description: `Results are finalized on-chain with ${el.totalVotes} total vote(s).`,
            timestamp: el.endTime || nowSec,
            targetRoute: `/elections/${el.id}`,
            severity: "success",
            electionId: el.id,
          });
        }
      }

      // 6. On-chain wallet-scoped transaction log alerts (e.g. VoteCast)
      if (walletAddress) {
        for (const ev of chainData.votingEvents) {
          if (ev.actor.toLowerCase() !== walletLower) continue;
          if (ev.eventName === "VoteCast") {
            pushItem({
              id: `chain:votecast:${ev.txHash}:${ev.electionId ?? 0}`,
              category: "transaction",
              title: `Vote recorded on-chain (Election #${ev.electionId ?? ""})`,
              description: ev.summary,
              timestamp: ev.timestamp || nowSec,
              targetRoute: ev.electionId ? `/elections/${ev.electionId}` : "/activity",
              severity: "success",
              txHash: ev.txHash,
              electionId: ev.electionId,
            });
          }
        }
      }
    }

    list.sort((a, b) => b.timestamp - a.timestamp);
    return list;
  }, [
    walletAddress,
    isWrongNetwork,
    expectedChainId,
    networkName,
    settings.notifications,
    sessionTxEvents,
    chainData,
    readIds,
    dismissedIds,
  ]);

  const notifications = useMemo(
    () => allNotifications.filter((n) => !n.dismissed),
    [allNotifications]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const allIds = Array.from(
      new Set([...readIds, ...notifications.map((n) => n.id)])
    );
    setReadIds(allIds);
    await persistNotificationArrays(allIds, dismissedIds);
  }, [readIds, notifications, dismissedIds, persistNotificationArrays]);

  const value = useMemo<UserAccountContextValue>(
    () => ({
      profile,
      settings,
      hasActiveSession,
      isLoadingProfile,
      isSigningIn,
      isSavingProfile,
      notifications,
      unreadCount,
      sessionTxEvents,
      authenticateSession,
      saveProfile,
      uploadAvatar,
      deleteAvatar,
      changeLanguage,
      saveNotificationPrefs,
      markOnboardingCompleted,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      recordTxEvent,
      updateNotificationSourceData,
    }),
    [
      profile,
      settings,
      hasActiveSession,
      isLoadingProfile,
      isSigningIn,
      isSavingProfile,
      notifications,
      unreadCount,
      sessionTxEvents,
      authenticateSession,
      saveProfile,
      uploadAvatar,
      deleteAvatar,
      changeLanguage,
      saveNotificationPrefs,
      markOnboardingCompleted,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      recordTxEvent,
      updateNotificationSourceData,
    ]
  );

  return (
    <UserAccountContext.Provider value={value}>
      {children}
    </UserAccountContext.Provider>
  );
}

export function useUserAccount(): UserAccountContextValue {
  const ctx = useContext(UserAccountContext);
  if (!ctx) {
    throw new Error("useUserAccount must be used inside UserAccountProvider");
  }
  return ctx;
}

export function useUserAccountOptional(): UserAccountContextValue | null {
  return useContext(UserAccountContext);
}
