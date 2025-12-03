import { useState, useRef, useCallback, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import {
  ICurves,
  ICurvePoint,
  DEFAULT_CURVE_POINTS,
  DEFAULT_CURVES
} from "../../interfaces/color-correction";

type CurveChannel = "rgb" | "red" | "green" | "blue";

const CHANNEL_COLORS: Record<CurveChannel, string> = {
  rgb: "#ffffff",
  red: "#ef4444",
  green: "#22c55e",
  blue: "#3b82f6"
};

interface CurveEditorProps {
  points: ICurvePoint[];
  onChange: (points: ICurvePoint[]) => void;
  color: string;
  width?: number;
  height?: number;
}

const CurveEditor = ({
  points,
  onChange,
  color,
  width = 200,
  height = 200
}: CurveEditorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const drawCurve = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const padding = 10;
    const graphWidth = width - padding * 2;
    const graphHeight = height - padding * 2;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw background grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;

    // Vertical lines
    for (let i = 0; i <= 4; i++) {
      const x = padding + (i / 4) * graphWidth;
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, height - padding);
      ctx.stroke();
    }

    // Horizontal lines
    for (let i = 0; i <= 4; i++) {
      const y = padding + (i / 4) * graphHeight;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // Draw diagonal reference line
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, padding);
    ctx.stroke();

    // Draw curve
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    // Sort points by x
    const sortedPoints = [...points].sort((a, b) => a.x - b.x);

    // Draw smooth curve through points
    if (sortedPoints.length > 0) {
      const firstPoint = sortedPoints[0];
      const startX = padding + (firstPoint.x / 255) * graphWidth;
      const startY = height - padding - (firstPoint.y / 255) * graphHeight;
      ctx.moveTo(startX, startY);

      for (let i = 1; i < sortedPoints.length; i++) {
        const point = sortedPoints[i];
        const x = padding + (point.x / 255) * graphWidth;
        const y = height - padding - (point.y / 255) * graphHeight;

        // Use quadratic curve for smooth lines
        const prevPoint = sortedPoints[i - 1];
        const prevX = padding + (prevPoint.x / 255) * graphWidth;
        const prevY = height - padding - (prevPoint.y / 255) * graphHeight;
        const cpX = (prevX + x) / 2;
        const cpY = (prevY + y) / 2;

        ctx.quadraticCurveTo(prevX, prevY, cpX, cpY);
      }

      // Draw to last point
      const lastPoint = sortedPoints[sortedPoints.length - 1];
      const lastX = padding + (lastPoint.x / 255) * graphWidth;
      const lastY = height - padding - (lastPoint.y / 255) * graphHeight;
      ctx.lineTo(lastX, lastY);
    }

    ctx.stroke();

    // Draw control points
    sortedPoints.forEach((point, index) => {
      const x = padding + (point.x / 255) * graphWidth;
      const y = height - padding - (point.y / 255) * graphHeight;

      ctx.beginPath();
      ctx.arc(x, y, selectedPoint === index ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = selectedPoint === index ? "#fff" : color;
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }, [points, width, height, color, selectedPoint]);

  useEffect(() => {
    drawCurve();
  }, [drawCurve]);

  const getPointAtPosition = (
    x: number,
    y: number
  ): { index: number; point: ICurvePoint } | null => {
    const padding = 10;
    const graphWidth = width - padding * 2;
    const graphHeight = height - padding * 2;

    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const px = padding + (point.x / 255) * graphWidth;
      const py = height - padding - (point.y / 255) * graphHeight;

      const distance = Math.sqrt((x - px) ** 2 + (y - py) ** 2);
      if (distance < 10) {
        return { index: i, point };
      }
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const existingPoint = getPointAtPosition(x, y);

    if (existingPoint) {
      setSelectedPoint(existingPoint.index);
      setIsDragging(true);
    } else {
      // Add new point
      const padding = 10;
      const graphWidth = width - padding * 2;
      const graphHeight = height - padding * 2;

      const newX = Math.round(((x - padding) / graphWidth) * 255);
      const newY = Math.round(((height - padding - y) / graphHeight) * 255);

      if (newX >= 0 && newX <= 255 && newY >= 0 && newY <= 255) {
        const newPoints = [...points, { x: newX, y: newY }].sort(
          (a, b) => a.x - b.x
        );
        onChange(newPoints);
        setSelectedPoint(newPoints.findIndex((p) => p.x === newX && p.y === newY));
        setIsDragging(true);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || selectedPoint === null) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const padding = 10;
    const graphWidth = width - padding * 2;
    const graphHeight = height - padding * 2;

    let newX = Math.round(((x - padding) / graphWidth) * 255);
    let newY = Math.round(((height - padding - y) / graphHeight) * 255);

    // Clamp values
    newX = Math.max(0, Math.min(255, newX));
    newY = Math.max(0, Math.min(255, newY));

    // Don't allow moving endpoints horizontally
    if (selectedPoint === 0) {
      newX = 0;
    } else if (selectedPoint === points.length - 1) {
      newX = 255;
    }

    const newPoints = [...points];
    newPoints[selectedPoint] = { x: newX, y: newY };
    onChange(newPoints.sort((a, b) => a.x - b.x));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const existingPoint = getPointAtPosition(x, y);

    // Remove point on double-click (except endpoints)
    if (existingPoint && existingPoint.index !== 0 && existingPoint.index !== points.length - 1) {
      const newPoints = points.filter((_, i) => i !== existingPoint.index);
      onChange(newPoints);
      setSelectedPoint(null);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="cursor-crosshair rounded-lg border border-border/50 bg-background/30"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
    />
  );
};

interface CurvesProps {
  value: ICurves;
  onChange: (value: ICurves) => void;
}

export const Curves = ({ value, onChange }: CurvesProps) => {
  const [activeChannel, setActiveChannel] = useState<CurveChannel>("rgb");

  const handleChannelChange = (channel: CurveChannel, points: ICurvePoint[]) => {
    onChange({
      ...value,
      [channel]: points
    });
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_CURVES });
  };

  const handleResetChannel = () => {
    onChange({
      ...value,
      [activeChannel]: [...DEFAULT_CURVE_POINTS]
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">Curves</Label>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs"
          onClick={handleReset}
        >
          Reset All
        </Button>
      </div>

      {/* Channel selector */}
      <div className="flex gap-1">
        {(["rgb", "red", "green", "blue"] as CurveChannel[]).map((channel) => (
          <Button
            key={channel}
            variant={activeChannel === channel ? "secondary" : "ghost"}
            size="sm"
            className="flex-1 h-7 text-xs"
            style={{
              color: activeChannel === channel ? CHANNEL_COLORS[channel] : undefined
            }}
            onClick={() => setActiveChannel(channel)}
          >
            {channel.toUpperCase()}
          </Button>
        ))}
      </div>

      {/* Curve editor */}
      <div className="flex flex-col items-center gap-2">
        <CurveEditor
          points={value[activeChannel]}
          onChange={(points) => handleChannelChange(activeChannel, points)}
          color={CHANNEL_COLORS[activeChannel]}
          width={220}
          height={180}
        />
        <div className="flex items-center justify-between w-full">
          <span className="text-[10px] text-muted-foreground">
            Click to add points, double-click to remove
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleResetChannel}
          >
            <RotateCcw size={12} />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Curves;
