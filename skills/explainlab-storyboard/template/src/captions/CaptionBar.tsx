import type {Caption} from '@remotion/captions';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';

const getCaptionAt = (captions: Caption[], tMs: number): Caption | null => {
  for (const c of captions) {
    if (tMs >= c.startMs && tMs < c.endMs) return c;
  }
  return null;
};

const fontSizeFor = (text: string): number => {
  const len = (text || '').trim().length;
  if (len > 36) return 38;
  if (len > 24) return 42;
  return 46;
};

export const CaptionBar: React.FC<{captions: Caption[]; safeAreaRatio?: number}> = ({
  captions,
  safeAreaRatio,
}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const tMs = (frame / fps) * 1000;

  const current = getCaptionAt(captions, tMs);
  const text = current?.text?.trim() ?? '';

  const fontSize = fontSizeFor(text);
  const safeRatio = safeAreaRatio ?? 0.08;
  const bottomPx = Math.round(height * safeRatio);

  return (
    <AbsoluteFill style={{zIndex: 50, pointerEvents: 'none'}}>
      {!text ? null : (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: bottomPx,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              maxWidth: Math.round(width * 0.92),
              padding: '14px 22px',
              borderRadius: 18,
              backgroundColor: 'rgba(0,0,0,0.55)',
              color: '#ffffff',
              fontSize,
              fontWeight: 700,
              lineHeight: 1.15,
              textAlign: 'center',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontFamily:
                'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", Arial, sans-serif',
            }}
          >
            {text}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
