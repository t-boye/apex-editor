import { create } from "zustand";

export interface EQBand {
  frequency: number; // Hz
  gain: number; // dB (-12 to +12)
  q: number; // Quality factor (0.1 to 10)
  type: "lowshelf" | "highshelf" | "peaking" | "lowpass" | "highpass";
}

export interface Compressor {
  enabled: boolean;
  threshold: number; // dB (-60 to 0)
  ratio: number; // 1:1 to 20:1
  attack: number; // ms (0 to 200)
  release: number; // ms (50 to 1000)
  knee: number; // dB (0 to 40)
  makeupGain: number; // dB (0 to 24)
}

export interface AudioTrackSettings {
  trackItemId: string;
  volume: number; // 0 to 100
  pan: number; // -100 (left) to +100 (right)
  muted: boolean;
  solo: boolean;
  eq: EQBand[];
  compressor: Compressor;
  reverb: {
    enabled: boolean;
    mix: number; // 0 to 100 (wet/dry)
    decay: number; // 0.1 to 10 seconds
    preDelay: number; // 0 to 100ms
  };
  delay: {
    enabled: boolean;
    time: number; // ms (0 to 2000)
    feedback: number; // 0 to 100
    mix: number; // 0 to 100
  };
  noiseGate: {
    enabled: boolean;
    threshold: number; // dB (-60 to 0)
    attack: number; // ms
    release: number; // ms
  };
}

interface IAudioMixStore {
  audioSettings: Record<string, AudioTrackSettings>;
  masterVolume: number;
  masterMuted: boolean;

  // Actions
  initAudioSettings: (trackItemId: string) => void;
  updateVolume: (trackItemId: string, volume: number) => void;
  updatePan: (trackItemId: string, pan: number) => void;
  toggleMute: (trackItemId: string) => void;
  toggleSolo: (trackItemId: string) => void;

  // EQ
  updateEQBand: (trackItemId: string, bandIndex: number, updates: Partial<EQBand>) => void;
  addEQBand: (trackItemId: string) => void;
  removeEQBand: (trackItemId: string, bandIndex: number) => void;
  resetEQ: (trackItemId: string) => void;

  // Compressor
  updateCompressor: (trackItemId: string, updates: Partial<Compressor>) => void;
  toggleCompressor: (trackItemId: string) => void;

  // Effects
  updateReverb: (trackItemId: string, updates: Partial<AudioTrackSettings["reverb"]>) => void;
  updateDelay: (trackItemId: string, updates: Partial<AudioTrackSettings["delay"]>) => void;
  updateNoiseGate: (trackItemId: string, updates: Partial<AudioTrackSettings["noiseGate"]>) => void;

  // Master
  setMasterVolume: (volume: number) => void;
  toggleMasterMute: () => void;

  // Getters
  getSettings: (trackItemId: string) => AudioTrackSettings | null;
  hasSettings: (trackItemId: string) => boolean;

  // Presets
  applyAudioPreset: (trackItemId: string, preset: "voice" | "music" | "sfx" | "podcast" | "film") => void;
}

const defaultEQBands: EQBand[] = [
  { frequency: 80, gain: 0, q: 1, type: "lowshelf" },
  { frequency: 250, gain: 0, q: 1, type: "peaking" },
  { frequency: 1000, gain: 0, q: 1, type: "peaking" },
  { frequency: 4000, gain: 0, q: 1, type: "peaking" },
  { frequency: 12000, gain: 0, q: 1, type: "highshelf" },
];

const defaultCompressor: Compressor = {
  enabled: false,
  threshold: -24,
  ratio: 4,
  attack: 10,
  release: 200,
  knee: 6,
  makeupGain: 0,
};

const defaultSettings: Omit<AudioTrackSettings, "trackItemId"> = {
  volume: 100,
  pan: 0,
  muted: false,
  solo: false,
  eq: defaultEQBands,
  compressor: defaultCompressor,
  reverb: {
    enabled: false,
    mix: 20,
    decay: 2,
    preDelay: 20,
  },
  delay: {
    enabled: false,
    time: 300,
    feedback: 30,
    mix: 25,
  },
  noiseGate: {
    enabled: false,
    threshold: -40,
    attack: 1,
    release: 50,
  },
};

const useAudioMixStore = create<IAudioMixStore>((set, get) => ({
  audioSettings: {},
  masterVolume: 100,
  masterMuted: false,

  initAudioSettings: (trackItemId) => {
    set((state) => {
      if (state.audioSettings[trackItemId]) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            trackItemId,
            ...defaultSettings,
          },
        },
      };
    });
  },

  updateVolume: (trackItemId, volume) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: { ...settings, volume },
        },
      };
    });
  },

  updatePan: (trackItemId, pan) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: { ...settings, pan },
        },
      };
    });
  },

  toggleMute: (trackItemId) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: { ...settings, muted: !settings.muted },
        },
      };
    });
  },

  toggleSolo: (trackItemId) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: { ...settings, solo: !settings.solo },
        },
      };
    });
  },

  updateEQBand: (trackItemId, bandIndex, updates) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      const eq = [...settings.eq];
      eq[bandIndex] = { ...eq[bandIndex], ...updates };
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: { ...settings, eq },
        },
      };
    });
  },

  addEQBand: (trackItemId) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings || settings.eq.length >= 8) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            eq: [...settings.eq, { frequency: 1000, gain: 0, q: 1, type: "peaking" }],
          },
        },
      };
    });
  },

  removeEQBand: (trackItemId, bandIndex) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings || settings.eq.length <= 1) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            eq: settings.eq.filter((_, i) => i !== bandIndex),
          },
        },
      };
    });
  },

  resetEQ: (trackItemId) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: { ...settings, eq: [...defaultEQBands] },
        },
      };
    });
  },

  updateCompressor: (trackItemId, updates) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            compressor: { ...settings.compressor, ...updates },
          },
        },
      };
    });
  },

  toggleCompressor: (trackItemId) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            compressor: { ...settings.compressor, enabled: !settings.compressor.enabled },
          },
        },
      };
    });
  },

  updateReverb: (trackItemId, updates) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            reverb: { ...settings.reverb, ...updates },
          },
        },
      };
    });
  },

  updateDelay: (trackItemId, updates) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            delay: { ...settings.delay, ...updates },
          },
        },
      };
    });
  },

  updateNoiseGate: (trackItemId, updates) => {
    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            noiseGate: { ...settings.noiseGate, ...updates },
          },
        },
      };
    });
  },

  setMasterVolume: (volume) => {
    set({ masterVolume: volume });
  },

  toggleMasterMute: () => {
    set((state) => ({ masterMuted: !state.masterMuted }));
  },

  getSettings: (trackItemId) => {
    return get().audioSettings[trackItemId] || null;
  },

  hasSettings: (trackItemId) => {
    return !!get().audioSettings[trackItemId];
  },

  applyAudioPreset: (trackItemId, preset) => {
    const presets: Record<string, Partial<AudioTrackSettings>> = {
      voice: {
        eq: [
          { frequency: 80, gain: -6, q: 1, type: "highpass" },
          { frequency: 200, gain: -3, q: 1, type: "peaking" },
          { frequency: 3000, gain: 3, q: 0.8, type: "peaking" },
          { frequency: 8000, gain: 2, q: 1, type: "highshelf" },
        ],
        compressor: {
          enabled: true,
          threshold: -18,
          ratio: 3,
          attack: 5,
          release: 100,
          knee: 6,
          makeupGain: 3,
        },
        noiseGate: {
          enabled: true,
          threshold: -45,
          attack: 1,
          release: 50,
        },
      },
      music: {
        eq: [
          { frequency: 60, gain: 2, q: 1, type: "lowshelf" },
          { frequency: 400, gain: -2, q: 1, type: "peaking" },
          { frequency: 2500, gain: 1, q: 0.7, type: "peaking" },
          { frequency: 10000, gain: 3, q: 1, type: "highshelf" },
        ],
        compressor: {
          enabled: false,
          threshold: -20,
          ratio: 2,
          attack: 20,
          release: 200,
          knee: 10,
          makeupGain: 2,
        },
      },
      sfx: {
        eq: [
          { frequency: 100, gain: 3, q: 0.8, type: "peaking" },
          { frequency: 1000, gain: 0, q: 1, type: "peaking" },
          { frequency: 5000, gain: 4, q: 0.7, type: "peaking" },
        ],
        compressor: {
          enabled: true,
          threshold: -12,
          ratio: 6,
          attack: 1,
          release: 50,
          knee: 3,
          makeupGain: 4,
        },
      },
      podcast: {
        eq: [
          { frequency: 100, gain: -4, q: 1, type: "highpass" },
          { frequency: 250, gain: -2, q: 1, type: "peaking" },
          { frequency: 2000, gain: 2, q: 0.8, type: "peaking" },
          { frequency: 6000, gain: 1, q: 1, type: "peaking" },
          { frequency: 12000, gain: -2, q: 1, type: "highshelf" },
        ],
        compressor: {
          enabled: true,
          threshold: -20,
          ratio: 4,
          attack: 3,
          release: 150,
          knee: 8,
          makeupGain: 4,
        },
        noiseGate: {
          enabled: true,
          threshold: -50,
          attack: 1,
          release: 100,
        },
      },
      film: {
        eq: [
          { frequency: 80, gain: 0, q: 1, type: "lowshelf" },
          { frequency: 300, gain: -1, q: 1, type: "peaking" },
          { frequency: 2000, gain: 1, q: 0.7, type: "peaking" },
          { frequency: 8000, gain: 0, q: 1, type: "highshelf" },
        ],
        compressor: {
          enabled: true,
          threshold: -24,
          ratio: 2.5,
          attack: 10,
          release: 200,
          knee: 12,
          makeupGain: 2,
        },
        reverb: {
          enabled: true,
          mix: 15,
          decay: 1.5,
          preDelay: 30,
        },
      },
    };

    set((state) => {
      const settings = state.audioSettings[trackItemId];
      if (!settings) return state;
      const preset_settings = presets[preset] || {};
      return {
        audioSettings: {
          ...state.audioSettings,
          [trackItemId]: {
            ...settings,
            ...preset_settings,
          },
        },
      };
    });
  },
}));

export default useAudioMixStore;
