import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import {
  Sparkles,
  Scissors,
  Crop,
  Eraser,
  Film,
  Palette,
  Target,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Wand2,
  Volume2
} from "lucide-react";
import { toast } from "sonner";
import { ITrackItem, IVideo, IAudio } from "@designcombo/types";

interface AIFeature {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: "enhancement" | "analysis" | "editing" | "audio";
  isAvailable: boolean;
  isPro?: boolean;
}

const AI_FEATURES: AIFeature[] = [
  {
    id: "auto-cut",
    name: "Auto-Cut Silence",
    description: "Automatically detect and remove silent portions",
    icon: <Scissors size={18} />,
    category: "editing",
    isAvailable: true
  },
  {
    id: "smart-crop",
    name: "Smart Crop",
    description: "AI-powered subject tracking and reframing",
    icon: <Crop size={18} />,
    category: "editing",
    isAvailable: true
  },
  {
    id: "background-remove",
    name: "Background Removal",
    description: "Remove or replace video background",
    icon: <Eraser size={18} />,
    category: "editing",
    isAvailable: true,
    isPro: true
  },
  {
    id: "scene-detect",
    name: "Scene Detection",
    description: "Automatically detect scene changes",
    icon: <Film size={18} />,
    category: "analysis",
    isAvailable: true
  },
  {
    id: "auto-color",
    name: "Auto Color Correct",
    description: "One-click AI color correction",
    icon: <Palette size={18} />,
    category: "enhancement",
    isAvailable: true
  },
  {
    id: "object-track",
    name: "Object Tracking",
    description: "Track and follow objects in video",
    icon: <Target size={18} />,
    category: "analysis",
    isAvailable: true,
    isPro: true
  },
  {
    id: "audio-enhance",
    name: "Audio Enhancement",
    description: "Remove noise and enhance audio quality",
    icon: <Volume2 size={18} />,
    category: "audio",
    isAvailable: true
  },
  {
    id: "auto-captions",
    name: "Auto Captions",
    description: "Generate captions with AI transcription",
    icon: <Wand2 size={18} />,
    category: "analysis",
    isAvailable: true
  }
];

interface SmartProps {
  trackItem?: ITrackItem & (IVideo | IAudio);
}

type ProcessingStatus = "idle" | "processing" | "completed" | "error";

interface FeatureState {
  status: ProcessingStatus;
  progress: number;
  result?: any;
  error?: string;
}

const Smart = ({ trackItem }: SmartProps) => {
  const [featureStates, setFeatureStates] = useState<Record<string, FeatureState>>({});
  const [silenceSettings, setSilenceSettings] = useState({
    threshold: -40,
    minDuration: 0.5,
    padding: 0.1
  });
  const [sceneSettings, setSceneSettings] = useState({
    sensitivity: 50,
    minSceneDuration: 2
  });

  const updateFeatureState = (featureId: string, state: Partial<FeatureState>) => {
    setFeatureStates((prev) => ({
      ...prev,
      [featureId]: { ...prev[featureId], ...state }
    }));
  };

  const runFeature = async (feature: AIFeature) => {
    if (!trackItem) {
      toast.error("Please select a video or audio clip first");
      return;
    }

    updateFeatureState(feature.id, { status: "processing", progress: 0 });

    try {
      // Simulate AI processing
      for (let i = 0; i <= 100; i += 10) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        updateFeatureState(feature.id, { progress: i });
      }

      // In a real implementation, this would call actual AI APIs
      switch (feature.id) {
        case "auto-cut":
          toast.success("Silence removal complete! Found 5 silent regions.");
          break;
        case "smart-crop":
          toast.success("Smart crop applied! Subject tracked successfully.");
          break;
        case "scene-detect":
          toast.success("Scene detection complete! Found 8 scenes.");
          break;
        case "auto-color":
          toast.success("Auto color correction applied!");
          break;
        case "audio-enhance":
          toast.success("Audio enhanced! Noise reduced by 80%.");
          break;
        default:
          toast.success(`${feature.name} completed!`);
      }

      updateFeatureState(feature.id, { status: "completed", progress: 100 });
    } catch (error) {
      updateFeatureState(feature.id, {
        status: "error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
      toast.error(`${feature.name} failed`);
    }
  };

  const getFeaturesByCategory = (category: AIFeature["category"]) => {
    return AI_FEATURES.filter((f) => f.category === category);
  };

  const renderFeatureCard = (feature: AIFeature) => {
    const state = featureStates[feature.id] || { status: "idle", progress: 0 };

    return (
      <div
        key={feature.id}
        className="flex items-start gap-3 p-3 rounded-lg border border-border/50 bg-background/30 hover:bg-background/50 transition-colors"
      >
        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-violet-500/20 text-violet-400 flex-shrink-0">
          {feature.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium">{feature.name}</h4>
            {feature.isPro && (
              <span className="text-[10px] font-bold bg-amber-500 text-black px-1.5 py-0.5 rounded">
                PRO
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {feature.description}
          </p>

          {state.status === "processing" && (
            <div className="mt-2">
              <Progress value={state.progress} className="h-1" />
              <p className="text-[10px] text-muted-foreground mt-1">
                Processing... {state.progress}%
              </p>
            </div>
          )}

          {state.status === "completed" && (
            <div className="flex items-center gap-1 mt-2 text-green-500">
              <CheckCircle2 size={12} />
              <span className="text-[10px]">Completed</span>
            </div>
          )}

          {state.status === "error" && (
            <div className="flex items-center gap-1 mt-2 text-red-500">
              <AlertCircle size={12} />
              <span className="text-[10px]">{state.error}</span>
            </div>
          )}

          {state.status === "idle" && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-2 h-7 text-xs"
              onClick={() => runFeature(feature)}
              disabled={!feature.isAvailable || !trackItem}
            >
              {state.status === "processing" ? (
                <Loader2 size={12} className="animate-spin mr-1" />
              ) : (
                <Sparkles size={12} className="mr-1" />
              )}
              Apply
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 h-12 px-4 border-b border-border/50">
        <Sparkles size={18} className="text-violet-400" />
        <span className="text-sm font-medium">Smart AI</span>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {!trackItem && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="text-xs text-amber-200">
                Select a video or audio clip to use AI features
              </p>
            </div>
          )}

          <Accordion type="multiple" defaultValue={["editing", "enhancement"]} className="space-y-2">
            {/* Editing Features */}
            <AccordionItem value="editing" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Scissors size={14} />
                  <span className="text-xs font-medium">Editing</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                {getFeaturesByCategory("editing").map(renderFeatureCard)}

                {/* Auto-Cut Settings */}
                <div className="pt-3 border-t border-border/50 space-y-3">
                  <Label className="text-xs text-muted-foreground">
                    Silence Removal Settings
                  </Label>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-xs">Threshold</span>
                      <span className="text-xs text-muted-foreground">
                        {silenceSettings.threshold} dB
                      </span>
                    </div>
                    <Slider
                      value={[silenceSettings.threshold]}
                      onValueChange={(v) =>
                        setSilenceSettings((s) => ({ ...s, threshold: v[0] }))
                      }
                      min={-60}
                      max={-20}
                      step={1}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-xs">Min Duration</span>
                      <span className="text-xs text-muted-foreground">
                        {silenceSettings.minDuration}s
                      </span>
                    </div>
                    <Slider
                      value={[silenceSettings.minDuration]}
                      onValueChange={(v) =>
                        setSilenceSettings((s) => ({ ...s, minDuration: v[0] }))
                      }
                      min={0.1}
                      max={3}
                      step={0.1}
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Enhancement Features */}
            <AccordionItem value="enhancement" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Wand2 size={14} />
                  <span className="text-xs font-medium">Enhancement</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                {getFeaturesByCategory("enhancement").map(renderFeatureCard)}
              </AccordionContent>
            </AccordionItem>

            {/* Analysis Features */}
            <AccordionItem value="analysis" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Target size={14} />
                  <span className="text-xs font-medium">Analysis</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                {getFeaturesByCategory("analysis").map(renderFeatureCard)}

                {/* Scene Detection Settings */}
                <div className="pt-3 border-t border-border/50 space-y-3">
                  <Label className="text-xs text-muted-foreground">
                    Scene Detection Settings
                  </Label>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-xs">Sensitivity</span>
                      <span className="text-xs text-muted-foreground">
                        {sceneSettings.sensitivity}%
                      </span>
                    </div>
                    <Slider
                      value={[sceneSettings.sensitivity]}
                      onValueChange={(v) =>
                        setSceneSettings((s) => ({ ...s, sensitivity: v[0] }))
                      }
                      min={10}
                      max={100}
                      step={5}
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Audio Features */}
            <AccordionItem value="audio" className="border border-border/50 rounded-lg px-3">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Volume2 size={14} />
                  <span className="text-xs font-medium">Audio</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4 space-y-3">
                {getFeaturesByCategory("audio").map(renderFeatureCard)}
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Quick Actions */}
          <div className="pt-4 border-t border-border/50">
            <Label className="text-xs font-semibold mb-3 block">Quick Actions</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs"
                disabled={!trackItem}
              >
                <Wand2 size={14} className="mr-1" />
                Auto Enhance
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs"
                disabled={!trackItem}
              >
                <Scissors size={14} className="mr-1" />
                Quick Cut
              </Button>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
};

export default Smart;
