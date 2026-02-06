import type {CSSProperties} from 'react';
import {parseDescriptionText} from '../parseDescription';
import type {StoryElement} from '../../schema';

const rotationFor = (elementId: string): number => {
  const n = Number.parseInt(elementId.replace(/\D/g, ''), 10);
  if (!Number.isFinite(n)) return 0;
  const r = (n % 5) - 2;
  return r * 1.2;
};

export const StickyNote: React.FC<{element: StoryElement; style?: CSSProperties}> = ({
  element,
  style,
}) => {
  const text = parseDescriptionText(element.description);
  const rotate = rotationFor(element.elementId);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        border: `${element.style.strokeWidthPx}px solid ${element.style.stroke}`,
        backgroundColor: element.style.fill,
        boxSizing: 'border-box',
        padding: 22,
        color: element.style.textColor,
        fontSize: 38,
        fontWeight: 750,
        lineHeight: 1.2,
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", Arial, sans-serif',
        transform: `rotate(${rotate}deg)`,
        ...style,
      }}
    >
      <span style={{whiteSpace: 'pre-wrap'}}>{text}</span>
    </div>
  );
};
