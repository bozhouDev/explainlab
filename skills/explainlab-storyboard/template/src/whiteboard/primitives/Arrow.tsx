import React from 'react';
import { theme } from '../theme';

type ArrowProps = {
  stroke?: string;
  strokeWidthPx?: number;
};

export const Arrow: React.FC<ArrowProps> = ({ stroke, strokeWidthPx }) => {
  const strokeColor = stroke ?? theme.colors.ink;
  const strokeWidth = strokeWidthPx ?? theme.tokens.strokeWidth.bold; // Arrows look better bold

  return (
    <svg viewBox="0 0 100 30" width="100%" height="100%">
      <line
        x1="6"
        y1="15"
        x2="80"
        y2="15"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        d="M78 6 L94 15 L78 24"
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
