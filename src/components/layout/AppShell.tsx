import { useRef, useState, type ReactNode } from "react";
import { AnimatedShaderBackground } from "../background/AnimatedShaderBackground";
import { TopNavBar } from "./TopNavBar";
import { NavigationOverlay } from "./NavigationOverlay";
import { Footer } from "./Footer";
import { ElectionServiceStatus } from "../common/FeedbackPrimitives";
import { ToastStack } from "../common/ToastStack";
import { useBlockchain } from "../../context/BlockchainContext";
import type { UserRole } from "../../types/votechain";

interface AppShellProps {
  isAdmin: boolean;
  userRole: UserRole;
  identityLabel: string;
  onOpenGuide: () => void;
  children: ReactNode;
}

export function AppShell({
  isAdmin,
  userRole,
  identityLabel,
  onOpenGuide,
  children,
}: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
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
    <div className="relative flex min-h-screen flex-col text-[#0F172A] dark:text-slate-100">
      <AnimatedShaderBackground />

      <div className="relative z-10 flex min-h-screen flex-col">
        <TopNavBar
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          menuButtonRef={menuButtonRef}
          userRole={userRole}
          identityLabel={identityLabel}
        />

        <NavigationOverlay
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          menuButtonRef={menuButtonRef}
          isAdmin={isAdmin}
          userRole={userRole}
          identityLabel={identityLabel}
          walletAddress={walletAddress}
          expectedNetworkLabel={expectedNetworkLabel}
          connectionStatus={connectionStatus}
          onSwitchWallet={() => {
            setMenuOpen(false);
            void switchWallet();
          }}
          onOpenGuide={onOpenGuide}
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
      </div>
      <ToastStack />
    </div>
  );
}
