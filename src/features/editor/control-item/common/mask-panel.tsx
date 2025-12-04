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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Layers,
  Plus,
  Trash2,
  Copy,
  ChevronDown,
  Eye,
  EyeOff,
  Square,
  Circle,
  Pentagon,
  Spline,
  FlipHorizontal,
  Edit,
  GripVertical,
} from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import useMaskStore, { Mask, MaskType, MaskMode, Point, BezierPoint } from "../../store/use-mask-store";
import { cn } from "@/lib/utils";

interface MaskPanelProps {
  trackItemId: string;
}

const MASK_TYPES: { type: MaskType; label: string; icon: React.ReactNode }[] = [
  { type: "rectangle", label: "Rectangle", icon: <Square className="h-4 w-4" /> },
  { type: "ellipse", label: "Ellipse", icon: <Circle className="h-4 w-4" /> },
  { type: "polygon", label: "Polygon", icon: <Pentagon className="h-4 w-4" /> },
  { type: "bezier", label: "Bezier Path", icon: <Spline className="h-4 w-4" /> },
];

const MASK_MODES: { mode: MaskMode; label: string }[] = [
  { mode: "add", label: "Add" },
  { mode: "subtract", label: "Subtract" },
  { mode: "intersect", label: "Intersect" },
];

function MaskPreview({
  mask,
  isSelected,
  onClick,
}: {
  mask: Mask;
  isSelected: boolean;
  onClick: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { generateMaskPath } = useMaskStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 50;

    // Clear
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, size, size);

    // Draw mask shape
    const path = new Path2D(generateMaskPath(mask, size, size));
    ctx.fillStyle = mask.inverted ? "rgba(255, 100, 100, 0.5)" : "rgba(100, 255, 100, 0.5)";
    ctx.fill(path);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.stroke(path);
  }, [mask, generateMaskPath]);

  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded overflow-hidden border-2 transition-all",
        isSelected
          ? "border-violet-500 ring-2 ring-violet-500/30"
          : "border-border/50 hover:border-border"
      )}
    >
      <canvas ref={canvasRef} width={50} height={50} />
    </button>
  );
}

function MaskItem({
  mask,
  trackItemId,
  isSelected,
  onSelect,
}: {
  mask: Mask;
  trackItemId: string;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { updateMask, deleteMask, duplicateMask, toggleMaskEnabled, toggleMaskInverted, startEditing } = useMaskStore();
  const [isOpen, setIsOpen] = useState(isSelected);

  const icon = MASK_TYPES.find((t) => t.type === mask.type)?.icon;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div
        className={cn(
          "bg-muted/30 rounded-lg border overflow-hidden transition-all",
          isSelected ? "border-violet-500" : "border-border/50",
          !mask.enabled && "opacity-50"
        )}
      >
        <CollapsibleTrigger asChild>
          <div
            className="flex items-center justify-between p-2 cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={(e) => {
              if (!isSelected) {
                onSelect();
              }
            }}
          >
            <div className="flex items-center gap-2">
              <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
              <div className="w-4 h-4">{icon}</div>
              <span className="text-xs font-medium truncate max-w-[80px]">
                {mask.name}
              </span>
              {mask.inverted && (
                <FlipHorizontal className="w-3 h-3 text-yellow-500" />
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMaskEnabled(trackItemId, mask.id);
                }}
              >
                {mask.enabled ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={(e) => {
                  e.stopPropagation();
                  startEditing(mask.id);
                }}
              >
                <Edit className="h-3.5 w-3.5" />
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
            {/* Name */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Name</Label>
              <Input
                value={mask.name}
                onChange={(e) => updateMask(trackItemId, mask.id, { name: e.target.value })}
                className="h-7 text-xs"
              />
            </div>

            {/* Mode */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Mode</Label>
              <Select
                value={mask.mode}
                onValueChange={(v) => updateMask(trackItemId, mask.id, { mode: v as MaskMode })}
              >
                <SelectTrigger className="h-7 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MASK_MODES.map((m) => (
                    <SelectItem key={m.mode} value={m.mode}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Feather */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-xs text-muted-foreground">Feather</Label>
                <span className="text-xs text-muted-foreground">{mask.feather}px</span>
              </div>
              <Slider
                value={[mask.feather]}
                onValueChange={(v) => updateMask(trackItemId, mask.id, { feather: v[0] })}
                min={0}
                max={100}
              />
            </div>

            {/* Opacity */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-xs text-muted-foreground">Opacity</Label>
                <span className="text-xs text-muted-foreground">{mask.opacity}%</span>
              </div>
              <Slider
                value={[mask.opacity]}
                onValueChange={(v) => updateMask(trackItemId, mask.id, { opacity: v[0] })}
                min={0}
                max={100}
              />
            </div>

            {/* Expansion */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-xs text-muted-foreground">Expansion</Label>
                <span className="text-xs text-muted-foreground">{mask.expansion}px</span>
              </div>
              <Slider
                value={[mask.expansion]}
                onValueChange={(v) => updateMask(trackItemId, mask.id, { expansion: v[0] })}
                min={-100}
                max={100}
              />
            </div>

            {/* Invert toggle */}
            <div className="flex items-center justify-between">
              <Label className="text-xs">Invert Mask</Label>
              <Switch
                checked={mask.inverted}
                onCheckedChange={() => toggleMaskInverted(trackItemId, mask.id)}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="flex-1 h-7 text-xs"
                onClick={() => duplicateMask(trackItemId, mask.id)}
              >
                <Copy className="h-3 w-3 mr-1" />
                Duplicate
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-destructive hover:text-destructive"
                onClick={() => deleteMask(trackItemId, mask.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export default function MaskPanel({ trackItemId }: MaskPanelProps) {
  const {
    addMask,
    getMasks,
    selectedMaskId,
    selectMask,
    editingMaskId,
  } = useMaskStore();

  const masks = getMasks(trackItemId);

  const handleAddMask = (type: MaskType) => {
    addMask(trackItemId, type);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label className="font-sans text-xs font-semibold text-primary flex items-center gap-2">
          <Layers size={14} />
          Masks
        </Label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm" className="h-7 text-xs gap-1">
              <Plus className="h-3 w-3" />
              Add Mask
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Mask Type</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {MASK_TYPES.map((type) => (
              <DropdownMenuItem
                key={type.type}
                onClick={() => handleAddMask(type.type)}
                className="flex items-center gap-2"
              >
                {type.icon}
                {type.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Mask previews */}
      {masks.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {masks.map((mask) => (
            <MaskPreview
              key={mask.id}
              mask={mask}
              isSelected={selectedMaskId === mask.id}
              onClick={() => selectMask(mask.id)}
            />
          ))}
        </div>
      )}

      {masks.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <Layers className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">No masks</p>
          <p className="text-xs mt-1">Add a mask to isolate effects</p>
        </div>
      ) : (
        <ScrollArea className="max-h-[300px]">
          <div className="space-y-2">
            {masks.map((mask) => (
              <MaskItem
                key={mask.id}
                mask={mask}
                trackItemId={trackItemId}
                isSelected={selectedMaskId === mask.id}
                onSelect={() => selectMask(mask.id)}
              />
            ))}
          </div>
        </ScrollArea>
      )}

      {/* Editing hint */}
      {editingMaskId && (
        <div className="text-[10px] text-yellow-500 text-center bg-yellow-500/10 rounded px-2 py-1">
          Editing mask - click and drag on the preview to adjust shape
        </div>
      )}

      <p className="text-[10px] text-muted-foreground text-center">
        Masks allow you to apply effects to specific areas of your clip.
      </p>
    </div>
  );
}
