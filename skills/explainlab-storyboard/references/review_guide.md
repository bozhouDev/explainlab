# Scene Reviewer 审核指南

## 快速清单

| 检查项 | 级别 | 要点 |
|-------|-----|------|
| JSON 语法 | CRITICAL | 格式正确、必需字段存在、中文引号处理 |
| revealPhases 格式 | CRITICAL | **必须是数组 `[起始, 结束]`，不能是单个数字** |
| 布局合理性 | HIGH | 元素在安全区内 (0.08-0.92)、左→中→右流向 |
| 元素重叠 | HIGH | 相邻元素间距足够、箭头不穿透 |
| 动画冲突 | MEDIUM | 时序合理、无位置碰撞 |

**判定**: ❌ CRITICAL/HIGH 问题必须修复 | ⚠️ MEDIUM 可继续但建议修复

---

## 1. JSON 语法检查（CRITICAL）

### 快速验证脚本

**在修改任何 scene.json 后必须运行此验证：**

```bash
# 验证单个场景
python3 -c "import json; json.load(open('public/scripts/scene-XX/scene.json'))" && echo "✓ Valid"

# 验证所有场景
for i in 01 02 03 04 05 06 07 08 09 10; do
  python3 -c "import json; json.load(open('public/scripts/scene-$i/scene.json'))" 2>&1 && echo "scene-$i: ✓" || echo "scene-$i: ✗ INVALID"
done
```

### 必需字段检查

每个 scene.json 必须包含以下字段：

```json
{
  "id": "01",                    // 两位数字字符串
  "title": "场景标题",           // 非空字符串
  "timing": {
    "targetSecondsMin": 8,       // 正数
    "targetSecondsMax": 12,      // 正数，>= Min
    "ttsSeconds": null           // null 或正数
  },
  "voiceoverLines": [],          // 字符串数组，1-3 行
  "onScreenText": [],            // 字符串数组，0-2 行
  "layoutNotes": "",             // 非空字符串
  "revealPhases": {              // 元素出现时间配置
    "start": [0.0, 0.3],         // **必须是数组！**
    "A": [0.3, 0.6],
    "B": [0.6, 1.0]
  },
  "layers": []                   // 至少包含背景层 e0
}
```

### Layer 字段检查

每个 `layers[]` 元素必须包含：
- `nodeId`: 非空字符串（如 "e1", "e2", "t1", "l1", "a1"）
- `component`: 有效的组件类型（见下方组件列表）
- `description`: 非空字符串
- `position`: 包含 anchor, x, y
- `size`: 包含 w, h
- `style`: 样式对象（见下方样式字段）
- `variant`: (可选) 组件变体
- `reveal`: (可选) 必须是 `start` | `A` | `B` 之一

### 组件类型和必需字段

| 组件 | 必需字段 | 可选字段 | variant |
|------|---------|---------|---------|
| `Background` | - | - | null |
| `Icon` | - | fill, stroke | `discord` `robot` `question` `shield` `paperPlane` `magnifier` `toolbox` `sort` `pen` `chatWindow` 或自定义 |
| `Text` | `text` | fontSize, fontWeight, textColor, textAlign | null |
| `Card` | - | text, fill, stroke, textColor | null |
| `CodeBlock` | `text` | language, fill, textColor, fontSize | null |
| `List` | `items` | fontSize, textColor, lineHeight | `bullet` `number` `check` |
| `Arrow` | - | stroke, strokeWidthPx | `default` |

### 样式字段说明

```json
{
  "fill": "#ffffff",           // 背景色
  "stroke": "#e5e7eb",         // 边框色
  "strokeWidthPx": 2,          // 边框宽度 (px)
  "textColor": "#1f2937",      // 文字颜色
  "fontSize": 32,              // 字号 (px)
  "fontWeight": 600,           // 字重 (number 或 string)
  "textAlign": "center",       // 对齐: "left" | "center" | "right"
  "lineHeight": 1.5            // 行高比例
}
```

### 常见 JSON 错误

1. **中文引号问题**
   - ❌ 错误: `"你好"世界""`
   - ✅ 正确: `"你好【世界】"` 或 `"你好「世界」"`

2. **缺少逗号**
   - ❌ 错误: `"a": 1 "b": 2`
   - ✅ 正确: `"a": 1, "b": 2`

3. **多余逗号**
   - ❌ 错误: `["a", "b",]`
   - ✅ 正确: `["a", "b"]`

## 2. revealPhases 格式检查（CRITICAL）

### ⚠️ 最常见错误：revealPhases 格式不正确

**错误示例（会导致所有元素同时出现）：**
```json
"revealPhases": {
  "start": 0.35,
  "A": 0.35,
  "B": 0.3
}
```

**正确示例：**
```json
"revealPhases": {
  "start": [0.0, 0.35],
  "A": [0.35, 0.7],
  "B": [0.7, 1.0]
}
```

### 验证脚本

```bash
# 检查 revealPhases 格式是否正确
python3 -c "
import json
d = json.load(open('public/scripts/scene-XX/scene.json'))
rp = d.get('revealPhases', {})
for key in ['start', 'A', 'B']:
    val = rp.get(key)
    if val is not None and not isinstance(val, list):
        print(f'❌ revealPhases.{key} 必须是数组，当前是: {type(val).__name__} = {val}')
    elif isinstance(val, list) and len(val) != 2:
        print(f'❌ revealPhases.{key} 必须是 [起始, 结束] 格式，当前是: {val}')
    else:
        print(f'✓ revealPhases.{key}: {val}')
"
```

## 3. 布局合理性检查（HIGH）

### 坐标系统

- 画布尺寸: 1920x1080
- 坐标范围: x, y ∈ [0, 1]
- 尺寸范围: w, h ∈ [0, 1]

### 位置检查规则

1. **标题位置**
   - anchor: "top-center"
   - x: 0.5 (居中)
   - y: 0.08 (顶部)
   - w: 0.4-0.6
   - h: 0.08

2. **图标位置**
   - 尺寸: w, h ∈ [0.08, 0.15]
   - 间距: 相邻图标 x 差距 ≥ 0.15

3. **卡片位置**
   - 尺寸: w ∈ [0.15, 0.25], h ∈ [0.1, 0.3]
   - 间距: 相邻卡片 x 差距 ≥ 0.18

4. **箭头位置**
   - 长度: w ∈ [0.08, 0.15]
   - 高度: h ≈ 0.02
   - 位置: 应在两个元素之间

### 视觉引导路径

标准流程: 左 → 中 → 右

- 左侧元素: x ∈ [0.15, 0.25]
- 中央元素: x ∈ [0.45, 0.55]
- 右侧元素: x ∈ [0.75, 0.85]

## 4. 元素重叠检查（HIGH）

### 重叠检测算法

两个矩形元素重叠的条件：

```python
def check_overlap(elem1, elem2):
    # 计算元素的边界
    x1_min = elem1.x - elem1.w / 2
    x1_max = elem1.x + elem1.w / 2
    y1_min = elem1.y - elem1.h / 2
    y1_max = elem1.y + elem1.h / 2

    x2_min = elem2.x - elem2.w / 2
    x2_max = elem2.x + elem2.w / 2
    y2_min = elem2.y - elem2.h / 2
    y2_max = elem2.y + elem2.h / 2

    # 检查是否重叠
    overlap_x = x1_max > x2_min and x2_max > x1_min
    overlap_y = y1_max > y2_min and y2_max > y1_min

    return overlap_x and overlap_y
```

### 安全间距

- 图标之间: ≥ 0.15
- 卡片之间: ≥ 0.18
- 图标与卡片: ≥ 0.12
- 箭头与其他元素: ≥ 0.05

### 常见重叠问题

1. **水平重叠**
   - 问题: 两个元素 x 坐标过于接近
   - 检查: |x1 - x2| < (w1 + w2) / 2 + 安全间距

2. **垂直重叠**
   - 问题: 两个元素 y 坐标过于接近
   - 检查: |y1 - y2| < (h1 + h2) / 2 + 安全间距

3. **箭头穿透**
   - 问题: 箭头路径穿过其他元素
   - 检查: 箭头中点是否在其他元素范围内

## 5. 综合校验脚本（推荐）

### 一键校验所有场景

将以下脚本保存为 `validate_scenes.py` 并运行：

```python
#!/usr/bin/env python3
"""ExplainLab scene.json 校验脚本"""
import json
import sys
from pathlib import Path

def validate_scene(scene_path: Path) -> list[str]:
    """校验单个场景，返回错误列表"""
    errors = []
    scene_id = scene_path.parent.name

    # 1. JSON 语法检查
    try:
        with open(scene_path) as f:
            data = json.load(f)
    except json.JSONDecodeError as e:
        return [f"❌ JSON 语法错误: {e}"]

    # 2. 必需字段检查
    required = ['id', 'title', 'layers']
    for field in required:
        if field not in data:
            errors.append(f"❌ 缺少必需字段: {field}")

    # 3. revealPhases 格式检查（关键！）
    rp = data.get('revealPhases', {})
    for key in ['start', 'A', 'B']:
        val = rp.get(key)
        if val is not None and not isinstance(val, list):
            errors.append(f"❌ revealPhases.{key} 必须是数组 [起始, 结束]，当前是: {val}")
        elif isinstance(val, list) and len(val) != 2:
            errors.append(f"❌ revealPhases.{key} 格式错误，应为 [起始, 结束]")

    # 4. layers 检查
    layers = data.get('layers', [])
    layer_ids = set()
    for layer in layers:
        nid = layer.get('nodeId')
        if not nid:
            errors.append(f"❌ layer 缺少 nodeId")
        elif nid in layer_ids:
            errors.append(f"❌ 重复的 nodeId: {nid}")
        else:
            layer_ids.add(nid)

        # 组件特定字段检查
        comp = layer.get('component')
        if comp == 'Text' and not layer.get('text'):
            errors.append(f"⚠️ Text 组件 {nid} 缺少 text 字段")
        if comp == 'List' and not layer.get('items'):
            errors.append(f"⚠️ List 组件 {nid} 缺少 items 字段")

    return errors

def main():
    scripts_dir = Path('public/scripts')
    all_errors = {}

    for scene_dir in sorted(scripts_dir.glob('scene-*')):
        scene_file = scene_dir / 'scene.json'
        if scene_file.exists():
            errors = validate_scene(scene_file)
            if errors:
                all_errors[scene_dir.name] = errors
            else:
                print(f"✓ {scene_dir.name}")

    if all_errors:
        print("\n=== 发现问题 ===")
        for scene, errors in all_errors.items():
            print(f"\n{scene}:")
            for err in errors:
                print(f"  {err}")
        sys.exit(1)
    else:
        print("\n✓ 所有场景校验通过")

if __name__ == '__main__':
    main()
```

### 使用方法

```bash
# 在项目根目录运行
python3 validate_scenes.py

# 或直接运行快速检查
for i in 01 02 03 04 05 06 07 08 09 10; do
  python3 -c "import json; json.load(open('public/scripts/scene-$i/scene.json'))" 2>&1 && echo "scene-$i: ✓" || echo "scene-$i: ✗"
done
```

## 6. 常见错误速查

| 错误 | 原因 | 解决方案 |
|------|------|---------|
| `Illegal trailing comma` | 数组/对象末尾多余逗号 | 删除最后一个元素后的逗号 |
| `Expecting property name` | 缺少引号或格式错误 | 检查 JSON 键名是否有引号 |
| `场景不显示` | JSON 解析失败 | 运行校验脚本定位错误 |
| `元素全部同时出现` | revealPhases 格式错误 | **改为数组格式 `[起始, 结束]`** |
| `reveal 不生效` | revealPhases 是数字而非数组 | 检查 revealPhases 格式 |
