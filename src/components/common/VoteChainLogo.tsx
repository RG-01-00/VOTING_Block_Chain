export function VoteChainLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="7"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-slate-300 dark:text-slate-700"
      />
      <path
        d="M9.5 11.5L16 22.5L22.5 11.5"
        stroke="#2563EB"
        className="dark:stroke-[#60A5FA]"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="16"
        cy="10"
        r="2"
        className="fill-slate-900 dark:fill-slate-100"
      />
    </svg>
  );
}
