import { useState, useCallback } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import {
  Camera,
  Plus,
  Trash2,
  RefreshCw,
  AudioLines,
  Clock,
  Grid3X3,
  Play,
  Film,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Download
} from "lucide-react";
import { toast } from "sonner";
import { useMulticamStore } from "../store/use-multicam-store";
import {
  GRID_LAYOUTS,
  GridLayout,
  SyncMethod,
  IMulticamAngle,
  createMulticamClip,
  createMulticamAngle
} from "../interfaces/multicam";
import { syncAudioClips } from "@/lib/services/multicam-sync";

interface MulticamControlsProps {
  selectedTrackItems?: Array<{ id: string; name?: string; src?: string }>;
}

const MulticamControls = ({ selectedTrackItems = [] }: MulticamControlsProps) => {
  const [syncProgress, setSyncProgress] = useState<{
    progress: number;
    message: string;
  } | null>(null);
  const [newSessionName, setNewSessionName] = useState("");

  const {
    session,
    activeClipId,
    createSession,
    closeSession,
    setGridLayout,
    addClip,
    removeClip,
    setActiveClip,
    addAngle,
    removeAngle,
    updateAngle,
    setActiveAngle,
    syncAngles,
    removeCut,
    exportToTimeline,
    getActiveClip
  } = useMulticamStore();

  const activeClip = getActiveClip();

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

    if (selectedTrackItems.length < 2) {
      toast.error("Select at least 2 video clips");
      return;
    }

    const angles: IMulticamAngle[] = selectedTrackItems.map((item, index) =>
      createMulticamAngle(item.id, item.name || `Angle ${index + 1}`, index)
    );

    const clip = createMulticamClip(angles, "Multicam Clip");
    addClip(clip);
    toast.success(`Created multicam clip with ${angles.length} angles`);
  }, [session, selectedTrackItems, addClip]);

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
        // Get audio URLs from angles (placeholder - would come from actual video items)
        const audioUrls = activeClip.angles.map(
          (angle) => `/api/audio/${angle.trackItemId}`
        );

        const result = await syncAudioClips(
          audioUrls,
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
    [activeClip, syncAngles]
  );

  const handleExport = useCallback(() => {
    exportToTimeline();
    toast.success("Exported to timeline");
  }, [exportToTimeline]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 h-12 px-4 border-b border-border/50">
        <Camera size={18} className="text-blue-400" />
        <span className="text-sm font-medium">Multi-Cam</span>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {!session ? (
            /* No Session View */
            <div className="space-y-4">
              <div className="rounded-lg border border-border/50 p-4 space-y-3">
                <Label className="text-xs font-medium">Create Session</Label>
                <Input
                  placeholder="Session name (optional)"
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  className="h-8 text-xs"
                />
                <Button
                  className="w-full h-8 text-xs"
                  onClick={handleCreateSession}
                >
                  <Plus size={14} className="mr-1" />
                  Create Multicam Session
                </Button>
              </div>

              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="text-xs text-amber-200">
                  Select 2 or more video clips in the timeline, then create a
                  session to sync and edit them as a multicam clip.
                </p>
              </div>
            </div>
          ) : (
            /* Session Active View */
            <div className="space-y-4">
              {/* Session Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium">{session.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    {session.clips.length} clip(s)
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={closeSession}
                >
                  Close
                </Button>
              </div>

              <Accordion
                type="multiple"
                defaultValue={["clips", "sync", "settings"]}
                className="space-y-2"
              >
                {/* Clips Section */}
                <AccordionItem
                  value="clips"
                  className="border border-border/50 rounded-lg px-3"
                >
                  <AccordionTrigger className="py-3 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Film size={14} />
                      <span className="text-xs font-medium">Clips & Angles</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-3">
                    {/* Add from Selection */}
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full h-8 text-xs"
                      onClick={handleAddSelectedAsAngles}
                      disabled={selectedTrackItems.length < 2}
                    >
                      <Plus size={14} className="mr-1" />
                      Add Selected as Multicam
                      {selectedTrackItems.length > 0 && (
                        <Badge variant="secondary" className="ml-2 text-[10px]">
                          {selectedTrackItems.length}
                        </Badge>
                      )}
                    </Button>

                    {/* Clip List */}
                    {session.clips.map((clip) => (
                      <div
                        key={clip.id}
                        className={`rounded-lg border p-3 space-y-2 cursor-pointer transition-colors ${
                          clip.id === activeClipId
                            ? "border-violet-500 bg-violet-500/10"
                            : "border-border/50 hover:border-border"
                        }`}
                        onClick={() => setActiveClip(clip.id)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium">
                            {clip.name}
                          </span>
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
                                  : "secondary"
                              }
                              className="text-[10px] cursor-pointer"
                              style={{
                                backgroundColor:
                                  angle.id === clip.activeAngleId
                                    ? angle.color
                                    : undefined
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

                    {session.clips.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        No clips yet. Select videos and add them.
                      </p>
                    )}
                  </AccordionContent>
                </AccordionItem>

                {/* Sync Section */}
                <AccordionItem
                  value="sync"
                  className="border border-border/50 rounded-lg px-3"
                >
                  <AccordionTrigger className="py-3 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <RefreshCw size={14} />
                      <span className="text-xs font-medium">
                        Synchronization
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-3">
                    {activeClip ? (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => handleSyncAngles("audio")}
                            disabled={!!syncProgress}
                          >
                            <AudioLines size={12} className="mr-1" />
                            Audio Sync
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => handleSyncAngles("timecode")}
                            disabled={!!syncProgress}
                          >
                            <Clock size={12} className="mr-1" />
                            Timecode
                          </Button>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full h-8 text-xs"
                          onClick={() => handleSyncAngles("manual")}
                          disabled={!!syncProgress}
                        >
                          Manual Sync
                        </Button>

                        {syncProgress && (
                          <div className="space-y-2">
                            <Progress value={syncProgress.progress} />
                            <p className="text-[10px] text-muted-foreground">
                              {syncProgress.message}
                            </p>
                          </div>
                        )}

                        {/* Manual Offset Controls */}
                        <div className="space-y-2 pt-2 border-t border-border/50">
                          <Label className="text-xs text-muted-foreground">
                            Manual Offsets
                          </Label>
                          {activeClip.angles.map((angle, index) => (
                            <div
                              key={angle.id}
                              className="flex items-center gap-2"
                            >
                              <span
                                className="text-xs min-w-[60px]"
                                style={{ color: angle.color }}
                              >
                                {index + 1}: {angle.name}
                              </span>
                              <Slider
                                value={[angle.offset]}
                                onValueChange={([v]) =>
                                  updateAngle(activeClip.id, angle.id, {
                                    offset: v
                                  })
                                }
                                min={-10000}
                                max={10000}
                                step={10}
                                className="flex-1"
                              />
                              <span className="text-[10px] text-muted-foreground min-w-[50px] text-right">
                                {angle.offset}ms
                              </span>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center">
                        Select a clip to sync angles
                      </p>
                    )}
                  </AccordionContent>
                </AccordionItem>

                {/* Settings Section */}
                <AccordionItem
                  value="settings"
                  className="border border-border/50 rounded-lg px-3"
                >
                  <AccordionTrigger className="py-3 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Grid3X3 size={14} />
                      <span className="text-xs font-medium">Settings</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-3">
                    <div className="space-y-2">
                      <Label className="text-xs">Grid Layout</Label>
                      <Select
                        value={session.gridLayout}
                        onValueChange={(v) => setGridLayout(v as GridLayout)}
                      >
                        <SelectTrigger className="h-8 text-xs">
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

                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Show Waveforms</Label>
                      <Switch
                        checked={session.showWaveforms}
                        onCheckedChange={() =>
                          useMulticamStore.getState().toggleWaveforms()
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Show Timecode</Label>
                      <Switch
                        checked={session.showTimecode}
                        onCheckedChange={() =>
                          useMulticamStore.getState().toggleTimecode()
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Live Preview</Label>
                      <Switch
                        checked={session.isLivePreview}
                        onCheckedChange={() =>
                          useMulticamStore.getState().toggleLivePreview()
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Audio Follows Video</Label>
                      <Switch
                        checked={session.audioFollowVideo}
                        onCheckedChange={(v) =>
                          useMulticamStore.getState().setAudioFollowVideo(v)
                        }
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>

                {/* Cuts Section */}
                {activeClip && session.cuts.length > 0 && (
                  <AccordionItem
                    value="cuts"
                    className="border border-border/50 rounded-lg px-3"
                  >
                    <AccordionTrigger className="py-3 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Play size={14} />
                        <span className="text-xs font-medium">
                          Cuts ({session.cuts.length})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4 space-y-2">
                      {session.cuts.map((cut, index) => {
                        const fromAngle = activeClip.angles.find(
                          (a) => a.id === cut.fromAngleId
                        );
                        const toAngle = activeClip.angles.find(
                          (a) => a.id === cut.toAngleId
                        );

                        return (
                          <div
                            key={cut.id}
                            className="flex items-center justify-between p-2 rounded border border-border/50 text-xs"
                          >
                            <span className="font-mono">
                              {formatTime(cut.time)}
                            </span>
                            <span>
                              <span style={{ color: fromAngle?.color }}>
                                {fromAngle?.name}
                              </span>
                              {" → "}
                              <span style={{ color: toAngle?.color }}>
                                {toAngle?.name}
                              </span>
                            </span>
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
                    </AccordionContent>
                  </AccordionItem>
                )}
              </Accordion>

              {/* Export Button */}
              <Button
                className="w-full h-9"
                onClick={handleExport}
                disabled={!activeClip || session.cuts.length === 0}
              >
                <Download size={14} className="mr-2" />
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
  const remainingMs = ms % 1000;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}.${Math.floor(remainingMs / 100)}`;
};

export default MulticamControls;
