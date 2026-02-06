import React from 'react';
import { theme } from '../theme';

type CodeBlockProps = {
  text?: string;
  language?: string;
  fill?: string;
  textColor?: string;
  fontSize?: number;
};

export const CodeBlock: React.FC<CodeBlockProps> = ({
  text,
  language,
  fill,
  textColor,
  fontSize,
}) => {
  const bg = fill ?? theme.colors.paperDark;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: bg,
        borderRadius: theme.tokens.borderRadius.medium,
        padding: 0, // Reset padding because we have a title bar now
        boxSizing: 'border-box',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
      }}
    >
      {/* Hand-drawn Window Controls */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        {['#ef4444', '#eab308', '#22c55e'].map((c, i) => (
          <div
            key={i}
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: 'transparent',
              border: `2px solid ${c}`,
              // Make them look like imperfect circles
              transform: `rotate(${i * 10 - 10}deg) scale(${0.8 + i * 0.1})`,
            }}
          />
        ))}

        {language && (
          <div
            style={{
              marginLeft: 'auto',
              color: '#6b7280',
              fontSize: 12,
              fontFamily: theme.typography.mono,
            }}
          >
            {language}
          </div>
        )}
      </div>

      <pre
        style={{
          margin: 0,
          flex: 1,
          padding: 16,
          color: textColor ?? '#d4d4d4',
          fontSize: fontSize ?? 18,
          fontFamily: theme.typography.mono,
          lineHeight: 1.5,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          overflow: 'auto',
        }}
      >
        {text ?? ''}
      </pre>
    </div>
  );
};
