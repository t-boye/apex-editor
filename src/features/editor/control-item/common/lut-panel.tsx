import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Palette,
  Upload,
  Trash2,
  Check,
  Film,
  Sparkles,
  Sliders,
  FolderOpen,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import useLUTStore, { LUT } from "../../store/use-lut-store";
import { cn } from "@/lib/utils";

interface LUTPanelProps {
  trackItemId: string;
}

function LUTPreview({
  lut,
  isSelected,
  onSelect,
}: {
  lut: LUT;
  isSelected: boolean;
  onSelect: () => void;
}) {
  // Generate a preview gradient based on LUT colors
  const size = lut.size;
  const getColor = (r: number, g: number, b: number) => {
    const ri = Math.floor(r * (size - 1));
    const gi = Math.floor(g * (size - 1));
    const bi = Math.floor(b * (size - 1));
    const index = (bi * size * size + gi * size + ri) * 3;
    return [
      Math.round(lut.data[index] * 255),
      Math.round(lut.data[index + 1] * 255),
      Math.round(lut.data[index + 2] * 255),
    ];
  };

  // Sample some colors for preview
  const samples = [
    getColor(0.2, 0.2, 0.2), // Dark
    getColor(0.5, 0.3, 0.2), // Skin tone
    getColor(0.3, 0.5, 0.7), // Sky blue
    getColor(0.8, 0.8, 0.8), // Bright
  ];

  const gradient = `linear-gradient(90deg, ${samples
    .map(([r, g, b]) => `rgb(${r},${g},${b})`)
    .join(", ")})`;

  return (
    <button
      onClick={onSelect}
      className={cn(
        "relative w-full rounded-lg overflow-hidden border-2 transition-all",
        isSelected
          ? "border-violet-500 ring-2 ring-violet-500/30"
          : "border-border/50 hover:border-border"
      )}
    >
      <div
        className="h-12 w-full"
        style={{ background: gradient }}
      />
      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity">
        {isSelected && (
          <div className="bg-violet-500 rounded-full p-1">
            <Check className="h-4 w-4 text-white" />
          </div>
        )}
      </div>
      <div className="px-2 py-1.5 bg-background/90 text-xs truncate">
        {lut.name}
      </div>
    </button>
  );
}

export default function LUTPanel({ trackItemId }: LUTPanelProps) {
  const {
    luts,
    applyLUT,
    removeLUTFromTrack,
    setLUTIntensity,
    toggleLUT,
    getTrackLUT,
    getLUTsByCategory,
    parseCubeFile,
    addLUT,
  } = useLUTStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState("cinematic");

  const settings = getTrackLUT(trackItemId);
  const selectedLutId = settings?.lutId;
  const isEnabled = settings?.enabled ?? false;
  const intensity = settings?.intensity ?? 100;

  const cinematicLUTs = getLUTsByCategory("cinematic");
  const creativeLUTs = getLUTsByCategory("creative");
  const correctionLUTs = getLUTsByCategory("correction");
  const customLUTs = getLUTsByCategory("custom");

  const handleSelectLUT = useCallback(
    (lutId: string) => {
      applyLUT(trackItemId, lutId);
    },
    [trackItemId, applyLUT]
  );

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const content = await file.text();
      const name = file.name.replace(/\.(cube|3dl)$/i, "");
      const lut = parseCubeFile(content, name);

      if (lut) {
        addLUT(lut);
      }

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [parseCubeFile, addLUT]
  );

  const renderLUTGrid = (lutList: LUT[]) => (
    <div className="grid grid-cols-2 gap-2">
      {lutList.map((lut) => (
        <LUTPreview
          key={lut.id}
          lut={lut}
          isSelected={selectedLutId === lut.id}
          onSelect={() => handleSelectLUT(lut.id)}
        />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <Palette size={14} />
          LUT Color Grading
        </Label>
        {settings && (
          <Switch
            checked={isEnabled}
            onCheckedChange={() => toggleLUT(trackItemId)}
          />
        )}
      </div>

      {/* Intensity control */}
      {settings && settings.lutId && (
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <Label className="text-xs text-muted-foreground">Intensity</Label>
            <span className="text-xs text-muted-foreground">{intensity}%</span>
          </div>
          <Slider
            value={[intensity]}
            onValueChange={(v) => setLUTIntensity(trackItemId, v[0])}
            min={0}
            max={100}
            disabled={!isEnabled}
          />
        </div>
      )}

      {/* Remove LUT button */}
      {settings && settings.lutId && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs text-destructive hover:text-destructive"
          onClick={() => removeLUTFromTrack(trackItemId)}
        >
          <Trash2 className="h-3 w-3 mr-1" />
          Remove LUT
        </Button>
      )}

      {/* LUT browser */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-8">
          <TabsTrigger value="cinematic" className="text-xs gap-1">
            <Film className="h-3 w-3" />
            Cinema
          </TabsTrigger>
          <TabsTrigger value="creative" className="text-xs gap-1">
            <Sparkles className="h-3 w-3" />
            Creative
          </TabsTrigger>
          <TabsTrigger value="correction" className="text-xs gap-1">
            <Sliders className="h-3 w-3" />
            Fix
          </TabsTrigger>
          <TabsTrigger value="custom" className="text-xs gap-1">
            <FolderOpen className="h-3 w-3" />
            Custom
          </TabsTrigger>
        </TabsList>

        <ScrollArea className="h-[200px] mt-2">
          <TabsContent value="cinematic" className="m-0">
            {renderLUTGrid(cinematicLUTs)}
          </TabsContent>

          <TabsContent value="creative" className="m-0">
            {renderLUTGrid(creativeLUTs)}
          </TabsContent>

          <TabsContent value="correction" className="m-0">
            {renderLUTGrid(correctionLUTs)}
          </TabsContent>

          <TabsContent value="custom" className="m-0">
            {customLUTs.length > 0 ? (
              renderLUTGrid(customLUTs)
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs">No custom LUTs</p>
                <p className="text-xs mt-1">Upload .cube files below</p>
              </div>
            )}
          </TabsContent>
        </ScrollArea>
      </Tabs>

      {/* Upload custom LUT */}
      <div className="space-y-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".cube,.3dl"
          onChange={handleFileUpload}
          className="hidden"
        />
        <Button
          variant="secondary"
          size="sm"
          className="w-full h-8 text-xs"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-3 w-3 mr-1" />
          Upload Custom LUT (.cube)
        </Button>
      </div>

      {/* Info */}
      <p className="text-[10px] text-muted-foreground text-center">
        LUTs apply professional color grades to your footage. Adjust intensity for subtle effects.
      </p>
    </div>
  );
}
