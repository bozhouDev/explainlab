import React from 'react';
import { theme } from '../theme';

type CardProps = {
  fill?: string;
  stroke?: string;
  strokeWidthPx?: number;
  text?: string;
  textColor?: string;
  variant?: 'solid' | 'outline' | 'dashed';
};

export const Card: React.FC<CardProps> = ({
  fill,
  stroke,
  strokeWidthPx,
  text,
  textColor,
  variant = 'solid',
}) => {
  const borderColor = stroke ?? theme.colors.ink;
  const borderWidth = strokeWidthPx ?? theme.tokens.strokeWidth.regular;
  const bg = fill ?? theme.colors.paper;
  const color = textColor ?? theme.colors.ink;

  const isDashed = variant === 'dashed';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
      }}
    >
      {/* Hand-drawn shadow effect */}
      <div
        style={{
          position: 'absolute',
          top: 4,
          left: 4,
          width: '100%',
          height: '100%',
          backgroundColor: borderColor,
          borderRadius: theme.tokens.borderRadius.large,
          opacity: 0.1,
          zIndex: 0,
        }}
      />

      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: bg,
          border: `${borderWidth}px ${isDashed ? 'dashed' : 'solid'} ${borderColor}`,
          borderRadius: theme.tokens.borderRadius.large,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: theme.tokens.spacing.m,
          boxSizing: 'border-box',
          color,
          fontSize: 28,
          fontWeight: 700,
          fontFamily: theme.typography.sans,
          textAlign: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {text ?? ''}
      </div>
    </div>
  );
};
