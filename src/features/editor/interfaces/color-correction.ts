// Color Correction and Grading Types

export interface IColorWheelValue {
  hue: number;        // 0-360
  saturation: number; // 0-100
  luminance: number;  // -100 to 100
}

export interface IColorWheels {
  shadows: IColorWheelValue;
  midtones: IColorWheelValue;
  highlights: IColorWheelValue;
  master: {
    saturation: number;  // -100 to 100
    contrast: number;    // -100 to 100
    temperature: number; // -100 to 100 (cool to warm)
    tint: number;        // -100 to 100 (green to magenta)
  };
}

export interface ICurvePoint {
  x: number; // 0-255
  y: number; // 0-255
}

export interface ICurves {
  rgb: ICurvePoint[];
  red: ICurvePoint[];
  green: ICurvePoint[];
  blue: ICurvePoint[];
}

// HSL ranges for 8 color zones
export type HSLColorZone =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "cyan"
  | "blue"
  | "purple"
  | "magenta";

export interface IHSLAdjustment {
  hue: number;        // -180 to 180
  saturation: number; // -100 to 100
  luminance: number;  // -100 to 100
}

export type IHSLPanel = Record<HSLColorZone, IHSLAdjustment>;

export interface ILUTInfo {
  id: string;
  name: string;
  category: string;
  thumbnail?: string;
  data?: Float32Array; // 3D LUT data
  size?: number;       // LUT size (e.g., 33 for 33x33x33)
}

export interface IColorMaskShape {
  type: "ellipse" | "rectangle" | "bezier";
  points: { x: number; y: number }[];
  feather: number;
  invert: boolean;
}

export interface IHSLQualifier {
  hueCenter: number;
  hueWidth: number;
  saturationMin: number;
  saturationMax: number;
  luminanceMin: number;
  luminanceMax: number;
  softness: number;
}

export interface IColorMask {
  id: string;
  name: string;
  enabled: boolean;
  type: "qualifier" | "shape" | "gradient";
  qualifier?: IHSLQualifier;
  shape?: IColorMaskShape;
  feather: number;
  invert: boolean;
}

export interface IColorCorrection {
  enabled: boolean;

  // Basic adjustments
  exposure: number;      // -5 to 5
  contrast: number;      // -100 to 100
  highlights: number;    // -100 to 100
  shadows: number;       // -100 to 100
  whites: number;        // -100 to 100
  blacks: number;        // -100 to 100

  // Color adjustments
  temperature: number;   // -100 to 100
  tint: number;          // -100 to 100
  vibrance: number;      // -100 to 100
  saturation: number;    // -100 to 100

  // Advanced
  wheels: IColorWheels;
  curves: ICurves;
  hsl: IHSLPanel;

  // LUT
  lut: ILUTInfo | null;
  lutIntensity: number;  // 0-100

  // Masks
  masks: IColorMask[];
}

// Default values
export const DEFAULT_CURVE_POINTS: ICurvePoint[] = [
  { x: 0, y: 0 },
  { x: 255, y: 255 }
];

export const DEFAULT_COLOR_WHEEL_VALUE: IColorWheelValue = {
  hue: 0,
  saturation: 0,
  luminance: 0
};

export const DEFAULT_HSL_ADJUSTMENT: IHSLAdjustment = {
  hue: 0,
  saturation: 0,
  luminance: 0
};

export const DEFAULT_HSL_PANEL: IHSLPanel = {
  red: { ...DEFAULT_HSL_ADJUSTMENT },
  orange: { ...DEFAULT_HSL_ADJUSTMENT },
  yellow: { ...DEFAULT_HSL_ADJUSTMENT },
  green: { ...DEFAULT_HSL_ADJUSTMENT },
  cyan: { ...DEFAULT_HSL_ADJUSTMENT },
  blue: { ...DEFAULT_HSL_ADJUSTMENT },
  purple: { ...DEFAULT_HSL_ADJUSTMENT },
  magenta: { ...DEFAULT_HSL_ADJUSTMENT }
};

export const DEFAULT_COLOR_WHEELS: IColorWheels = {
  shadows: { ...DEFAULT_COLOR_WHEEL_VALUE },
  midtones: { ...DEFAULT_COLOR_WHEEL_VALUE },
  highlights: { ...DEFAULT_COLOR_WHEEL_VALUE },
  master: {
    saturation: 0,
    contrast: 0,
    temperature: 0,
    tint: 0
  }
};

export const DEFAULT_CURVES: ICurves = {
  rgb: [...DEFAULT_CURVE_POINTS],
  red: [...DEFAULT_CURVE_POINTS],
  green: [...DEFAULT_CURVE_POINTS],
  blue: [...DEFAULT_CURVE_POINTS]
};

export const DEFAULT_COLOR_CORRECTION: IColorCorrection = {
  enabled: true,
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  saturation: 0,
  wheels: DEFAULT_COLOR_WHEELS,
  curves: DEFAULT_CURVES,
  hsl: DEFAULT_HSL_PANEL,
  lut: null,
  lutIntensity: 100,
  masks: []
};

// CSS filter generation from color correction settings
export const generateCSSFilters = (cc: IColorCorrection): string => {
  if (!cc.enabled) return "none";

  const filters: string[] = [];

  // Brightness from exposure
  if (cc.exposure !== 0) {
    const brightness = 1 + cc.exposure * 0.1;
    filters.push(`brightness(${brightness})`);
  }

  // Contrast
  if (cc.contrast !== 0) {
    const contrast = 1 + cc.contrast / 100;
    filters.push(`contrast(${contrast})`);
  }

  // Saturation
  if (cc.saturation !== 0) {
    const saturate = 1 + cc.saturation / 100;
    filters.push(`saturate(${saturate})`);
  }

  // Temperature (approximate with sepia + hue-rotate)
  if (cc.temperature !== 0) {
    if (cc.temperature > 0) {
      filters.push(`sepia(${cc.temperature / 200})`);
    } else {
      filters.push(`hue-rotate(${cc.temperature * 0.3}deg)`);
    }
  }

  return filters.length > 0 ? filters.join(" ") : "none";
};

// Helper to interpolate curve values
export const interpolateCurve = (points: ICurvePoint[], x: number): number => {
  if (points.length === 0) return x;
  if (points.length === 1) return points[0].y;

  // Find the two points to interpolate between
  let p1 = points[0];
  let p2 = points[points.length - 1];

  for (let i = 0; i < points.length - 1; i++) {
    if (x >= points[i].x && x <= points[i + 1].x) {
      p1 = points[i];
      p2 = points[i + 1];
      break;
    }
  }

  // Linear interpolation
  if (p2.x === p1.x) return p1.y;
  const t = (x - p1.x) / (p2.x - p1.x);
  return p1.y + t * (p2.y - p1.y);
};
