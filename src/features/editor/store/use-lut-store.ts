import { create } from "zustand";

/**
 * LUT (Look Up Table) Support
 * Supports .cube format LUTs for professional color grading
 */

export interface LUT {
  id: string;
  name: string;
  size: number; // 17, 33, or 65 typically
  data: Float32Array; // RGB values
  category: "cinematic" | "creative" | "correction" | "custom";
  preview?: string; // Base64 preview image
}

export interface TrackLUTSettings {
  trackItemId: string;
  lutId: string | null;
  intensity: number; // 0-100
  enabled: boolean;
}

interface ILUTStore {
  luts: LUT[];
  trackLUTs: Record<string, TrackLUTSettings>;

  // LUT Management
  addLUT: (lut: Omit<LUT, "id">) => string;
  removeLUT: (lutId: string) => void;
  parseCubeFile: (content: string, name: string) => LUT | null;

  // Track LUT Application
  applyLUT: (trackItemId: string, lutId: string) => void;
  removeLUTFromTrack: (trackItemId: string) => void;
  setLUTIntensity: (trackItemId: string, intensity: number) => void;
  toggleLUT: (trackItemId: string) => void;

  // Getters
  getLUT: (lutId: string) => LUT | undefined;
  getTrackLUT: (trackItemId: string) => TrackLUTSettings | null;
  getLUTsByCategory: (category: LUT["category"]) => LUT[];

  // Generate CSS/WebGL filter
  generateLUTFilter: (trackItemId: string) => string;
}

function generateId(): string {
  return `lut_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Built-in LUTs (simplified versions for demonstration)
const createBuiltInLUT = (name: string, category: LUT["category"], transform: (r: number, g: number, b: number) => [number, number, number]): LUT => {
  const size = 17;
  const data = new Float32Array(size * size * size * 3);

  let index = 0;
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        const [tr, tg, tb] = transform(r / (size - 1), g / (size - 1), b / (size - 1));
        data[index++] = tr;
        data[index++] = tg;
        data[index++] = tb;
      }
    }
  }

  return {
    id: generateId(),
    name,
    size,
    data,
    category,
  };
};

// Color transformation functions for built-in LUTs
const cinematicTeal = (r: number, g: number, b: number): [number, number, number] => {
  // Teal and orange look
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  const tealR = r * 0.9 + luminance * 0.1;
  const tealG = g * 0.95 + 0.05;
  const tealB = b * 1.1;
  return [Math.min(1, tealR), Math.min(1, tealG), Math.min(1, tealB)];
};

const vintageFilm = (r: number, g: number, b: number): [number, number, number] => {
  // Faded film look with lifted blacks
  const fadeR = r * 0.85 + 0.08;
  const fadeG = g * 0.82 + 0.06;
  const fadeB = b * 0.78 + 0.05;
  return [fadeR, fadeG, fadeB];
};

const coldBlue = (r: number, g: number, b: number): [number, number, number] => {
  // Cold blue tone
  return [r * 0.9, g * 0.95, Math.min(1, b * 1.15)];
};

const warmSunset = (r: number, g: number, b: number): [number, number, number] => {
  // Warm sunset tones
  return [Math.min(1, r * 1.1), g * 0.95, b * 0.85];
};

const blackAndWhite = (r: number, g: number, b: number): [number, number, number] => {
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return [luminance, luminance, luminance];
};

const highContrast = (r: number, g: number, b: number): [number, number, number] => {
  const contrast = 1.3;
  const cr = Math.max(0, Math.min(1, (r - 0.5) * contrast + 0.5));
  const cg = Math.max(0, Math.min(1, (g - 0.5) * contrast + 0.5));
  const cb = Math.max(0, Math.min(1, (b - 0.5) * contrast + 0.5));
  return [cr, cg, cb];
};

const bleachBypass = (r: number, g: number, b: number): [number, number, number] => {
  // Desaturated high contrast look
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  const mix = 0.5;
  const br = r * (1 - mix) + luminance * mix;
  const bg = g * (1 - mix) + luminance * mix;
  const bb = b * (1 - mix) + luminance * mix;
  // Add contrast
  const contrast = 1.2;
  return [
    Math.max(0, Math.min(1, (br - 0.5) * contrast + 0.5)),
    Math.max(0, Math.min(1, (bg - 0.5) * contrast + 0.5)),
    Math.max(0, Math.min(1, (bb - 0.5) * contrast + 0.5)),
  ];
};

const crossProcess = (r: number, g: number, b: number): [number, number, number] => {
  // Cross-processed film look
  return [
    Math.min(1, r * 1.1 + 0.05),
    Math.min(1, g * 0.9),
    Math.min(1, b * 1.2),
  ];
};

// Initialize built-in LUTs
const builtInLUTs: LUT[] = [
  createBuiltInLUT("Cinematic Teal & Orange", "cinematic", cinematicTeal),
  createBuiltInLUT("Vintage Film", "creative", vintageFilm),
  createBuiltInLUT("Cold Blue", "creative", coldBlue),
  createBuiltInLUT("Warm Sunset", "creative", warmSunset),
  createBuiltInLUT("Black & White", "creative", blackAndWhite),
  createBuiltInLUT("High Contrast", "correction", highContrast),
  createBuiltInLUT("Bleach Bypass", "cinematic", bleachBypass),
  createBuiltInLUT("Cross Process", "creative", crossProcess),
];

const useLUTStore = create<ILUTStore>((set, get) => ({
  luts: builtInLUTs,
  trackLUTs: {},

  addLUT: (lut) => {
    const id = generateId();
    set((state) => ({
      luts: [...state.luts, { ...lut, id }],
    }));
    return id;
  },

  removeLUT: (lutId) => {
    set((state) => ({
      luts: state.luts.filter((l) => l.id !== lutId),
    }));
  },

  parseCubeFile: (content, name) => {
    try {
      const lines = content.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));

      let size = 0;
      const values: number[] = [];

      for (const line of lines) {
        if (line.startsWith("LUT_3D_SIZE")) {
          size = parseInt(line.split(/\s+/)[1], 10);
        } else if (line.startsWith("TITLE")) {
          name = line.replace("TITLE", "").trim().replace(/"/g, "");
        } else if (!line.startsWith("DOMAIN") && !line.startsWith("LUT")) {
          const parts = line.split(/\s+/).map(parseFloat);
          if (parts.length >= 3 && !isNaN(parts[0])) {
            values.push(parts[0], parts[1], parts[2]);
          }
        }
      }

      if (size === 0 || values.length !== size * size * size * 3) {
        console.error("Invalid CUBE file format");
        return null;
      }

      const data = new Float32Array(values);

      return {
        id: generateId(),
        name,
        size,
        data,
        category: "custom" as const,
      };
    } catch (error) {
      console.error("Failed to parse CUBE file:", error);
      return null;
    }
  },

  applyLUT: (trackItemId, lutId) => {
    set((state) => ({
      trackLUTs: {
        ...state.trackLUTs,
        [trackItemId]: {
          trackItemId,
          lutId,
          intensity: 100,
          enabled: true,
        },
      },
    }));
  },

  removeLUTFromTrack: (trackItemId) => {
    set((state) => {
      const { [trackItemId]: _, ...rest } = state.trackLUTs;
      return { trackLUTs: rest };
    });
  },

  setLUTIntensity: (trackItemId, intensity) => {
    set((state) => {
      const settings = state.trackLUTs[trackItemId];
      if (!settings) return state;
      return {
        trackLUTs: {
          ...state.trackLUTs,
          [trackItemId]: { ...settings, intensity },
        },
      };
    });
  },

  toggleLUT: (trackItemId) => {
    set((state) => {
      const settings = state.trackLUTs[trackItemId];
      if (!settings) return state;
      return {
        trackLUTs: {
          ...state.trackLUTs,
          [trackItemId]: { ...settings, enabled: !settings.enabled },
        },
      };
    });
  },

  getLUT: (lutId) => {
    return get().luts.find((l) => l.id === lutId);
  },

  getTrackLUT: (trackItemId) => {
    return get().trackLUTs[trackItemId] || null;
  },

  getLUTsByCategory: (category) => {
    return get().luts.filter((l) => l.category === category);
  },

  generateLUTFilter: (trackItemId) => {
    const settings = get().trackLUTs[trackItemId];
    if (!settings || !settings.enabled || !settings.lutId) return "";

    const lut = get().getLUT(settings.lutId);
    if (!lut) return "";

    // For CSS, we generate an SVG filter that approximates the LUT
    // This is a simplified version - full LUT requires WebGL
    const intensity = settings.intensity / 100;

    // Generate a simplified color matrix based on LUT sampling
    // Sample corners and center of the LUT
    const size = lut.size;
    const getColor = (r: number, g: number, b: number) => {
      const ri = Math.floor(r * (size - 1));
      const gi = Math.floor(g * (size - 1));
      const bi = Math.floor(b * (size - 1));
      const index = (bi * size * size + gi * size + ri) * 3;
      return [lut.data[index], lut.data[index + 1], lut.data[index + 2]];
    };

    // Get transformation for pure colors
    const [rr, rg, rb] = getColor(1, 0, 0);
    const [gr, gg, gb] = getColor(0, 1, 0);
    const [br, bg, bb] = getColor(0, 0, 1);

    // Interpolate with identity matrix based on intensity
    const mix = (original: number, transformed: number) =>
      original * (1 - intensity) + transformed * intensity;

    return `url("data:image/svg+xml,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg">
        <filter id="lut">
          <feColorMatrix type="matrix" values="
            ${mix(1, rr)} ${mix(0, gr)} ${mix(0, br)} 0 0
            ${mix(0, rg)} ${mix(1, gg)} ${mix(0, bg)} 0 0
            ${mix(0, rb)} ${mix(0, gb)} ${mix(1, bb)} 0 0
            0 0 0 1 0
          "/>
        </filter>
      </svg>
    `)}")`;
  },
}));

export default useLUTStore;
