import type {CSSProperties} from 'react';
import {parseDescriptionText} from '../parseDescription';
import type {StoryElement} from '../../schema';

export const TitleText: React.FC<{element: StoryElement; style?: CSSProperties}> = ({element, style}) => {
  const text = parseDescriptionText(element.description);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        color: element.style.textColor,
        fontSize: 74,
        fontWeight: 900,
        lineHeight: 1.05,
        letterSpacing: 0.5,
        textAlign: 'center',
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", Arial, sans-serif',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        ...style,
      }}
    >
      {text}
    </div>
  );
};
