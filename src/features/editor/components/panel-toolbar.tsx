"use client";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem
} from "@/components/ui/dropdown-menu";
import {
  LayoutPanelLeft,
  PanelLeftClose,
  PanelRightClose,
  PanelBottomClose,
  LayoutGrid,
  RotateCcw,
  Eye,
  EyeOff
} from "lucide-react";
import usePanelStore, { PanelId } from "../store/use-panel-store";

interface PanelConfig {
  id: PanelId;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const panelConfigs: PanelConfig[] = [
  {
    id: "leftSidebar",
    label: "Left Sidebar",
    icon: <PanelLeftClose className="w-4 h-4" />,
    description: "Media library and tools"
  },
  {
    id: "rightSidebar",
    label: "Right Sidebar",
    icon: <PanelRightClose className="w-4 h-4" />,
    description: "Properties panel"
  },
  {
    id: "timeline",
    label: "Timeline",
    icon: <PanelBottomClose className="w-4 h-4" />,
    description: "Video timeline"
  }
];

export const PanelToolbar = () => {
  const { panels, togglePanel, resetPanels } = usePanelStore();

  const hiddenPanelsCount = Object.values(panels).filter((p) => !p.visible).length;

  return (
    <TooltipProvider>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative text-muted-foreground hover:text-foreground"
              >
                <LayoutPanelLeft className="w-4 h-4" />
                {hiddenPanelsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 text-[10px] bg-violet-500 text-white rounded-full flex items-center justify-center">
                    {hiddenPanelsCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Toggle Panels</p>
          </TooltipContent>
        </Tooltip>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex items-center gap-2">
            <LayoutGrid className="w-4 h-4" />
            Panel Visibility
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          {panelConfigs.map((config) => (
            <DropdownMenuCheckboxItem
              key={config.id}
              checked={panels[config.id]?.visible}
              onCheckedChange={() => togglePanel(config.id)}
              className="cursor-pointer"
            >
              <div className="flex items-center gap-2">
                {config.icon}
                <div>
                  <div className="text-sm">{config.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {config.description}
                  </div>
                </div>
              </div>
            </DropdownMenuCheckboxItem>
          ))}

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={resetPanels} className="cursor-pointer">
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to Default
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </TooltipProvider>
  );
};

// Floating panel restore button when panels are hidden
export const HiddenPanelIndicator = () => {
  const { panels, showPanel } = usePanelStore();

  const hiddenPanels = panelConfigs.filter((config) => !panels[config.id]?.visible);

  if (hiddenPanels.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2">
      {hiddenPanels.map((config) => (
        <TooltipProvider key={config.id}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => showPanel(config.id)}
                className="flex items-center gap-2 bg-violet-500/20 border border-violet-500/30 hover:bg-violet-500/30"
              >
                <EyeOff className="w-3 h-3" />
                <span className="text-xs">{config.label}</span>
                <Eye className="w-3 h-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
              <p>Show {config.label}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ))}
    </div>
  );
};

export default PanelToolbar;
