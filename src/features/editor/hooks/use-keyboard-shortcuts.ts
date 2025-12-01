import { useEffect, useCallback } from "react";
import { dispatch } from "@designcombo/events";
import {
  LAYER_DELETE,
  LAYER_CLONE,
  HISTORY_UNDO,
  HISTORY_REDO,
  ACTIVE_SPLIT
} from "@designcombo/state";
import { PLAYER_PLAY, PLAYER_PAUSE, PLAYER_TOGGLE_PLAY } from "../constants/events";
import useStore from "../store/use-store";
import { getCurrentTime } from "../utils/time";

interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  description: string;
}

export const useKeyboardShortcuts = () => {
  const { activeIds, playerRef } = useStore();

  const shortcuts: KeyboardShortcut[] = [
    // Delete selected items
    {
      key: "Delete",
      action: () => {
        if (activeIds.length > 0) {
          dispatch(LAYER_DELETE);
        }
      },
      description: "Delete selected items"
    },
    {
      key: "Backspace",
      action: () => {
        if (activeIds.length > 0) {
          dispatch(LAYER_DELETE);
        }
      },
      description: "Delete selected items"
    },
    // Duplicate/Clone
    {
      key: "d",
      ctrl: true,
      action: () => {
        if (activeIds.length > 0) {
          dispatch(LAYER_CLONE);
        }
      },
      description: "Duplicate selected items"
    },
    // Undo
    {
      key: "z",
      ctrl: true,
      action: () => {
        dispatch(HISTORY_UNDO);
      },
      description: "Undo"
    },
    // Redo
    {
      key: "z",
      ctrl: true,
      shift: true,
      action: () => {
        dispatch(HISTORY_REDO);
      },
      description: "Redo"
    },
    {
      key: "y",
      ctrl: true,
      action: () => {
        dispatch(HISTORY_REDO);
      },
      description: "Redo"
    },
    // Play/Pause
    {
      key: " ",
      action: () => {
        dispatch(PLAYER_TOGGLE_PLAY);
      },
      description: "Play/Pause"
    },
    // Split at playhead
    {
      key: "s",
      ctrl: true,
      action: () => {
        if (activeIds.length > 0) {
          dispatch(ACTIVE_SPLIT, {
            payload: {},
            options: {
              time: getCurrentTime()
            }
          });
        }
      },
      description: "Split at playhead"
    },
    // Select all (Ctrl+A)
    {
      key: "a",
      ctrl: true,
      action: () => {
        // This would need implementation in the state manager
        console.log("Select all - to be implemented");
      },
      description: "Select all"
    }
  ];

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      for (const shortcut of shortcuts) {
        const ctrlMatch = shortcut.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;
        const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase() || event.key === shortcut.key;

        if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
          event.preventDefault();
          shortcut.action();
          return;
        }
      }
    },
    [activeIds, shortcuts]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  return { shortcuts };
};

export default useKeyboardShortcuts;
