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
import { Scissors, Wand2, Loader2, Volume2, VolumeX, AlertCircle, Link2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { dispatch } from "@designcombo/events";
import { ADD_ITEMS, LAYER_DELETE, ADD_TEXT } from "@designcombo/state";
import { generateId } from "@designcombo/timeline";
import useStore from "../store/use-store";
import { Progress } from "@/components/ui/progress";
import { ITrackItem, IAudio, IVideo } from "@designcombo/types";

interface SilenceRegion {
  start: number; // in seconds
  end: number; // in seconds
  duration: number; // in seconds
}

interface NonSilentRegion {
  start: number; // in seconds (relative to source media)
  end: number; // in seconds (relative to source media)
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
  const [audioDuration, setAudioDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Settings
  const [silenceThreshold, setSilenceThreshold] = useState(-40); // dB
  const [minSilenceDuration, setMinSilenceDuration] = useState(0.5); // seconds
  const [paddingBefore, setPaddingBefore] = useState(0.1); // seconds
  const [paddingAfter, setPaddingAfter] = useState(0.1); // seconds
  const [mode, setMode] = useState<"remove" | "mark">("remove");
  const [syncLinkedTracks, setSyncLinkedTracks] = useState(true); // Sync cuts with overlapping video/audio

  const { activeIds, trackItemsMap, size } = useStore();

  // Find overlapping track items (video/audio that overlap with the selected item)
  const getLinkedTrackItems = useCallback((sourceItem: ITrackItem) => {
    const linkedItems: ITrackItem[] = [];
    const sourceStart = sourceItem.display.from;
    const sourceEnd = sourceItem.display.to;

    Object.values(trackItemsMap).forEach((item) => {
      if (item.id === sourceItem.id) return; // Skip the source item itself

      // Only link video and audio items
      if (item.type !== "video" && item.type !== "audio") return;

      // Check for significant overlap (at least 50% overlap)
      const itemStart = item.display.from;
      const itemEnd = item.display.to;

      const overlapStart = Math.max(sourceStart, itemStart);
      const overlapEnd = Math.min(sourceEnd, itemEnd);
      const overlapDuration = overlapEnd - overlapStart;

      if (overlapDuration <= 0) return; // No overlap

      const sourceDuration = sourceEnd - sourceStart;
      const itemDuration = itemEnd - itemStart;
      const overlapPercentage = Math.max(
        overlapDuration / sourceDuration,
        overlapDuration / itemDuration
      );

      // Consider items linked if they overlap by at least 80%
      if (overlapPercentage >= 0.8) {
        linkedItems.push(item as ITrackItem);
      }
    });

    return linkedItems;
  }, [trackItemsMap]);

  // Get the selected track item
  const getSelectedTrackItem = useCallback(() => {
    const selectedId = trackItemId || activeIds[0];
    if (!selectedId) return null;

    const trackItem = trackItemsMap[selectedId];
    if (!trackItem) return null;

    // Only allow audio and video items
    if (trackItem.type !== "audio" && trackItem.type !== "video") {
      return null;
    }

    return trackItem as ITrackItem & (IAudio | IVideo);
  }, [trackItemId, activeIds, trackItemsMap]);

  // Calculate non-silent regions from silent regions
  const getNonSilentRegions = useCallback((
    silentRegions: SilenceRegion[],
    totalDuration: number
  ): NonSilentRegion[] => {
    if (silentRegions.length === 0) {
      return [{ start: 0, end: totalDuration }];
    }

    const nonSilent: NonSilentRegion[] = [];
    let currentPos = 0;

    // Sort silence regions by start time
    const sorted = [...silentRegions].sort((a, b) => a.start - b.start);

    for (const region of sorted) {
      // Add non-silent region before this silent region
      if (region.start > currentPos) {
        nonSilent.push({
          start: currentPos,
          end: region.start
        });
      }
      currentPos = region.end;
    }

    // Add remaining non-silent region after last silent region
    if (currentPos < totalDuration) {
      nonSilent.push({
        start: currentPos,
        end: totalDuration
      });
    }

    return nonSilent;
  }, []);

  const analyzeAudio = useCallback(async (url: string): Promise<{ regions: SilenceRegion[], duration: number }> => {
    return new Promise((resolve, reject) => {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

      fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error("Failed to fetch audio");
          return response.arrayBuffer();
        })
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
          const totalChunks = Math.ceil(channelData.length / chunkSize);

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
                  // Apply padding - shrink the silence region
                  const adjustedStart = silenceStart + paddingAfter;
                  const adjustedEnd = currentTime - paddingBefore;

                  if (adjustedEnd > adjustedStart) {
                    regions.push({
                      start: adjustedStart,
                      end: adjustedEnd,
                      duration: adjustedEnd - adjustedStart
                    });
                  }
                }
                silenceStart = null;
              }
            }
          }

          // Handle silence at the end
          if (silenceStart !== null) {
            const duration = audioBuffer.duration - silenceStart;
            if (duration >= minSilenceDuration) {
              const adjustedStart = silenceStart + paddingAfter;
              const adjustedEnd = audioBuffer.duration;

              if (adjustedEnd > adjustedStart) {
                regions.push({
                  start: adjustedStart,
                  end: adjustedEnd,
                  duration: adjustedEnd - adjustedStart
                });
              }
            }
          }

          audioContext.close();
          resolve({ regions, duration: audioBuffer.duration });
        })
        .catch(reject);
    });
  }, [silenceThreshold, minSilenceDuration, paddingBefore, paddingAfter]);

  const handleAnalyze = async () => {
    setError(null);
    const trackItem = getSelectedTrackItem();

    if (!trackItem && !audioUrl) {
      setError("Please select an audio or video track item first");
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setSilenceRegions([]);

    try {
      const url = audioUrl || trackItem?.details?.src;
      if (!url) throw new Error("No audio source found");

      const result = await analyzeAudio(url);
      setSilenceRegions(result.regions);
      setAudioDuration(result.duration);

      if (result.regions.length === 0) {
        setError("No significant silence detected with current settings");
      }
    } catch (error) {
      console.error("Error analyzing audio:", error);
      setError("Failed to analyze audio. Make sure the file is accessible.");
    } finally {
      setIsProcessing(false);
      setProgress(100);
    }
  };

  const handleApply = () => {
    if (silenceRegions.length === 0) return;

    const trackItem = getSelectedTrackItem();
    if (!trackItem) {
      setError("No track item selected");
      return;
    }

    if (mode === "mark") {
      // Add visual text markers for each silence region on the timeline
      const markers = silenceRegions.map((region, index) => {
        const displayFrom = trackItem.display.from + (region.start * 1000);
        const displayTo = trackItem.display.from + (region.end * 1000);

        return {
          id: generateId(),
          type: "text",
          name: `Silence ${index + 1}`,
          display: {
            from: displayFrom,
            to: displayTo
          },
          details: {
            text: `🔇 Silence ${index + 1}`,
            fontSize: 24,
            fontFamily: "Arial",
            color: "#ff6b6b",
            backgroundColor: "rgba(255, 107, 107, 0.2)",
            top: 50,
            left: size.width / 2 - 100,
            width: 200,
            height: 40,
            opacity: 80
          }
        };
      });

      // Add markers as text items
      dispatch(ADD_ITEMS, {
        payload: {
          trackItems: markers,
          tracks: [{
            id: generateId(),
            items: markers.map(m => m.id),
            type: "text"
          }]
        }
      });

      setOpen(false);
      return;
    }

    // Remove mode: Create new clips for non-silent regions
    const nonSilentRegions = getNonSilentRegions(silenceRegions, audioDuration);

    if (nonSilentRegions.length === 0) {
      setError("No content would remain after removing silence");
      return;
    }

    // Get linked tracks (video/audio that overlap with the selected item)
    const linkedItems = syncLinkedTracks ? getLinkedTrackItems(trackItem) : [];
    const allItemsToProcess = [trackItem, ...linkedItems];
    const allItemIdsToDelete = allItemsToProcess.map(item => item.id);

    // Calculate the original item's trim offset (where in the source media it starts)
    const originalDisplayFrom = trackItem.display.from; // in ms

    // Create new track items for each item being processed
    const allNewTrackItems: any[] = [];
    const tracksByType: Record<string, { id: string; items: string[]; type: string }> = {};

    allItemsToProcess.forEach((itemToProcess) => {
      const itemTrimFrom = itemToProcess.trim?.from || 0; // in ms
      const itemDisplayFrom = itemToProcess.display.from; // in ms

      // Calculate offset between this item and the main track item
      const displayOffset = itemDisplayFrom - originalDisplayFrom;

      let timelinePosition = originalDisplayFrom;

      nonSilentRegions.forEach((region, index) => {
        const regionDurationMs = (region.end - region.start) * 1000;

        // Calculate trim positions in the source media
        // Adjust for any offset if the linked item starts at a different time
        const regionStartMs = region.start * 1000;
        const regionEndMs = region.end * 1000;

        // For linked items, we need to calculate what portion of THEIR media corresponds to this region
        const trimFrom = itemTrimFrom + regionStartMs + displayOffset;
        const trimTo = itemTrimFrom + regionEndMs + displayOffset;

        const newItem = {
          ...itemToProcess,
          id: generateId(),
          name: `${itemToProcess.name || itemToProcess.type} (${index + 1})`,
          display: {
            from: timelinePosition,
            to: timelinePosition + regionDurationMs
          },
          trim: {
            from: Math.max(0, trimFrom),
            to: trimTo
          }
        };

        allNewTrackItems.push(newItem);

        // Group items by type for proper track creation
        if (!tracksByType[itemToProcess.type]) {
          tracksByType[itemToProcess.type] = {
            id: generateId(),
            items: [],
            type: itemToProcess.type
          };
        }
        tracksByType[itemToProcess.type].items.push(newItem.id);

        // Only update timeline position once (based on main track item)
        if (itemToProcess.id === trackItem.id) {
          timelinePosition += regionDurationMs;
        }
      });

      // Update timelinePosition for next iteration based on regions
      timelinePosition = originalDisplayFrom;
      nonSilentRegions.forEach((region) => {
        timelinePosition += (region.end - region.start) * 1000;
      });
    });

    // Delete all original track items (main + linked)
    dispatch(LAYER_DELETE, {
      payload: {
        trackItemIds: allItemIdsToDelete
      }
    });

    // Add all new track items
    dispatch(ADD_ITEMS, {
      payload: {
        trackItems: allNewTrackItems,
        tracks: Object.values(tracksByType)
      }
    });

    // Reset state and close
    setSilenceRegions([]);
    setAudioDuration(0);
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
          {/* Selected Track Info */}
          {getSelectedTrackItem() ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 p-2 bg-violet-500/10 border border-violet-500/20 rounded-lg text-sm">
                <div className="w-2 h-2 rounded-full bg-violet-400" />
                <span className="text-violet-300">
                  Selected: {getSelectedTrackItem()?.name || getSelectedTrackItem()?.type}
                </span>
              </div>
              {/* Show linked tracks info */}
              {syncLinkedTracks && mode === "remove" && getLinkedTrackItems(getSelectedTrackItem()!).length > 0 && (
                <div className="flex items-center gap-2 p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs text-blue-300">
                  <Link2 className="w-3 h-3" />
                  <span>
                    Will also cut: {getLinkedTrackItems(getSelectedTrackItem()!).map(item => item.name || item.type).join(", ")}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-sm text-yellow-400">
              <AlertCircle className="w-4 h-4" />
              <span>Select an audio or video clip on the timeline first</span>
            </div>
          )}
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

          {/* Sync Linked Tracks - Only show in remove mode */}
          {mode === "remove" && (
            <div className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-violet-400" />
                <div>
                  <Label className="text-sm">Sync linked video/audio</Label>
                  <p className="text-xs text-muted-foreground">
                    Cut overlapping tracks at the same points
                  </p>
                </div>
              </div>
              <Switch
                checked={syncLinkedTracks}
                onCheckedChange={setSyncLinkedTracks}
              />
            </div>
          )}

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

          {/* Error Message */}
          {error && !isProcessing && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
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

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          {silenceRegions.length === 0 ? (
            <Button
              onClick={handleAnalyze}
              disabled={isProcessing || !getSelectedTrackItem()}
              className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50"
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
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setSilenceRegions([]);
                  setError(null);
                }}
              >
                Re-analyze
              </Button>
              <Button
                onClick={handleApply}
                className="bg-violet-600 hover:bg-violet-500"
              >
                <Scissors className="w-4 h-4 mr-2" />
                Apply {mode === "remove" ? "Cuts" : "Markers"}
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SilenceRemover;
