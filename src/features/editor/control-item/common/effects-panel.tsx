import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Plus,
  Trash2,
  ChevronDown,
  Sparkles,
  Wand2,
  GripVertical,
  Eye,
  EyeOff,
  Layers,
} from "lucide-react";
import { useState } from "react";
import useEffectsStore, { Effect, EffectType } from "../../store/use-effects-store";
import { cn } from "@/lib/utils";
import ColorPicker from "@/components/color-picker";

interface EffectsPanelProps {
  trackItemId: string;
}

const EFFECT_TYPES: { type: EffectType; label: string; icon: string; description: string }[] = [
  { type: "blur", label: "Blur", icon: "🌫️", description: "Gaussian or motion blur" },
  { type: "sharpen", label: "Sharpen", icon: "✨", description: "Enhance edge clarity" },
  { type: "vignette", label: "Vignette", icon: "🔘", description: "Darken edges" },
  { type: "grain", label: "Film Grain", icon: "📽️", description: "Add film-like texture" },
  { type: "chromatic-aberration", label: "Chromatic Aberration", icon: "🌈", description: "RGB color split" },
  { type: "glow", label: "Glow", icon: "💫", description: "Soft light effect" },
  { type: "pixelate", label: "Pixelate", icon: "🎮", description: "Retro pixel effect" },
  { type: "noise", label: "Noise", icon: "📺", description: "Static noise overlay" },
  { type: "sepia", label: "Sepia", icon: "🟤", description: "Warm vintage tone" },
  { type: "vintage", label: "Vintage", icon: "📷", description: "Classic film look" },
  { type: "duotone", label: "Duotone", icon: "🎨", description: "Two-color effect" },
  { type: "glitch", label: "Glitch", icon: "⚡", description: "Digital distortion" },
];

function EffectItem({
  effect,
  trackItemId,
  onRemove,
}: {
  effect: Effect;
  trackItemId: string;
  onRemove: () => void;
}) {
  const { updateEffect, toggleEffect } = useEffectsStore();
  const [isOpen, setIsOpen] = useState(true);

  const effectInfo = EFFECT_TYPES.find((t) => t.type === effect.type);

  const handleIntensityChange = (value: number) => {
    updateEffect(trackItemId, effect.id, { intensity: value });
  };

  const handleSettingChange = (key: string, value: number | string | boolean) => {
    updateEffect(trackItemId, effect.id, {
      settings: { ...effect.settings, [key]: value },
    });
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="bg-muted/30 rounded-lg border border-border/50 overflow-hidden">
        <CollapsibleTrigger asChild>
          <div
            className={cn(
              "flex items-center justify-between p-2 cursor-pointer hover:bg-muted/50 transition-colors",
              !effect.enabled && "opacity-50"
            )}
          >
            <div className="flex items-center gap-2">
              <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
              <span className="text-sm">{effectInfo?.icon}</span>
              <span className="text-sm font-medium">{effectInfo?.label}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleEffect(trackItemId, effect.id);
                }}
              >
                {effect.enabled ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  isOpen && "rotate-180"
                )}
              />
            </div>
          </div>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="p-3 pt-0 space-y-3 border-t border-border/30">
            {/* Intensity slider - common for all effects */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <Label className="text-xs text-muted-foreground">Intensity</Label>
                <span className="text-xs text-muted-foreground">{effect.intensity}%</span>
              </div>
              <Slider
                value={[effect.intensity]}
                onValueChange={(v) => handleIntensityChange(v[0])}
                min={0}
                max={100}
                step={1}
              />
            </div>

            {/* Effect-specific settings */}
            {effect.type === "blur" && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Radius</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.radius as number}px
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.radius as number]}
                    onValueChange={(v) => handleSettingChange("radius", v[0])}
                    min={0}
                    max={50}
                    step={1}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Type</Label>
                  <Select
                    value={effect.settings.type as string}
                    onValueChange={(v) => handleSettingChange("type", v)}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gaussian">Gaussian</SelectItem>
                      <SelectItem value="motion">Motion</SelectItem>
                      <SelectItem value="radial">Radial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {effect.type === "sharpen" && (
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label className="text-xs text-muted-foreground">Amount</Label>
                  <span className="text-xs text-muted-foreground">
                    {effect.settings.amount as number}%
                  </span>
                </div>
                <Slider
                  value={[effect.settings.amount as number]}
                  onValueChange={(v) => handleSettingChange("amount", v[0])}
                  min={0}
                  max={200}
                  step={1}
                />
              </div>
            )}

            {effect.type === "vignette" && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Size</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.size as number}%
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.size as number]}
                    onValueChange={(v) => handleSettingChange("size", v[0])}
                    min={0}
                    max={100}
                    step={1}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Roundness</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.roundness as number}%
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.roundness as number]}
                    onValueChange={(v) => handleSettingChange("roundness", v[0])}
                    min={0}
                    max={100}
                    step={1}
                  />
                </div>
              </>
            )}

            {effect.type === "grain" && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Amount</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.amount as number}%
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.amount as number]}
                    onValueChange={(v) => handleSettingChange("amount", v[0])}
                    min={0}
                    max={100}
                    step={1}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Size</Label>
                    <span className="text-xs text-muted-foreground">
                      {(effect.settings.size as number).toFixed(1)}
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.size as number]}
                    onValueChange={(v) => handleSettingChange("size", v[0])}
                    min={0.5}
                    max={3}
                    step={0.1}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Colored Grain</Label>
                  <Switch
                    checked={effect.settings.colored as boolean}
                    onCheckedChange={(v) => handleSettingChange("colored", v)}
                  />
                </div>
              </>
            )}

            {effect.type === "chromatic-aberration" && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Offset</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.offset as number}px
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.offset as number]}
                    onValueChange={(v) => handleSettingChange("offset", v[0])}
                    min={0}
                    max={20}
                    step={1}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Angle</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.angle as number}°
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.angle as number]}
                    onValueChange={(v) => handleSettingChange("angle", v[0])}
                    min={0}
                    max={360}
                    step={1}
                  />
                </div>
              </>
            )}

            {effect.type === "glow" && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Radius</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.radius as number}px
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.radius as number]}
                    onValueChange={(v) => handleSettingChange("radius", v[0])}
                    min={0}
                    max={50}
                    step={1}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Color</Label>
                  <ColorPicker
                    value={effect.settings.color as string}
                    format="hex"
                    onChange={(v) => handleSettingChange("color", v)}
                  />
                </div>
              </>
            )}

            {effect.type === "pixelate" && (
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label className="text-xs text-muted-foreground">Pixel Size</Label>
                  <span className="text-xs text-muted-foreground">
                    {effect.settings.size as number}px
                  </span>
                </div>
                <Slider
                  value={[effect.settings.size as number]}
                  onValueChange={(v) => handleSettingChange("size", v[0])}
                  min={1}
                  max={50}
                  step={1}
                />
              </div>
            )}

            {effect.type === "glitch" && (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">Slice Count</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.sliceCount as number}
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.sliceCount as number]}
                    onValueChange={(v) => handleSettingChange("sliceCount", v[0])}
                    min={1}
                    max={30}
                    step={1}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label className="text-xs text-muted-foreground">RGB Shift</Label>
                    <span className="text-xs text-muted-foreground">
                      {effect.settings.rgbShift as number}px
                    </span>
                  </div>
                  <Slider
                    value={[effect.settings.rgbShift as number]}
                    onValueChange={(v) => handleSettingChange("rgbShift", v[0])}
                    min={0}
                    max={20}
                    step={1}
                  />
                </div>
              </>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export default function EffectsPanel({ trackItemId }: EffectsPanelProps) {
  const {
    addEffect,
    removeEffect,
    getEffects,
    effectPresets,
    applyPreset,
    clearEffects,
  } = useEffectsStore();

  const effects = getEffects(trackItemId);

  const handleAddEffect = (type: EffectType) => {
    addEffect(trackItemId, type);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <Sparkles size={14} />
          Effects
        </Label>
        <div className="flex gap-1">
          {/* Presets dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                <Wand2 className="h-3 w-3" />
                Presets
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Effect Presets</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {effectPresets.map((preset) => (
                <DropdownMenuItem
                  key={preset.id}
                  onClick={() => applyPreset(trackItemId, preset.id)}
                >
                  {preset.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Add effect dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" className="h-7 text-xs gap-1">
                <Plus className="h-3 w-3" />
                Add
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Add Effect</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {EFFECT_TYPES.map((effectType) => (
                <DropdownMenuItem
                  key={effectType.type}
                  onClick={() => handleAddEffect(effectType.type)}
                  className="flex items-center gap-2"
                >
                  <span>{effectType.icon}</span>
                  <div className="flex flex-col">
                    <span className="text-sm">{effectType.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {effectType.description}
                    </span>
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {effects.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <Layers className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">No effects applied</p>
          <p className="text-xs mt-1">Click &quot;Add&quot; to add effects</p>
        </div>
      ) : (
        <ScrollArea className="max-h-[300px]">
          <div className="space-y-2">
            {effects.map((effect) => (
              <EffectItem
                key={effect.id}
                effect={effect}
                trackItemId={trackItemId}
                onRemove={() => removeEffect(trackItemId, effect.id)}
              />
            ))}
          </div>
        </ScrollArea>
      )}

      {effects.length > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs text-destructive hover:text-destructive"
          onClick={() => clearEffects(trackItemId)}
        >
          <Trash2 className="h-3 w-3 mr-1" />
          Clear All Effects
        </Button>
      )}
    </div>
  );
}
