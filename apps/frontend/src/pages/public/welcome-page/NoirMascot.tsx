import { useEffect, useId, useRef } from "react";
import { noir } from "@/entities/mascot";
import css from "./WelcomePage.module.css";

const PORTRAIT_SIZE = 1024;
const EYES = [
  { x: 403, y: 466 },
  { x: 621, y: 466 },
];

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

      // Глаза чуть выше центра кадра; смещение зрачков ограничено.
      const dx = event.clientX - (left + width / 2);
      const dy = event.clientY - (top + height / 2 - (70 * width) / PORTRAIT_SIZE);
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
      viewBox="0 0 1024 1024"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <image href={noir} width={PORTRAIT_SIZE} height={PORTRAIT_SIZE} />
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
      {EYES.map(({ x, y }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse
            rx="60"
            ry="61"
            fill={`url(#${id}-iris)`}
            stroke="#210d0d"
            strokeWidth="5"
          />
          <g className={css.pupil}>
            <ellipse rx="43" ry="47" fill={`url(#${id}-pupil)`} />
            <ellipse cx="-20" cy="-24" rx="11" ry="12" fill="white" />
            <circle cx="25" cy="22" r="5" fill="#ffdda8" />
          </g>
        </g>
      ))}
    </svg>
  );
}