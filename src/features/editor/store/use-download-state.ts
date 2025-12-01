import { IDesign } from "@designcombo/types";
import { create } from "zustand";

interface Output {
  url: string;
  type: string;
}

export type ExportFormat = "mp4" | "webm" | "gif" | "json";
export type ExportResolution = "480p" | "720p" | "1080p" | "4k";
export type ExportQuality = "low" | "medium" | "high" | "ultra";

export const RESOLUTION_MAP: Record<ExportResolution, { scale: number; label: string }> = {
  "480p": { scale: 0.5, label: "480p (SD)" },
  "720p": { scale: 0.75, label: "720p (HD)" },
  "1080p": { scale: 1, label: "1080p (Full HD)" },
  "4k": { scale: 2, label: "4K (Ultra HD)" }
};

export const QUALITY_MAP: Record<ExportQuality, { crf: number; label: string }> = {
  low: { crf: 35, label: "Low (Smaller file)" },
  medium: { crf: 28, label: "Medium (Balanced)" },
  high: { crf: 20, label: "High (Better quality)" },
  ultra: { crf: 15, label: "Ultra (Best quality)" }
};

export const FPS_OPTIONS = [24, 30, 60] as const;
export type ExportFps = typeof FPS_OPTIONS[number];

interface DownloadState {
  projectId: string;
  exporting: boolean;
  exportType: ExportFormat;
  exportResolution: ExportResolution;
  exportQuality: ExportQuality;
  exportFps: ExportFps;
  progress: number;
  output?: Output;
  payload?: IDesign;
  displayProgressModal: boolean;
  actions: {
    setProjectId: (projectId: string) => void;
    setExporting: (exporting: boolean) => void;
    setExportType: (exportType: ExportFormat) => void;
    setExportResolution: (resolution: ExportResolution) => void;
    setExportQuality: (quality: ExportQuality) => void;
    setExportFps: (fps: ExportFps) => void;
    setProgress: (progress: number) => void;
    setState: (state: Partial<DownloadState>) => void;
    setOutput: (output: Output) => void;
    startExport: () => void;
    setDisplayProgressModal: (displayProgressModal: boolean) => void;
  };
}

export const useDownloadState = create<DownloadState>((set, get) => ({
  projectId: "",
  exporting: false,
  exportType: "mp4",
  exportResolution: "1080p",
  exportQuality: "high",
  exportFps: 30,
  progress: 0,
  displayProgressModal: false,
  actions: {
    setProjectId: (projectId) => set({ projectId }),
    setExporting: (exporting) => set({ exporting }),
    setExportType: (exportType) => set({ exportType }),
    setExportResolution: (exportResolution) => set({ exportResolution }),
    setExportQuality: (exportQuality) => set({ exportQuality }),
    setExportFps: (exportFps) => set({ exportFps }),
    setProgress: (progress) => set({ progress }),
    setState: (state) => set({ ...state }),
    setOutput: (output) => set({ output }),
    setDisplayProgressModal: (displayProgressModal) =>
      set({ displayProgressModal }),
    startExport: async () => {
      try {
        set({ exporting: true, displayProgressModal: true });

        const { payload, exportResolution, exportQuality, exportFps, exportType } = get();

        if (!payload) throw new Error("Payload is not defined");

        // Get resolution scale
        const resolutionScale = RESOLUTION_MAP[exportResolution].scale;
        const quality = QUALITY_MAP[exportQuality].crf;

        // Calculate scaled size
        const scaledSize = {
          width: Math.round((payload.size?.width || 1920) * resolutionScale),
          height: Math.round((payload.size?.height || 1080) * resolutionScale)
        };

        const response = await fetch(`/api/render`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            design: payload,
            options: {
              fps: exportFps,
              size: scaledSize,
              format: exportType,
              crf: quality,
              resolution: exportResolution
            }
          })
        });

        if (!response.ok) throw new Error("Failed to submit export request.");

        const jobInfo = await response.json();
        const jobId = jobInfo.render.id;

        const checkStatus = async () => {
          const statusResponse = await fetch(`/api/render/${jobId}`, {
            headers: {
              "Content-Type": "application/json"
            }
          });

          if (!statusResponse.ok)
            throw new Error("Failed to fetch export status.");

          const statusInfo = await statusResponse.json();
          const { status, progress, presigned_url: url } = statusInfo.render;

          set({ progress });

          if (status === "COMPLETED") {
            set({ exporting: false, output: { url, type: get().exportType } });
          } else if (status === "PROCESSING" || status === "PENDING") {
            setTimeout(checkStatus, 2500);
          }
        };

        checkStatus();
      } catch (error) {
        console.error(error);
        set({ exporting: false });
      }
    }
  }
}));
