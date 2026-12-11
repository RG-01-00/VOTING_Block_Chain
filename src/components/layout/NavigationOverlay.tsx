import { useEffect, useRef, type RefObject } from "react";
import { NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  CheckCircle2,
  Compass,
  HelpCircle,
  History,
  Home,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  Vote,
} from "lucide-react";
import type { NetworkConnectionStatus } from "../../context/BlockchainContext";
import { useTheme } from "../../context/ThemeContext";
import type { UserRole } from "../../types/votechain";
import { getRoleDisplayMeta } from "./TopNavBar";

interface NavigationOverlayProps {
  open: boolean;
  onClose: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  isAdmin: boolean;
  userRole: UserRole;
  identityLabel: string;
  walletAddress: string | null;
  expectedNetworkLabel: string;
  connectionStatus: NetworkConnectionStatus;
  onSwitchWallet: () => void;
  onOpenGuide: () => void;
}

export function NavigationOverlay({
  open,
  onClose,
  menuButtonRef,
  isAdmin,
  userRole,
  identityLabel,
  walletAddress,
  expectedNetworkLabel,
  connectionStatus,
  onSwitchWallet,
  onOpenGuide,
}: NavigationOverlayProps) {
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const { theme, toggleTheme } = useTheme();
  const { Icon: RoleIcon, colorClass: roleColorClass } =
    getRoleDisplayMeta(userRole);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (dropdownRef.current?.contains(target)) return;
      if (menuButtonRef.current?.contains(target)) return;
      onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [open, onClose, menuButtonRef]);

  const canApplyCandidate = userRole === "Approved Student" || isAdmin;

  const navItems = [
    {
      label: "Overview",
      to: "/",
      icon: Home,
    },
    {
      label: "Explore Elections",
      to: "/elections",
      icon: Compass,
    },
    {
      label: "Voting Booth",
      to: "/vote",
      icon: Vote,
    },
    {
      label: "Results & Analytics",
      to: "/results",
      icon: BarChart3,
    },
    {
      label: "Student Registration",
      to: "/register",
      icon: UserCheck,
    },
    ...(canApplyCandidate
      ? [
          {
            label: "Candidate Application",
            to: "/apply",
            icon: Award,
          },
        ]
      : []),
    ...(walletAddress
      ? [
          {
            label: "My Activity",
            to: "/activity",
            icon: History,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            label: "Administration",
            to: "/admin",
            icon: ShieldCheck,
            adminOnly: true,
          },
        ]
      : []),
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={dropdownRef}
          id="votechain-navigation-menu"
          role="dialog"
          aria-label="Navigation menu"
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed right-4 top-[4.5rem] z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 sm:right-6 lg:right-8 dark:border-slate-800 dark:bg-[#0A1020] dark:shadow-2xl dark:shadow-black/70"
        >
          {/* Current Role & Wallet Summary */}
          <div className="border-b border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800/80 dark:bg-[#070B16]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${roleColorClass}`}
              >
                <RoleIcon className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {userRole === "Unregistered User" ? "Unregistered" : userRole}
                </span>
              </span>
              <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                {walletAddress
                  ? identityLabel === "Unregistered Student"
                    ? "Register Student"
                    : identityLabel
                  : "Guest"}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{expectedNetworkLabel}</span>
              <span
                className={
                  connectionStatus === "ready"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : connectionStatus === "wrong_network"
                    ? "text-amber-600 dark:text-amber-300"
                    : "text-rose-600 dark:text-rose-400"
                }
              >
                {connectionStatus === "ready"
                  ? "Connected"
                  : connectionStatus === "wrong_network"
                  ? "Wrong network"
                  : connectionStatus === "connecting"
                  ? "Verifying..."
                  : "Node offline"}
              </span>
            </div>
          </div>

          {/* Strict Vertical Single-Column Menu Rows */}
          <nav
            aria-label="Primary sections"
            className="flex max-h-[65vh] flex-col gap-0.5 overflow-y-auto p-2"
          >
            {navItems.map((item) => {
              const ItemIcon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-700 dark:bg-[#101C36] dark:text-white"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-[#111A30] dark:hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-3">
                        <ItemIcon
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? "text-blue-600 dark:text-blue-400"
                              : "text-slate-400 dark:text-slate-500"
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {"adminOnly" in item && item.adminOnly && (
                        <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                          Admin
                        </span>
                      )}
                      {isActive && !("adminOnly" in item && item.adminOnly) && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Theme Switcher, Student Guide & Wallet Action */}
          <div className="border-t border-slate-200/80 p-2 space-y-1 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGuide();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-[#111A30] dark:hover:text-white"
            >
              <span className="flex items-center gap-2.5">
                <HelpCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Student Guide</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Walkthrough
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-[#111A30] dark:hover:text-white"
            >
              <span className="flex items-center gap-2.5">
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-blue-600" />
                )}
                <span>Appearance</span>
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {theme === "dark" ? "Dark → Light" : "Light → Dark"}
              </span>
            </button>

            {walletAddress && (
              <button
                type="button"
                onClick={onSwitchWallet}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-[#111A30]"
              >
                <span className="flex items-center gap-2.5">
                  <ArrowLeftRight className="h-4 w-4" />
                  <span>Switch Account</span>
                </span>
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
