import { useState, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import { Palette, RotateCcw, Sun, Contrast, Thermometer } from "lucide-react";
import { ITrackItem, IVideo } from "@designcombo/types";
import { dispatch } from "@designcombo/events";
import { EDIT_OBJECT } from "@designcombo/state";
import {
  IColorCorrection,
  DEFAULT_COLOR_CORRECTION
} from "../../interfaces/color-correction";
import { ColorWheels } from "./color-wheels";
import { Curves } from "./curves";
import { HSLPanel } from "./hsl-panel";

interface ColorGradingProps {
  trackItem: ITrackItem & IVideo;
}

export const ColorGrading = ({ trackItem }: ColorGradingProps) => {
  const [colorCorrection, setColorCorrection] = useState<IColorCorrection>(
    (trackItem.details as any)?.colorCorrection || { ...DEFAULT_COLOR_CORRECTION }
  );

  useEffect(() => {
    const cc = (trackItem.details as any)?.colorCorrection;
    if (cc) {
      setColorCorrection(cc);
    }
  }, [trackItem]);

  const updateColorCorrection = (updates: Partial<IColorCorrection>) => {
    const newCC = { ...colorCorrection, ...updates };
    setColorCorrection(newCC);

    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            colorCorrection: newCC
          }
        }
      }
    });
  };

  const handleReset = () => {
    const resetCC = { ...DEFAULT_COLOR_CORRECTION };
    setColorCorrection(resetCC);

    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            colorCorrection: resetCC
          }
        }
      }
    });
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between h-12 px-4 border-b border-border/50">
        <div className="flex items-center gap-2">
          <Palette size={18} className="text-violet-400" />
          <span className="text-sm font-medium">Color Grading</span>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            checked={colorCorrection.enabled}
            onCheckedChange={(v) => updateColorCorrection({ enabled: v })}
          />
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleReset}>
            <RotateCcw size={14} />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          <Accordion type="multiple" defaultValue={["basic", "wheels"]} className="space-y-2">
            {/* Basic Adjustments */}
            <AccordionItem value="basic" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Sun size={14} />
                  <span className="text-xs font-medium">Basic</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                {/* Exposure */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Exposure</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.exposure > 0 ? "+" : ""}
                      {colorCorrection.exposure.toFixed(1)}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.exposure]}
                    onValueChange={(v) => updateColorCorrection({ exposure: v[0] })}
                    min={-5}
                    max={5}
                    step={0.1}
                  />
                </div>

                {/* Contrast */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Contrast</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.contrast}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.contrast]}
                    onValueChange={(v) => updateColorCorrection({ contrast: v[0] })}
                    min={-100}
                    max={100}
                    step={1}
                  />
                </div>

                {/* Highlights */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Highlights</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.highlights}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.highlights]}
                    onValueChange={(v) => updateColorCorrection({ highlights: v[0] })}
                    min={-100}
                    max={100}
                    step={1}
                  />
                </div>

                {/* Shadows */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Shadows</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.shadows}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.shadows]}
                    onValueChange={(v) => updateColorCorrection({ shadows: v[0] })}
                    min={-100}
                    max={100}
                    step={1}
                  />
                </div>

                {/* Whites */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Whites</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.whites}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.whites]}
                    onValueChange={(v) => updateColorCorrection({ whites: v[0] })}
                    min={-100}
                    max={100}
                    step={1}
                  />
                </div>

                {/* Blacks */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Blacks</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.blacks}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.blacks]}
                    onValueChange={(v) => updateColorCorrection({ blacks: v[0] })}
                    min={-100}
                    max={100}
                    step={1}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Color Adjustments */}
            <AccordionItem value="color" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Thermometer size={14} />
                  <span className="text-xs font-medium">Color</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                {/* Temperature */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Temperature</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.temperature}
                    </span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-blue-500 via-white to-orange-500 opacity-20" />
                    <Slider
                      value={[colorCorrection.temperature]}
                      onValueChange={(v) => updateColorCorrection({ temperature: v[0] })}
                      min={-100}
                      max={100}
                      step={1}
                    />
                  </div>
                </div>

                {/* Tint */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Tint</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.tint}
                    </span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-green-500 via-white to-pink-500 opacity-20" />
                    <Slider
                      value={[colorCorrection.tint]}
                      onValueChange={(v) => updateColorCorrection({ tint: v[0] })}
                      min={-100}
                      max={100}
                      step={1}
                    />
                  </div>
                </div>

                {/* Vibrance */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Vibrance</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.vibrance}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.vibrance]}
                    onValueChange={(v) => updateColorCorrection({ vibrance: v[0] })}
                    min={-100}
                    max={100}
                    step={1}
                  />
                </div>

                {/* Saturation */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-xs">Saturation</Label>
                    <span className="text-xs text-muted-foreground">
                      {colorCorrection.saturation}
                    </span>
                  </div>
                  <Slider
                    value={[colorCorrection.saturation]}
                    onValueChange={(v) => updateColorCorrection({ saturation: v[0] })}
                    min={-100}
                    max={100}
                    step={1}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Color Wheels */}
            <AccordionItem value="wheels" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-red-500 via-green-500 to-blue-500" />
                  <span className="text-xs font-medium">Color Wheels</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <ColorWheels
                  value={colorCorrection.wheels}
                  onChange={(wheels) => updateColorCorrection({ wheels })}
                />
              </AccordionContent>
            </AccordionItem>

            {/* Curves */}
            <AccordionItem value="curves" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Contrast size={14} />
                  <span className="text-xs font-medium">Curves</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <Curves
                  value={colorCorrection.curves}
                  onChange={(curves) => updateColorCorrection({ curves })}
                />
              </AccordionContent>
            </AccordionItem>

            {/* HSL */}
            <AccordionItem value="hsl" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Palette size={14} />
                  <span className="text-xs font-medium">HSL / Color</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <HSLPanel
                  value={colorCorrection.hsl}
                  onChange={(hsl) => updateColorCorrection({ hsl })}
                />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </ScrollArea>
    </div>
  );
};

export default ColorGrading;
