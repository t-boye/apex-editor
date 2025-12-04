import { create } from "zustand";

export type EffectType =
  | "blur"
  | "sharpen"
  | "vignette"
  | "grain"
  | "chromatic-aberration"
  | "glow"
  | "pixelate"
  | "noise"
  | "sepia"
  | "vintage"
  | "duotone"
  | "glitch";

export interface Effect {
  id: string;
  type: EffectType;
  enabled: boolean;
  intensity: number; // 0-100
  settings: Record<string, number | string | boolean>;
}

export interface EffectPreset {
  id: string;
  name: string;
  effects: Omit<Effect, "id">[];
}

interface TrackItemEffects {
  trackItemId: string;
  effects: Effect[];
}

interface IEffectsStore {
  trackEffects: Record<string, TrackItemEffects>;
  effectPresets: EffectPreset[];

  // Actions
  addEffect: (trackItemId: string, effectType: EffectType) => string;
  removeEffect: (trackItemId: string, effectId: string) => void;
  updateEffect: (trackItemId: string, effectId: string, updates: Partial<Effect>) => void;
  reorderEffects: (trackItemId: string, fromIndex: number, toIndex: number) => void;
  toggleEffect: (trackItemId: string, effectId: string) => void;
  clearEffects: (trackItemId: string) => void;

  getEffects: (trackItemId: string) => Effect[];
  getEffectById: (trackItemId: string, effectId: string) => Effect | undefined;

  // CSS Filter generation
  generateCSSFilter: (trackItemId: string) => string;
  generateSVGFilters: (trackItemId: string) => string;

  // Presets
  savePreset: (name: string, trackItemId: string) => void;
  applyPreset: (trackItemId: string, presetId: string) => void;
  deletePreset: (presetId: string) => void;
}

function generateId(): string {
  return `effect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Default settings for each effect type
const defaultEffectSettings: Record<EffectType, Record<string, number | string | boolean>> = {
  blur: { radius: 5, type: "gaussian" },
  sharpen: { amount: 50, radius: 1 },
  vignette: { intensity: 50, size: 50, roundness: 50 },
  grain: { amount: 30, size: 1, colored: false },
  "chromatic-aberration": { offset: 3, angle: 0 },
  glow: { radius: 10, intensity: 50, color: "#ffffff" },
  pixelate: { size: 10 },
  noise: { amount: 20, monochrome: true },
  sepia: { intensity: 100 },
  vintage: { fade: 30, vignette: 40, grain: 20 },
  duotone: { highlight: "#ff6b6b", shadow: "#1e3a5f", intensity: 100 },
  glitch: { intensity: 30, sliceCount: 10, rgbShift: 5 },
};

const useEffectsStore = create<IEffectsStore>((set, get) => ({
  trackEffects: {},
  effectPresets: [
    {
      id: "preset_cinematic",
      name: "Cinematic",
      effects: [
        { type: "vignette", enabled: true, intensity: 40, settings: { intensity: 40, size: 60, roundness: 80 } },
        { type: "grain", enabled: true, intensity: 15, settings: { amount: 15, size: 1, colored: false } },
      ],
    },
    {
      id: "preset_vintage",
      name: "Vintage Film",
      effects: [
        { type: "vintage", enabled: true, intensity: 70, settings: { fade: 30, vignette: 40, grain: 20 } },
        { type: "grain", enabled: true, intensity: 25, settings: { amount: 25, size: 1.5, colored: true } },
      ],
    },
    {
      id: "preset_dream",
      name: "Dreamy",
      effects: [
        { type: "blur", enabled: true, intensity: 20, settings: { radius: 2, type: "gaussian" } },
        { type: "glow", enabled: true, intensity: 40, settings: { radius: 15, intensity: 40, color: "#ffffff" } },
      ],
    },
    {
      id: "preset_sharp",
      name: "Sharp & Clean",
      effects: [
        { type: "sharpen", enabled: true, intensity: 60, settings: { amount: 60, radius: 1 } },
      ],
    },
    {
      id: "preset_glitch",
      name: "Glitch",
      effects: [
        { type: "glitch", enabled: true, intensity: 50, settings: { intensity: 50, sliceCount: 15, rgbShift: 8 } },
        { type: "chromatic-aberration", enabled: true, intensity: 40, settings: { offset: 5, angle: 45 } },
      ],
    },
  ] as EffectPreset[],

  addEffect: (trackItemId, effectType) => {
    const id = generateId();
    const newEffect: Effect = {
      id,
      type: effectType,
      enabled: true,
      intensity: 50,
      settings: { ...defaultEffectSettings[effectType] },
    };

    set((state) => {
      const existing = state.trackEffects[trackItemId] || { trackItemId, effects: [] };
      return {
        trackEffects: {
          ...state.trackEffects,
          [trackItemId]: {
            ...existing,
            effects: [...existing.effects, newEffect],
          },
        },
      };
    });

    return id;
  },

  removeEffect: (trackItemId, effectId) => {
    set((state) => {
      const existing = state.trackEffects[trackItemId];
      if (!existing) return state;

      return {
        trackEffects: {
          ...state.trackEffects,
          [trackItemId]: {
            ...existing,
            effects: existing.effects.filter((e) => e.id !== effectId),
          },
        },
      };
    });
  },

  updateEffect: (trackItemId, effectId, updates) => {
    set((state) => {
      const existing = state.trackEffects[trackItemId];
      if (!existing) return state;

      return {
        trackEffects: {
          ...state.trackEffects,
          [trackItemId]: {
            ...existing,
            effects: existing.effects.map((e) =>
              e.id === effectId ? { ...e, ...updates } : e
            ),
          },
        },
      };
    });
  },

  reorderEffects: (trackItemId, fromIndex, toIndex) => {
    set((state) => {
      const existing = state.trackEffects[trackItemId];
      if (!existing) return state;

      const effects = [...existing.effects];
      const [moved] = effects.splice(fromIndex, 1);
      effects.splice(toIndex, 0, moved);

      return {
        trackEffects: {
          ...state.trackEffects,
          [trackItemId]: {
            ...existing,
            effects,
          },
        },
      };
    });
  },

  toggleEffect: (trackItemId, effectId) => {
    set((state) => {
      const existing = state.trackEffects[trackItemId];
      if (!existing) return state;

      return {
        trackEffects: {
          ...state.trackEffects,
          [trackItemId]: {
            ...existing,
            effects: existing.effects.map((e) =>
              e.id === effectId ? { ...e, enabled: !e.enabled } : e
            ),
          },
        },
      };
    });
  },

  clearEffects: (trackItemId) => {
    set((state) => {
      const { [trackItemId]: _, ...rest } = state.trackEffects;
      return { trackEffects: rest };
    });
  },

  getEffects: (trackItemId) => {
    return get().trackEffects[trackItemId]?.effects || [];
  },

  getEffectById: (trackItemId, effectId) => {
    return get().trackEffects[trackItemId]?.effects.find((e) => e.id === effectId);
  },

  generateCSSFilter: (trackItemId) => {
    const effects = get().getEffects(trackItemId).filter((e) => e.enabled);
    const filters: string[] = [];

    for (const effect of effects) {
      const intensity = effect.intensity / 100;

      switch (effect.type) {
        case "blur":
          filters.push(`blur(${(effect.settings.radius as number) * intensity}px)`);
          break;
        case "sepia":
          filters.push(`sepia(${intensity})`);
          break;
        case "sharpen":
          // Sharpen is achieved via contrast + brightness adjustment
          const amount = (effect.settings.amount as number) * intensity;
          filters.push(`contrast(${1 + amount / 100})`);
          break;
        case "glow":
          // Glow effect via drop-shadow
          const glowRadius = (effect.settings.radius as number) * intensity;
          const glowColor = effect.settings.color as string;
          filters.push(`drop-shadow(0 0 ${glowRadius}px ${glowColor})`);
          break;
        default:
          // Other effects might need SVG filters
          break;
      }
    }

    return filters.join(" ");
  },

  generateSVGFilters: (trackItemId) => {
    const effects = get().getEffects(trackItemId).filter((e) => e.enabled);
    const svgFilters: string[] = [];

    for (const effect of effects) {
      const intensity = effect.intensity / 100;

      switch (effect.type) {
        case "grain":
          const grainAmount = (effect.settings.amount as number) * intensity;
          svgFilters.push(`
            <filter id="grain-${trackItemId}">
              <feTurbulence type="fractalNoise" baseFrequency="${grainAmount / 100}" numOctaves="4" result="noise"/>
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="${grainAmount}" xChannelSelector="R" yChannelSelector="G"/>
            </filter>
          `);
          break;

        case "vignette":
          const vignetteSize = (effect.settings.size as number) / 100;
          const vignetteIntensity = (effect.settings.intensity as number) * intensity / 100;
          svgFilters.push(`
            <filter id="vignette-${trackItemId}">
              <feFlood flood-color="black" flood-opacity="${vignetteIntensity}"/>
              <feComposite operator="out" in2="SourceGraphic"/>
              <feGaussianBlur stdDeviation="${50 * vignetteSize}"/>
              <feComposite operator="atop" in2="SourceGraphic"/>
            </filter>
          `);
          break;

        case "chromatic-aberration":
          const offset = (effect.settings.offset as number) * intensity;
          svgFilters.push(`
            <filter id="chromatic-${trackItemId}">
              <feOffset in="SourceGraphic" dx="${offset}" dy="0" result="red"/>
              <feOffset in="SourceGraphic" dx="${-offset}" dy="0" result="blue"/>
              <feBlend mode="screen" in="red" in2="blue"/>
            </filter>
          `);
          break;

        case "duotone":
          const highlight = effect.settings.highlight as string;
          const shadow = effect.settings.shadow as string;
          svgFilters.push(`
            <filter id="duotone-${trackItemId}">
              <feColorMatrix type="matrix" values="
                0.3 0.3 0.3 0 0
                0.3 0.3 0.3 0 0
                0.3 0.3 0.3 0 0
                0 0 0 1 0
              " result="gray"/>
              <feComponentTransfer>
                <feFuncR type="table" tableValues="0.2 1"/>
                <feFuncG type="table" tableValues="0.1 0.6"/>
                <feFuncB type="table" tableValues="0.4 0.3"/>
              </feComponentTransfer>
            </filter>
          `);
          break;
      }
    }

    return svgFilters.join("\n");
  },

  savePreset: (name, trackItemId) => {
    const effects = get().getEffects(trackItemId);
    const preset: EffectPreset = {
      id: `preset_${generateId()}`,
      name,
      effects: effects.map(({ id, ...rest }) => rest),
    };

    set((state) => ({
      effectPresets: [...state.effectPresets, preset],
    }));
  },

  applyPreset: (trackItemId, presetId) => {
    const preset = get().effectPresets.find((p) => p.id === presetId);
    if (!preset) return;

    set((state) => ({
      trackEffects: {
        ...state.trackEffects,
        [trackItemId]: {
          trackItemId,
          effects: preset.effects.map((e) => ({
            ...e,
            id: generateId(),
          })),
        },
      },
    }));
  },

  deletePreset: (presetId) => {
    set((state) => ({
      effectPresets: state.effectPresets.filter((p) => p.id !== presetId),
    }));
  },
}));

export default useEffectsStore;
