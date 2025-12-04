import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Link,
  Unlink,
  Film,
  Music,
  RotateCcw,
  ArrowLeftRight,
} from "lucide-react";
import { useEffect, useRef, useCallback } from "react";
import useSplitEditStore from "../../store/use-split-edit-store";
import { cn } from "@/lib/utils";

interface SplitEditPanelProps {
  trackItemId: string;
  clipDuration: number; // in milliseconds
}

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const frames = Math.floor((ms % 1000) / 33.33); // Assuming 30fps
  return `${seconds}.${frames.toString().padStart(2, "0")}`;
}

export default function SplitEditPanel({
  trackItemId,
  clipDuration,
}: SplitEditPanelProps) {
  const {
    initSplitEdit,
    getSplitEdit,
    toggleSplitEdit,
    setVideoIn,
    setVideoOut,
    setAudioIn,
    setAudioOut,
    toggleLinked,
    applyJCut,
    applyLCut,
    resetToLinked,
    isSplit,
  } = useSplitEditStore();

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initSplitEdit(trackItemId, clipDuration);
  }, [trackItemId, clipDuration, initSplitEdit]);

  const edit = getSplitEdit(trackItemId);
  const hasSplit = isSplit(trackItemId);

  // Draw visualization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !edit) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const trackHeight = 25;
    const gap = 10;

    // Clear
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, width, height);

    // Calculate positions
    const scale = width / clipDuration;

    // Draw video track (top)
    const videoY = 15;
    ctx.fillStyle = "rgba(99, 102, 241, 0.2)";
    ctx.fillRect(0, videoY, width, trackHeight);

    // Video active region
    const videoStart = edit.videoIn * scale;
    const videoEnd = edit.videoOut * scale;
    ctx.fillStyle = "#6366f1";
    ctx.fillRect(videoStart, videoY, videoEnd - videoStart, trackHeight);

    // Video label
    ctx.fillStyle = "#ffffff";
    ctx.font = "10px sans-serif";
    ctx.fillText("Video", 4, videoY + 16);

    // Video icon
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(width - 20, videoY + 8);
    ctx.lineTo(width - 20, videoY + 17);
    ctx.lineTo(width - 12, videoY + 12.5);
    ctx.closePath();
    ctx.fill();

    // Draw audio track (bottom)
    const audioY = videoY + trackHeight + gap;
    ctx.fillStyle = "rgba(34, 197, 94, 0.2)";
    ctx.fillRect(0, audioY, width, trackHeight);

    // Audio active region
    const audioStart = edit.audioIn * scale;
    const audioEnd = edit.audioOut * scale;
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(audioStart, audioY, audioEnd - audioStart, trackHeight);

    // Audio label
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Audio", 4, audioY + 16);

    // Draw in/out markers
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;

    // Video markers
    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.moveTo(videoStart, videoY - 5);
    ctx.lineTo(videoStart, videoY + trackHeight + 5);
    ctx.moveTo(videoEnd, videoY - 5);
    ctx.lineTo(videoEnd, videoY + trackHeight + 5);
    ctx.stroke();

    // Audio markers (dashed if different from video)
    if (!edit.linked) {
      ctx.setLineDash([4, 2]);
    }
    ctx.strokeStyle = edit.linked ? "#ffffff" : "#22c55e";
    ctx.beginPath();
    ctx.moveTo(audioStart, audioY - 5);
    ctx.lineTo(audioStart, audioY + trackHeight + 5);
    ctx.moveTo(audioEnd, audioY - 5);
    ctx.lineTo(audioEnd, audioY + trackHeight + 5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw link indicator
    if (edit.linked) {
      ctx.strokeStyle = "#8b5cf6";
      ctx.lineWidth = 1;
      const linkX = (videoStart + videoEnd) / 2;
      ctx.beginPath();
      ctx.moveTo(linkX, videoY + trackHeight);
      ctx.lineTo(linkX, audioY);
      ctx.stroke();
    }

    // J/L Cut indicators
    if (hasSplit) {
      const inDiff = edit.audioIn - edit.videoIn;
      const outDiff = edit.audioOut - edit.videoOut;

      ctx.font = "9px sans-serif";
      ctx.fillStyle = "#fbbf24";

      if (inDiff < 0) {
        // J Cut - audio starts before video
        ctx.fillText("J", audioStart + 2, audioY + 10);
      }
      if (outDiff > 0) {
        // L Cut - audio ends after video
        ctx.fillText("L", audioEnd - 10, audioY + 10);
      }
    }
  }, [edit, clipDuration, hasSplit]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!edit || edit.linked) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const scale = canvas.width / clipDuration;
      const time = x / scale;

      const trackHeight = 25;
      const gap = 10;
      const videoY = 15;
      const audioY = videoY + trackHeight + gap;

      // Determine which track and which end was clicked
      if (y >= videoY && y <= videoY + trackHeight) {
        // Video track
        const videoMid = (edit.videoIn + edit.videoOut) / 2;
        if (time < videoMid) {
          setVideoIn(trackItemId, Math.round(time));
        } else {
          setVideoOut(trackItemId, Math.round(time));
        }
      } else if (y >= audioY && y <= audioY + trackHeight) {
        // Audio track
        const audioMid = (edit.audioIn + edit.audioOut) / 2;
        if (time < audioMid) {
          setAudioIn(trackItemId, Math.round(time));
        } else {
          setAudioOut(trackItemId, Math.round(time));
        }
      }
    },
    [edit, clipDuration, trackItemId, setVideoIn, setVideoOut, setAudioIn, setAudioOut]
  );

  if (!edit) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <ArrowLeftRight size={14} />
          Split Edit (J/L Cut)
        </Label>
        <Switch
          checked={edit.enabled}
          onCheckedChange={() => toggleSplitEdit(trackItemId)}
        />
      </div>

      {edit.enabled && (
        <>
          {/* Quick presets */}
          <div className="flex gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1 h-7 text-xs"
                    onClick={() => applyJCut(trackItemId, 500)}
                  >
                    J Cut
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Audio starts before video (0.5s)
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1 h-7 text-xs"
                    onClick={() => applyLCut(trackItemId, 500)}
                  >
                    L Cut
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Audio continues after video (0.5s)
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => resetToLinked(trackItemId)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset to linked</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* Visual timeline */}
          <div className="rounded-lg overflow-hidden border border-border/50">
            <canvas
              ref={canvasRef}
              width={260}
              height={85}
              className="w-full cursor-pointer"
              onClick={handleCanvasClick}
            />
          </div>

          {/* Link toggle */}
          <div className="flex items-center justify-between bg-muted/20 rounded-lg px-3 py-2">
            <div className="flex items-center gap-2">
              {edit.linked ? (
                <Link className="h-4 w-4 text-violet-400" />
              ) : (
                <Unlink className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="text-xs">
                {edit.linked ? "Linked (move together)" : "Unlinked (independent)"}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => toggleLinked(trackItemId)}
            >
              {edit.linked ? "Unlink" : "Link"}
            </Button>
          </div>

          {/* Manual controls */}
          {!edit.linked && (
            <div className="space-y-3">
              {/* Video controls */}
              <div className="bg-indigo-500/10 rounded-lg p-2 space-y-2">
                <div className="flex items-center gap-2">
                  <Film className="h-3.5 w-3.5 text-indigo-400" />
                  <Label className="text-xs font-medium text-indigo-400">Video</Label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">In Point</Label>
                    <Slider
                      value={[edit.videoIn]}
                      onValueChange={(v) => setVideoIn(trackItemId, v[0])}
                      min={0}
                      max={clipDuration}
                      step={10}
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {formatTime(edit.videoIn)}s
                    </span>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">Out Point</Label>
                    <Slider
                      value={[edit.videoOut]}
                      onValueChange={(v) => setVideoOut(trackItemId, v[0])}
                      min={0}
                      max={clipDuration}
                      step={10}
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {formatTime(edit.videoOut)}s
                    </span>
                  </div>
                </div>
              </div>

              {/* Audio controls */}
              <div className="bg-green-500/10 rounded-lg p-2 space-y-2">
                <div className="flex items-center gap-2">
                  <Music className="h-3.5 w-3.5 text-green-400" />
                  <Label className="text-xs font-medium text-green-400">Audio</Label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">In Point</Label>
                    <Slider
                      value={[edit.audioIn]}
                      onValueChange={(v) => setAudioIn(trackItemId, v[0])}
                      min={0}
                      max={clipDuration}
                      step={10}
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {formatTime(edit.audioIn)}s
                    </span>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">Out Point</Label>
                    <Slider
                      value={[edit.audioOut]}
                      onValueChange={(v) => setAudioOut(trackItemId, v[0])}
                      min={0}
                      max={clipDuration}
                      step={10}
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {formatTime(edit.audioOut)}s
                    </span>
                  </div>
                </div>
              </div>

              {/* Offset info */}
              {hasSplit && (
                <div className="text-[10px] text-muted-foreground text-center">
                  {edit.audioIn < edit.videoIn && (
                    <span className="text-yellow-500">
                      J Cut: Audio starts {formatTime(edit.videoIn - edit.audioIn)}s early
                    </span>
                  )}
                  {edit.audioOut > edit.videoOut && (
                    <span className="text-yellow-500">
                      {edit.audioIn < edit.videoIn && " • "}
                      L Cut: Audio ends {formatTime(edit.audioOut - edit.videoOut)}s late
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
