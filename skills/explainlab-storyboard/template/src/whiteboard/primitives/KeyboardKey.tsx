import React from 'react';
import { theme } from '../theme';

export interface KeyboardKeyProps {
  text?: string;
  fill?: string;
  textColor?: string;
  fontSize?: number;
  variant?: 'single' | 'combo' | null;
}

const KEY_SYMBOLS: Record<string, string> = {
  cmd: '⌘',
  command: '⌘',
  ctrl: '⌃',
  control: '⌃',
  alt: '⌥',
  option: '⌥',
  shift: '⇧',
  enter: '↵',
  return: '↵',
  tab: '⇥',
  backspace: '⌫',
  delete: '⌦',
  escape: 'esc',
  esc: 'esc',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  space: '␣',
};

const renderKey = (key: string, fill: string, textColor: string, fontSize: number) => {
  const displayKey = KEY_SYMBOLS[key.toLowerCase()] || key.toUpperCase();
  const isWide = displayKey.length > 2 || ['⌘', '⌃', '⌥', '⇧'].includes(displayKey);

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: isWide ? 50 : 40,
        height: 40,
        padding: '0 12px',
        backgroundColor: fill,
        border: `2px solid ${theme.colors.ink}`,
        borderRadius: theme.tokens.borderRadius.small,
        // Hand-drawn 3D feel: simple offset shadow
        boxShadow: `2px 2px 0 ${theme.colors.ink}`,
        color: textColor,
        fontSize,
        fontFamily: theme.typography.mono, // Keys look good with mono or hand
        fontWeight: 600,
        transform: 'translate(-1px, -1px)', // Slight lift
      }}
    >
      {displayKey}
    </div>
  );
};

export const KeyboardKey: React.FC<KeyboardKeyProps> = ({
  text = '',
  fill = '#f3f4f6', // Keep light gray for keys usually
  textColor = theme.colors.ink,
  fontSize = 18,
  variant = 'single',
}) => {
  const keys = text.split('+').map(k => k.trim());

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      }}
    >
      {keys.map((key, i) => (
        <React.Fragment key={i}>
          {renderKey(key, fill, textColor, fontSize)}
          {i < keys.length - 1 && (
            <span style={{
              color: theme.colors.ink,
              fontSize: fontSize * 0.9,
              fontFamily: theme.typography.hand,
              fontWeight: 'bold'
            }}>+</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
