import type { THeroId } from "@/entities/hero";

/** Портрет и миниатюры используют один рисунок для каждого спутника. */
export function Companion({ id }: { id: THeroId }) {
  return (
    <svg viewBox="0 0 140 140" aria-hidden="true">
      <circle cx="70" cy="70" r="70" fill="#e6f8f1" />
      {id === "NOIR" && (
        <g fill="#24232a">
          <path d="M42 48 33 17 63 36M98 48l9-31-30 19" />
          <path d="M30 51C30 3 110 3 110 51" fill="none" stroke="#f3e5cd" />
          {[34, 106].map((x) => (
            <ellipse
              key={x}
              cx={x}
              cy="52"
              rx="9"
              ry="15"
              fill="#f9e8ce"
              stroke="#655749"
              strokeWidth=".6"
            />
          ))}
          <ellipse cx="70" cy="57" rx="38" ry="32" />
          <path
            d="M38 79Q30 94 37 127H103Q110 94 102 79Z"
            fill="#3a3433"
            stroke="#201b1a"
          />
          <rect
            x="50"
            y="81"
            width="40"
            height="38"
            rx="9"
            fill="#905729"
            stroke="#291f18"
          />
          {[55, 85].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="59" rx="10" ry="11.5" fill="#ffc225" />
              <ellipse cx={x} cy="59" rx="6.5" ry="8" fill="#121015" />
              <circle cx={x - 3} cy="54" r="2.5" fill="white" />
            </g>
          ))}
          <path d="M67 68h6l-3 4Z" fill="#e79b8d" />
        </g>
      )}
      {id === "OWL" && (
        <g strokeWidth=".7">
          <path fill="#8b5936" d="M28 18 58 30 40 40ZM112 18 82 30 100 40Z" />
          <ellipse
            cx="70"
            cy="68"
            rx="40"
            ry="34"
            fill="#b5835c"
            stroke="#66442f"
          />
          <path
            d="M34 85Q70 101 106 85L102 101Q70 113 38 101Z"
            fill="#b6382e"
            stroke="#6d3022"
          />
          {[55, 85].map((x) => (
            <g key={x}>
              <circle cx={x} cy="68" r="13" fill="none" stroke="#e6af26" />
              <circle cx={x} cy="68" r="9" fill="#d97626" stroke="#653819" />
              <circle cx={x} cy="68" r="5" fill="#1e140d" />
              <circle cx={x - 3} cy="64" r="2.4" fill="white" />
            </g>
          ))}
          <path d="M68 68h4M66 72h8l-4 8z" stroke="#795214" fill="#fca312" />
        </g>
      )}
      {id === "ZEFIR" && (
        <g stroke="#536176" strokeWidth=".65">
          <path
            fill="#fbd2be"
            d="M45 35Q36 9 51 12Q54 12 58 17ZM95 35Q104 9 89 12Q86 12 82 17Z"
          />
          <ellipse cx="70" cy="63" rx="37" ry="33" fill="#f1f5f9" />
          <path
            fill="#fbd2be"
            d="M15 53 38 63 28 83Q13 73 15 53ZM125 53 102 63 112 83Q127 73 125 53Z"
          />
          <path d="M70 34l6 9-6 8-6-8Z" fill="#b3e8ff" stroke="#49bcf8" />
          {[55, 85].map((x) => (
            <g key={x}>
              <ellipse
                cx={x}
                cy="63"
                rx="10"
                ry="12"
                fill="#2863eb"
                stroke="#1e3976"
              />
              <circle cx={x - 3} cy="58" r="3" stroke="none" fill="white" />
            </g>
          ))}
          <path d="M65 71q5 5 10 0" fill="none" />
        </g>
      )}
    </svg>
  );
}
