import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Diamond, ChevronDown, Trash2, RotateCcw } from "lucide-react";
import { useState, useEffect } from "react";
import { dispatch } from "@designcombo/events";
import { EDIT_OBJECT } from "@designcombo/state";
import KeyframeEditor from "./keyframe-editor";
import useKeyframeStore, { KeyframeProperty } from "../../store/use-keyframe-store";
import { cn } from "@/lib/utils";

interface KeyframePanelProps {
  trackItemId: string;
  trackItem: {
    id: string;
    details: {
      x?: number;
      y?: number;
      scaleX?: number;
      scaleY?: number;
      rotation?: number;
      opacity?: number;
      width?: number;
      height?: number;
    };
  };
}

interface PropertyConfig {
  property: KeyframeProperty;
  label: string;
  category: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
  getValue: (details: any) => number;
  setValue: (id: string, value: number) => void;
}

export default function KeyframePanel({ trackItemId, trackItem }: KeyframePanelProps) {
  const { deleteAllKeyframes, hasKeyframes } = useKeyframeStore();
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    transform: true,
    scale: false,
    appearance: false,
  });

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  // Property configurations
  const propertyConfigs: PropertyConfig[] = [
    // Transform
    {
      property: "x",
      label: "Position X",
      category: "transform",
      min: -2000,
      max: 2000,
      step: 1,
      defaultValue: 0,
      unit: "px",
      getValue: (details) => details.x ?? 0,
      setValue: (id, value) => {
        dispatch(EDIT_OBJECT, {
          payload: { [id]: { details: { x: value } } },
        });
      },
    },
    {
      property: "y",
      label: "Position Y",
      category: "transform",
      min: -2000,
      max: 2000,
      step: 1,
      defaultValue: 0,
      unit: "px",
      getValue: (details) => details.y ?? 0,
      setValue: (id, value) => {
        dispatch(EDIT_OBJECT, {
          payload: { [id]: { details: { y: value } } },
        });
      },
    },
    {
      property: "rotation",
      label: "Rotation",
      category: "transform",
      min: -360,
      max: 360,
      step: 1,
      defaultValue: 0,
      unit: "deg",
      getValue: (details) => details.rotation ?? 0,
      setValue: (id, value) => {
        dispatch(EDIT_OBJECT, {
          payload: { [id]: { details: { rotation: value } } },
        });
      },
    },
    // Scale
    {
      property: "scaleX",
      label: "Scale X",
      category: "scale",
      min: 0,
      max: 300,
      step: 1,
      defaultValue: 100,
      unit: "%",
      getValue: (details) => (details.scaleX ?? 1) * 100,
      setValue: (id, value) => {
        dispatch(EDIT_OBJECT, {
          payload: { [id]: { details: { scaleX: value / 100 } } },
        });
      },
    },
    {
      property: "scaleY",
      label: "Scale Y",
      category: "scale",
      min: 0,
      max: 300,
      step: 1,
      defaultValue: 100,
      unit: "%",
      getValue: (details) => (details.scaleY ?? 1) * 100,
      setValue: (id, value) => {
        dispatch(EDIT_OBJECT, {
          payload: { [id]: { details: { scaleY: value / 100 } } },
        });
      },
    },
    // Appearance
    {
      property: "opacity",
      label: "Opacity",
      category: "appearance",
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 100,
      unit: "%",
      getValue: (details) => details.opacity ?? 100,
      setValue: (id, value) => {
        dispatch(EDIT_OBJECT, {
          payload: { [id]: { details: { opacity: value } } },
        });
      },
    },
  ];

  const categories = [
    { id: "transform", label: "Transform", icon: "Move" },
    { id: "scale", label: "Scale", icon: "Maximize" },
    { id: "appearance", label: "Appearance", icon: "Eye" },
  ];

  // Count keyframed properties per category
  const getKeyframedCount = (category: string) => {
    return propertyConfigs.filter(
      (config) =>
        config.category === category && hasKeyframes(trackItemId, config.property)
    ).length;
  };

  const totalKeyframed = propertyConfigs.filter((config) =>
    hasKeyframes(trackItemId, config.property)
  ).length;

  const handleClearAllKeyframes = () => {
    propertyConfigs.forEach((config) => {
      if (hasKeyframes(trackItemId, config.property)) {
        deleteAllKeyframes(trackItemId, config.property);
      }
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <Diamond size={14} className="text-yellow-500" />
          Keyframe Animation
          {totalKeyframed > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-500">
              {totalKeyframed} animated
            </span>
          )}
        </Label>
        {totalKeyframed > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs text-destructive hover:text-destructive"
            onClick={handleClearAllKeyframes}
          >
            <Trash2 className="h-3 w-3 mr-1" />
            Clear All
          </Button>
        )}
      </div>

      <p className="text-[10px] text-muted-foreground">
        Add keyframes to animate properties over time. Click the diamond icon to add/remove keyframes at the current playback position.
      </p>

      <ScrollArea className="max-h-[400px]">
        <div className="space-y-2">
          {categories.map((category) => {
            const keyframedCount = getKeyframedCount(category.id);
            const categoryProperties = propertyConfigs.filter(
              (config) => config.category === category.id
            );

            return (
              <Collapsible
                key={category.id}
                open={expandedCategories[category.id]}
                onOpenChange={() => toggleCategory(category.id)}
              >
                <div className="bg-muted/30 rounded-lg border border-border/50 overflow-hidden">
                  <CollapsibleTrigger asChild>
                    <button className="flex items-center justify-between w-full p-2 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium">{category.label}</span>
                        {keyframedCount > 0 && (
                          <span className="flex items-center gap-1 text-[10px] text-yellow-500">
                            <Diamond className="w-2.5 h-2.5 fill-current" />
                            {keyframedCount}
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-muted-foreground transition-transform",
                          expandedCategories[category.id] && "rotate-180"
                        )}
                      />
                    </button>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="p-3 pt-0 space-y-4 border-t border-border/30">
                      {categoryProperties.map((config) => (
                        <KeyframeEditor
                          key={config.property}
                          trackItemId={trackItemId}
                          property={config.property}
                          label={config.label}
                          min={config.min}
                          max={config.max}
                          step={config.step}
                          defaultValue={config.defaultValue}
                          currentValue={config.getValue(trackItem.details)}
                          onChange={(value) => config.setValue(trackItemId, value)}
                          unit={config.unit}
                        />
                      ))}
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })}
        </div>
      </ScrollArea>

      <div className="text-[10px] text-muted-foreground text-center bg-muted/20 rounded px-2 py-1.5">
        Use the navigation arrows to jump between keyframes.
        Select easing to control animation curves.
      </div>
    </div>
  );
}
