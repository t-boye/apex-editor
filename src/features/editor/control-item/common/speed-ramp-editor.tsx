import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Gauge,
  Plus,
  Trash2,
  Wand2,
  RotateCcw,
  Play,
  Pause,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import useSpeedRampStore, { SpeedEasing, SpeedPoint } from "../../store/use-speed-ramp-store";
import useStore from "../../store/use-store";
import { cn } from "@/lib/utils";

interface SpeedRampEditorProps {
  trackItemId: string;
  duration?: number; // in milliseconds (alias for clipDuration)
  clipDuration?: number; // in milliseconds
}

const SPEED_PRESETS = [
  { id: "smooth-slow", label: "Smooth Slow-Mo", icon: "🎬" },
  { id: "smooth-fast", label: "Smooth Fast", icon: "⚡" },
  { id: "ramp-up", label: "Ramp Up", icon: "📈" },
  { id: "ramp-down", label: "Ramp Down", icon: "📉" },
  { id: "freeze-frame", label: "Freeze Frame", icon: "❄️" },
] as const;

const EASING_OPTIONS: { value: SpeedEasing; label: string }[] = [
  { value: "linear", label: "Linear" },
  { value: "easeIn", label: "Ease In" },
  { value: "easeOut", label: "Ease Out" },
  { value: "easeInOut", label: "Ease In Out" },
  { value: "smooth", label: "Smooth" },
];

export default function SpeedRampEditor({
  trackItemId,
  duration,
  clipDuration: clipDurationProp,
}: SpeedRampEditorProps) {
  const clipDuration = duration ?? clipDurationProp ?? 0;
  const { playerRef, fps } = useStore();
  const {
    initSpeedRamp,
    addSpeedPoint,
    updateSpeedPoint,
    deleteSpeedPoint,
    toggleSpeedRamp,
    resetSpeedRamp,
    getSpeedRamp,
    getSpeedAtTime,
    hasSpeedRamp,
    applySpeedPreset,
    getNewDuration,
  } = useSpeedRampStore();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const speedRamp = getSpeedRamp(trackItemId);
  const isEnabled = speedRamp?.enabled ?? false;
  const points = speedRamp?.points ?? [];

  // Initialize speed ramp if not exists
  useEffect(() => {
    if (!speedRamp && clipDuration > 0) {
      initSpeedRamp(trackItemId, clipDuration);
    }
  }, [trackItemId, clipDuration, speedRamp, initSpeedRamp]);

  // Update current time from player
  useEffect(() => {
    const interval = setInterval(() => {
      if (playerRef?.current) {
        const frame = playerRef.current.getCurrentFrame();
        const timeMs = (frame / fps) * 1000;
        setCurrentTime(timeMs);
      }
    }, 50);
    return () => clearInterval(interval);
  }, [playerRef, fps]);

  // Draw speed graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isEnabled) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = 10;

    // Clear canvas
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;

    // Horizontal lines (speed levels)
    const speedLevels = [0.5, 1, 2, 3, 4];
    speedLevels.forEach((speed) => {
      const y = height - padding - ((speed / 4) * (height - padding * 2));
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();

      // Label
      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.font = "10px sans-serif";
      ctx.fillText(`${speed}x`, 2, y + 3);
    });

    // Draw speed curve
    ctx.strokeStyle = "#8b5cf6";
    ctx.lineWidth = 2;
    ctx.beginPath();

    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * clipDuration;
      const speed = getSpeedAtTime(trackItemId, t);
      const x = padding + (t / clipDuration) * (width - padding * 2);
      const y = height - padding - ((Math.min(speed, 4) / 4) * (height - padding * 2));

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Draw area under curve
    ctx.lineTo(width - padding, height - padding);
    ctx.lineTo(padding, height - padding);
    ctx.closePath();
    ctx.fillStyle = "rgba(139, 92, 246, 0.1)";
    ctx.fill();

    // Draw keyframe points
    points.forEach((point) => {
      const x = padding + (point.time / clipDuration) * (width - padding * 2);
      const y = height - padding - ((Math.min(point.speed, 4) / 4) * (height - padding * 2));

      ctx.beginPath();
      ctx.arc(x, y, selectedPointId === point.id ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = selectedPointId === point.id ? "#a78bfa" : "#8b5cf6";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Draw current time indicator
    const currentX = padding + (currentTime / clipDuration) * (width - padding * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(currentX, padding);
    ctx.lineTo(currentX, height - padding);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [points, clipDuration, selectedPointId, currentTime, isEnabled, trackItemId, getSpeedAtTime]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isEnabled) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const width = canvas.width;
      const height = canvas.height;
      const padding = 10;

      // Check if clicking on existing point
      for (const point of points) {
        const px = padding + (point.time / clipDuration) * (width - padding * 2);
        const py = height - padding - ((Math.min(point.speed, 4) / 4) * (height - padding * 2));

        if (Math.hypot(x - px, y - py) < 10) {
          setSelectedPointId(point.id);
          return;
        }
      }

      // Add new point at click position
      const time = ((x - padding) / (width - padding * 2)) * clipDuration;
      const speed = (1 - (y - padding) / (height - padding * 2)) * 4;

      if (time >= 0 && time <= clipDuration && speed >= 0.1 && speed <= 4) {
        const newId = addSpeedPoint(trackItemId, Math.round(time), Math.max(0.1, Math.min(4, speed)));
        setSelectedPointId(newId);
      }
    },
    [isEnabled, points, clipDuration, trackItemId, addSpeedPoint]
  );

  const selectedPoint = points.find((p) => p.id === selectedPointId);
  const currentSpeed = getSpeedAtTime(trackItemId, currentTime);
  const newDuration = getNewDuration(trackItemId, clipDuration);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <Gauge size={14} />
          Speed Ramping
        </Label>
        <div className="flex items-center gap-2">
          <Switch
            checked={isEnabled}
            onCheckedChange={() => toggleSpeedRamp(trackItemId)}
          />
        </div>
      </div>

      {isEnabled && (
        <>
          {/* Presets and controls */}
          <div className="flex gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm" className="h-7 text-xs gap-1 flex-1">
                  <Wand2 className="h-3 w-3" />
                  Presets
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Speed Presets</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {SPEED_PRESETS.map((preset) => (
                  <DropdownMenuItem
                    key={preset.id}
                    onClick={() => applySpeedPreset(trackItemId, preset.id, clipDuration)}
                  >
                    <span className="mr-2">{preset.icon}</span>
                    {preset.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => resetSpeedRamp(trackItemId)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset to normal speed</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* Speed graph canvas */}
          <div className="relative rounded-lg overflow-hidden border border-border/50">
            <canvas
              ref={canvasRef}
              width={260}
              height={120}
              className="w-full cursor-crosshair"
              onClick={handleCanvasClick}
            />
            <div className="absolute bottom-1 right-1 bg-black/60 px-1.5 py-0.5 rounded text-[10px] text-white">
              {currentSpeed.toFixed(2)}x
            </div>
          </div>

          {/* Instructions */}
          <p className="text-[10px] text-muted-foreground">
            Click on the graph to add speed points. Drag points to adjust.
          </p>

          {/* Selected point editor */}
          {selectedPoint && (
            <div className="bg-muted/30 rounded-lg p-3 space-y-3 border border-border/50">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">Edit Point</Label>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-destructive hover:text-destructive"
                  onClick={() => {
                    deleteSpeedPoint(trackItemId, selectedPoint.id);
                    setSelectedPointId(null);
                  }}
                  disabled={points.length <= 2}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label className="text-xs text-muted-foreground">Speed</Label>
                  <span className="text-xs text-muted-foreground">
                    {selectedPoint.speed.toFixed(2)}x
                  </span>
                </div>
                <Slider
                  value={[selectedPoint.speed]}
                  onValueChange={(v) =>
                    updateSpeedPoint(trackItemId, selectedPoint.id, { speed: v[0] })
                  }
                  min={0.1}
                  max={4}
                  step={0.05}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label className="text-xs text-muted-foreground">Time</Label>
                  <span className="text-xs text-muted-foreground">
                    {(selectedPoint.time / 1000).toFixed(2)}s
                  </span>
                </div>
                <Slider
                  value={[selectedPoint.time]}
                  onValueChange={(v) =>
                    updateSpeedPoint(trackItemId, selectedPoint.id, { time: v[0] })
                  }
                  min={0}
                  max={clipDuration}
                  step={10}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Easing</Label>
                <Select
                  value={selectedPoint.easing}
                  onValueChange={(v) =>
                    updateSpeedPoint(trackItemId, selectedPoint.id, {
                      easing: v as SpeedEasing,
                    })
                  }
                >
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EASING_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Duration info */}
          <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted/20 rounded px-2 py-1.5">
            <span>Original: {(clipDuration / 1000).toFixed(2)}s</span>
            <span>New: {(newDuration / 1000).toFixed(2)}s</span>
          </div>
        </>
      )}
    </div>
  );
}
