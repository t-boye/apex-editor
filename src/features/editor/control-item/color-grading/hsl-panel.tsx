import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RotateCcw } from "lucide-react";
import {
  IHSLPanel,
  HSLColorZone,
  IHSLAdjustment,
  DEFAULT_HSL_ADJUSTMENT,
  DEFAULT_HSL_PANEL
} from "../../interfaces/color-correction";

const COLOR_ZONES: { key: HSLColorZone; label: string; color: string; hue: number }[] = [
  { key: "red", label: "Red", color: "#ef4444", hue: 0 },
  { key: "orange", label: "Orange", color: "#f97316", hue: 30 },
  { key: "yellow", label: "Yellow", color: "#eab308", hue: 60 },
  { key: "green", label: "Green", color: "#22c55e", hue: 120 },
  { key: "cyan", label: "Cyan", color: "#06b6d4", hue: 180 },
  { key: "blue", label: "Blue", color: "#3b82f6", hue: 240 },
  { key: "purple", label: "Purple", color: "#a855f7", hue: 270 },
  { key: "magenta", label: "Magenta", color: "#ec4899", hue: 330 }
];

type AdjustmentType = "hue" | "saturation" | "luminance";

interface ColorZoneSliderProps {
  zone: HSLColorZone;
  zoneInfo: (typeof COLOR_ZONES)[0];
  adjustment: IHSLAdjustment;
  type: AdjustmentType;
  onChange: (zone: HSLColorZone, type: AdjustmentType, value: number) => void;
}

const ColorZoneSlider = ({
  zone,
  zoneInfo,
  adjustment,
  type,
  onChange
}: ColorZoneSliderProps) => {
  const value = adjustment[type];
  const min = type === "hue" ? -180 : -100;
  const max = type === "hue" ? 180 : 100;

  return (
    <div className="flex items-center gap-2">
      <div
        className="w-3 h-3 rounded-full flex-shrink-0"
        style={{ backgroundColor: zoneInfo.color }}
      />
      <span className="text-xs w-14 flex-shrink-0">{zoneInfo.label}</span>
      <Slider
        value={[value]}
        onValueChange={(v) => onChange(zone, type, v[0])}
        min={min}
        max={max}
        step={1}
        className="flex-1"
      />
      <span className="text-xs text-muted-foreground w-8 text-right">
        {value > 0 ? "+" : ""}
        {value}
      </span>
    </div>
  );
};

interface HSLPanelProps {
  value: IHSLPanel;
  onChange: (value: IHSLPanel) => void;
}

export const HSLPanel = ({ value, onChange }: HSLPanelProps) => {
  const handleChange = (
    zone: HSLColorZone,
    type: AdjustmentType,
    newValue: number
  ) => {
    onChange({
      ...value,
      [zone]: {
        ...value[zone],
        [type]: newValue
      }
    });
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_HSL_PANEL });
  };

  const handleResetZone = (zone: HSLColorZone) => {
    onChange({
      ...value,
      [zone]: { ...DEFAULT_HSL_ADJUSTMENT }
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">HSL / Color</Label>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs"
          onClick={handleReset}
        >
          Reset All
        </Button>
      </div>

      <Tabs defaultValue="hue" className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-8">
          <TabsTrigger value="hue" className="text-xs">
            Hue
          </TabsTrigger>
          <TabsTrigger value="saturation" className="text-xs">
            Saturation
          </TabsTrigger>
          <TabsTrigger value="luminance" className="text-xs">
            Luminance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hue" className="space-y-2 mt-3">
          <p className="text-[10px] text-muted-foreground mb-2">
            Shift the hue of specific color ranges
          </p>
          {COLOR_ZONES.map((zone) => (
            <ColorZoneSlider
              key={zone.key}
              zone={zone.key}
              zoneInfo={zone}
              adjustment={value[zone.key]}
              type="hue"
              onChange={handleChange}
            />
          ))}
        </TabsContent>

        <TabsContent value="saturation" className="space-y-2 mt-3">
          <p className="text-[10px] text-muted-foreground mb-2">
            Adjust saturation of specific color ranges
          </p>
          {COLOR_ZONES.map((zone) => (
            <ColorZoneSlider
              key={zone.key}
              zone={zone.key}
              zoneInfo={zone}
              adjustment={value[zone.key]}
              type="saturation"
              onChange={handleChange}
            />
          ))}
        </TabsContent>

        <TabsContent value="luminance" className="space-y-2 mt-3">
          <p className="text-[10px] text-muted-foreground mb-2">
            Adjust brightness of specific color ranges
          </p>
          {COLOR_ZONES.map((zone) => (
            <ColorZoneSlider
              key={zone.key}
              zone={zone.key}
              zoneInfo={zone}
              adjustment={value[zone.key]}
              type="luminance"
              onChange={handleChange}
            />
          ))}
        </TabsContent>
      </Tabs>

      {/* Color preview bar */}
      <div className="mt-2 p-2 rounded-lg border border-border/50 bg-background/30">
        <div className="flex gap-0.5 h-4 rounded overflow-hidden">
          {COLOR_ZONES.map((zone) => (
            <div
              key={zone.key}
              className="flex-1 cursor-pointer hover:scale-y-125 transition-transform"
              style={{
                backgroundColor: zone.color,
                filter: `
                  hue-rotate(${value[zone.key].hue}deg)
                  saturate(${1 + value[zone.key].saturation / 100})
                  brightness(${1 + value[zone.key].luminance / 100})
                `
              }}
              title={`${zone.label}: H${value[zone.key].hue} S${value[zone.key].saturation} L${value[zone.key].luminance}`}
              onClick={() => handleResetZone(zone.key)}
            />
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground text-center mt-1">
          Click a color to reset
        </p>
      </div>
    </div>
  );
};

export default HSLPanel;
