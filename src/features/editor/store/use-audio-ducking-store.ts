import { create } from "zustand";

/**
 * Audio Ducking System
 * Automatically reduces the volume of one track (e.g., music) when
 * another track (e.g., dialogue) is playing.
 */

export interface DuckingRule {
  id: string;
  name: string;
  enabled: boolean;

  // Source track (the one that triggers ducking, e.g., dialogue)
  sourceTrackId: string;

  // Target track (the one that gets ducked, e.g., music)
  targetTrackId: string;

  // Ducking parameters
  threshold: number; // dB level that triggers ducking (-60 to 0)
  duckAmount: number; // How much to reduce volume (0-100%)
  attackTime: number; // ms to reach ducked level (1-500)
  holdTime: number; // ms to hold after source drops below threshold (0-2000)
  releaseTime: number; // ms to return to normal (50-2000)

  // Advanced
  lookAhead: number; // ms to anticipate source (0-100)
  range: number; // Minimum level the target can reach (0-100%)
}

export interface DuckingState {
  isActive: boolean;
  currentGain: number; // 0-1
  phase: "idle" | "attack" | "hold" | "release";
}

interface IAudioDuckingStore {
  rules: DuckingRule[];
  duckingStates: Record<string, DuckingState>;
  globalEnabled: boolean;

  // Rule management
  addRule: (rule: Omit<DuckingRule, "id">) => string;
  updateRule: (ruleId: string, updates: Partial<DuckingRule>) => void;
  deleteRule: (ruleId: string) => void;
  toggleRule: (ruleId: string) => void;

  // Global control
  setGlobalEnabled: (enabled: boolean) => void;

  // State tracking
  updateDuckingState: (ruleId: string, state: Partial<DuckingState>) => void;

  // Getters
  getRule: (ruleId: string) => DuckingRule | undefined;
  getRulesForTarget: (trackId: string) => DuckingRule[];
  getRulesForSource: (trackId: string) => DuckingRule[];
  getTargetGain: (trackId: string) => number;

  // Presets
  createDialogueMusicRule: (dialogueTrackId: string, musicTrackId: string) => string;
  createVoiceOverRule: (voTrackId: string, targetTrackId: string) => string;
}

function generateId(): string {
  return `duck_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

const useAudioDuckingStore = create<IAudioDuckingStore>((set, get) => ({
  rules: [],
  duckingStates: {},
  globalEnabled: true,

  addRule: (rule) => {
    const id = generateId();
    set((state) => ({
      rules: [...state.rules, { ...rule, id }],
      duckingStates: {
        ...state.duckingStates,
        [id]: { isActive: false, currentGain: 1, phase: "idle" },
      },
    }));
    return id;
  },

  updateRule: (ruleId, updates) => {
    set((state) => ({
      rules: state.rules.map((r) =>
        r.id === ruleId ? { ...r, ...updates } : r
      ),
    }));
  },

  deleteRule: (ruleId) => {
    set((state) => {
      const { [ruleId]: _, ...remainingStates } = state.duckingStates;
      return {
        rules: state.rules.filter((r) => r.id !== ruleId),
        duckingStates: remainingStates,
      };
    });
  },

  toggleRule: (ruleId) => {
    set((state) => ({
      rules: state.rules.map((r) =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  },

  setGlobalEnabled: (enabled) => {
    set({ globalEnabled: enabled });
  },

  updateDuckingState: (ruleId, stateUpdate) => {
    set((state) => ({
      duckingStates: {
        ...state.duckingStates,
        [ruleId]: {
          ...state.duckingStates[ruleId],
          ...stateUpdate,
        },
      },
    }));
  },

  getRule: (ruleId) => {
    return get().rules.find((r) => r.id === ruleId);
  },

  getRulesForTarget: (trackId) => {
    return get().rules.filter((r) => r.targetTrackId === trackId);
  },

  getRulesForSource: (trackId) => {
    return get().rules.filter((r) => r.sourceTrackId === trackId);
  },

  getTargetGain: (trackId) => {
    const { rules, duckingStates, globalEnabled } = get();

    if (!globalEnabled) return 1;

    // Find all rules that target this track
    const targetRules = rules.filter(
      (r) => r.targetTrackId === trackId && r.enabled
    );

    if (targetRules.length === 0) return 1;

    // Calculate combined gain (multiply all ducking gains)
    let combinedGain = 1;
    for (const rule of targetRules) {
      const state = duckingStates[rule.id];
      if (state) {
        combinedGain *= state.currentGain;
      }
    }

    return combinedGain;
  },

  createDialogueMusicRule: (dialogueTrackId, musicTrackId) => {
    return get().addRule({
      name: "Dialogue → Music Duck",
      enabled: true,
      sourceTrackId: dialogueTrackId,
      targetTrackId: musicTrackId,
      threshold: -30, // Fairly sensitive
      duckAmount: 70, // Duck to 30%
      attackTime: 50, // Fast attack
      holdTime: 200, // Short hold
      releaseTime: 500, // Smooth release
      lookAhead: 20,
      range: 20, // Minimum 20%
    });
  },

  createVoiceOverRule: (voTrackId, targetTrackId) => {
    return get().addRule({
      name: "Voice-Over Duck",
      enabled: true,
      sourceTrackId: voTrackId,
      targetTrackId: targetTrackId,
      threshold: -35,
      duckAmount: 80, // Duck to 20%
      attackTime: 30, // Very fast
      holdTime: 100,
      releaseTime: 300,
      lookAhead: 30,
      range: 15,
    });
  },
}));

// Audio Ducking Processor - processes audio levels and updates ducking states
export class AudioDuckingProcessor {
  private audioContext: AudioContext | null = null;
  private analyzers: Map<string, AnalyserNode> = new Map();
  private processingInterval: number | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      this.audioContext = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
    }
  }

  start() {
    if (this.processingInterval) return;

    this.processingInterval = window.setInterval(() => {
      this.processFrame();
    }, 10); // Process every 10ms for smooth ducking
  }

  stop() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }
  }

  connectSource(trackId: string, sourceNode: AudioNode) {
    if (!this.audioContext) return;

    const analyzer = this.audioContext.createAnalyser();
    analyzer.fftSize = 256;
    sourceNode.connect(analyzer);
    this.analyzers.set(trackId, analyzer);
  }

  disconnectSource(trackId: string) {
    this.analyzers.delete(trackId);
  }

  private getLevel(trackId: string): number {
    const analyzer = this.analyzers.get(trackId);
    if (!analyzer) return -Infinity;

    const data = new Float32Array(analyzer.fftSize);
    analyzer.getFloatTimeDomainData(data);

    // Calculate RMS level
    let sum = 0;
    for (const sample of data) {
      sum += sample * sample;
    }
    const rms = Math.sqrt(sum / data.length);

    // Convert to dB
    return 20 * Math.log10(rms + 0.0001);
  }

  private processFrame() {
    const store = useAudioDuckingStore.getState();
    const { rules, duckingStates, globalEnabled } = store;

    if (!globalEnabled) return;

    for (const rule of rules) {
      if (!rule.enabled) continue;

      const sourceLevel = this.getLevel(rule.sourceTrackId);
      const currentState = duckingStates[rule.id] || {
        isActive: false,
        currentGain: 1,
        phase: "idle" as const,
      };

      // Calculate target gain
      let targetGain = 1;
      let newPhase = currentState.phase;

      if (sourceLevel > rule.threshold) {
        // Source is above threshold - duck
        targetGain = (100 - rule.duckAmount) / 100;
        targetGain = Math.max(targetGain, rule.range / 100);
        newPhase = currentState.phase === "idle" ? "attack" : currentState.phase;
      } else {
        // Source is below threshold
        newPhase = currentState.isActive ? "release" : "idle";
        targetGain = 1;
      }

      // Apply envelope (attack/release)
      const frameTime = 10; // ms
      let newGain = currentState.currentGain;

      if (newPhase === "attack") {
        const attackRate = 1 / (rule.attackTime / frameTime);
        newGain = currentState.currentGain - attackRate * (currentState.currentGain - targetGain);
        if (newGain <= targetGain) {
          newGain = targetGain;
          newPhase = "hold";
        }
      } else if (newPhase === "release") {
        const releaseRate = 1 / (rule.releaseTime / frameTime);
        newGain = currentState.currentGain + releaseRate * (1 - currentState.currentGain);
        if (newGain >= 0.99) {
          newGain = 1;
          newPhase = "idle";
        }
      }

      store.updateDuckingState(rule.id, {
        isActive: sourceLevel > rule.threshold,
        currentGain: newGain,
        phase: newPhase,
      });
    }
  }
}

export default useAudioDuckingStore;
