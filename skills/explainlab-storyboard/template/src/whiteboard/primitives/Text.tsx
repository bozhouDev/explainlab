import React from 'react';
import {theme} from '../theme';

type TextProps = {
  text?: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: number | string;
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
  fontFamily?: 'sans' | 'hand' | 'mono';
};

export const Text: React.FC<TextProps> = ({
  text,
  textColor,
  fontSize,
  fontWeight,
  textAlign = 'center',
  lineHeight,
  fontFamily = 'hand',
}) => {
  const getFont = () => {
    switch (fontFamily) {
      case 'mono':
        return theme.typography.mono;
      case 'sans':
        return theme.typography.sans;
      case 'hand':
      default:
        return theme.typography.hand;
    }
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent:
          textAlign === 'center' ? 'center' : textAlign === 'right' ? 'flex-end' : 'flex-start',
        color: textColor ?? theme.colors.ink,
        fontSize: fontSize ?? 32,
        fontFamily: getFont(),
        fontWeight: fontWeight ?? 600,
        lineHeight: lineHeight ?? 1.4,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {text ?? ''}
    </div>
  );
};
