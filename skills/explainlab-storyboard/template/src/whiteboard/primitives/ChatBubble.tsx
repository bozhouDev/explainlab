import React from 'react';
import { theme } from '../theme';

export interface ChatBubbleProps {
  text?: string;
  fill?: string;
  textColor?: string;
  fontSize?: number;
  variant?: 'left' | 'right' | null;
  avatarColor?: string;
  avatarText?: string;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  text = '',
  fill,
  textColor,
  fontSize = 20,
  variant = 'left',
  avatarColor = '#6b7280',
  avatarText = '',
}) => {
  const isRight = variant === 'right';
  const avatarSize = 40;

  const bg = fill ?? (isRight ? theme.colors.paper : theme.colors.paper); // Or maybe highlight for right?
  const stroke = theme.colors.ink;
  const strokeGap = isRight ? '#3b82f6' : '#2aabee'; // Use input colors or defaults if needed, but let's stick to theme

  // Using a simpler approach: rounded div with a "tail" using pseudo-element equivalent (SVG)
  // To simulate hand-drawn, we can use an SVG path

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: isRight ? 'row-reverse' : 'row',
        alignItems: 'flex-start',
        gap: 12,
        fontFamily: theme.typography.hand, // Hand font for chat!
      }}
    >
      {/* Avatar */}
      {avatarText && (
        <div
          style={{
            width: avatarSize,
            height: avatarSize,
            borderRadius: '50%',
            backgroundColor: avatarColor,
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 600,
            flexShrink: 0,
            border: `2px solid ${theme.colors.ink}`,
          }}
        >
          {avatarText.slice(0, 2)}
        </div>
      )}

      {/* Irregular Bubble */}
      <div
        style={{
          position: 'relative',
          maxWidth: '85%',
        }}
      >
        <div
          style={{
            backgroundColor: bg,
            color: textColor ?? theme.colors.ink,
            padding: '12px 18px',
            borderRadius: '255px 15px 225px 15px / 15px 225px 15px 255px', // Organic blob radius
            border: `2px solid ${theme.colors.ink}`,
            fontSize,
            fontWeight: 500,
            lineHeight: 1.4,
            wordBreak: 'break-word',
            boxShadow: isRight ? `-2px 2px 0px ${theme.colors.ink}` : `2px 2px 0px ${theme.colors.ink}`,
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};
