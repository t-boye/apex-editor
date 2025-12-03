import { useEffect, useRef, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Play,
  Pause,
  Square,
  Circle,
  Grid3X3,
  Volume2,
  VolumeX,
  Maximize2,
  Settings2,
  RotateCcw,
  AudioLines
} from "lucide-react";
import { useMulticamStore } from "../store/use-multicam-store";
import {
  GridLayout,
  GRID_LAYOUTS,
  IMulticamAngle,
  IMulticamClip
} from "../interfaces/multicam";

interface MulticamViewerProps {
  className?: string;
  onAngleSwitch?: (angleId: string) => void;
}

const MulticamViewer = ({ className, onAngleSwitch }: MulticamViewerProps) => {
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMuted, setIsMuted] = useState(false);

  const {
    session,
    activeClipId,
    isRecording,
    previewAngleId,
    currentTime,
    isPlaying,
    setGridLayout,
    toggleLivePreview,
    toggleWaveforms,
    toggleTimecode,
    setAudioFollowVideo,
    switchAngle,
    startRecording,
    stopRecording,
    setPreviewAngle,
    setIsPlaying,
    getActiveClip
  } = useMulticamStore();

  const activeClip = getActiveClip();

  // Handle keyboard shortcuts for angle switching
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeClip) return;

      // Keys 1-9 for angle switching
      const key = parseInt(e.key);
      if (key >= 1 && key <= 9) {
        const angleIndex = key - 1;
        if (angleIndex < activeClip.angles.length) {
          const angle = activeClip.angles[angleIndex];
          switchAngle(angle.id);
          onAngleSwitch?.(angle.id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeClip, switchAngle, onAngleSwitch]);

  // Sync all video elements to current time
  useEffect(() => {
    videoRefs.current.forEach((video) => {
      if (Math.abs(video.currentTime * 1000 - currentTime) > 100) {
        video.currentTime = currentTime / 1000;
      }
    });
  }, [currentTime]);

  // Handle play/pause
  useEffect(() => {
    videoRefs.current.forEach((video) => {
      if (isPlaying) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [isPlaying]);

  const handleAngleClick = useCallback(
    (angle: IMulticamAngle) => {
      switchAngle(angle.id);
      onAngleSwitch?.(angle.id);
    },
    [switchAngle, onAngleSwitch]
  );

  const handleAngleHover = useCallback(
    (angleId: string | null) => {
      setPreviewAngle(angleId);
    },
    [setPreviewAngle]
  );

  const togglePlayPause = useCallback(() => {
    setIsPlaying(!isPlaying);
  }, [isPlaying, setIsPlaying]);

  const toggleRecord = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
      setIsPlaying(true);
    }
  }, [isRecording, startRecording, stopRecording, setIsPlaying]);

  const getGridStyles = (layout: GridLayout, angleCount: number) => {
    const config = GRID_LAYOUTS[layout];

    if (layout === "1+3") {
      return {
        gridTemplateColumns: "2fr 1fr",
        gridTemplateRows: "repeat(2, 1fr)"
      };
    }

    if (layout === "2+4") {
      return {
        gridTemplateColumns: "1fr 1fr 1fr",
        gridTemplateRows: "repeat(2, 1fr)"
      };
    }

    return {
      gridTemplateColumns: `repeat(${config.cols}, 1fr)`,
      gridTemplateRows: `repeat(${config.rows}, 1fr)`
    };
  };

  const getAngleCellStyles = (
    layout: GridLayout,
    index: number,
    isActive: boolean
  ) => {
    const baseStyles = cn(
      "relative overflow-hidden rounded-lg border-2 transition-all cursor-pointer",
      isActive
        ? "border-violet-500 ring-2 ring-violet-500/30"
        : "border-border/50 hover:border-border"
    );

    if (layout === "1+3" && index === 0) {
      return cn(baseStyles, "row-span-2");
    }

    if (layout === "2+4" && index < 2) {
      return cn(baseStyles, "col-span-1");
    }

    return baseStyles;
  };

  if (!session) {
    return (
      <div
        className={cn(
          "flex items-center justify-center h-full bg-muted/20",
          className
        )}
      >
        <div className="text-center text-muted-foreground">
          <Grid3X3 size={48} className="mx-auto mb-4 opacity-50" />
          <p className="text-sm">No multicam session active</p>
          <p className="text-xs mt-1">
            Create a session to start multi-camera editing
          </p>
        </div>
      </div>
    );
  }

  if (!activeClip) {
    return (
      <div
        className={cn(
          "flex items-center justify-center h-full bg-muted/20",
          className
        )}
      >
        <div className="text-center text-muted-foreground">
          <p className="text-sm">No clip selected</p>
          <p className="text-xs mt-1">Add angles to start editing</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/50">
        <div className="flex items-center gap-2">
          <Select
            value={session.gridLayout}
            onValueChange={(v) => setGridLayout(v as GridLayout)}
          >
            <SelectTrigger className="w-32 h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(GRID_LAYOUTS).map(([key, config]) => (
                <SelectItem key={key} value={key}>
                  {config.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 ml-2">
            <Switch
              id="waveforms"
              checked={session.showWaveforms}
              onCheckedChange={toggleWaveforms}
            />
            <Label htmlFor="waveforms" className="text-xs cursor-pointer">
              <AudioLines size={14} />
            </Label>
          </div>

          <div className="flex items-center gap-1">
            <Switch
              id="timecode"
              checked={session.showTimecode}
              onCheckedChange={toggleTimecode}
            />
            <Label htmlFor="timecode" className="text-xs cursor-pointer">
              TC
            </Label>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={isRecording ? "destructive" : "secondary"}>
            {isRecording ? "Recording" : "Preview"}
          </Badge>

          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={() => setIsMuted(!isMuted)}
          >
            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </Button>
        </div>
      </div>

      {/* Video Grid */}
      <div
        ref={containerRef}
        className="flex-1 p-2 gap-2"
        style={{
          display: "grid",
          ...getGridStyles(session.gridLayout, activeClip.angles.length)
        }}
      >
        {activeClip.angles.map((angle, index) => {
          const isActive = angle.id === activeClip.activeAngleId;
          const isPreview = angle.id === previewAngleId;

          return (
            <div
              key={angle.id}
              className={getAngleCellStyles(session.gridLayout, index, isActive)}
              onClick={() => handleAngleClick(angle)}
              onMouseEnter={() => handleAngleHover(angle.id)}
              onMouseLeave={() => handleAngleHover(null)}
              style={{ borderColor: isActive ? angle.color : undefined }}
            >
              {/* Video Preview */}
              <div className="absolute inset-0 bg-black">
                {/* Video element would go here - using placeholder */}
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
                  <span className="text-6xl font-bold text-gray-600">
                    {index + 1}
                  </span>
                </div>
              </div>

              {/* Angle Info Overlay */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                <Badge
                  className="text-xs"
                  style={{ backgroundColor: angle.color }}
                >
                  {index + 1}: {angle.name}
                </Badge>

                {session.showTimecode && (
                  <span className="text-[10px] font-mono bg-black/70 px-1.5 py-0.5 rounded text-white">
                    {formatTimecode(currentTime + angle.offset)}
                  </span>
                )}
              </div>

              {/* Waveform (if enabled) */}
              {session.showWaveforms && (
                <div className="absolute bottom-0 left-0 right-0 h-8 bg-black/50">
                  <div className="w-full h-full flex items-end px-1">
                    {/* Placeholder waveform visualization */}
                    {Array.from({ length: 50 }).map((_, i) => (
                      <div
                        key={i}
                        className="flex-1 mx-px"
                        style={{
                          height: `${Math.random() * 100}%`,
                          backgroundColor: isActive ? angle.color : "#6b7280"
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Active Indicator */}
              {isActive && (
                <div className="absolute inset-0 pointer-events-none">
                  <div
                    className="absolute top-0 left-0 w-full h-1"
                    style={{ backgroundColor: angle.color }}
                  />
                </div>
              )}

              {/* Preview Indicator */}
              {isPreview && !isActive && (
                <div className="absolute inset-0 bg-white/10 pointer-events-none" />
              )}

              {/* Keyboard Shortcut Hint */}
              <div className="absolute bottom-2 right-2">
                <span className="text-xs font-mono bg-black/70 px-1.5 py-0.5 rounded text-gray-300">
                  {index + 1}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 px-4 py-3 border-t border-border/50">
        <Button
          size="icon"
          variant="outline"
          className="h-10 w-10"
          onClick={togglePlayPause}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} />}
        </Button>

        <Button
          size="icon"
          variant={isRecording ? "destructive" : "outline"}
          className="h-10 w-10"
          onClick={toggleRecord}
        >
          {isRecording ? <Square size={18} /> : <Circle size={18} />}
        </Button>

        <div className="flex-1 max-w-md">
          <Slider
            value={[currentTime]}
            min={0}
            max={activeClip.duration || 10000}
            step={100}
            className="cursor-pointer"
          />
        </div>

        <span className="text-xs font-mono text-muted-foreground min-w-[80px]">
          {formatTimecode(currentTime)}
        </span>
      </div>

      {/* Audio Settings */}
      <div className="flex items-center gap-4 px-4 py-2 border-t border-border/50 bg-muted/20">
        <div className="flex items-center gap-2">
          <Switch
            id="audio-follow"
            checked={session.audioFollowVideo}
            onCheckedChange={setAudioFollowVideo}
          />
          <Label htmlFor="audio-follow" className="text-xs">
            Audio follows video
          </Label>
        </div>

        {!session.audioFollowVideo && (
          <Select
            value={session.selectedAngleForAudio || activeClip.angles[0]?.id}
            onValueChange={(v) =>
              useMulticamStore.getState().setAudioAngle(v)
            }
          >
            <SelectTrigger className="w-40 h-7 text-xs">
              <SelectValue placeholder="Select audio source" />
            </SelectTrigger>
            <SelectContent>
              {activeClip.angles.map((angle, index) => (
                <SelectItem key={angle.id} value={angle.id}>
                  {index + 1}: {angle.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
};

// Format milliseconds to timecode string
const formatTimecode = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const frames = Math.floor((ms % 1000) / (1000 / 30)); // Assuming 30fps

  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}:${frames
    .toString()
    .padStart(2, "0")}`;
};

export default MulticamViewer;
