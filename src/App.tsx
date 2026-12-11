import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "./context/ThemeContext";
import { I18nProvider } from "./context/I18nContext";
import { ToastProvider } from "./context/ToastContext";
import { BlockchainProvider, useBlockchain } from "./context/BlockchainContext";
import { UserAccountProvider, useUserAccount } from "./context/UserAccountContext";
import {
  useAdminCandidateApplications,
  useAdminRoster,
  useVoteChainData,
} from "./hooks/useVoteChainData";
import { fetchRegistryEvents } from "./services/registry";
import { fetchVotingEvents } from "./services/voting";
import {
  CandidateApplicationStatus,
  type CandidateApplicationRecord,
  type OnChainActivityItem,
} from "./types/votechain";
import { AppShell } from "./components/layout/AppShell";
import { OnboardingGuideModal } from "./components/common/OnboardingGuideModal";
import { OverviewPage } from "./pages/OverviewPage";
import { ElectionsPage } from "./pages/ElectionsPage";
import { ElectionDetailPage } from "./pages/ElectionDetailPage";
import { VotingBoothPage } from "./pages/VotingBoothPage";
import { ResultsPage } from "./pages/ResultsPage";
import { RegistrationPage } from "./pages/RegistrationPage";
import { CandidateApplicationPage } from "./pages/CandidateApplicationPage";
import { AdminPage } from "./pages/AdminPage";
import { ActivityPage } from "./pages/ActivityPage";
import { ProfilePage } from "./pages/ProfilePage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ElectionCalendarPage } from "./pages/ElectionCalendarPage";
import { SettingsPage } from "./pages/SettingsPage";
import { HelpCenterPage } from "./pages/HelpCenterPage";

function VoteChainRoutes() {
  const {
    walletAddress,
    readProvider,
    isConfigured,
    connectionStatus,
    refreshCounter,
  } = useBlockchain();
  const data = useVoteChainData();
  const { updateNotificationSourceData } = useUserAccount();
  const location = useLocation();
  const navigate = useNavigate();
  const prevPathRef = useRef(location.pathname);
  const prevWalletRef = useRef<string | null>(walletAddress);

  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStudentId, setGuideStudentId] = useState<string | null>(null);
  const [walletRegEvents, setWalletRegEvents] = useState<OnChainActivityItem[]>(
    []
  );
  const [walletVoteEvents, setWalletVoteEvents] = useState<
    OnChainActivityItem[]
  >([]);

  const electionIds = useMemo(
    () => data.elections.map((e) => e.id),
    [data.elections]
  );
  const adminRoster = useAdminRoster(data.isAdmin);
  const adminApps = useAdminCandidateApplications(data.isAdmin, electionIds);

  useEffect(() => {
    if (prevPathRef.current !== location.pathname && location.pathname === "/") {
      data.reload();
    }
    prevPathRef.current = location.pathname;
  }, [location.pathname, data.reload]);

  // Redirect to homepage automatically when switching between MetaMask accounts
  useEffect(() => {
    const prev = prevWalletRef.current;
    if (
      prev &&
      walletAddress &&
      prev.toLowerCase() !== walletAddress.toLowerCase() &&
      location.pathname !== "/"
    ) {
      navigate("/", { replace: true });
    }
    prevWalletRef.current = walletAddress;
  }, [walletAddress, location.pathname, navigate]);

  const directoryKey = Object.keys(data.studentIdByWallet).length;

  // Fetch wallet-scoped on-chain events cleanly for notification alerts
  useEffect(() => {
    let cancelled = false;
    const loadEvents = async () => {
      if (
        !isConfigured ||
        !readProvider ||
        !walletAddress ||
        connectionStatus === "offline" ||
        connectionStatus === "invalid_setup" ||
        connectionStatus === "connecting"
      ) {
        setWalletRegEvents([]);
        setWalletVoteEvents([]);
        return;
      }
      try {
        const [reg, vote] = await Promise.all([
          fetchRegistryEvents(readProvider, walletAddress, {
            skipVerification: true,
            studentIdByWallet: data.studentIdByWallet,
          }),
          fetchVotingEvents(readProvider, {
            voterFilter: walletAddress,
            applicantFilter: walletAddress,
            includeAdminEvents: false,
            skipVerification: true,
            studentIdByWallet: data.studentIdByWallet,
            adminAddresses: [data.registryAdmin, data.votingAdmin],
          }),
        ]);
        if (!cancelled) {
          setWalletRegEvents(reg);
          setWalletVoteEvents(vote);
        }
      } catch {
        if (!cancelled) {
          setWalletRegEvents([]);
          setWalletVoteEvents([]);
        }
      }
    };
    void loadEvents();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isConfigured,
    readProvider,
    walletAddress,
    connectionStatus,
    refreshCounter,
    directoryKey,
  ]);

  const pendingAppsByElection = useMemo(() => {
    const map: Record<number, CandidateApplicationRecord[]> = {};
    for (const app of adminApps.applications) {
      if (app.status !== CandidateApplicationStatus.Pending) continue;
      if (!map[app.electionId]) map[app.electionId] = [];
      map[app.electionId].push(app);
    }
    return map;
  }, [adminApps.applications]);

  useEffect(() => {
    updateNotificationSourceData({
      elections: data.elections,
      currentStudent: data.currentStudent,
      isAdmin: data.isAdmin,
      students: adminRoster.students,
      walletCandidateApps: data.walletCandidateApps,
      pendingApplicationsByElection: pendingAppsByElection,
      registryEvents: walletRegEvents,
      votingEvents: walletVoteEvents,
    });
  }, [
    updateNotificationSourceData,
    data.elections,
    data.currentStudent,
    data.isAdmin,
    adminRoster.students,
    data.walletCandidateApps,
    pendingAppsByElection,
    walletRegEvents,
    walletVoteEvents,
  ]);

  const handleRegistrationCompleted = useCallback(
    (submittedStudentId: string) => {
      if (!walletAddress) return;
      const storageKey = `votechain.guideSeen.${walletAddress.toLowerCase()}`;
      try {
        if (!window.localStorage.getItem(storageKey)) {
          window.localStorage.setItem(storageKey, "1");
          setGuideStudentId(submittedStudentId);
          setGuideOpen(true);
        }
      } catch {
        setGuideStudentId(submittedStudentId);
        setGuideOpen(true);
      }
    },
    [walletAddress]
  );

  const openGuideModal = useCallback(() => {
    setGuideStudentId(data.currentStudent?.studentId || null);
    setGuideOpen(true);
  }, [data.currentStudent?.studentId]);

  const identityLabel = data.resolveIdentity(walletAddress);
  const displayName = data.isAdmin
    ? "Administrator"
    : data.currentStudent?.name || null;

  return (
    <AppShell
      isAdmin={data.isAdmin}
      userRole={data.userRole}
      identityLabel={identityLabel}
      displayName={displayName}
      elections={data.elections}
      onOpenGuide={openGuideModal}
    >
      <Routes>
        <Route path="/" element={<OverviewPage data={data} />} />
        <Route path="/elections" element={<ElectionsPage data={data} />} />
        <Route
          path="/elections/:id"
          element={<ElectionDetailPage data={data} />}
        />
        <Route path="/vote" element={<VotingBoothPage data={data} />} />
        <Route path="/results" element={<ResultsPage data={data} />} />
        <Route
          path="/register"
          element={
            <RegistrationPage
              data={data}
              onRegistrationCompleted={handleRegistrationCompleted}
            />
          }
        />
        <Route
          path="/apply"
          element={<CandidateApplicationPage data={data} />}
        />
        <Route path="/admin" element={<AdminPage data={data} />} />
        <Route path="/activity" element={<ActivityPage data={data} />} />
        <Route path="/profile" element={<ProfilePage data={data} />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route
          path="/calendar"
          element={<ElectionCalendarPage data={data} />}
        />
        <Route
          path="/settings"
          element={<SettingsPage onOpenGuide={openGuideModal} />}
        />
        <Route
          path="/help"
          element={<HelpCenterPage onOpenGuide={openGuideModal} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <OnboardingGuideModal
        isOpen={guideOpen}
        studentId={guideStudentId}
        onClose={() => setGuideOpen(false)}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <I18nProvider>
          <ToastProvider>
            <BlockchainProvider>
              <UserAccountProvider>
                <BrowserRouter>
                  <VoteChainRoutes />
                </BrowserRouter>
              </UserAccountProvider>
            </BlockchainProvider>
          </ToastProvider>
        </I18nProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
