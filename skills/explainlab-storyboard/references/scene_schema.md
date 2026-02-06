# scene.json Schema (ExplainLab)

## Location
`public/scripts/scene-XX/scene.json`

Example:
`public/scripts/scene-01/scene.json`

## Required Fields
- `id` (string): two-digit scene id, e.g. "01"
- `title` (string): scene title
- `timing` (object):
  - `targetSecondsMin` (number)
  - `targetSecondsMax` (number)
  - `ttsSeconds` (number|null)
- `voiceoverLines` (string[]): narration lines
- `onScreenText` (string[]): key on-screen text (0-2 lines)
- `layoutNotes` (string): layout notes for humans
- `components` (array): optional component list for the scene
- `assets` (array): optional assets list
- `layers` (array): visual elements
- `revealPhases` (object, optional): 元素出现时间配置，**必须是数组格式 `[起始比例, 结束比例]`**
- `animations` (array): animation timeline (optional)
- `transitionIn` / `transitionOut` (object|null)

## Layer Structure
Each `layers[]` item:
- `nodeId` (string): stable id like `e1`
- `component` (string): `Background` | `Icon` | `Arrow` | `Card` | `Text` | `CodeBlock` | `List` | `Table` | `ChatBubble` | `Terminal` | `KeyboardKey`
- `description` (string): human text, used for layout labels
- `position` (object): `anchor`, `x`, `y` (ratio 0-1)
- `size` (object): `w`, `h` (ratio 0-1)
- `style` (object):
  - `fill` (string): background color
  - `stroke` (string): border color
  - `strokeWidthPx` (number): border width
  - `textColor` (string): text color
  - `fontSize` (number): font size in px (for Text, CodeBlock, List)
  - `fontWeight` (number|string): font weight (for Text)
  - `textAlign` ('left'|'center'|'right'): text alignment (for Text)
  - `lineHeight` (number): line height ratio (for Text, List)
- `variant` (string|null): variant type
  - Icon variants: `question` | `robot` | `paperPlane` | `shield` | `magnifier` | `toolbox` | `sort` | `pen` | `chatWindow` | `discord` | 或自定义（自动从 `public/assets/svg/{variant}.svg` 加载）
  - List variants: `bullet` | `number` | `check`
  - Set to `null` for other component types
- `reveal` (string): when this element appears
  - `start`: appears at scene start
  - `A`: appears at first keypoint (beatA)
  - `B`: appears at second keypoint (beatB)
- `text` (string): text content (for Card, Text, CodeBlock)
- `items` (string[]): list items (for List)
- `language` (string): code language label (for CodeBlock)

## Component Types

### Icon
SVG 图标，内置多种 variant，也支持自定义 SVG。
```json
{
  "component": "Icon",
  "variant": "robot",
  "style": { "fill": "#2aabee" }
}
```

### Text
纯文字展示，支持多行。
```json
{
  "component": "Text",
  "text": "这是标题文字",
  "style": { "fontSize": 48, "fontWeight": 700, "textColor": "#1f2937" }
}
```

### Card
带边框的卡片，可包含文字。
```json
{
  "component": "Card",
  "text": "卡片内容",
  "style": { "fill": "#ffffff", "stroke": "#e5e7eb", "textColor": "#1f2937" }
}
```

### CodeBlock
代码块展示。
```json
{
  "component": "CodeBlock",
  "text": "const x = 1;",
  "language": "javascript",
  "style": { "fill": "#1e1e1e", "textColor": "#d4d4d4", "fontSize": 18 }
}
```

### List
列表展示，支持三种样式。
```json
{
  "component": "List",
  "items": ["第一项", "第二项", "第三项"],
  "variant": "bullet",
  "style": { "fontSize": 28, "textColor": "#1f2937" }
}
```

### Arrow
箭头连接线。
```json
{
  "component": "Arrow",
  "style": { "stroke": "#1f2937", "strokeWidthPx": 4 }
}
```

### Table
数据表格。
```json
{
  "component": "Table",
  "headers": ["列1", "列2", "列3"],
  "rows": [
    ["数据1", "数据2", "数据3"],
    ["数据4", "数据5", "数据6"]
  ],
  "style": { "fill": "#ffffff", "headerFill": "#f3f4f6", "stroke": "#e5e7eb", "textColor": "#1f2937" }
}
```

### ChatBubble
对话气泡。
```json
{
  "component": "ChatBubble",
  "text": "这是一条消息",
  "avatarText": "AI",
  "variant": "left",
  "style": { "fill": "#2aabee", "textColor": "#ffffff", "avatarColor": "#2aabee" }
}
```
- variant: `"left"` | `"right"` - 气泡方向

### Terminal
终端窗口。
```json
{
  "component": "Terminal",
  "description": "Terminal",
  "text": "$ npm install\n> Installing...",
  "style": { "fill": "#1e1e1e", "textColor": "#d4d4d4", "promptColor": "#16a34a" }
}
```
- 以 `$` 或 `>` 开头的行显示为命令（带提示符颜色）
- 以 `#` 开头的行显示为注释

### KeyboardKey
键盘按键。
```json
{
  "component": "KeyboardKey",
  "text": "cmd+c",
  "style": { "fill": "#f3f4f6", "textColor": "#1f2937" }
}
```
- 支持组合键：`cmd+c`, `ctrl+shift+s`
- 自动转换符号：cmd→⌘, ctrl→⌃, alt→⌥, shift→⇧, enter→↵

## revealPhases
定义 `start / A / B` 对应的场景时间比例（0–1）。

**⚠️ 重要：必须使用数组格式 `[起始, 结束]`，不能是单个数字！**

正确示例：
```json
{
  "start": [0.0, 0.3],
  "A": [0.3, 0.6],
  "B": [0.6, 1.0]
}
```

错误示例（会导致所有元素同时出现）：
```json
{
  "start": 0.3,
  "A": 0.3,
  "B": 0.4
}
```

## Example scene.json (minimal but complete)
```json
{
  "id": "01",
  "title": "开场钩子",
  "timing": {
    "targetSecondsMin": 8,
    "targetSecondsMax": 12,
    "ttsSeconds": 10.0
  },
  "voiceoverLines": [
    "你有没有想过，当你在 Discord 上问 AI 助手一个问题，它是怎么秒回你的？",
    "今天带你看看 OpenClaw 背后的魔法。"
  ],
  "onScreenText": [
    "Discord → AI 助手 → 秒回",
    "OpenClaw 工作流程"
  ],
  "layoutNotes": "左侧 Discord 图标，中央问号气泡，右侧系统图标，箭头连接",
  "revealPhases": {
    "start": [0.0, 0.3],
    "A": [0.3, 0.6],
    "B": [0.6, 1.0]
  },
  "components": [],
  "assets": [],
  "layers": [
    {
      "nodeId": "e0",
      "component": "Background",
      "description": "网格背景",
      "position": { "anchor": "top-left", "x": 0, "y": 0 },
      "size": { "w": 1, "h": 1 },
      "style": {},
      "variant": null,
      "reveal": "start"
    },
    {
      "nodeId": "e1",
      "component": "Icon",
      "description": "Discord 图标",
      "position": { "anchor": "center", "x": 0.2, "y": 0.5 },
      "size": { "w": 0.15, "h": 0.15 },
      "style": { "fill": "#5865F2" },
      "variant": "discord",
      "reveal": "start"
    },
    {
      "nodeId": "e2",
      "component": "Icon",
      "description": "问号气泡",
      "position": { "anchor": "center", "x": 0.5, "y": 0.5 },
      "size": { "w": 0.12, "h": 0.12 },
      "style": { "fill": "#f59e0b" },
      "variant": "question",
      "reveal": "A"
    },
    {
      "nodeId": "e3",
      "component": "Icon",
      "description": "系统图标",
      "position": { "anchor": "center", "x": 0.8, "y": 0.5 },
      "size": { "w": 0.15, "h": 0.15 },
      "style": { "fill": "#2aabee" },
      "variant": "robot",
      "reveal": "B"
    },
    {
      "nodeId": "a1",
      "component": "Arrow",
      "description": "Discord 到问号的箭头",
      "position": { "anchor": "center", "x": 0.35, "y": 0.5 },
      "size": { "w": 0.1, "h": 0.05 },
      "style": { "stroke": "#1f2937", "strokeWidthPx": 4 },
      "variant": "default",
      "reveal": "A"
    },
    {
      "nodeId": "a2",
      "component": "Arrow",
      "description": "问号到系统的箭头",
      "position": { "anchor": "center", "x": 0.65, "y": 0.5 },
      "size": { "w": 0.1, "h": 0.05 },
      "style": { "stroke": "#1f2937", "strokeWidthPx": 4 },
      "variant": "default",
      "reveal": "B"
    }
  ],
  "animations": [],
  "transitionIn": null,
  "transitionOut": null
}
```

## Rules
- Keep `position` / `size` unless user requests layout changes.
- Background layer `e0` should remain.
- Use UTF-8 for all text.
- Ensure four-side safe area: keep elements away from top/bottom/left/right edges.
