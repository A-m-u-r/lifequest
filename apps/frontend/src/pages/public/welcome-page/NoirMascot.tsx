import { useEffect, useId, useRef } from "react";
import noir from "./noir.jpg";
import css from "./WelcomePage.module.css";

export function NoirMascot() {
  const portrait = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const svg = portrait.current;
    if (!svg) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function reset() {
      svg?.style.removeProperty("--gaze");
    }

    function follow(event: PointerEvent) {
      if (!svg || reducedMotion.matches || event.pointerType === "touch")
        return;
      const { left, top, width, height } = svg.getBoundingClientRect();
      if (!width) return;

      // При центральной обрезке портрета глаза на 92 единицы выше центра.
      const dx = event.clientX - (left + width / 2);
      const dy = event.clientY - (top + height / 2 - (92 * width) / 2048);
      const distance = Math.hypot(dx, dy, 110);
      svg.style.setProperty(
        "--gaze",
        `translate(${(28 * dx) / distance}px, ${(21 * dy) / distance}px)`,
      );
    }

    window.addEventListener("pointermove", follow);
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    reducedMotion.addEventListener("change", reset);
    return () => {
      window.removeEventListener("pointermove", follow);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      reducedMotion.removeEventListener("change", reset);
    };
  }, []);

  return (
    <svg
      ref={portrait}
      className={css.mascotImage}
      viewBox="0 0 2048 2048"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <image href={noir} width="2048" height="2048" />
      <defs>
        <linearGradient id={id + "-iris"} x2="0" y2="1">
          <stop stopColor="#df762e" />
          <stop offset=".5" stopColor="#ffa340" />
          <stop offset="1" stopColor="#ffbe65" />
        </linearGradient>
        <linearGradient id={id + "-pupil"} x2="0" y2="1">
          <stop stopColor="#1d090a" />
          <stop offset=".45" stopColor="#351109" />
          <stop offset="1" stopColor="#8b360d" />
        </linearGradient>
      </defs>
      {[806, 1242].map((x) => (
        <g key={x} transform={`translate(${x} 932)`}>
          <ellipse
            rx="119"
            ry="121"
            fill={`url(#${id}-iris)`}
            stroke="#210d0d"
            strokeWidth="9"
          />
          <g className={css.pupil}>
            <ellipse rx="86" ry="94" fill={`url(#${id}-pupil)`} />
            <ellipse cx="-39" cy="-48" rx="22" ry="24" fill="white" />
            <circle cx="49" cy="43" r="10" fill="#ffdda8" />
          </g>
        </g>
      ))}
    </svg>
  );
}
