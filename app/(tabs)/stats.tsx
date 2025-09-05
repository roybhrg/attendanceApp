import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { TrendingUp, Calendar, Target, Award } from 'lucide-react-native';
import { useFonts, Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

interface AttendanceRecord {
  [date: string]: boolean;
}

interface MonthlyStats {
  month: string;
  present: number;
  absent: number;
  total: number;
  percentage: number;
}

export default function StatsScreen() {
  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  });

  const [attendance, setAttendance] = useState<AttendanceRecord>({});
  const [overallStats, setOverallStats] = useState({
    totalDays: 0,
    presentDays: 0,
    absentDays: 0,
    percentage: 0,
    currentStreak: 0,
    longestStreak: 0,
  });
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);

  useEffect(() => {
    loadAttendanceAndCalculateStats();
  }, []);

  const loadAttendanceAndCalculateStats = async () => {
    try {
      const attendanceData = await AsyncStorage.getItem('attendance');
      if (attendanceData) {
        const attendanceRecord = JSON.parse(attendanceData);
        setAttendance(attendanceRecord);
        calculateOverallStats(attendanceRecord);
        calculateMonthlyStats(attendanceRecord);
      }
    } catch (error) {
      console.error('Error loading attendance:', error);
    }
  };

  const calculateOverallStats = (attendanceRecord: AttendanceRecord) => {
    const entries = Object.entries(attendanceRecord);
    const totalDays = entries.length;
    const presentDays = entries.filter(([, present]) => present).length;
    const absentDays = totalDays - presentDays;
    const percentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    // Calculate current streak
    const sortedDates = Object.keys(attendanceRecord).sort().reverse();
    let currentStreak = 0;
    
    for (const date of sortedDates) {
      if (attendanceRecord[date] === true) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Calculate longest streak
    let longestStreak = 0;
    let tempStreak = 0;
    
    for (const date of Object.keys(attendanceRecord).sort()) {
      if (attendanceRecord[date] === true) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }

    setOverallStats({
      totalDays,
      presentDays,
      absentDays,
      percentage,
      currentStreak,
      longestStreak,
    });
  };

  const calculateMonthlyStats = (attendanceRecord: AttendanceRecord) => {
    const monthlyData: { [key: string]: { present: number; absent: number } } = {};

    Object.entries(attendanceRecord).forEach(([date, present]) => {
      const monthKey = date.substring(0, 7); // YYYY-MM format
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { present: 0, absent: 0 };
      }
      
      if (present) {
        monthlyData[monthKey].present++;
      } else {
        monthlyData[monthKey].absent++;
      }
    });

    const statsArray: MonthlyStats[] = Object.entries(monthlyData)
      .map(([month, data]) => {
        const total = data.present + data.absent;
        const percentage = total > 0 ? Math.round((data.present / total) * 100) : 0;
        
        return {
          month: new Date(month + '-01').toLocaleDateString('en-US', {
            month: 'short',
            year: 'numeric',
          }),
          present: data.present,
          absent: data.absent,
          total,
          percentage,
        };
      })
      .sort((a, b) => b.month.localeCompare(a.month));

    setMonthlyStats(statsArray);
  };

  const getPercentageColor = (percentage: number) => {
    if (percentage >= 90) return '#10B981';
    if (percentage >= 75) return '#F59E0B';
    return '#EF4444';
  };

  if (!fontsLoaded) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Statistics</Text>
        <TrendingUp size={24} color="#3B82F6" />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Overall Performance Card */}
        <View style={styles.performanceCard}>
          <Text style={styles.cardTitle}>Overall Performance</Text>
          <View style={styles.performanceContent}>
            <View style={styles.percentageCircle}>
              <Text style={[styles.percentageText, { color: getPercentageColor(overallStats.percentage) }]}>
                {overallStats.percentage}%
              </Text>
              <Text style={styles.percentageLabel}>Attendance</Text>
            </View>
            <View style={styles.performanceDetails}>
              <View style={styles.performanceItem}>
                <Text style={styles.performanceNumber}>{overallStats.totalDays}</Text>
                <Text style={styles.performanceLabel}>Total Days</Text>
              </View>
              <View style={styles.performanceItem}>
                <Text style={[styles.performanceNumber, { color: '#10B981' }]}>
                  {overallStats.presentDays}
                </Text>
                <Text style={styles.performanceLabel}>Present</Text>
              </View>
              <View style={styles.performanceItem}>
                <Text style={[styles.performanceNumber, { color: '#EF4444' }]}>
                  {overallStats.absentDays}
                </Text>
                <Text style={styles.performanceLabel}>Absent</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Streak Cards */}
        <View style={styles.streakContainer}>
          <View style={[styles.streakCard, { borderLeftColor: '#F59E0B' }]}>
            <Award size={24} color="#F59E0B" />
            <View style={styles.streakInfo}>
              <Text style={styles.streakNumber}>{overallStats.currentStreak}</Text>
              <Text style={styles.streakLabel}>Current Streak</Text>
            </View>
          </View>
          
          <View style={[styles.streakCard, { borderLeftColor: '#8B5CF6' }]}>
            <Target size={24} color="#8B5CF6" />
            <View style={styles.streakInfo}>
              <Text style={styles.streakNumber}>{overallStats.longestStreak}</Text>
              <Text style={styles.streakLabel}>Best Streak</Text>
            </View>
          </View>
        </View>

        {/* Monthly Breakdown */}
        <View style={styles.monthlySection}>
          <Text style={styles.sectionTitle}>Monthly Breakdown</Text>
          {monthlyStats.length > 0 ? (
            monthlyStats.map((monthData, index) => (
              <View key={index} style={styles.monthlyCard}>
                <View style={styles.monthlyHeader}>
                  <Text style={styles.monthlyTitle}>{monthData.month}</Text>
                  <Text style={[styles.monthlyPercentage, { color: getPercentageColor(monthData.percentage) }]}>
                    {monthData.percentage}%
                  </Text>
                </View>
                <View style={styles.monthlyDetails}>
                  <Text style={styles.monthlyDetailText}>
                    {monthData.present} present • {monthData.absent} absent • {monthData.total} total
                  </Text>
                </View>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${monthData.percentage}%`,
                        backgroundColor: getPercentageColor(monthData.percentage),
                      },
                    ]}
                  />
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Calendar size={48} color="#9CA3AF" />
              <Text style={styles.emptyStateText}>No attendance data yet</Text>
              <Text style={styles.emptyStateSubtext}>Start marking your daily attendance to see statistics</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  performanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 20,
  },
  performanceContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  percentageCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#E5E7EB',
  },
  percentageText: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
  },
  percentageLabel: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
    color: '#6B7280',
    marginTop: 4,
  },
  performanceDetails: {
    flex: 1,
    gap: 16,
  },
  performanceItem: {
    alignItems: 'center',
  },
  performanceNumber: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  performanceLabel: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
    color: '#6B7280',
    marginTop: 4,
  },
  streakContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  streakCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  streakInfo: {
    alignItems: 'flex-start',
  },
  streakNumber: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  streakLabel: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
    color: '#6B7280',
  },
  monthlySection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  monthlyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  monthlyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  monthlyTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  monthlyPercentage: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  monthlyDetails: {
    marginBottom: 12,
  },
  monthlyDetailText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    color: '#374151',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
});