import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AudioWaveform,
  ZoomIn,
  ZoomOut,
  Scissors,
  Play,
  Pause,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";
import useStore from "../../store/use-store";
import { cn } from "@/lib/utils";

interface WaveformEditorProps {
  trackItemId: string;
  audioUrl: string;
  duration: number; // Total duration (ms)
  trimStart?: number; // Trim in point (ms)
  trimEnd?: number; // Trim out point (ms)
  onTrimChange?: (start: number, end: number) => void;
  onSplit?: (splitPoint: number) => void;
}

interface WaveformData {
  peaks: number[];
  duration: number;
}

async function generateWaveform(
  audioUrl: string,
  samples: number = 500
): Promise<WaveformData> {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

  try {
    const response = await fetch(audioUrl);
    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const rawData = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(rawData.length / samples);
    const peaks: number[] = [];

    for (let i = 0; i < samples; i++) {
      let sum = 0;
      for (let j = 0; j < blockSize; j++) {
        const index = i * blockSize + j;
        if (index < rawData.length) {
          sum += Math.abs(rawData[index]);
        }
      }
      peaks.push(sum / blockSize);
    }

    // Normalize peaks
    const maxPeak = Math.max(...peaks);
    const normalizedPeaks = peaks.map((p) => p / maxPeak);

    return {
      peaks: normalizedPeaks,
      duration: audioBuffer.duration * 1000, // Convert to ms
    };
  } finally {
    await audioContext.close();
  }
}

export default function WaveformEditor({
  trackItemId,
  audioUrl,
  duration,
  trimStart: initialTrimStart = 0,
  trimEnd: initialTrimEnd,
  onTrimChange,
  onSplit,
}: WaveformEditorProps) {
  const { playerRef, fps } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const clipDuration = duration;
  const [waveform, setWaveform] = useState<WaveformData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);
  const [isDragging, setIsDragging] = useState<"trim-start" | "trim-end" | "playhead" | null>(null);
  const [trimStart, setTrimStart] = useState(initialTrimStart);
  const [trimEnd, setTrimEnd] = useState(initialTrimEnd ?? duration);

  // Load waveform data
  useEffect(() => {
    if (!audioUrl) return;

    setIsLoading(true);
    generateWaveform(audioUrl)
      .then(setWaveform)
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [audioUrl]);

  // Update current time from player
  useEffect(() => {
    const interval = setInterval(() => {
      if (playerRef?.current) {
        const frame = playerRef.current.getCurrentFrame();
        const timeMs = (frame / fps) * 1000;
        setCurrentTime(Math.max(0, Math.min(timeMs, clipDuration)));
        setIsPlaying(!playerRef.current.isPlaying?.() === false);
      }
    }, 50);
    return () => clearInterval(interval);
  }, [playerRef, fps, clipDuration]);

  // Draw waveform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !waveform) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerY = height / 2;

    // Clear
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, width, height);

    // Calculate visible range based on zoom
    const visibleDuration = clipDuration / zoom;
    const startTime = scrollOffset;
    const endTime = startTime + visibleDuration;

    // Draw trim regions (dimmed)
    const trimStartX = (trimStart / visibleDuration) * width;
    const trimEndX = (trimEnd / visibleDuration) * width;

    if (trimStart > 0) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(0, 0, trimStartX, height);
    }
    if (trimEnd < clipDuration) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(trimEndX, 0, width - trimEndX, height);
    }

    // Draw selection
    if (selection) {
      const selStartX = ((selection.start - startTime) / visibleDuration) * width;
      const selEndX = ((selection.end - startTime) / visibleDuration) * width;
      ctx.fillStyle = "rgba(139, 92, 246, 0.2)";
      ctx.fillRect(selStartX, 0, selEndX - selStartX, height);
    }

    // Draw waveform
    const peaksInView = Math.ceil((visibleDuration / clipDuration) * waveform.peaks.length);
    const startPeak = Math.floor((startTime / clipDuration) * waveform.peaks.length);

    ctx.beginPath();
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 1;

    for (let i = 0; i < peaksInView && startPeak + i < waveform.peaks.length; i++) {
      const peak = waveform.peaks[startPeak + i];
      const x = (i / peaksInView) * width;
      const barHeight = peak * (height - 10);

      ctx.moveTo(x, centerY - barHeight / 2);
      ctx.lineTo(x, centerY + barHeight / 2);
    }
    ctx.stroke();

    // Draw center line
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    // Draw trim handles
    ctx.fillStyle = "#f59e0b";
    // Start handle
    ctx.fillRect(trimStartX - 2, 0, 4, height);
    ctx.beginPath();
    ctx.moveTo(trimStartX - 6, 0);
    ctx.lineTo(trimStartX + 2, 0);
    ctx.lineTo(trimStartX - 2, 10);
    ctx.closePath();
    ctx.fill();

    // End handle
    ctx.fillRect(trimEndX - 2, 0, 4, height);
    ctx.beginPath();
    ctx.moveTo(trimEndX - 2, 0);
    ctx.lineTo(trimEndX + 6, 0);
    ctx.lineTo(trimEndX + 2, 10);
    ctx.closePath();
    ctx.fill();

    // Draw playhead
    const playheadX = ((currentTime - startTime) / visibleDuration) * width;
    if (playheadX >= 0 && playheadX <= width) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, height);
      ctx.stroke();

      // Playhead triangle
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(playheadX - 6, 0);
      ctx.lineTo(playheadX + 6, 0);
      ctx.lineTo(playheadX, 8);
      ctx.closePath();
      ctx.fill();
    }

    // Time markers
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.font = "10px sans-serif";
    const markerInterval = visibleDuration > 5000 ? 1000 : 500;
    for (let t = Math.ceil(startTime / markerInterval) * markerInterval; t < endTime; t += markerInterval) {
      const x = ((t - startTime) / visibleDuration) * width;
      ctx.fillText(`${(t / 1000).toFixed(1)}s`, x + 2, height - 4);
    }
  }, [waveform, zoom, scrollOffset, currentTime, selection, clipDuration, trimStart, trimEnd]);

  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;

      const visibleDuration = clipDuration / zoom;
      const time = scrollOffset + (x / canvas.width) * visibleDuration;

      // Check if clicking near trim handles
      const trimStartX = ((trimStart - scrollOffset) / visibleDuration) * canvas.width;
      const trimEndX = ((trimEnd - scrollOffset) / visibleDuration) * canvas.width;

      if (Math.abs(x - trimStartX) < 10) {
        setIsDragging("trim-start");
      } else if (Math.abs(x - trimEndX) < 10) {
        setIsDragging("trim-end");
      } else {
        // Move playhead
        setIsDragging("playhead");
        seekToTime(time);
      }
    },
    [clipDuration, zoom, scrollOffset, trimStart, trimEnd]
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDragging) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;

      const visibleDuration = clipDuration / zoom;
      const time = Math.max(0, Math.min(clipDuration, scrollOffset + (x / canvas.width) * visibleDuration));

      if (isDragging === "trim-start") {
        const newStart = Math.min(time, trimEnd - 100);
        setTrimStart(newStart);
        onTrimChange?.(newStart, trimEnd);
      } else if (isDragging === "trim-end") {
        const newEnd = Math.max(time, trimStart + 100);
        setTrimEnd(newEnd);
        onTrimChange?.(trimStart, newEnd);
      } else if (isDragging === "playhead") {
        seekToTime(time);
      }
    },
    [isDragging, clipDuration, zoom, scrollOffset, trimStart, trimEnd, onTrimChange]
  );

  const handleCanvasMouseUp = useCallback(() => {
    setIsDragging(null);
  }, []);

  const seekToTime = (time: number) => {
    if (playerRef?.current) {
      const frame = Math.round((time / 1000) * fps);
      playerRef.current.seekTo(frame);
    }
  };

  const handlePlay = () => {
    if (playerRef?.current) {
      if (isPlaying) {
        playerRef.current.pause();
      } else {
        playerRef.current.play();
      }
    }
  };

  const handleSplit = () => {
    if (onSplit && currentTime > trimStart && currentTime < trimEnd) {
      onSplit(currentTime);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <AudioWaveform size={14} />
          Waveform Editor
        </Label>
      </div>

      {/* Waveform canvas */}
      <div ref={containerRef} className="relative rounded-lg overflow-hidden border border-border/50">
        {isLoading ? (
          <div className="h-[100px] flex items-center justify-center bg-muted/30">
            <span className="text-xs text-muted-foreground">Loading waveform...</span>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            width={280}
            height={100}
            className={cn(
              "w-full cursor-pointer",
              isDragging === "trim-start" || isDragging === "trim-end"
                ? "cursor-ew-resize"
                : "cursor-crosshair"
            )}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseUp}
          />
        )}
      </div>

      {/* Playback controls */}
      <div className="flex items-center justify-center gap-1">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => seekToTime(trimStart)}
              >
                <SkipBack className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Go to start</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <Button
          variant="secondary"
          size="icon"
          className="h-8 w-8"
          onClick={handlePlay}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </Button>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => seekToTime(trimEnd)}
              >
                <SkipForward className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Go to end</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <div className="w-px h-6 bg-border mx-1" />

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleSplit}
              >
                <Scissors className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Split at playhead</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Zoom control */}
      <div className="flex items-center gap-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setZoom(Math.max(1, zoom / 1.5))}
              >
                <ZoomOut className="h-3 w-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Zoom out</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <Slider
          value={[zoom]}
          onValueChange={(v) => setZoom(v[0])}
          min={1}
          max={10}
          step={0.1}
          className="flex-1"
        />

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setZoom(Math.min(10, zoom * 1.5))}
              >
                <ZoomIn className="h-3 w-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Zoom in</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Time info */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Position: {(currentTime / 1000).toFixed(2)}s</span>
        <span>Duration: {(clipDuration / 1000).toFixed(2)}s</span>
      </div>

      {/* Trim info */}
      <div className="flex items-center justify-between text-xs text-yellow-500/80 bg-yellow-500/10 rounded px-2 py-1">
        <span>Trim: {(trimStart / 1000).toFixed(2)}s</span>
        <span>→</span>
        <span>{(trimEnd / 1000).toFixed(2)}s</span>
      </div>
    </div>
  );
}
