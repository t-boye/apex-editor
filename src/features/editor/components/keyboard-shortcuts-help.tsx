"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Keyboard } from "lucide-react";

interface ShortcutItem {
  keys: string[];
  description: string;
  category: string;
}

const shortcuts: ShortcutItem[] = [
  // Tools
  { keys: ["V"], description: "Selection tool", category: "Tools" },
  { keys: ["C"], description: "Razor / Cut tool", category: "Tools" },
  { keys: ["H"], description: "Hand / Pan tool", category: "Tools" },
  { keys: ["Z"], description: "Zoom tool", category: "Tools" },
  { keys: ["B"], description: "Ripple edit tool", category: "Tools" },
  { keys: ["Y"], description: "Slip tool", category: "Tools" },
  { keys: ["U"], description: "Slide tool", category: "Tools" },
  { keys: ["S"], description: "Toggle snap", category: "Tools" },

  // Playback
  { keys: ["Space"], description: "Play / Pause", category: "Playback" },
  { keys: ["J"], description: "Shuttle reverse / slower", category: "Playback" },
  { keys: ["K"], description: "Stop / Pause", category: "Playback" },
  { keys: ["L"], description: "Shuttle forward / faster", category: "Playback" },
  { keys: ["\u2190"], description: "Step back 1 frame", category: "Playback" },
  { keys: ["\u2192"], description: "Step forward 1 frame", category: "Playback" },
  { keys: ["Shift", "\u2190"], description: "Step back 10 frames", category: "Playback" },
  { keys: ["Shift", "\u2192"], description: "Step forward 10 frames", category: "Playback" },

  // Editing
  { keys: ["Delete"], description: "Delete selected items", category: "Editing" },
  { keys: ["Shift", "Delete"], description: "Ripple delete", category: "Editing" },
  { keys: ["Ctrl", "D"], description: "Duplicate selected", category: "Editing" },
  { keys: ["Ctrl", "S"], description: "Split at playhead", category: "Editing" },
  { keys: ["Ctrl", "A"], description: "Select all", category: "Editing" },
  { keys: [","], description: "Nudge left 1 frame", category: "Editing" },
  { keys: ["."], description: "Nudge right 1 frame", category: "Editing" },
  { keys: ["Shift", ","], description: "Nudge left 10 frames", category: "Editing" },
  { keys: ["Shift", "."], description: "Nudge right 10 frames", category: "Editing" },

  // Timeline
  { keys: ["+"], description: "Zoom in timeline", category: "Timeline" },
  { keys: ["-"], description: "Zoom out timeline", category: "Timeline" },
  { keys: ["0"], description: "Fit timeline to view", category: "Timeline" },
  { keys: ["Shift"], description: "Multi-select (hold)", category: "Timeline" },

  // History
  { keys: ["Ctrl", "Z"], description: "Undo", category: "History" },
  { keys: ["Ctrl", "Shift", "Z"], description: "Redo", category: "History" },
  { keys: ["Ctrl", "Y"], description: "Redo", category: "History" },

  // Markers
  { keys: ["M"], description: "Add marker at playhead", category: "Markers" },
  { keys: ["Shift", "M"], description: "Go to next marker", category: "Markers" },
  { keys: ["Alt", "M"], description: "Go to previous marker", category: "Markers" },

  // Multi-Cam
  { keys: ["1-9"], description: "Switch camera angle", category: "Multi-Cam" }
];

const categoryOrder = ["Tools", "Playback", "Editing", "Timeline", "History", "Markers", "Multi-Cam"];

const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
  if (!acc[shortcut.category]) {
    acc[shortcut.category] = [];
  }
  acc[shortcut.category].push(shortcut);
  return acc;
}, {} as Record<string, ShortcutItem[]>);

const sortedCategories = categoryOrder.filter(cat => groupedShortcuts[cat]);

const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-flex items-center justify-center px-2 py-1 text-xs font-medium bg-background/80 border border-border rounded-md min-w-[24px]">
    {children}
  </kbd>
);

export const KeyboardShortcutsHelp = () => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-foreground"
          title="Keyboard Shortcuts"
        >
          <Keyboard className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] bg-sidebar max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-violet-400" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Quick reference for all available keyboard shortcuts
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 pr-2 space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            {sortedCategories.map((category) => (
              <div key={category} className="space-y-2">
                <h3 className="text-sm font-semibold text-violet-400 mb-2 sticky top-0 bg-sidebar py-1">
                  {category}
                </h3>
                <div className="space-y-1.5">
                  {groupedShortcuts[category].map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-background/30 hover:bg-background/50 transition-colors"
                    >
                      <span className="text-xs text-foreground/80">
                        {item.description}
                      </span>
                      <div className="flex items-center gap-0.5 flex-shrink-0 ml-2">
                        {item.keys.map((key, keyIndex) => (
                          <span key={keyIndex} className="flex items-center gap-0.5">
                            <Kbd>{key}</Kbd>
                            {keyIndex < item.keys.length - 1 && (
                              <span className="text-muted-foreground text-xs">+</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-border/50 text-xs text-muted-foreground text-center">
          Press <Kbd>?</Kbd> anytime to show this help
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default KeyboardShortcutsHelp;
