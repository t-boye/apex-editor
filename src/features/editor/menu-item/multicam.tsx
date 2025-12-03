import { useState, useCallback } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Camera,
  Plus,
  Play,
  Trash2,
  RefreshCw,
  Grid3X3,
  Film,
  AudioLines,
  Clock,
  Settings2,
  Download,
  CheckCircle2
} from "lucide-react";
import { toast } from "sonner";
import { useMulticamStore } from "../store/use-multicam-store";
import useStore from "../store/use-store";
import {
  GRID_LAYOUTS,
  GridLayout,
  SyncMethod,
  createMulticamClip,
  createMulticamAngle
} from "../interfaces/multicam";
import { syncAudioClips } from "@/lib/services/multicam-sync";

export const Multicam = () => {
  const [newSessionName, setNewSessionName] = useState("");
  const [syncProgress, setSyncProgress] = useState<{
    progress: number;
    message: string;
  } | null>(null);

  const { activeIds, trackItemsMap } = useStore();

  const {
    session,
    activeClipId,
    createSession,
    closeSession,
    setGridLayout,
    addClip,
    removeClip,
    setActiveClip,
    setActiveAngle,
    syncAngles,
    removeCut,
    exportToTimeline,
    getActiveClip
  } = useMulticamStore();

  const activeClip = getActiveClip();

  // Get selected video items from store
  const selectedVideoItems = activeIds
    .map((id) => trackItemsMap[id])
    .filter((item) => item?.type === "video");

  const handleCreateSession = useCallback(() => {
    createSession(newSessionName || undefined);
    setNewSessionName("");
    toast.success("Multicam session created");
  }, [createSession, newSessionName]);

  const handleAddSelectedAsAngles = useCallback(() => {
    if (!session) {
      toast.error("Create a session first");
      return;
    }

    if (selectedVideoItems.length < 2) {
      toast.error("Select at least 2 video clips in the timeline");
      return;
    }

    const angles = selectedVideoItems.map((item, index) =>
      createMulticamAngle(
        item.id,
        item.name || `Angle ${index + 1}`,
        index
      )
    );

    const clip = createMulticamClip(angles, "Multicam Clip");
    addClip(clip);
    toast.success(`Created multicam clip with ${angles.length} angles`);
  }, [session, selectedVideoItems, addClip]);

  const handleSyncAngles = useCallback(
    async (method: SyncMethod) => {
      if (!activeClip) {
        toast.error("No clip selected");
        return;
      }

      if (activeClip.angles.length < 2) {
        toast.error("Need at least 2 angles to sync");
        return;
      }

      setSyncProgress({ progress: 0, message: "Starting sync..." });

      try {
        const audioUrls = activeClip.angles.map((angle) => {
          const item = trackItemsMap[angle.trackItemId];
          return item?.details?.src || "";
        });

        const result = await syncAudioClips(
          audioUrls.filter((url) => url),
          method,
          (progress, message) => {
            setSyncProgress({ progress, message });
          }
        );

        if (result.success) {
          syncAngles(activeClip.id, method, result.offsets);
          toast.success(result.message || "Sync complete");
        } else {
          toast.error(result.message || "Sync failed");
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Sync failed");
      } finally {
        setSyncProgress(null);
      }
    },
    [activeClip, syncAngles, trackItemsMap]
  );

  const handleExport = useCallback(() => {
    exportToTimeline();
    toast.success("Exported multicam edit to timeline");
  }, [exportToTimeline]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2 h-12 px-4 border-b border-border/50">
        <Camera size={18} className="text-blue-400" />
        <span className="text-sm font-medium">Multi-Cam</span>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {!session ? (
            /* No Session - Create Session View */
            <div className="space-y-4">
              <div className="rounded-lg border border-border/50 bg-background/30 p-4 space-y-3">
                <div className="flex items-center gap-2 mb-3">
                  <Grid3X3 size={16} className="text-violet-400" />
                  <Label className="text-sm font-medium">
                    Create Multicam Session
                  </Label>
                </div>

                <Input
                  placeholder="Session name (optional)"
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  className="h-9"
                />

                <Button
                  className="w-full"
                  onClick={handleCreateSession}
                >
                  <Plus size={16} className="mr-2" />
                  Create Session
                </Button>
              </div>

              {/* Instructions */}
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4 space-y-2">
                <h4 className="text-sm font-medium text-blue-200">
                  How to use Multi-Cam
                </h4>
                <ol className="text-xs text-blue-200/80 space-y-1 list-decimal list-inside">
                  <li>Create a multicam session</li>
                  <li>Select 2+ video clips in the timeline</li>
                  <li>Add them as camera angles</li>
                  <li>Sync using audio waveforms</li>
                  <li>Switch angles during playback (keys 1-9)</li>
                  <li>Export edited sequence to timeline</li>
                </ol>
              </div>

              {/* Keyboard Shortcuts */}
              <div className="rounded-lg border border-border/50 p-3">
                <Label className="text-xs text-muted-foreground mb-2 block">
                  Keyboard Shortcuts
                </Label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">1-9</span>
                    <span>Switch angle</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Space</span>
                    <span>Play/Pause</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Session Active */
            <div className="space-y-4">
              {/* Session Header */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-violet-500/10 border border-violet-500/30">
                <div>
                  <h3 className="text-sm font-medium">{session.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    {session.clips.length} clip(s) •{" "}
                    {session.cuts.length} cut(s)
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7"
                  onClick={closeSession}
                >
                  Close
                </Button>
              </div>

              {/* Add Clips */}
              <div className="rounded-lg border border-border/50 p-3 space-y-3">
                <Label className="text-xs font-medium">Add Camera Angles</Label>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Selected videos:
                  </span>
                  <Badge variant="secondary">
                    {selectedVideoItems.length}
                  </Badge>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={handleAddSelectedAsAngles}
                  disabled={selectedVideoItems.length < 2}
                >
                  <Film size={14} className="mr-2" />
                  Create Multicam Clip
                </Button>
              </div>

              {/* Clips List */}
              {session.clips.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs font-medium">Clips</Label>

                  {session.clips.map((clip) => (
                    <div
                      key={clip.id}
                      className={`rounded-lg border p-3 cursor-pointer transition-all ${
                        clip.id === activeClipId
                          ? "border-violet-500 bg-violet-500/10"
                          : "border-border/50 hover:border-border"
                      }`}
                      onClick={() => setActiveClip(clip.id)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">{clip.name}</span>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeClip(clip.id);
                          }}
                        >
                          <Trash2 size={12} />
                        </Button>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {clip.angles.map((angle, index) => (
                          <Badge
                            key={angle.id}
                            variant={
                              angle.id === clip.activeAngleId
                                ? "default"
                                : "outline"
                            }
                            className="text-[10px] cursor-pointer"
                            style={{
                              backgroundColor:
                                angle.id === clip.activeAngleId
                                  ? angle.color
                                  : "transparent",
                              borderColor: angle.color
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveAngle(clip.id, angle.id);
                            }}
                          >
                            {index + 1}: {angle.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Sync Controls */}
              {activeClip && (
                <div className="rounded-lg border border-border/50 p-3 space-y-3">
                  <Label className="text-xs font-medium">Synchronization</Label>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSyncAngles("audio")}
                      disabled={!!syncProgress}
                    >
                      <AudioLines size={14} className="mr-1" />
                      Audio
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSyncAngles("timecode")}
                      disabled={!!syncProgress}
                    >
                      <Clock size={14} className="mr-1" />
                      Timecode
                    </Button>
                  </div>

                  {syncProgress && (
                    <div className="space-y-1">
                      <Progress value={syncProgress.progress} className="h-1" />
                      <p className="text-[10px] text-muted-foreground">
                        {syncProgress.message}
                      </p>
                    </div>
                  )}

                  {activeClip.syncMethod !== "manual" && !syncProgress && (
                    <div className="flex items-center gap-1 text-green-500">
                      <CheckCircle2 size={12} />
                      <span className="text-[10px]">
                        Synced via {activeClip.syncMethod}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Grid Layout */}
              <div className="rounded-lg border border-border/50 p-3 space-y-2">
                <Label className="text-xs font-medium">Preview Layout</Label>
                <Select
                  value={session.gridLayout}
                  onValueChange={(v) => setGridLayout(v as GridLayout)}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(GRID_LAYOUTS).map(([key, config]) => (
                      <SelectItem key={key} value={key}>
                        {config.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Cuts List */}
              {session.cuts.length > 0 && activeClip && (
                <div className="rounded-lg border border-border/50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium">
                      Cuts ({session.cuts.length})
                    </Label>
                  </div>

                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {session.cuts.map((cut) => {
                      const toAngle = activeClip.angles.find(
                        (a) => a.id === cut.toAngleId
                      );
                      return (
                        <div
                          key={cut.id}
                          className="flex items-center justify-between text-xs p-1.5 rounded bg-background/50"
                        >
                          <span className="font-mono">
                            {formatTime(cut.time)}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px]"
                            style={{ borderColor: toAngle?.color }}
                          >
                            {toAngle?.name}
                          </Badge>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-5 w-5"
                            onClick={() => removeCut(cut.id)}
                          >
                            <Trash2 size={10} />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Export Button */}
              <Button
                className="w-full"
                onClick={handleExport}
                disabled={!activeClip || session.cuts.length === 0}
              >
                <Download size={16} className="mr-2" />
                Export to Timeline
              </Button>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

const formatTime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
};

export default Multicam;
