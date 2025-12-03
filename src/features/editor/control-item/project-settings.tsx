import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useState, useEffect } from "react";
import useStore, {
  RESOLUTION_PRESETS,
  AspectRatioType,
  FPSType,
  ColorSpaceType
} from "../store/use-store";
import { Monitor, Film, Palette, Settings2 } from "lucide-react";

const FPS_OPTIONS: FPSType[] = [24, 25, 30, 50, 60, 120];
const ASPECT_RATIOS: { value: AspectRatioType; label: string }[] = [
  { value: "16:9", label: "16:9 (Widescreen)" },
  { value: "9:16", label: "9:16 (Portrait)" },
  { value: "4:3", label: "4:3 (Standard)" },
  { value: "1:1", label: "1:1 (Square)" },
  { value: "21:9", label: "21:9 (Ultrawide)" },
  { value: "custom", label: "Custom" }
];
const COLOR_SPACES: { value: ColorSpaceType; label: string }[] = [
  { value: "sRGB", label: "sRGB (Web)" },
  { value: "Rec709", label: "Rec.709 (HD Video)" },
  { value: "Rec2020", label: "Rec.2020 (HDR)" }
];

const ProjectSettings = () => {
  const { projectSettings, setProjectSettings, setResolution, setFPS, setAspectRatio } = useStore();
  const [customWidth, setCustomWidth] = useState(projectSettings.resolution.width);
  const [customHeight, setCustomHeight] = useState(projectSettings.resolution.height);
  const [projectName, setProjectName] = useState(projectSettings.name);

  useEffect(() => {
    setCustomWidth(projectSettings.resolution.width);
    setCustomHeight(projectSettings.resolution.height);
  }, [projectSettings.resolution]);

  const handlePresetSelect = (presetLabel: string) => {
    const preset = RESOLUTION_PRESETS.find((p) => p.label === presetLabel);
    if (preset) {
      setResolution(preset.width, preset.height);
      setAspectRatio(preset.aspectRatio);
    }
  };

  const handleCustomResolution = () => {
    if (customWidth > 0 && customHeight > 0) {
      setResolution(customWidth, customHeight);
      setAspectRatio("custom");
    }
  };

  const handleNameChange = (name: string) => {
    setProjectName(name);
    setProjectSettings({ name });
  };

  const getCurrentPreset = () => {
    const preset = RESOLUTION_PRESETS.find(
      (p) =>
        p.width === projectSettings.resolution.width &&
        p.height === projectSettings.resolution.height
    );
    return preset?.label || "Custom";
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="text-text-primary flex h-12 flex-none items-center gap-2 px-4 text-sm font-medium">
        <Settings2 size={18} className="text-violet-400" />
        Project Settings
      </div>
      <ScrollArea className="h-full">
        <div className="flex flex-col gap-6 px-4 py-4">
          {/* Project Name */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-semibold text-muted-foreground">
              Project Name
            </Label>
            <Input
              value={projectName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Untitled Project"
              className="h-9"
            />
          </div>

          {/* Resolution Preset */}
          <div className="flex flex-col gap-2">
            <Label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Monitor size={14} />
              Resolution Preset
            </Label>
            <Select value={getCurrentPreset()} onValueChange={handlePresetSelect}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select resolution" />
              </SelectTrigger>
              <SelectContent>
                {RESOLUTION_PRESETS.map((preset) => (
                  <SelectItem key={preset.label} value={preset.label}>
                    <div className="flex items-center justify-between gap-4">
                      <span>{preset.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {preset.width}x{preset.height}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom Resolution */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-semibold text-muted-foreground">
              Custom Resolution
            </Label>
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <Input
                  type="number"
                  value={customWidth}
                  onChange={(e) => setCustomWidth(Number(e.target.value))}
                  placeholder="Width"
                  className="h-9"
                  min={1}
                />
              </div>
              <span className="text-muted-foreground">x</span>
              <div className="flex-1">
                <Input
                  type="number"
                  value={customHeight}
                  onChange={(e) => setCustomHeight(Number(e.target.value))}
                  placeholder="Height"
                  className="h-9"
                  min={1}
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCustomResolution}
                className="h-9"
              >
                Apply
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Current: {projectSettings.resolution.width} x {projectSettings.resolution.height}
            </p>
          </div>

          {/* Aspect Ratio */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-semibold text-muted-foreground">
              Aspect Ratio
            </Label>
            <Select
              value={projectSettings.aspectRatio}
              onValueChange={(v) => setAspectRatio(v as AspectRatioType)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASPECT_RATIOS.map((ratio) => (
                  <SelectItem key={ratio.value} value={ratio.value}>
                    {ratio.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Frame Rate */}
          <div className="flex flex-col gap-2">
            <Label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Film size={14} />
              Frame Rate (FPS)
            </Label>
            <Select
              value={String(projectSettings.fps)}
              onValueChange={(v) => setFPS(Number(v) as FPSType)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FPS_OPTIONS.map((fps) => (
                  <SelectItem key={fps} value={String(fps)}>
                    {fps} fps
                    {fps === 24 && (
                      <span className="ml-2 text-xs text-muted-foreground">(Cinema)</span>
                    )}
                    {fps === 30 && (
                      <span className="ml-2 text-xs text-muted-foreground">(Standard)</span>
                    )}
                    {fps === 60 && (
                      <span className="ml-2 text-xs text-muted-foreground">(Smooth)</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Color Space */}
          <div className="flex flex-col gap-2">
            <Label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Palette size={14} />
              Color Space
            </Label>
            <Select
              value={projectSettings.colorSpace}
              onValueChange={(v) =>
                setProjectSettings({ colorSpace: v as ColorSpaceType })
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COLOR_SPACES.map((cs) => (
                  <SelectItem key={cs.value} value={cs.value}>
                    {cs.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Bit Depth */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs font-semibold text-muted-foreground">
              Bit Depth
            </Label>
            <Select
              value={String(projectSettings.bitDepth)}
              onValueChange={(v) =>
                setProjectSettings({ bitDepth: Number(v) as 8 | 10 })
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="8">8-bit (Standard)</SelectItem>
                <SelectItem value="10">10-bit (HDR/Pro)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Info Box */}
          <div className="rounded-lg border border-border/50 bg-background/30 p-3">
            <h4 className="mb-2 text-xs font-semibold text-violet-400">
              Project Summary
            </h4>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>
                Resolution: {projectSettings.resolution.width} x{" "}
                {projectSettings.resolution.height}
              </p>
              <p>Frame Rate: {projectSettings.fps} fps</p>
              <p>Aspect Ratio: {projectSettings.aspectRatio}</p>
              <p>Color: {projectSettings.colorSpace}, {projectSettings.bitDepth}-bit</p>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
};

export default ProjectSettings;
