import { create } from "zustand";

export type ToolType =
  | "selection"
  | "razor"
  | "hand"
  | "zoom"
  | "ripple"
  | "slip"
  | "slide";

export interface IMarker {
  id: string;
  time: number;
  label: string;
  color: string;
}

export interface IToolState {
  // Active tool
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;

  // Snap settings
  snapEnabled: boolean;
  toggleSnap: () => void;
  setSnapEnabled: (enabled: boolean) => void;

  // Shuttle speed for J/K/L playback (-2x, -1x, 0, 1x, 2x, 4x, 8x)
  shuttleSpeed: number;
  setShuttleSpeed: (speed: number) => void;
  incrementShuttle: () => void;
  decrementShuttle: () => void;
  stopShuttle: () => void;

  // Markers
  markers: IMarker[];
  addMarker: (marker: IMarker) => void;
  removeMarker: (id: string) => void;
  updateMarker: (id: string, updates: Partial<IMarker>) => void;
  clearMarkers: () => void;
  getNextMarker: (currentTime: number) => IMarker | null;
  getPrevMarker: (currentTime: number) => IMarker | null;
}

const SHUTTLE_SPEEDS = [-8, -4, -2, -1, 0, 1, 2, 4, 8];

const useToolStore = create<IToolState>((set, get) => ({
  // Active tool - defaults to selection
  activeTool: "selection",
  setActiveTool: (tool) => set({ activeTool: tool }),

  // Snap settings
  snapEnabled: true,
  toggleSnap: () => set((state) => ({ snapEnabled: !state.snapEnabled })),
  setSnapEnabled: (enabled) => set({ snapEnabled: enabled }),

  // Shuttle speed
  shuttleSpeed: 0,
  setShuttleSpeed: (speed) => set({ shuttleSpeed: speed }),
  incrementShuttle: () => {
    const { shuttleSpeed } = get();
    const currentIndex = SHUTTLE_SPEEDS.indexOf(shuttleSpeed);
    if (currentIndex < SHUTTLE_SPEEDS.length - 1) {
      set({ shuttleSpeed: SHUTTLE_SPEEDS[currentIndex + 1] });
    }
  },
  decrementShuttle: () => {
    const { shuttleSpeed } = get();
    const currentIndex = SHUTTLE_SPEEDS.indexOf(shuttleSpeed);
    if (currentIndex > 0) {
      set({ shuttleSpeed: SHUTTLE_SPEEDS[currentIndex - 1] });
    }
  },
  stopShuttle: () => set({ shuttleSpeed: 0 }),

  // Markers
  markers: [],
  addMarker: (marker) =>
    set((state) => ({
      markers: [...state.markers, marker].sort((a, b) => a.time - b.time)
    })),
  removeMarker: (id) =>
    set((state) => ({
      markers: state.markers.filter((m) => m.id !== id)
    })),
  updateMarker: (id, updates) =>
    set((state) => ({
      markers: state.markers
        .map((m) => (m.id === id ? { ...m, ...updates } : m))
        .sort((a, b) => a.time - b.time)
    })),
  clearMarkers: () => set({ markers: [] }),
  getNextMarker: (currentTime) => {
    const { markers } = get();
    return markers.find((m) => m.time > currentTime) || null;
  },
  getPrevMarker: (currentTime) => {
    const { markers } = get();
    const prevMarkers = markers.filter((m) => m.time < currentTime);
    return prevMarkers.length > 0 ? prevMarkers[prevMarkers.length - 1] : null;
  }
}));

export default useToolStore;
