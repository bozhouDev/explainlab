import { Composition, staticFile } from 'remotion';
import type { CalculateMetadataFunction } from 'remotion';
import {parseSrt} from '@remotion/captions';
import {TemplateVideo} from './TemplateVideo';
import {SceneFromScript} from './scenes/SceneFromScript';
import type {ScriptScene, Timeline} from './schema';
import type {TemplateVideoProps} from './TemplateVideo';

const importNode = async <T,>(specifier: string): Promise<T> => {
  // Avoid bundlers trying to resolve Node builtins for the Studio (browser bundle).
  const fn = new Function('s', 'return import(s)') as (s: string) => Promise<unknown>;
  return (await fn(specifier)) as T;
};

const readPublicText = async (publicPath: string): Promise<string> => {
  const url = staticFile(publicPath);
  if (typeof window !== 'undefined') {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch: ${publicPath} (${res.status})`);
    return await res.text();
  }

  const fs = await importNode<typeof import('node:fs/promises')>('node:fs/promises');
  const path = await importNode<typeof import('node:path')>('node:path');

  const rel = decodeURIComponent(url.replace(/^\//, ''));
  const filePath = path.join(process.cwd(), 'public', rel);
  return await fs.readFile(filePath, 'utf-8');
};

const readJson = async <T,>(publicPath: string): Promise<T> => {
  const txt = await readPublicText(publicPath);
  return JSON.parse(txt) as T;
};

const readText = readPublicText;

const discoverSceneIds = async (): Promise<string[]> => {
  // In browser, try fetching a directory listing or fall back to timeline scenes
  if (typeof window !== 'undefined') {
    // Browser: load timeline first to get scene IDs
    try {
      const timeline = await readJson<Timeline>('data/timeline.json');
      return timeline.scenes.map((s) => s.id);
    } catch {
      return [];
    }
  }

  // Node: read scripts directory
  const fs = await importNode<typeof import('node:fs/promises')>('node:fs/promises');
  const path = await importNode<typeof import('node:path')>('node:path');
  const scriptsDir = path.join(process.cwd(), 'public', 'scripts');

  try {
    const entries = await fs.readdir(scriptsDir, { withFileTypes: true });
    const sceneIds: string[] = [];
    for (const entry of entries) {
      if (entry.isDirectory() && entry.name.startsWith('scene-')) {
        const id = entry.name.replace('scene-', '');
        sceneIds.push(id);
      }
    }
    return sceneIds.sort();
  } catch {
    return [];
  }
};

const calculateMetadata: CalculateMetadataFunction<
  Omit<TemplateVideoProps, 'timeline' | 'captions' | 'scriptScenes'>
> = async ({props}) => {
  const timeline = await readJson<Timeline>('data/timeline.json');
  const srt = await readText('data/subtitles.srt');
  const { captions } = parseSrt({ input: srt });

  // Dynamically discover scene IDs
  const sceneIds = await discoverSceneIds();
  const scenePromises = sceneIds.map(async (id) => {
    try {
      const scene = await readJson<ScriptScene>(`scripts/scene-${id}/scene.json`);
      return [id, scene] as const;
    } catch {
      return [id, undefined] as const;
    }
  });
  const sceneResults = await Promise.all(scenePromises);
  const scriptScenes: Record<string, ScriptScene | undefined> = {};
  for (const [id, scene] of sceneResults) {
    scriptScenes[id] = scene;
  }

  const fps = timeline.meta.fps ?? 30;
  const durationInFrames = timeline.meta.totalFrames;

  return {
    fps,
    durationInFrames,
    width: 1920,
    height: 1080,
    props: {
      ...props,
      captionStyle: 'bottom-single-line',
      transition: { type: 'fade', durationInFrames: 12 },
      timeline,
      captions,
      scriptScenes,
    } satisfies TemplateVideoProps,
    defaultOutName: 'template.mp4',
  };
};

// Demo scene metadata calculator
const calculateDemoMetadata: CalculateMetadataFunction<{
  scene: ScriptScene;
  durationInFrames: number;
}> = async () => {
  const scene = await readJson<ScriptScene>('scripts/scene-demo/scene.json');
  const fps = 30;
  const durationInFrames = fps * 15; // 15 seconds

  return {
    fps,
    durationInFrames,
    width: 1920,
    height: 1080,
    props: {
      scene,
      durationInFrames,
    },
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="VideoTemplateLandscape"
        component={TemplateVideo}
        durationInFrames={1}
        fps={30}
        width={1920}
        height={1080}
        calculateMetadata={calculateMetadata}
        defaultProps={{
          captionStyle: 'bottom-single-line',
          transition: { type: 'fade', durationInFrames: 12 },
          timeline: { meta: { fps: 30, totalSeconds: 0, totalFrames: 1 }, scenes: [] },
          captions: [],
          scriptScenes: {},
        } as TemplateVideoProps}
      />
      <Composition
        id="ComponentDemo"
        component={SceneFromScript}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
        calculateMetadata={calculateDemoMetadata}
        defaultProps={{
          scene: { id: 'demo', title: 'Demo', layers: [] },
          durationInFrames: 450,
        }}
      />
    </>
  );
};
