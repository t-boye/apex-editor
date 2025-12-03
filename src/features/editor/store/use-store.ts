import Timeline from "@designcombo/timeline";
import {
  IComposition,
  ISize,
  ITimelineScaleState,
  ITimelineScrollState,
  ITrack,
  ITrackItem,
  ITransition,
  ItemStructure
} from "@designcombo/types";
import { Moveable } from "@interactify/toolkit";
import { PlayerRef } from "@remotion/player";
import { create } from "zustand";

export type AspectRatioType = "16:9" | "9:16" | "4:3" | "1:1" | "21:9" | "custom";
export type FPSType = 24 | 25 | 30 | 50 | 60 | 120;
export type ColorSpaceType = "sRGB" | "Rec709" | "Rec2020";

export interface IProjectSettings {
  resolution: ISize;
  fps: FPSType;
  aspectRatio: AspectRatioType;
  colorSpace: ColorSpaceType;
  bitDepth: 8 | 10;
  name: string;
}

export const RESOLUTION_PRESETS: { label: string; width: number; height: number; aspectRatio: AspectRatioType }[] = [
  { label: "4K UHD", width: 3840, height: 2160, aspectRatio: "16:9" },
  { label: "1080p HD", width: 1920, height: 1080, aspectRatio: "16:9" },
  { label: "720p HD", width: 1280, height: 720, aspectRatio: "16:9" },
  { label: "480p SD", width: 854, height: 480, aspectRatio: "16:9" },
  { label: "Instagram Portrait", width: 1080, height: 1920, aspectRatio: "9:16" },
  { label: "Instagram Square", width: 1080, height: 1080, aspectRatio: "1:1" },
  { label: "TikTok/Reels", width: 1080, height: 1920, aspectRatio: "9:16" },
  { label: "YouTube Shorts", width: 1080, height: 1920, aspectRatio: "9:16" },
  { label: "Ultrawide", width: 2560, height: 1080, aspectRatio: "21:9" },
  { label: "4:3 Standard", width: 1440, height: 1080, aspectRatio: "4:3" },
];

interface ITimelineStore {
  duration: number;
  fps: number;
  scale: ITimelineScaleState;
  scroll: ITimelineScrollState;
  size: ISize;
  tracks: ITrack[];
  trackItemIds: string[];
  transitionIds: string[];
  transitionsMap: Record<string, ITransition>;
  trackItemsMap: Record<string, ITrackItem>;
  structure: ItemStructure[];
  activeIds: string[];
  timeline: Timeline | null;
  setTimeline: (timeline: Timeline) => void;
  setScale: (scale: ITimelineScaleState) => void;
  setScroll: (scroll: ITimelineScrollState) => void;
  playerRef: React.RefObject<PlayerRef> | null;
  setPlayerRef: (playerRef: React.RefObject<PlayerRef> | null) => void;

  sceneMoveableRef: React.RefObject<Moveable> | null;
  setSceneMoveableRef: (ref: React.RefObject<Moveable>) => void;
  setState: (state: any) => Promise<void>;
  compositions: Partial<IComposition>[];
  setCompositions: (compositions: Partial<IComposition>[]) => void;

  background: {
    type: "color" | "image";
    value: string;
  };
  viewTimeline: boolean;
  setViewTimeline: (viewTimeline: boolean) => void;

  // Project settings
  projectSettings: IProjectSettings;
  setProjectSettings: (settings: Partial<IProjectSettings>) => void;
  setResolution: (width: number, height: number) => void;
  setFPS: (fps: FPSType) => void;
  setAspectRatio: (aspectRatio: AspectRatioType) => void;
}

const useStore = create<ITimelineStore>((set) => ({
  compositions: [],
  structure: [],
  setCompositions: (compositions) => set({ compositions }),
  size: {
    width: 1920,
    height: 1080
  },

  background: {
    type: "color",
    value: "transparent"
  },
  viewTimeline: true,
  setViewTimeline: (viewTimeline) => set({ viewTimeline }),

  timeline: null,
  duration: 1000,
  fps: 30,
  scale: {
    // 1x distance (second 0 to second 5, 5 segments).
    index: 7,
    unit: 300,
    zoom: 1 / 300,
    segments: 5
  },
  scroll: {
    left: 0,
    top: 0
  },
  playerRef: null,

  activeIds: [],
  targetIds: [],
  tracks: [],
  trackItemIds: [],
  transitionIds: [],
  transitionsMap: {},
  trackItemsMap: {},
  sceneMoveableRef: null,

  setTimeline: (timeline: Timeline) =>
    set(() => ({
      timeline: timeline
    })),
  setScale: (scale: ITimelineScaleState) =>
    set(() => ({
      scale: scale
    })),
  setScroll: (scroll: ITimelineScrollState) =>
    set(() => ({
      scroll: scroll
    })),
  setState: async (state) => {
    return set((currentState) => ({ ...currentState, ...state }));
  },
  setPlayerRef: (playerRef: React.RefObject<PlayerRef> | null) =>
    set({ playerRef }),
  setSceneMoveableRef: (ref) => set({ sceneMoveableRef: ref }),

  // Project settings
  projectSettings: {
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    aspectRatio: "16:9",
    colorSpace: "sRGB",
    bitDepth: 8,
    name: "Untitled Project"
  },
  setProjectSettings: (settings) =>
    set((state) => ({
      projectSettings: { ...state.projectSettings, ...settings },
      // Also update size and fps for backward compatibility
      ...(settings.resolution && { size: settings.resolution }),
      ...(settings.fps && { fps: settings.fps })
    })),
  setResolution: (width, height) =>
    set((state) => ({
      size: { width, height },
      projectSettings: {
        ...state.projectSettings,
        resolution: { width, height }
      }
    })),
  setFPS: (fps) =>
    set((state) => ({
      fps,
      projectSettings: { ...state.projectSettings, fps }
    })),
  setAspectRatio: (aspectRatio) =>
    set((state) => ({
      projectSettings: { ...state.projectSettings, aspectRatio }
    }))
}));

export default useStore;
