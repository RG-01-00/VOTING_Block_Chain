import { type RefObject } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  User,
  UserPlus,
  Wallet,
  XCircle,
} from "lucide-react";
import { VoteChainLogo } from "../common/VoteChainLogo";
import { useBlockchain } from "../../context/BlockchainContext";
import { useTheme } from "../../context/ThemeContext";
import type { UserRole } from "../../types/votechain";

interface TopNavBarProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  userRole: UserRole;
  identityLabel: string;
}

export function getRoleDisplayMeta(role: UserRole) {
  switch (role) {
    case "Administrator":
      return {
        Icon: ShieldCheck,
        colorClass: "text-blue-700 dark:text-blue-400",
      };
    case "Approved Student":
      return {
        Icon: CheckCircle2,
        colorClass: "text-emerald-700 dark:text-emerald-400",
      };
    case "Pending Student":
      return {
        Icon: Clock,
        colorClass: "text-amber-700 dark:text-amber-400",
      };
    case "Rejected Student":
    case "Revoked Student":
      return {
        Icon: XCircle,
        colorClass: "text-rose-700 dark:text-rose-400",
      };
    default:
      return {
        Icon: User,
        colorClass: "text-slate-600 dark:text-slate-400",
      };
  }
}

export function TopNavBar({
  menuOpen,
  onToggleMenu,
  menuButtonRef,
  userRole,
  identityLabel,
}: TopNavBarProps) {
  const {
    expectedNetworkLabel,
    walletAddress,
    isConnecting,
    isWrongNetwork,
    connectWallet,
    switchWallet,
    disconnectWallet,
    switchToExpectedNetwork,
  } = useBlockchain();
  const { theme, toggleTheme } = useTheme();

  const { Icon: RoleIcon, colorClass: roleColorClass } =
    getRoleDisplayMeta(userRole);

  const isUnregistered = userRole === "Unregistered User";
  const showStudentId =
    Boolean(walletAddress) &&
    Boolean(identityLabel) &&
    identityLabel !== userRole &&
    identityLabel !== "Unregistered Student";

  return (
    <header className="sticky top-0 z-40 border-b border-blue-200/80 bg-[#EFF5FE]/95 dark:border-slate-800/70 dark:bg-[#050814]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <Link
          to="/"
          className="inline-flex items-center gap-3 text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          <VoteChainLogo className="h-7 w-7" />
          <span className="text-base font-semibold tracking-tight">
            VoteChain
          </span>
        </Link>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {isWrongNetwork ? (
            <button
              type="button"
              onClick={() => void switchToExpectedNetwork()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/50 whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Switch to {expectedNetworkLabel}
            </button>
          ) : isUnregistered ? (
            <Link
              to="/register"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                walletAddress
                  ? "bg-[#2563EB] text-white hover:bg-[#1D4ED8] dark:bg-blue-600 dark:hover:bg-blue-500"
                  : "border border-blue-300 bg-white text-blue-700 hover:border-blue-400 hover:bg-blue-50 dark:border-blue-500/40 dark:bg-[#0B1428] dark:text-blue-300 dark:hover:bg-[#12203D]"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" />
              <span>Register Student</span>
            </Link>
          ) : (
            <div className="hidden md:inline-flex items-center gap-2 px-2 py-1 text-xs whitespace-nowrap shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${roleColorClass}`}
              >
                <RoleIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{userRole}</span>
              </span>
              {showStudentId && (
                <>
                  <span
                    className="text-slate-300 dark:text-slate-600"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                    {identityLabel}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            title={theme === "dark" ? "Light theme" : "Dark theme"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200 bg-white text-blue-600 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-[#0E172E] dark:text-amber-300 dark:hover:border-amber-400/50 dark:hover:bg-[#152242] shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-blue-600" />
            )}
          </button>

          {walletAddress ? (
            <>
              <button
                type="button"
                onClick={() => void switchWallet()}
                disabled={isConnecting}
                title="Switch MetaMask account"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-60 dark:border-blue-500/35 dark:bg-[#0F172A] dark:text-blue-200 dark:hover:border-blue-400/60 dark:hover:bg-[#162038] whitespace-nowrap shrink-0"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span className="md:hidden">
                  {isConnecting ? "Switching..." : "Switch"}
                </span>
                <span className="hidden md:inline">
                  {isConnecting ? "Switching..." : "Switch Wallet"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void disconnectWallet()}
                title="Disconnect wallet"
                aria-label="Disconnect wallet"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-[#0F172A] dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-[#162038] whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline">Disconnect</span>
                <LogOut className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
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
            ref={menuButtonRef}
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="votechain-navigation-menu"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:border-slate-700 dark:hover:text-white shrink-0"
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
