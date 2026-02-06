import React from 'react';
import { Img, staticFile } from 'remotion';
import { theme } from '../theme';

type IconProps = {
  variant?: string | null;
  fill?: string;
  stroke?: string;
  strokeWidthPx?: number;
};

export const Icon: React.FC<IconProps> = ({ variant }) => {
  if (!variant) {
    // 无 variant 时显示占位符圆
    return (
      <svg viewBox="0 0 100 100" width="100%" height="100%">
        <circle
          cx="50"
          cy="50"
          r="30"
          fill="none"
          stroke={theme.colors.ink}
          strokeWidth={theme.tokens.strokeWidth.regular}
          strokeDasharray="8 4"
        />
      </svg>
    );
  }

  const svgPath = staticFile(`assets/svg/${variant}.svg`);

  return (
    <Img
      src={svgPath}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
      }}
    />
  );
};
