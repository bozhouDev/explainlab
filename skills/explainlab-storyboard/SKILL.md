---
name: explainlab-storyboard
description: Convert video scripts into the ExplainLab storyboard split format (globals.json + per-scene scene.json) with fixed canvas/background. Generates TTS audio first, then all scenes, followed by batch review. Use when asked to translate narration/script text into the storyboard structure under public/scripts.
---

# ExplainLab Storyboard

## Overview
把视频脚本文案转成 ExplainLab 分镜格式，**纯数据驱动，无需写 React 代码**。

核心流程（**组件优先，SVG 按需**）：
1. TTS 语音 → 2. 时间表/字幕 → 3. scene.json（优先内置组件）→ 4. 检查缺失 SVG → 5. 按需生成 SVG → 6. 预览验证

**关键原则**：优先使用 Text/Card/List/ChatBubble 等内置组件，只有 Icon 组件需要 SVG 素材。

渲染引擎（`SceneFromScript.tsx`）自动读取 JSON 并渲染动画，Icon 组件自动从 `public/assets/svg/` 加载素材。

## 环境准备
### 必需
- Python 3（建议 3.10+）与 `pip`
- Python 依赖：`requests`
- 系统依赖：`ffmpeg`/`ffprobe`
- Node.js（建议 18+）
- `pnpm`

### 必需环境变量
- `MINIMAX_API_KEY`
- `MINIMAX_VOICE_ID`
- 可选：`MINIMAX_API_HOST`

### 可选（仅 Whisper 模式）
- `openai-whisper`
- `torch`

### 网络要求
- TTS 调用与 Whisper 模型下载需要联网

## Workflow
0. 路径约定（必读）
- 推荐使用变量，避免 skill 放置位置不同导致路径失效
- 先设置仓库根目录与 skill 目录（两种放置方式二选一）：

```bash
# 方案 A：skill 放在仓库内（推荐）
export REPO_DIR="/path/to/repo"
export SKILL_DIR="$REPO_DIR/.claude/skills/explainlab-storyboard"

# 方案 B：skill 放在全局目录
# export REPO_DIR="/path/to/repo"
# export SKILL_DIR="$HOME/.claude/skills/explainlab-storyboard"
```

1. 先复制模板代码与运行时素材
- 运行脚本（会覆盖项目根配置、`src/`、`scripts/`、`public/data/`，但保留 `public/scripts/`）：

```bash
python "$SKILL_DIR/scripts/apply_template.py" \
  --repo "$REPO_DIR"
```

2. 收集输入
- 脚本文案（分镜数量/标题/旁白/屏显文字）
- 是否沿用现有模板布局（推荐）
- 输出目录（默认：`$REPO_DIR/public/scripts`）

3. 生成 TTS 语音（新增步骤）
- 从脚本中提取所有旁白文本
- 创建 TTS 输入文件（每行格式：`scene-XX|旁白文本`）
- 运行批量 TTS 生成脚本：

```bash
python "$SKILL_DIR/scripts/batch_tts.py" \
  --input tts_input.txt \
  --output-dir "$REPO_DIR/public/data/voiceover" \
  --voice-id $MINIMAX_VOICE_ID \
  --format wav \
  --manifest tts_manifest.json
```

- 生成的音频文件保存到 `$REPO_DIR/public/data/voiceover/`
- manifest 文件记录每个音频的时长，用于更新 scene.json 的 `timing.ttsSeconds`

4. 生成时间表
- 使用 ffprobe 读取所有 TTS 音频的实际时长
- 计算每个场景的时间信息（帧数、开始/结束时间）
- 运行时间表生成脚本：

```bash
python "$SKILL_DIR/scripts/generate_timeline.py" \
  --scripts-dir "$REPO_DIR/public/scripts" \
  --audio-dir "$REPO_DIR/public/data/voiceover" \
  --output "$REPO_DIR/public/data/timeline.json" \
  --buffer 0.6
```

- 生成的时间表保存到 `$REPO_DIR/public/data/timeline.json`
- 包含每个场景的精确时长、帧数、开始/结束时间
- 自动检查是否超过最大时长限制

5. 生成字幕（Whisper AI 分场景模式）
- 使用 Whisper AI 从音频直接转录生成精准字幕
- 时间戳基于实际语音，断句自然
- 自动处理所有场景，无需合并音频

```bash
python "$SKILL_DIR/scripts/generate_subtitles.py" \
  --mode whisper \
  --audio-dir "$REPO_DIR/public/data/voiceover" \
  --timeline "$REPO_DIR/public/data/timeline.json" \
  --output "$REPO_DIR/public/data/subtitles.srt" \
  --whisper-model base \
  --language zh
```

- 生成的字幕保存到 `$REPO_DIR/public/data/subtitles.srt`
- 时间戳精准，但可能有同音字错误

6. 修正字幕错别字
- Whisper 识别可能产生同音字错误（如"秒回"→"描回"，"插件"→"插箭"）
- 根据 `tts_input.txt` 原始文本对照修正
- 保留 Whisper 的精准时间戳，只修正文本内容

7. 更新 `globals.json`
- 位置：`$REPO_DIR/public/scripts/globals.json`
- 只改 `project` 与 `components`
  - `project.title / audience / topic / goal`
  - `components` 中若新增组件（如 Asset / 新图标 / 新卡片），补充记录
- **不要改** `video` / `background` / `coordinateSystem` 等固定配置

8. 生成所有场景（优先使用内置组件）
- 对于每个场景（scene-01, scene-02, ...）：
  - 创建场景目录：`mkdir -p "$REPO_DIR/public/scripts/scene-XX"`
  - 生成 `scene-XX/scene.json`
  - **组件选择规则**（按优先级）：
    1. **Text** - 标题、关键词、说明文字
    2. **Card** - 概念说明、信息块
    3. **List** - 步骤、要点（variant: bullet/number/check）
    4. **ChatBubble** - 对话场景（variant: left/right）
    5. **CodeBlock** - 代码展示
    6. **Terminal** - 命令行操作
    7. **Table** - 数据对比
    8. **KeyboardKey** - 快捷键
    9. **Arrow** - 流程连接
    10. **Icon** - 具象图形（⚠️ 需要 SVG 素材）
  - 只改内容字段：
    - `title`
    - `voiceoverLines`（避免使用中文引号 ""，改用【】或「」）
    - `onScreenText`
    - `layoutNotes`
    - `layers[].component`（Text/Card/List/ChatBubble/CodeBlock/Terminal/Table/KeyboardKey/Arrow/Icon）
    - `layers[].description`
    - `layers[].variant`（Icon/Arrow/List/ChatBubble 的变体类型）
    - `layers[].text`（Text/Card/CodeBlock/Terminal/ChatBubble/KeyboardKey 的文本内容）
    - `layers[].items`（List 的列表项）
    - `layers[].headers` / `layers[].rows`（Table 的数据）
    - `layers[].reveal`（元素出现时机：'start', 'A', 'B', 'C', 'D'）
    - `revealPhases`（定义元素出现时间，**支持 5 阶段**）
      - 简单场景：`start`/`A`/`B` 三阶段
      - 复杂流程：`start`/`A`/`B`/`C`/`D` 五阶段
      - 格式：`"阶段名": [起始比例, 结束比例]`
      - 示例（5 阶段）：
        ```json
        "revealPhases": {
          "start": [0.0, 0.2],
          "A": [0.2, 0.4],
          "B": [0.4, 0.6],
          "C": [0.6, 0.8],
          "D": [0.8, 1.0]
        }
        ```
    - `timing.ttsSeconds`（从 manifest 中读取实际时长）
  - 视觉规则（必须遵守）：
    - **禁止表情符号**：任何组件的 text 字段都不允许使用 emoji（如 📋👤🤖📦）
    - **四边安全区留白**：画布四边预留 6–12%（默认 8–10%）
    - 元素不可贴顶/贴底/贴边
    - 使用 `revealPhases` 控制元素出现顺序
    - 动线尽量简洁：左 → 中 → 右 或 上 → 中 → 下
    - **流程动画顺序**（必须遵守）：
      - A → B 流程：起点(start) → 箭头(A) → 终点(B)
      - 箭头必须在终点之前出现，形成视觉引导
      - ❌ 错误：A(start) → B(A) → Arrow(B)
      - ✅ 正确：A(start) → Arrow(A) → B(B)
  - **Card 默认样式**（除非有特殊需求）：
    - `"fill": "#ffffff"`（白色背景）
    - `"stroke": "#e5e7eb"`（浅灰边框）
    - `"textColor": "#1f2937"`（深色文字）
  - 不改位置/尺寸（`layers[].position/size`）除非用户明确要求改布局
  - 保留背景层 `e0`

9. 检查并生成缺失的 SVG 素材（scene.json 之后）
- **仅 Icon 组件需要 SVG**：其他组件（Text/Card/List 等）不需要
- 检查所有 scene.json 中的 Icon 组件，提取 variant 列表
- 检查 `$REPO_DIR/public/assets/svg/` 中是否有对应的 SVG 文件
- 对于缺失的 SVG：
  - 记录到 `references/elements.md`
  - 按 `references/svg_style_guide.md` 规范生成
  - 保存到 `$REPO_DIR/public/assets/svg/{variant}.svg`
- 素材规范：
  - viewBox 建议 `0 0 100 100`
  - 遵循白板马克笔彩绘风格
  - 保持简洁，避免复杂渐变

10. 场景审核（必须）
- **审核所有生成的 scene.json**，确保符合规范
- 使用 `references/review_guide.md` 中的审核指南
- 快速验证 JSON 语法：
  ```bash
  for scene in "$REPO_DIR"/public/scripts/scene-*/scene.json; do
    python -m json.tool "$scene" > /dev/null && echo "✅ $scene" || echo "❌ $scene"
  done
  ```
- **SVG 素材完整性检查（仅检查 Icon 组件）**：
  ```bash
  # 只检查 component="Icon" 的 layer 是否有对应 SVG
  for scene in "$REPO_DIR"/public/scripts/scene-*/scene.json; do
    # 提取 Icon 组件的 variant
    python3 -c "
import json, sys
with open('$scene') as f:
    data = json.load(f)
for layer in data.get('layers', []):
    if layer.get('component') == 'Icon':
        v = layer.get('variant', '')
        if v:
            print(v)
" | while read v; do
      if [ ! -f "$REPO_DIR/public/assets/svg/$v.svg" ]; then
        echo "❌ 缺少 SVG: $v.svg (Icon in $scene)"
      fi
    done
  done
  ```
- **关键检查项**：
  - ✅ JSON 语法正确
  - ✅ **所有 Icon 组件的 variant 都有对应 SVG 文件**
  - ✅ 内置组件（Text/Card/List 等）无需检查 SVG
  - ✅ 元素位置在安全区内（0.08-0.92）
  - ✅ revealPhases 格式正确（必须是数组 `[起始, 结束]`，如 `"A": [0.3, 0.6]`）
  - ✅ 所有 nodeId 存在于 layers
  - ✅ layers[].description 与脚本「画面元素」一致
  - ✅ 无元素重叠
- **判定标准**：
  - 有 CRITICAL/HIGH 问题 → ❌ 必须修复
  - 仅有 MEDIUM 问题 → ⚠️ 建议修复但可继续
  - 无问题 → ✅ 可以继续预览

11. 预览验证
- 运行 `pnpm install` 然后运行`pnpm studio` 启动 Remotion Studio
- 检查每个场景的动画/字幕/音频是否同步
- 确认素材正确加载（无 404 错误）

12. 完成总结
- 列出所有生成的场景
- 列出所有生成的 TTS 音频文件
- 列出生成的时间表文件
- 列出生成的字幕文件
- 列出生成的自定义素材文件
- 确认预览正常

## Template Contents
- `package.json` / `pnpm-lock.yaml` / `tsconfig.json`
- `README.md`
- `scripts/`
- `src/`
- `public/data/`（Remotion 运行时素材）
- `public/scripts/globals.json`（AI 脚本的全局模板）

## Notes
- **纯数据驱动**：只需生成 JSON + 放置素材，无需写 React 代码
- **组件优先，SVG 按需**：优先使用内置组件，只有 Icon 需要 SVG 素材
- **转场动画**：场景之间自动添加 0.4 秒淡入淡出效果
- **内置组件（10 个）**：

| 组件 | 用途 | 需要 SVG |
|------|------|----------|
| **Text** | 标题、关键词、说明文字 | ❌ |
| **Card** | 概念说明、信息块 | ❌ |
| **List** | 步骤、要点（variant: bullet/number/check） | ❌ |
| **ChatBubble** | 对话气泡（variant: left/right） | ❌ |
| **CodeBlock** | 代码展示 | ❌ |
| **Terminal** | 命令行操作（macOS 风格） | ❌ |
| **Table** | 数据表格（headers + rows） | ❌ |
| **KeyboardKey** | 键盘按键（支持 cmd+c 等） | ❌ |
| **Arrow** | 流程连接箭头 | ❌ |
| **Icon** | 具象图形（手机、机器人等） | ✅ 从 public/assets/svg/ 加载 |

**选择原则**：能用内置组件就不用 Icon，只有真正需要具象图形时才用 Icon
**SVG生成原则** 必须严格按照`references/svg_style_guide.md`来进行生成
## References
- 结构说明：`references/scene_schema.md`
- SVG 风格规范：`references/svg_style_guide.md`
- 审核指南：`references/review_guide.md`

## Resources
### scripts/
- `apply_template.py`: 应用 ExplainLab 模板到项目
- `batch_tts.py`: 批量生成 MiniMax TTS 语音（支持 WAV/MP3/PCM/FLAC）
- `generate_timeline.py`: 生成 Remotion 时间表（读取 TTS 时长，计算帧数和时间）
- `generate_subtitles.py`: 生成 SRT 字幕（基于时间表和旁白文本）

### references/
- `scene_schema.md`: scene.json 字段说明
- `review_guide.md`: 分镜审核指南
