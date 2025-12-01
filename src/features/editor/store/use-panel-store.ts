import { create } from "zustand";
import { persist } from "zustand/middleware";

export type PanelId =
  | "leftSidebar"
  | "rightSidebar"
  | "timeline"
  | "menuItem"
  | "controlItem";

interface PanelState {
  visible: boolean;
  size?: number;
}

interface PanelStore {
  panels: Record<PanelId, PanelState>;

  // Actions
  togglePanel: (panelId: PanelId) => void;
  showPanel: (panelId: PanelId) => void;
  hidePanel: (panelId: PanelId) => void;
  setPanelSize: (panelId: PanelId, size: number) => void;
  resetPanels: () => void;
  isPanelVisible: (panelId: PanelId) => boolean;
}

const defaultPanels: Record<PanelId, PanelState> = {
  leftSidebar: { visible: true },
  rightSidebar: { visible: true },
  timeline: { visible: true, size: 30 },
  menuItem: { visible: true },
  controlItem: { visible: true }
};

const usePanelStore = create<PanelStore>()(
  persist(
    (set, get) => ({
      panels: { ...defaultPanels },

      togglePanel: (panelId) => {
        set((state) => ({
          panels: {
            ...state.panels,
            [panelId]: {
              ...state.panels[panelId],
              visible: !state.panels[panelId].visible
            }
          }
        }));
      },

      showPanel: (panelId) => {
        set((state) => ({
          panels: {
            ...state.panels,
            [panelId]: {
              ...state.panels[panelId],
              visible: true
            }
          }
        }));
      },

      hidePanel: (panelId) => {
        set((state) => ({
          panels: {
            ...state.panels,
            [panelId]: {
              ...state.panels[panelId],
              visible: false
            }
          }
        }));
      },

      setPanelSize: (panelId, size) => {
        set((state) => ({
          panels: {
            ...state.panels,
            [panelId]: {
              ...state.panels[panelId],
              size
            }
          }
        }));
      },

      resetPanels: () => {
        set({ panels: { ...defaultPanels } });
      },

      isPanelVisible: (panelId) => {
        return get().panels[panelId]?.visible ?? true;
      }
    }),
    {
      name: "apex-editor-panels"
    }
  )
);

export default usePanelStore;
