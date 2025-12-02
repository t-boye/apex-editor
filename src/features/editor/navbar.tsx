import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { dispatch } from "@designcombo/events";
import { HISTORY_UNDO, HISTORY_REDO, DESIGN_RESIZE } from "@designcombo/state";
import { Icons } from "@/components/shared/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover";
import {
  ChevronDown,
  Download,
  ProportionsIcon,
  ShareIcon,
  Copy,
  Check,
  Link2,
  Mail,
  Twitter,
  Minus,
  Square,
  X
} from "lucide-react";
import { Label } from "@/components/ui/label";

import type StateManager from "@designcombo/state";
import { generateId } from "@designcombo/timeline";
import type { IDesign } from "@designcombo/types";
import {
  useDownloadState,
  RESOLUTION_MAP,
  QUALITY_MAP,
  FPS_OPTIONS,
  type ExportFormat,
  type ExportResolution,
  type ExportQuality,
  type ExportFps
} from "./store/use-download-state";
import DownloadProgressModal from "./download-progress-modal";
import AutosizeInput from "@/components/ui/autosize-input";
import { debounce } from "lodash";
import {
  useIsLargeScreen,
  useIsMediumScreen,
  useIsSmallScreen
} from "@/hooks/use-media-query";

import { LogoIcons } from "@/components/shared/logos";
import { PanelToolbar } from "./components/panel-toolbar";
import { SilenceRemover } from "./components/silence-remover";
import { ProjectManager } from "./components/project-manager";
import { KeyboardShortcutsHelp } from "./components/keyboard-shortcuts-help";

export default function Navbar({
  user,
  stateManager,
  setProjectName,
  projectName
}: {
  user: any | null;
  stateManager: StateManager;
  setProjectName: (name: string) => void;
  projectName: string;
}) {
  const [title, setTitle] = useState(projectName);
  const isLargeScreen = useIsLargeScreen();
  const isMediumScreen = useIsMediumScreen();
  const isSmallScreen = useIsSmallScreen();

  const handleUndo = () => {
    dispatch(HISTORY_UNDO);
  };

  const handleRedo = () => {
    dispatch(HISTORY_REDO);
  };

  const debouncedSetProjectName = useCallback(
    debounce((name: string) => {
      console.log("Debounced setProjectName:", name);
      setProjectName(name);
    }, 2000),
    []
  );

  useEffect(() => {
    debouncedSetProjectName(title);
  }, [title, debouncedSetProjectName]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
  };

  // Check if running in Electron
  const isElectron = typeof window !== "undefined" && (window as any).electronAPI?.isElectron;

  const handleMinimize = () => {
    if (isElectron) (window as any).electronAPI.minimizeWindow();
  };

  const handleMaximize = () => {
    if (isElectron) (window as any).electronAPI.maximizeWindow();
  };

  const handleClose = () => {
    if (isElectron) (window as any).electronAPI.closeWindow();
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: isLargeScreen ? "320px 1fr 320px" : "1fr 1fr 1fr",
        WebkitAppRegion: isElectron ? "drag" : undefined
      } as React.CSSProperties}
      className="bg-background flex h-12 items-center border-b border-border/50 px-3"
    >
      <DownloadProgressModal />

      <div className="flex items-center gap-2" style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
        <div className="flex h-11 items-center justify-center gap-2 rounded-lg px-2 text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer">
          <img src="/logo/logo.png" alt="Logo" className="h-7 w-7 object-contain" />
          <span className="hidden md:block text-sm font-bold text-violet-400 tracking-wide">
            Apex Editor
          </span>
        </div>

        {/* Project Manager */}
        <div>
          <ProjectManager
            onSave={() => stateManager.toJSON()}
            onLoad={(data) => {
              // Would need to dispatch DESIGN_LOAD with the data
              console.log("Loading project:", data);
            }}
            projectName={title}
            setProjectName={(name) => {
              setTitle(name);
              setProjectName(name);
            }}
          />
        </div>

        <div className="flex h-9 items-center gap-0.5 rounded-lg bg-white/5 px-1">
          <Button
            onClick={handleUndo}
            className="text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all"
            variant="ghost"
            size="icon"
          >
            <Icons.undo width={18} />
          </Button>
          <Button
            onClick={handleRedo}
            className="text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all"
            variant="ghost"
            size="icon"
          >
            <Icons.redo width={18} />
          </Button>
        </div>

        {/* Auto-Cut / Silence Remover */}
        <div className="pointer-events-auto hidden lg:flex">
          <SilenceRemover />
        </div>
      </div>

      <div className="flex h-11 items-center justify-center gap-2">
        {!isSmallScreen && (
          <div className=" pointer-events-auto flex h-10 items-center gap-2 rounded-md px-2.5 text-muted-foreground">
            <AutosizeInput
              name="title"
              value={title}
              onChange={handleTitleChange}
              width={200}
              inputClassName="border-none outline-none px-1 bg-background text-sm font-medium text-zinc-200"
            />
          </div>
        )}
      </div>

      <div className="flex h-11 items-center justify-end gap-2" style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
        <div className="flex h-10 items-center gap-1 rounded-lg px-2">
          {/* Panel Toggle */}
          <PanelToolbar />

          {/* Keyboard Shortcuts Help */}
          <KeyboardShortcutsHelp />

          <div className="w-px h-6 bg-border/50 mx-1" />

          <SharePopover projectName={title} />
          <DownloadPopover stateManager={stateManager} />
        </div>

        {/* Window Controls - Only show in Electron */}
        {isElectron && (
          <div className="flex items-center ml-2">
            <button
              onClick={handleMinimize}
              className="w-10 h-8 flex items-center justify-center hover:bg-white/10 transition-colors"
              title="Minimize"
            >
              <Minus className="w-4 h-4 text-zinc-400" />
            </button>
            <button
              onClick={handleMaximize}
              className="w-10 h-8 flex items-center justify-center hover:bg-white/10 transition-colors"
              title="Maximize"
            >
              <Square className="w-3.5 h-3.5 text-zinc-400" />
            </button>
            <button
              onClick={handleClose}
              className="w-10 h-8 flex items-center justify-center hover:bg-red-500 transition-colors"
              title="Close"
            >
              <X className="w-4 h-4 text-zinc-400" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const SharePopover = ({ projectName }: { projectName: string }) => {
  const isMediumScreen = useIsMediumScreen();
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    setShareUrl(window.location.href);
  }, []);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent(`Check out my project: ${projectName}`);
    const body = encodeURIComponent(`I created this video project using Apex Editor:\n\n${shareUrl}`);
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  const shareViaTwitter = () => {
    const text = encodeURIComponent(`Check out my video project "${projectName}" created with Apex Editor!`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(shareUrl)}`);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          className="flex h-8 gap-1.5 border border-border/50 hover:border-border hover:bg-white/5 transition-all"
          variant="outline"
          size={isMediumScreen ? "sm" : "icon"}
        >
          <ShareIcon width={16} />
          <span className="hidden md:block text-sm">Share</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="bg-sidebar z-[250] flex w-72 flex-col gap-4 p-4"
      >
        <div className="space-y-2">
          <Label className="text-sm font-medium">Share Project</Label>
          <p className="text-xs text-muted-foreground">
            Share your project with others
          </p>
        </div>

        <div className="flex items-center gap-2 bg-background/50 rounded-lg p-2">
          <Link2 className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <input
            type="text"
            value={shareUrl}
            readOnly
            className="flex-1 bg-transparent text-xs text-muted-foreground truncate outline-none"
          />
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 hover:bg-white/10"
            onClick={copyToClipboard}
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Share via</Label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2"
              onClick={shareViaEmail}
            >
              <Mail className="w-4 h-4" />
              Email
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2"
              onClick={shareViaTwitter}
            >
              <Twitter className="w-4 h-4" />
              Twitter
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

const DownloadPopover = ({ stateManager }: { stateManager: StateManager }) => {
  const isMediumScreen = useIsMediumScreen();
  const {
    actions,
    exportType,
    exportResolution,
    exportQuality,
    exportFps
  } = useDownloadState();
  const [open, setOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const handleExport = () => {
    const data: IDesign = {
      id: generateId(),
      ...stateManager.toJSON()
    };

    actions.setState({ payload: data });
    actions.startExport();
    setOpen(false);
  };

  const formatOptions: { value: ExportFormat; label: string }[] = [
    { value: "mp4", label: "MP4 (H.264)" },
    { value: "webm", label: "WebM (VP9)" },
    { value: "gif", label: "GIF (Animated)" },
    { value: "json", label: "JSON (Project)" }
  ];

  const resolutionOptions = Object.entries(RESOLUTION_MAP).map(([key, val]) => ({
    value: key as ExportResolution,
    label: val.label
  }));

  const qualityOptions = Object.entries(QUALITY_MAP).map(([key, val]) => ({
    value: key as ExportQuality,
    label: val.label
  }));

  const fpsOptions = FPS_OPTIONS.map((fps) => ({
    value: fps,
    label: `${fps} FPS`
  }));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          className="flex h-8 gap-1.5 bg-violet-600 hover:bg-violet-500 text-white border-0 transition-all"
          size={isMediumScreen ? "sm" : "icon"}
        >
          <Download width={16} />
          <span className="hidden md:block text-sm font-medium">Export</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="bg-sidebar z-[250] flex w-72 flex-col gap-3 p-4"
      >
        <div className="space-y-1">
          <Label className="text-sm font-medium">Export Settings</Label>
          <p className="text-xs text-muted-foreground">
            Configure your video export options
          </p>
        </div>

        {/* Format */}
        <SettingDropdown
          label="Format"
          value={exportType}
          options={formatOptions}
          onChange={(val) => actions.setExportType(val as ExportFormat)}
          isOpen={activeDropdown === "format"}
          onOpenChange={(open) => setActiveDropdown(open ? "format" : null)}
        />

        {/* Resolution - only show for video formats */}
        {exportType !== "json" && (
          <SettingDropdown
            label="Resolution"
            value={exportResolution}
            options={resolutionOptions}
            onChange={(val) => actions.setExportResolution(val as ExportResolution)}
            isOpen={activeDropdown === "resolution"}
            onOpenChange={(open) => setActiveDropdown(open ? "resolution" : null)}
          />
        )}

        {/* Quality - only show for video formats */}
        {exportType !== "json" && exportType !== "gif" && (
          <SettingDropdown
            label="Quality"
            value={exportQuality}
            options={qualityOptions}
            onChange={(val) => actions.setExportQuality(val as ExportQuality)}
            isOpen={activeDropdown === "quality"}
            onOpenChange={(open) => setActiveDropdown(open ? "quality" : null)}
          />
        )}

        {/* FPS - only show for video formats */}
        {exportType !== "json" && (
          <SettingDropdown
            label="Frame Rate"
            value={exportFps}
            options={fpsOptions}
            onChange={(val) => actions.setExportFps(val as ExportFps)}
            isOpen={activeDropdown === "fps"}
            onOpenChange={(open) => setActiveDropdown(open ? "fps" : null)}
          />
        )}

        <Button
          onClick={handleExport}
          className="w-full bg-violet-600 hover:bg-violet-500 text-white border-0 transition-all mt-2"
        >
          Export {exportType.toUpperCase()}
        </Button>
      </PopoverContent>
    </Popover>
  );
};

interface SettingDropdownProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

function SettingDropdown<T extends string | number>({
  label,
  value,
  options,
  onChange,
  isOpen,
  onOpenChange
}: SettingDropdownProps<T>) {
  const currentLabel = options.find((opt) => opt.value === value)?.label || value;

  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Popover open={isOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button className="w-full justify-between h-9" variant="outline" size="sm">
            <span className="text-sm truncate">{currentLabel}</span>
            <ChevronDown width={14} className="flex-shrink-0 ml-2" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="bg-background z-[251] w-[--radix-popover-trigger-width] px-1 py-1">
          {options.map((option) => (
            <div
              key={String(option.value)}
              className={`flex h-8 items-center rounded-sm px-3 text-sm hover:cursor-pointer hover:bg-zinc-800 transition-colors ${
                option.value === value ? "bg-violet-500/20 text-violet-300" : ""
              }`}
              onClick={() => {
                onChange(option.value);
                onOpenChange(false);
              }}
            >
              {option.label}
            </div>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

interface ResizeOptionProps {
  label: string;
  icon: string;
  value: ResizeValue;
  description: string;
}

interface ResizeValue {
  width: number;
  height: number;
  name: string;
}

const RESIZE_OPTIONS: ResizeOptionProps[] = [
  {
    label: "16:9",
    icon: "landscape",
    description: "YouTube ads",
    value: {
      width: 1920,
      height: 1080,
      name: "16:9"
    }
  },
  {
    label: "9:16",
    icon: "portrait",
    description: "TikTok, YouTube Shorts",
    value: {
      width: 1080,
      height: 1920,
      name: "9:16"
    }
  },
  {
    label: "1:1",
    icon: "square",
    description: "Instagram, Facebook posts",
    value: {
      width: 1080,
      height: 1080,
      name: "1:1"
    }
  }
];

const ResizeVideo = () => {
  const handleResize = (options: ResizeValue) => {
    dispatch(DESIGN_RESIZE, {
      payload: {
        ...options
      }
    });
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button className="z-10 h-7 gap-2" variant="outline" size={"sm"}>
          <ProportionsIcon className="h-4 w-4" />
          <div>Resize</div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="z-[250] w-60 px-2.5 py-3">
        <div className="text-sm">
          {RESIZE_OPTIONS.map((option, index) => (
            <ResizeOption
              key={index}
              label={option.label}
              icon={option.icon}
              value={option.value}
              handleResize={handleResize}
              description={option.description}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};

const ResizeOption = ({
  label,
  icon,
  value,
  description,
  handleResize
}: ResizeOptionProps & { handleResize: (payload: ResizeValue) => void }) => {
  const Icon = Icons[icon as "text"];
  return (
    <div
      onClick={() => handleResize(value)}
      className="flex cursor-pointer items-center rounded-md p-2 hover:bg-zinc-50/10"
    >
      <div className="w-8 text-muted-foreground">
        <Icon size={20} />
      </div>
      <div>
        <div>{label}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
    </div>
  );
};
