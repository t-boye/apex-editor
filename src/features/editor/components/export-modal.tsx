"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  Download,
  Film,
  Music,
  Settings,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import useStore from "../store/use-store";

export type ExportFormat = "mp4" | "webm" | "mov" | "gif" | "prores";
export type VideoCodec = "h264" | "h265" | "vp9" | "prores";
export type AudioCodec = "aac" | "mp3" | "opus" | "pcm";
export type ExportQuality = "draft" | "good" | "high" | "lossless";

interface ExportSettings {
  format: ExportFormat;
  quality: ExportQuality;
  videoCodec: VideoCodec;
  audioCodec: AudioCodec;
  videoBitrate: number; // in Mbps
  audioBitrate: number; // in kbps
  useCustomBitrate: boolean;
  exportAudio: boolean;
  exportRange: "full" | "selection";
  filename: string;
}

const FORMAT_OPTIONS: { value: ExportFormat; label: string; codecs: VideoCodec[] }[] = [
  { value: "mp4", label: "MP4 (H.264)", codecs: ["h264", "h265"] },
  { value: "webm", label: "WebM (VP9)", codecs: ["vp9"] },
  { value: "mov", label: "MOV (QuickTime)", codecs: ["h264", "h265", "prores"] },
  { value: "prores", label: "ProRes (Professional)", codecs: ["prores"] },
  { value: "gif", label: "GIF (Animated)", codecs: [] }
];

const QUALITY_PRESETS: { value: ExportQuality; label: string; videoBitrate: number; audioBitrate: number }[] = [
  { value: "draft", label: "Draft (Fast)", videoBitrate: 5, audioBitrate: 128 },
  { value: "good", label: "Good (Balanced)", videoBitrate: 15, audioBitrate: 192 },
  { value: "high", label: "High (Quality)", videoBitrate: 30, audioBitrate: 320 },
  { value: "lossless", label: "Lossless (Maximum)", videoBitrate: 100, audioBitrate: 320 }
];

const AUDIO_CODECS: { value: AudioCodec; label: string }[] = [
  { value: "aac", label: "AAC (Recommended)" },
  { value: "mp3", label: "MP3 (Compatible)" },
  { value: "opus", label: "Opus (Modern)" },
  { value: "pcm", label: "PCM (Uncompressed)" }
];

type ExportStatus = "idle" | "preparing" | "exporting" | "complete" | "error";

export const ExportModal = () => {
  const [open, setOpen] = useState(false);
  const { projectSettings, duration } = useStore();
  const [status, setStatus] = useState<ExportStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const [settings, setSettings] = useState<ExportSettings>({
    format: "mp4",
    quality: "high",
    videoCodec: "h264",
    audioCodec: "aac",
    videoBitrate: 30,
    audioBitrate: 320,
    useCustomBitrate: false,
    exportAudio: true,
    exportRange: "full",
    filename: projectSettings.name || "export"
  });

  const updateSettings = (updates: Partial<ExportSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  };

  const handleQualityChange = (quality: ExportQuality) => {
    const preset = QUALITY_PRESETS.find((p) => p.value === quality);
    if (preset && !settings.useCustomBitrate) {
      updateSettings({
        quality,
        videoBitrate: preset.videoBitrate,
        audioBitrate: preset.audioBitrate
      });
    } else {
      updateSettings({ quality });
    }
  };

  const handleFormatChange = (format: ExportFormat) => {
    const formatOption = FORMAT_OPTIONS.find((f) => f.value === format);
    const defaultCodec = formatOption?.codecs[0] || "h264";
    updateSettings({ format, videoCodec: defaultCodec });
  };

  const estimateFileSize = () => {
    const durationSec = duration / 1000;
    const videoSize = (settings.videoBitrate * durationSec) / 8; // MB
    const audioSize = settings.exportAudio
      ? (settings.audioBitrate * durationSec) / 8 / 1000 // MB
      : 0;
    return (videoSize + audioSize).toFixed(1);
  };

  const handleExport = async () => {
    setStatus("preparing");
    setProgress(0);
    setErrorMessage("");

    try {
      // Simulate export progress
      setStatus("exporting");

      // In a real implementation, this would call the render API
      for (let i = 0; i <= 100; i += 10) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        setProgress(i);
      }

      setStatus("complete");
    } catch (error) {
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Export failed");
    }
  };

  const resetExport = () => {
    setStatus("idle");
    setProgress(0);
    setErrorMessage("");
  };

  const getFormatCodecs = () => {
    const format = FORMAT_OPTIONS.find((f) => f.value === settings.format);
    return format?.codecs || [];
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" size="sm" className="gap-2">
          <Download size={16} />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-sidebar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5 text-violet-400" />
            Export Project
          </DialogTitle>
          <DialogDescription>
            Configure export settings for your video project
          </DialogDescription>
        </DialogHeader>

        {status === "idle" ? (
          <Tabs defaultValue="format" className="mt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="format" className="gap-2">
                <Film size={14} />
                Format
              </TabsTrigger>
              <TabsTrigger value="audio" className="gap-2">
                <Music size={14} />
                Audio
              </TabsTrigger>
              <TabsTrigger value="advanced" className="gap-2">
                <Settings size={14} />
                Advanced
              </TabsTrigger>
            </TabsList>

            <TabsContent value="format" className="space-y-4 mt-4">
              {/* Filename */}
              <div className="space-y-2">
                <Label>Filename</Label>
                <Input
                  value={settings.filename}
                  onChange={(e) => updateSettings({ filename: e.target.value })}
                  placeholder="export"
                />
              </div>

              {/* Format */}
              <div className="space-y-2">
                <Label>Format</Label>
                <Select value={settings.format} onValueChange={(v) => handleFormatChange(v as ExportFormat)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FORMAT_OPTIONS.map((format) => (
                      <SelectItem key={format.value} value={format.value}>
                        {format.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Video Codec */}
              {getFormatCodecs().length > 0 && (
                <div className="space-y-2">
                  <Label>Video Codec</Label>
                  <Select
                    value={settings.videoCodec}
                    onValueChange={(v) => updateSettings({ videoCodec: v as VideoCodec })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {getFormatCodecs().map((codec) => (
                        <SelectItem key={codec} value={codec}>
                          {codec.toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Quality Preset */}
              <div className="space-y-2">
                <Label>Quality Preset</Label>
                <Select value={settings.quality} onValueChange={(v) => handleQualityChange(v as ExportQuality)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUALITY_PRESETS.map((preset) => (
                      <SelectItem key={preset.value} value={preset.value}>
                        {preset.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Export Range */}
              <div className="space-y-2">
                <Label>Export Range</Label>
                <Select
                  value={settings.exportRange}
                  onValueChange={(v) => updateSettings({ exportRange: v as "full" | "selection" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full Timeline</SelectItem>
                    <SelectItem value="selection">Selection Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="audio" className="space-y-4 mt-4">
              {/* Export Audio Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <Label>Export Audio</Label>
                  <p className="text-xs text-muted-foreground">Include audio in export</p>
                </div>
                <Switch
                  checked={settings.exportAudio}
                  onCheckedChange={(v) => updateSettings({ exportAudio: v })}
                />
              </div>

              {settings.exportAudio && (
                <>
                  {/* Audio Codec */}
                  <div className="space-y-2">
                    <Label>Audio Codec</Label>
                    <Select
                      value={settings.audioCodec}
                      onValueChange={(v) => updateSettings({ audioCodec: v as AudioCodec })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AUDIO_CODECS.map((codec) => (
                          <SelectItem key={codec.value} value={codec.value}>
                            {codec.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Audio Bitrate */}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <Label>Audio Bitrate</Label>
                      <span className="text-sm text-muted-foreground">
                        {settings.audioBitrate} kbps
                      </span>
                    </div>
                    <Slider
                      value={[settings.audioBitrate]}
                      onValueChange={(v) => updateSettings({ audioBitrate: v[0] })}
                      min={64}
                      max={320}
                      step={32}
                    />
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="advanced" className="space-y-4 mt-4">
              {/* Custom Bitrate Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <Label>Custom Bitrate</Label>
                  <p className="text-xs text-muted-foreground">Override quality preset</p>
                </div>
                <Switch
                  checked={settings.useCustomBitrate}
                  onCheckedChange={(v) => updateSettings({ useCustomBitrate: v })}
                />
              </div>

              {settings.useCustomBitrate && (
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label>Video Bitrate</Label>
                    <span className="text-sm text-muted-foreground">
                      {settings.videoBitrate} Mbps
                    </span>
                  </div>
                  <Slider
                    value={[settings.videoBitrate]}
                    onValueChange={(v) => updateSettings({ videoBitrate: v[0] })}
                    min={1}
                    max={100}
                    step={1}
                  />
                </div>
              )}

              {/* Project Info */}
              <div className="rounded-lg border border-border/50 bg-background/30 p-3 space-y-2">
                <h4 className="text-xs font-semibold text-violet-400">Export Summary</h4>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <p>Resolution:</p>
                  <p className="text-foreground">
                    {projectSettings.resolution.width} x {projectSettings.resolution.height}
                  </p>
                  <p>Frame Rate:</p>
                  <p className="text-foreground">{projectSettings.fps} fps</p>
                  <p>Duration:</p>
                  <p className="text-foreground">{(duration / 1000).toFixed(1)}s</p>
                  <p>Est. File Size:</p>
                  <p className="text-foreground">~{estimateFileSize()} MB</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="py-8 space-y-6">
            {status === "preparing" && (
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-violet-400" />
                <p className="text-sm text-muted-foreground">Preparing export...</p>
              </div>
            )}

            {status === "exporting" && (
              <div className="space-y-4">
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
                  <p className="text-sm font-medium">Exporting...</p>
                </div>
                <Progress value={progress} className="h-2" />
                <p className="text-center text-xs text-muted-foreground">{progress}% complete</p>
              </div>
            )}

            {status === "complete" && (
              <div className="flex flex-col items-center gap-4">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
                <div className="text-center">
                  <p className="font-medium">Export Complete!</p>
                  <p className="text-sm text-muted-foreground">
                    {settings.filename}.{settings.format}
                  </p>
                </div>
                <Button variant="outline" onClick={resetExport}>
                  Export Another
                </Button>
              </div>
            )}

            {status === "error" && (
              <div className="flex flex-col items-center gap-4">
                <AlertCircle className="w-12 h-12 text-red-500" />
                <div className="text-center">
                  <p className="font-medium">Export Failed</p>
                  <p className="text-sm text-muted-foreground">{errorMessage}</p>
                </div>
                <Button variant="outline" onClick={resetExport}>
                  Try Again
                </Button>
              </div>
            )}
          </div>
        )}

        {status === "idle" && (
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleExport} className="gap-2">
              <Download size={16} />
              Export
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ExportModal;
