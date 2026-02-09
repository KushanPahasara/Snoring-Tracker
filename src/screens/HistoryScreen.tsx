import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../constants/theme';
import StorageService from '../services/StorageService';
import { SleepSession } from '../types/storage';
import WeeklyChart from '../components/WeeklyChart';

const LIMIT = 20;

const HistoryScreen = () => {
    const navigation = useNavigation<any>();
    const [sessions, setSessions] = useState<SleepSession[]>([]);
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    const loadSessions = async (reset = false) => {
        if (loading) return;
        if (!reset && !hasMore) return;

        setLoading(true);
        try {
            const currentOffset = reset ? 0 : offset;
            const newSessions = await StorageService.getAllSessions(LIMIT, currentOffset);

            if (reset) {
                setSessions(newSessions);
                setOffset(LIMIT);
            } else {
                setSessions(prev => [...prev, ...newSessions]);
                setOffset(prev => prev + LIMIT);
            }

            if (newSessions.length < LIMIT) {
                setHasMore(false);
            } else {
                setHasMore(true);
            }
        } catch (error) {
            console.error('Failed to load history', error);
            Alert.alert('Error', 'Failed to load history.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            // Initial load or refresh when focusing? 
            // Better to just load initially, and user pulls to refresh.
            // But if we just finished a session, we want it to show up.
            // So we can trigger a refresh if the list is empty or stale.
            // For simplicity, let's load initial batch if empty.
            if (sessions.length === 0) {
                loadSessions(true);
            }
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadSessions(true);
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Delete Session',
            'Are you sure you want to delete this session?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await StorageService.deleteSession(id);
                            setSessions(prev => prev.filter(s => s.id !== id));
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete session');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: SleepSession }) => {
        const date = new Date(item.startTime).toLocaleDateString(undefined, {
            weekday: 'short', month: 'short', day: 'numeric'
        });
        const time = new Date(item.startTime).toLocaleTimeString(undefined, {
            hour: '2-digit', minute: '2-digit'
        });
        const duration = Math.floor(item.duration / 60) + ' min';

        return (
            <TouchableOpacity
                style={styles.itemContainer}
                onPress={() => Alert.alert('Details', 'Session Details screen coming soon!')} // TODO: Navigate to Details
                onLongPress={() => handleDelete(item.id)}
            >
                <View style={styles.itemHeader}>
                    <Text style={styles.dateText}>{date}</Text>
                    <Text style={styles.timeText}>{time}</Text>
                </View>
                <View style={styles.itemStats}>
                    <View style={styles.statBadge}>
                        <Ionicons name="time-outline" size={14} color={COLORS.textLight} />
                        <Text style={styles.statText}>{duration}</Text>
                    </View>
                    <View style={styles.statBadge}>
                        <Ionicons
                            name={item.eventCount > 0 ? "warning-outline" : "checkmark-circle-outline"}
                            size={14}
                            color={item.eventCount > 0 ? COLORS.danger : COLORS.primary}
                        />
                        <Text style={styles.statText}>
                            {item.eventCount} Events
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <FlatList
                data={sessions}
                ListHeaderComponent={
                    <View>
                        <Text style={styles.headerTitle}>History</Text>
                        <WeeklyChart sessions={sessions} />
                    </View>
                }
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                onEndReached={() => loadSessions()}
                onEndReachedThreshold={0.5}
                ListFooterComponent={loading && !refreshing ? <ActivityIndicator size="small" color={COLORS.primary} /> : null}
                ListEmptyComponent={!loading ? (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No sessions found.</Text>
                    </View>
                ) : null}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        paddingHorizontal: SPACING.m,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: COLORS.text,
        marginVertical: SPACING.l,
    },
    listContent: {
        paddingBottom: SPACING.xl,
    },
    itemContainer: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        padding: SPACING.m,
        marginBottom: SPACING.m,
    },
    itemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: SPACING.s,
    },
    dateText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    timeText: {
        fontSize: 14,
        color: COLORS.textLight,
    },
    itemStats: {
        flexDirection: 'row',
    },
    statBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: SPACING.l,
    },
    statText: {
        marginLeft: 4,
        color: COLORS.textLight,
        fontSize: 14,
    },
    emptyContainer: {
        padding: SPACING.xl,
        alignItems: 'center',
    },
    emptyText: {
        color: COLORS.textLight,
    }
});

export default HistoryScreen;
