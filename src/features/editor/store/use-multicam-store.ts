import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  IMulticamSession,
  IMulticamClip,
  IMulticamAngle,
  IMulticamCut,
  GridLayout,
  SyncMethod,
  createDefaultMulticamSession,
  createMulticamAngle,
  createMulticamClip,
  createMulticamCut
} from "../interfaces/multicam";

interface MulticamState {
  // Current session
  session: IMulticamSession | null;
  activeClipId: string | null;

  // Editing state
  isRecording: boolean; // Whether we're recording angle switches
  previewAngleId: string | null; // Hovered angle in preview

  // Playback state
  currentTime: number;
  isPlaying: boolean;

  // Actions - Session
  createSession: (name?: string) => void;
  closeSession: () => void;
  setGridLayout: (layout: GridLayout) => void;
  toggleLivePreview: () => void;
  toggleWaveforms: () => void;
  toggleTimecode: () => void;
  setAudioFollowVideo: (follow: boolean) => void;
  setAudioAngle: (angleId: string) => void;

  // Actions - Clips
  addClip: (clip: IMulticamClip) => void;
  removeClip: (clipId: string) => void;
  setActiveClip: (clipId: string | null) => void;
  updateClip: (clipId: string, updates: Partial<IMulticamClip>) => void;

  // Actions - Angles
  addAngle: (clipId: string, trackItemId: string, name: string) => void;
  removeAngle: (clipId: string, angleId: string) => void;
  updateAngle: (clipId: string, angleId: string, updates: Partial<IMulticamAngle>) => void;
  setActiveAngle: (clipId: string, angleId: string) => void;
  syncAngles: (clipId: string, method: SyncMethod, offsets?: Record<string, number>) => void;

  // Actions - Cuts
  addCut: (time: number, toAngleId: string) => void;
  removeCut: (cutId: string) => void;
  updateCut: (cutId: string, updates: Partial<IMulticamCut>) => void;

  // Actions - Recording
  startRecording: () => void;
  stopRecording: () => void;
  switchAngle: (angleId: string) => void; // During recording or playback

  // Actions - Preview
  setPreviewAngle: (angleId: string | null) => void;
  setCurrentTime: (time: number) => void;
  setIsPlaying: (playing: boolean) => void;

  // Utilities
  getActiveClip: () => IMulticamClip | null;
  getAngleAtTime: (time: number) => IMulticamAngle | null;
  exportToTimeline: () => void;
}

export const useMulticamStore = create<MulticamState>()(
  persist(
    (set, get) => ({
      // Initial state
      session: null,
      activeClipId: null,
      isRecording: false,
      previewAngleId: null,
      currentTime: 0,
      isPlaying: false,

      // Session actions
      createSession: (name) => {
        const session = createDefaultMulticamSession();
        if (name) session.name = name;
        set({ session, activeClipId: null });
      },

      closeSession: () => {
        set({ session: null, activeClipId: null, isRecording: false });
      },

      setGridLayout: (layout) => {
        set((state) => ({
          session: state.session
            ? { ...state.session, gridLayout: layout }
            : null
        }));
      },

      toggleLivePreview: () => {
        set((state) => ({
          session: state.session
            ? { ...state.session, isLivePreview: !state.session.isLivePreview }
            : null
        }));
      },

      toggleWaveforms: () => {
        set((state) => ({
          session: state.session
            ? { ...state.session, showWaveforms: !state.session.showWaveforms }
            : null
        }));
      },

      toggleTimecode: () => {
        set((state) => ({
          session: state.session
            ? { ...state.session, showTimecode: !state.session.showTimecode }
            : null
        }));
      },

      setAudioFollowVideo: (follow) => {
        set((state) => ({
          session: state.session
            ? { ...state.session, audioFollowVideo: follow }
            : null
        }));
      },

      setAudioAngle: (angleId) => {
        set((state) => ({
          session: state.session
            ? { ...state.session, selectedAngleForAudio: angleId }
            : null
        }));
      },

      // Clip actions
      addClip: (clip) => {
        set((state) => ({
          session: state.session
            ? { ...state.session, clips: [...state.session.clips, clip] }
            : null,
          activeClipId: clip.id
        }));
      },

      removeClip: (clipId) => {
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                clips: state.session.clips.filter((c) => c.id !== clipId)
              }
            : null,
          activeClipId:
            state.activeClipId === clipId ? null : state.activeClipId
        }));
      },

      setActiveClip: (clipId) => {
        set({ activeClipId: clipId });
      },

      updateClip: (clipId, updates) => {
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                clips: state.session.clips.map((c) =>
                  c.id === clipId ? { ...c, ...updates } : c
                )
              }
            : null
        }));
      },

      // Angle actions
      addAngle: (clipId, trackItemId, name) => {
        set((state) => {
          if (!state.session) return state;

          const clip = state.session.clips.find((c) => c.id === clipId);
          if (!clip) return state;

          const newAngle = createMulticamAngle(
            trackItemId,
            name,
            clip.angles.length
          );

          return {
            session: {
              ...state.session,
              clips: state.session.clips.map((c) =>
                c.id === clipId
                  ? { ...c, angles: [...c.angles, newAngle] }
                  : c
              )
            }
          };
        });
      },

      removeAngle: (clipId, angleId) => {
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                clips: state.session.clips.map((c) =>
                  c.id === clipId
                    ? {
                        ...c,
                        angles: c.angles.filter((a) => a.id !== angleId),
                        activeAngleId:
                          c.activeAngleId === angleId
                            ? c.angles[0]?.id || ""
                            : c.activeAngleId
                      }
                    : c
                )
              }
            : null
        }));
      },

      updateAngle: (clipId, angleId, updates) => {
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                clips: state.session.clips.map((c) =>
                  c.id === clipId
                    ? {
                        ...c,
                        angles: c.angles.map((a) =>
                          a.id === angleId ? { ...a, ...updates } : a
                        )
                      }
                    : c
                )
              }
            : null
        }));
      },

      setActiveAngle: (clipId, angleId) => {
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                clips: state.session.clips.map((c) =>
                  c.id === clipId ? { ...c, activeAngleId: angleId } : c
                )
              }
            : null
        }));
      },

      syncAngles: (clipId, method, offsets) => {
        set((state) => {
          if (!state.session || !offsets) return state;

          return {
            session: {
              ...state.session,
              clips: state.session.clips.map((c) =>
                c.id === clipId
                  ? {
                      ...c,
                      syncMethod: method,
                      angles: c.angles.map((a) => ({
                        ...a,
                        offset: offsets[a.id] || 0
                      }))
                    }
                  : c
              )
            }
          };
        });
      },

      // Cut actions
      addCut: (time, toAngleId) => {
        const state = get();
        const clip = state.getActiveClip();
        if (!clip || !state.session) return;

        const fromAngleId = clip.activeAngleId;
        const newCut = createMulticamCut(time, fromAngleId, toAngleId);

        set({
          session: {
            ...state.session,
            cuts: [...state.session.cuts, newCut].sort((a, b) => a.time - b.time)
          }
        });

        // Also update active angle
        get().setActiveAngle(clip.id, toAngleId);
      },

      removeCut: (cutId) => {
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                cuts: state.session.cuts.filter((c) => c.id !== cutId)
              }
            : null
        }));
      },

      updateCut: (cutId, updates) => {
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                cuts: state.session.cuts.map((c) =>
                  c.id === cutId ? { ...c, ...updates } : c
                )
              }
            : null
        }));
      },

      // Recording actions
      startRecording: () => {
        set({ isRecording: true });
      },

      stopRecording: () => {
        set({ isRecording: false });
      },

      switchAngle: (angleId) => {
        const state = get();
        const clip = state.getActiveClip();
        if (!clip) return;

        if (state.isRecording) {
          // Record the cut during playback
          state.addCut(state.currentTime, angleId);
        } else {
          // Just preview the angle
          state.setActiveAngle(clip.id, angleId);
        }
      },

      // Preview actions
      setPreviewAngle: (angleId) => {
        set({ previewAngleId: angleId });
      },

      setCurrentTime: (time) => {
        set({ currentTime: time });
      },

      setIsPlaying: (playing) => {
        set({ isPlaying: playing });
      },

      // Utilities
      getActiveClip: () => {
        const state = get();
        if (!state.session || !state.activeClipId) return null;
        return (
          state.session.clips.find((c) => c.id === state.activeClipId) || null
        );
      },

      getAngleAtTime: (time) => {
        const state = get();
        const clip = state.getActiveClip();
        if (!clip || !state.session) return null;

        // Find the cut that's active at this time
        const activeCuts = state.session.cuts.filter((c) => c.time <= time);
        const lastCut = activeCuts[activeCuts.length - 1];

        if (lastCut) {
          return clip.angles.find((a) => a.id === lastCut.toAngleId) || null;
        }

        // No cuts yet, return active angle
        return clip.angles.find((a) => a.id === clip.activeAngleId) || null;
      },

      exportToTimeline: () => {
        // This would flatten the multicam edit to regular timeline items
        // Implementation depends on timeline integration
        console.log("Exporting multicam to timeline...");
      }
    }),
    {
      name: "multicam-storage",
      partialize: (state) => ({
        session: state.session
      })
    }
  )
);
