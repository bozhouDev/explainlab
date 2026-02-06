#!/usr/bin/env python3
"""
Timeline generator for ExplainLab storyboard.

Reads TTS audio durations and generates a Remotion-compatible timeline JSON.
"""

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional


def get_audio_duration(audio_path: Path) -> float:
    """Get audio duration in seconds using ffprobe."""
    try:
        result = subprocess.run(
            [
                "ffprobe",
                "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=nw=1:nk=1",
                str(audio_path)
            ],
            capture_output=True,
            text=True,
            check=True
        )
        return float(result.stdout.strip())
    except (subprocess.CalledProcessError, ValueError) as e:
        raise RuntimeError(f"无法读取音频时长: {audio_path}, 错误: {e}")


def load_globals(scripts_dir: Path) -> Dict[str, Any]:
    """Load globals.json."""
    globals_path = scripts_dir / "globals.json"
    if not globals_path.exists():
        raise FileNotFoundError(f"找不到 globals.json: {globals_path}")

    with globals_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def load_scenes_from_audio(audio_dir: Path, tts_input_file: Optional[Path] = None) -> List[Dict[str, Any]]:
    """Load scene info from audio files (and optionally TTS input file for titles)."""
    scenes = []

    # Load titles from TTS input file if provided
    titles_map = {}
    if tts_input_file and tts_input_file.exists():
        with tts_input_file.open("r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if "|" in line:
                    scene_name, text = line.split("|", 1)
                    scene_name = scene_name.strip()
                    # Extract scene ID from scene-XX format
                    if scene_name.startswith("scene-"):
                        scene_id = scene_name.replace("scene-", "")
                        titles_map[scene_id] = f"Scene {scene_id}"

    # Scan audio files
    audio_files = sorted(audio_dir.glob("scene-*.wav"))

    for audio_file in audio_files:
        # Extract scene ID from filename: scene-01.wav -> "01"
        filename = audio_file.stem  # scene-01
        if filename.startswith("scene-"):
            scene_id = filename.replace("scene-", "")
            title = titles_map.get(scene_id, f"Scene {scene_id}")

            scenes.append({
                "id": scene_id,
                "title": title,
                "audio_file": audio_file.name
            })

    return scenes


def generate_timeline(
    scripts_dir: Path,
    audio_dir: Path,
    output_path: Path,
    buffer_seconds: float = 0.6,
    tts_input_file: Optional[Path] = None,
    transition_frames: int = 12
) -> None:
    """Generate timeline.json from TTS audio files.

    Args:
        transition_frames: TransitionSeries 转场帧数（默认 12 帧 = 0.4秒 @ 30fps）。
                          转场会重叠相邻场景，需要从总帧数中减去。
    """

    # Load globals
    globals_data = load_globals(scripts_dir)
    fps = globals_data.get("video", {}).get("fps", 30)
    max_total_seconds = globals_data.get("video", {}).get("maxTotalSeconds", 180)

    # Load scenes from audio files
    scenes = load_scenes_from_audio(audio_dir, tts_input_file)
    if not scenes:
        raise ValueError("没有找到任何音频文件")

    # Generate timeline
    timeline_scenes = []
    current_frame = 0
    warnings = []

    for scene in scenes:
        scene_id = scene["id"]
        audio_filename = scene["audio_file"]
        audio_path = audio_dir / audio_filename

        if not audio_path.exists():
            raise FileNotFoundError(
                f"找不到场景 {scene_id} 的音频文件: {audio_path}"
            )

        # Get audio duration
        tts_seconds = get_audio_duration(audio_path)

        # Calculate timing
        duration_seconds = tts_seconds + buffer_seconds
        duration_in_frames = math.ceil(duration_seconds * fps)

        start_frame = current_frame
        end_frame = start_frame + duration_in_frames
        start_seconds = round(start_frame / fps, 3)
        end_seconds = round(end_frame / fps, 3)

        timeline_scenes.append({
            "id": scene_id,
            "title": scene["title"],
            "audio": f"data/voiceover/{audio_path.name}",
            "ttsSeconds": round(tts_seconds, 3),
            "bufferSeconds": buffer_seconds,
            "durationSeconds": round(duration_seconds, 3),
            "durationInFrames": duration_in_frames,
            "startSeconds": start_seconds,
            "endSeconds": end_seconds,
            "startFrame": start_frame,
            "endFrame": end_frame
        })

        current_frame = end_frame

    # Calculate totals (考虑 TransitionSeries 转场重叠)
    num_transitions = max(0, len(timeline_scenes) - 1)
    total_transition_frames = num_transitions * transition_frames
    total_frames_raw = current_frame
    total_frames = total_frames_raw - total_transition_frames
    total_seconds = round(total_frames / fps, 3)

    # Check if exceeds max duration
    if total_seconds > max_total_seconds:
        warnings.append(
            f"总时长 {total_seconds}s 超过最大时长 {max_total_seconds}s，"
            f"超时 {round(total_seconds - max_total_seconds, 3)}s"
        )

    # Generate timeline
    timeline = {
        "meta": {
            "fps": fps,
            "bufferSeconds": buffer_seconds,
            "transitionFrames": transition_frames,
            "numTransitions": num_transitions,
            "totalSecondsRaw": round(total_frames_raw / fps, 3),
            "totalFramesRaw": total_frames_raw,
            "totalSeconds": total_seconds,
            "totalFrames": total_frames,
            "maxTotalSeconds": max_total_seconds,
            "warnings": warnings
        },
        "scenes": timeline_scenes
    }

    # Write output
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    print(f"✅ 时间表已生成: {output_path}")
    print(f"   总场景数: {len(timeline_scenes)}")
    print(f"   转场数: {num_transitions} × {transition_frames}帧 = {total_transition_frames}帧重叠")
    print(f"   原始总帧: {total_frames_raw} ({round(total_frames_raw / fps, 3)}s)")
    print(f"   实际总帧: {total_frames} ({total_seconds}s)")

    if warnings:
        print("\n⚠️  警告:")
        for warning in warnings:
            print(f"   - {warning}")


def main() -> int:
    parser = argparse.ArgumentParser(description="生成 ExplainLab 时间表")
    parser.add_argument(
        "--scripts-dir",
        type=str,
        default="public/scripts",
        help="场景脚本目录（默认: public/scripts）"
    )
    parser.add_argument(
        "--audio-dir",
        type=str,
        default="public/audio",
        help="TTS 音频目录（默认: public/audio）"
    )
    parser.add_argument(
        "--output",
        type=str,
        default="public/data/timeline.json",
        help="输出时间表文件（默认: public/data/timeline.json）"
    )
    parser.add_argument(
        "--buffer",
        type=float,
        default=0.6,
        help="每个场景的缓冲时间（秒，默认: 0.6）"
    )
    parser.add_argument(
        "--tts-input",
        type=str,
        help="TTS 输入文件（可选，用于获取场景标题）"
    )
    parser.add_argument(
        "--transition-frames",
        type=int,
        default=12,
        help="TransitionSeries 转场帧数（默认: 12，即 0.4秒 @ 30fps）"
    )

    args = parser.parse_args()

    try:
        scripts_dir = Path(args.scripts_dir).expanduser()
        audio_dir = Path(args.audio_dir).expanduser()
        output_path = Path(args.output).expanduser()
        tts_input_file = Path(args.tts_input).expanduser() if args.tts_input else None

        if not scripts_dir.exists():
            parser.error(f"场景脚本目录不存在: {scripts_dir}")

        if not audio_dir.exists():
            parser.error(f"音频目录不存在: {audio_dir}")

        generate_timeline(
            scripts_dir=scripts_dir,
            audio_dir=audio_dir,
            output_path=output_path,
            buffer_seconds=args.buffer,
            tts_input_file=tts_input_file,
            transition_frames=args.transition_frames
        )

        return 0

    except Exception as e:
        print(f"❌ 错误: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
