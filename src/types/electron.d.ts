interface ElectronAPI {
  openFileDialog: (options?: {
    filters?: { name: string; extensions: string[] }[];
  }) => Promise<{
    canceled: boolean;
    filePaths: string[];
  }>;
  saveFileDialog: (options?: {
    defaultPath?: string;
    filters?: { name: string; extensions: string[] }[];
  }) => Promise<{
    canceled: boolean;
    filePath?: string;
  }>;
  getAppPath: () => Promise<string>;
  platform: string;
  isElectron: boolean;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
