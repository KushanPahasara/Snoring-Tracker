import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING } from '../constants/theme';
import StorageService from '../services/StorageService';
import { SleepSession } from '../types/storage';
import { useAuthStore } from '../store/useAuthStore';

const DashboardScreen = () => {
    const navigation = useNavigation<any>();
    const { logout } = useAuthStore();
    const [lastSession, setLastSession] = useState<SleepSession | null>(null);
    const [stats, setStats] = useState({ totalSessions: 0, avgDuration: 0, totalSnoring: 0 });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = async () => {
        try {
            const sessions = await StorageService.getAllSessions(10); // Get last 10
            if (sessions.length > 0) {
                setLastSession(sessions[0]);

                // Calculate simple stats
                const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0);
                const totalEvents = sessions.reduce((sum, s) => sum + s.eventCount, 0);

                setStats({
                    totalSessions: sessions.length, // approximation if we only load 10, ideally get count from index
                    avgDuration: Math.floor(totalDuration / sessions.length),
                    totalSnoring: totalEvents,
                });
            } else {
                setLastSession(null);
                setStats({ totalSessions: 0, avgDuration: 0, totalSnoring: 0 });
            }
        } catch (error) {
            console.error('Failed to load dashboard data', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    const formatDuration = (seconds: number) => {
        if (!seconds && seconds !== 0) return '--';
        if (seconds < 60) return `${seconds}s`;
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        if (h === 0) return `${m}m`;
        return `${h}h ${m}m`;
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleDateString(undefined, {
            weekday: 'long', month: 'short', day: 'numeric'
        });
    };

    if (loading && !refreshing && !lastSession) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: COLORS.textLight }}>Loading stats...</Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.l, marginBottom: SPACING.l }}>
                <Text style={{ fontSize: 32, fontWeight: 'bold', color: COLORS.text }}>Good Morning</Text>
                <TouchableOpacity onPress={logout} style={{ padding: SPACING.s }}>
                    <Ionicons name="log-out-outline" size={24} color={COLORS.primary} />
                </TouchableOpacity>
            </View>

            {/* Hero Card - Last Session */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Last Night</Text>
                {lastSession ? (
                    <TouchableOpacity
                        style={styles.heroCard}
                        onPress={() => navigation.navigate('History')} // Ideally navigate to details
                    >
                        <View style={styles.cardHeader}>
                            <Text style={styles.cardDate}>{formatDate(lastSession.startTime)}</Text>
                            <Ionicons name="moon" size={24} color={COLORS.primary} />
                        </View>
                        <View style={styles.cardStats}>
                            <View>
                                <Text style={styles.statLabel}>Duration</Text>
                                <Text style={styles.statValueLarge}>{formatDuration(lastSession.duration)}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.statLabel}>Snoring Events</Text>
                                <Text style={styles.statValueLarge}>{lastSession.eventCount}</Text>
                            </View>
                        </View>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.emptyCard}>
                        <Text style={styles.emptyText}>No sessions recorded yet.</Text>
                        <TouchableOpacity
                            style={styles.startButton}
                            onPress={() => navigation.navigate('Sleep')}
                        >
                            <Text style={styles.startButtonText}>Start First Session</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Quick Stats Grid */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Trends (Last 10)</Text>
                <View style={styles.gridContainer}>
                    <View style={styles.gridItem}>
                        <Ionicons name="time-outline" size={24} color={COLORS.secondary} />
                        <Text style={styles.gridValue}>{formatDuration(stats.avgDuration)}</Text>
                        <Text style={styles.gridLabel}>Avg. Sleep</Text>
                    </View>
                    <View style={styles.gridItem}>
                        <Ionicons name="warning-outline" size={24} color={COLORS.danger} />
                        <Text style={styles.gridValue}>{stats.totalSnoring}</Text>
                        <Text style={styles.gridLabel}>Total Events</Text>
                    </View>
                </View>
            </View>

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        padding: SPACING.m,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: SPACING.l,
        marginBottom: SPACING.l,
    },
    section: {
        marginBottom: SPACING.xl,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.textLight,
        marginBottom: SPACING.s,
    },
    heroCard: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: SPACING.l,
        elevation: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.m,
    },
    cardDate: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    cardStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statLabel: {
        fontSize: 14,
        color: COLORS.textLight,
    },
    statValueLarge: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: 4,
    },
    emptyCard: {
        backgroundColor: COLORS.card,
        borderRadius: 16,
        padding: SPACING.xl,
        alignItems: 'center',
    },
    emptyText: {
        color: COLORS.textLight,
        marginBottom: SPACING.m,
    },
    startButton: {
        backgroundColor: COLORS.primary,
        paddingVertical: SPACING.s,
        paddingHorizontal: SPACING.l,
        borderRadius: 20,
    },
    startButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    gridContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    gridItem: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        padding: SPACING.m,
        width: '48%',
        alignItems: 'center',
    },
    gridValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: SPACING.s,
    },
    gridLabel: {
        fontSize: 12,
        color: COLORS.textLight,
        marginTop: 4,
    }
});

export default DashboardScreen;
