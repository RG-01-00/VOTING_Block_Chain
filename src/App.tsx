import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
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
import { AdminPage } from "./pages/AdminPage";
import { ActivityPage } from "./pages/ActivityPage";

function VoteChainRoutes() {
  const data = useVoteChainData();

  return (
    <AppShell isAdmin={data.isAdmin}>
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
        <Route path="/admin" element={<AdminPage data={data} />} />
        <Route path="/activity" element={<ActivityPage data={data} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BlockchainProvider>
        <BrowserRouter>
          <VoteChainRoutes />
        </BrowserRouter>
      </BlockchainProvider>
    </ToastProvider>
  );
}
