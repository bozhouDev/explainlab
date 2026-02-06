import type {CSSProperties} from 'react';
import type {StoryPosition, StorySize} from '../schema';

// 画布尺寸
const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;

const normalizeAnchor = (anchor: StoryPosition['anchor']): StoryPosition['anchor'] => {
  switch (anchor) {
    case 'top-left':
      return 'topLeft';
    case 'top-center':
      return 'topCenter';
    case 'top-right':
      return 'topRight';
    case 'center-left':
      return 'centerLeft';
    case 'center-right':
      return 'centerRight';
    case 'bottom-left':
      return 'bottomLeft';
    case 'bottom-center':
      return 'bottomCenter';
    case 'bottom-right':
      return 'bottomRight';
    default:
      return anchor;
  }
};

const anchorToFactor = (anchor: StoryPosition['anchor']): {ax: number; ay: number} => {
  const norm = normalizeAnchor(anchor);
  switch (norm) {
    case 'topLeft':
      return {ax: 0, ay: 0};
    case 'topCenter':
      return {ax: 0.5, ay: 0};
    case 'topRight':
      return {ax: 1, ay: 0};
    case 'centerLeft':
      return {ax: 0, ay: 0.5};
    case 'center':
      return {ax: 0.5, ay: 0.5};
    case 'centerRight':
      return {ax: 1, ay: 0.5};
    case 'bottomLeft':
      return {ax: 0, ay: 1};
    case 'bottomCenter':
      return {ax: 0.5, ay: 1};
    case 'bottomRight':
      return {ax: 1, ay: 1};
    default:
      return {ax: 0.5, ay: 0.5};
  }
};

export const anchorToStyle = (position: StoryPosition, size: StorySize): CSSProperties => {
  const {ax, ay} = anchorToFactor(position.anchor);

  // 将比例值 (0-1) 转换为像素值
  const widthPx = size.w * CANVAS_WIDTH;
  const heightPx = size.h * CANVAS_HEIGHT;
  const xPx = position.x * CANVAS_WIDTH;
  const yPx = position.y * CANVAS_HEIGHT;

  return {
    position: 'absolute',
    left: Math.round(xPx - ax * widthPx),
    top: Math.round(yPx - ay * heightPx),
    width: Math.round(widthPx),
    height: Math.round(heightPx),
  };
};
