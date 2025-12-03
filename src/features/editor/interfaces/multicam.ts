/**
 * Multi-Cam Editing System Types
 */

export type SyncMethod = "audio" | "timecode" | "marker" | "manual";

export type GridLayout = "2x2" | "3x3" | "4x4" | "1+3" | "2+4";

export interface IMulticamAngle {
  id: string;
  name: string;
  trackItemId: string; // Reference to the video track item
  color: string;
  enabled: boolean;
  offset: number; // Sync offset in milliseconds
  audioLevel: number; // 0-100, for audio waveform display
}

export interface IMulticamClip {
  id: string;
  name: string;
  angles: IMulticamAngle[];
  activeAngleId: string;
  syncMethod: SyncMethod;
  syncOffset: number; // Global sync offset
  duration: number; // Total duration in ms
  inPoint: number;
  outPoint: number;
}

export interface IMulticamCut {
  id: string;
  time: number; // Time in timeline where cut occurs
  fromAngleId: string;
  toAngleId: string;
  transitionType: "cut" | "dissolve";
  transitionDuration?: number;
}

export interface IMulticamSession {
  id: string;
  name: string;
  clips: IMulticamClip[];
  cuts: IMulticamCut[];
  gridLayout: GridLayout;
  isLivePreview: boolean;
  showWaveforms: boolean;
  showTimecode: boolean;
  audioFollowVideo: boolean; // Whether audio switches with video angle
  selectedAngleForAudio?: string; // If audio doesn't follow video, use this angle's audio
}

export interface IAudioWaveformData {
  peaks: number[]; // Normalized peaks for waveform display
  duration: number;
  sampleRate: number;
}

export interface ISyncResult {
  success: boolean;
  offsets: Record<string, number>; // angleId -> offset in ms
  confidence: number; // 0-1, how confident the sync is
  method: SyncMethod;
  message?: string;
}

// Grid layout configurations
export const GRID_LAYOUTS: Record<GridLayout, { rows: number; cols: number; name: string }> = {
  "2x2": { rows: 2, cols: 2, name: "2x2 Grid" },
  "3x3": { rows: 3, cols: 3, name: "3x3 Grid" },
  "4x4": { rows: 4, cols: 4, name: "4x4 Grid" },
  "1+3": { rows: 2, cols: 2, name: "1 Large + 3 Small" },
  "2+4": { rows: 2, cols: 3, name: "2 Large + 4 Small" }
};

// Angle colors for visual distinction
export const ANGLE_COLORS = [
  "#ef4444", // Red
  "#f97316", // Orange
  "#eab308", // Yellow
  "#22c55e", // Green
  "#06b6d4", // Cyan
  "#3b82f6", // Blue
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#6b7280"  // Gray
];

// Default multicam session
export const createDefaultMulticamSession = (): IMulticamSession => ({
  id: `multicam_${Date.now()}`,
  name: "Multicam Session",
  clips: [],
  cuts: [],
  gridLayout: "2x2",
  isLivePreview: true,
  showWaveforms: true,
  showTimecode: true,
  audioFollowVideo: true
});

// Create a new multicam angle
export const createMulticamAngle = (
  trackItemId: string,
  name: string,
  index: number
): IMulticamAngle => ({
  id: `angle_${Date.now()}_${index}`,
  name,
  trackItemId,
  color: ANGLE_COLORS[index % ANGLE_COLORS.length],
  enabled: true,
  offset: 0,
  audioLevel: 100
});

// Create a new multicam clip
export const createMulticamClip = (
  angles: IMulticamAngle[],
  name: string = "Multicam Clip"
): IMulticamClip => {
  const maxDuration = Math.max(...angles.map(() => 0)); // Will be calculated from actual items

  return {
    id: `clip_${Date.now()}`,
    name,
    angles,
    activeAngleId: angles[0]?.id || "",
    syncMethod: "audio",
    syncOffset: 0,
    duration: maxDuration,
    inPoint: 0,
    outPoint: maxDuration
  };
};

// Create a multicam cut
export const createMulticamCut = (
  time: number,
  fromAngleId: string,
  toAngleId: string,
  transitionType: "cut" | "dissolve" = "cut"
): IMulticamCut => ({
  id: `cut_${Date.now()}`,
  time,
  fromAngleId,
  toAngleId,
  transitionType,
  transitionDuration: transitionType === "dissolve" ? 500 : undefined
});
