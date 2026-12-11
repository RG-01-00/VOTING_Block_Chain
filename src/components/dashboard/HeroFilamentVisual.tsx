import { motion } from "motion/react";
import { useTheme } from "../../context/ThemeContext";

const FILAMENT_PATHS = [
  "M 240 240 C 210 175, 165 130, 92 74",
  "M 240 240 C 235 160, 210 105, 186 24",
  "M 240 240 C 268 158, 305 112, 376 46",
  "M 240 240 C 310 198, 365 184, 454 152",
  "M 240 240 C 325 235, 385 256, 466 286",
  "M 240 240 C 298 302, 355 344, 420 426",
  "M 240 240 C 254 322, 245 385, 256 462",
  "M 240 240 C 194 316, 152 368, 98 438",
  "M 240 240 C 166 278, 108 302, 24 328",
  "M 240 240 C 154 232, 96 206, 22 184",
  "M 240 240 C 204 196, 194 128, 134 52",
  "M 240 240 C 282 192, 336 164, 424 108",
  "M 240 240 C 290 278, 344 306, 434 368",
  "M 240 240 C 192 292, 138 320, 48 384",
];

export function HeroFilamentVisual() {
  const { theme } = useTheme();
  const isLight = theme === "light";

  return (
    <div
      className="pointer-events-none relative flex h-[340px] w-full items-center justify-center sm:h-[420px]"
      aria-hidden="true"
    >
      {/* Core atmospheric glow */}
      <div
        className={`absolute h-64 w-64 rounded-full blur-3xl ${
          isLight ? "bg-blue-500/20" : "bg-blue-500/20"
        }`}
      />

      <motion.svg
        viewBox="0 0 480 480"
        className="relative h-full w-full max-w-[460px] overflow-visible"
        initial={{ opacity: 0.7, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      >
        <defs>
          <radialGradient id="votechainCoreGlow" cx="50%" cy="50%" r="50%">
            {isLight ? (
              <>
                <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.95" />
                <stop offset="28%" stopColor="#3B82F6" stopOpacity="0.55" />
                <stop offset="65%" stopColor="#60A5FA" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#EFF6FF" stopOpacity="0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="28%" stopColor="#93C5FD" stopOpacity="0.85" />
                <stop offset="65%" stopColor="#2563EB" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#050814" stopOpacity="0" />
              </>
            )}
          </radialGradient>

          <linearGradient id="filamentStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            {isLight ? (
              <>
                <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.55" />
                <stop offset="50%" stopColor="#2563EB" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.16" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.55" />
                <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.06" />
              </>
            )}
          </linearGradient>
        </defs>

        {/* Orbital verification rings */}
        <circle
          cx="240"
          cy="240"
          r="92"
          fill="none"
          stroke={isLight ? "#2563EB" : "#60A5FA"}
          strokeOpacity={isLight ? "0.24" : "0.14"}
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="240"
          cy="240"
          r="156"
          fill="none"
          stroke={isLight ? "#64748B" : "#94A3B8"}
          strokeOpacity={isLight ? "0.2" : "0.1"}
          strokeWidth="1"
        />

        {/* Radiating consensus filaments */}
        {FILAMENT_PATHS.map((d, i) => (
          <motion.path
            key={d}
            d={d}
            fill="none"
            stroke="url(#filamentStroke)"
            strokeWidth={i % 3 === 0 ? "1.35" : "0.95"}
            initial={{ pathLength: 0.25, opacity: 0.35 }}
            animate={{ pathLength: 1, opacity: [0.45, 0.78, 0.45] }}
            transition={{
              pathLength: { duration: 1.4, delay: i * 0.04 },
              opacity: {
                duration: 4.5 + (i % 4),
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.15,
              },
            }}
          />
        ))}

        {/* Luminous cryptographic hub */}
        <circle cx="240" cy="240" r="68" fill="url(#votechainCoreGlow)" />
        <circle
          cx="240"
          cy="240"
          r="10"
          fill="#FFFFFF"
          stroke={isLight ? "#2563EB" : "none"}
          strokeWidth={isLight ? "2.5" : "0"}
        />
      </motion.svg>
    </div>
  );
}
