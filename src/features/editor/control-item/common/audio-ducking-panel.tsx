import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  AudioLines,
  Plus,
  Trash2,
  ChevronDown,
  Volume2,
  Music,
  Mic,
  ArrowRight,
} from "lucide-react";
import { useState, useEffect } from "react";
import useAudioDuckingStore, { DuckingRule } from "../../store/use-audio-ducking-store";
import useStore from "../../store/use-store";
import { cn } from "@/lib/utils";

interface AudioDuckingPanelProps {
  trackItemId?: string;
}

function DuckingRuleItem({
  rule,
  audioTracks,
  onUpdate,
  onDelete,
  onToggle,
}: {
  rule: DuckingRule;
  audioTracks: { id: string; name: string }[];
  onUpdate: (updates: Partial<DuckingRule>) => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { duckingStates } = useAudioDuckingStore();
  const state = duckingStates[rule.id];

  const sourceName = audioTracks.find((t) => t.id === rule.sourceTrackId)?.name || "Unknown";
  const targetName = audioTracks.find((t) => t.id === rule.targetTrackId)?.name || "Unknown";

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="bg-muted/30 rounded-lg border border-border/50 overflow-hidden">
        <CollapsibleTrigger asChild>
          <div
            className={cn(
              "flex items-center justify-between p-2 cursor-pointer hover:bg-muted/50 transition-colors",
              !rule.enabled && "opacity-50"
            )}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="flex items-center gap-1 text-xs">
                <Mic className="h-3 w-3 text-green-400" />
                <span className="truncate max-w-[60px]">{sourceName}</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                <Music className="h-3 w-3 text-blue-400" />
                <span className="truncate max-w-[60px]">{targetName}</span>
              </div>
              {state?.isActive && (
                <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
              )}
            </div>
            <div className="flex items-center gap-1">
              <Switch
                checked={rule.enabled}
                onCheckedChange={() => onToggle()}
                onClick={(e) => e.stopPropagation()}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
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
            {/* Rule name */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Name</Label>
              <Input
                value={rule.name}
                onChange={(e) => onUpdate({ name: e.target.value })}
                className="h-7 text-xs"
              />
            </div>

            {/* Source and target selection */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Mic className="h-3 w-3 text-green-400" />
                  Source
                </Label>
                <Select
                  value={rule.sourceTrackId}
                  onValueChange={(v) => onUpdate({ sourceTrackId: v })}
                >
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {audioTracks.map((track) => (
                      <SelectItem key={track.id} value={track.id}>
                        {track.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Music className="h-3 w-3 text-blue-400" />
                  Target
                </Label>
                <Select
                  value={rule.targetTrackId}
                  onValueChange={(v) => onUpdate({ targetTrackId: v })}
                >
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {audioTracks.map((track) => (
                      <SelectItem key={track.id} value={track.id}>
                        {track.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Threshold */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-xs text-muted-foreground">Threshold</Label>
                <span className="text-xs text-muted-foreground">{rule.threshold}dB</span>
              </div>
              <Slider
                value={[rule.threshold]}
                onValueChange={(v) => onUpdate({ threshold: v[0] })}
                min={-60}
                max={0}
              />
            </div>

            {/* Duck amount */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-xs text-muted-foreground">Duck Amount</Label>
                <span className="text-xs text-muted-foreground">{rule.duckAmount}%</span>
              </div>
              <Slider
                value={[rule.duckAmount]}
                onValueChange={(v) => onUpdate({ duckAmount: v[0] })}
                min={0}
                max={100}
              />
            </div>

            {/* Attack and Release */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Attack</Label>
                <Slider
                  value={[rule.attackTime]}
                  onValueChange={(v) => onUpdate({ attackTime: v[0] })}
                  min={1}
                  max={500}
                />
                <span className="text-[10px] text-muted-foreground">{rule.attackTime}ms</span>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">Release</Label>
                <Slider
                  value={[rule.releaseTime]}
                  onValueChange={(v) => onUpdate({ releaseTime: v[0] })}
                  min={50}
                  max={2000}
                />
                <span className="text-[10px] text-muted-foreground">{rule.releaseTime}ms</span>
              </div>
            </div>

            {/* Hold time */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-xs text-muted-foreground">Hold Time</Label>
                <span className="text-xs text-muted-foreground">{rule.holdTime}ms</span>
              </div>
              <Slider
                value={[rule.holdTime]}
                onValueChange={(v) => onUpdate({ holdTime: v[0] })}
                min={0}
                max={2000}
              />
            </div>

            {/* Current state indicator */}
            {state && (
              <div className="flex items-center justify-between text-xs bg-muted/20 rounded px-2 py-1">
                <span className="text-muted-foreground">
                  Status: {state.phase}
                </span>
                <span className="text-muted-foreground">
                  Gain: {Math.round(state.currentGain * 100)}%
                </span>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export default function AudioDuckingPanel({ trackItemId }: AudioDuckingPanelProps) {
  const {
    rules,
    globalEnabled,
    setGlobalEnabled,
    addRule,
    updateRule,
    deleteRule,
    toggleRule,
    createDialogueMusicRule,
  } = useAudioDuckingStore();

  const { tracks, trackItemsMap } = useStore();

  // Get audio tracks from the timeline
  const audioTracks = Object.values(trackItemsMap)
    .filter((item) => item.type === "audio" || item.type === "video")
    .map((item) => ({
      id: item.id,
      name: item.name || `Track ${item.id.slice(0, 6)}`,
    }));

  const handleAddRule = () => {
    if (audioTracks.length < 2) return;
    addRule({
      name: "New Ducking Rule",
      enabled: true,
      sourceTrackId: audioTracks[0]?.id || "",
      targetTrackId: audioTracks[1]?.id || audioTracks[0]?.id || "",
      threshold: -30,
      duckAmount: 60,
      attackTime: 50,
      holdTime: 200,
      releaseTime: 500,
      lookAhead: 20,
      range: 20,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <AudioLines size={14} />
          Audio Ducking
        </Label>
        <Switch
          checked={globalEnabled}
          onCheckedChange={setGlobalEnabled}
        />
      </div>

      <p className="text-[10px] text-muted-foreground">
        Automatically lower music volume when dialogue is detected.
      </p>

      {/* Quick presets */}
      {audioTracks.length >= 2 && (
        <div className="flex gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1 h-7 text-xs"
                  onClick={() => {
                    if (audioTracks.length >= 2) {
                      createDialogueMusicRule(audioTracks[0].id, audioTracks[1].id);
                    }
                  }}
                >
                  <Mic className="h-3 w-3 mr-1" />
                  Dialogue → Music
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Create a rule to duck music when dialogue plays
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {/* Rules list */}
      {rules.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <AudioLines className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">No ducking rules</p>
          <p className="text-xs mt-1">Add a rule to auto-adjust audio levels</p>
        </div>
      ) : (
        <ScrollArea className="max-h-[250px]">
          <div className="space-y-2">
            {rules.map((rule) => (
              <DuckingRuleItem
                key={rule.id}
                rule={rule}
                audioTracks={audioTracks}
                onUpdate={(updates) => updateRule(rule.id, updates)}
                onDelete={() => deleteRule(rule.id)}
                onToggle={() => toggleRule(rule.id)}
              />
            ))}
          </div>
        </ScrollArea>
      )}

      {/* Add rule button */}
      <Button
        variant="secondary"
        size="sm"
        className="w-full h-8 text-xs"
        onClick={handleAddRule}
        disabled={audioTracks.length < 2}
      >
        <Plus className="h-3 w-3 mr-1" />
        Add Ducking Rule
      </Button>

      {audioTracks.length < 2 && (
        <p className="text-[10px] text-yellow-500 text-center">
          Add at least 2 audio/video tracks to use ducking
        </p>
      )}
    </div>
  );
}
