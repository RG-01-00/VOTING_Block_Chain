import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Globe,
  HelpCircle,
  Loader2,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Wallet,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useI18n } from "../context/I18nContext";
import { useUserAccount } from "../context/UserAccountContext";
import { useBlockchain } from "../context/BlockchainContext";
import type { LanguageCode, NotificationPreferences } from "../types/votechain";
import { BackButton } from "../components/common/BackButton";
import { RevealSection } from "../components/common/MotionPrimitives";

interface SettingsPageProps {
  onOpenGuide: () => void;
}

export function SettingsPage({ onOpenGuide }: SettingsPageProps) {
  const { theme, setTheme } = useTheme();
  const { t, language } = useI18n();
  const {
    settings,
    hasActiveSession,
    isSigningIn,
    authenticateSession,
    changeLanguage,
    saveNotificationPrefs,
  } = useUserAccount();
  const {
    walletAddress,
    chainId,
    config,
    expectedNetworkLabel,
    isWrongNetwork,
    connectWallet,
    switchWallet,
    switchToExpectedNetwork,
    disconnectWallet,
  } = useBlockchain();
  const expectedChainId = config.expectedChainId;

  const [prefsDraft, setPrefsDraft] = useState<NotificationPreferences>(
    settings.notifications
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    setPrefsDraft(settings.notifications);
  }, [settings.notifications]);

  const handleTogglePref = (key: keyof NotificationPreferences) => {
    setPrefsDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveNotifications = async () => {
    setSavingPrefs(true);
    try {
      await saveNotificationPrefs(prefsDraft);
    } finally {
      setSavingPrefs(false);
    }
  };

  const languages: Array<{
    code: LanguageCode;
    label: string;
    nativeName: string;
    isRtl?: boolean;
  }> = [
    { code: "en", label: "English", nativeName: "English" },
    { code: "fr", label: "French", nativeName: "Français" },
    { code: "ar", label: "Arabic", nativeName: "العربية", isRtl: true },
  ];

  const notifRows: Array<{
    key: keyof NotificationPreferences;
    title: string;
    desc: string;
  }> = [
    {
      key: "registration",
      title: t.settings.prefRegistration,
      desc: t.settings.prefRegistrationDesc,
    },
    {
      key: "candidate",
      title: t.settings.prefCandidate,
      desc: t.settings.prefCandidateDesc,
    },
    {
      key: "election",
      title: t.settings.prefElection,
      desc: t.settings.prefElectionDesc,
    },
    {
      key: "deadline",
      title: t.settings.prefDeadline,
      desc: t.settings.prefDeadlineDesc,
    },
    {
      key: "transaction",
      title: t.settings.prefTransaction,
      desc: t.settings.prefTransactionDesc,
    },
    {
      key: "system",
      title: t.settings.prefSystem,
      desc: t.settings.prefSystemDesc,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label={t.common.backToHome} />
      </div>

      <RevealSection className="space-y-2 border-b border-slate-200 pb-6 dark:border-slate-800/80">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
          <Settings className="h-4 w-4" />
          <span>{t.common.settings}</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
          {t.settings.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {t.settings.subtitle}
        </p>
      </RevealSection>

      {/* Theme Appearance */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
        <div className="flex items-start gap-3">
          <Palette className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
              {t.settings.appearanceTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.settings.appearanceDesc}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`rounded-xl border p-4 text-start transition-all ${
              theme === "light"
                ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/30"
                : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-[#080D1A]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Sun className="h-4 w-4 text-amber-500" />
                {t.common.themeLight}
              </span>
              {theme === "light" && (
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              {t.settings.lightCardDesc}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`rounded-xl border p-4 text-start transition-all ${
              theme === "dark"
                ? "border-blue-500 bg-blue-950/30 ring-1 ring-blue-500/30"
                : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-[#080D1A]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Moon className="h-4 w-4 text-blue-500" />
                {t.common.themeDark}
              </span>
              {theme === "dark" && (
                <CheckCircle2 className="h-4 w-4 text-blue-400" />
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              {t.settings.darkCardDesc}
            </p>
          </button>
        </div>
      </section>

      {/* Language & RTL */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-4 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
        <div className="flex items-start gap-3">
          <Globe className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
              {t.settings.languageTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.settings.languageDesc}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {languages.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => void changeLanguage(lang.code)}
                className={`flex items-center justify-between rounded-xl border p-4 text-start transition-all ${
                  active
                    ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/30 dark:bg-[#101C36]"
                    : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-[#080D1A]"
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {lang.nativeName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {lang.label}
                    {lang.isRtl ? ` · ${t.settings.rtlBadge}` : ""}
                  </p>
                </div>
                {active && (
                  <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                )}
              </button>
            );
          })}
        </div>

        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-400">
          {t.settings.onChainNotice}
        </p>
      </section>

      {/* Notification Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
                {t.settings.notificationsTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t.settings.notificationsDesc}
              </p>
            </div>
          </div>

          {walletAddress && !hasActiveSession && (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void authenticateSession()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-500/40 dark:bg-blue-950/30 dark:text-blue-300"
            >
              {isSigningIn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t.common.signInWithWallet}
            </button>
          )}
        </div>

        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/20 dark:text-amber-200">
          {t.settings.deliveryHonestyNotice}
        </p>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {notifRows.map((row) => (
            <label
              key={row.key}
              className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5"
            >
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {row.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {row.desc}
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefsDraft[row.key]}
                onChange={() => handleTogglePref(row.key)}
                className="h-4 w-4 rounded border-slate-300 accent-blue-600"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!walletAddress || savingPrefs || isSigningIn}
            onClick={() => void handleSaveNotifications()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {savingPrefs && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {savingPrefs ? t.common.saving : t.common.saveChanges}
          </button>
        </div>
      </section>

      {/* Wallet & Network Diagnostics */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none">
        <div className="flex items-start gap-3">
          <Wallet className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
              {t.settings.walletTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.settings.walletDesc}
            </p>
          </div>
        </div>

        <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 px-4 text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-[#080D1A]">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.common.walletAddress}
            </dt>
            <dd className="font-mono text-slate-900 dark:text-slate-100 break-all text-end">
              {walletAddress || t.settings.disconnectedLabel}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.settings.networkStatusLabel}
            </dt>
            <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
              {chainId ? `Chain ID ${chainId}` : t.settings.disconnectedLabel}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.settings.expectedNetworkLabel}
            </dt>
            <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
              {expectedNetworkLabel} (ID {expectedChainId})
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">
              {t.settings.sessionStatusLabel}
            </dt>
            <dd
              className={`font-semibold ${
                hasActiveSession
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {hasActiveSession
                ? t.common.sessionSignedIn
                : t.settings.disconnectedLabel}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-2.5">
          {!walletAddress ? (
            <button
              type="button"
              onClick={() => void connectWallet()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              {t.common.connectWallet}
            </button>
          ) : (
            <>
              {isWrongNetwork && (
                <button
                  type="button"
                  onClick={() => void switchToExpectedNetwork()}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  {t.common.switchNetwork}
                </button>
              )}
              <button
                type="button"
                onClick={() => void switchWallet()}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.common.switchAccount}
              </button>
              <button
                type="button"
                onClick={() => void disconnectWallet()}
                className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200"
              >
                {t.common.disconnectWallet}
              </button>
            </>
          )}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#080D1A] dark:text-slate-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p>{t.settings.securityReminder}</p>
        </div>
      </section>

      {/* Replay Walkthrough */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80 dark:bg-[#0B1120]/95">
        <div className="flex items-start gap-3">
          <HelpCircle className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">
              {t.settings.replayOnboardingTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.settings.replayOnboardingDesc}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#080D1A] dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          {t.common.replayGuide}
        </button>
      </section>
    </div>
  );
}
