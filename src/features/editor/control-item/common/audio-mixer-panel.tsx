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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Volume2,
  VolumeX,
  Headphones,
  Wand2,
  RotateCcw,
  ChevronDown,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useState, useRef, useCallback } from "react";
import useAudioMixStore, { EQBand } from "../../store/use-audio-mix-store";
import { cn } from "@/lib/utils";

interface AudioMixerPanelProps {
  trackItemId: string;
}

const AUDIO_PRESETS = [
  { id: "voice", label: "Voice/Dialogue", icon: "🎤" },
  { id: "music", label: "Music", icon: "🎵" },
  { id: "sfx", label: "Sound Effects", icon: "💥" },
  { id: "podcast", label: "Podcast", icon: "🎙️" },
  { id: "film", label: "Film/Cinema", icon: "🎬" },
] as const;

const EQ_BAND_TYPES = [
  { value: "lowshelf", label: "Low Shelf" },
  { value: "highshelf", label: "High Shelf" },
  { value: "peaking", label: "Peaking" },
  { value: "lowpass", label: "Low Pass" },
  { value: "highpass", label: "High Pass" },
];

function EQVisualizer({
  bands,
  onChange,
}: {
  bands: EQBand[];
  onChange: (index: number, updates: Partial<EQBand>) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;

    // Horizontal lines (dB levels)
    [-12, -6, 0, 6, 12].forEach((db) => {
      const y = height / 2 - (db / 12) * (height / 2 - 10);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.font = "9px sans-serif";
      ctx.fillText(`${db > 0 ? "+" : ""}${db}`, 2, y - 2);
    });

    // Draw frequency curve
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 2;
    ctx.beginPath();

    const freqToX = (freq: number) => {
      const logMin = Math.log10(20);
      const logMax = Math.log10(20000);
      return ((Math.log10(freq) - logMin) / (logMax - logMin)) * width;
    };

    // Calculate combined EQ response
    for (let x = 0; x < width; x++) {
      const freq = Math.pow(10, (x / width) * (Math.log10(20000) - Math.log10(20)) + Math.log10(20));
      let totalGain = 0;

      bands.forEach((band) => {
        const ratio = freq / band.frequency;
        let bandGain = 0;

        switch (band.type) {
          case "peaking":
            bandGain = band.gain / (1 + Math.pow(band.q * (ratio - 1 / ratio), 2));
            break;
          case "lowshelf":
            bandGain = band.gain / (1 + Math.pow(ratio, 2));
            break;
          case "highshelf":
            bandGain = band.gain / (1 + Math.pow(1 / ratio, 2));
            break;
          case "lowpass":
            bandGain = -24 / (1 + Math.pow(1 / ratio, 2));
            break;
          case "highpass":
            bandGain = -24 / (1 + Math.pow(ratio, 2));
            break;
        }

        totalGain += bandGain;
      });

      const y = height / 2 - (totalGain / 12) * (height / 2 - 10);

      if (x === 0) {
        ctx.moveTo(x, Math.max(10, Math.min(height - 10, y)));
      } else {
        ctx.lineTo(x, Math.max(10, Math.min(height - 10, y)));
      }
    }
    ctx.stroke();

    // Draw band control points
    bands.forEach((band, index) => {
      const x = freqToX(band.frequency);
      const y = height / 2 - (band.gain / 12) * (height / 2 - 10);

      ctx.beginPath();
      ctx.arc(x, y, draggingIndex === index ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = draggingIndex === index ? "#4ade80" : "#22c55e";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }, [bands, draggingIndex]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const freqToX = (freq: number) => {
      const logMin = Math.log10(20);
      const logMax = Math.log10(20000);
      return ((Math.log10(freq) - logMin) / (logMax - logMin)) * canvas.width;
    };

    bands.forEach((band, index) => {
      const bx = freqToX(band.frequency);
      const by = canvas.height / 2 - (band.gain / 12) * (canvas.height / 2 - 10);

      if (Math.hypot(x - bx, y - by) < 12) {
        setDraggingIndex(index);
      }
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggingIndex === null) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Convert position to frequency and gain
    const logMin = Math.log10(20);
    const logMax = Math.log10(20000);
    const frequency = Math.pow(10, (x / canvas.width) * (logMax - logMin) + logMin);
    const gain = -((y - canvas.height / 2) / (canvas.height / 2 - 10)) * 12;

    onChange(draggingIndex, {
      frequency: Math.max(20, Math.min(20000, Math.round(frequency))),
      gain: Math.max(-12, Math.min(12, Math.round(gain * 10) / 10)),
    });
  };

  const handleMouseUp = () => {
    setDraggingIndex(null);
  };

  return (
    <canvas
      ref={canvasRef}
      width={260}
      height={100}
      className="w-full rounded-lg cursor-pointer"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    />
  );
}

export default function AudioMixerPanel({ trackItemId }: AudioMixerPanelProps) {
  const {
    initAudioSettings,
    getSettings,
    updateVolume,
    updatePan,
    toggleMute,
    toggleSolo,
    updateEQBand,
    addEQBand,
    removeEQBand,
    resetEQ,
    updateCompressor,
    toggleCompressor,
    updateReverb,
    updateDelay,
    updateNoiseGate,
    applyAudioPreset,
  } = useAudioMixStore();

  const [eqOpen, setEqOpen] = useState(true);
  const [compressorOpen, setCompressorOpen] = useState(false);
  const [effectsOpen, setEffectsOpen] = useState(false);

  useEffect(() => {
    initAudioSettings(trackItemId);
  }, [trackItemId, initAudioSettings]);

  const settings = getSettings(trackItemId);

  if (!settings) return null;

  const handleEQChange = useCallback(
    (index: number, updates: Partial<EQBand>) => {
      updateEQBand(trackItemId, index, updates);
    },
    [trackItemId, updateEQBand]
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <Volume2 size={14} />
          Audio Mixer
        </Label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
              <Wand2 className="h-3 w-3" />
              Presets
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Audio Presets</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {AUDIO_PRESETS.map((preset) => (
              <DropdownMenuItem
                key={preset.id}
                onClick={() => applyAudioPreset(trackItemId, preset.id)}
              >
                <span className="mr-2">{preset.icon}</span>
                {preset.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Volume and Pan */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn("h-7 w-7", settings.muted && "text-destructive")}
                  onClick={() => toggleMute(trackItemId)}
                >
                  {settings.muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Mute</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Slider
            value={[settings.volume]}
            onValueChange={(v) => updateVolume(trackItemId, v[0])}
            min={0}
            max={100}
            className="flex-1"
            disabled={settings.muted}
          />

          <span className="text-xs text-muted-foreground w-8 text-right">
            {settings.volume}%
          </span>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn("h-7 w-7", settings.solo && "text-yellow-500")}
                  onClick={() => toggleSolo(trackItemId)}
                >
                  <Headphones className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Solo</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Pan */}
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <Label className="text-xs text-muted-foreground">Pan</Label>
            <span className="text-xs text-muted-foreground">
              {settings.pan === 0 ? "Center" : settings.pan < 0 ? `${Math.abs(settings.pan)}% L` : `${settings.pan}% R`}
            </span>
          </div>
          <Slider
            value={[settings.pan]}
            onValueChange={(v) => updatePan(trackItemId, v[0])}
            min={-100}
            max={100}
            className="flex-1"
          />
        </div>
      </div>

      {/* EQ Section */}
      <Collapsible open={eqOpen} onOpenChange={setEqOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between h-8 px-2"
          >
            <span className="text-xs font-medium">Equalizer</span>
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", eqOpen && "rotate-180")}
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-2">
          <EQVisualizer bands={settings.eq} onChange={handleEQChange} />

          <div className="flex justify-between">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => addEQBand(trackItemId)}
              disabled={settings.eq.length >= 8}
            >
              <Plus className="h-3 w-3 mr-1" />
              Add Band
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => resetEQ(trackItemId)}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          </div>

          <ScrollArea className="max-h-[150px]">
            <div className="space-y-2">
              {settings.eq.map((band, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 bg-muted/20 rounded p-2"
                >
                  <Select
                    value={band.type}
                    onValueChange={(v) =>
                      handleEQChange(index, { type: v as EQBand["type"] })
                    }
                  >
                    <SelectTrigger className="h-6 text-[10px] w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EQ_BAND_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-muted-foreground w-8">
                        {band.frequency >= 1000
                          ? `${(band.frequency / 1000).toFixed(1)}k`
                          : band.frequency}
                      </span>
                      <Slider
                        value={[band.frequency]}
                        onValueChange={(v) => handleEQChange(index, { frequency: v[0] })}
                        min={20}
                        max={20000}
                        step={10}
                        className="flex-1"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-muted-foreground w-8">
                        {band.gain > 0 ? "+" : ""}
                        {band.gain}dB
                      </span>
                      <Slider
                        value={[band.gain]}
                        onValueChange={(v) => handleEQChange(index, { gain: v[0] })}
                        min={-12}
                        max={12}
                        step={0.5}
                        className="flex-1"
                      />
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-destructive"
                    onClick={() => removeEQBand(trackItemId, index)}
                    disabled={settings.eq.length <= 1}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CollapsibleContent>
      </Collapsible>

      {/* Compressor Section */}
      <Collapsible open={compressorOpen} onOpenChange={setCompressorOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between h-8 px-2"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">Compressor</span>
              {settings.compressor.enabled && (
                <span className="w-2 h-2 rounded-full bg-green-500" />
              )}
            </div>
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", compressorOpen && "rotate-180")}
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Enable Compressor</Label>
            <Switch
              checked={settings.compressor.enabled}
              onCheckedChange={() => toggleCompressor(trackItemId)}
            />
          </div>

          {settings.compressor.enabled && (
            <div className="space-y-2">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <Label className="text-[10px] text-muted-foreground">Threshold</Label>
                  <span className="text-[10px] text-muted-foreground">
                    {settings.compressor.threshold}dB
                  </span>
                </div>
                <Slider
                  value={[settings.compressor.threshold]}
                  onValueChange={(v) =>
                    updateCompressor(trackItemId, { threshold: v[0] })
                  }
                  min={-60}
                  max={0}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <Label className="text-[10px] text-muted-foreground">Ratio</Label>
                  <span className="text-[10px] text-muted-foreground">
                    {settings.compressor.ratio}:1
                  </span>
                </div>
                <Slider
                  value={[settings.compressor.ratio]}
                  onValueChange={(v) =>
                    updateCompressor(trackItemId, { ratio: v[0] })
                  }
                  min={1}
                  max={20}
                  step={0.5}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Attack</Label>
                  <Slider
                    value={[settings.compressor.attack]}
                    onValueChange={(v) =>
                      updateCompressor(trackItemId, { attack: v[0] })
                    }
                    min={0}
                    max={200}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Release</Label>
                  <Slider
                    value={[settings.compressor.release]}
                    onValueChange={(v) =>
                      updateCompressor(trackItemId, { release: v[0] })
                    }
                    min={50}
                    max={1000}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <Label className="text-[10px] text-muted-foreground">Makeup Gain</Label>
                  <span className="text-[10px] text-muted-foreground">
                    +{settings.compressor.makeupGain}dB
                  </span>
                </div>
                <Slider
                  value={[settings.compressor.makeupGain]}
                  onValueChange={(v) =>
                    updateCompressor(trackItemId, { makeupGain: v[0] })
                  }
                  min={0}
                  max={24}
                />
              </div>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>

      {/* Effects Section */}
      <Collapsible open={effectsOpen} onOpenChange={setEffectsOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between h-8 px-2"
          >
            <span className="text-xs font-medium">Effects</span>
            <ChevronDown
              className={cn("h-4 w-4 transition-transform", effectsOpen && "rotate-180")}
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-2">
          {/* Reverb */}
          <div className="bg-muted/20 rounded-lg p-2 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Reverb</Label>
              <Switch
                checked={settings.reverb.enabled}
                onCheckedChange={(v) =>
                  updateReverb(trackItemId, { enabled: v })
                }
              />
            </div>
            {settings.reverb.enabled && (
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Mix</Label>
                  <Slider
                    value={[settings.reverb.mix]}
                    onValueChange={(v) =>
                      updateReverb(trackItemId, { mix: v[0] })
                    }
                    max={100}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Decay</Label>
                  <Slider
                    value={[settings.reverb.decay]}
                    onValueChange={(v) =>
                      updateReverb(trackItemId, { decay: v[0] })
                    }
                    min={0.1}
                    max={10}
                    step={0.1}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Delay */}
          <div className="bg-muted/20 rounded-lg p-2 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Delay</Label>
              <Switch
                checked={settings.delay.enabled}
                onCheckedChange={(v) =>
                  updateDelay(trackItemId, { enabled: v })
                }
              />
            </div>
            {settings.delay.enabled && (
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Time</Label>
                  <Slider
                    value={[settings.delay.time]}
                    onValueChange={(v) =>
                      updateDelay(trackItemId, { time: v[0] })
                    }
                    max={2000}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">Feedback</Label>
                  <Slider
                    value={[settings.delay.feedback]}
                    onValueChange={(v) =>
                      updateDelay(trackItemId, { feedback: v[0] })
                    }
                    max={100}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Noise Gate */}
          <div className="bg-muted/20 rounded-lg p-2 space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Noise Gate</Label>
              <Switch
                checked={settings.noiseGate.enabled}
                onCheckedChange={(v) =>
                  updateNoiseGate(trackItemId, { enabled: v })
                }
              />
            </div>
            {settings.noiseGate.enabled && (
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Threshold</Label>
                <Slider
                  value={[settings.noiseGate.threshold]}
                  onValueChange={(v) =>
                    updateNoiseGate(trackItemId, { threshold: v[0] })
                  }
                  min={-60}
                  max={0}
                />
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
