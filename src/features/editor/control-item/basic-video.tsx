import { ScrollArea } from "@/components/ui/scroll-area";
import { IBoxShadow, ITrackItem, IVideo } from "@designcombo/types";
import Outline from "./common/outline";
import Shadow from "./common/shadow";
import Opacity from "./common/opacity";
import Rounded from "./common/radius";
import AspectRatio from "./common/aspect-ratio";
import { Button } from "@/components/ui/button";
import {
  Crop,
  Palette,
  Sparkles,
  Clock,
  Layers,
  Diamond,
  ChevronDown,
  ImageIcon
} from "lucide-react";
import Volume from "./common/volume";
import React, { useEffect, useState } from "react";
import { dispatch } from "@designcombo/events";
import { EDIT_OBJECT } from "@designcombo/state";
import Speed from "./common/speed";
import useLayoutStore from "../store/use-layout-store";
import { Label } from "@/components/ui/label";
import { Animations } from "./common/animations";
import ColorGrading from "./color-grading";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

// Import new feature panels
import KeyframePanel from "./common/keyframe-panel";
import EffectsPanel from "./common/effects-panel";
import SpeedRampEditor from "./common/speed-ramp-editor";
import LutPanel from "./common/lut-panel";
import MaskPanel from "./common/mask-panel";

const BasicVideo = ({
  trackItem,
  type
}: {
  trackItem: ITrackItem & IVideo;
  type?: string;
}) => {
  const showAll = !type;
  const [properties, setProperties] = useState(trackItem);
  const { setCropTarget } = useLayoutStore();

  // Collapsible section states
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    keyframes: false,
    effects: false,
    speedRamp: false,
    lut: false,
    masks: false,
    animations: false,
    outline: false,
    shadow: false,
    colorGrading: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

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

  const onChangeBorderWidth = (v: number) => {
    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            borderWidth: v
          }
        }
      }
    });
    setProperties((prev) => {
      return {
        ...prev,
        details: {
          ...prev.details,
          borderWidth: v
        }
      };
    });
  };

  const onChangeBorderColor = (v: string) => {
    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            borderColor: v
          }
        }
      }
    });
    setProperties((prev) => {
      return {
        ...prev,
        details: {
          ...prev.details,
          borderColor: v
        }
      };
    });
  };

  const handleChangeOpacity = (v: number) => {
    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            opacity: v
          }
        }
      }
    });
    setProperties((prev) => {
      return {
        ...prev,
        details: {
          ...prev.details,
          opacity: v
        }
      };
    });
  };

  const onChangeBorderRadius = (v: number) => {
    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            borderRadius: v
          }
        }
      }
    });
    setProperties((prev) => {
      return {
        ...prev,
        details: {
          ...prev.details,
          borderRadius: v
        }
      };
    });
  };

  const onChangeBoxShadow = (boxShadow: IBoxShadow) => {
    dispatch(EDIT_OBJECT, {
      payload: {
        [trackItem.id]: {
          details: {
            boxShadow: boxShadow
          }
        }
      }
    });

    setProperties((prev) => {
      return {
        ...prev,
        details: {
          ...prev.details,
          boxShadow
        }
      };
    });
  };

  useEffect(() => {
    setProperties(trackItem);
  }, [trackItem]);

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
          <Icon className="h-4 w-4 text-violet-400" />
          <span className="text-xs font-semibold text-primary">{title}</span>
          {badge && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-400">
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
          <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
            <ImageIcon className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <p className="font-semibold">Video</p>
            <p className="text-[10px] text-muted-foreground truncate max-w-[160px]">
              {trackItem.name || "Untitled"}
            </p>
          </div>
        </div>
      </div>
      <ScrollArea className="h-[calc(100vh-120px)]">
        <div className="flex flex-col gap-1 p-3">
          {/* Crop Button */}
          <div className="mb-2">
            <Button
              variant={"secondary"}
              size={"sm"}
              className="w-full justify-start gap-2"
              onClick={() => {
                setCropTarget(trackItem);
              }}
            >
              <Crop size={16} />
              Crop Video
            </Button>
          </div>

          {/* Basic Section */}
          <Collapsible open={openSections.basic} onOpenChange={() => toggleSection("basic")}>
            <SectionHeader title="Basic" icon={Sparkles} section="basic" />
            <CollapsibleContent>
              <div className="pl-6 pr-2 py-2 space-y-3">
                <AspectRatio />
                <Volume
                  onChange={(v: number) => handleChangeVolume(v)}
                  value={properties.details.volume ?? 100}
                />
                <Opacity
                  onChange={(v: number) => handleChangeOpacity(v)}
                  value={properties.details.opacity ?? 100}
                />
                <Speed
                  value={properties.playbackRate ?? 1}
                  onChange={handleChangeSpeed}
                />
                <Rounded
                  onChange={(v: number) => onChangeBorderRadius(v)}
                  value={properties.details.borderRadius as number}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Keyframes Section */}
          <Collapsible open={openSections.keyframes} onOpenChange={() => toggleSection("keyframes")}>
            <SectionHeader title="Keyframes" icon={Diamond} section="keyframes" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <KeyframePanel trackItemId={trackItem.id} trackItem={trackItem} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Effects Section */}
          <Collapsible open={openSections.effects} onOpenChange={() => toggleSection("effects")}>
            <SectionHeader title="Effects" icon={Sparkles} section="effects" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <EffectsPanel trackItemId={trackItem.id} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Speed Ramping Section */}
          <Collapsible open={openSections.speedRamp} onOpenChange={() => toggleSection("speedRamp")}>
            <SectionHeader title="Speed Ramping" icon={Clock} section="speedRamp" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <SpeedRampEditor trackItemId={trackItem.id} duration={trackItem.duration} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* LUT Section */}
          <Collapsible open={openSections.lut} onOpenChange={() => toggleSection("lut")}>
            <SectionHeader title="LUT Color Grading" icon={Palette} section="lut" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <LutPanel trackItemId={trackItem.id} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Masks Section */}
          <Collapsible open={openSections.masks} onOpenChange={() => toggleSection("masks")}>
            <SectionHeader title="Masks" icon={Layers} section="masks" badge="PRO" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <MaskPanel trackItemId={trackItem.id} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Animations Section */}
          <Collapsible open={openSections.animations} onOpenChange={() => toggleSection("animations")}>
            <SectionHeader title="Animations" icon={Sparkles} section="animations" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <Animations trackItem={trackItem} properties={properties} />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Outline Section */}
          <Collapsible open={openSections.outline} onOpenChange={() => toggleSection("outline")}>
            <SectionHeader title="Outline" icon={Layers} section="outline" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <Outline
                  onChageBorderWidth={(v: number) => onChangeBorderWidth(v)}
                  onChangeBorderColor={(v: string) => onChangeBorderColor(v)}
                  valueBorderWidth={properties.details.borderWidth as number}
                  valueBorderColor={properties.details.borderColor as string}
                  label=""
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Shadow Section */}
          <Collapsible open={openSections.shadow} onOpenChange={() => toggleSection("shadow")}>
            <SectionHeader title="Shadow" icon={Layers} section="shadow" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <Shadow
                  onChange={(v: IBoxShadow) => onChangeBoxShadow(v)}
                  value={
                    properties.details.boxShadow ?? {
                      color: "transparent",
                      x: 0,
                      y: 0,
                      blur: 0
                    }
                  }
                  label=""
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Color Grading Section */}
          <Collapsible open={openSections.colorGrading} onOpenChange={() => toggleSection("colorGrading")}>
            <SectionHeader title="Color Grading" icon={Palette} section="colorGrading" />
            <CollapsibleContent>
              <div className="pl-2 pr-2 py-2">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Professional color correction with wheels, curves, and HSL controls.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => {
                      useLayoutStore.getState().setFloatingControl("color-grading");
                      useLayoutStore.getState().setTrackItem(trackItem);
                    }}
                  >
                    <Palette className="h-3 w-3 mr-2" />
                    Open Color Grading Panel
                  </Button>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </ScrollArea>
    </div>
  );
};

export default BasicVideo;
