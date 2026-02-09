import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSessionStore } from '../store/useSessionStore';
import AudioRecordingService from './AudioRecordingService'; // Still needed? Maybe not directly, but good to keep if we ever need to force stop
import BackgroundSamplingService from './BackgroundSamplingService';
import StorageService from './StorageService';
import { SleepSession } from '../types/storage';
import { RecordingStatus } from '../types/audio';

const CURRENT_SESSION_ID_KEY = '@current_session_id';
const START_TIME_KEY = '@current_session_start_time';

class SleepSessionManager {
    private durationTimer: NodeJS.Timeout | null = null;

    async startSession(): Promise<void> {
        try {
            const sessionId = Date.now().toString(); // Simple ID generation
            const startTime = Date.now();

            // Persist active state for crash recovery
            await AsyncStorage.multiSet([
                [CURRENT_SESSION_ID_KEY, sessionId],
                [START_TIME_KEY, startTime.toString()],
            ]);

            // Update Store
            useSessionStore.getState().startSession(sessionId);

            // Start Background Sampling (instead of continuous recording)
            BackgroundSamplingService.start();

            // Start Duration Timer
            this.startDurationTimer();

        } catch (error) {
            console.error('Failed to start session:', error);
            // Rollback?
            await this.clearActiveState();
            useSessionStore.getState().reset();
            throw error;
        }
    }

    async stopSession(): Promise<SleepSession | null> {
        try {
            const { currentSessionId, startTime, maxSnoringScore = 0, snoringCount = 0 } = useSessionStore.getState();

            // Stop Background Sampling
            BackgroundSamplingService.stop();

            // Update Store
            useSessionStore.getState().stopSession();
            this.stopDurationTimer();

            // Calculate final data
            const endTime = Date.now();
            const actualStartTime = startTime || parseInt((await AsyncStorage.getItem(START_TIME_KEY)) || '0');
            const duration = Math.floor((endTime - actualStartTime) / 1000);

            if (!currentSessionId) return null;

            const session: SleepSession = {
                id: currentSessionId,
                startTime: actualStartTime,
                endTime,
                duration,
                snoringScore: 0, // TODO: Calculate score
                eventCount: snoringCount, // From store
                status: 'completed',
            };

            // Save to Storage
            await StorageService.saveSession(session);

            // Clear active state
            await this.clearActiveState();

            useSessionStore.getState().setStatus('completed');

            return session;

        } catch (error) {
            console.error('Failed to stop session:', error);
            throw error;
        }
    }

    private startDurationTimer() {
        this.stopDurationTimer();
        this.durationTimer = setInterval(() => {
            const { startTime } = useSessionStore.getState();
            if (startTime) {
                const seconds = Math.floor((Date.now() - startTime) / 1000);
                useSessionStore.getState().setDuration(seconds);
            }
        }, 1000);
    }

    private stopDurationTimer() {
        if (this.durationTimer) {
            clearInterval(this.durationTimer);
            this.durationTimer = null;
        }
    }

    private async clearActiveState() {
        await AsyncStorage.multiRemove([CURRENT_SESSION_ID_KEY, START_TIME_KEY]);
    }

    // Crash Recovery
    async recoverSession(): Promise<void> {
        try {
            const sessionId = await AsyncStorage.getItem(CURRENT_SESSION_ID_KEY);
            const startTimeStr = await AsyncStorage.getItem(START_TIME_KEY);

            if (sessionId && startTimeStr) {
                const startTime = parseInt(startTimeStr);
                // Restore store state
                useSessionStore.setState({
                    currentSessionId: sessionId,
                    status: 'recording',
                    startTime,
                    isAudioActive: true, // We assume it was
                });

                // Restart timer
                this.startDurationTimer();

                // Note: AudioService might need to be re-initialized or checked if it's still running
                // In Expo, if app killed, audio stopped. We might need to restart it or just finalize the session.
                // For now, we will assume we let the user "Resume" which means asking AudioService to start again.
            }
        } catch (error) {
            console.error('Failed to recover session', error);
        }
    }
}

export default new SleepSessionManager();
