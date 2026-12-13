import type { SVGProps } from "react";

export interface LqCatIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

/** Кот-герой LifeQuest: лицо для шапки и логотипа. */
export function LqCatIcon({ size = 24, ...rest }: LqCatIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
      {...rest}
    >
      {/* Уши */}
      <path d="M4.5 9.5 3.8 3.6l5.4 2.9" />
      <path d="M19.5 9.5l.7-5.9-5.4 2.9" />
      {/* Голова */}
      <path d="M12 4.2c-4.6 0-8 3.4-8 8.1 0 4.9 3.6 7.9 8 7.9s8-3 8-7.9c0-4.7-3.4-8.1-8-8.1Z" />
      {/* Глаза */}
      <circle cx="8.8" cy="11.6" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="15.2" cy="11.6" r="0.6" fill="currentColor" stroke="none" />
      {/* Нос и рот */}
      <path d="M11.2 14.4h1.6l-.8 1.1Z" fill="currentColor" strokeWidth="1" />
      <path d="M12 15.5v1.1" />
      <path d="M10.3 16.9c.5.5 1.1.7 1.7.7s1.2-.2 1.7-.7" />
      {/* Усы */}
      <path d="M2.5 12.6l3.4.6" />
      <path d="M2.9 15.4l3.1-.6" />
      <path d="M21.5 12.6l-3.4.6" />
      <path d="M21.1 15.4l-3.1-.6" />
    </svg>
  );
}
