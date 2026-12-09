import React from "react";

interface BrandMarkProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

/**
 * RON-SHO Brand Logo SVG (36x36 viewBox):
 * Two symmetrical circular arcs with clean gaps at 12 o'clock and 6 o'clock
 * (stroke #F3EEDF, strokeWidth 2.4), center dot (r=3.2), and a Signal Orange (#FF790F)
 * triangle at 12 o'clock.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 36,
  showWordmark = false,
  className = "",
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Right symmetrical arc with gaps at 12 o'clock and 6 o'clock */}
        <path
          d="M 23.7 6.32 A 13 13 0 0 1 23.7 29.68"
          stroke="#F3EEDF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Left symmetrical arc with gaps at 12 o'clock and 6 o'clock */}
        <path
          d="M 12.3 29.68 A 13 13 0 0 1 12.3 6.32"
          stroke="#F3EEDF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Center dot */}
        <circle cx="18" cy="18" r="3.2" fill="#F3EEDF" />
        {/* Signal Orange triangle at 12 o'clock */}
        <polygon points="18,2.2 21.1,7.8 14.9,7.8" fill="#FF790F" />
      </svg>

      {showWordmark && (
        <span className="font-display text-[13px] font-bold tracking-[0.12em] text-[#F3EEDF] whitespace-nowrap shrink-0">
          RON-SHO WORKSPACE
        </span>
      )}
    </div>
  );
};
