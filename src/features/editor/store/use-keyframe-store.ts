import { create } from "zustand";

export type KeyframeProperty =
  | "x"
  | "y"
  | "scaleX"
  | "scaleY"
  | "rotation"
  | "opacity"
  | "volume"
  | "blur"
  | "brightness"
  | "contrast"
  | "saturation";

export type EasingType =
  | "linear"
  | "easeIn"
  | "easeOut"
  | "easeInOut"
  | "cubicBezier";

export interface Keyframe {
  id: string;
  time: number; // Time in milliseconds relative to clip start
  property: KeyframeProperty;
  value: number;
  easing: EasingType;
  bezierHandles?: { x1: number; y1: number; x2: number; y2: number };
}

export interface KeyframeTrack {
  trackItemId: string;
  keyframes: Record<KeyframeProperty, Keyframe[]>;
}

interface IKeyframeStore {
  keyframeTracks: Record<string, KeyframeTrack>;
  selectedKeyframeIds: string[];
  activeProperty: KeyframeProperty | null;

  // Actions
  addKeyframe: (trackItemId: string, keyframe: Omit<Keyframe, "id">) => string;
  updateKeyframe: (trackItemId: string, keyframeId: string, updates: Partial<Keyframe>) => void;
  deleteKeyframe: (trackItemId: string, property: KeyframeProperty, keyframeId: string) => void;
  deleteAllKeyframes: (trackItemId: string, property?: KeyframeProperty) => void;

  selectKeyframes: (keyframeIds: string[]) => void;
  setActiveProperty: (property: KeyframeProperty | null) => void;

  getKeyframesForProperty: (trackItemId: string, property: KeyframeProperty) => Keyframe[];
  getInterpolatedValue: (trackItemId: string, property: KeyframeProperty, time: number, defaultValue: number) => number;
  hasKeyframes: (trackItemId: string, property?: KeyframeProperty) => boolean;

  // Bulk operations
  copyKeyframes: (trackItemId: string, property: KeyframeProperty) => Keyframe[];
  pasteKeyframes: (trackItemId: string, property: KeyframeProperty, keyframes: Keyframe[], timeOffset: number) => void;
}

// Easing functions
const easingFunctions: Record<EasingType, (t: number) => number> = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => t * (2 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  cubicBezier: (t) => t, // Will be overridden with actual bezier calculation
};

// Cubic bezier calculation
function cubicBezier(t: number, x1: number, y1: number, x2: number, y2: number): number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  function sampleCurveX(t: number): number {
    return ((ax * t + bx) * t + cx) * t;
  }

  function sampleCurveY(t: number): number {
    return ((ay * t + by) * t + cy) * t;
  }

  function solveCurveX(x: number): number {
    let t2 = x;
    for (let i = 0; i < 8; i++) {
      const x2 = sampleCurveX(t2) - x;
      if (Math.abs(x2) < 0.001) return t2;
      const d2 = (3 * ax * t2 + 2 * bx) * t2 + cx;
      if (Math.abs(d2) < 0.000001) break;
      t2 = t2 - x2 / d2;
    }
    return t2;
  }

  return sampleCurveY(solveCurveX(t));
}

function generateId(): string {
  return `kf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

const useKeyframeStore = create<IKeyframeStore>((set, get) => ({
  keyframeTracks: {},
  selectedKeyframeIds: [],
  activeProperty: null,

  addKeyframe: (trackItemId, keyframe) => {
    const id = generateId();
    const newKeyframe: Keyframe = { ...keyframe, id };

    set((state) => {
      const existingTrack = state.keyframeTracks[trackItemId] || {
        trackItemId,
        keyframes: {
          x: [],
          y: [],
          scaleX: [],
          scaleY: [],
          rotation: [],
          opacity: [],
          volume: [],
          blur: [],
          brightness: [],
          contrast: [],
          saturation: [],
        },
      };

      const propertyKeyframes = [...existingTrack.keyframes[keyframe.property]];

      // Check if keyframe at same time exists, replace it
      const existingIndex = propertyKeyframes.findIndex(
        (kf) => Math.abs(kf.time - keyframe.time) < 1
      );

      if (existingIndex >= 0) {
        propertyKeyframes[existingIndex] = newKeyframe;
      } else {
        propertyKeyframes.push(newKeyframe);
        propertyKeyframes.sort((a, b) => a.time - b.time);
      }

      return {
        keyframeTracks: {
          ...state.keyframeTracks,
          [trackItemId]: {
            ...existingTrack,
            keyframes: {
              ...existingTrack.keyframes,
              [keyframe.property]: propertyKeyframes,
            },
          },
        },
      };
    });

    return id;
  },

  updateKeyframe: (trackItemId, keyframeId, updates) => {
    set((state) => {
      const track = state.keyframeTracks[trackItemId];
      if (!track) return state;

      const updatedKeyframes = { ...track.keyframes };

      for (const property of Object.keys(updatedKeyframes) as KeyframeProperty[]) {
        const keyframes = updatedKeyframes[property];
        const index = keyframes.findIndex((kf) => kf.id === keyframeId);

        if (index >= 0) {
          updatedKeyframes[property] = [
            ...keyframes.slice(0, index),
            { ...keyframes[index], ...updates },
            ...keyframes.slice(index + 1),
          ].sort((a, b) => a.time - b.time);
          break;
        }
      }

      return {
        keyframeTracks: {
          ...state.keyframeTracks,
          [trackItemId]: {
            ...track,
            keyframes: updatedKeyframes,
          },
        },
      };
    });
  },

  deleteKeyframe: (trackItemId, property, keyframeId) => {
    set((state) => {
      const track = state.keyframeTracks[trackItemId];
      if (!track) return state;

      return {
        keyframeTracks: {
          ...state.keyframeTracks,
          [trackItemId]: {
            ...track,
            keyframes: {
              ...track.keyframes,
              [property]: track.keyframes[property].filter((kf) => kf.id !== keyframeId),
            },
          },
        },
      };
    });
  },

  deleteAllKeyframes: (trackItemId, property) => {
    set((state) => {
      const track = state.keyframeTracks[trackItemId];
      if (!track) return state;

      if (property) {
        return {
          keyframeTracks: {
            ...state.keyframeTracks,
            [trackItemId]: {
              ...track,
              keyframes: {
                ...track.keyframes,
                [property]: [],
              },
            },
          },
        };
      }

      // Delete all keyframes for the track item
      const { [trackItemId]: _, ...rest } = state.keyframeTracks;
      return { keyframeTracks: rest };
    });
  },

  selectKeyframes: (keyframeIds) => {
    set({ selectedKeyframeIds: keyframeIds });
  },

  setActiveProperty: (property) => {
    set({ activeProperty: property });
  },

  getKeyframesForProperty: (trackItemId, property) => {
    const track = get().keyframeTracks[trackItemId];
    return track?.keyframes[property] || [];
  },

  getInterpolatedValue: (trackItemId, property, time, defaultValue) => {
    const keyframes = get().getKeyframesForProperty(trackItemId, property);

    if (keyframes.length === 0) return defaultValue;
    if (keyframes.length === 1) return keyframes[0].value;

    // Find surrounding keyframes
    let prevKeyframe: Keyframe | null = null;
    let nextKeyframe: Keyframe | null = null;

    for (let i = 0; i < keyframes.length; i++) {
      if (keyframes[i].time <= time) {
        prevKeyframe = keyframes[i];
      }
      if (keyframes[i].time >= time && !nextKeyframe) {
        nextKeyframe = keyframes[i];
        break;
      }
    }

    // Before first keyframe
    if (!prevKeyframe) return keyframes[0].value;
    // After last keyframe
    if (!nextKeyframe) return keyframes[keyframes.length - 1].value;
    // Exactly on a keyframe
    if (prevKeyframe.time === time) return prevKeyframe.value;
    if (nextKeyframe.time === time) return nextKeyframe.value;

    // Interpolate between keyframes
    const duration = nextKeyframe.time - prevKeyframe.time;
    const elapsed = time - prevKeyframe.time;
    let t = elapsed / duration;

    // Apply easing
    if (nextKeyframe.easing === "cubicBezier" && nextKeyframe.bezierHandles) {
      const { x1, y1, x2, y2 } = nextKeyframe.bezierHandles;
      t = cubicBezier(t, x1, y1, x2, y2);
    } else {
      t = easingFunctions[nextKeyframe.easing](t);
    }

    // Linear interpolation with eased t
    return prevKeyframe.value + (nextKeyframe.value - prevKeyframe.value) * t;
  },

  hasKeyframes: (trackItemId, property) => {
    const track = get().keyframeTracks[trackItemId];
    if (!track) return false;

    if (property) {
      return track.keyframes[property].length > 0;
    }

    return Object.values(track.keyframes).some((kfs) => kfs.length > 0);
  },

  copyKeyframes: (trackItemId, property) => {
    return get().getKeyframesForProperty(trackItemId, property);
  },

  pasteKeyframes: (trackItemId, property, keyframes, timeOffset) => {
    const { addKeyframe } = get();

    keyframes.forEach((kf) => {
      addKeyframe(trackItemId, {
        time: kf.time + timeOffset,
        property,
        value: kf.value,
        easing: kf.easing,
        bezierHandles: kf.bezierHandles,
      });
    });
  },
}));

export default useKeyframeStore;
