import { useEffect, useCallback } from "react";
import { dispatch } from "@designcombo/events";
import {
  LAYER_DELETE,
  LAYER_CLONE,
  HISTORY_UNDO,
  HISTORY_REDO,
  ACTIVE_SPLIT
} from "@designcombo/state";
import {
  PLAYER_TOGGLE_PLAY,
  PLAYER_PAUSE,
  PLAYER_FRAME_STEP,
  TOOL_CHANGE,
  TOOL_SNAP_TOGGLE,
  TIMELINE_RIPPLE_DELETE,
  TIMELINE_NUDGE,
  TIMELINE_ZOOM_IN,
  TIMELINE_ZOOM_OUT,
  TIMELINE_FIT_VIEW,
  MARKER_ADD,
  MARKER_GOTO_NEXT,
  MARKER_GOTO_PREV
} from "../constants/events";
import useStore from "../store/use-store";
import useToolStore, { ToolType } from "../store/use-tool-store";
import { useMulticamStore } from "../store/use-multicam-store";
import { getCurrentTime } from "../utils/time";

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  description: string;
  category: "tools" | "playback" | "editing" | "timeline" | "history" | "markers";
}

export const useKeyboardShortcuts = () => {
  const { activeIds, playerRef } = useStore();
  const {
    setActiveTool,
    toggleSnap,
    incrementShuttle,
    decrementShuttle,
    stopShuttle,
    shuttleSpeed,
    addMarker,
    getNextMarker,
    getPrevMarker
  } = useToolStore();
  const { session, getActiveClip, switchAngle } = useMulticamStore();

  const generateMarkerId = () => `marker_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const shortcuts: KeyboardShortcut[] = [
    // ============ TOOLS ============
    {
      key: "v",
      action: () => {
        setActiveTool("selection");
        dispatch(TOOL_CHANGE, { payload: { tool: "selection" } });
      },
      description: "Selection tool",
      category: "tools"
    },
    {
      key: "c",
      action: () => {
        setActiveTool("razor");
        dispatch(TOOL_CHANGE, { payload: { tool: "razor" } });
      },
      description: "Razor/Cut tool",
      category: "tools"
    },
    {
      key: "h",
      action: () => {
        setActiveTool("hand");
        dispatch(TOOL_CHANGE, { payload: { tool: "hand" } });
      },
      description: "Hand/Pan tool",
      category: "tools"
    },
    {
      key: "z",
      action: () => {
        setActiveTool("zoom");
        dispatch(TOOL_CHANGE, { payload: { tool: "zoom" } });
      },
      description: "Zoom tool",
      category: "tools"
    },
    {
      key: "b",
      action: () => {
        setActiveTool("ripple");
        dispatch(TOOL_CHANGE, { payload: { tool: "ripple" } });
      },
      description: "Ripple edit tool",
      category: "tools"
    },
    {
      key: "y",
      action: () => {
        setActiveTool("slip");
        dispatch(TOOL_CHANGE, { payload: { tool: "slip" } });
      },
      description: "Slip tool",
      category: "tools"
    },
    {
      key: "u",
      action: () => {
        setActiveTool("slide");
        dispatch(TOOL_CHANGE, { payload: { tool: "slide" } });
      },
      description: "Slide tool",
      category: "tools"
    },
    {
      key: "s",
      action: () => {
        toggleSnap();
        dispatch(TOOL_SNAP_TOGGLE);
      },
      description: "Toggle snap",
      category: "tools"
    },

    // ============ PLAYBACK ============
    {
      key: " ",
      action: () => {
        dispatch(PLAYER_TOGGLE_PLAY);
      },
      description: "Play/Pause",
      category: "playback"
    },
    {
      key: "j",
      action: () => {
        decrementShuttle();
      },
      description: "Shuttle reverse / slower",
      category: "playback"
    },
    {
      key: "k",
      action: () => {
        stopShuttle();
        dispatch(PLAYER_PAUSE);
      },
      description: "Stop / Pause",
      category: "playback"
    },
    {
      key: "l",
      action: () => {
        incrementShuttle();
      },
      description: "Shuttle forward / faster",
      category: "playback"
    },
    {
      key: "ArrowLeft",
      action: () => {
        dispatch(PLAYER_FRAME_STEP, { payload: { frames: -1 } });
      },
      description: "Step back 1 frame",
      category: "playback"
    },
    {
      key: "ArrowRight",
      action: () => {
        dispatch(PLAYER_FRAME_STEP, { payload: { frames: 1 } });
      },
      description: "Step forward 1 frame",
      category: "playback"
    },
    {
      key: "ArrowLeft",
      shift: true,
      action: () => {
        dispatch(PLAYER_FRAME_STEP, { payload: { frames: -10 } });
      },
      description: "Step back 10 frames",
      category: "playback"
    },
    {
      key: "ArrowRight",
      shift: true,
      action: () => {
        dispatch(PLAYER_FRAME_STEP, { payload: { frames: 10 } });
      },
      description: "Step forward 10 frames",
      category: "playback"
    },

    // ============ EDITING ============
    {
      key: "Delete",
      action: () => {
        if (activeIds.length > 0) {
          dispatch(LAYER_DELETE);
        }
      },
      description: "Delete selected items",
      category: "editing"
    },
    {
      key: "Backspace",
      action: () => {
        if (activeIds.length > 0) {
          dispatch(LAYER_DELETE);
        }
      },
      description: "Delete selected items",
      category: "editing"
    },
    {
      key: "Delete",
      shift: true,
      action: () => {
        if (activeIds.length > 0) {
          dispatch(TIMELINE_RIPPLE_DELETE, { payload: { ids: activeIds } });
        }
      },
      description: "Ripple delete",
      category: "editing"
    },
    {
      key: "d",
      ctrl: true,
      action: () => {
        if (activeIds.length > 0) {
          dispatch(LAYER_CLONE);
        }
      },
      description: "Duplicate selected items",
      category: "editing"
    },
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
      description: "Split at playhead",
      category: "editing"
    },
    {
      key: "a",
      ctrl: true,
      action: () => {
        // TODO: Implement select all in state manager
        console.log("Select all - to be implemented");
      },
      description: "Select all",
      category: "editing"
    },
    {
      key: ",",
      action: () => {
        if (activeIds.length > 0) {
          dispatch(TIMELINE_NUDGE, { payload: { frames: -1, ids: activeIds } });
        }
      },
      description: "Nudge left 1 frame",
      category: "editing"
    },
    {
      key: ".",
      action: () => {
        if (activeIds.length > 0) {
          dispatch(TIMELINE_NUDGE, { payload: { frames: 1, ids: activeIds } });
        }
      },
      description: "Nudge right 1 frame",
      category: "editing"
    },
    {
      key: ",",
      shift: true,
      action: () => {
        if (activeIds.length > 0) {
          dispatch(TIMELINE_NUDGE, { payload: { frames: -10, ids: activeIds } });
        }
      },
      description: "Nudge left 10 frames",
      category: "editing"
    },
    {
      key: ".",
      shift: true,
      action: () => {
        if (activeIds.length > 0) {
          dispatch(TIMELINE_NUDGE, { payload: { frames: 10, ids: activeIds } });
        }
      },
      description: "Nudge right 10 frames",
      category: "editing"
    },

    // ============ TIMELINE ============
    {
      key: "=",
      action: () => {
        dispatch(TIMELINE_ZOOM_IN);
      },
      description: "Zoom in timeline",
      category: "timeline"
    },
    {
      key: "+",
      action: () => {
        dispatch(TIMELINE_ZOOM_IN);
      },
      description: "Zoom in timeline",
      category: "timeline"
    },
    {
      key: "-",
      action: () => {
        dispatch(TIMELINE_ZOOM_OUT);
      },
      description: "Zoom out timeline",
      category: "timeline"
    },
    {
      key: "0",
      action: () => {
        dispatch(TIMELINE_FIT_VIEW);
      },
      description: "Fit timeline to view",
      category: "timeline"
    },

    // ============ HISTORY ============
    {
      key: "z",
      ctrl: true,
      action: () => {
        dispatch(HISTORY_UNDO);
      },
      description: "Undo",
      category: "history"
    },
    {
      key: "z",
      ctrl: true,
      shift: true,
      action: () => {
        dispatch(HISTORY_REDO);
      },
      description: "Redo",
      category: "history"
    },
    {
      key: "y",
      ctrl: true,
      action: () => {
        dispatch(HISTORY_REDO);
      },
      description: "Redo",
      category: "history"
    },

    // ============ MARKERS ============
    {
      key: "m",
      action: () => {
        const currentTime = getCurrentTime();
        addMarker({
          id: generateMarkerId(),
          time: currentTime,
          label: `Marker at ${Math.floor(currentTime / 1000)}s`,
          color: "#f59e0b"
        });
        dispatch(MARKER_ADD, { payload: { time: currentTime } });
      },
      description: "Add marker at playhead",
      category: "markers"
    },
    {
      key: "m",
      shift: true,
      action: () => {
        const currentTime = getCurrentTime();
        const nextMarker = getNextMarker(currentTime);
        if (nextMarker) {
          dispatch(MARKER_GOTO_NEXT, { payload: { time: nextMarker.time } });
        }
      },
      description: "Go to next marker",
      category: "markers"
    },
    {
      key: "m",
      alt: true,
      action: () => {
        const currentTime = getCurrentTime();
        const prevMarker = getPrevMarker(currentTime);
        if (prevMarker) {
          dispatch(MARKER_GOTO_PREV, { payload: { time: prevMarker.time } });
        }
      },
      description: "Go to previous marker",
      category: "markers"
    },

    // ============ MULTI-CAM (1-9 for angle switching) ============
    ...Array.from({ length: 9 }, (_, i) => ({
      key: String(i + 1),
      action: () => {
        if (session) {
          const activeClip = getActiveClip();
          if (activeClip && i < activeClip.angles.length) {
            const angle = activeClip.angles[i];
            switchAngle(angle.id);
          }
        }
      },
      description: `Switch to camera angle ${i + 1}`,
      category: "editing" as const
    }))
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
        const ctrlMatch = shortcut.ctrl
          ? event.ctrlKey || event.metaKey
          : !event.ctrlKey && !event.metaKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;
        const keyMatch =
          event.key.toLowerCase() === shortcut.key.toLowerCase() ||
          event.key === shortcut.key;

        if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
          event.preventDefault();
          shortcut.action();
          return;
        }
      }
    },
    [activeIds, shortcuts, session, getActiveClip, switchAngle]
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
