import { create } from "zustand";

export type SpeedEasing = "linear" | "easeIn" | "easeOut" | "easeInOut" | "smooth";

export interface SpeedPoint {
  id: string;
  time: number; // Time in milliseconds relative to clip start
  speed: number; // Speed multiplier (0.1 to 4.0)
  easing: SpeedEasing;
}

export interface SpeedRamp {
  trackItemId: string;
  enabled: boolean;
  points: SpeedPoint[];
}

interface ISpeedRampStore {
  speedRamps: Record<string, SpeedRamp>;

  // Actions
  initSpeedRamp: (trackItemId: string, duration: number) => void;
  addSpeedPoint: (trackItemId: string, time: number, speed: number) => string;
  updateSpeedPoint: (trackItemId: string, pointId: string, updates: Partial<SpeedPoint>) => void;
  deleteSpeedPoint: (trackItemId: string, pointId: string) => void;
  toggleSpeedRamp: (trackItemId: string) => void;
  resetSpeedRamp: (trackItemId: string) => void;

  // Getters
  getSpeedRamp: (trackItemId: string) => SpeedRamp | null;
  getSpeedAtTime: (trackItemId: string, time: number) => number;
  hasSpeedRamp: (trackItemId: string) => boolean;
  getRemappedTime: (trackItemId: string, sourceTime: number) => number;
  getNewDuration: (trackItemId: string, originalDuration: number) => number;

  // Presets
  applySpeedPreset: (trackItemId: string, preset: "smooth-slow" | "smooth-fast" | "ramp-up" | "ramp-down" | "freeze-frame", duration: number) => void;
}

function generateId(): string {
  return `sp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Easing functions for speed interpolation
const easingFunctions: Record<SpeedEasing, (t: number) => number> = {
  linear: (t) => t,
  easeIn: (t) => t * t * t,
  easeOut: (t) => 1 - Math.pow(1 - t, 3),
  easeInOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  smooth: (t) => t * t * (3 - 2 * t), // Smoothstep
};

const useSpeedRampStore = create<ISpeedRampStore>((set, get) => ({
  speedRamps: {},

  initSpeedRamp: (trackItemId, duration) => {
    set((state) => ({
      speedRamps: {
        ...state.speedRamps,
        [trackItemId]: {
          trackItemId,
          enabled: true,
          points: [
            { id: generateId(), time: 0, speed: 1, easing: "smooth" },
            { id: generateId(), time: duration, speed: 1, easing: "smooth" },
          ],
        },
      },
    }));
  },

  addSpeedPoint: (trackItemId, time, speed) => {
    const id = generateId();

    set((state) => {
      const existing = state.speedRamps[trackItemId];
      if (!existing) return state;

      const newPoint: SpeedPoint = { id, time, speed, easing: "smooth" };
      const points = [...existing.points, newPoint].sort((a, b) => a.time - b.time);

      return {
        speedRamps: {
          ...state.speedRamps,
          [trackItemId]: { ...existing, points },
        },
      };
    });

    return id;
  },

  updateSpeedPoint: (trackItemId, pointId, updates) => {
    set((state) => {
      const existing = state.speedRamps[trackItemId];
      if (!existing) return state;

      const points = existing.points
        .map((p) => (p.id === pointId ? { ...p, ...updates } : p))
        .sort((a, b) => a.time - b.time);

      return {
        speedRamps: {
          ...state.speedRamps,
          [trackItemId]: { ...existing, points },
        },
      };
    });
  },

  deleteSpeedPoint: (trackItemId, pointId) => {
    set((state) => {
      const existing = state.speedRamps[trackItemId];
      if (!existing) return state;

      // Don't allow deleting if only 2 points remain
      if (existing.points.length <= 2) return state;

      return {
        speedRamps: {
          ...state.speedRamps,
          [trackItemId]: {
            ...existing,
            points: existing.points.filter((p) => p.id !== pointId),
          },
        },
      };
    });
  },

  toggleSpeedRamp: (trackItemId) => {
    set((state) => {
      const existing = state.speedRamps[trackItemId];
      if (!existing) return state;

      return {
        speedRamps: {
          ...state.speedRamps,
          [trackItemId]: { ...existing, enabled: !existing.enabled },
        },
      };
    });
  },

  resetSpeedRamp: (trackItemId) => {
    set((state) => {
      const { [trackItemId]: _, ...rest } = state.speedRamps;
      return { speedRamps: rest };
    });
  },

  getSpeedRamp: (trackItemId) => {
    return get().speedRamps[trackItemId] || null;
  },

  getSpeedAtTime: (trackItemId, time) => {
    const ramp = get().speedRamps[trackItemId];
    if (!ramp || !ramp.enabled || ramp.points.length < 2) return 1;

    const { points } = ramp;

    // Before first point
    if (time <= points[0].time) return points[0].speed;
    // After last point
    if (time >= points[points.length - 1].time) return points[points.length - 1].speed;

    // Find surrounding points
    let prevPoint: SpeedPoint | null = null;
    let nextPoint: SpeedPoint | null = null;

    for (let i = 0; i < points.length; i++) {
      if (points[i].time <= time) {
        prevPoint = points[i];
      }
      if (points[i].time >= time && !nextPoint) {
        nextPoint = points[i];
        break;
      }
    }

    if (!prevPoint || !nextPoint || prevPoint.time === nextPoint.time) {
      return prevPoint?.speed || nextPoint?.speed || 1;
    }

    // Interpolate speed
    const duration = nextPoint.time - prevPoint.time;
    const elapsed = time - prevPoint.time;
    let t = elapsed / duration;

    // Apply easing
    t = easingFunctions[nextPoint.easing](t);

    return prevPoint.speed + (nextPoint.speed - prevPoint.speed) * t;
  },

  hasSpeedRamp: (trackItemId) => {
    const ramp = get().speedRamps[trackItemId];
    if (!ramp || !ramp.enabled) return false;

    // Check if any points have non-1 speed
    return ramp.points.some((p) => p.speed !== 1);
  },

  getRemappedTime: (trackItemId, sourceTime) => {
    const ramp = get().speedRamps[trackItemId];
    if (!ramp || !ramp.enabled) return sourceTime;

    // Integrate speed over time to get remapped time
    // This is a simplified numerical integration
    const steps = 100;
    const stepSize = sourceTime / steps;
    let remappedTime = 0;

    for (let i = 0; i < steps; i++) {
      const t = i * stepSize;
      const speed = get().getSpeedAtTime(trackItemId, t);
      remappedTime += stepSize * speed;
    }

    return remappedTime;
  },

  getNewDuration: (trackItemId, originalDuration) => {
    const ramp = get().speedRamps[trackItemId];
    if (!ramp || !ramp.enabled) return originalDuration;

    // Calculate new duration based on average speed
    const steps = 100;
    const stepSize = originalDuration / steps;
    let totalTime = 0;

    for (let i = 0; i < steps; i++) {
      const t = i * stepSize;
      const speed = get().getSpeedAtTime(trackItemId, t);
      totalTime += stepSize / speed;
    }

    return totalTime;
  },

  applySpeedPreset: (trackItemId, preset, duration) => {
    const presets: Record<string, SpeedPoint[]> = {
      "smooth-slow": [
        { id: generateId(), time: 0, speed: 1, easing: "smooth" },
        { id: generateId(), time: duration * 0.3, speed: 0.3, easing: "easeInOut" },
        { id: generateId(), time: duration * 0.7, speed: 0.3, easing: "easeInOut" },
        { id: generateId(), time: duration, speed: 1, easing: "smooth" },
      ],
      "smooth-fast": [
        { id: generateId(), time: 0, speed: 1, easing: "smooth" },
        { id: generateId(), time: duration * 0.3, speed: 2, easing: "easeInOut" },
        { id: generateId(), time: duration * 0.7, speed: 2, easing: "easeInOut" },
        { id: generateId(), time: duration, speed: 1, easing: "smooth" },
      ],
      "ramp-up": [
        { id: generateId(), time: 0, speed: 0.5, easing: "easeIn" },
        { id: generateId(), time: duration, speed: 2, easing: "easeOut" },
      ],
      "ramp-down": [
        { id: generateId(), time: 0, speed: 2, easing: "easeIn" },
        { id: generateId(), time: duration, speed: 0.5, easing: "easeOut" },
      ],
      "freeze-frame": [
        { id: generateId(), time: 0, speed: 1, easing: "smooth" },
        { id: generateId(), time: duration * 0.4, speed: 1, easing: "linear" },
        { id: generateId(), time: duration * 0.45, speed: 0, easing: "linear" },
        { id: generateId(), time: duration * 0.55, speed: 0, easing: "linear" },
        { id: generateId(), time: duration * 0.6, speed: 1, easing: "linear" },
        { id: generateId(), time: duration, speed: 1, easing: "smooth" },
      ],
    };

    set((state) => ({
      speedRamps: {
        ...state.speedRamps,
        [trackItemId]: {
          trackItemId,
          enabled: true,
          points: presets[preset] || presets["smooth-slow"],
        },
      },
    }));
  },
}));

export default useSpeedRampStore;
