export const theme = {
  colors: {
    ink: '#1f2937', // Common stroke color
    paper: '#ffffff', // Card background
    paperDark: '#1e1e1e', // Code block background
    pencil: '#e1e1e1', // Grid lines
    highlight: '#fde047', // Yellow accent
    success: '#10b981', // Green accent
    error: '#ef4444', // Red accent
    primaryFill: '#3b82f6', // Default blue fill
  },
  typography: {
    hand: '"Patrick Hand", "Kalam", "Virgil", "Segoe Print", "Bradley Hand", cursive',
    sans: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", Arial, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
  },
  tokens: {
    strokeWidth: {
      thin: 2,
      regular: 3,
      bold: 4,
    },
    borderRadius: {
      small: 4,
      medium: 8,
      large: 16,
      round: 9999,
    },
    spacing: {
      xs: 4,
      s: 8,
      m: 12,
      l: 16,
      xl: 24,
    },
  },
} as const;

export type Theme = typeof theme;
