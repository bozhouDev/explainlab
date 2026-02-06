import {AbsoluteFill, useCurrentFrame} from 'remotion';

const pseudoRandom = (seed: number): number => {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const jitter = (seed: number, amplitude = 1.4): number => {
  return (pseudoRandom(seed) - 0.5) * 2 * amplitude;
};

export const BackgroundGrid: React.FC<{width: number; height: number}> = ({width, height}) => {
  const frame = useCurrentFrame();
  const boilStep = Math.floor(frame / 3);
  const gridSize = 80;
  const bleed = 140;
  const paperColor = '#f5f5f5';
  const pencilColor = '#e1e1e1';

  const svgWidth = width + bleed * 2;
  const svgHeight = height + bleed * 2;
  const cols = Math.ceil(svgWidth / gridSize);
  const rows = Math.ceil(svgHeight / gridSize);
  const originX = -bleed;
  const originY = -bleed;

  return (
    <AbsoluteFill
      style={{
        width,
        height,
        backgroundColor: paperColor,
        backgroundImage:
          'linear-gradient(180deg, rgba(255,255,255,0.6) 0%, rgba(0,0,0,0.03) 100%)',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <AbsoluteFill
        style={{
          opacity: 0.07,
          mixBlendMode: 'multiply',
        }}
      >
        <svg width="100%" height="100%" style={{display: 'block'}}>
          <filter id="paper-noise">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.8"
              numOctaves="1"
              seed={3}
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#paper-noise)" />
        </svg>
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          perspective: 1200,
          transformStyle: 'preserve-3d',
        }}
      >
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          style={{
            position: 'absolute',
            left: originX,
            top: originY,
            transformOrigin: '50% 50%',
            transform: 'translateY(24px) rotateX(8deg) rotateZ(-1.2deg) scale(1.05)',
          }}
        >
          {Array.from({length: cols + 1}).map((_, i) => {
            const boilSeed = i * 17.3 + boilStep * 9.1;
            const x = originX + i * gridSize + jitter(boilSeed);
            const strokeWidth = 0.6 + pseudoRandom(boilSeed + 1.7) * 0.8;
            return (
              <line
                key={`v-${i}`}
                x1={x}
                y1={originY}
                x2={x}
                y2={originY + svgHeight}
                stroke={pencilColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
            );
          })}
          {Array.from({length: rows + 1}).map((_, i) => {
            const boilSeed = i * 19.1 + boilStep * 8.4;
            const y = originY + i * gridSize + jitter(boilSeed);
            const strokeWidth = 0.6 + pseudoRandom(boilSeed + 2.3) * 0.8;
            return (
              <line
                key={`h-${i}`}
                x1={originX}
                y1={y}
                x2={originX + svgWidth}
                y2={y}
                stroke={pencilColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.18) 100%)',
          mixBlendMode: 'multiply',
        }}
      />
    </AbsoluteFill>
  );
};
