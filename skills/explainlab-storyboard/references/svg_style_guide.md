# SVG 素材设计规范
风格定义：白板马克笔涂鸦 (Whiteboard Marker Doodle)
核心视觉目标：模拟“在白板上用记号笔快速画出的彩色草图”。追求生动、随意、不完美的手绘感。

视觉特征
1. 动态的手绘轮廓 (Sketchy Outlines)
线条质感：模拟墨水笔触，线条要有微小的抖动或不规则感，不要死板的几何直线。
参数标准：
stroke: #222222 (黑墨色，非纯黑)
stroke-width: 3px (较粗的笔触)
stroke-linecap: 
round
 (圆头)
stroke-linejoin: 
round
 (圆角转折)
重要：如果不规则路径难以用代码生成，可以使用简单的 <path> 或基本形状，利用 
Icon.tsx
 中的 SVG Turbulence 滤镜 来自动增加抖动感。
2. 错位的高亮上色 (Offset Highlight Fill)
错位效果：填充色必须与轮廓线错位（Offset），模拟快速涂色时涂出界或没涂满的效果。
推荐偏移量：x 偏移 +2px 到 +4px, y 偏移 -2px 到 +2px。
半透明质感：
opacity: 0.6 到 0.8 (模拟墨水叠加的通透感)。
mix-blend-mode: multiply (在代码中实现时，如果背景非白，需使用正片叠底)。
形状简化：填充层的形状可以比轮廓层更简单粗糙（例如用一个粗略的椭圆去填一个不规则物体）。
3. 白板笔配色板 (Marker Palette)
仅使用以下几种高饱和度、类似白板笔的颜色：

颜色名	Hex	用途
Marker Blue	#3B82F6	通用填充、信息、对话框
Marker Red	#EF4444	火箭、警告、爱心
Marker Yellow	#EAB308	灯泡、星星、高亮
Marker Green	#22C55E	盾牌、成功、植物
Ink Black	#222222	轮廓线
Paper White	#FFFFFF	内部留白（如眼睛）
4. 结构分层模板 (Layering Template)
SVG 代码应严格遵循“先填色，后勾线”的顺序：

xml
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <!-- Layer 1: 颜色层 (Color Fill) -->
  <!-- 特点：半透明，稍微错位，形状简单 -->
  <path 
    d="..." 
    fill="#3B82F6" 
    opacity="0.7" 
    transform="translate(2, 2)" 
  />
  <!-- Layer 2: 遮挡层 (Optional Whiteout) -->
  <!-- 如果需要遮住背景线条的地方（如眼睛内部），用白色填充 -->
  <circle cx="35" cy="45" r="5" fill="white" stroke="none" />
  <!-- Layer 3: 轮廓层 (Ink Outline) -->
  <!-- 特点：黑色，圆润，无填充 -->
  <path 
    d="..." 
    fill="none" 
    stroke="#222222" 
    stroke-width="3" 
    stroke-linecap="round" 
    stroke-linejoin="round"
  />
</svg>

文件规范

- **路径**: `public/assets/svg/{variant}.svg`
- **viewBox**: `0 0 100 100`
- **命名**: 小写，用脚本中的描述命名（如 "Discord图标" → `discord.svg`）

---

## 内容生成规范

### 上下文参考（按优先级）
生成图标时，必须综合以下信息判断"画什么"：
1. `variant` - 图标类型名
2. `description` - layer 描述
3. `voiceoverLines` - 当前场景旁白
4. `title` / `onScreenText` - 场景标题和屏幕文字


### 常见映射
| variant / 关键词 | 应画内容 |
|-----------------|---------|
| `question` | 问号气泡 |
| `robot` / `ai` | 机器人头 |
| `magic` / `sparkle` | 魔法棒 + 星星 |
| `shield` / `security` | 盾牌 |
| `search` / `magnifier` | 放大镜 |
| `tool` / `toolbox` | 工具箱 |
| `chat` / `message` | 对话气泡 |
| `send` / `paperPlane` | 纸飞机 |
| `pen` / `edit` | 钢笔 |
| `sort` / `filter` | 漏斗/排序图标 |
| `user` / `person` | 简笔人像 |
| `server` / `database` | 服务器机柜 |
| `api` / `connect` | 插头/连接线 |
| `flow` / `process` | 箭头流程 |

### 抽象概念映射
| 抽象词 | 具象化建议 |
|-------|-----------|
| 效率 | 闪电 / 火箭 |
| 智能 | 大脑 / 灯泡 |
| 安全 | 盾牌 / 锁 |
| 增长 | 向上箭头 / 植物 |
| 错误 | ✗ 叉号 / 警告三角 |
| 成功 | ✓ 勾号 / 奖杯 |
| 时间 | 时钟 / 沙漏 |
| 金钱 | 硬币 / 钱袋 |
