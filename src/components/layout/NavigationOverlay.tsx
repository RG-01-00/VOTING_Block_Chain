import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ShieldCheck, X } from "lucide-react";
import { VoteChainLogo } from "../common/VoteChainLogo";
import type { NetworkConnectionStatus } from "../../context/BlockchainContext";
import { shortenAddress } from "../../utils/format";

interface NavigationOverlayProps {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
  walletAddress: string | null;
  expectedNetworkLabel: string;
  connectionStatus: NetworkConnectionStatus;
  onSwitchWallet: () => void;
}

export function NavigationOverlay({
  open,
  onClose,
  isAdmin,
  walletAddress,
  expectedNetworkLabel,
  connectionStatus,
  onSwitchWallet,
}: NavigationOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const navItems = [
    {
      index: "01",
      label: "Overview",
      description: "Live elections, participation metrics, and governance overview",
      to: "/",
    },
    {
      index: "02",
      label: "Explore Elections",
      description: "Search and inspect ballots, candidate platforms, and schedules",
      to: "/elections",
    },
    {
      index: "03",
      label: "Voting Booth",
      description: "Select a candidate, review your ballot, and cast an on-chain vote",
      to: "/vote",
    },
    {
      index: "04",
      label: "Results & Analytics",
      description: "Live vote distributions, turnout shares, and voter verification",
      to: "/results",
    },
    {
      index: "05",
      label: "Student Registration",
      description: "Submit wallet credentials and track eligibility approval status",
      to: "/register",
    },
    ...(isAdmin
      ? [
          {
            index: "06",
            label: "Administration",
            description:
              "Approve students, create elections, add candidates, and control lifecycles",
            to: "/admin",
            adminOnly: true,
          },
        ]
      : []),
    {
      index: isAdmin ? "07" : "06",
      label: "My Activity",
      description: "Verifiable wallet history, vote receipts, and contract events",
      to: "/activity",
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#030610]/85 px-4 pt-4 pb-6 backdrop-blur-md sm:px-6 sm:pt-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Primary Navigation"
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#080D1C] shadow-2xl shadow-black/70"
          >
            {/* Overlay Top Bar */}
            <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4 sm:px-8">
              <div className="flex items-center gap-3">
                <VoteChainLogo className="h-7 w-7" />
                <span className="text-base font-semibold tracking-tight text-slate-100">
                  VoteChain
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0D1528] text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Overlay Navigation Links */}
            <div className="overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
              <div className="grid gap-3 md:grid-cols-2">
                {navItems.map((item, idx) => (
                  <motion.div
                    key={item.to}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: Math.min(idx * 0.03, 0.18),
                    }}
                  >
                    <NavLink
                      to={item.to}
                      end={item.to === "/"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
                          isActive
                            ? "border-blue-500/50 bg-[#101C36]"
                            : "border-slate-800/80 bg-[#0C1325]/70 hover:border-slate-700 hover:bg-[#101930]"
                        }`
                      }
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-blue-400 tabular-nums">
                            {item.index}
                          </span>
                          <span className="text-base font-semibold text-slate-100 group-hover:text-white">
                            {item.label}
                          </span>
                          {"adminOnly" in item && item.adminOnly && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-400">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-400">
                          {item.description}
                        </p>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-400" />
                    </NavLink>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Overlay Footer */}
            <div className="flex flex-col gap-2 border-t border-slate-800/80 bg-[#060A16] px-6 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
                <span>Network: {expectedNetworkLabel}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Wallet: {walletAddress ? shortenAddress(walletAddress, 5) : "Public Browse Mode"}
                </span>
                {walletAddress && (
                  <button
                    type="button"
                    onClick={onSwitchWallet}
                    className="font-sans text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
                  >
                    Switch Wallet
                  </button>
                )}
              </div>
              <span
                className={
                  connectionStatus === "ready"
                    ? "text-emerald-400"
                    : connectionStatus === "wrong_network"
                    ? "text-amber-300"
                    : connectionStatus === "connecting"
                    ? "text-slate-400"
                    : "text-rose-400"
                }
              >
                {connectionStatus === "ready"
                  ? "Connected to verified contracts"
                  : connectionStatus === "wrong_network"
                  ? "Wrong wallet network"
                  : connectionStatus === "offline"
                  ? "RPC endpoint unreachable"
                  : connectionStatus === "invalid_setup"
                  ? "Contract validation failed"
                  : connectionStatus === "connecting"
                  ? "Verifying deployment..."
                  : "Missing environment configuration"}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
