import { create } from "zustand";

/**
 * Masking System for selective effects
 * Supports shape masks, bezier paths, and feathering
 */

export type MaskType = "rectangle" | "ellipse" | "polygon" | "bezier";
export type MaskMode = "add" | "subtract" | "intersect";

export interface Point {
  x: number;
  y: number;
}

export interface BezierPoint extends Point {
  handleIn: Point;
  handleOut: Point;
}

export interface Mask {
  id: string;
  name: string;
  type: MaskType;
  mode: MaskMode;
  enabled: boolean;
  inverted: boolean;
  feather: number; // Blur radius for soft edges (0-100)
  opacity: number; // 0-100
  expansion: number; // Expand/contract mask (-100 to 100)

  // Shape data (depends on type)
  // Rectangle: x, y, width, height, rotation
  // Ellipse: cx, cy, rx, ry, rotation
  // Polygon/Bezier: points array
  shapeData: Record<string, any>;

  // Animation (keyframes for mask path)
  animated: boolean;
  keyframes: { time: number; shapeData: Record<string, any> }[];
}

export interface TrackMasks {
  trackItemId: string;
  masks: Mask[];
  compositeMaskEnabled: boolean;
}

interface IMaskStore {
  trackMasks: Record<string, TrackMasks>;
  selectedMaskId: string | null;
  editingMaskId: string | null;

  // Mask management
  addMask: (trackItemId: string, type: MaskType) => string;
  updateMask: (trackItemId: string, maskId: string, updates: Partial<Mask>) => void;
  deleteMask: (trackItemId: string, maskId: string) => void;
  duplicateMask: (trackItemId: string, maskId: string) => string;
  reorderMasks: (trackItemId: string, fromIndex: number, toIndex: number) => void;

  // Mask editing
  selectMask: (maskId: string | null) => void;
  startEditing: (maskId: string) => void;
  stopEditing: () => void;
  toggleMaskEnabled: (trackItemId: string, maskId: string) => void;
  toggleMaskInverted: (trackItemId: string, maskId: string) => void;

  // Shape editing
  updateShapeData: (trackItemId: string, maskId: string, shapeData: Record<string, any>) => void;
  addPoint: (trackItemId: string, maskId: string, point: Point | BezierPoint) => void;
  updatePoint: (trackItemId: string, maskId: string, pointIndex: number, point: Point | BezierPoint) => void;
  deletePoint: (trackItemId: string, maskId: string, pointIndex: number) => void;

  // Getters
  getMasks: (trackItemId: string) => Mask[];
  getMask: (trackItemId: string, maskId: string) => Mask | undefined;
  getSelectedMask: () => Mask | null;

  // SVG generation
  generateMaskSVG: (trackItemId: string, width: number, height: number) => string;
  generateMaskPath: (mask: Mask, width: number, height: number) => string;
}

function generateId(): string {
  return `mask_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

const defaultShapeData: Record<MaskType, Record<string, any>> = {
  rectangle: { x: 0.25, y: 0.25, width: 0.5, height: 0.5, rotation: 0, cornerRadius: 0 },
  ellipse: { cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.25, rotation: 0 },
  polygon: { points: [{ x: 0.5, y: 0.2 }, { x: 0.8, y: 0.8 }, { x: 0.2, y: 0.8 }] },
  bezier: {
    points: [
      { x: 0.25, y: 0.5, handleIn: { x: -0.1, y: 0 }, handleOut: { x: 0.1, y: 0 } },
      { x: 0.5, y: 0.25, handleIn: { x: -0.1, y: 0 }, handleOut: { x: 0.1, y: 0 } },
      { x: 0.75, y: 0.5, handleIn: { x: 0.1, y: 0 }, handleOut: { x: -0.1, y: 0 } },
      { x: 0.5, y: 0.75, handleIn: { x: 0.1, y: 0 }, handleOut: { x: -0.1, y: 0 } },
    ],
    closed: true,
  },
};

const useMaskStore = create<IMaskStore>((set, get) => ({
  trackMasks: {},
  selectedMaskId: null,
  editingMaskId: null,

  addMask: (trackItemId, type) => {
    const id = generateId();
    const mask: Mask = {
      id,
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} Mask`,
      type,
      mode: "add",
      enabled: true,
      inverted: false,
      feather: 0,
      opacity: 100,
      expansion: 0,
      shapeData: { ...defaultShapeData[type] },
      animated: false,
      keyframes: [],
    };

    set((state) => {
      const existing = state.trackMasks[trackItemId] || {
        trackItemId,
        masks: [],
        compositeMaskEnabled: true,
      };
      return {
        trackMasks: {
          ...state.trackMasks,
          [trackItemId]: {
            ...existing,
            masks: [...existing.masks, mask],
          },
        },
        selectedMaskId: id,
      };
    });

    return id;
  },

  updateMask: (trackItemId, maskId, updates) => {
    set((state) => {
      const existing = state.trackMasks[trackItemId];
      if (!existing) return state;
      return {
        trackMasks: {
          ...state.trackMasks,
          [trackItemId]: {
            ...existing,
            masks: existing.masks.map((m) =>
              m.id === maskId ? { ...m, ...updates } : m
            ),
          },
        },
      };
    });
  },

  deleteMask: (trackItemId, maskId) => {
    set((state) => {
      const existing = state.trackMasks[trackItemId];
      if (!existing) return state;
      return {
        trackMasks: {
          ...state.trackMasks,
          [trackItemId]: {
            ...existing,
            masks: existing.masks.filter((m) => m.id !== maskId),
          },
        },
        selectedMaskId: state.selectedMaskId === maskId ? null : state.selectedMaskId,
      };
    });
  },

  duplicateMask: (trackItemId, maskId) => {
    const mask = get().getMask(trackItemId, maskId);
    if (!mask) return "";

    const id = generateId();
    const newMask: Mask = {
      ...mask,
      id,
      name: `${mask.name} Copy`,
      shapeData: JSON.parse(JSON.stringify(mask.shapeData)),
    };

    set((state) => {
      const existing = state.trackMasks[trackItemId];
      if (!existing) return state;
      return {
        trackMasks: {
          ...state.trackMasks,
          [trackItemId]: {
            ...existing,
            masks: [...existing.masks, newMask],
          },
        },
      };
    });

    return id;
  },

  reorderMasks: (trackItemId, fromIndex, toIndex) => {
    set((state) => {
      const existing = state.trackMasks[trackItemId];
      if (!existing) return state;

      const masks = [...existing.masks];
      const [moved] = masks.splice(fromIndex, 1);
      masks.splice(toIndex, 0, moved);

      return {
        trackMasks: {
          ...state.trackMasks,
          [trackItemId]: { ...existing, masks },
        },
      };
    });
  },

  selectMask: (maskId) => {
    set({ selectedMaskId: maskId });
  },

  startEditing: (maskId) => {
    set({ editingMaskId: maskId, selectedMaskId: maskId });
  },

  stopEditing: () => {
    set({ editingMaskId: null });
  },

  toggleMaskEnabled: (trackItemId, maskId) => {
    const mask = get().getMask(trackItemId, maskId);
    if (mask) {
      get().updateMask(trackItemId, maskId, { enabled: !mask.enabled });
    }
  },

  toggleMaskInverted: (trackItemId, maskId) => {
    const mask = get().getMask(trackItemId, maskId);
    if (mask) {
      get().updateMask(trackItemId, maskId, { inverted: !mask.inverted });
    }
  },

  updateShapeData: (trackItemId, maskId, shapeData) => {
    get().updateMask(trackItemId, maskId, { shapeData });
  },

  addPoint: (trackItemId, maskId, point) => {
    const mask = get().getMask(trackItemId, maskId);
    if (!mask || (mask.type !== "polygon" && mask.type !== "bezier")) return;

    const points = [...(mask.shapeData.points || []), point];
    get().updateShapeData(trackItemId, maskId, { ...mask.shapeData, points });
  },

  updatePoint: (trackItemId, maskId, pointIndex, point) => {
    const mask = get().getMask(trackItemId, maskId);
    if (!mask) return;

    const points = [...(mask.shapeData.points || [])];
    points[pointIndex] = point;
    get().updateShapeData(trackItemId, maskId, { ...mask.shapeData, points });
  },

  deletePoint: (trackItemId, maskId, pointIndex) => {
    const mask = get().getMask(trackItemId, maskId);
    if (!mask || (mask.shapeData.points?.length || 0) <= 3) return;

    const points = mask.shapeData.points.filter((_: any, i: number) => i !== pointIndex);
    get().updateShapeData(trackItemId, maskId, { ...mask.shapeData, points });
  },

  getMasks: (trackItemId) => {
    return get().trackMasks[trackItemId]?.masks || [];
  },

  getMask: (trackItemId, maskId) => {
    return get().trackMasks[trackItemId]?.masks.find((m) => m.id === maskId);
  },

  getSelectedMask: () => {
    const { selectedMaskId, trackMasks } = get();
    if (!selectedMaskId) return null;

    for (const track of Object.values(trackMasks)) {
      const mask = track.masks.find((m) => m.id === selectedMaskId);
      if (mask) return mask;
    }
    return null;
  },

  generateMaskPath: (mask, width, height) => {
    const { shapeData, type } = mask;

    switch (type) {
      case "rectangle": {
        const x = shapeData.x * width;
        const y = shapeData.y * height;
        const w = shapeData.width * width;
        const h = shapeData.height * height;
        const r = (shapeData.cornerRadius || 0) * Math.min(w, h) / 2;
        if (r > 0) {
          return `M${x + r},${y} h${w - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${h - 2 * r} a${r},${r} 0 0 1 ${-r},${r} h${-(w - 2 * r)} a${r},${r} 0 0 1 ${-r},${-r} v${-(h - 2 * r)} a${r},${r} 0 0 1 ${r},${-r} Z`;
        }
        return `M${x},${y} h${w} v${h} h${-w} Z`;
      }

      case "ellipse": {
        const cx = shapeData.cx * width;
        const cy = shapeData.cy * height;
        const rx = shapeData.rx * width;
        const ry = shapeData.ry * height;
        return `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0 Z`;
      }

      case "polygon": {
        const points = shapeData.points as Point[];
        if (!points || points.length < 3) return "";
        return points
          .map((p, i) => `${i === 0 ? "M" : "L"}${p.x * width},${p.y * height}`)
          .join(" ") + " Z";
      }

      case "bezier": {
        const points = shapeData.points as BezierPoint[];
        if (!points || points.length < 2) return "";

        let path = `M${points[0].x * width},${points[0].y * height}`;

        for (let i = 1; i < points.length; i++) {
          const prev = points[i - 1];
          const curr = points[i];
          const cp1x = (prev.x + prev.handleOut.x) * width;
          const cp1y = (prev.y + prev.handleOut.y) * height;
          const cp2x = (curr.x + curr.handleIn.x) * width;
          const cp2y = (curr.y + curr.handleIn.y) * height;
          path += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${curr.x * width},${curr.y * height}`;
        }

        if (shapeData.closed) {
          const last = points[points.length - 1];
          const first = points[0];
          const cp1x = (last.x + last.handleOut.x) * width;
          const cp1y = (last.y + last.handleOut.y) * height;
          const cp2x = (first.x + first.handleIn.x) * width;
          const cp2y = (first.y + first.handleIn.y) * height;
          path += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${first.x * width},${first.y * height} Z`;
        }

        return path;
      }

      default:
        return "";
    }
  },

  generateMaskSVG: (trackItemId, width, height) => {
    const masks = get().getMasks(trackItemId).filter((m) => m.enabled);
    if (masks.length === 0) return "";

    const maskElements = masks
      .map((mask, index) => {
        const path = get().generateMaskPath(mask, width, height);
        const fill = mask.inverted ? "black" : "white";
        const filter = mask.feather > 0
          ? `filter="url(#feather-${mask.id})"`
          : "";

        return `
          ${mask.feather > 0 ? `
            <filter id="feather-${mask.id}">
              <feGaussianBlur stdDeviation="${mask.feather}" />
            </filter>
          ` : ""}
          <path d="${path}" fill="${fill}" fill-opacity="${mask.opacity / 100}" ${filter} />
        `;
      })
      .join("");

    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <defs>
          <mask id="composite-mask-${trackItemId}">
            <rect width="100%" height="100%" fill="black" />
            ${maskElements}
          </mask>
        </defs>
      </svg>
    `;
  },
}));

export default useMaskStore;
