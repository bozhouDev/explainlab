import React from 'react';
import { theme } from '../theme';

type ListProps = {
  items?: string[];
  textColor?: string;
  fontSize?: number;
  lineHeight?: number;
  variant?: 'bullet' | 'number' | 'check' | null;
};

const getBullet = (variant: string | null | undefined, index: number): string => {
  switch (variant) {
    case 'number':
      return `${index + 1}.`;
    case 'check':
      return '✓';
    case 'bullet':
    default:
      return '•';
  }
};

export const List: React.FC<ListProps> = ({
  items,
  textColor,
  fontSize,
  lineHeight,
  variant,
}) => {
  const listItems = items ?? [];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 12,
        color: textColor ?? theme.colors.ink,
        fontSize: fontSize ?? 28,
        fontFamily: theme.typography.hand, // Handwritten lists
        fontWeight: 600,
        lineHeight: lineHeight ?? 1.4,
      }}
    >
      {listItems.map((item, index) => (
        <div
          key={index}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <span
            style={{
              flexShrink: 0,
              width: variant === 'number' ? 32 : 24,
              textAlign: 'right',
              color: variant === 'check' ? theme.colors.success : (textColor ?? theme.colors.ink),
              fontWeight: 800, // Thick bullets
            }}
          >
            {getBullet(variant, index)}
          </span>
          <span style={{ flex: 1 }}>{item}</span>
        </div>
      ))}
    </div>
  );
};
