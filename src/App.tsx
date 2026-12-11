import { useEffect, useRef } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { BlockchainProvider } from "./context/BlockchainContext";
import { useVoteChainData } from "./hooks/useVoteChainData";
import { AppShell } from "./components/layout/AppShell";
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
  const data = useVoteChainData();
  const location = useLocation();
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathRef.current !== location.pathname && location.pathname === "/") {
      data.reload();
    }
    prevPathRef.current = location.pathname;
  }, [location.pathname, data.reload]);

  return (
    <AppShell isAdmin={data.isAdmin} userRole={data.userRole}>
      <Routes>
        <Route path="/" element={<OverviewPage data={data} />} />
        <Route path="/elections" element={<ElectionsPage data={data} />} />
        <Route
          path="/elections/:id"
          element={<ElectionDetailPage data={data} />}
        />
        <Route path="/vote" element={<VotingBoothPage data={data} />} />
        <Route path="/results" element={<ResultsPage data={data} />} />
        <Route path="/register" element={<RegistrationPage data={data} />} />
        <Route
          path="/apply"
          element={<CandidateApplicationPage data={data} />}
        />
        <Route path="/admin" element={<AdminPage data={data} />} />
        <Route path="/activity" element={<ActivityPage data={data} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BlockchainProvider>
          <BrowserRouter>
            <VoteChainRoutes />
          </BrowserRouter>
        </BlockchainProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
