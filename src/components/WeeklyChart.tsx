
import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { COLORS, SPACING } from '../constants/theme';
import { SleepSession } from '../types/storage';

interface WeeklyChartProps {
    sessions: SleepSession[];
}

const WeeklyChart: React.FC<WeeklyChartProps> = ({ sessions }) => {
    // Process sessions to get last 7 days data
    const processData = () => {
        const today = new Date();
        const labels: string[] = [];
        const data: number[] = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateStr = date.toLocaleDateString(undefined, { weekday: 'short' });
            labels.push(dateStr);

            // Find sessions for this day
            const dayStart = new Date(date);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(date);
            dayEnd.setHours(23, 59, 59, 999);

            const daySessions = sessions.filter(s => {
                const sDate = new Date(s.startTime);
                return sDate >= dayStart && sDate <= dayEnd;
            });

            // Sum duration in hours
            const totalDuration = daySessions.reduce((sum, s) => sum + s.duration, 0);
            data.push(parseFloat((totalDuration / 3600).toFixed(1)));
        }

        return { labels, data };
    };

    const { labels, data } = processData();
    const screenWidth = Dimensions.get('window').width;

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Weekly Sleep</Text>
            <LineChart
                data={{
                    labels: labels,
                    datasets: [
                        {
                            data: data
                        }
                    ]
                }}
                width={screenWidth - SPACING.m * 2} // from react-native
                height={220}
                yAxisSuffix="h"
                yAxisInterval={1} // optional, defaults to 1
                chartConfig={{
                    backgroundColor: COLORS.card,
                    backgroundGradientFrom: COLORS.card,
                    backgroundGradientTo: COLORS.card,
                    decimalPlaces: 1, // optional, defaults to 2dp
                    color: (opacity = 1) => `rgba(74, 144, 226, ${opacity})`, // Primary color
                    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                    style: {
                        borderRadius: 16
                    },
                    propsForDots: {
                        r: "6",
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
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.l,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: SPACING.m,
    },
});

export default WeeklyChart;
