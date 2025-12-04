import { ScrollArea } from "@/components/ui/scroll-area";
import { IAudio, ITrackItem } from "@designcombo/types";
import Volume from "./common/volume";
import Speed from "./common/speed";
import React, { useState, useEffect } from "react";
import { dispatch } from "@designcombo/events";
import { EDIT_OBJECT } from "@designcombo/state";
import { Button } from "@/components/ui/button";
import {
  Music,
  Sliders,
  Scissors,
  Volume2,
  Waves,
  ChevronDown,
  Sparkles
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

// Import new feature panels
import AudioMixerPanel from "./common/audio-mixer-panel";
import SplitEditPanel from "./common/split-edit-panel";
import AudioDuckingPanel from "./common/audio-ducking-panel";
import WaveformEditor from "./common/waveform-editor";

const BasicAudio = ({
  trackItem,
  type
}: {
  trackItem: ITrackItem & IAudio;
  type?: string;
}) => {
  const showAll = !type;
  const [properties, setProperties] = useState(trackItem);

  // Collapsible section states
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    waveform: false,
    mixer: false,
    splitEdit: false,
    ducking: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  useEffect(() => {
    setProperties(trackItem);
  }, [trackItem]);

  const handleChangeVolume = (v: number) => {
    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            volume: v
          }
        }
      }
    });

    setProperties((prev) => {
      return {
        ...prev,
        details: {
          ...prev.details,
          volume: v
        }
      };
    });
  };

  const handleChangeSpeed = (v: number) => {
    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          playbackRate: v
        }
      }
    });

    setProperties((prev) => {
      return {
        ...prev,
        playbackRate: v
      };
    });
  };

  const SectionHeader = ({
    title,
    icon: Icon,
    section,
    badge
  }: {
    title: string;
    icon: any;
    section: string;
    badge?: string;
  }) => (
    <CollapsibleTrigger asChild>
      <button
        onClick={() => toggleSection(section)}
        className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-muted/50 transition-colors group"
      >
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-green-400" />
          <span className="text-xs font-semibold text-primary">{title}</span>
          {badge && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-400">
              {badge}
            </span>
          )}
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            openSections[section] && "rotate-180"
          )}
        />
      </button>
    </CollapsibleTrigger>
  );

  return (
    <div className="flex flex-1 flex-col">
      <div className="text-text-primary flex h-12 flex-none items-center px-4 text-sm font-medium border-b border-border/30">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
            <Music className="w-4 h-4 text-green-400" />
          </div>
          <div>
            <p className="font-semibold">Audio</p>
            <p className="text-[10px] text-muted-foreground truncate max-w-[160px]">
              {trackItem.name || "Untitled"}
            </p>
          </div>
        </div>
      </div>
      <ScrollArea className="h-[calc(100vh-120px)]">
        <div className="flex flex-col gap-1 p-3">
          {/* Basic Section */}
          <Collapsible open={openSections.basic} onOpenChange={() => toggleSection("basic")}>
            <SectionHeader title="Basic" icon={Sparkles} section="basic" />
            <CollapsibleContent>
              <div className="pl-6 pr-2 py-2 space-y-3">
                <Volume
                  onChange={(v: number) => handleChangeVolume(v)}
                  value={properties.details.volume ?? 100}
                />
                <Speed
                  value={properties.playbackRate ?? 1}
                  onChange={handleChangeSpeed}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Waveform Section */}
          <Collapsible open={openSections.waveform} onOpenChange={() => toggleSection("waveform")}>
            <SectionHeader title="Waveform" icon={Waves} section="waveform" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <WaveformEditor
                  trackItemId={trackItem.id}
                  audioUrl={(trackItem.details as any).src || ""}
                  duration={trackItem.duration ?? 0}
                  trimStart={trackItem.trim?.from ?? 0}
                  trimEnd={trackItem.trim?.to ?? trackItem.duration ?? 0}
                  onTrimChange={(start, end) => {
                    dispatch(EDIT_OBJECT, {
                      payload: {
                        [trackItem.id]: {
                          trim: {
                            from: start,
                            to: end
                          }
                        }
                      }
                    });
                  }}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Audio Mixer Section */}
          <Collapsible open={openSections.mixer} onOpenChange={() => toggleSection("mixer")}>
            <SectionHeader title="Audio Mixer" icon={Sliders} section="mixer" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <AudioMixerPanel trackItemId={trackItem.id} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* J/L Cut Section */}
          <Collapsible open={openSections.splitEdit} onOpenChange={() => toggleSection("splitEdit")}>
            <SectionHeader title="J/L Cuts" icon={Scissors} section="splitEdit" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <SplitEditPanel trackItemId={trackItem.id} clipDuration={trackItem.duration ?? 0} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Audio Ducking Section */}
          <Collapsible open={openSections.ducking} onOpenChange={() => toggleSection("ducking")}>
            <SectionHeader title="Audio Ducking" icon={Volume2} section="ducking" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <AudioDuckingPanel trackItemId={trackItem.id} />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </ScrollArea>
    </div>
  );
};

export default BasicAudio;
