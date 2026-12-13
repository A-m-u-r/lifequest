import { useId } from "react";
import css from "./CompletionModal.module.css";

export function AchievementBadge({ variant }: { variant: "level" | "day" }) {
  const id = useId();
  const isLevel = variant === "level";
  const gold = `url(#${id}-gold)`;
  const enamel = `url(#${id}-enamel)`;
  return (
    <div className={css.badge} aria-hidden="true">
      <svg viewBox="0 16 240 136" fill="none">
        <defs>
          <linearGradient id={id + "-gold"} x2="0" y2="1">
            <stop stopColor="#fff3b0" />
            <stop offset=".45" stopColor="#ffcc54" />
            <stop offset="1" stopColor="#f49a19" />
          </linearGradient>
          <linearGradient id={id + "-enamel"} x2=".3" y2="1">
            <stop stopColor={isLevel ? "#669bff" : "#48d9b4"} />
            <stop offset="1" stopColor={isLevel ? "#2148d8" : "#058568"} />
          </linearGradient>
        </defs>
        <ellipse
          cx="120"
          cy="144"
          rx="38"
          ry="4"
          fill="#2448b4"
          opacity=".08"
        />
        {[false, true].map((right) => (
          <g
            key={String(right)}
            transform={right ? "translate(240 0) scale(-1 1)" : undefined}
          >
            <g stroke="#dc8b1c" strokeWidth="1.4" strokeLinejoin="round">
              <path
                d="M85 69 20 54Q25 73 43 78L33 78Q38 91 55 95H49Q56 108 83 107Z"
                fill={gold}
              />
              <path d="M43 78 77 86M55 95 79 98" />
              <path d="M21 55 82 69" stroke="#fff5c1" strokeWidth="3" />
            </g>
            <path
              d="M45 35h-9m15-7-5-7m-12 85-8 5"
              stroke="#94b4ff"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path d="M62 116q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9" fill="#7b9aff" />
            <circle cx="14" cy="88" r="3" fill="#68d7c2" />
          </g>
        ))}
        <path
          d="M120 31 168 49 164 94Q160 119 120 136 80 119 76 94L72 49Z"
          fill="#ce7716"
          stroke="#d9841a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M120 29 168 47 164 90Q160 116 120 133 80 116 76 90L72 47Z"
          fill={gold}
          stroke="#fff4bb"
          strokeWidth="2"
        />
        <path
          d="M120 39 159 54 155 89Q152 109 120 123 88 109 85 89L81 54Z"
          fill={enamel}
          stroke="#fff3c2"
          strokeWidth="2"
        />
        <path
          d="M84 55 120 42 156 55Q129 55 87 89Z"
          fill="white"
          opacity=".13"
        />
        {isLevel ? (
          <path
            d="M101 79 120 62 139 79M101 98 120 81 139 98"
            stroke="white"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M101 80 114 93 140 65"
            stroke="white"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  );
}
