# Remotion 视频模板

## 快速开始

1. 安装依赖：

```bash
pnpm install
```

2. 打开 Remotion Studio：

```bash
pnpm studio
```

3. 渲染视频：

```bash
pnpm render
```

默认输出：`out/template.mp4`

## 项目结构

- `src/Root.tsx`：入口与 `calculateMetadata`（读取 `public/data`）
- `src/TemplateVideo.tsx`：主视频组件（背景、音频、字幕、镜头调度）
- `src/scenes/template/`：镜头代码（仅保留 `SceneDemo` 作为示例）
- `src/whiteboard/`：白板风格组件库（保留）
- `src/components/`：通用组件库（保留）
- `src/captions/`：字幕渲染与时间线对齐
- `public/data/`：Remotion 读取的运行时素材
  - `timeline.json`：时间线/镜头时长/音频引用
  - `subtitles.srt`：字幕（SRT）
  - `voiceover/scene-01.wav`：Demo 镜头音频
- `public/scripts/`：Explainlab 分镜产物（AI 读取，不给 Remotion 直接读取）
  - `globals.json`
  - `scene-XX/scene.json` + `layout.txt`

## 字幕配置

- 使用 `public/data/subtitles.srt`
- `src/Root.tsx` 解析 SRT（`parseSrt`），`CaptionBar` 渲染。

### 修改字幕

1. 替换 `public/data/subtitles.srt`
2. 确保时间码在 0~镜头时长范围内（参考 `public/data/timeline.json`）

## 音频配置

- Demo 音频：`public/data/voiceover/scene-01.wav`
- 时间线引用：`public/data/timeline.json` 内 `audio` 字段

### 替换音频

1. 替换 `public/data/voiceover/scene-01.wav`
2. 更新 `public/data/timeline.json`：

- `ttsSeconds`：音频时长（秒）
- `durationSeconds`：镜头时长（秒）
- `durationInFrames`：`durationSeconds * fps`
- `totalSeconds / totalFrames`：所有镜头累加后更新

## 只保留一个 Demo 镜头

当前模板仅保留一个示例镜头（`SceneDemo`），方便你复制扩展。新增镜头步骤：

1. 复制 `src/scenes/template/SceneDemo.tsx`，改成 `Scene02.tsx` 等
2. 在 `src/scenes/template/renderScene.tsx` 添加 case
3. 在 `src/scenes/template/scenePlan.ts` 补充镜头配置
4. 在 `public/data/timeline.json` 添加时间线与音频

这样你只需要专注每个镜头的代码，其余结构保持不变。
