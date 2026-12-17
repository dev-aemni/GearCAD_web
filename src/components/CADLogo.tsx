import React from 'react';

interface CADLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  monochrome?: boolean;
}

export const CADLogo: React.FC<CADLogoProps> = ({
  className = '',
  size = 'md',
}) => {
  const height = size === 'sm' ? 24 : size === 'lg' ? 44 : 32;

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <svg
        height={height}
        viewBox="0 0 460 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-auto max-h-full"
      >
        {/* "Gear" Text */}
        <text
          x="12"
          y="84"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="72"
          fontWeight="600"
          letterSpacing="-1.5px"
          fill="#111827"
        >
          Gear
        </text>

        {/* Central 8-Tooth CAD Gear */}
        <g transform="translate(230, 60)">
          {/* Gear body */}
          <path
            d="
              M -14 -38 L 14 -38 L 16 -26 A 30 30 0 0 1 26 -16 L 38 -14 L 38 14 L 26 16 A 30 30 0 0 1 16 26 L 14 38 L -14 38 L -16 26 A 30 30 0 0 1 -26 16 L -38 14 L -38 -14 L -26 -16 A 30 30 0 0 1 -16 -26 Z
            "
            fill="#111827"
          />
          {/* Central Bore */}
          <circle cx="0" cy="0" r="14" fill="#E6E8EA" />
        </g>

        {/* Stylized Pixel CAD Typography: "CAD" */}
        <g transform="translate(285, 22)">
          {/* 'C' Letter */}
          <path
            d="
              M 0 10 L 36 10 L 36 28 L 18 28 L 18 48 L 36 48 L 36 66 L 0 66 Z
            "
            fill="#111827"
          />

          {/* Colon / Division marks between C and A */}
          <rect x="42" y="24" width="8" height="8" rx="1" fill="#111827" />
          <rect x="42" y="44" width="8" height="8" rx="1" fill="#111827" />

          {/* 'A' Letter */}
          <path
            d="
              M 58 10 L 96 10 L 96 66 L 78 66 L 78 48 L 76 48 L 76 30 L 78 30 L 78 24 L 76 24 L 76 66 L 58 66 Z
              M 72 26 A 4 4 0 1 0 82 26 A 4 4 0 1 0 72 26
            "
            fill="#111827"
          />

          {/* 'D' Letter */}
          <path
            d="
              M 104 10 L 132 10 Q 146 10 146 24 L 146 52 Q 146 66 132 66 L 104 66 Z
              M 120 26 L 128 26 Q 132 26 132 32 L 132 44 Q 132 50 128 50 L 120 50 Z
            "
            fill="#111827"
          />
        </g>
      </svg>
    </div>
  );
};
