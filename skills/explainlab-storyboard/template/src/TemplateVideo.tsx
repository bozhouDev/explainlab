import React, {useEffect, useMemo, useState} from 'react';
import {parseSrt} from '@remotion/captions';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, staticFile, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {CaptionBar} from './captions/CaptionBar';
import {retimeCaptionsToTimeline} from './captions/retimeCaptions';
import type {ScriptScene, Timeline} from './schema';
import {SceneFromScript} from './scenes/SceneFromScript';
import {BackgroundGrid} from './whiteboard/BackgroundGrid';

export type TemplateVideoProps = {
  captionStyle: 'bottom-single-line';
  transition: {type: 'fade' | 'slide'; durationInFrames: number};
  timeline: Timeline;
  captions: import('@remotion/captions').Caption[];
  scriptScenes: Record<string, ScriptScene | undefined>;
};

const TRANSITION_DURATION = 12; // 0.4秒 @ 30fps

const ScenePlaceholder: React.FC<{title: string}> = ({title}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill>
      <BackgroundGrid width={width} height={height} />
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 48,
          fontWeight: 700,
          color: '#1f2937',
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", Arial, sans-serif',
        }}
      >
        {title}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const TemplateVideo: React.FC<TemplateVideoProps> = ({timeline, captions, scriptScenes}) => {
  const [runtimeCaptions, setRuntimeCaptions] = useState<Caption[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(staticFile('data/subtitles.srt'));
        if (!res.ok) return;
        const srt = await res.text();
        const parsed = parseSrt({input: srt});
        if (!cancelled) setRuntimeCaptions(parsed.captions);
      } catch {
        // Ignore runtime load failures; fall back to props.
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const baseCaptions = runtimeCaptions && runtimeCaptions.length ? runtimeCaptions : captions;

  const captionsForRender = useMemo(() => {
    return timeline.meta.captionTiming === 'tts'
      ? retimeCaptionsToTimeline(baseCaptions, timeline)
      : baseCaptions;
  }, [baseCaptions, timeline]);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{zIndex: 1}}>
        <TransitionSeries>
          {timeline.scenes.map((scene, index) => {
            const script = scriptScenes[scene.id];
            const isLast = index === timeline.scenes.length - 1;

            return (
              <React.Fragment key={scene.id}>
                <TransitionSeries.Sequence
                  durationInFrames={scene.durationInFrames}
                >
                  <Audio src={staticFile(scene.audio)} />
                  {script ? (
                    <SceneFromScript scene={script} durationInFrames={scene.durationInFrames} />
                  ) : (
                    <ScenePlaceholder title={`Scene ${scene.id}`} />
                  )}
                </TransitionSeries.Sequence>

                {/* 场景之间添加淡入淡出转场，最后一个场景不需要 */}
                {!isLast && (
                  <TransitionSeries.Transition
                    presentation={fade()}
                    timing={linearTiming({durationInFrames: TRANSITION_DURATION})}
                  />
                )}
              </React.Fragment>
            );
          })}
        </TransitionSeries>
      </AbsoluteFill>

      <CaptionBar
        captions={captionsForRender}
        safeAreaRatio={timeline.meta.captionSafeAreaRatio}
      />
    </AbsoluteFill>
  );
};
