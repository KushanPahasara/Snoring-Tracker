import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { LineChart } from 'react-native-chart-kit';
import { COLORS, SPACING } from '../constants/theme';
import StorageService from '../services/StorageService';
import SnoringDetector from '../services/SnoringDetector'; // For types/mock analysis if needed
import { SleepSession, SnoringEvent } from '../types/storage';

const screenWidth = Dimensions.get('window').width;

const SessionSummaryScreen = () => {
    const route = useRoute<any>();
    const navigation = useNavigation();
    const { sessionId } = route.params || {}; // Expect sessionId to be passed

    const [session, setSession] = useState<SleepSession | null>(null);
    const [events, setEvents] = useState<SnoringEvent[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            if (!sessionId) return;
            try {
                const s = await StorageService.getSession(sessionId);
                const e = await StorageService.getEventsBySession(sessionId);
                setSession(s);
                setEvents(e);
            } catch (error) {
                console.error('Failed to load session details', error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [sessionId]);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    if (!session) {
        return (
            <View style={styles.container}>
                <Text>Session not found.</Text>
            </View>
        );
    }

    // Prepare Chart Data
    // We want to show intensity over time.
    // If we have too many events, we might need to bucket them.
    // For now, let's just plot the events if < 50, or sample them.

    // Create dataset: x = time (relative to start), y = intensity
    const chartDataPoints = events.map(e => ({
        x: (e.timestamp - session.startTime) / 1000 / 60, // minutes
        y: e.intensity
    }));

    // Sort by time
    chartDataPoints.sort((a, b) => a.x - b.x);

    // If no events, just show flat line
    const data = {
        labels: chartDataPoints.length > 0 ?
            [0, ...chartDataPoints.map(p => Math.round(p.x)), Math.round(session.duration / 60)].filter((_, i) => i % 5 === 0) // rough labels
            : ['Start', 'End'],
        datasets: [
            {
                data: chartDataPoints.length > 0 ? chartDataPoints.map(p => p.y) : [0, 0],
                color: (opacity = 1) => `rgba(255, 99, 71, ${opacity})`, // optional
                strokeWidth: 2
            }
        ],
        legend: ["Snoring Intensity"]
    };

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.headerTitle}>Session Summary</Text>
            <Text style={styles.dateText}>{new Date(session.startTime).toLocaleString()}</Text>

            <View style={styles.statsRow}>
                <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Duration</Text>
                    <Text style={styles.statValue}>{Math.floor(session.duration / 60)}m</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Events</Text>
                    <Text style={styles.statValue}>{session.eventCount}</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Score</Text>
                    <Text style={styles.statValue}>{session.snoringScore || '-'}</Text>
                </View>
            </View>

            <View style={styles.chartContainer}>
                <Text style={styles.sectionTitle}>Snoring Timeline</Text>
                {events.length > 0 ? (
                    <LineChart
                        data={data}
                        width={screenWidth - SPACING.m * 2}
                        height={220}
                        chartConfig={{
                            backgroundColor: COLORS.card,
                            backgroundGradientFrom: COLORS.card,
                            backgroundGradientTo: COLORS.card,
                            decimalPlaces: 1, // optional, defaults to 2dp
                            color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                            style: {
                                borderRadius: 16
                            },
                            propsForDots: {
                                r: "4",
                                strokeWidth: "2",
                                stroke: COLORS.primary
                            }
                        }}
                        bezier
                        style={{
                            marginVertical: 8,
                            borderRadius: 16
                        }}
                    />
                ) : (
                    <Text style={styles.noDataText}>No snoring detected to chart.</Text>
                )}
            </View>

            <View style={styles.insightCard}>
                <Text style={styles.sectionTitle}>AI Insight</Text>
                <Text style={styles.insightText}>
                    {session.eventCount > 5
                        ? "Frequent snoring detected. Consider adjusting your sleeping position."
                        : "Great sleep! Minimal snoring detected."}
                </Text>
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.background,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: SPACING.xs,
    },
    dateText: {
        fontSize: 14,
        color: COLORS.textLight,
        marginBottom: SPACING.l,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: SPACING.l,
    },
    statBox: {
        backgroundColor: COLORS.card,
        borderRadius: 12,
        padding: SPACING.m,
        width: '30%',
        alignItems: 'center',
    },
    statLabel: {
        color: COLORS.textLight,
        fontSize: 12,
    },
    statValue: {
        color: COLORS.text,
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 4,
    },
    chartContainer: {
        marginVertical: SPACING.m,
        alignItems: 'center',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.text,
        alignSelf: 'flex-start',
        marginBottom: SPACING.m,
    },
    noDataText: {
        color: COLORS.textLight,
        fontStyle: 'italic',
        marginVertical: 20,
    },
    insightCard: {
        backgroundColor: '#2A2A4A', // Slightly different shade
        borderRadius: 12,
        padding: SPACING.l,
        marginTop: SPACING.m,
        marginBottom: SPACING.xl,
    },
    insightText: {
        color: COLORS.text,
        fontSize: 16,
        lineHeight: 24,
    }
});

export default SessionSummaryScreen;
