import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Diamond, Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import useKeyframeStore, {
  KeyframeProperty,
  EasingType,
  Keyframe,
} from "../../store/use-keyframe-store";
import useStore from "../../store/use-store";
import { cn } from "@/lib/utils";

interface KeyframeEditorProps {
  trackItemId: string;
  property: KeyframeProperty;
  label: string;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  currentValue: number;
  onChange: (value: number) => void;
  unit?: string;
}

const EASING_OPTIONS: { value: EasingType; label: string }[] = [
  { value: "linear", label: "Linear" },
  { value: "easeIn", label: "Ease In" },
  { value: "easeOut", label: "Ease Out" },
  { value: "easeInOut", label: "Ease In Out" },
];

export default function KeyframeEditor({
  trackItemId,
  property,
  label,
  min,
  max,
  step = 1,
  defaultValue,
  currentValue,
  onChange,
  unit = "",
}: KeyframeEditorProps) {
  const { playerRef, fps } = useStore();
  const {
    addKeyframe,
    deleteKeyframe,
    updateKeyframe,
    getKeyframesForProperty,
    getInterpolatedValue,
    hasKeyframes,
  } = useKeyframeStore();

  const [localValue, setLocalValue] = useState(currentValue);
  const [currentTime, setCurrentTime] = useState(0);
  const [keyframes, setKeyframes] = useState<Keyframe[]>([]);
  const [selectedKeyframe, setSelectedKeyframe] = useState<Keyframe | null>(null);

  // Get current playback time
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

  // Update keyframes list
  useEffect(() => {
    const kfs = getKeyframesForProperty(trackItemId, property);
    setKeyframes(kfs);
  }, [trackItemId, property, getKeyframesForProperty]);

  // Update local value based on keyframes and current time
  useEffect(() => {
    if (hasKeyframes(trackItemId, property)) {
      const interpolatedValue = getInterpolatedValue(
        trackItemId,
        property,
        currentTime,
        defaultValue
      );
      setLocalValue(interpolatedValue);
    } else {
      setLocalValue(currentValue);
    }
  }, [
    currentTime,
    trackItemId,
    property,
    hasKeyframes,
    getInterpolatedValue,
    currentValue,
    defaultValue,
  ]);

  // Find keyframe at current time
  const keyframeAtCurrentTime = keyframes.find(
    (kf) => Math.abs(kf.time - currentTime) < 50
  );

  // Find previous and next keyframes
  const prevKeyframe = keyframes
    .filter((kf) => kf.time < currentTime - 50)
    .sort((a, b) => b.time - a.time)[0];
  const nextKeyframe = keyframes
    .filter((kf) => kf.time > currentTime + 50)
    .sort((a, b) => a.time - b.time)[0];

  const handleAddKeyframe = useCallback(() => {
    addKeyframe(trackItemId, {
      time: currentTime,
      property,
      value: localValue,
      easing: "easeInOut",
    });
  }, [addKeyframe, trackItemId, currentTime, property, localValue]);

  const handleDeleteKeyframe = useCallback(() => {
    if (keyframeAtCurrentTime) {
      deleteKeyframe(trackItemId, property, keyframeAtCurrentTime.id);
    }
  }, [deleteKeyframe, trackItemId, property, keyframeAtCurrentTime]);

  const handleValueChange = useCallback(
    (value: number) => {
      setLocalValue(value);

      if (keyframeAtCurrentTime) {
        // Update existing keyframe
        updateKeyframe(trackItemId, keyframeAtCurrentTime.id, { value });
      }

      onChange(value);
    },
    [keyframeAtCurrentTime, updateKeyframe, trackItemId, onChange]
  );

  const handleGoToPrevKeyframe = useCallback(() => {
    if (prevKeyframe && playerRef?.current) {
      const frame = Math.round((prevKeyframe.time / 1000) * fps);
      playerRef.current.seekTo(frame);
    }
  }, [prevKeyframe, playerRef, fps]);

  const handleGoToNextKeyframe = useCallback(() => {
    if (nextKeyframe && playerRef?.current) {
      const frame = Math.round((nextKeyframe.time / 1000) * fps);
      playerRef.current.seekTo(frame);
    }
  }, [nextKeyframe, playerRef, fps]);

  const handleEasingChange = useCallback(
    (easing: EasingType) => {
      if (keyframeAtCurrentTime) {
        updateKeyframe(trackItemId, keyframeAtCurrentTime.id, { easing });
      }
    },
    [keyframeAtCurrentTime, updateKeyframe, trackItemId]
  );

  const isKeyframed = hasKeyframes(trackItemId, property);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
          {label}
          {isKeyframed && (
            <Diamond className="w-3 h-3 text-yellow-500 fill-yellow-500" />
          )}
        </Label>
        <div className="flex items-center gap-1">
          {/* Navigation buttons */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={handleGoToPrevKeyframe}
                  disabled={!prevKeyframe}
                >
                  <ChevronLeft className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Previous keyframe</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Add/Remove keyframe button */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-6 w-6",
                    keyframeAtCurrentTime && "text-yellow-500"
                  )}
                  onClick={
                    keyframeAtCurrentTime
                      ? handleDeleteKeyframe
                      : handleAddKeyframe
                  }
                >
                  {keyframeAtCurrentTime ? (
                    <Diamond className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Diamond className="h-3.5 w-3.5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {keyframeAtCurrentTime ? "Remove keyframe" : "Add keyframe"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={handleGoToNextKeyframe}
                  disabled={!nextKeyframe}
                >
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Next keyframe</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Slider
          value={[localValue]}
          onValueChange={(v) => handleValueChange(v[0])}
          min={min}
          max={max}
          step={step}
          className="flex-1"
        />
        <Input
          type="number"
          value={localValue.toFixed(step < 1 ? 2 : 0)}
          onChange={(e) => handleValueChange(Number(e.target.value))}
          className="w-16 h-7 text-xs text-center"
          min={min}
          max={max}
          step={step}
        />
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>

      {/* Easing selector - only show when on a keyframe */}
      {keyframeAtCurrentTime && (
        <div className="flex items-center gap-2 mt-1">
          <Label className="text-xs text-muted-foreground">Easing:</Label>
          <Select
            value={keyframeAtCurrentTime.easing}
            onValueChange={(v) => handleEasingChange(v as EasingType)}
          >
            <SelectTrigger className="h-7 text-xs flex-1">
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
      )}

      {/* Keyframe timeline mini-view */}
      {isKeyframed && (
        <div className="relative h-4 bg-muted/30 rounded mt-1">
          {keyframes.map((kf) => {
            // Calculate position (assuming clip is trackItem duration)
            const position = (kf.time / 10000) * 100; // Rough estimate
            return (
              <div
                key={kf.id}
                className={cn(
                  "absolute top-1/2 -translate-y-1/2 w-2 h-2 cursor-pointer transition-transform hover:scale-125",
                  kf.id === keyframeAtCurrentTime?.id
                    ? "text-yellow-500"
                    : "text-muted-foreground"
                )}
                style={{ left: `${Math.min(position, 95)}%` }}
                title={`${kf.value.toFixed(2)} at ${(kf.time / 1000).toFixed(2)}s`}
              >
                <Diamond className="w-full h-full fill-current" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
