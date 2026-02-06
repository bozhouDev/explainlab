#!/usr/bin/env python3
"""
Generate SRT subtitles for ExplainLab storyboard.

Supports two modes:
1. Whisper mode: Generate precise subtitles from audio using Whisper AI
2. Text mode: Generate subtitles from timeline.json and scene files
"""

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Tuple, Optional

try:
    import whisper
    WHISPER_AVAILABLE = True
except ImportError:
    WHISPER_AVAILABLE = False


def ffprobe_duration_seconds(path: Path) -> float:
    """Get audio duration in seconds using ffprobe."""
    cmd = [
        "ffprobe",
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=nw=1:nk=1",
        str(path),
    ]
    out = subprocess.check_output(cmd, stderr=subprocess.STDOUT, text=True).strip()
    if not out:
        raise RuntimeError(f"ffprobe returned empty duration for {path}")
    return float(out)


def ms_to_srt_time(ms: int) -> str:
    """Convert milliseconds to SRT time format (HH:MM:SS,mmm)."""
    if ms < 0:
        ms = 0
    hours = ms // 3_600_000
    ms -= hours * 3_600_000
    minutes = ms // 60_000
    ms -= minutes * 60_000
    seconds = ms // 1_000
    ms -= seconds * 1_000
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{ms:03d}"


def weight_for_line(text: str) -> int:
    """Calculate weight for a line based on character count."""
    return sum(1 for ch in text.strip() if not ch.isspace())


def allocate_ms(total_ms: int, lines: List[str], min_line_ms: int) -> List[int]:
    """Allocate milliseconds to each line based on character weight."""
    cleaned = [ln.strip() for ln in lines if ln and ln.strip()]
    if not cleaned:
        return []

    weights = [max(1, weight_for_line(ln)) for ln in cleaned]
    weight_sum = sum(weights)

    raw = [total_ms * w / weight_sum for w in weights]
    floors = [int(math.floor(x)) for x in raw]
    remainder = total_ms - sum(floors)

    # Distribute remainder to largest fractional parts for exact sum
    frac_rank = sorted(
        [(raw[i] - floors[i], i) for i in range(len(raw))],
        reverse=True
    )
    for j in range(remainder):
        floors[frac_rank[j % len(frac_rank)][1]] += 1

    # Ensure each cue has at least min_line_ms where possible
    if min_line_ms > 0 and len(floors) > 1 and total_ms >= min_line_ms * len(floors):
        changed = True
        while changed:
            changed = False
            for i in range(len(floors)):
                if floors[i] >= min_line_ms:
                    continue
                need = min_line_ms - floors[i]
                donor = max(
                    (k for k in range(len(floors)) if k != i),
                    key=lambda k: floors[k]
                )
                if floors[donor] - need >= min_line_ms:
                    floors[donor] -= need
                    floors[i] += need
                    changed = True

    diff = total_ms - sum(floors)
    if diff != 0:
        floors[-1] += diff
    return floors


def load_voiceover_from_tts_input(tts_input_file: Path) -> Dict[str, str]:
    """Load voiceover text from TTS input file. Returns dict: scene_id -> text."""
    voiceover_map = {}

    with tts_input_file.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if "|" in line:
                scene_name, text = line.split("|", 1)
                scene_name = scene_name.strip()
                text = text.strip()
                # Extract scene ID from scene-XX format
                if scene_name.startswith("scene-"):
                    scene_id = scene_name.replace("scene-", "")
                    voiceover_map[scene_id] = text

    return voiceover_map


def load_scene_voiceover(scripts_dir: Path, scene_id: str) -> List[str]:
    """Load voiceover lines from scene file."""
    scene_path = scripts_dir / f"scene-{scene_id}" / "scene.json"
    if not scene_path.exists():
        raise FileNotFoundError(f"Scene file not found: {scene_path}")

    with scene_path.open("r", encoding="utf-8") as f:
        scene_data = json.load(f)

    voiceover_lines = scene_data.get("voiceoverLines", [])
    if not isinstance(voiceover_lines, list):
        return []

    return [str(x).strip() for x in voiceover_lines if str(x).strip()]


def generate_subtitles_from_whisper(
    audio_path: Path,
    output_path: Path,
    model_name: str = "base",
    language: str = "zh"
) -> None:
    """Generate SRT subtitles from a single audio file using Whisper AI."""
    if not WHISPER_AVAILABLE:
        raise ImportError(
            "Whisper not installed. Install with: pip install openai-whisper"
        )

    if not audio_path.exists():
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    print(f"🎤 加载 Whisper 模型: {model_name}")
    model = whisper.load_model(model_name)

    print(f"🎵 转录音频: {audio_path}")
    result = model.transcribe(
        str(audio_path),
        language=language,
        verbose=False,
        word_timestamps=True
    )

    _save_whisper_result(result, output_path, 0)


def generate_subtitles_from_whisper_scenes(
    timeline_path: Path,
    audio_dir: Path,
    output_path: Path,
    model_name: str = "base",
    language: str = "zh"
) -> None:
    """Generate SRT subtitles from multiple scene audio files using Whisper AI."""
    if not WHISPER_AVAILABLE:
        raise ImportError(
            "Whisper not installed. Install with: pip install openai-whisper"
        )

    # Load timeline
    if not timeline_path.exists():
        raise FileNotFoundError(f"Timeline not found: {timeline_path}")

    with timeline_path.open("r", encoding="utf-8") as f:
        timeline = json.load(f)

    scenes = timeline.get("scenes", [])
    if not scenes:
        raise ValueError("Timeline has no scenes")

    # 获取转场帧数，用于计算时间偏移
    meta = timeline.get("meta", {})
    fps = meta.get("fps", 30)
    transition_frames = meta.get("transitionFrames", 12)
    transition_seconds = transition_frames / fps

    print(f"🎤 加载 Whisper 模型: {model_name}")
    model = whisper.load_model(model_name)

    all_segments = []
    subtitle_counter = 1

    for scene_index, scene in enumerate(scenes):
        scene_id = str(scene.get("id", "")).strip()
        if not scene_id:
            raise ValueError("Scene missing id in timeline")

        # 计算实际开始时间（考虑转场重叠）
        # 每个转场会让后续场景提前 transition_seconds
        raw_start_seconds = scene.get("startSeconds", 0)
        transition_offset = scene_index * transition_seconds
        start_seconds = raw_start_seconds - transition_offset

        # Find audio file for this scene
        audio_file = audio_dir / f"scene-{scene_id}.wav"
        if not audio_file.exists():
            print(f"⚠️  跳过场景 {scene_id}: 音频文件不存在")
            continue

        print(f"🎵 转录场景 {scene_id}: {audio_file.name}")
        result = model.transcribe(
            str(audio_file),
            language=language,
            verbose=False,
            word_timestamps=True
        )

        segments = result.get("segments", [])
        if not segments:
            print(f"⚠️  场景 {scene_id}: 未识别到语音")
            continue

        # Adjust timestamps based on scene start time
        for segment in segments:
            adjusted_segment = {
                "id": subtitle_counter,
                "start": segment["start"] + start_seconds,
                "end": segment["end"] + start_seconds,
                "text": segment["text"].strip()
            }
            if adjusted_segment["text"]:
                all_segments.append(adjusted_segment)
                subtitle_counter += 1

    if not all_segments:
        print(f"⚠️  警告: 未识别到任何语音片段")
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text("", encoding="utf-8")
        return

    # Generate SRT
    srt_lines: List[str] = []
    for seg in all_segments:
        start_ms = int(seg["start"] * 1000)
        end_ms = int(seg["end"] * 1000)
        srt_lines.append(str(seg["id"]))
        srt_lines.append(f"{ms_to_srt_time(start_ms)} --> {ms_to_srt_time(end_ms)}")
        srt_lines.append(seg["text"])
        srt_lines.append("")

    # Write output
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        "\n".join(srt_lines).rstrip() + "\n" if srt_lines else "",
        encoding="utf-8"
    )

    print(f"✅ 字幕已生成: {output_path}")
    print(f"   总字幕数: {len(all_segments)}")
    if all_segments:
        print(f"   总时长: {all_segments[-1]['end']:.2f}秒")


def _save_whisper_result(result: Dict[str, Any], output_path: Path, time_offset: float = 0) -> None:
    """Save Whisper transcription result to SRT file."""

    # Generate SRT from segments
    segments = result.get("segments", [])

    if not segments:
        print(f"⚠️  警告: 未识别到任何语音片段")
        print(f"   可能原因: 音频文件太短、无语音内容或格式问题")
        # Create empty subtitle file
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text("", encoding="utf-8")
        return

    srt_lines: List[str] = []
    for idx, segment in enumerate(segments, start=1):
        start_ms = int((segment["start"] + time_offset) * 1000)
        end_ms = int((segment["end"] + time_offset) * 1000)
        text = segment["text"].strip()

        if text:  # Only add non-empty text
            srt_lines.append(str(idx))
            srt_lines.append(f"{ms_to_srt_time(start_ms)} --> {ms_to_srt_time(end_ms)}")
            srt_lines.append(text)
            srt_lines.append("")

    # Write output
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        "\n".join(srt_lines).rstrip() + "\n" if srt_lines else "",
        encoding="utf-8"
    )

    print(f"✅ 字幕已生成: {output_path}")
    print(f"   总字幕数: {len([s for s in segments if s.get('text', '').strip()])}")
    if segments:
        print(f"   音频时长: {segments[-1]['end']:.2f}秒")


def generate_subtitles(
    timeline_path: Path,
    scripts_dir: Path,
    output_path: Path,
    min_line_ms: int = 400,
    tts_input_file: Path = None
) -> None:
    """Generate SRT subtitles from timeline and scene files (or TTS input)."""

    # Load timeline
    if not timeline_path.exists():
        raise FileNotFoundError(f"Timeline not found: {timeline_path}")

    with timeline_path.open("r", encoding="utf-8") as f:
        timeline = json.load(f)

    scenes = timeline.get("scenes", [])
    if not scenes:
        raise ValueError("Timeline has no scenes")

    # Load voiceover from TTS input file if provided
    voiceover_map = {}
    if tts_input_file and tts_input_file.exists():
        voiceover_map = load_voiceover_from_tts_input(tts_input_file)

    # Generate subtitle cues
    cues: List[Tuple[int, int, str]] = []

    for scene in scenes:
        scene_id = str(scene.get("id", "")).strip()
        if not scene_id:
            raise ValueError("Scene missing id in timeline")

        # Get scene timing from timeline (in seconds)
        start_seconds = scene.get("startSeconds", 0)
        duration_seconds = scene.get("durationSeconds", 0)

        # Convert to milliseconds
        scene_start_ms = int(round(start_seconds * 1000))
        scene_total_ms = int(round(duration_seconds * 1000))

        # Load voiceover text
        lines = []
        if scene_id in voiceover_map:
            # Use text from TTS input file (single line)
            lines = [voiceover_map[scene_id]]
        else:
            # Try to load from scene file
            try:
                lines = load_scene_voiceover(scripts_dir, scene_id)
            except FileNotFoundError as e:
                print(f"Warning: {e}", file=sys.stderr)
                continue

        if not lines:
            continue

        # Allocate time to each line
        parts_ms = allocate_ms(scene_total_ms, lines, min_line_ms=min_line_ms)

        # Create cues
        offset = 0
        for line, dur_ms in zip(lines, parts_ms):
            start = scene_start_ms + offset
            end = start + dur_ms
            if end <= start:
                end = start + 1
            cues.append((start, end, line))
            offset += dur_ms

    # Generate SRT format
    srt_lines: List[str] = []
    for idx, (start_ms, end_ms, text) in enumerate(cues, start=1):
        srt_lines.append(str(idx))
        srt_lines.append(f"{ms_to_srt_time(start_ms)} --> {ms_to_srt_time(end_ms)}")
        srt_lines.append(text)
        srt_lines.append("")

    # Write output
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        "\n".join(srt_lines).rstrip() + "\n",
        encoding="utf-8"
    )

    print(f"✅ 字幕已生成: {output_path}")
    print(f"   总字幕数: {len(cues)}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="生成 ExplainLab 字幕（支持 Whisper AI 和文本模式）"
    )

    # Mode selection
    parser.add_argument(
        "--mode",
        type=str,
        choices=["whisper", "text"],
        default="text",
        help="字幕生成模式: whisper (从音频) 或 text (从文本，默认)"
    )

    # Whisper mode arguments
    parser.add_argument(
        "--audio",
        type=str,
        help="单个音频文件路径（Whisper 模式）"
    )
    parser.add_argument(
        "--audio-dir",
        type=str,
        help="场景音频目录（Whisper 分场景模式，需配合 --timeline）"
    )
    parser.add_argument(
        "--whisper-model",
        type=str,
        default="base",
        choices=["tiny", "base", "small", "medium", "large"],
        help="Whisper 模型大小（默认: base）"
    )
    parser.add_argument(
        "--language",
        type=str,
        default="zh",
        help="音频语言代码（默认: zh）"
    )

    # Text mode arguments
    parser.add_argument(
        "--timeline",
        type=str,
        default="public/data/timeline.json",
        help="时间表文件路径（文本模式，默认: public/data/timeline.json）"
    )
    parser.add_argument(
        "--scripts-dir",
        type=str,
        default="public/scripts",
        help="场景脚本目录（文本模式，默认: public/scripts）"
    )
    parser.add_argument(
        "--min-line-ms",
        type=int,
        default=400,
        help="每行字幕最小时长（文本模式，毫秒，默认: 400）"
    )
    parser.add_argument(
        "--tts-input",
        type=str,
        help="TTS 输入文件（文本模式，可选）"
    )

    # Common arguments
    parser.add_argument(
        "--output",
        type=str,
        default="public/data/subtitles.srt",
        help="输出字幕文件路径（默认: public/data/subtitles.srt）"
    )

    args = parser.parse_args()

    try:
        output_path = Path(args.output).expanduser()

        if args.mode == "whisper":
            # Whisper mode
            if args.audio_dir:
                # Scene-based mode: process each scene audio separately
                audio_dir = Path(args.audio_dir).expanduser()
                timeline_path = Path(args.timeline).expanduser()

                if not audio_dir.exists():
                    parser.error(f"音频目录不存在: {audio_dir}")
                if not timeline_path.exists():
                    parser.error(f"时间表文件不存在: {timeline_path}")

                generate_subtitles_from_whisper_scenes(
                    timeline_path=timeline_path,
                    audio_dir=audio_dir,
                    output_path=output_path,
                    model_name=args.whisper_model,
                    language=args.language
                )
            elif args.audio:
                # Single audio file mode
                audio_path = Path(args.audio).expanduser()

                if not audio_path.exists():
                    parser.error(f"音频文件不存在: {audio_path}")

                generate_subtitles_from_whisper(
                    audio_path=audio_path,
                    output_path=output_path,
                    model_name=args.whisper_model,
                    language=args.language
                )
            else:
                parser.error("Whisper 模式需要 --audio 或 --audio-dir 参数")
        else:
            # Text mode
            timeline_path = Path(args.timeline).expanduser()
            scripts_dir = Path(args.scripts_dir).expanduser()
            tts_input_file = Path(args.tts_input).expanduser() if args.tts_input else None

            if not timeline_path.exists():
                parser.error(f"时间表文件不存在: {timeline_path}")

            if not scripts_dir.exists():
                parser.error(f"场景脚本目录不存在: {scripts_dir}")

            generate_subtitles(
                timeline_path=timeline_path,
                scripts_dir=scripts_dir,
                output_path=output_path,
                min_line_ms=args.min_line_ms,
                tts_input_file=tts_input_file
            )

        return 0

    except Exception as e:
        print(f"❌ 错误: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
