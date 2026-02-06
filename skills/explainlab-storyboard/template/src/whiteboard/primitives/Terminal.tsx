import React from 'react';
import { theme } from '../theme';

export interface TerminalProps {
  text?: string;
  title?: string;
  fill?: string;
  textColor?: string;
  fontSize?: number;
  promptColor?: string;
  prompt?: string;
}

export const Terminal: React.FC<TerminalProps> = ({
  text = '',
  title = 'Terminal',
  fill,
  textColor = '#d4d4d4',
  fontSize = 16,
  promptColor = '#16a34a',
}) => {
  const lines = text.split('\n');
  const bg = fill ?? theme.colors.paperDark;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: theme.tokens.borderRadius.medium,
        overflow: 'hidden',
        // Sketchy border via box-shadow hack or actual border
        border: `2px solid ${theme.colors.ink}`,
        boxShadow: `4px 4px 0px ${theme.colors.ink}44`,
        backgroundColor: bg,
      }}
    >
      {/* Title bar */}
      <div
        style={{
          backgroundColor: theme.colors.ink, // Dark title bar
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          borderBottom: `2px solid ${theme.colors.ink}`,
        }}
      >
        {/* Hand-drawn Traffic lights */}
        <div style={{ display: 'flex', gap: 6 }}>
          {['#ff5f56', '#ffbd2e', '#27ca3f'].map((c, i) => (
            <div
              key={i}
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%', // Could be more irregular
                backgroundColor: c,
                border: '1px solid rgba(0,0,0,0.2)',
              }}
            />
          ))}
        </div>

        {/* Title */}
        <div
          style={{
            flex: 1,
            textAlign: 'center',
            color: '#e5e7eb',
            fontSize: 14,
            fontFamily: theme.typography.mono,
            fontWeight: 600,
          }}
        >
          {title}
        </div>
        <div style={{ width: 52 }} /> {/* Spacer for symmetry */}
      </div>

      {/* Content */}
      <div
        style={{
          flex: 1,
          padding: '16px 20px',
          fontFamily: theme.typography.mono,
          fontSize,
          color: textColor,
          lineHeight: 1.6,
          overflow: 'hidden',
        }}
      >
        {lines.map((line, i) => (
          <div key={i} style={{ display: 'flex', gap: 8 }}>
            {line.startsWith('#') ? (
              // Comment line
              <span style={{ color: '#6b7280', fontStyle: 'italic' }}>{line}</span>
            ) : line.startsWith('$') || line.startsWith('>') ? (
              // Command line with prompt
              <>
                <span style={{ color: promptColor }}>{line.charAt(0)}</span>
                <span>{line.slice(1).trim()}</span>
              </>
            ) : line.trim() === '' ? (
              // Empty line
              <span>&nbsp;</span>
            ) : (
              // Output line
              <span>{line}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
