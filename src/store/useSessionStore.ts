import { create } from 'zustand';

interface SessionState {
    currentSessionId: string | null;
    status: 'idle' | 'recording' | 'processing' | 'completed';
    startTime: number | null;
    duration: number; // in seconds
    isAudioActive: boolean;
    snoringCount: number;
    maxSnoringScore: number;
    analysisStatus: 'normal' | 'too_quiet' | 'snoring';

    // Actions
    startSession: (sessionId: string) => void;
    stopSession: () => void;
    setDuration: (duration: number) => void;
    setStatus: (status: SessionState['status']) => void;
    setAudioActive: (isActive: boolean) => void;
    setAnalysisStatus: (status: SessionState['analysisStatus']) => void;
    incrementSnoringCount: () => void;
    reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
    currentSessionId: null,
    status: 'idle',
    startTime: null,
    duration: 0,
    isAudioActive: false,
    snoringCount: 0,
    maxSnoringScore: 0,
    analysisStatus: 'normal',

    startSession: (sessionId) => set({
        currentSessionId: sessionId,
        status: 'recording',
        startTime: Date.now(),
        duration: 0,
        isAudioActive: true,
        snoringCount: 0,
        maxSnoringScore: 0,
    }),

    stopSession: () => set({
        status: 'processing',
        isAudioActive: false,
    }),

    setDuration: (duration) => set({ duration }),

    setStatus: (status) => set({ status }),

    setAudioActive: (isActive) => set({ isAudioActive: isActive }),

    setAnalysisStatus: (status) => set({ analysisStatus: status }),

    incrementSnoringCount: () => set((state) => ({ snoringCount: state.snoringCount + 1 })),

    reset: () => set({
        currentSessionId: null,
        status: 'idle',
        startTime: null,
        duration: 0,
        isAudioActive: false,
        snoringCount: 0,
    }),
}));
