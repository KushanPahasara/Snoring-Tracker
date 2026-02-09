import { Audio } from 'expo-av';

export enum RecordingStatus {
    Idle = 'idle',
    Recording = 'recording',
    Paused = 'paused',
    Stopped = 'stopped',
}

export interface RecordingResult {
    uri: string;
    durationMillis: number;
}

export interface AudioServiceError {
    code: string;
    message: string;
    originalError?: any;
}

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

export interface AudioRecordingServiceConfig {
    sampleRate?: number;
    channels?: number;
    bitRate?: number;
}
