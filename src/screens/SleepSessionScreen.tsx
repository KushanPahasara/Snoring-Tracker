import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../constants/theme';
import { useSessionStore } from '../store/useSessionStore';
import SleepSessionManager from '../services/SleepSessionManager';
import AudioRecordingService from '../services/AudioRecordingService';

const SleepSessionScreen = () => {
    const { status, duration, snoringCount, analysisStatus } = useSessionStore();

    // Animation for the button
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (status === 'recording') {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1.2,
                        duration: 1000,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 1000,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(1); // Stop animation
        }
    }, [status]);

    const handleToggleSession = async () => {
        if (status === 'idle' || status === 'completed') {
            try {
                const hasPermission = await AudioRecordingService.requestPermission();
                if (!hasPermission) {
                    Alert.alert('Permission Required', 'Microphone permission is needed to track snoring.');
                    return;
                }
                await SleepSessionManager.startSession();
            } catch (error) {
                Alert.alert('Error', 'Failed to start session.');
            }
        } else if (status === 'recording') {
            try {
                await SleepSessionManager.stopSession();
            } catch (error) {
                Alert.alert('Error', 'Failed to stop session.');
            }
        }
    };

    const formatDuration = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h > 0 ? h + ':' : ''}${m < 10 && h > 0 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Sleep Session</Text>

            <View style={styles.timerContainer}>
                <Text style={styles.timerText}>{formatDuration(duration)}</Text>
                <Text style={styles.statusText}>
                    {status === 'recording' ? 'Monitoring...' : status === 'idle' ? 'Ready to Sleep' : 'Session Ended'}
                </Text>
                {status === 'recording' && analysisStatus === 'too_quiet' && (
                    <View style={styles.warningContainer}>
                        <Ionicons name="warning" size={16} color={COLORS.warning} />
                        <Text style={styles.warningText}>No audio detected. Check microphone.</Text>
                    </View>
                )}
            </View>

            <View style={styles.centerContainer}>
                <TouchableOpacity onPress={handleToggleSession} activeOpacity={0.8}>
                    <Animated.View style={[
                        styles.recordButton,
                        status === 'recording' && styles.recordingButton,
                        { transform: [{ scale: pulseAnim }] }
                    ]}>
                        <Ionicons
                            name={status === 'recording' ? "stop" : "mic"}
                            size={48}
                            color={COLORS.card}
                        />
                    </Animated.View>
                </TouchableOpacity>
                <Text style={styles.actionLabel}>
                    {status === 'recording' ? 'Stop Tracking' :
                        status === 'completed' ? 'Start New Session' :
                            status === 'processing' ? 'Saving...' : 'Start Sleep'}
                </Text>
            </View>

            <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Snoring Events</Text>
                    <Text style={styles.statValue}>{snoringCount}</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        padding: SPACING.l,
        justifyContent: 'space-between',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.text,
        textAlign: 'center',
        marginTop: SPACING.xl,
    },
    timerContainer: {
        alignItems: 'center',
        marginTop: SPACING.xl,
    },
    timerText: {
        fontSize: 64,
        fontWeight: '300', // Light font for timer
        color: COLORS.text,
        fontVariant: ['tabular-nums'],
    },
    statusText: {
        fontSize: 18,
        color: COLORS.textLight,
        marginTop: SPACING.s,
    },
    centerContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
    },
    recordButton: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
    },
    recordingButton: {
        backgroundColor: COLORS.danger,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: SPACING.l,
        padding: SPACING.m,
        backgroundColor: COLORS.card,
        borderRadius: 12,
        elevation: 2,
    },
    statItem: {
        alignItems: 'center',
    },
    statLabel: {
        fontSize: 14,
        color: COLORS.textLight,
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: SPACING.xs,
    },
    warningContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: SPACING.m,
        backgroundColor: 'rgba(255, 193, 7, 0.2)',
        padding: SPACING.s,
        borderRadius: 8,
    },
    warningText: {
        color: COLORS.warning,
        marginLeft: SPACING.s,
        fontWeight: 'bold',
    },
    actionLabel: {
        marginTop: SPACING.l,
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.text,
    },
});

export default SleepSessionScreen;
