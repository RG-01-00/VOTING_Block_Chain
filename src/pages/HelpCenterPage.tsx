import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, HelpCircle, Search } from "lucide-react";
import { useI18n } from "../context/I18nContext";
import type { HelpGuideArticle } from "../i18n/translations";
import { BackButton } from "../components/common/BackButton";
import { EmptyState } from "../components/common/FeedbackPrimitives";
import { RevealSection } from "../components/common/MotionPrimitives";

interface HelpCenterPageProps {
  onOpenGuide: () => void;
}

export function HelpCenterPage({ onOpenGuide }: HelpCenterPageProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<
    "all" | HelpGuideArticle["category"]
  >("all");

  const categories: Array<{
    key: "all" | HelpGuideArticle["category"];
    label: string;
  }> = [
    { key: "all", label: t.help.categoryAll },
    { key: "onboarding", label: t.help.categoryOnboarding },
    { key: "wallet", label: t.help.categoryWallet },
    { key: "voting", label: t.help.categoryVoting },
    { key: "results", label: t.help.categoryResults },
    { key: "troubleshooting", label: t.help.categoryTroubleshooting },
  ];

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return t.help.articles.filter((article) => {
      if (category !== "all" && article.category !== category) return false;
      if (!q) return true;
      const blob = [
        article.title,
        article.summary,
        ...article.steps,
        ...article.tips,
      ]
        .join(" ")
        .toLowerCase();
      return blob.includes(q);
    });
  }, [t.help.articles, category, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton fallbackTo="/" label={t.common.backToHome} />
      </div>

      <RevealSection className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800/80">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
            <BookOpen className="h-4 w-4" />
            <span>{t.common.help}</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-slate-100">
            {t.help.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.help.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {t.common.replayGuide}
          </button>
          <Link
            to="/settings"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.common.settings}
          </Link>
        </div>
      </RevealSection>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.help.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pe-4 ps-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090E1B]">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat.key
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {filteredArticles.length === 0 ? (
        <EmptyState
          title={t.help.noArticlesMatch}
          description={t.help.subtitle}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xs space-y-5 dark:border-slate-800/80 dark:bg-[#0B1120]/95 dark:shadow-none"
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                    {
                      categories.find((c) => c.key === article.category)
                        ?.label
                    }
                  </span>
                  <h2 className="text-lg font-semibold text-slate-950 dark:text-slate-100">
                    {article.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {article.summary}
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800/70">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {t.help.stepsLabel}
                  </p>
                  <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {article.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                          {i + 1}.
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {article.tips.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1.5 dark:border-slate-800 dark:bg-[#080D1A]">
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {t.help.tipsLabel}
                  </p>
                  {article.tips.map((tip, i) => (
                    <p
                      key={i}
                      className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{tip}</span>
                    </p>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
