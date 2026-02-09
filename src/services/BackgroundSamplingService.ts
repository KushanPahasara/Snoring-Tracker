import * as FileSystem from 'expo-file-system';
import AudioRecordingService from './AudioRecordingService';
import SnoringDetector from './SnoringDetector';
import StorageService from './StorageService';
import { useSessionStore } from '../store/useSessionStore';

const SAMPLING_INTERVAL = 10 * 1000; // 10 seconds for testing (was 3 mins)
const SAMPLE_DURATION = 5 * 1000; // 5 seconds for testing (was 15s)

class BackgroundSamplingService {
    private timer: NodeJS.Timeout | null = null;
    private isSampling = false;

    start() {
        if (this.timer) return;
        console.log('[SamplingService] Starting service');
        // Start first sample immediately for testing
        this.recordAndAnalyze();
        this.scheduleNextSample();
    }

    stop() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
        this.isSampling = false;
        // Ensure recording is stopped if we were in the middle
        AudioRecordingService.stopRecording().catch(() => { });
        console.log('[SamplingService] Stopped service');
    }

    private scheduleNextSample() {
        this.timer = setTimeout(async () => {
            await this.recordAndAnalyze();
            if (this.timer) {
                this.scheduleNextSample(); // Schedule next only if not stopped
            }
        }, SAMPLING_INTERVAL);
    }

    private async recordAndAnalyze() {
        if (this.isSampling) return;
        this.isSampling = true;

        try {
            console.log('[SamplingService] Starting sample');
            await AudioRecordingService.startRecording();

            // Wait for sample duration
            await new Promise(resolve => setTimeout(resolve, SAMPLE_DURATION));

            const result = await AudioRecordingService.stopRecording();

            if (result?.uri) {
                console.log('[SamplingService] Analyzing sample', result.uri);
                const analysis = await SnoringDetector.analyze(result.uri);

                if (analysis.isSnoring) {
                    useSessionStore.getState().setAnalysisStatus('snoring');
                    const { currentSessionId } = useSessionStore.getState();
                    if (currentSessionId) {
                        const event = {
                            id: Date.now().toString(),
                            sessionId: currentSessionId,
                            timestamp: Date.now(),
                            intensity: analysis.intensity,
                            duration: SAMPLE_DURATION / 1000,
                            confidence: analysis.confidence,
                            label: analysis.label,
                        };
                        await StorageService.saveSnoringEvent(event);
                        useSessionStore.getState().incrementSnoringCount();
                        console.log(`[SamplingService] ${analysis.label} detected and saved`);
                    } else {
                        console.warn(`[SamplingService] ${analysis.label} detected but no active session`);
                    }
                } else if (analysis.label === 'talking') {
                    console.log('[SamplingService] Talking detected, ignoring event');
                    useSessionStore.getState().setAnalysisStatus('normal');
                } else if (analysis.intensity < 0.1) {
                    useSessionStore.getState().setAnalysisStatus('too_quiet');
                    console.log('[SamplingService] Audio too quiet');
                } else {
                    useSessionStore.getState().setAnalysisStatus('normal');
                    console.log('[SamplingService] No snoring detected (Noise)');
                }

                // Cleanup
                try {
                    await FileSystem.deleteAsync(result.uri, { idempotent: true });
                } catch (e) {
                    console.warn('[SamplingService] Failed to delete file', e);
                }
            }

        } catch (error) {
            console.error('[SamplingService] Sampling failed', error);
        } finally {
            this.isSampling = false;
        }
    }
}

export default new BackgroundSamplingService();
