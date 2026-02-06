#!/usr/bin/env python3
import argparse
import json
import os
import re
from typing import Dict, List, Tuple

AnchorFactor = Dict[str, Tuple[float, float]]

ANCHOR_FACTOR: AnchorFactor = {
    'topLeft': (0.0, 0.0),
    'topCenter': (0.5, 0.0),
    'topRight': (1.0, 0.0),
    'centerLeft': (0.0, 0.5),
    'center': (0.5, 0.5),
    'centerRight': (1.0, 0.5),
    'bottomLeft': (0.0, 1.0),
    'bottomCenter': (0.5, 1.0),
    'bottomRight': (1.0, 1.0),
}


def clamp(n: int, lo: int, hi: int) -> int:
    return max(lo, min(hi, n))


def clean_desc(desc: str) -> str:
    d = desc
    d = d.replace('简笔', '').replace('手绘', '')
    d = d.replace('图标', '').replace('卡片', '')
    d = d.replace('标题文字：', '').replace('卡片：', '').replace('便签：', '')
    d = d.replace('手绘箭头：', '').replace('实线箭头：', '').replace('箭头：', '')
    d = d.replace('（', '(').replace('）', ')')
    d = d.strip(' ：:')
    return d


def title_label(desc: str) -> str:
    parts = re.split(r'[:：]', desc, maxsplit=1)
    return parts[1].strip() if len(parts) > 1 else desc.strip()


def icon_label(desc: str) -> str:
    d = clean_desc(desc)
    d = d.replace('聊天入口', '入口')
    d = d.replace('聊天气泡', '聊天')
    return d


def card_label(desc: str) -> str:
    return clean_desc(desc)


def label_for(comp: str, desc: str) -> str:
    if comp == 'TitleText':
        return title_label(desc)
    if comp == 'Icon':
        return icon_label(desc)
    if comp == 'Card':
        return card_label(desc)
    if comp == 'StickyNote':
        return clean_desc(desc)
    return clean_desc(desc) or comp


def load_scene(path: str):
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def draw_scene(scene: dict, grid_w: int, grid_h: int) -> List[str]:
    boxes = []
    arrows = []

    for layer in scene.get('layers', []):
        if layer.get('nodeId') == 'e0':
            continue
        comp = layer.get('component')
        desc = layer.get('description') or ''
        label = label_for(comp, desc)

        pos = layer.get('position', {})
        size = layer.get('size', {})
        ax, ay = ANCHOR_FACTOR.get(pos.get('anchor', 'center'), (0.5, 0.5))
        x = float(pos.get('x', 0))
        y = float(pos.get('y', 0))
        w = float(size.get('w', 0))
        h = float(size.get('h', 0))

        left = round((x - ax * w) * grid_w)
        top = round((y - ay * h) * grid_h)
        width = max(3, round(w * grid_w))
        height = max(3, round(h * grid_h))

        left = clamp(left, 0, grid_w - 3)
        top = clamp(top, 0, grid_h - 3)
        right = clamp(left + width - 1, 2, grid_w - 1)
        bottom = clamp(top + height - 1, 2, grid_h - 1)

        el = {
            'id': layer.get('nodeId'),
            'comp': comp,
            'label': label,
            'left': left,
            'top': top,
            'right': right,
            'bottom': bottom,
            'center_x': (left + right) // 2,
            'center_y': (top + bottom) // 2,
            'has_question': '问号' in desc,
            'w_ratio': w,
            'h_ratio': h,
        }

        if comp == 'Arrow':
            arrows.append(el)
        else:
            if comp == 'Card' and w >= 0.95 and h >= 0.95:
                continue
            boxes.append(el)

    canvas = [[' ' for _ in range(grid_w)] for _ in range(grid_h)]

    def draw_box(el: dict):
        l, t, r, b = el['left'], el['top'], el['right'], el['bottom']
        for x in range(l, r + 1):
            canvas[t][x] = '-'
            canvas[b][x] = '-'
        for y in range(t, b + 1):
            canvas[y][l] = '|'
            canvas[y][r] = '|'
        canvas[t][l] = '+'
        canvas[t][r] = '+'
        canvas[b][l] = '+'
        canvas[b][r] = '+'

        label = el['label']
        inner_w = max(1, (r - l - 1))
        if len(label) > inner_w:
            if inner_w >= 3:
                label = label[: inner_w - 3] + '...'
            else:
                label = label[:inner_w]
        mid_y = (t + b) // 2
        start_x = l + 1 + max(0, (inner_w - len(label)) // 2)
        for i, ch in enumerate(label):
            if l + 1 + i <= r - 1:
                canvas[mid_y][start_x + i] = ch

    for el in boxes:
        draw_box(el)

    occupied = [[c != ' ' for c in row] for row in canvas]

    def score(box: dict, cx: int, cy: int) -> int:
        return abs(box['center_y'] - cy) * 10 + abs(box['center_x'] - cx)

    for el in arrows:
        cy = el['center_y']
        cx = el['center_x']

        left_candidates = [b for b in boxes if b['center_x'] < cx]
        right_candidates = [b for b in boxes if b['center_x'] > cx]

        left_box = min(left_candidates, key=lambda b: score(b, cx, cy)) if left_candidates else None
        right_box = min(right_candidates, key=lambda b: score(b, cx, cy)) if right_candidates else None

        if not left_box or not right_box:
            continue

        start_x = clamp(left_box['right'] + 1, 0, grid_w - 1)
        end_x = clamp(right_box['left'] - 1, 0, grid_w - 1)
        y = cy

        if end_x <= start_x:
            continue

        if el['has_question']:
            qx = start_x + (end_x - start_x) // 2
            qy = clamp(y - 1, 0, grid_h - 1)
            if canvas[qy][qx] == ' ':
                canvas[qy][qx] = '?'

        for x in range(start_x, end_x + 1):
            if not occupied[y][x]:
                canvas[y][x] = '-'
        if not occupied[y][end_x]:
            canvas[y][end_x] = '>'

    return [''.join(row) for row in canvas]


def main():
    parser = argparse.ArgumentParser(description='Render ASCII layout blueprints for ExplainLab scenes.')
    parser.add_argument('--scripts-dir', default='public/scripts', help='Path to public/scripts')
    parser.add_argument('--grid', default='64x36', help='Grid size, e.g. 64x36')
    args = parser.parse_args()

    if 'x' not in args.grid:
        raise SystemExit('Invalid --grid, use WxH like 64x36')
    w_s, h_s = args.grid.split('x', 1)
    grid_w, grid_h = int(w_s), int(h_s)

    if not os.path.isdir(args.scripts_dir):
        raise SystemExit(f'Not found: {args.scripts_dir}')

    for name in sorted(os.listdir(args.scripts_dir)):
        if not name.startswith('scene-'):
            continue
        scene_path = os.path.join(args.scripts_dir, name, 'scene.json')
        if not os.path.exists(scene_path):
            continue

        scene = load_scene(scene_path)
        rows = draw_scene(scene, grid_w, grid_h)

        out_path = os.path.join(args.scripts_dir, name, 'layout.txt')
        with open(out_path, 'w', encoding='utf-8') as f:
            f.write(f"Scene: {scene.get('id')}\n")
            f.write(f"Title: {scene.get('title','')}\n")
            f.write(f"Grid: {grid_w}x{grid_h} (16:9)\n\n")
            for row in rows:
                f.write(row + '\n')


if __name__ == '__main__':
    main()
