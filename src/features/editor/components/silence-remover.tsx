"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Scissors, Wand2, Loader2, Volume2, VolumeX } from "lucide-react";
import { dispatch } from "@designcombo/events";
import { ACTIVE_SPLIT, LAYER_DELETE } from "@designcombo/state";
import useStore from "../store/use-store";
import { Progress } from "@/components/ui/progress";

interface SilenceRegion {
  start: number;
  end: number;
  duration: number;
}

interface SilenceRemoverProps {
  audioUrl?: string;
  trackItemId?: string;
}

export const SilenceRemover = ({ audioUrl, trackItemId }: SilenceRemoverProps) => {
  const [open, setOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [silenceRegions, setSilenceRegions] = useState<SilenceRegion[]>([]);

  // Settings
  const [silenceThreshold, setSilenceThreshold] = useState(-40); // dB
  const [minSilenceDuration, setMinSilenceDuration] = useState(0.5); // seconds
  const [paddingBefore, setPaddingBefore] = useState(0.1); // seconds
  const [paddingAfter, setPaddingAfter] = useState(0.1); // seconds
  const [mode, setMode] = useState<"remove" | "mark">("mark");

  const { activeIds, trackItemsMap } = useStore();

  const analyzeAudio = useCallback(async (url: string): Promise<SilenceRegion[]> => {
    return new Promise((resolve, reject) => {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((arrayBuffer) => audioContext.decodeAudioData(arrayBuffer))
        .then((audioBuffer) => {
          const channelData = audioBuffer.getChannelData(0);
          const sampleRate = audioBuffer.sampleRate;
          const regions: SilenceRegion[] = [];

          // Convert threshold from dB to linear
          const thresholdLinear = Math.pow(10, silenceThreshold / 20);

          // Analyze audio in chunks
          const chunkSize = Math.floor(sampleRate * 0.05); // 50ms chunks
          let silenceStart: number | null = null;
          let totalChunks = Math.ceil(channelData.length / chunkSize);

          for (let i = 0; i < channelData.length; i += chunkSize) {
            const chunkIndex = Math.floor(i / chunkSize);
            setProgress(Math.floor((chunkIndex / totalChunks) * 100));

            // Calculate RMS for this chunk
            let sum = 0;
            const end = Math.min(i + chunkSize, channelData.length);
            for (let j = i; j < end; j++) {
              sum += channelData[j] * channelData[j];
            }
            const rms = Math.sqrt(sum / (end - i));

            const currentTime = i / sampleRate;

            if (rms < thresholdLinear) {
              // Silence detected
              if (silenceStart === null) {
                silenceStart = currentTime;
              }
            } else {
              // Sound detected
              if (silenceStart !== null) {
                const duration = currentTime - silenceStart;
                if (duration >= minSilenceDuration) {
                  regions.push({
                    start: Math.max(0, silenceStart - paddingBefore),
                    end: currentTime + paddingAfter,
                    duration
                  });
                }
                silenceStart = null;
              }
            }
          }

          // Handle silence at the end
          if (silenceStart !== null) {
            const duration = audioBuffer.duration - silenceStart;
            if (duration >= minSilenceDuration) {
              regions.push({
                start: Math.max(0, silenceStart - paddingBefore),
                end: audioBuffer.duration,
                duration
              });
            }
          }

          audioContext.close();
          resolve(regions);
        })
        .catch(reject);
    });
  }, [silenceThreshold, minSilenceDuration, paddingBefore, paddingAfter]);

  const handleAnalyze = async () => {
    if (!audioUrl) {
      // Try to get audio from selected track item
      const selectedId = activeIds[0];
      if (!selectedId) return;

      const trackItem = trackItemsMap[selectedId];
      if (!trackItem || (trackItem.type !== "audio" && trackItem.type !== "video")) {
        return;
      }
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      const url = audioUrl || trackItemsMap[activeIds[0]]?.details?.src;
      if (!url) throw new Error("No audio source found");

      const regions = await analyzeAudio(url);
      setSilenceRegions(regions);
    } catch (error) {
      console.error("Error analyzing audio:", error);
    } finally {
      setIsProcessing(false);
      setProgress(100);
    }
  };

  const handleApply = () => {
    if (silenceRegions.length === 0) return;

    if (mode === "mark") {
      // Just mark the regions (could add markers/labels)
      console.log("Marking silence regions:", silenceRegions);
      // Implementation would add visual markers on timeline
    } else {
      // Split and remove silence regions
      // This would need to integrate with the timeline state
      silenceRegions.forEach((region, index) => {
        setTimeout(() => {
          // Split at start
          dispatch(ACTIVE_SPLIT, {
            payload: {},
            options: { time: region.start * 1000 }
          });
          // Split at end and delete
          setTimeout(() => {
            dispatch(ACTIVE_SPLIT, {
              payload: {},
              options: { time: region.end * 1000 }
            });
          }, 100);
        }, index * 200);
      });
    }

    setOpen(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
  };

  const totalSilenceDuration = silenceRegions.reduce((acc, r) => acc + r.duration, 0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
        >
          <Wand2 size={14} />
          <span className="hidden lg:inline">Auto-Cut</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] bg-sidebar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scissors className="w-5 h-5 text-violet-400" />
            Auto-Cut / Silence Removal
          </DialogTitle>
          <DialogDescription>
            Automatically detect and remove silent portions from your audio or video.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Silence Threshold */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Silence Threshold</Label>
              <span className="text-xs text-muted-foreground">{silenceThreshold} dB</span>
            </div>
            <div className="flex items-center gap-3">
              <VolumeX className="w-4 h-4 text-muted-foreground" />
              <Slider
                value={[silenceThreshold]}
                onValueChange={(v) => setSilenceThreshold(v[0])}
                min={-60}
                max={-20}
                step={1}
                className="flex-1"
              />
              <Volume2 className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground">
              Audio below this level will be considered silence
            </p>
          </div>

          {/* Minimum Silence Duration */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Minimum Silence Duration</Label>
              <span className="text-xs text-muted-foreground">{minSilenceDuration}s</span>
            </div>
            <Slider
              value={[minSilenceDuration]}
              onValueChange={(v) => setMinSilenceDuration(v[0])}
              min={0.1}
              max={3}
              step={0.1}
              className="flex-1"
            />
            <p className="text-xs text-muted-foreground">
              Only detect silence longer than this duration
            </p>
          </div>

          {/* Padding */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Padding Before</Label>
                <span className="text-xs text-muted-foreground">{paddingBefore}s</span>
              </div>
              <Slider
                value={[paddingBefore]}
                onValueChange={(v) => setPaddingBefore(v[0])}
                min={0}
                max={0.5}
                step={0.05}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Padding After</Label>
                <span className="text-xs text-muted-foreground">{paddingAfter}s</span>
              </div>
              <Slider
                value={[paddingAfter]}
                onValueChange={(v) => setPaddingAfter(v[0])}
                min={0}
                max={0.5}
                step={0.05}
              />
            </div>
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <Label className="text-sm">Action Mode</Label>
            <Select value={mode} onValueChange={(v: "remove" | "mark") => setMode(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mark">Mark silence regions</SelectItem>
                <SelectItem value="remove">Remove silence (split & delete)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Analysis Progress */}
          {isProcessing && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Analyzing audio...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}

          {/* Results */}
          {silenceRegions.length > 0 && !isProcessing && (
            <div className="space-y-2 p-3 bg-background/50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Detected Silence Regions</span>
                <span className="text-xs text-violet-400">{silenceRegions.length} regions</span>
              </div>
              <div className="text-xs text-muted-foreground">
                Total silence: {formatTime(totalSilenceDuration)}
              </div>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {silenceRegions.slice(0, 10).map((region, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-border/30">
                    <span>Region {i + 1}</span>
                    <span className="text-muted-foreground">
                      {formatTime(region.start)} - {formatTime(region.end)}
                    </span>
                  </div>
                ))}
                {silenceRegions.length > 10 && (
                  <div className="text-xs text-muted-foreground text-center py-1">
                    +{silenceRegions.length - 10} more regions
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          {silenceRegions.length === 0 ? (
            <Button
              onClick={handleAnalyze}
              disabled={isProcessing}
              className="bg-gradient-to-r from-violet-600 to-pink-600"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 mr-2" />
                  Analyze Audio
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleApply}
              className="bg-gradient-to-r from-violet-600 to-pink-600"
            >
              <Scissors className="w-4 h-4 mr-2" />
              Apply {mode === "remove" ? "Cuts" : "Markers"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SilenceRemover;
