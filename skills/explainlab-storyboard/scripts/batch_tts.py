#!/usr/bin/env python3
"""
Batch TTS generator using MiniMax API.

Input file format (UTF-8, one item per line):
  - text only:           这是一段文本
  - name|text:           intro_001|欢迎使用我们的服务
Lines starting with # are ignored.

Environment variables:
  MINIMAX_API_KEY: API 密钥 (必需)
  MINIMAX_API_HOST: API 地址 (可选，默认 https://api.minimax.io)
  MINIMAX_VOICE_ID: 默认声音 ID (可选)
"""

import argparse
import base64
import os
import sys
import time
import json
import re
from pathlib import Path
from typing import Dict, Any

try:
    import requests
except ImportError:
    print("错误: 请安装 requests 库: pip install requests", file=sys.stderr)
    sys.exit(1)


def _call_minimax_tts(
    text: str,
    voice_id: str,
    output_path: str,
    model: str = "speech-02-hd",
    speed: float = 1.0,
    vol: float = 1.0,
    pitch: int = 0,
    emotion: str = "happy",
    format: str = "wav",
    sample_rate: int = 32000,
    bitrate: int = 128000
) -> Dict[str, Any]:
    """调用 MiniMax TTS API"""
    api_key = os.environ.get("MINIMAX_API_KEY")
    if not api_key:
        return {
            "success": False,
            "error": "请设置环境变量 MINIMAX_API_KEY"
        }

    api_host = os.environ.get("MINIMAX_API_HOST", "https://api.minimax.io")
    url = f"{api_host}/v1/t2a_v2"

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }

    payload = {
        "model": model,
        "text": text,
        "stream": False,
        "voice_setting": {
            "voice_id": voice_id,
            "speed": speed,
            "vol": vol,
            "pitch": pitch,
            "emotion": emotion
        },
        "audio_setting": {
            "format": format,
            "sample_rate": sample_rate,
            "bitrate": bitrate
        }
    }

    def _decode_audio_payload(audio_str: str) -> bytes:
        value = (audio_str or "").strip()
        if not value:
            return b""

        if value.startswith("data:") and "," in value:
            value = value.split(",", 1)[1].strip()

        if re.fullmatch(r"[0-9a-fA-F]+", value) and len(value) % 2 == 0:
            return bytes.fromhex(value)

        try:
            return base64.b64decode(value, validate=True)
        except Exception:
            return base64.b64decode(value)

    try:
        response = requests.post(url, headers=headers, json=payload, timeout=60)
        response.raise_for_status()

        result = response.json()

        base_resp = result.get("base_resp") or {}
        status_code = base_resp.get("status_code")
        if status_code not in (None, 0):
            return {
                "success": False,
                "error": base_resp.get("status_msg", "请求失败"),
                "error_code": status_code
            }

        if "data" in result and "audio" in result["data"]:
            # 兼容十六进制 / Base64 返回
            audio_data = _decode_audio_payload(result["data"]["audio"])
            if not audio_data:
                return {
                    "success": False,
                    "error": "音频数据为空",
                    "error_code": status_code
                }
            with open(output_path, "wb") as f:
                f.write(audio_data)

            return {
                "success": True,
                "file_path": output_path,
                "duration": result.get("data", {}).get("duration"),
                "trace_id": result.get("trace_id"),
                "extra_info": result.get("extra_info")
            }
        else:
            return {
                "success": False,
                "error": result.get("base_resp", {}).get("status_msg", "未知错误"),
                "error_code": result.get("base_resp", {}).get("status_code")
            }

    except requests.exceptions.RequestException as e:
        return {
            "success": False,
            "error": str(e)
        }


def _safe_name(name: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", name.strip())
    cleaned = cleaned.strip("._-")
    return cleaned or "item"


def _load_items(input_path: Path) -> list[dict]:
    items = []
    with input_path.open("r", encoding="utf-8") as f:
        for line_no, raw in enumerate(f, start=1):
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if "|" in line:
                name, text = line.split("|", 1)
                name = name.strip()
                text = text.strip()
            else:
                name = ""
                text = line
            if not text:
                raise ValueError(f"第 {line_no} 行文本为空")
            items.append({"name": name, "text": text})
    return items


def _ensure_output_dir(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="批量生成 MiniMax TTS（默认 WAV）")
    parser.add_argument("--input", "-i", type=str, help="输入文本文件路径")
    parser.add_argument("--text", action="append", help="直接传入文本（可重复多次）")
    parser.add_argument("--output-dir", "-o", type=str, default="public/data/voiceover", help="输出目录")
    parser.add_argument("--voice-id", type=str, help="声音 ID（未设置 MINIMAX_VOICE_ID 时可用）")
    parser.add_argument("--model", type=str, default="speech-02-hd", help="模型版本")
    parser.add_argument("--format", type=str, default="wav", help="输出格式：wav/mp3/pcm/flac")
    parser.add_argument("--sample-rate", type=int, default=32000, help="采样率")
    parser.add_argument("--bitrate", type=int, default=128000, help="比特率")
    parser.add_argument("--speed", type=float, default=1.0, help="语速")
    parser.add_argument("--vol", type=float, default=1.0, help="音量")
    parser.add_argument("--pitch", type=int, default=0, help="音调")
    parser.add_argument("--emotion", type=str, default="happy", help="情感风格")
    parser.add_argument("--sleep", type=float, default=0.0, help="每次请求间隔秒数")
    parser.add_argument("--overwrite", action="store_true", help="覆盖已存在文件")
    parser.add_argument("--manifest", type=str, help="输出结果清单 JSON 文件")
    parser.add_argument("--dry-run", action="store_true", help="仅打印将生成的文件，不调用 API")

    args = parser.parse_args()

    if not args.input and not args.text:
        parser.error("请通过 --input 或 --text 提供文本")

    voice_id = args.voice_id or os.getenv("MINIMAX_VOICE_ID")
    if not voice_id:
        parser.error("请设置 MINIMAX_VOICE_ID 或通过 --voice-id 指定")

    items = []
    if args.input:
        input_path = Path(args.input).expanduser()
        if not input_path.exists():
            parser.error(f"输入文件不存在: {input_path}")
        items.extend(_load_items(input_path))

    if args.text:
        for text in args.text:
            if text.strip():
                items.append({"name": "", "text": text.strip()})

    if not items:
        parser.error("没有可处理的文本")

    output_dir = Path(args.output_dir).expanduser()
    _ensure_output_dir(output_dir)

    # 检查 API Key
    if not os.environ.get("MINIMAX_API_KEY"):
        print("错误: 请设置环境变量 MINIMAX_API_KEY", file=sys.stderr)
        return 1

    results = []
    success_count = 0

    for idx, item in enumerate(items, start=1):
        base_name = _safe_name(item.get("name", "")) if item.get("name") else f"{idx:04d}"
        output_path = output_dir / f"{base_name}.{args.format}"

        if output_path.exists() and not args.overwrite:
            success_count += 1
            results.append({
                "index": idx,
                "text": item["text"],
                "file_path": str(output_path),
                "success": True,
                "skipped": True
            })
            print(f"[{idx}/{len(items)}] 跳过已存在: {output_path}")
            continue

        if args.dry_run:
            success_count += 1
            results.append({
                "index": idx,
                "text": item["text"],
                "file_path": str(output_path),
                "success": True,
                "skipped": False,
                "dry_run": True
            })
            print(f"[{idx}/{len(items)}] DRY-RUN: {output_path}")
            continue

        result = _call_minimax_tts(
            text=item["text"],
            voice_id=voice_id,
            output_path=str(output_path),
            model=args.model,
            speed=args.speed,
            vol=args.vol,
            pitch=args.pitch,
            emotion=args.emotion,
            format=args.format,
            sample_rate=args.sample_rate,
            bitrate=args.bitrate,
        )

        if result.get("success"):
            success_count += 1
            print(f"[{idx}/{len(items)}] 成功: {result.get('file_path')}")
            results.append({
                "index": idx,
                "text": item["text"],
                "file_path": result.get("file_path"),
                "duration": result.get("duration"),
                "trace_id": result.get("trace_id"),
                "success": True
            })
        else:
            print(f"[{idx}/{len(items)}] 失败: {result.get('error')}", file=sys.stderr)
            results.append({
                "index": idx,
                "text": item["text"],
                "file_path": str(output_path),
                "success": False,
                "error": result.get("error"),
                "error_code": result.get("error_code")
            })

        if args.sleep > 0:
            time.sleep(args.sleep)

    if args.manifest:
        manifest_path = Path(args.manifest).expanduser()
        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        with manifest_path.open("w", encoding="utf-8") as f:
            json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"完成: {success_count}/{len(items)}")
    return 0 if success_count == len(items) else 1


if __name__ == "__main__":
    raise SystemExit(main())
