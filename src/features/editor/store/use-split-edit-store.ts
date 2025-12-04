import { create } from "zustand";

/**
 * J/L Cut System
 * - J Cut: Audio starts before video (audio from next clip starts early)
 * - L Cut: Video starts before audio (audio from current clip continues)
 *
 * This store manages split edit points where audio and video can have
 * different in/out points for the same clip.
 */

export interface SplitEditPoints {
  trackItemId: string;
  enabled: boolean;
  // Video in/out points (relative to clip start in ms)
  videoIn: number;
  videoOut: number;
  // Audio in/out points (relative to clip start in ms)
  audioIn: number;
  audioOut: number;
  // Original clip duration
  clipDuration: number;
  // Whether audio/video are linked
  linked: boolean;
}

interface ISplitEditStore {
  splitEdits: Record<string, SplitEditPoints>;

  // Actions
  initSplitEdit: (trackItemId: string, clipDuration: number) => void;
  enableSplitEdit: (trackItemId: string) => void;
  disableSplitEdit: (trackItemId: string) => void;
  toggleSplitEdit: (trackItemId: string) => void;

  // Edit points
  setVideoIn: (trackItemId: string, time: number) => void;
  setVideoOut: (trackItemId: string, time: number) => void;
  setAudioIn: (trackItemId: string, time: number) => void;
  setAudioOut: (trackItemId: string, time: number) => void;

  // Linked editing
  setLinked: (trackItemId: string, linked: boolean) => void;
  toggleLinked: (trackItemId: string) => void;

  // Presets
  applyJCut: (trackItemId: string, offset: number) => void; // Audio starts early
  applyLCut: (trackItemId: string, offset: number) => void; // Audio ends late
  resetToLinked: (trackItemId: string) => void;

  // Getters
  getSplitEdit: (trackItemId: string) => SplitEditPoints | null;
  hasSplitEdit: (trackItemId: string) => boolean;
  isSplit: (trackItemId: string) => boolean; // Returns true if audio/video are different
  getAudioOffset: (trackItemId: string) => { inOffset: number; outOffset: number };
}

const useSplitEditStore = create<ISplitEditStore>((set, get) => ({
  splitEdits: {},

  initSplitEdit: (trackItemId, clipDuration) => {
    set((state) => ({
      splitEdits: {
        ...state.splitEdits,
        [trackItemId]: {
          trackItemId,
          enabled: false,
          videoIn: 0,
          videoOut: clipDuration,
          audioIn: 0,
          audioOut: clipDuration,
          clipDuration,
          linked: true,
        },
      },
    }));
  },

  enableSplitEdit: (trackItemId) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;
      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: { ...edit, enabled: true, linked: false },
        },
      };
    });
  },

  disableSplitEdit: (trackItemId) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;
      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: {
            ...edit,
            enabled: false,
            linked: true,
            audioIn: edit.videoIn,
            audioOut: edit.videoOut,
          },
        },
      };
    });
  },

  toggleSplitEdit: (trackItemId) => {
    const edit = get().splitEdits[trackItemId];
    if (!edit) return;
    if (edit.enabled) {
      get().disableSplitEdit(trackItemId);
    } else {
      get().enableSplitEdit(trackItemId);
    }
  },

  setVideoIn: (trackItemId, time) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;

      const newEdit = {
        ...edit,
        videoIn: Math.max(0, Math.min(time, edit.videoOut - 100)),
      };

      // If linked, update audio too
      if (edit.linked) {
        newEdit.audioIn = newEdit.videoIn;
      }

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: newEdit,
        },
      };
    });
  },

  setVideoOut: (trackItemId, time) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;

      const newEdit = {
        ...edit,
        videoOut: Math.min(edit.clipDuration, Math.max(time, edit.videoIn + 100)),
      };

      if (edit.linked) {
        newEdit.audioOut = newEdit.videoOut;
      }

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: newEdit,
        },
      };
    });
  },

  setAudioIn: (trackItemId, time) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit || edit.linked) return state;

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: {
            ...edit,
            audioIn: Math.max(0, Math.min(time, edit.audioOut - 100)),
          },
        },
      };
    });
  },

  setAudioOut: (trackItemId, time) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit || edit.linked) return state;

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: {
            ...edit,
            audioOut: Math.min(edit.clipDuration, Math.max(time, edit.audioIn + 100)),
          },
        },
      };
    });
  },

  setLinked: (trackItemId, linked) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;

      const newEdit = { ...edit, linked };

      if (linked) {
        // Sync audio to video
        newEdit.audioIn = edit.videoIn;
        newEdit.audioOut = edit.videoOut;
      }

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: newEdit,
        },
      };
    });
  },

  toggleLinked: (trackItemId) => {
    const edit = get().splitEdits[trackItemId];
    if (edit) {
      get().setLinked(trackItemId, !edit.linked);
    }
  },

  applyJCut: (trackItemId, offset) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;

      // J Cut: Audio starts before video
      // Audio in point is earlier than video in point
      const audioIn = Math.max(0, edit.videoIn - offset);

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: {
            ...edit,
            enabled: true,
            linked: false,
            audioIn,
          },
        },
      };
    });
  },

  applyLCut: (trackItemId, offset) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;

      // L Cut: Audio ends after video
      // Audio out point is later than video out point
      const audioOut = Math.min(edit.clipDuration, edit.videoOut + offset);

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: {
            ...edit,
            enabled: true,
            linked: false,
            audioOut,
          },
        },
      };
    });
  },

  resetToLinked: (trackItemId) => {
    set((state) => {
      const edit = state.splitEdits[trackItemId];
      if (!edit) return state;

      return {
        splitEdits: {
          ...state.splitEdits,
          [trackItemId]: {
            ...edit,
            enabled: false,
            linked: true,
            audioIn: edit.videoIn,
            audioOut: edit.videoOut,
          },
        },
      };
    });
  },

  getSplitEdit: (trackItemId) => {
    return get().splitEdits[trackItemId] || null;
  },

  hasSplitEdit: (trackItemId) => {
    return !!get().splitEdits[trackItemId];
  },

  isSplit: (trackItemId) => {
    const edit = get().splitEdits[trackItemId];
    if (!edit || !edit.enabled) return false;
    return (
      edit.audioIn !== edit.videoIn ||
      edit.audioOut !== edit.videoOut
    );
  },

  getAudioOffset: (trackItemId) => {
    const edit = get().splitEdits[trackItemId];
    if (!edit) return { inOffset: 0, outOffset: 0 };
    return {
      inOffset: edit.audioIn - edit.videoIn,
      outOffset: edit.audioOut - edit.videoOut,
    };
  },
}));

export default useSplitEditStore;
