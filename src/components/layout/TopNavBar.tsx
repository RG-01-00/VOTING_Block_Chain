import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeftRight, LogOut, Wallet } from "lucide-react";
import { VoteChainLogo } from "../common/VoteChainLogo";
import { useBlockchain } from "../../context/BlockchainContext";
import { getNetworkName, shortenAddress } from "../../utils/format";

interface TopNavBarProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
}

export function TopNavBar({ menuOpen, onToggleMenu }: TopNavBarProps) {
  const {
    expectedNetworkLabel,
    connectionStatus,
    walletAddress,
    chainId,
    isConnecting,
    isWrongNetwork,
    connectWallet,
    switchWallet,
    disconnectWallet,
    switchToExpectedNetwork,
  } = useBlockchain();

  const statusLabel =
    connectionStatus === "ready"
      ? expectedNetworkLabel
      : connectionStatus === "connecting"
      ? "Verifying..."
      : connectionStatus === "offline"
      ? "RPC Offline"
      : connectionStatus === "invalid_setup"
      ? "Contract Mismatch"
      : connectionStatus === "unconfigured"
      ? "Missing Env Config"
      : getNetworkName(chainId);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#050814]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <Link
          to="/"
          className="inline-flex items-center gap-3 text-slate-100 whitespace-nowrap shrink-0"
        >
          <VoteChainLogo className="h-7 w-7" />
          <span className="text-base font-semibold tracking-tight">
            VoteChain
          </span>
        </Link>

        {/* Right Controls: Network/Wallet Indicator, Connect / Switch Wallet, Hamburger */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {isWrongNetwork ? (
            <button
              type="button"
              onClick={() => void switchToExpectedNetwork()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-950/50 whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Switch to {expectedNetworkLabel}
            </button>
          ) : (
            <div className="hidden md:inline-flex items-center gap-2 rounded-lg border border-slate-800/90 bg-[#0B1120] px-3 py-2 text-xs text-slate-300 whitespace-nowrap shrink-0">
              <span
                className={
                  connectionStatus === "ready"
                    ? "text-emerald-400"
                    : connectionStatus === "offline" ||
                      connectionStatus === "invalid_setup" ||
                      connectionStatus === "unconfigured"
                    ? "text-rose-400"
                    : "text-slate-400"
                }
              >
                {statusLabel}
              </span>
              {walletAddress && (
                <>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-slate-100 tabular-nums">
                    {shortenAddress(walletAddress)}
                  </span>
                </>
              )}
            </div>
          )}

          {walletAddress ? (
            <>
              <button
                type="button"
                onClick={() => void switchWallet()}
                disabled={isConnecting}
                title={`Switch MetaMask account (current: ${walletAddress})`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/35 bg-[#0F172A] px-3 py-2 text-xs font-medium text-blue-200 transition-colors hover:border-blue-400/60 hover:bg-[#162038] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-blue-400" />
                <span className="font-mono md:hidden tabular-nums">
                  {shortenAddress(walletAddress)}
                </span>
                <span className="hidden md:inline">
                  {isConnecting ? "Switching..." : "Switch Wallet"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void disconnectWallet()}
                title={`Disconnect wallet ${walletAddress}`}
                aria-label="Disconnect wallet"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0F172A] px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-slate-600 hover:bg-[#162038] whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline">Disconnect</span>
                <LogOut className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void connectWallet()}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>{isConnecting ? "Connecting..." : "Connect Wallet"}</span>
            </button>
          )}

          {/* Mandatory 3-line Hamburger Menu Trigger */}
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1120] text-slate-200 transition-colors hover:border-slate-700 hover:text-white shrink-0"
          >
            <svg
              width="18"
              height="14"
              viewBox="0 0 18 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M1 1.5H17M1 7H17M1 12.5H17"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
