import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { useSessionStore } from '../store/useSessionStore';

const BACKGROUND_FETCH_TASK = 'snoring-tracker-keep-alive';

TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
    try {
        const { status, currentSessionId } = useSessionStore.getState();
        console.log(`[BackgroundFetch] Task running. Session: ${currentSessionId}, Status: ${status}`);

        // In a real scenario, we might check if sampling service is stuck or needs restart
        // For now, we just return NewData to signal we ran successfully
        return BackgroundFetch.BackgroundFetchResult.NewData;
    } catch (error) {
        console.error('[BackgroundFetch] Failed:', error);
        return BackgroundFetch.BackgroundFetchResult.Failed;
    }
});

export async function registerBackgroundFetchAsync() {
    return BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 60 * 15, // 15 minutes
        stopOnTerminate: false, // Continue even if app is terminated (on Android)
        startOnBoot: true, // Restart on boot (Android)
    });
}

export async function unregisterBackgroundFetchAsync() {
    return BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
}
