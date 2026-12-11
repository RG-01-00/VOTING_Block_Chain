import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  LogOut,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  User,
  UserPlus,
  Wallet,
  XCircle,
} from "lucide-react";
import { VoteChainLogo } from "../common/VoteChainLogo";
import { UserAvatar } from "../common/UserAvatar";
import { NotificationBell } from "../notifications/NotificationBell";
import { useBlockchain } from "../../context/BlockchainContext";
import { useTheme } from "../../context/ThemeContext";
import { useUserAccount } from "../../context/UserAccountContext";
import { useI18n } from "../../context/I18nContext";
import type { UserRole } from "../../types/votechain";

interface TopNavBarProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onOpenSearch: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  userRole: UserRole;
  identityLabel: string;
  displayName?: string | null;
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
  onOpenSearch,
  menuButtonRef,
  userRole,
  identityLabel,
  displayName,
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
  const { profile, unreadCount } = useUserAccount();
  const { t, formatRole } = useI18n();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuOpen(false);
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (target && !profileMenuRef.current?.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [profileMenuOpen]);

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
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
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
        <div className="flex items-center gap-2 shrink-0">
          {isWrongNetwork ? (
            <button
              type="button"
              onClick={() => void switchToExpectedNetwork()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/50 whitespace-nowrap shrink-0"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>
                {t.common.switchNetwork} ({expectedNetworkLabel})
              </span>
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
<<<<<<< HEAD
              <span className="hidden xs:inline sm:inline">
                {t.common.registerStudent}
              </span>
=======
              <span>Register</span>
>>>>>>> 2016dc1 (Update voting interface and server)
            </Link>
          ) : (
            <div className="hidden lg:inline-flex items-center gap-2 px-2 py-1 text-xs whitespace-nowrap shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${roleColorClass}`}
              >
                <RoleIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{formatRole(userRole)}</span>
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

          {/* Global Search Trigger */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={t.common.search}
            title={`${t.nav.searchShortcut} (Ctrl/Cmd + K)`}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-blue-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-[#0E172E] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-[#152242] shrink-0"
          >
            <Search className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span className="hidden xl:inline text-slate-500 dark:text-slate-400">
              {t.common.search}
            </span>
          </button>

          {/* Notification Center Bell */}
          <NotificationBell />

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? t.common.themeLight : t.common.themeDark
            }
            title={theme === "dark" ? t.common.themeLight : t.common.themeDark}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200 bg-white text-blue-600 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-[#0E172E] dark:text-amber-300 dark:hover:border-amber-400/50 dark:hover:bg-[#152242] shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-blue-600" />
            )}
          </button>

          {/* Connected Profile Avatar Dropdown OR Connect Wallet */}
          {walletAddress ? (
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-label={t.common.profile}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-blue-500/30 bg-white ps-1.5 pe-2.5 text-xs font-medium text-slate-800 transition-colors hover:border-blue-400 hover:bg-blue-50 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-[#162038] shrink-0"
              >
                <UserAvatar
                  walletAddress={walletAddress}
                  displayName={displayName}
                  profile={profile}
                  size="xs"
                />
                <span className="hidden sm:inline max-w-[7.5rem] truncate">
                  {displayName ||
                    (showStudentId ? identityLabel : t.common.profile)}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label={t.common.profile}
                  className="absolute end-0 top-11 z-50 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0A1020] dark:shadow-2xl"
                >
                  <div className="flex items-center gap-3 border-b border-slate-200/80 bg-slate-50/90 px-3.5 py-3 dark:border-slate-800 dark:bg-[#070B16]">
                    <UserAvatar
                      walletAddress={walletAddress}
                      displayName={displayName}
                      profile={profile}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {displayName || formatRole(userRole)}
                      </p>
                      <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {showStudentId
                          ? identityLabel
                          : `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`}
                      </p>
                    </div>
                  </div>

                  <div className="p-1.5 space-y-0.5 text-xs">
                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-[#111A30]"
                    >
                      <User className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{t.common.profile}</span>
                    </Link>
                    <Link
                      to="/notifications"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-[#111A30]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bell className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                        <span>{t.common.notifications}</span>
                      </span>
                      {unreadCount > 0 && (
                        <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/calendar"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-[#111A30]"
                    >
                      <CalendarDays className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{t.common.calendar}</span>
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-[#111A30]"
                    >
                      <Settings className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{t.common.settings}</span>
                    </Link>
                    <Link
                      to="/help"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-[#111A30]"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{t.common.help}</span>
                    </Link>
                  </div>

                  <div className="border-t border-slate-200/80 p-1.5 space-y-0.5 text-xs dark:border-slate-800/80">
                    <button
                      type="button"
                      disabled={isConnecting}
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void switchWallet();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:text-blue-300 dark:hover:bg-[#111A30]"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      <span>{t.common.switchAccount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void disconnectWallet();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>{t.common.disconnectWallet}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void connectWallet()}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>
                {isConnecting ? t.common.connecting : t.common.connectWallet}
              </span>
            </button>
          )}

          {/* Mandatory 3-line Hamburger Menu Trigger */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="votechain-navigation-menu"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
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
