import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, PlayerRef } from '@remotion/player';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Code2,
  Copy,
  Check,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  FPS,
  TOTAL_FRAMES,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  VOICEOVER_DURATION_SECONDS,
} from './audio/voiceover';
import { getActiveWordAtFrame } from './audio/wordTimings';
import { TrillionDollarComposition } from './remotion/TrillionDollarComposition';
import { getSceneAtFrame, SCENE_TIMELINE } from './timeline/sceneTimeline';

const formatTimecode = (frame: number): string => {
  const sec = frame / FPS;
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(2).padStart(5, '0');
  return `${String(m).padStart(2, '0')}:${s}`;
};

export default function App() {
  const playerRef = useRef<PlayerRef>(null);
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Sync React scrubber state cleanly with Remotion Player's frameupdate event
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrame = (e: { detail: { frame: number } }) => {
      setFrame(e.detail.frame);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    player.addEventListener('ended', onEnded);

    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
      player.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) p.pause();
    else p.play();
  }, [isPlaying]);

  const seekToFrame = useCallback((target: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(target)));
    playerRef.current?.seekTo(clamped);
    setFrame(clamped);
  }, []);

  const currentScene = useMemo(() => getSceneAtFrame(frame), [frame]);
  const activeWord = useMemo(() => getActiveWordAtFrame(frame), [frame]);

  const renderCmd =
    'npx remotion render src/remotion/index.ts TrillionDollarMorning out/trillion-dollar-morning.mp4 --codec=h264 --crf=16';

  const handleCopyCommand = () => {
    navigator.clipboard?.writeText(renderCmd);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0b0d13] text-[#f3f4f6]">
      {/* Minimal 3-Zone Top Bar */}
      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-8 border-b border-white/10 bg-[#0e1118] px-6">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            Trillion Dollar Morning
          </span>
          <span className="hidden sm:inline-block text-xs text-slate-400 whitespace-nowrap shrink-0">
            1080×1920 · 30 FPS · {VOICEOVER_DURATION_SECONDS.toFixed(2)}s
          </span>
        </div>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => setShowInspector((v) => !v)}
            className={`flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              showInspector ? 'text-amber-400' : ''
            }`}
          >
            <Clapperboard className="h-4 w-4" />
            <span>Scene Plan</span>
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-2 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Render MP4</span>
          </button>
        </div>
      </header>

      {/* Main 9:16 Viewport Area (Unobstructed Center) */}
      <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#080a0f] p-4 pb-28">
        <div
          className="relative flex items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-black shadow-2xl"
          style={{
            height: dockCollapsed ? 'calc(100vh - 88px)' : 'calc(100vh - 210px)',
            aspectRatio: '9 / 16',
            maxWidth: '94vw',
          }}
        >
          <Player
            ref={playerRef}
            component={TrillionDollarComposition}
            durationInFrames={TOTAL_FRAMES}
            compositionWidth={VIDEO_WIDTH}
            compositionHeight={VIDEO_HEIGHT}
            fps={FPS}
            style={{ width: '100%', height: '100%' }}
            controls={false}
            loop={false}
            initiallyMuted={muted}
            clickToPlay={true}
            spaceKeyToPlayOrPause={true}
          />
        </div>

        {/* Optional Scene Plan Inspector Drawer (Opens on Demand) */}
        {showInspector && (
          <aside className="absolute right-4 top-4 bottom-24 z-30 flex w-96 max-w-[90vw] flex-col overflow-hidden rounded-lg border border-white/12 bg-[#121621] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Master Voiceover Scene Plan
                </h2>
                <p className="text-xs text-slate-400">
                  8 Scenes · Synchronized to word timestamps
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInspector(false)}
                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close scene inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/8">
              {SCENE_TIMELINE.map((s) => {
                const active = s.sceneId === currentScene.sceneId;
                return (
                  <button
                    key={s.sceneId}
                    type="button"
                    onClick={() => seekToFrame(s.startFrame)}
                    className={`w-full text-left px-4 py-3 transition-colors hover:bg-white/5 ${
                      active ? 'bg-amber-500/10' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          active ? 'text-amber-400' : 'text-white'
                        }`}
                      >
                        {s.title}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
                        {s.startTime.toFixed(1)}s – {s.endTime.toFixed(1)}s
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">
                      {s.narrationSegment}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{s.lighting}</span>
                      <span aria-hidden="true">·</span>
                      <span>f{s.startFrame}–{s.endFrame}</span>
                      <span aria-hidden="true">·</span>
                      <span>{s.importantVisualEvents.length} anchors</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </main>

      {/* Unified Collapsible Bottom Control Dock */}
      <div
        className={`fixed bottom-4 left-1/2 z-30 w-[min(940px,94vw)] -translate-x-1/2 transition-transform duration-200 ${
          dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="flex items-center gap-1.5 rounded-t-md border border-b-0 border-white/12 bg-[#141824] px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Controls</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-lg border border-white/12 bg-[#141824] px-4 py-3 shadow-2xl">
          {/* Active Beat + Live Word Sync Readout */}
          <div className="mb-2 flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-amber-400 truncate">
                {currentScene.title}
              </span>
              <span className="text-slate-500" aria-hidden="true">
                /
              </span>
              <span className="text-slate-300 truncate">
                {activeWord ? `“${activeWord.punctuated_word}”` : '—'}
              </span>
            </div>
            <div className="font-mono-tabular text-xs text-slate-300 whitespace-nowrap shrink-0">
              {formatTimecode(frame)} / {formatTimecode(TOTAL_FRAMES)} · f{frame}/
              {TOTAL_FRAMES}
            </div>
          </div>

          {/* Scrubber Bar with Scene Cut Markers */}
          <div className="relative mb-2.5 flex items-center">
            <input
              type="range"
              min={0}
              max={TOTAL_FRAMES - 1}
              value={frame}
              onChange={(e) => seekToFrame(Number(e.target.value))}
              aria-label="Timeline frame scrubber"
              className="h-2 w-full cursor-pointer accent-amber-500"
            />
          </div>

          {/* Transport + Scene Chapters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => seekToFrame(frame - FPS)}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Step back 1 second"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => seekToFrame(frame + FPS)}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Step forward 1 second"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !muted;
                  setMuted(nextMuted);
                  if (playerRef.current) {
                    if (nextMuted) playerRef.current.mute();
                    else playerRef.current.unmute();
                  }
                }}
                className="ml-1 rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Scene Chapter Switcher */}
            <div className="flex items-center gap-1 overflow-x-auto">
              {SCENE_TIMELINE.map((s) => {
                const active = s.sceneId === currentScene.sceneId;
                return (
                  <button
                    key={s.sceneId}
                    type="button"
                    onClick={() => seekToFrame(s.startFrame)}
                    title={s.title}
                    className={`rounded px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-white/6 text-slate-300 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    S{s.index}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Standalone Remotion Export & CLI Render Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-xl rounded-lg border border-white/15 bg-[#121621] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Standalone Remotion MP4 Export
              </h2>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              Export this project and render a deterministic 1080×1920, 30 FPS
              H.264 MP4 with the uploaded voiceover audio track directly via
              Remotion CLI:
            </p>
            <div className="mt-4 rounded-md border border-white/10 bg-[#0b0d13] p-3">
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono-tabular text-xs text-amber-300 break-all">
                  {renderCmd}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  className="shrink-0 rounded bg-white/10 px-2.5 py-1.5 text-xs text-white hover:bg-white/20"
                >
                  {copiedCmd ? (
                    <span className="flex items-center gap-1">
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </span>
                  )}
                </button>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-400">
              <div>
                <span className="block font-medium text-slate-200">
                  Composition ID
                </span>
                <span>TrillionDollarMorning</span>
              </div>
              <div>
                <span className="block font-medium text-slate-200">
                  Total Duration
                </span>
                <span>
                  {TOTAL_FRAMES} frames ({VOICEOVER_DURATION_SECONDS}s)
                </span>
              </div>
              <div>
                <span className="block font-medium text-slate-200">
                  Entry Point
                </span>
                <span>src/remotion/index.ts</span>
              </div>
              <div>
                <span className="block font-medium text-slate-200">
                  Studio Preview
                </span>
                <span>npm run remotion:studio</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
