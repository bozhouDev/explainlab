export type Timeline = {
  meta: {
    fps: number;
    bufferSeconds?: number;
    captionTiming?: 'timeline' | 'tts';
    captionSafeAreaRatio?: number;
    totalSeconds: number;
    totalFrames: number;
    maxTotalSeconds?: number;
    warnings?: string[];
  };
  scenes: TimelineScene[];
};

export type TimelineScene = {
  id: string;
  title: string;
  audio: string;
  ttsSeconds: number;
  bufferSeconds: number;
  durationSeconds: number;
  durationInFrames: number;
  startSeconds: number;
  endSeconds: number;
  startFrame: number;
  endFrame: number;
};

export type Anchor =
  | 'topLeft'
  | 'topCenter'
  | 'topRight'
  | 'centerLeft'
  | 'center'
  | 'centerRight'
  | 'bottomLeft'
  | 'bottomCenter'
  | 'bottomRight'
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center-left'
  | 'center-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type StoryPosition = {
  anchor: Anchor;
  x: number;
  y: number;
};

export type StorySize = {
  w: number;
  h: number;
};

export type ScriptLayer = {
  nodeId: string;
  component:
    | 'Background'
    | 'Icon'
    | 'Arrow'
    | 'Card'
    | 'Text'
    | 'CodeBlock'
    | 'List'
    | 'Table'
    | 'ChatBubble'
    | 'Terminal'
    | 'KeyboardKey'
    | string;
  description?: string;
  position: StoryPosition;
  size: StorySize;
  style?: {
    fill?: string;
    stroke?: string;
    strokeWidthPx?: number;
    textColor?: string;
    fontSize?: number;
    fontWeight?: number | string;
    textAlign?: 'left' | 'center' | 'right';
    lineHeight?: number;
    // Table 专用
    headerFill?: string;
    headerTextColor?: string;
    // ChatBubble 专用
    avatarColor?: string;
    // Terminal 专用
    promptColor?: string;
  };
  variant?: string | null;
  reveal?: 'start' | 'A' | 'B' | string | null;
  // 文本内容（用于 Card, Text, CodeBlock, ChatBubble, Terminal, KeyboardKey）
  text?: string;
  // 列表项（用于 List 组件）
  items?: string[];
  // 代码语言（用于 CodeBlock）
  language?: string;
  // Table 专用
  headers?: string[];
  rows?: string[][];
  // ChatBubble 专用
  avatarText?: string;
  // Terminal 专用
  prompt?: string;
};

export type StoryElement = {
  id: string;
  text: string;
  position?: StoryPosition;
  size?: StorySize;
  style?: {
    fill?: string;
    stroke?: string;
    textColor?: string;
    fontSize?: number;
    fontWeight?: number | string;
  };
};

export type ScriptScene = {
  id: string;
  title: string;
  timing?: {
    targetSecondsMin?: number;
    targetSecondsMax?: number;
    ttsSeconds?: number;
  };
  voiceoverLines?: string[];
  onScreenText?: string[];
  layoutNotes?: string;
  revealPhases?: {
    unit?: 'ratio';
    range?: [number, number];
    start?: [number, number];
    A?: [number, number];
    B?: [number, number];
  };
  layers: ScriptLayer[];
  animations?: unknown[];
  transitionIn?: unknown;
  transitionOut?: unknown;
};
