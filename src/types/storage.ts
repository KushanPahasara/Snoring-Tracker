
export interface SleepSession {
    id: string;
    startTime: number;
    endTime?: number;
    duration: number; // in seconds
    snoringScore: number; // 0-100
    eventCount: number;
    status: 'recording' | 'processing' | 'completed' | 'interrupted';
}

export interface SnoringEvent {
    id: string;
    sessionId: string;
    timestamp: number;
    intensity: number; // 0-1 (amplitude)
    duration: number; // in seconds
    confidence: number; // 0-1
    label?: 'snoring' | 'talking' | 'noise';
}

export interface SessionInsight {
    id: string;
    sessionId: string;
    text: string;
    generatedAt: number;
    type: 'frequency' | 'intensity' | 'trend' | 'general';
}
