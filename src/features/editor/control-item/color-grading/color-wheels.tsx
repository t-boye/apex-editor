import { useState, useRef, useCallback, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import {
  IColorWheels,
  IColorWheelValue,
  DEFAULT_COLOR_WHEEL_VALUE,
  DEFAULT_COLOR_WHEELS
} from "../../interfaces/color-correction";

interface ColorWheelProps {
  label: string;
  value: IColorWheelValue;
  onChange: (value: IColorWheelValue) => void;
  size?: number;
}

const ColorWheel = ({ label, value, onChange, size = 100 }: ColorWheelProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const drawWheel = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 4;

    // Clear canvas
    ctx.clearRect(0, 0, size, size);

    // Draw color wheel gradient
    for (let angle = 0; angle < 360; angle++) {
      const startAngle = ((angle - 1) * Math.PI) / 180;
      const endAngle = ((angle + 1) * Math.PI) / 180;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      const gradient = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        radius
      );
      gradient.addColorStop(0, "#808080");
      gradient.addColorStop(1, `hsl(${angle}, 100%, 50%)`);
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    // Draw border
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw center point
    ctx.beginPath();
    ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.fill();

    // Draw current position indicator
    const indicatorAngle = (value.hue * Math.PI) / 180;
    const indicatorRadius = (value.saturation / 100) * (radius - 4);
    const indicatorX = centerX + Math.cos(indicatorAngle) * indicatorRadius;
    const indicatorY = centerY + Math.sin(indicatorAngle) * indicatorRadius;

    // Indicator shadow
    ctx.beginPath();
    ctx.arc(indicatorX, indicatorY, 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fill();

    // Indicator circle
    ctx.beginPath();
    ctx.arc(indicatorX, indicatorY, 6, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${value.hue}, ${value.saturation}%, 50%)`;
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [size, value.hue, value.saturation]);

  useEffect(() => {
    drawWheel();
  }, [drawWheel]);

  const handleMouseEvent = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDragging && e.type !== "mousedown") return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;

      const radius = size / 2 - 4;
      const distance = Math.min(Math.sqrt(x * x + y * y), radius);
      const angle = Math.atan2(y, x) * (180 / Math.PI);

      onChange({
        ...value,
        hue: (angle + 360) % 360,
        saturation: (distance / radius) * 100
      });
    },
    [isDragging, onChange, size, value]
  );

  const handleReset = () => {
    onChange({ ...DEFAULT_COLOR_WHEEL_VALUE });
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center justify-between w-full">
        <Label className="text-xs text-muted-foreground">{label}</Label>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={handleReset}
        >
          <RotateCcw size={12} />
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="cursor-crosshair rounded-full"
        onMouseDown={(e) => {
          setIsDragging(true);
          handleMouseEvent(e);
        }}
        onMouseMove={handleMouseEvent}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
      />
      <div className="w-full space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">Luminance</span>
          <span className="text-[10px] text-muted-foreground">
            {value.luminance > 0 ? "+" : ""}
            {value.luminance}
          </span>
        </div>
        <Slider
          value={[value.luminance]}
          onValueChange={(v) => onChange({ ...value, luminance: v[0] })}
          min={-100}
          max={100}
          step={1}
          className="h-1"
        />
      </div>
    </div>
  );
};

interface ColorWheelsProps {
  value: IColorWheels;
  onChange: (value: IColorWheels) => void;
}

export const ColorWheels = ({ value, onChange }: ColorWheelsProps) => {
  const handleWheelChange = (
    zone: "shadows" | "midtones" | "highlights",
    wheelValue: IColorWheelValue
  ) => {
    onChange({
      ...value,
      [zone]: wheelValue
    });
  };

  const handleMasterChange = (key: keyof IColorWheels["master"], v: number) => {
    onChange({
      ...value,
      master: {
        ...value.master,
        [key]: v
      }
    });
  };

  const handleResetAll = () => {
    onChange({ ...DEFAULT_COLOR_WHEELS });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">Color Wheels</Label>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs"
          onClick={handleResetAll}
        >
          Reset All
        </Button>
      </div>

      {/* Three-way color correction */}
      <div className="grid grid-cols-3 gap-3">
        <ColorWheel
          label="Shadows"
          value={value.shadows}
          onChange={(v) => handleWheelChange("shadows", v)}
          size={80}
        />
        <ColorWheel
          label="Midtones"
          value={value.midtones}
          onChange={(v) => handleWheelChange("midtones", v)}
          size={80}
        />
        <ColorWheel
          label="Highlights"
          value={value.highlights}
          onChange={(v) => handleWheelChange("highlights", v)}
          size={80}
        />
      </div>

      {/* Master controls */}
      <div className="space-y-3 pt-2 border-t border-border/50">
        <Label className="text-xs text-muted-foreground">Master Controls</Label>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs">Temperature</span>
            <span className="text-xs text-muted-foreground">
              {value.master.temperature}
            </span>
          </div>
          <Slider
            value={[value.master.temperature]}
            onValueChange={(v) => handleMasterChange("temperature", v[0])}
            min={-100}
            max={100}
            step={1}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs">Tint</span>
            <span className="text-xs text-muted-foreground">
              {value.master.tint}
            </span>
          </div>
          <Slider
            value={[value.master.tint]}
            onValueChange={(v) => handleMasterChange("tint", v[0])}
            min={-100}
            max={100}
            step={1}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs">Saturation</span>
            <span className="text-xs text-muted-foreground">
              {value.master.saturation}
            </span>
          </div>
          <Slider
            value={[value.master.saturation]}
            onValueChange={(v) => handleMasterChange("saturation", v[0])}
            min={-100}
            max={100}
            step={1}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs">Contrast</span>
            <span className="text-xs text-muted-foreground">
              {value.master.contrast}
            </span>
          </div>
          <Slider
            value={[value.master.contrast]}
            onValueChange={(v) => handleMasterChange("contrast", v[0])}
            min={-100}
            max={100}
            step={1}
          />
        </div>
      </div>
    </div>
  );
};

export default ColorWheels;
