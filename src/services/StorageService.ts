import AsyncStorage from '@react-native-async-storage/async-storage';
import { SleepSession, SnoringEvent, SessionInsight } from '../types/storage';

const SESSIONS_INDEX_KEY = '@sessions_index'; // List of all session IDs
const SESSION_PREFIX = '@session_';
const EVENTS_PREFIX = '@events_';
const INSIGHTS_PREFIX = '@insights_';

class StorageService {
    // In-memory cache for active session data to reduce writes
    private activeSessionCache: SleepSession | null = null;
    private activeEventsCache: SnoringEvent[] = [];

    // --- Sessions ---

    async saveSession(session: SleepSession): Promise<void> {
        try {
            // Update cache if this is the active session
            if (this.activeSessionCache?.id === session.id) {
                this.activeSessionCache = session;
            }

            await AsyncStorage.setItem(
                `${SESSION_PREFIX}${session.id}`,
                JSON.stringify(session)
            );

            // precise index management: only add if not exists
            const index = await this.getSessionIndex();
            if (!index.includes(session.id)) {
                const newIndex = [session.id, ...index]; // Prepend for most recent first
                await AsyncStorage.setItem(SESSIONS_INDEX_KEY, JSON.stringify(newIndex));
            }
        } catch (error) {
            console.error('Failed to save session:', error);
            throw error;
        }
    }

    async getSession(id: string): Promise<SleepSession | null> {
        try {
            if (this.activeSessionCache?.id === id) {
                return this.activeSessionCache;
            }
            const json = await AsyncStorage.getItem(`${SESSION_PREFIX}${id}`);
            return json ? JSON.parse(json) : null;
        } catch (error) {
            console.error('Failed to get session:', error);
            return null;
        }
    }

    async getAllSessions(limit: number = 20, offset: number = 0): Promise<SleepSession[]> {
        try {
            const index = await this.getSessionIndex();
            const pageIds = index.slice(offset, offset + limit);

            const sessions = await Promise.all(
                pageIds.map(async (id) => {
                    const session = await this.getSession(id);
                    return session;
                })
            );

            return sessions.filter((s): s is SleepSession => s !== null);
        } catch (error) {
            console.error('Failed to get all sessions:', error);
            return [];
        }
    }

    async deleteSession(id: string): Promise<void> {
        try {
            // Remove from index
            const index = await this.getSessionIndex();
            const newIndex = index.filter((sid) => sid !== id);
            await AsyncStorage.setItem(SESSIONS_INDEX_KEY, JSON.stringify(newIndex));

            // Remove data
            await AsyncStorage.multiRemove([
                `${SESSION_PREFIX}${id}`,
                `${EVENTS_PREFIX}${id}`,
                `${INSIGHTS_PREFIX}${id}`,
            ]);

            if (this.activeSessionCache?.id === id) {
                this.activeSessionCache = null;
                this.activeEventsCache = [];
            }

        } catch (error) {
            console.error('Failed to delete session:', error);
            throw error;
        }
    }

    // --- Events ---

    async saveSnoringEvent(event: SnoringEvent): Promise<void> {
        try {
            // optimistically update cache if valid
            if (this.activeSessionCache?.id === event.sessionId) {
                this.activeEventsCache.push(event);
            }

            // We append to the existing list for this session
            // For performance, in a real app we might store these in chunks or separate files
            // Here we'll read-modify-write for simplicity but use the specific key
            const key = `${EVENTS_PREFIX}${event.sessionId}`;
            const existingJson = await AsyncStorage.getItem(key);
            const events: SnoringEvent[] = existingJson ? JSON.parse(existingJson) : [];
            events.push(event);
            await AsyncStorage.setItem(key, JSON.stringify(events));
        } catch (error) {
            console.error('Failed to save event:', error);
            throw error;
        }
    }

    async getEventsBySession(sessionId: string): Promise<SnoringEvent[]> {
        try {
            if (this.activeSessionCache?.id === sessionId && this.activeEventsCache.length > 0) {
                // Attempt to merge or return cache? 
                // For simplicity, let's trust the Persistent storage as source of truth unless we are strictly offline-first
                // But since we write-through, reading from storage is safe. 
                // Actually, if we want to use cache for speed:
                // return this.activeEventsCache; 
                // Let's stick to storage for reliability in this MVP
            }
            const json = await AsyncStorage.getItem(`${EVENTS_PREFIX}${sessionId}`);
            return json ? JSON.parse(json) : [];
        } catch (error) {
            console.error('Failed to get events:', error);
            return [];
        }
    }

    // --- Insights ---

    async saveInsight(insight: SessionInsight): Promise<void> {
        try {
            const key = `${INSIGHTS_PREFIX}${insight.sessionId}`;
            const existingJson = await AsyncStorage.getItem(key);
            const insights: SessionInsight[] = existingJson ? JSON.parse(existingJson) : [];
            insights.push(insight);
            await AsyncStorage.setItem(key, JSON.stringify(insights));
        } catch (error) {
            console.error('Failed to save insight:', error);
            throw error;
        }
    }

    async getInsightsBySession(sessionId: string): Promise<SessionInsight[]> {
        try {
            const json = await AsyncStorage.getItem(`${INSIGHTS_PREFIX}${sessionId}`);
            return json ? JSON.parse(json) : [];
        } catch (error) {
            console.error('Failed to get insights:', error);
            return [];
        }
    }

    // --- Private Helpers ---

    private async getSessionIndex(): Promise<string[]> {
        try {
            const json = await AsyncStorage.getItem(SESSIONS_INDEX_KEY);
            return json ? JSON.parse(json) : [];
        } catch (error) {
            return [];
        }
    }

    async clearAllData(): Promise<void> {
        try {
            await AsyncStorage.clear();
            this.activeSessionCache = null;
            this.activeEventsCache = [];
        } catch (error) {
            console.error('Failed to clear data', error);
        }
    }
}

export default new StorageService();
