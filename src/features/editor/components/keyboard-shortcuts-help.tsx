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
  // Playback
  { keys: ["Space"], description: "Play / Pause", category: "Playback" },
  { keys: ["J"], description: "Rewind", category: "Playback" },
  { keys: ["K"], description: "Pause", category: "Playback" },
  { keys: ["L"], description: "Fast Forward", category: "Playback" },

  // Editing
  { keys: ["Delete"], description: "Delete selected items", category: "Editing" },
  { keys: ["Backspace"], description: "Delete selected items", category: "Editing" },
  { keys: ["Ctrl", "D"], description: "Duplicate selected", category: "Editing" },
  { keys: ["Ctrl", "S"], description: "Split at playhead", category: "Editing" },
  { keys: ["Ctrl", "A"], description: "Select all", category: "Editing" },

  // History
  { keys: ["Ctrl", "Z"], description: "Undo", category: "History" },
  { keys: ["Ctrl", "Shift", "Z"], description: "Redo", category: "History" },
  { keys: ["Ctrl", "Y"], description: "Redo", category: "History" },

  // Timeline
  { keys: ["Shift"], description: "Multi-select (hold)", category: "Timeline" },
  { keys: ["+"], description: "Zoom in timeline", category: "Timeline" },
  { keys: ["-"], description: "Zoom out timeline", category: "Timeline" },
  { keys: ["0"], description: "Fit timeline to view", category: "Timeline" },
];

const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
  if (!acc[shortcut.category]) {
    acc[shortcut.category] = [];
  }
  acc[shortcut.category].push(shortcut);
  return acc;
}, {} as Record<string, ShortcutItem[]>);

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
      <DialogContent className="sm:max-w-[600px] bg-sidebar max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-violet-400" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Quick reference for all available keyboard shortcuts
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 pr-2 space-y-6 py-4">
          {Object.entries(groupedShortcuts).map(([category, items]) => (
            <div key={category}>
              <h3 className="text-sm font-semibold text-violet-400 mb-3">
                {category}
              </h3>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-background/30 hover:bg-background/50 transition-colors"
                  >
                    <span className="text-sm text-foreground/80">
                      {item.description}
                    </span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((key, keyIndex) => (
                        <span key={keyIndex} className="flex items-center gap-1">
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

        <div className="pt-4 border-t border-border/50 text-xs text-muted-foreground text-center">
          Press <Kbd>?</Kbd> anytime to show this help
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default KeyboardShortcutsHelp;
