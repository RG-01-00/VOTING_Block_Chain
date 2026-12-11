import { useState, type ReactNode } from "react";
import { TopNavBar } from "./TopNavBar";
import { NavigationOverlay } from "./NavigationOverlay";
import { Footer } from "./Footer";
import { ElectionServiceStatus } from "../common/FeedbackPrimitives";
import { ToastStack } from "../common/ToastStack";
import { useBlockchain } from "../../context/BlockchainContext";

interface AppShellProps {
  isAdmin: boolean;
  children: ReactNode;
}

export function AppShell({ isAdmin, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    config,
    chainId,
    walletAddress,
    expectedNetworkLabel,
    connectionStatus,
    isWrongNetwork,
    switchWallet,
    switchToExpectedNetwork,
  } = useBlockchain();

  return (
    <div className="flex min-h-screen flex-col bg-[#050814] text-slate-100">
      <TopNavBar
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
      />

      <NavigationOverlay
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        isAdmin={isAdmin}
        walletAddress={walletAddress}
        expectedNetworkLabel={expectedNetworkLabel}
        connectionStatus={connectionStatus}
        onSwitchWallet={() => {
          setMenuOpen(false);
          void switchWallet();
        }}
      />

      {isWrongNetwork && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <ElectionServiceStatus
            status="wrong_network"
            expectedNetworkLabel={expectedNetworkLabel}
            expectedChainId={config.expectedChainId}
            connectedChainId={chainId}
            onSwitchNetwork={() => void switchToExpectedNetwork()}
          />
        </div>
      )}

      <main className="flex-1">{children}</main>

      <Footer />
      <ToastStack />
    </div>
  );
}
