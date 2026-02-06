import type {Caption} from '@remotion/captions';
import type {Timeline} from '../schema';

type SceneMap = {
  id: string;
  ttsStartMs: number;
  ttsEndMs: number;
  videoStartMs: number;
};

const buildSceneMap = (timeline: Timeline): SceneMap[] => {
  let ttsCursorMs = 0;
  return timeline.scenes.map((s) => {
    const ttsStartMs = ttsCursorMs;
    const ttsEndMs = ttsStartMs + s.ttsSeconds * 1000;
    const videoStartMs = s.startSeconds * 1000;
    ttsCursorMs = ttsEndMs;
    return {id: s.id, ttsStartMs, ttsEndMs, videoStartMs};
  });
};

const findSceneForCaption = (maps: SceneMap[], captionStartMs: number): SceneMap | null => {
  for (const m of maps) {
    if (captionStartMs >= m.ttsStartMs && captionStartMs < m.ttsEndMs) return m;
  }
  return maps[maps.length - 1] ?? null;
};

export const retimeCaptionsToTimeline = (captions: Caption[], timeline: Timeline): Caption[] => {
  const maps = buildSceneMap(timeline);
  if (!maps.length) return captions;

  return captions.map((c) => {
    const m = findSceneForCaption(maps, c.startMs);
    if (!m) return c;
    const offsetMs = m.videoStartMs - m.ttsStartMs;
    return {
      ...c,
      startMs: Math.round(c.startMs + offsetMs),
      endMs: Math.round(c.endMs + offsetMs),
      timestampMs: c.timestampMs == null ? null : Math.round(c.timestampMs + offsetMs),
    };
  });
};

