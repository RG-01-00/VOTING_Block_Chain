import { Link } from "react-router-dom";
import { Copy } from "lucide-react";
import { VoteChainLogo } from "../common/VoteChainLogo";
import { useBlockchain } from "../../context/BlockchainContext";
import { useToast } from "../../context/ToastContext";
import { useI18n } from "../../context/I18nContext";
import { shortenAddress } from "../../utils/format";

export function Footer() {
  const { config, expectedNetworkLabel } = useBlockchain();
  const { pushToast } = useToast();
  const { t } = useI18n();

  const copyValue = async (label: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      pushToast({
        variant: "info",
        title: `${label} copied`,
        description: value,
      });
    } catch {
      pushToast({
        variant: "warning",
        title: "Copy unavailable",
        description: value,
      });
    }
  };

  return (
    <footer className="border-t border-blue-200/80 bg-[#EBF2FC]/95 text-slate-600 dark:border-slate-800/80 dark:bg-[#040711] dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100">
              <VoteChainLogo className="h-6 w-6" />
              <span className="text-sm font-semibold">VoteChain</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Decentralized student election governance powered by Ethereum smart contracts. All registrations and ballots are publicly verifiable on-chain.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">
              {t.nav.governanceSection}
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  to="/elections"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuElections}
                </Link>
              </li>
              <li>
                <Link
                  to="/calendar"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuCalendar}
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuRegister}
                </Link>
              </li>
              <li>
                <Link
                  to="/vote"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuVote}
                </Link>
              </li>
              <li>
                <Link
                  to="/results"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuResults}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">
              {t.nav.accountSection}
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  to="/profile"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuProfile}
                </Link>
              </li>
              <li>
                <Link
                  to="/notifications"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuNotifications}
                </Link>
              </li>
              <li>
                <Link
                  to="/settings"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuSettings}
                </Link>
              </li>
              <li>
                <Link
                  to="/help"
                  className="hover:text-slate-950 dark:hover:text-slate-100"
                >
                  {t.nav.menuHelp}
                </Link>
              </li>
              <li className="text-slate-500">
                governance@votechain.edu
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">
              Verified Deployment
            </p>
            <div className="space-y-2 font-mono text-xs tabular-nums">
              <p className="text-slate-600 dark:text-slate-400">
                Network:{" "}
                <span className="text-slate-900 dark:text-slate-200">
                  {config.expectedChainId > 0
                    ? `${expectedNetworkLabel} (${config.expectedChainId})`
                    : "Not configured"}
                </span>
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate">
                  Registry:{" "}
                  <span className="text-slate-900 dark:text-slate-200">
                    {config.studentRegistryAddress
                      ? shortenAddress(config.studentRegistryAddress, 5)
                      : "Missing env var"}
                  </span>
                </span>
                {config.studentRegistryAddress && (
                  <button
                    type="button"
                    onClick={() =>
                      void copyValue(
                        "StudentRegistry address",
                        config.studentRegistryAddress
                      )
                    }
                    aria-label="Copy StudentRegistry address"
                    className="text-slate-400 hover:text-slate-900 dark:text-slate-500 dark:hover:text-slate-200"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate">
                  Voting:{" "}
                  <span className="text-slate-900 dark:text-slate-200">
                    {config.votingAddress
                      ? shortenAddress(config.votingAddress, 5)
                      : "Missing env var"}
                  </span>
                </span>
                {config.votingAddress && (
                  <button
                    type="button"
                    onClick={() =>
                      void copyValue("Voting address", config.votingAddress)
                    }
                    aria-label="Copy Voting address"
                    className="text-slate-400 hover:text-slate-900 dark:text-slate-500 dark:hover:text-slate-200"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800/70 sm:flex-row sm:items-center sm:justify-between">
          <p>VoteChain · Decentralized Student Election Governance</p>
          <p>Public ledger voting: ballots are verifiable and non-anonymous.</p>
        </div>
      </div>
    </footer>
  );
}
