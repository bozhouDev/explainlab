import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ScriptLayer, ScriptScene} from '../schema';
import {BackgroundGrid} from '../whiteboard/BackgroundGrid';
import {anchorToStyle} from '../whiteboard/anchorToStyle';
import {Arrow} from '../whiteboard/primitives/Arrow';
import {Card} from '../whiteboard/primitives/Card';
import {ChatBubble} from '../whiteboard/primitives/ChatBubble';
import {CodeBlock} from '../whiteboard/primitives/CodeBlock';
import {Icon} from '../whiteboard/primitives/Icon';
import {KeyboardKey} from '../whiteboard/primitives/KeyboardKey';
import {List} from '../whiteboard/primitives/List';
import {Table} from '../whiteboard/primitives/Table';
import {Terminal} from '../whiteboard/primitives/Terminal';
import {Text} from '../whiteboard/primitives/Text';

const getRevealStartRatio = (scene: ScriptScene, reveal: string | null | undefined): number => {
  const phases = scene.revealPhases;
  const r = (reveal ?? 'start') as 'start' | 'A' | 'B';
  const range = (phases && phases[r]) || (r === 'A' ? [0.2, 0.6] : r === 'B' ? [0.6, 1] : [0, 0.2]);
  return range[0] ?? 0;
};

const renderLayer = (layer: ScriptLayer): React.ReactNode => {
  const fill = layer.style?.fill;
  const stroke = layer.style?.stroke;
  const strokeWidthPx = layer.style?.strokeWidthPx;
  const textColor = layer.style?.textColor;
  const fontSize = layer.style?.fontSize;
  const fontWeight = layer.style?.fontWeight;
  const textAlign = layer.style?.textAlign;
  const lineHeight = layer.style?.lineHeight;

  switch (layer.component) {
    case 'Background':
      return null;
    case 'Icon':
      return <Icon variant={layer.variant} fill={fill} stroke={stroke} strokeWidthPx={strokeWidthPx} />;
    case 'Arrow':
      return <Arrow stroke={stroke} strokeWidthPx={strokeWidthPx} />;
    case 'Card':
      return (
        <Card
          fill={fill}
          stroke={stroke}
          strokeWidthPx={strokeWidthPx}
          textColor={textColor}
          text={layer.text}
        />
      );
    case 'Text':
      return (
        <Text
          text={layer.text}
          textColor={textColor}
          fontSize={fontSize}
          fontWeight={fontWeight}
          textAlign={textAlign}
          lineHeight={lineHeight}
        />
      );
    case 'CodeBlock':
      return (
        <CodeBlock
          text={layer.text}
          language={layer.language}
          fill={fill}
          textColor={textColor}
          fontSize={fontSize}
        />
      );
    case 'List':
      return (
        <List
          items={layer.items}
          textColor={textColor}
          fontSize={fontSize}
          lineHeight={lineHeight}
          variant={layer.variant as 'bullet' | 'number' | 'check' | null}
        />
      );
    case 'Table':
      return (
        <Table
          headers={layer.headers}
          rows={layer.rows}
          fill={fill}
          headerFill={layer.style?.headerFill}
          stroke={stroke}
          textColor={textColor}
          headerTextColor={layer.style?.headerTextColor}
          fontSize={fontSize}
        />
      );
    case 'ChatBubble':
      return (
        <ChatBubble
          text={layer.text}
          fill={fill}
          textColor={textColor}
          fontSize={fontSize}
          variant={layer.variant as 'left' | 'right' | null}
          avatarColor={layer.style?.avatarColor}
          avatarText={layer.avatarText}
        />
      );
    case 'Terminal':
      return (
        <Terminal
          text={layer.text}
          title={layer.description}
          fill={fill}
          textColor={textColor}
          fontSize={fontSize}
          promptColor={layer.style?.promptColor}
          prompt={layer.prompt}
        />
      );
    case 'KeyboardKey':
      return (
        <KeyboardKey
          text={layer.text}
          fill={fill}
          textColor={textColor}
          fontSize={fontSize}
          variant={layer.variant as 'single' | 'combo' | null}
        />
      );
    default:
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            border: '2px dashed #9ca3af',
            color: '#6b7280',
            fontSize: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {layer.component}
        </div>
      );
  }
};

export const SceneFromScript: React.FC<{scene: ScriptScene; durationInFrames: number}> = ({
  scene,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  return (
    <AbsoluteFill>
      <BackgroundGrid width={width} height={height} />
      {scene.layers.map((layer) => {
        if (layer.component === 'Background') return null;
        const baseStyle = anchorToStyle(layer.position, layer.size);
        const revealStartRatio = getRevealStartRatio(scene, layer.reveal ?? undefined);
        const revealStartFrame = Math.round(durationInFrames * revealStartRatio);
        const fadeFrames = Math.max(6, Math.round(durationInFrames * 0.06));
        const opacity = interpolate(
          frame,
          [revealStartFrame, revealStartFrame + fadeFrames],
          [0, 1],
          {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
        );

        const style: React.CSSProperties = {
          ...baseStyle,
          opacity,
        };

        return (
          <div key={layer.nodeId} style={style}>
            {renderLayer(layer)}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
