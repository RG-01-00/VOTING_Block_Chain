import { useCallback, useEffect, useRef, useState } from "react";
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
import { ToastProvider } from "./context/ToastContext";
import { BlockchainProvider, useBlockchain } from "./context/BlockchainContext";
import { useVoteChainData } from "./hooks/useVoteChainData";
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

function VoteChainRoutes() {
  const { walletAddress } = useBlockchain();
  const data = useVoteChainData();
  const location = useLocation();
  const navigate = useNavigate();
  const prevPathRef = useRef(location.pathname);
  const prevWalletRef = useRef<string | null>(walletAddress);

  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStudentId, setGuideStudentId] = useState<string | null>(null);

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

  const identityLabel = data.resolveIdentity(walletAddress);

  return (
    <AppShell
      isAdmin={data.isAdmin}
      userRole={data.userRole}
      identityLabel={identityLabel}
      onOpenGuide={() => {
        setGuideStudentId(data.currentStudent?.studentId || null);
        setGuideOpen(true);
      }}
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
        <ToastProvider>
          <BlockchainProvider>
            <BrowserRouter>
              <VoteChainRoutes />
            </BrowserRouter>
          </BlockchainProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
