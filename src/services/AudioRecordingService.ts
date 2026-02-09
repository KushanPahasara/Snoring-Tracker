import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import {
    AudioServiceError,
    PermissionStatus,
    RecordingResult,
    RecordingStatus as AppRecordingStatus,
} from '../types/audio';

class AudioRecordingService {
    private recording: Audio.Recording | null = null;
    private isRecording: boolean = false;

    async requestPermission(): Promise<boolean> {
        try {
            const response = await Audio.requestPermissionsAsync();
            return response.status === 'granted';
        } catch (error) {
            console.error('Error requesting permissions:', error);
            throw this.createError('PERMISSION_REQUEST_FAILED', 'Failed to request permissions', error);
        }
    }

    async getPermissionStatus(): Promise<PermissionStatus> {
        try {
            const response = await Audio.getPermissionsAsync();
            if (response.status === 'granted') return 'granted';
            if (response.status === 'denied') return 'denied';
            return 'undetermined';
        } catch (error) {
            console.error('Error getting permission status:', error);
            return 'undetermined';
        }
    }

    async startRecording(
        onStatusUpdate?: (status: AppRecordingStatus) => void
    ): Promise<void> {
        try {
            if (this.isRecording) {
                throw this.createError('ALREADY_RECORDING', 'A recording is already in progress');
            }

            const permission = await this.getPermissionStatus();
            if (permission !== 'granted') {
                const granted = await this.requestPermission();
                if (!granted) {
                    throw this.createError('PERMISSION_DENIED', 'Microphone permission denied');
                }
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
                interruptionModeIOS: InterruptionModeIOS.DoNotMix,
                shouldDuckAndroid: true,
                interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
                playThroughEarpieceAndroid: false,
                staysActiveInBackground: true,
            });

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );

            this.recording = recording;
            this.isRecording = true;

            if (onStatusUpdate) {
                onStatusUpdate(AppRecordingStatus.Recording);
            }

            console.log('Recording started');

        } catch (error) {
            this.isRecording = false;
            this.recording = null;
            if (this.isCustomError(error)) {
                throw error;
            }
            console.error('Failed to start recording:', error);
            throw this.createError('START_RECORDING_FAILED', 'Failed to start recording', error);
        }
    }

    async stopRecording(): Promise<RecordingResult | null> {
        try {
            if (!this.recording) {
                return null; // Or throw error? adhering to "stops and unloads"
            }

            await this.recording.stopAndUnloadAsync();
            const uri = this.recording.getURI();
            const status = await this.recording.getStatusAsync() as any;

            const durationMillis = status.isLoaded ? status.durationMillis : 0;

            this.recording = null;
            this.isRecording = false;

            console.log('Recording stopped at URI:', uri);

            if (!uri) return null;

            return {
                uri,
                durationMillis,
            };

        } catch (error) {
            console.error('Failed to stop recording:', error);
            throw this.createError('STOP_RECORDING_FAILED', 'Failed to stop recording', error);
        }
    }

    private createError(code: string, message: string, originalError?: any): AudioServiceError {
        return { code, message, originalError };
    }

    private isCustomError(error: any): error is AudioServiceError {
        return error && typeof error.code === 'string' && typeof error.message === 'string';
    }
}

export default new AudioRecordingService();
